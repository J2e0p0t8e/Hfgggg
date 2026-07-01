import { useRef, useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Alert, StyleSheet, Platform, Modal,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import {
  IconScan, IconCopy, IconBolt, IconSend,
  IconArrowDownLeft, IconCheck, IconX,
} from '@/components/Icons';

type Tab = 'send' | 'lnurl' | 'receive';

const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;

const TABS: { key: Tab; label: string }[] = [
  { key: 'send',    label: 'Bolt11'   },
  { key: 'lnurl',   label: 'Adresse'  },
  { key: 'receive', label: 'Recevoir' },
];

// ── Détecte le type d'un QR scanné ───────────────────────────────────────────
function detectQRType(data: string): 'bolt11' | 'lnurl' | 'address' | 'unknown' {
  const d = data.trim();
  if (d.toLowerCase().startsWith('lnbc') || d.toLowerCase().startsWith('lightning:')) return 'bolt11';
  if (d.toLowerCase().startsWith('lnurl')) return 'lnurl';
  if (d.includes('@') && !d.includes(' ')) return 'address';
  return 'unknown';
}

// ── Nettoie un QR (retire le préfixe lightning:) ──────────────────────────────
function cleanQR(data: string): string {
  return data.replace(/^lightning:/i, '').trim();
}

// ── Tab pill ──────────────────────────────────────────────────────────────────
function TabPill({ activeTab, onPress }: { activeTab: Tab; onPress: (t: Tab) => void }) {
  return (
    <View style={styles.tabRow}>
      {TABS.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabBtn, active && styles.tabBtnActive]}
            onPress={() => onPress(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[textStyle('captionMd', active ? colors.brand[700] : colors.inkSoft)]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function TransferScreen() {
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [activeTab, setActiveTab]     = useState<Tab>('send');
  const { fetchBalance, balanceSats, rate } = useWalletStore();

  // Lire le paramètre de navigation (bouton Recevoir sur le dashboard)
  useEffect(() => {
    if (params.tab && ['send', 'lnurl', 'receive'].includes(params.tab)) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);
  const user = useAuthStore((s) => s.appUser);

  // Bolt11
  const [bolt11, setBolt11]         = useState('');
  const [isSending, setIsSending]   = useState(false);

  // LNURL / Adresse Lightning
  const [lnAddress, setLnAddress]       = useState('');
  const [lnAmount, setLnAmount]         = useState('');
  const [lnComment, setLnComment]       = useState('');
  const [isSendingLn, setIsSendingLn]   = useState(false);
  const [scannedTarget, setScannedTarget] = useState<string | null>(null); // adresse scannée

  // Recevoir
  const [amountSats, setAmountSats]       = useState('');
  const [memo, setMemo]                   = useState('');
  const [invoice, setInvoice]             = useState('');
  const [isGenerating, setIsGenerating]   = useState(false);

  // Scanner
  const [scannerOpen, setScannerOpen]     = useState(false);
  const [permission, requestPermission]   = useCameraPermissions();
  const scanLockRef                       = useRef(false); // évite les doubles scans

  // ── Envoyer bolt11 ─────────────────────────────────────────────────────────
  async function handleSend() {
    if (!bolt11.trim()) { Alert.alert('Champ manquant', 'Collez ou scannez une invoice Lightning.'); return; }
    setIsSending(true);
    try {
      await api.post('/api/wallet/pay', { bolt11: bolt11.trim() });
      Alert.alert('Paiement envoyé', 'La transaction a bien été effectuée.');
      setBolt11('');
      fetchBalance();
    } catch (e: any) {
      Alert.alert('Paiement non abouti', e?.response?.data?.error ?? 'Vérifiez votre connexion.');
    } finally { setIsSending(false); }
  }

  // ── Envoyer vers adresse Lightning ─────────────────────────────────────────
  async function handleLnurlSend() {
    const sats = parseInt(lnAmount, 10);
    if (!lnAddress.trim()) { Alert.alert('Adresse manquante', 'Entrez ou scannez une adresse Lightning.'); return; }
    if (!lnAmount || isNaN(sats) || sats <= 0) { Alert.alert('Montant invalide', 'Entrez un montant en sats.'); return; }
    if (sats > balanceSats) { Alert.alert('Solde insuffisant', `Vous avez ${balanceSats.toLocaleString('fr-FR')} sats.`); return; }

    setIsSendingLn(true);
    try {
      await api.post('/api/wallet/lnurl-pay', {
        address:    lnAddress.trim(),
        amountSats: sats,
        comment:    lnComment.trim() || undefined,
      });
      Alert.alert('Envoyé ✓', `${sats.toLocaleString('fr-FR')} sats → ${lnAddress.trim()}`);
      setLnAmount(''); setLnComment(''); setScannedTarget(null); fetchBalance();
    } catch (e: any) {
      Alert.alert('Erreur', e?.response?.data?.error ?? 'Envoi échoué.');
    } finally { setIsSendingLn(false); }
  }

  // ── Générer une invoice ─────────────────────────────────────────────────────
  async function handleGenerate() {
    const sats = parseInt(amountSats, 10);
    if (!amountSats || isNaN(sats) || sats <= 0) { Alert.alert('Montant invalide', 'Entrez un montant en sats.'); return; }
    setIsGenerating(true);
    try {
      const { data } = await api.post<{ paymentRequest: string }>(
        '/api/wallet/invoice',
        { amountSats: sats, memo: memo || `MaTrust — ${sats} sats` },
      );
      if (!data?.paymentRequest) throw new Error('Réponse invalide du serveur.');
      setInvoice(data.paymentRequest);
    } catch (e: any) {
      Alert.alert('Génération échouée', e?.response?.data?.error ?? e?.message ?? "Impossible de créer l'invoice.");
    } finally { setIsGenerating(false); }
  }

  // ── Scanner ────────────────────────────────────────────────────────────────
  async function openScanner() {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) { Alert.alert('Permission refusée', 'Autorisez la caméra dans les paramètres.'); return; }
    }
    scanLockRef.current = false;
    setScannerOpen(true);
  }

  function handleQRScanned({ data }: { data: string }) {
    if (scanLockRef.current) return;
    scanLockRef.current = true;
    setScannerOpen(false);

    const cleaned = cleanQR(data);
    const type    = detectQRType(cleaned);

    if (type === 'bolt11') {
      setBolt11(cleaned);
      setActiveTab('send');
    } else if (type === 'lnurl') {
      setLnAddress(cleaned);
      setScannedTarget(cleaned);
      setActiveTab('lnurl');
    } else if (type === 'address') {
      setLnAddress(cleaned);
      setScannedTarget(cleaned);
      setActiveTab('lnurl');
    } else {
      // Inconnu — on met dans bolt11 par défaut, l'utilisateur voit le contenu
      setBolt11(cleaned);
      setActiveTab('send');
      Alert.alert('QR scanné', 'Type non reconnu — contenu chargé dans le champ bolt11.');
    }
  }

  const lnAmountInt = parseInt(lnAmount, 10);
  const xofEstimate = !isNaN(lnAmountInt) && lnAmountInt > 0 ? Math.round(lnAmountInt * rate) : 0;

  // ── QR de l'adresse Lightning perso (onglet Recevoir) ──────────────────────
  // Drizzle retourne camelCase (lnurlAddress) — on accepte aussi l'ancien snake_case
  const myLnAddress = user?.lnurlAddress ?? user?.lnurl_address ?? '';
  const myQRValue   = myLnAddress
    ? `lightning:${myLnAddress}`
    : '';

  return (
    <View style={styles.root}>
      <SafeWrapper edges={['top']}>
        <ScreenHeader title="Transferts" subtitle="Lightning · LNURL · Bolt11" />
      </SafeWrapper>

      <TabPill activeTab={activeTab} onPress={setActiveTab} />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* ── Bolt11 ─────────────────────────────────────────────────────── */}
        {activeTab === 'send' && (
          <View style={[styles.card, elevation.card]}>
            <View style={styles.cardHeader}>
              <View style={styles.cardIconWrap}>
                <IconSend size={18} color={colors.brand[600]} strokeWidth={1.8} />
              </View>
              <View>
                <Text style={[textStyle('h3', colors.ink)]}>Payer une invoice</Text>
                <Text style={[textStyle('caption', colors.inkSoft)]}>Scannez le QR ou collez le bolt11</Text>
              </View>
            </View>

            {/* Bouton scan bien visible en premier */}
            <TouchableOpacity style={styles.scanBtnLarge} onPress={openScanner} accessibilityLabel="Scanner un QR code">
              <View style={styles.scanBtnIcon}>
                <IconScan size={28} color={colors.brand[600]} strokeWidth={1.8} />
              </View>
              <View>
                <Text style={[textStyle('bodyMedium', colors.brand[700])]}>Scanner le QR code</Text>
                <Text style={[textStyle('caption', colors.inkSoft)]}>Bolt11, adresse Lightning ou LNURL</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={[textStyle('micro', colors.inkMuted), { paddingHorizontal: spacing.sm }]}>ou coller</Text>
              <View style={styles.dividerLine} />
            </View>

            <Input
              label="Invoice Lightning (bolt11)"
              placeholder="lnbc..."
              value={bolt11}
              onChangeText={setBolt11}
              multiline
              numberOfLines={4}
              autoCapitalize="none"
              autoCorrect={false}
              style={{ height: 80, textAlignVertical: 'top', paddingTop: spacing.sm }}
              accessibilityLabel="Champ invoice bolt11"
            />
            <Button
              label="Envoyer"
              leftIcon={<IconBolt size={16} color={colors.brand[950]} strokeWidth={2} />}
              onPress={handleSend}
              loading={isSending}
              variant="primary"
              disabled={!bolt11.trim()}
            />
          </View>
        )}

        {/* ── LNURL / Adresse Lightning ───────────────────────────────────── */}
        {activeTab === 'lnurl' && (
          <View style={[styles.card, elevation.card]}>
            <View style={styles.cardHeader}>
              <View style={styles.cardIconWrap}>
                <IconSend size={18} color={colors.brand[600]} strokeWidth={1.8} />
              </View>
              <View>
                <Text style={[textStyle('h3', colors.ink)]}>Envoyer à une adresse</Text>
                <Text style={[textStyle('caption', colors.inkSoft)]}>Lightning address ou LNURL</Text>
              </View>
            </View>

            {/* Cible scannée — badge visuel */}
            {scannedTarget ? (
              <View style={styles.scannedBadge}>
                <View style={styles.scannedBadgeLeft}>
                  <IconCheck size={14} color={colors.success} strokeWidth={2.5} />
                  <Text style={[textStyle('captionMd', colors.success)]}>QR scanné</Text>
                </View>
                <Text style={[textStyle('caption', colors.ink), { flex: 1 }]} numberOfLines={1}>
                  {scannedTarget}
                </Text>
                <TouchableOpacity
                  onPress={() => { setScannedTarget(null); setLnAddress(''); }}
                  accessibilityLabel="Effacer l'adresse scannée"
                >
                  <IconX size={16} color={colors.inkMuted} strokeWidth={2} />
                </TouchableOpacity>
              </View>
            ) : (
              // Bouton scanner si rien de scanné
              <TouchableOpacity style={styles.scanBtnLarge} onPress={openScanner} accessibilityLabel="Scanner le QR du destinataire">
                <View style={styles.scanBtnIcon}>
                  <IconScan size={28} color={colors.brand[600]} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={[textStyle('bodyMedium', colors.brand[700])]}>Scanner le QR du destinataire</Text>
                  <Text style={[textStyle('caption', colors.inkSoft)]}>Adresse Lightning ou LNURL</Text>
                </View>
              </TouchableOpacity>
            )}

            <View style={styles.infoBox}>
              <Text style={[textStyle('caption', colors.brand[700])]}>
                Formats acceptés :{' '}
                <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>nom@domaine.com</Text>
                {' '}ou{' '}
                <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>lnurl1…</Text>
              </Text>
            </View>

            <Input
              label="Adresse Lightning"
              placeholder="fatou@matrust.app"
              value={lnAddress}
              onChangeText={(v) => { setLnAddress(v); setScannedTarget(null); }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              accessibilityLabel="Champ adresse Lightning"
            />
            <Input
              label="Montant (sats)"
              placeholder="500"
              value={lnAmount}
              onChangeText={setLnAmount}
              keyboardType="numeric"
              hint={xofEstimate > 0 ? `≈ ${xofEstimate.toLocaleString('fr-FR')} FCFA` : undefined}
              accessibilityLabel="Champ montant sats LNURL"
            />
            <Input
              label="Message (optionnel)"
              placeholder="Merci !"
              value={lnComment}
              onChangeText={setLnComment}
              accessibilityLabel="Champ commentaire LNURL"
            />

            {/* Récapitulatif avant envoi */}
            {lnAddress.trim() && lnAmountInt > 0 && (
              <View style={styles.recapBox}>
                <View style={styles.recapRow}>
                  <Text style={[textStyle('caption', colors.inkSoft)]}>Vers</Text>
                  <Text style={[textStyle('captionMd', colors.ink)]} numberOfLines={1}>{lnAddress.trim()}</Text>
                </View>
                <View style={styles.recapRow}>
                  <Text style={[textStyle('caption', colors.inkSoft)]}>Montant</Text>
                  <Text style={[textStyle('captionMd', colors.ink)]}>
                    {lnAmountInt.toLocaleString('fr-FR')} sats
                  </Text>
                </View>
                <View style={styles.recapRow}>
                  <Text style={[textStyle('caption', colors.inkSoft)]}>≈ en FCFA</Text>
                  <Text style={[textStyle('captionMd', colors.gold[600])]}>
                    {xofEstimate.toLocaleString('fr-FR')} FCFA
                  </Text>
                </View>
              </View>
            )}

            <Button
              label="Envoyer"
              leftIcon={<IconBolt size={16} color={colors.brand[950]} strokeWidth={2} />}
              onPress={handleLnurlSend}
              loading={isSendingLn}
              variant="primary"
              disabled={!lnAddress.trim() || lnAmountInt <= 0}
            />
          </View>
        )}

        {/* ── Recevoir ───────────────────────────────────────────────────── */}
        {activeTab === 'receive' && (
          <View style={{ gap: spacing.md }}>

            {/* QR de l'adresse Lightning perso */}
            {myLnAddress ? (
              <View style={[styles.card, elevation.card]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.cardIconWrap, { backgroundColor: colors.successBg }]}>
                    <IconArrowDownLeft size={18} color={colors.success} strokeWidth={2} />
                  </View>
                  <View>
                    <Text style={[textStyle('h3', colors.ink)]}>Votre QR de réception</Text>
                    <Text style={[textStyle('caption', colors.inkSoft)]}>
                      L'expéditeur le scanne pour vous envoyer des sats
                    </Text>
                  </View>
                </View>

                {/* QR code centré */}
                <View style={styles.qrBlock}>
                  <View style={styles.qrWrapper}>
                    <QRCode
                      value={myQRValue}
                      size={210}
                      backgroundColor="#FFFFFF"
                      color="#18102E"
                    />
                  </View>

                  {/* Adresse Lightning en texte sous le QR */}
                  <View style={styles.lnAddressUnderQR}>
                    <IconBolt size={12} color={colors.brand[500]} strokeWidth={2} />
                    <Text
                      style={[textStyle('captionMd', colors.brand[700]), styles.lnAddressText]}
                      numberOfLines={1}
                      selectable
                    >
                      {myLnAddress}
                    </Text>
                  </View>

                  {/* Bouton copier l'adresse */}
                  <TouchableOpacity
                    style={styles.copyBtn}
                    onPress={() => {
                      Clipboard.setString(myLnAddress);
                      Alert.alert('Copié', 'Adresse Lightning copiée.');
                    }}
                    accessibilityLabel="Copier l'adresse Lightning"
                  >
                    <IconCopy size={15} color={colors.brand[600]} strokeWidth={1.8} />
                    <Text style={[textStyle('captionMd', colors.brand[600])]}>Copier l'adresse</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={[styles.infoBox]}>
                <Text style={[textStyle('caption', colors.brand[700])]}>
                  Votre adresse Lightning sera disponible après la création de votre wallet.
                </Text>
              </View>
            )}

            {/* Invoice bolt11 (paiement unique) */}
            <View style={[styles.card, elevation.card]}>
              <View style={styles.cardHeader}>
                <View style={[styles.cardIconWrap, { backgroundColor: colors.infoBg }]}>
                  <IconBolt size={18} color={colors.info} strokeWidth={2} />
                </View>
                <View>
                  <Text style={[textStyle('h3', colors.ink)]}>Créer une invoice</Text>
                  <Text style={[textStyle('caption', colors.inkSoft)]}>Bolt11 — paiement unique</Text>
                </View>
              </View>
              <Input
                label="Montant (sats)"
                placeholder="1000"
                value={amountSats}
                onChangeText={setAmountSats}
                keyboardType="numeric"
                hint={amountSats && !isNaN(parseInt(amountSats, 10))
                  ? `≈ ${Math.round(parseInt(amountSats) * rate).toLocaleString('fr-FR')} FCFA`
                  : undefined}
                accessibilityLabel="Champ montant en sats"
              />
              <Input
                label="Mémo (optionnel)"
                placeholder="Pour…"
                value={memo}
                onChangeText={setMemo}
                accessibilityLabel="Champ mémo"
              />
              <Button
                label="Générer l'invoice"
                onPress={handleGenerate}
                loading={isGenerating}
                variant="primary"
              />

              {invoice ? (
                <View style={styles.qrBlock}>
                  <View style={styles.qrWrapper}>
                    <QRCode value={invoice.toUpperCase()} size={200} backgroundColor="#FFFFFF" color="#18102E" />
                  </View>
                  <TouchableOpacity
                    style={styles.copyBtn}
                    onPress={() => { Clipboard.setString(invoice); Alert.alert('Copié', 'Invoice copiée.'); }}
                    accessibilityLabel="Copier l'invoice"
                  >
                    <IconCopy size={15} color={colors.brand[600]} strokeWidth={1.8} />
                    <Text style={[textStyle('captionMd', colors.brand[600])]}>Copier l'invoice</Text>
                  </TouchableOpacity>
                  <View style={styles.waitRow}>
                    <IconCheck size={14} color={colors.success} strokeWidth={2.5} />
                    <Text style={[textStyle('caption', colors.success)]}>En attente de paiement…</Text>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        )}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>

      {/* ── Modal Scanner QR ───────────────────────────────────────────────── */}
      <Modal visible={scannerOpen} animationType="slide" onRequestClose={() => setScannerOpen(false)}>
        <View style={styles.scannerRoot}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleQRScanned}
          />

          {/* Overlay */}
          <View style={styles.scannerOverlay} pointerEvents="none">
            <Text style={[textStyle('bodyMedium', '#FFFFFF'), { marginBottom: spacing.xl, textAlign: 'center' }]}>
              Scanner le QR du destinataire
            </Text>
            {/* Cadre de visée */}
            <View style={styles.scannerFrame}>
              {/* Coins dorés */}
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>
            <Text style={[textStyle('caption', 'rgba(255,255,255,0.75)'), { marginTop: spacing.xl, textAlign: 'center' }]}>
              Bolt11 · Adresse Lightning · LNURL
            </Text>
          </View>

          {/* Bouton fermer */}
          <TouchableOpacity style={styles.scannerClose} onPress={() => setScannerOpen(false)}>
            <IconX size={20} color="#FFFFFF" strokeWidth={2} />
            <Text style={[textStyle('bodyMedium', '#FFFFFF')]}>Fermer</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const CORNER_SIZE = 24;
const CORNER_W    = 3;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },

  tabRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.base,
    marginTop: spacing.base,
    backgroundColor: colors.surface,
    borderRadius: radius.button,
    borderWidth: 1, borderColor: colors.borderLight,
    overflow: 'hidden', padding: 3,
  },
  tabBtn: {
    flex: 1, height: 40, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.button - 2,
  },
  tabBtnActive: { backgroundColor: colors.brand[100] },

  content: { padding: spacing.base, gap: spacing.md },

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

  infoBox: {
    backgroundColor: colors.brand[100], borderRadius: radius.button,
    padding: spacing.md, borderWidth: 1, borderColor: colors.brand[200],
  },

  // Bouton scan large
  scanBtnLarge: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    borderWidth: 1.5, borderColor: colors.brand[300],
    borderRadius: radius.card, padding: spacing.md,
    backgroundColor: colors.brand[50] ?? colors.brand[100],
    borderStyle: 'dashed',
  },
  scanBtnIcon: {
    width: 52, height: 52, borderRadius: radius.button,
    backgroundColor: colors.brand[100],
    alignItems: 'center', justifyContent: 'center',
  },

  dividerRow: { flexDirection: 'row', alignItems: 'center' },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.borderLight },

  // Badge cible scannée
  scannedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.successBg, borderRadius: radius.button,
    padding: spacing.md, borderWidth: 1, borderColor: colors.success + '44',
  },
  scannedBadgeLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

  // Récap avant envoi
  recapBox: {
    backgroundColor: colors.bg, borderRadius: radius.button,
    padding: spacing.md, borderWidth: 1, borderColor: colors.borderLight, gap: spacing.xs,
  },
  recapRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  // QR block (recevoir)
  qrBlock: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.sm },
  qrWrapper: {
    backgroundColor: '#FFFFFF', padding: 16,
    borderRadius: radius.card,
    borderWidth: 1, borderColor: colors.borderLight,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }, android: { elevation: 3 } }),
  },

  // Adresse Lightning sous le QR
  lnAddressUnderQR: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    backgroundColor: colors.brand[100], borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderWidth: 1, borderColor: colors.brand[200],
    maxWidth: 280,
  },
  lnAddressText: { flex: 1 },

  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    borderWidth: 1, borderColor: colors.brand[200],
    borderRadius: radius.button, minHeight: 40,
    backgroundColor: colors.brand[100],
  },
  waitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

  // Scanner
  scannerRoot:    { flex: 1, backgroundColor: '#000' },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  scannerFrame: {
    width: 250, height: 250, position: 'relative',
  },
  corner: {
    position: 'absolute', width: CORNER_SIZE, height: CORNER_SIZE,
    borderColor: colors.gold[500],
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: CORNER_W, borderLeftWidth: CORNER_W, borderTopLeftRadius: 6 },
  cornerTR: { top: 0, right: 0, borderTopWidth: CORNER_W, borderRightWidth: CORNER_W, borderTopRightRadius: 6 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: CORNER_W, borderLeftWidth: CORNER_W, borderBottomLeftRadius: 6 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: CORNER_W, borderRightWidth: CORNER_W, borderBottomRightRadius: 6 },
  scannerClose: {
    position: 'absolute', bottom: 48, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.brand[800],
    paddingHorizontal: spacing.xl, paddingVertical: spacing.md,
    borderRadius: radius.button, minHeight: 44,
  },
});
