import { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Alert, StyleSheet, Platform, Modal,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { CashuMint, CashuWallet, getEncodedToken, getDecodedToken } from '@cashu/cashu-ts';
import { api } from '@/lib/api';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { IconScan, IconCopy, IconCashu, IconInfo, IconCheck } from '@/components/Icons';

// ERR-012 : Clipboard importé depuis @react-native-clipboard/clipboard (non déprécié)
// ERR-006/007/008 : API @cashu/cashu-ts v4 — CashuMint + CashuWallet

const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;
const DEFAULT_MINT = process.env.EXPO_PUBLIC_CASHU_MINT_URL ?? 'https://mint.minibits.cash/Bitcoin';

/** Helper pour extraire un message d'erreur lisible depuis n'importe quel type */
function getErrMsg(e: unknown, fallback: string): string {
  if (e instanceof Error) return e.message;
  if (typeof e === 'object' && e !== null) {
    const obj = e as Record<string, unknown>;
    if (typeof obj['response'] === 'object' && obj['response'] !== null) {
      const resp = obj['response'] as Record<string, unknown>;
      if (typeof resp['data'] === 'object' && resp['data'] !== null) {
        const data = resp['data'] as Record<string, unknown>;
        if (typeof data['error'] === 'string') return data['error'];
      }
    }
    if (typeof obj['message'] === 'string') return obj['message'];
  }
  return fallback;
}

export default function CashuScreen() {
  const [genAmount, setGenAmount]       = useState('');
  const [voucherToken, setVoucherToken] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [redeemToken, setRedeemToken]   = useState('');
  const [isRedeeming, setIsRedeeming]   = useState(false);
  const [scannerOpen, setScannerOpen]   = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  /**
   * ERR-007 : API Cashu v4 corrigée.
   * Flux : createMintQuote → payer l'invoice via notre backend → mintProofs
   */
  async function handleGenerate() {
    const sats = parseInt(genAmount, 10);
    if (!genAmount || isNaN(sats) || sats <= 0) {
      Alert.alert('Montant invalide', 'Entrez un montant en sats.');
      return;
    }
    setIsGenerating(true);
    try {
      const mint   = new CashuMint(DEFAULT_MINT);
      const wallet = new CashuWallet(mint);
      await wallet.loadMint();

      // 1. Créer une quote de mint (obtient une invoice bolt11)
      const quote = await wallet.createMintQuote(sats);

      // 2. Payer l'invoice depuis notre wallet LNbits
      try {
        await api.post('/api/wallet/pay', { bolt11: quote.request });
      } catch (e: unknown) {
        throw new Error(`Paiement de l'invoice Cashu échoué : ${getErrMsg(e, 'Erreur inconnue')}`);
      }

      // 3. Émettre les tokens Cashu (API v4 : mintProofs)
      const { proofs } = await wallet.mintProofs(sats, quote.quote);

      // 4. Encoder le token
      const token = getEncodedToken({ mint: DEFAULT_MINT, proofs });
      setVoucherToken(token);
    } catch (e: unknown) {
      // ERR-013 : distinction erreur mint vs erreur paiement
      const msg = getErrMsg(e, 'Impossible de générer le voucher.');
      const isMintError = msg.toLowerCase().includes('mint') || msg.toLowerCase().includes('réseau');
      Alert.alert(
        isMintError ? 'Mint indisponible' : 'Erreur',
        isMintError
          ? `La mint Cashu est peut-être hors ligne.\n${msg}`
          : msg,
      );
    } finally {
      setIsGenerating(false);
    }
  }

  /**
   * ERR-006 + ERR-008 : API Cashu v4 corrigée.
   * getDecodedToken accepte un seul argument en v4.
   * Flux : décoder token → créer invoice réception → meltProofs
   */
  async function handleRedeem() {
    if (!redeemToken.trim()) {
      Alert.alert('Token manquant', 'Collez un token Cashu.');
      return;
    }
    setIsRedeeming(true);
    try {
      // ERR-006 : un seul argument, structure v4 : token.token[0].mint et token.token[0].proofs
      const decoded = getDecodedToken(redeemToken.trim());

      // Compatibilité v3/v4 : structure peut varier
      const mintUrl = (decoded as { mint?: string }).mint
        ?? decoded.token?.[0]?.mint
        ?? DEFAULT_MINT;
      const proofs  = (decoded as { proofs?: unknown[] }).proofs
        ?? decoded.token?.[0]?.proofs
        ?? [];

      const totalSats = (proofs as Array<{ amount: number }>)
        .reduce((s, p) => s + (Number(p.amount) || 0), 0);

      if (proofs.length === 0) throw new Error('Token invalide ou vide.');
      if (totalSats <= 0)      throw new Error('Le token ne contient pas de sats.');

      // Créer une invoice de réception sur notre wallet
      const { data: inv } = await api.post<{ paymentRequest: string }>(
        '/api/wallet/invoice',
        { amountSats: totalSats, memo: 'Rachat Cashu' },
      );
      if (!inv?.paymentRequest) throw new Error("Le backend n'a pas pu créer l'invoice de réception.");

      const mint   = new CashuMint(mintUrl);
      const wallet = new CashuWallet(mint);
      await wallet.loadMint();

      // ERR-008 : API v4 — meltProofs au lieu de wallet.ops.meltBolt11
      const meltQuote = await wallet.createMeltQuote(inv.paymentRequest);
      await wallet.meltProofs(meltQuote, proofs as Parameters<typeof wallet.meltProofs>[1]);

      Alert.alert('Sats crédités ✓', `${totalSats} sats ont bien été crédités sur votre wallet.`);
      setRedeemToken('');
    } catch (e: unknown) {
      const msg = getErrMsg(e, 'Impossible de racheter le voucher.');
      Alert.alert('Erreur', msg);
    } finally {
      setIsRedeeming(false);
    }
  }

  async function openScanner() {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permission refusée', 'Autorisez la caméra dans les paramètres.');
        return;
      }
    }
    setScannerOpen(true);
  }

  function handleQRScanned({ data }: { data: string }) {
    setScannerOpen(false);
    setRedeemToken(data);
  }

  // ERR-012 : Clipboard depuis @react-native-clipboard/clipboard
  function copyToken() {
    Clipboard.setString(voucherToken);
    Alert.alert('Copié', 'Le token Cashu est dans votre presse-papiers.');
  }

  return (
    <View style={styles.root}>
      <SafeWrapper edges={['top']}>
        <ScreenHeader title="Cashu" subtitle="Vouchers Bitcoin hors-ligne" />
      </SafeWrapper>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Info card */}
        <View style={styles.infoBox}>
          <View style={styles.infoRow}>
            <IconInfo size={18} color={colors.brand[600]} strokeWidth={1.8} />
            <Text style={[textStyle('h4', colors.brand[700])]}>Qu'est-ce qu'un voucher Cashu ?</Text>
          </View>
          <Text style={[textStyle('body', colors.inkSoft), { marginTop: spacing.xs }]}>
            Un voucher est un jeton numérique représentant des sats Bitcoin. Envoyez-le par SMS, WhatsApp ou QR code{' '}
            <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>sans connexion internet</Text>.{'\n'}
            Le destinataire le rachète en ligne pour recevoir les sats.
          </Text>
        </View>

        {/* Generate */}
        <View style={[styles.card, elevation.card]}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconWrap}>
              <IconCashu size={18} color={colors.brand[600]} strokeWidth={1.8} />
            </View>
            <View>
              <Text style={[textStyle('h3', colors.ink)]}>Générer un voucher</Text>
              <Text style={[textStyle('caption', colors.inkSoft)]}>Crée un token Cashu depuis vos sats</Text>
            </View>
          </View>
          <Input
            label="Montant (sats)"
            placeholder="500"
            value={genAmount}
            onChangeText={setGenAmount}
            keyboardType="numeric"
            accessibilityLabel="Champ montant du voucher"
          />
          <Button label="Créer le voucher" onPress={handleGenerate} loading={isGenerating} variant="primary" />

          {voucherToken ? (
            <View style={styles.qrBlock}>
              <View style={styles.qrWrapper}>
                <QRCode value={voucherToken} size={180} />
              </View>
              <Text
                style={[textStyle('caption', colors.inkSoft), { textAlign: 'center' }]}
                numberOfLines={2}
                selectable
              >
                {voucherToken.slice(0, 80)}…
              </Text>
              <TouchableOpacity onPress={copyToken} style={styles.copyBtn} accessibilityLabel="Copier le token">
                <IconCopy size={16} color={colors.brand[600]} strokeWidth={1.8} />
                <Text style={[textStyle('captionMd', colors.brand[600])]}>Copier le token</Text>
              </TouchableOpacity>
              <View style={styles.successRow}>
                <IconCheck size={14} color={colors.success} strokeWidth={2.5} />
                <Text style={[textStyle('caption', colors.success)]}>Partagez ce QR ou copiez le token</Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Redeem */}
        <View style={[styles.card, elevation.card]}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconWrap, { backgroundColor: colors.successBg }]}>
              <IconCashu size={18} color={colors.success} strokeWidth={1.8} />
            </View>
            <View>
              <Text style={[textStyle('h3', colors.ink)]}>Racheter un voucher</Text>
              <Text style={[textStyle('caption', colors.inkSoft)]}>Convertit un token Cashu en sats</Text>
            </View>
          </View>
          <Input
            label="Token Cashu"
            placeholder="cashuA..."
            value={redeemToken}
            onChangeText={setRedeemToken}
            multiline
            numberOfLines={3}
            autoCapitalize="none"
            autoCorrect={false}
            style={{ height: 80, textAlignVertical: 'top', paddingTop: spacing.sm }}
            accessibilityLabel="Champ token Cashu à racheter"
          />
          <TouchableOpacity style={styles.scanBtn} onPress={openScanner} accessibilityLabel="Scanner un QR code Cashu">
            <IconScan size={18} color={colors.brand[600]} strokeWidth={1.8} />
            <Text style={[textStyle('bodyMedium', colors.brand[600])]}>Scanner un QR code</Text>
          </TouchableOpacity>
          <Button label="Racheter les sats" onPress={handleRedeem} loading={isRedeeming} variant="secondary" />
        </View>

        <View style={{ height: spacing.xxl }} />
      </ScrollView>

      <Modal visible={scannerOpen} animationType="slide" onRequestClose={() => setScannerOpen(false)}>
        <View style={styles.scannerRoot}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleQRScanned}
          />
          <View style={styles.scannerOverlay}>
            <View style={styles.scannerFrame} />
          </View>
          <TouchableOpacity style={styles.scannerClose} onPress={() => setScannerOpen(false)}>
            <Text style={[textStyle('bodyMedium', '#FFFFFF')]}>Fermer</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.base, gap: spacing.md },

  infoBox: {
    backgroundColor: colors.brand[100], borderRadius: radius.card,
    padding: spacing.md, borderWidth: 1, borderColor: colors.brand[200],
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },

  card: {
    backgroundColor: colors.surface, borderRadius: radius.card,
    padding: spacing.lg, gap: spacing.md,
    borderWidth: 1, borderColor: colors.borderLight,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardIconWrap: {
    width: 40, height: 40, borderRadius: radius.button,
    backgroundColor: colors.brand[100], alignItems: 'center', justifyContent: 'center',
  },

  scanBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    borderWidth: 1.5, borderColor: colors.brand[200],
    borderRadius: radius.button, minHeight: 44, paddingVertical: spacing.sm,
    backgroundColor: colors.brand[100],
  },

  qrBlock: { alignItems: 'center', gap: spacing.sm },
  qrWrapper: {
    backgroundColor: colors.surface, padding: spacing.sm,
    borderRadius: radius.card, borderWidth: 1, borderColor: colors.borderLight,
  },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    borderWidth: 1, borderColor: colors.brand[200],
    borderRadius: radius.button,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    minHeight: 40, backgroundColor: colors.brand[100],
  },
  successRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

  scannerRoot:    { flex: 1, backgroundColor: '#000' },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  scannerFrame: {
    width: 240, height: 240,
    borderWidth: 3, borderColor: colors.gold[500],
    borderRadius: radius.card, backgroundColor: 'transparent',
  },
  scannerClose: {
    position: 'absolute', bottom: 48, alignSelf: 'center',
    backgroundColor: colors.brand[800],
    paddingHorizontal: spacing.xl, paddingVertical: spacing.md,
    borderRadius: radius.button, minHeight: 44,
  },
});
