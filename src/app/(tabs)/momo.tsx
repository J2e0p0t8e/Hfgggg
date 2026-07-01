import { useState, useEffect, useRef } from 'react';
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
import { IconMobile, IconArrowDownLeft, IconArrowUpRight, IconBolt, IconSend } from '@/components/Icons';

/**
 * ERR-011 : Lien K-Pay statique chargé depuis le backend (/api/kpay/static-link).
 * Un fallback local est utilisé si le backend n'est pas joignable.
 */
const KPAY_STATIC_LINK_FALLBACK = 'https://kpay.site/pay/link/sat-payment-8428c8';

const MIN_WITHDRAW_SATS = 1_000;

type Mode     = 'deposit' | 'withdraw';
type Provider = 'wave' | 'orange' | 'mtn' | 'moov';

// Résultat d'un retrait réussi
type WithdrawResult = {
  orderId:    string;
  amountXof:  number;
  amountSats: number;
  feeSats:    number;
  phone:      string;
  provider:   string;
};

const QUICK_XOF_AMOUNTS = [1000, 2500, 5000, 10000] as const;
const QUICK_SAT_AMOUNTS = [1_000, 5_000, 10_000, 50_000] as const;

const PROVIDERS: { id: Provider; name: string; color: string }[] = [
  { id: 'wave',   name: 'Wave',         color: '#1E90FF' },
  { id: 'orange', name: 'Orange Money', color: '#FF6600' },
  { id: 'mtn',    name: 'MTN MoMo',     color: '#FFCC00' },
  { id: 'moov',   name: 'Moov Money',   color: '#00B050' },
];

const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;

export default function MoMoScreen() {
  const [mode, setMode]                     = useState<Mode>('deposit');
  const [provider, setProvider]             = useState<Provider>('wave');
  const [phone, setPhone]                   = useState('');
  const [amountSats, setAmountSats]         = useState('');
  const [kpayAmountXof, setKpayAmountXof]   = useState('');
  const [isLoading, setIsLoading]           = useState(false);
  const [lastWithdraw, setLastWithdraw]     = useState<WithdrawResult | null>(null);
  // ERR-011 : lien K-Pay chargé dynamiquement depuis le backend
  const [kpayStaticLink, setKpayStaticLink] = useState(KPAY_STATIC_LINK_FALLBACK);
  const linkFetchedRef                      = useRef(false);

  const { rate, balanceSats, fetchBalance, fetchRate } = useWalletStore();

  useEffect(() => {
    fetchRate();
    fetchBalance();
    // Charger le lien statique K-Pay depuis le backend (une seule fois)
    if (!linkFetchedRef.current) {
      linkFetchedRef.current = true;
      api.get<{ url: string }>('/api/kpay/static-link')
        .then(({ data }) => { if (data?.url) setKpayStaticLink(data.url); })
        .catch(() => { /* garde le fallback */ });
    }
  }, []);

  // ── Dépôt K-Pay ────────────────────────────────────────────────────────────
  async function handleKPayCheckout() {
    const amountXof = parseInt(kpayAmountXof, 10);
    if (!kpayAmountXof || isNaN(amountXof) || amountXof <= 0) {
      Alert.alert('Montant invalide', 'Entrez un montant en FCFA.');
      return;
    }
    setIsLoading(true);
    try {
      const { data } = await api.get<{ checkoutUrl: string; static?: boolean; error?: string }>(
        '/api/kpay/checkout', { params: { amountXof } },
      );
      if (data.error) {
        await Linking.openURL(kpayStaticLink);
        return;
      }
      await Linking.openURL(data.checkoutUrl);
    } catch {
      try { await Linking.openURL(kpayStaticLink); } catch { /* ignore */ }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStaticKPay() {
    await Linking.openURL(kpayStaticLink);
  }

  // ── Retrait IziChangePay ───────────────────────────────────────────────────
  async function handleWithdraw() {
    const sats = parseInt(amountSats, 10);
    if (!phone.trim()) {
      Alert.alert('Numéro manquant', 'Entrez votre numéro de téléphone.');
      return;
    }
    if (!amountSats || isNaN(sats) || sats < MIN_WITHDRAW_SATS) {
      Alert.alert('Montant invalide', `Minimum ${MIN_WITHDRAW_SATS.toLocaleString('fr-FR')} sats.`);
      return;
    }
    if (sats > balanceSats) {
      Alert.alert(
        'Solde insuffisant',
        `Vous avez ${balanceSats.toLocaleString('fr-FR')} sats disponibles.`,
      );
      return;
    }

    const estimatedXof = Math.round(sats * rate);
    const pName = PROVIDERS.find((p) => p.id === provider)?.name ?? provider;

    Alert.alert(
      'Confirmer le retrait',
      [
        `${sats.toLocaleString('fr-FR')} sats`,
        `≈ ${estimatedXof.toLocaleString('fr-FR')} FCFA`,
        `Vers : ${phone.trim()}`,
        `Via : ${pName}`,
      ].join('\n'),
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: async () => {
            setIsLoading(true);
            setLastWithdraw(null);
            try {
              const { data } = await api.post<WithdrawResult & { error?: string }>(
                '/api/payments/withdraw',
                { amountSats: sats, phone: phone.trim(), provider },
              );
              setLastWithdraw(data);
              setAmountSats('');
              setPhone('');
              fetchBalance();
            } catch (e: any) {
              const msg = e?.response?.data?.error ?? e?.message ?? 'Erreur lors du retrait.';
              Alert.alert('Retrait échoué', msg);
            } finally {
              setIsLoading(false);
            }
          },
        },
      ],
    );
  }

  // ── Dérivés calcul ─────────────────────────────────────────────────────────
  const satsInput      = parseInt(amountSats, 10);
  const xofEstimate    = !isNaN(satsInput) && satsInput > 0 ? Math.round(satsInput * rate) : 0;
  const balancePercent = balanceSats > 0 && !isNaN(satsInput) && satsInput > 0
    ? Math.min(100, Math.round((satsInput / balanceSats) * 100))
    : 0;
  const isOverBalance  = !isNaN(satsInput) && satsInput > balanceSats;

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

        {/* ── MODE DÉPÔT ─────────────────────────────────────────────────── */}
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
                  {kpayAmountXof && !isNaN(parseInt(kpayAmountXof, 10))
                    ? `${parseInt(kpayAmountXof, 10).toLocaleString('fr-FR')} FCFA`
                    : '0 FCFA'}
                </Text>
                <Text style={[textStyle('captionMd', colors.gold[300])]}>
                  ≈ {kpayAmountXof && !isNaN(parseInt(kpayAmountXof, 10))
                    ? Math.floor(parseInt(kpayAmountXof, 10) / rate).toLocaleString('fr-FR')
                    : '0'} sats
                </Text>
              </View>
            </View>

            {/* Sélection montant */}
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
                label="Montant personnalisé (FCFA)"
                placeholder="5000"
                value={kpayAmountXof}
                onChangeText={setKpayAmountXof}
                keyboardType="numeric"
                hint={kpayAmountXof && !isNaN(parseInt(kpayAmountXof, 10))
                  ? `≈ ${Math.floor(parseInt(kpayAmountXof, 10) / rate).toLocaleString('fr-FR')} sats`
                  : 'Choisis un montant ou tape le tien'}
                accessibilityLabel="Montant K-PAY en FCFA"
              />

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
              <Button
                label="Lien de paiement fixe"
                onPress={handleStaticKPay}
                variant="secondary"
              />
            </View>

            <View style={styles.infoBox}>
              <Text style={[textStyle('caption', colors.brand[700])]}>
                K-PAY ouvre un checkout sécurisé. Les sats arrivent automatiquement dans votre wallet une fois le paiement confirmé.{'\n'}
                <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>Lien fixe : </Text>
                <Text
                  style={[textStyle('caption', colors.brand[500]), { textDecorationLine: 'underline' }]}
                  onPress={handleStaticKPay}
                >
                  kpay.site/pay/link/sat-payment-8428c8
                </Text>
              </Text>
            </View>
          </View>
        )}

        {/* ── MODE RETRAIT ───────────────────────────────────────────────── */}
        {mode === 'withdraw' && (
          <View style={{ gap: spacing.md }}>

            {/* Solde disponible */}
            <View style={[styles.balanceBar, elevation.card]}>
              <View>
                <Text style={[textStyle('caption', colors.inkSoft)]}>Solde disponible</Text>
                <Text style={[textStyle('bodyMedium', colors.ink)]}>
                  {balanceSats.toLocaleString('fr-FR')} sats
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[textStyle('caption', colors.inkSoft)]}>≈ en FCFA</Text>
                <Text style={[textStyle('bodyMedium', colors.gold[600])]}>
                  {Math.round(balanceSats * rate).toLocaleString('fr-FR')} FCFA
                </Text>
              </View>
            </View>

            {/* Résultat du dernier retrait */}
            {lastWithdraw && (
              <View style={styles.successBox}>
                <Text style={[textStyle('bodyMedium', colors.success)]}>Retrait initié</Text>
                <Text style={[textStyle('caption', colors.inkSoft)]}>
                  {lastWithdraw.amountXof.toLocaleString('fr-FR')} FCFA en route vers {lastWithdraw.phone}
                </Text>
                <Text style={[textStyle('caption', colors.inkSoft)]}>
                  Frais : {lastWithdraw.feeSats} sats
                </Text>
                <Text style={[textStyle('micro', colors.inkMuted)]}>
                  Réf : {lastWithdraw.orderId}
                </Text>
              </View>
            )}

            {/* Opérateur */}
            <View style={[styles.card, elevation.card]}>
              <Text style={[textStyle('h4', colors.ink)]}>Opérateur</Text>
              <View style={styles.providerGrid}>
                {PROVIDERS.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.providerBtn,
                      provider === p.id && { borderColor: p.color, backgroundColor: `${p.color}18` },
                    ]}
                    onPress={() => setProvider(p.id)}
                    accessibilityLabel={p.name}
                  >
                    <View style={[styles.providerDot, { backgroundColor: p.color }]} />
                    <Text style={[
                      textStyle('captionMd', colors.ink),
                      { fontFamily: provider === p.id ? 'Poppins_600SemiBold' : 'Poppins_400Regular' },
                    ]}>
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Formulaire retrait */}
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

              {/* Montants rapides en sats */}
              <Text style={[textStyle('captionMd', colors.inkSoft)]}>Montants rapides</Text>
              <View style={styles.quickAmounts}>
                {QUICK_SAT_AMOUNTS.map((value) => {
                  const active  = parseInt(amountSats, 10) === value;
                  const disabled = value > balanceSats;
                  return (
                    <TouchableOpacity
                      key={value}
                      style={[
                        styles.quickAmountBtn,
                        active && styles.quickAmountBtnActive,
                        disabled && styles.quickAmountBtnDisabled,
                      ]}
                      onPress={() => !disabled && setAmountSats(String(value))}
                      accessibilityLabel={`${value.toLocaleString('fr-FR')} sats`}
                      disabled={disabled}
                    >
                      <Text style={[textStyle('captionMd', disabled ? colors.inkMuted : active ? '#FFFFFF' : colors.ink)]}>
                        {value >= 1000 ? `${value / 1000}k` : value} sats
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Input montant */}
              <Input
                label="Montant (sats)"
                placeholder="10 000"
                value={amountSats}
                onChangeText={setAmountSats}
                keyboardType="numeric"
                hint={
                  isOverBalance
                    ? `Solde insuffisant (max ${balanceSats.toLocaleString('fr-FR')} sats)`
                    : xofEstimate > 0
                      ? `≈ ${xofEstimate.toLocaleString('fr-FR')} FCFA reçus`
                      : `Min ${MIN_WITHDRAW_SATS.toLocaleString('fr-FR')} sats · Solde : ${balanceSats.toLocaleString('fr-FR')} sats`
                }
                accessibilityLabel="Montant en sats"
              />

              {/* Barre de proportion du solde */}
              {balancePercent > 0 && !isOverBalance && (
                <View style={styles.progressWrap}>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${balancePercent}%` as any }]} />
                  </View>
                  <Text style={[textStyle('micro', colors.inkMuted)]}>
                    {balancePercent}% de votre solde
                  </Text>
                </View>
              )}

              {/* Récapitulatif */}
              {xofEstimate > 0 && !isOverBalance && (
                <View style={styles.recapBox}>
                  <View style={styles.recapRow}>
                    <Text style={[textStyle('caption', colors.inkSoft)]}>Vous retirez</Text>
                    <Text style={[textStyle('captionMd', colors.ink)]}>
                      {satsInput.toLocaleString('fr-FR')} sats
                    </Text>
                  </View>
                  <View style={styles.recapRow}>
                    <Text style={[textStyle('caption', colors.inkSoft)]}>Vous recevez</Text>
                    <Text style={[textStyle('captionMd', colors.success)]}>
                      ≈ {xofEstimate.toLocaleString('fr-FR')} FCFA
                    </Text>
                  </View>
                  <View style={styles.recapRow}>
                    <Text style={[textStyle('caption', colors.inkSoft)]}>Via</Text>
                    <Text style={[textStyle('captionMd', colors.ink)]}>
                      {PROVIDERS.find((p) => p.id === provider)?.name}
                    </Text>
                  </View>
                </View>
              )}

              <Input
                label="Numéro de téléphone"
                placeholder="+225 07 00 00 00"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                accessibilityLabel="Numéro téléphone"
              />

              <Button
                label="Retirer en MoMo"
                leftIcon={<IconSend size={16} color="#FFFFFF" strokeWidth={2} />}
                onPress={handleWithdraw}
                loading={isLoading}
                variant="secondary"
                disabled={isOverBalance || !amountSats || !phone.trim()}
              />
            </View>

            <View style={styles.infoBox}>
              <Text style={[textStyle('caption', colors.brand[700])]}>
                Via <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>IziChangePay</Text> — vos sats sont convertis au taux du marché et envoyés en MoMo sur votre numéro. Délai habituel : 1 à 5 minutes.
              </Text>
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

  // Balance bar (retrait)
  balanceBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: radius.card,
    padding: spacing.md, borderWidth: 1, borderColor: colors.borderLight,
  },

  // Success box
  successBox: {
    backgroundColor: colors.successBg, borderRadius: radius.card,
    padding: spacing.md, gap: 4,
    borderWidth: 1, borderColor: colors.success + '44',
  },

  // Cards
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

  // Hero deposit card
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

  // Quick amounts
  quickAmounts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickAmountBtn: {
    borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.borderLight,
    backgroundColor: colors.bg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 40,
  },
  quickAmountBtnActive:   { backgroundColor: colors.brand[700], borderColor: colors.brand[600] },
  quickAmountBtnDisabled: { opacity: 0.35 },

  // Flow steps
  flowRail: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  flowItem: { flex: 1, alignItems: 'center', gap: spacing.xs },
  flowDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.gold[500], alignItems: 'center', justifyContent: 'center',
  },

  // Providers
  providerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  providerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    borderWidth: 1.5, borderColor: colors.borderLight,
    borderRadius: radius.button, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 40,
  },
  providerDot: { width: 10, height: 10, borderRadius: 5 },

  // Progress bar
  progressWrap: { gap: 4 },
  progressTrack: {
    height: 4, backgroundColor: colors.borderLight,
    borderRadius: 2, overflow: 'hidden',
  },
  progressFill: {
    height: 4, backgroundColor: colors.brand[500],
    borderRadius: 2,
  },

  // Recap box
  recapBox: {
    backgroundColor: colors.bg, borderRadius: radius.button,
    padding: spacing.md, borderWidth: 1, borderColor: colors.borderLight, gap: spacing.xs,
  },
  recapRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
