import { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Alert, StyleSheet, Platform, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useWalletStore } from '@/store/walletStore';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { IconMobile, IconArrowDownLeft, IconArrowUpRight, IconBolt } from '@/components/Icons';

type Mode = 'deposit' | 'withdraw';
type Provider = 'wave' | 'orange' | 'mtn' | 'moov';

const QUICK_XOF_AMOUNTS = [1000, 2500, 5000, 10000] as const;

const PROVIDERS: { id: Provider; name: string; color: string }[] = [
  { id: 'wave',   name: 'Wave',         color: '#1E90FF' },
  { id: 'orange', name: 'Orange Money', color: '#FF6600' },
  { id: 'mtn',    name: 'MTN MoMo',     color: '#FFCC00' },
  { id: 'moov',   name: 'Moov Money',   color: '#00B050' },
];

const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;

export default function MoMoScreen() {
  const [mode, setMode]                 = useState<Mode>('deposit');
  const [provider, setProvider]         = useState<Provider>('wave');
  const [phone, setPhone]               = useState('');
  const [amountSats, setAmountSats]     = useState('');
  const [kpayAmountXof, setKpayAmountXof] = useState('');
  const [isLoading, setIsLoading]       = useState(false);
  const { rate, fetchBalance } = useWalletStore();

  async function handleKPayCheckout() {
    const amountXof = parseInt(kpayAmountXof, 10);
    if (!kpayAmountXof || isNaN(amountXof) || amountXof <= 0) { Alert.alert('Montant invalide', 'Entrez un montant en FCFA.'); return; }
    setIsLoading(true);
    try {
      const { data } = await api.get<{ checkoutUrl: string; error?: string }>('/api/kpay/checkout', { params: { amountXof } });
      if (data.error) { Alert.alert('K-PAY non configuré', data.error); return; }
      const canOpen = await Linking.canOpenURL(data.checkoutUrl);
      if (!canOpen) { Alert.alert('Erreur', "Impossible d'ouvrir le lien de paiement."); return; }
      await Linking.openURL(data.checkoutUrl);
    } catch (e: any) {
      Alert.alert('K-PAY', e?.response?.data?.error ?? e?.message ?? 'Erreur K-PAY.');
    } finally { setIsLoading(false); }
  }

  async function handleWithdraw() {
    const sats = parseInt(amountSats, 10);
    if (!phone.trim()) { Alert.alert('Téléphone manquant', 'Entrez votre numéro de téléphone.'); return; }
    if (!amountSats || isNaN(sats) || sats < 1000) { Alert.alert('Montant invalide', 'Minimum 1 000 sats.'); return; }
    const estimatedXof = Math.round(sats * rate);
    Alert.alert(
      'Confirmer le retrait',
      `${sats.toLocaleString('fr-FR')} sats\n≈ ${estimatedXof.toLocaleString('fr-FR')} XOF\n→ ${phone.trim()} (${provider.toUpperCase()})`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer', onPress: async () => {
            setIsLoading(true);
            try {
              const { data } = await api.post<{ orderId: string; amountXof: number; feeSats: number }>('/api/payments/withdraw', { amountSats: sats, phone: phone.trim(), provider });
              Alert.alert(
                'Retrait initié',
                `${data.amountXof?.toLocaleString('fr-FR')} XOF en route vers ${phone.trim()}\nFrais : ${data.feeSats ?? 0} sats\nRéf: ${data.orderId}`,
                [{ text: 'OK', onPress: () => { setAmountSats(''); fetchBalance(); } }],
              );
            } catch (e: any) {
              Alert.alert('Erreur', e?.response?.data?.error ?? 'Erreur lors du retrait.');
            } finally { setIsLoading(false); }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.root}>
      <SafeWrapper edges={['top']}>
        <ScreenHeader title="Mobile Money" subtitle="Acheter · Retirer en XOF" />
      </SafeWrapper>

      {/* Mode toggle */}
      <View style={styles.modeRow}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'deposit' && styles.modeBtnActive]}
          onPress={() => setMode('deposit')}
          accessibilityRole="tab"
        >
          <IconArrowDownLeft size={16} color={mode === 'deposit' ? colors.brand[700] : colors.inkSoft} strokeWidth={2} />
          <Text style={[textStyle('captionMd', mode === 'deposit' ? colors.brand[700] : colors.inkSoft)]}>
            Acheter des sats
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'withdraw' && styles.modeBtnActive]}
          onPress={() => setMode('withdraw')}
          accessibilityRole="tab"
        >
          <IconArrowUpRight size={16} color={mode === 'withdraw' ? colors.brand[700] : colors.inkSoft} strokeWidth={2} />
          <Text style={[textStyle('captionMd', mode === 'withdraw' ? colors.brand[700] : colors.inkSoft)]}>
            Retirer en XOF
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {mode === 'deposit' && (
          <View style={{ gap: spacing.md }}>
            {/* Hero card */}
            <View style={[styles.heroCard, elevation.niveau2]}>
              <View style={styles.heroTopRow}>
                <View style={styles.heroBadge}>
                  <Text style={styles.heroBadgeText}>K-PAY</Text>
                </View>
                <View style={styles.heroMiniTag}>
                  <Text style={[textStyle('micro', colors.gold[300])]}>PAIEMENT SÉCURISÉ</Text>
                </View>
              </View>
              <Text style={[textStyle('h1', '#FFFFFF'), styles.heroTitle]}>Acheter des sats</Text>
              <Text style={[textStyle('body', colors.brand[200])]}>
                Payez en FCFA avec K-PAY. Les sats arrivent automatiquement sur votre wallet Lightning.
              </Text>
              <View style={styles.summaryCard}>
                <Text style={[textStyle('caption', colors.brand[300])]}>Montant sélectionné</Text>
                <Text style={[textStyle('amountSm', '#FFFFFF')]}>
                  {kpayAmountXof && !isNaN(parseInt(kpayAmountXof, 10)) ? `${parseInt(kpayAmountXof, 10).toLocaleString('fr-FR')} FCFA` : '0 FCFA'}
                </Text>
                <Text style={[textStyle('captionMd', colors.gold[300])]}>
                  ≈ {kpayAmountXof && !isNaN(parseInt(kpayAmountXof, 10)) ? Math.floor(parseInt(kpayAmountXof, 10) / rate).toLocaleString('fr-FR') : '0'} sats
                </Text>
              </View>
            </View>

            {/* Amount selection */}
            <View style={[styles.card, elevation.card]}>
              <Text style={[textStyle('h4', colors.ink)]}>Montants rapides</Text>
              <View style={styles.quickAmounts}>
                {QUICK_XOF_AMOUNTS.map((value) => {
                  const active = parseInt(kpayAmountXof, 10) === value;
                  return (
                    <TouchableOpacity
                      key={value}
                      style={[styles.quickAmountBtn, active && styles.quickAmountBtnActive]}
                      onPress={() => setKpayAmountXof(String(value))}
                      accessibilityLabel={`Sélectionner ${value} francs CFA`}
                    >
                      <Text style={[textStyle('captionMd', active ? '#FFFFFF' : colors.ink)]}>
                        {value.toLocaleString('fr-FR')} FCFA
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Montant personnalisé"
                placeholder="5000"
                value={kpayAmountXof}
                onChangeText={setKpayAmountXof}
                keyboardType="numeric"
                hint={kpayAmountXof && !isNaN(parseInt(kpayAmountXof, 10))
                  ? `≈ ${Math.floor(parseInt(kpayAmountXof, 10) / rate).toLocaleString('fr-FR')} sats`
                  : 'Choisis un montant ou tape le tien'}
                accessibilityLabel="Montant K-PAY en FCFA"
              />

              {/* Flow steps */}
              <View style={styles.flowRail}>
                {['Choisir le montant', 'Payer avec K-PAY', 'Recevoir les sats'].map((step, index) => (
                  <View key={step} style={styles.flowItem}>
                    <View style={styles.flowDot}>
                      <Text style={[textStyle('micro', colors.brand[950])]}>{index + 1}</Text>
                    </View>
                    <Text style={[textStyle('micro', colors.inkSoft), { textAlign: 'center' }]}>{step}</Text>
                  </View>
                ))}
              </View>

              <Button
                label="Payer avec K-PAY"
                leftIcon={<IconBolt size={16} color={colors.brand[950]} strokeWidth={2} />}
                onPress={handleKPayCheckout}
                loading={isLoading}
                variant="primary"
              />
            </View>

            <View style={styles.infoBox}>
              <Text style={[textStyle('caption', colors.brand[700])]}>
                K-PAY ouvre un checkout sécurisé. Une fois le paiement confirmé, le backend reçoit le webhook et crédite automatiquement les sats dans l'app.
              </Text>
            </View>
          </View>
        )}

        {mode === 'withdraw' && (
          <View style={{ gap: spacing.md }}>
            {/* Provider grid */}
            <View style={[styles.card, elevation.card]}>
              <Text style={[textStyle('h4', colors.ink)]}>Opérateur</Text>
              <View style={styles.providerGrid}>
                {PROVIDERS.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.providerBtn, provider === p.id && { borderColor: p.color, backgroundColor: `${p.color}18` }]}
                    onPress={() => setProvider(p.id)}
                    accessibilityLabel={p.name}
                  >
                    <View style={[styles.providerDot, { backgroundColor: p.color }]} />
                    <Text style={[textStyle('captionMd', colors.ink), { fontFamily: provider === p.id ? 'Poppins_600SemiBold' : 'Poppins_400Regular' }]}>
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Withdraw form */}
            <View style={[styles.card, elevation.card]}>
              <View style={styles.cardHeader}>
                <View style={styles.cardIconWrap}>
                  <IconMobile size={18} color={colors.brand[600]} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={[textStyle('h3', colors.ink)]}>Retirer sats en XOF</Text>
                  <Text style={[textStyle('caption', colors.inkSoft)]}>Via IziChangePay</Text>
                </View>
              </View>
              <View style={styles.infoBox}>
                <Text style={[textStyle('caption', colors.brand[700])]}>
                  Via <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>IziChangePay</Text> — vos sats sont convertis et envoyés en MoMo sur votre téléphone.
                </Text>
              </View>
              <Input
                label="Montant (sats)"
                placeholder="10 000"
                value={amountSats}
                onChangeText={setAmountSats}
                keyboardType="numeric"
                hint={amountSats && !isNaN(parseInt(amountSats, 10)) ? `≈ ${Math.round(parseInt(amountSats) * rate).toLocaleString('fr-FR')} XOF` : 'Minimum 1 000 sats'}
                accessibilityLabel="Montant en sats"
              />
              <Input
                label="Numéro de téléphone"
                placeholder="+225 07 00 00 00"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                accessibilityLabel="Numéro téléphone"
              />
              <Button label="Retirer en MoMo" onPress={handleWithdraw} loading={isLoading} variant="secondary" />
            </View>
          </View>
        )}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },

  modeRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.base,
    marginTop: spacing.base,
    backgroundColor: colors.surface,
    borderRadius: radius.button,
    borderWidth: 1, borderColor: colors.borderLight,
    overflow: 'hidden', padding: 3,
  },
  modeBtn: {
    flex: 1, height: 44, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center',
    gap: spacing.xs, borderRadius: radius.button - 2,
  },
  modeBtnActive: { backgroundColor: colors.brand[100] },

  content: { padding: spacing.base, gap: spacing.md },

  heroCard: {
    borderRadius: radius.lg, padding: spacing.lg,
    backgroundColor: colors.brand[900], gap: spacing.md,
    borderWidth: 1, borderColor: colors.brand[700],
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroBadge: {
    backgroundColor: colors.gold[500], paddingHorizontal: spacing.sm,
    paddingVertical: 6, borderRadius: radius.pill,
  },
  heroBadgeText: { color: colors.brand[950], fontFamily: 'Poppins_700Bold', fontSize: 12, letterSpacing: 0.6 },
  heroMiniTag: {
    borderWidth: 1, borderColor: colors.brand[500],
    paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: radius.pill,
  },
  heroTitle: { marginTop: spacing.xs },
  summaryCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: radius.card, padding: spacing.md,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', gap: 4,
  },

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

  quickAmounts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickAmountBtn: {
    borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.borderLight,
    backgroundColor: colors.bg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 40,
  },
  quickAmountBtnActive: { backgroundColor: colors.brand[700], borderColor: colors.brand[600] },

  flowRail: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  flowItem: { flex: 1, alignItems: 'center', gap: spacing.xs },
  flowDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.gold[500], alignItems: 'center', justifyContent: 'center',
  },

  providerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  providerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    borderWidth: 1.5, borderColor: colors.borderLight,
    borderRadius: radius.button, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 40,
  },
  providerDot: { width: 10, height: 10, borderRadius: 5 },
});
