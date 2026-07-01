import { useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Alert, StyleSheet, Platform, Modal, Clipboard, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { api } from '@/lib/api';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { IconScan, IconCopy, IconBolt, IconSend, IconArrowDownLeft, IconCheck } from '@/components/Icons';

type Tab = 'send' | 'lnurl' | 'receive';

const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;

const TABS: { key: Tab; label: string }[] = [
  { key: 'send',    label: 'Bolt11' },
  { key: 'lnurl',   label: 'Adresse' },
  { key: 'receive', label: 'Recevoir' },
];

// ── Animated tab pill ─────────────────────────────────────────────────────────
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
  const [activeTab, setActiveTab] = useState<Tab>('send');
  const { fetchBalance, rate } = useWalletStore();
  const user = useAuthStore((s) => s.appUser);

  const [bolt11, setBolt11]         = useState('');
  const [isSending, setIsSending]   = useState(false);

  const [lnAddress, setLnAddress]   = useState('');
  const [lnAmount, setLnAmount]     = useState('');
  const [lnComment, setLnComment]   = useState('');
  const [isSendingLn, setIsSendingLn] = useState(false);

  const [amountSats, setAmountSats] = useState('');
  const [memo, setMemo]             = useState('');
  const [invoice, setInvoice]       = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const [scannerOpen, setScannerOpen]   = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  async function handleSend() {
    if (!bolt11.trim()) { Alert.alert('Champ manquant', 'Collez une invoice Lightning.'); return; }
    setIsSending(true);
    try {
      await api.post('/api/wallet/pay', { bolt11: bolt11.trim() });
      Alert.alert('Paiement envoyé', 'La transaction a bien été effectuée.');
      setBolt11('');
      fetchBalance();
    } catch (e: any) {
      Alert.alert('Paiement non abouti', e?.response?.data?.error ?? 'Vérifiez votre connexion et réessayez.');
    } finally { setIsSending(false); }
  }

  async function handleLnurlSend() {
    const sats = parseInt(lnAmount, 10);
    if (!lnAddress.trim()) { Alert.alert('Adresse manquante', 'Entrez une adresse Lightning.'); return; }
    if (!lnAmount || isNaN(sats) || sats <= 0) { Alert.alert('Montant invalide', 'Entrez un montant en sats.'); return; }
    setIsSendingLn(true);
    try {
      await api.post('/api/wallet/lnurl-pay', { address: lnAddress.trim(), amountSats: sats, comment: lnComment.trim() || undefined });
      Alert.alert('Envoyé', `${sats.toLocaleString('fr-FR')} sats → ${lnAddress.trim()}`);
      setLnAmount(''); setLnComment(''); fetchBalance();
    } catch (e: any) {
      Alert.alert('Erreur', e?.response?.data?.error ?? 'Envoi LNURL échoué.');
    } finally { setIsSendingLn(false); }
  }

  async function handleGenerate() {
    const sats = parseInt(amountSats, 10);
    if (!amountSats || isNaN(sats) || sats <= 0) { Alert.alert('Montant invalide', 'Entrez un montant en sats.'); return; }
    setIsGenerating(true);
    try {
      const { data } = await api.post<{ paymentRequest: string }>('/api/wallet/invoice', { amountSats: sats, memo: memo || `MaTrust — ${sats} sats` });
      if (!data?.paymentRequest) throw new Error('Réponse invalide du serveur.');
      setInvoice(data.paymentRequest);
    } catch (e: any) {
      Alert.alert('Génération échouée', e?.response?.data?.error ?? e?.message ?? "Impossible de créer l'invoice.");
    } finally { setIsGenerating(false); }
  }

  async function openScanner() {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) { Alert.alert('Permission refusée', 'Autorisez la caméra dans les paramètres.'); return; }
    }
    setScannerOpen(true);
  }

  function handleQRScanned({ data }: { data: string }) {
    setScannerOpen(false);
    if (data.toLowerCase().startsWith('lnurl') || data.includes('@')) {
      setLnAddress(data); setActiveTab('lnurl');
    } else {
      setBolt11(data); setActiveTab('send');
    }
  }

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
                <Text style={[textStyle('caption', colors.inkSoft)]}>Collez ou scannez une invoice bolt11</Text>
              </View>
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
              style={{ height: 96, textAlignVertical: 'top', paddingTop: spacing.sm }}
              accessibilityLabel="Champ invoice bolt11"
            />
            <TouchableOpacity style={styles.scanBtn} onPress={openScanner} accessibilityLabel="Scanner un QR code">
              <IconScan size={18} color={colors.brand[600]} strokeWidth={1.8} />
              <Text style={[textStyle('bodyMedium', colors.brand[600])]}>Scanner un QR code</Text>
            </TouchableOpacity>
            <Button
              label="Envoyer"
              leftIcon={<IconBolt size={16} color={colors.brand[950]} strokeWidth={2} />}
              onPress={handleSend}
              loading={isSending}
              variant="primary"
            />
          </View>
        )}

        {/* ── LNURL / Adresse ────────────────────────────────────────────── */}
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

            <View style={styles.infoBox}>
              <Text style={[textStyle('caption', colors.brand[700])]}>
                Formats acceptés : <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>nom@domaine.com</Text> ou <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>lnurl1…</Text>
              </Text>
            </View>

            <Input
              label="Adresse Lightning"
              placeholder="fatou@matrust.app"
              value={lnAddress}
              onChangeText={setLnAddress}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              accessibilityLabel="Champ adresse Lightning"
            />
            <TouchableOpacity style={styles.scanBtn} onPress={openScanner} accessibilityLabel="Scanner un QR code">
              <IconScan size={18} color={colors.brand[600]} strokeWidth={1.8} />
              <Text style={[textStyle('bodyMedium', colors.brand[600])]}>Scanner un QR code</Text>
            </TouchableOpacity>
            <Input
              label="Montant (sats)"
              placeholder="500"
              value={lnAmount}
              onChangeText={setLnAmount}
              keyboardType="numeric"
              hint={lnAmount && !isNaN(parseInt(lnAmount, 10)) ? `≈ ${Math.round(parseInt(lnAmount) * rate).toLocaleString('fr-FR')} FCFA` : undefined}
              accessibilityLabel="Champ montant sats LNURL"
            />
            <Input
              label="Message (optionnel)"
              placeholder="Merci pour le repas !"
              value={lnComment}
              onChangeText={setLnComment}
              accessibilityLabel="Champ commentaire LNURL"
            />
            <Button
              label="Envoyer"
              leftIcon={<IconBolt size={16} color={colors.brand[950]} strokeWidth={2} />}
              onPress={handleLnurlSend}
              loading={isSendingLn}
              variant="primary"
            />
          </View>
        )}

        {/* ── Recevoir ───────────────────────────────────────────────────── */}
        {activeTab === 'receive' && (
          <View style={{ gap: spacing.md }}>
            {user?.lnurl_address ? (
              <View style={[styles.card, elevation.card]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.cardIconWrap, { backgroundColor: colors.successBg }]}>
                    <IconArrowDownLeft size={18} color={colors.success} strokeWidth={2} />
                  </View>
                  <View>
                    <Text style={[textStyle('h3', colors.ink)]}>Votre adresse Lightning</Text>
                    <Text style={[textStyle('caption', colors.inkSoft)]}>Partagez pour recevoir des sats</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.lnAddressBox}
                  onPress={() => { Clipboard.setString(user.lnurl_address); Alert.alert('Copié', 'Adresse Lightning copiée.'); }}
                  accessibilityLabel="Copier l'adresse Lightning"
                >
                  <Text style={[textStyle('bodyMedium', colors.brand[700]), { flex: 1 }]} selectable numberOfLines={1}>
                    {user.lnurl_address}
                  </Text>
                  <IconCopy size={18} color={colors.brand[500]} strokeWidth={1.8} />
                </TouchableOpacity>
              </View>
            ) : null}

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
                hint={amountSats && !isNaN(parseInt(amountSats, 10)) ? `≈ ${Math.round(parseInt(amountSats) * rate).toLocaleString('fr-FR')} FCFA` : undefined}
                accessibilityLabel="Champ montant en sats"
              />
              <Input
                label="Mémo (optionnel)"
                placeholder="Pour..."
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
                    <QRCode value={invoice.toUpperCase()} size={200} />
                  </View>
                  <TouchableOpacity
                    style={styles.copyInvoiceBtn}
                    onPress={() => { Clipboard.setString(invoice); Alert.alert('Copié', 'Invoice copiée dans le presse-papiers.'); }}
                    accessibilityLabel="Copier l'invoice"
                  >
                    <IconCopy size={16} color={colors.brand[600]} strokeWidth={1.8} />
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

      {/* Scanner QR modal */}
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
            <Text style={[textStyle('body', '#FFFFFF'), { marginTop: spacing.lg, textAlign: 'center' }]}>
              Pointez sur un QR code bolt11 ou LNURL
            </Text>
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
  root: { flex: 1, backgroundColor: colors.bg },

  tabRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.base,
    marginTop: spacing.base,
    backgroundColor: colors.surface,
    borderRadius: radius.button,
    borderWidth: 1, borderColor: colors.borderLight,
    overflow: 'hidden',
    padding: 3,
  },
  tabBtn: {
    flex: 1, height: 40, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.button - 2,
  },
  tabBtnActive: {
    backgroundColor: colors.brand[100],
  },

  content: { padding: spacing.base, gap: spacing.md },

  card: {
    backgroundColor: colors.surface, borderRadius: radius.card,
    padding: spacing.lg, gap: spacing.md,
    borderWidth: 1, borderColor: colors.borderLight,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardIconWrap: {
    width: 40, height: 40, borderRadius: radius.button,
    backgroundColor: colors.brand[100],
    alignItems: 'center', justifyContent: 'center',
  },

  infoBox: {
    backgroundColor: colors.brand[100], borderRadius: radius.button,
    padding: spacing.md, borderWidth: 1, borderColor: colors.brand[200],
  },

  scanBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    borderWidth: 1.5, borderColor: colors.brand[200],
    borderRadius: radius.button, minHeight: 44, paddingVertical: spacing.sm,
    backgroundColor: colors.brand[100],
  },

  lnAddressBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.bg, borderRadius: radius.button,
    borderWidth: 1, borderColor: colors.borderLight,
    padding: spacing.md, gap: spacing.sm,
  },

  qrBlock:   { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  qrWrapper: {
    backgroundColor: colors.surface, padding: spacing.sm,
    borderRadius: radius.card, borderWidth: 1, borderColor: colors.borderLight,
  },
  copyInvoiceBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    borderWidth: 1, borderColor: colors.brand[200],
    borderRadius: radius.button, minHeight: 40,
    backgroundColor: colors.brand[100],
  },
  waitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

  scannerRoot:    { flex: 1, backgroundColor: '#000' },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: spacing.xl,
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
