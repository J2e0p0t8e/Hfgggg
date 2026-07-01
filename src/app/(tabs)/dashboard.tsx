import { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  RefreshControl, StyleSheet, Platform, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { TransactionStatus, TransactionType } from '@/types';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Badge } from '@/components/Badge';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import {
  IconArrowUpRight, IconArrowDownLeft, IconSavings, IconMobile,
  IconCashu, IconBolt, IconSend, IconTrendUp,
} from '@/components/Icons';


function fmtSats(n: number) { return n.toLocaleString('fr-FR') + ' sats'; }
function fmtXof(n: number)  { return '≈ ' + n.toLocaleString('fr-FR') + ' FCFA'; }
function relDate(iso: string) {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000);
  if (h < 1) return 'À l\'instant';
  if (h < 24) return `Il y a ${h}h`;
  return `Il y a ${Math.floor(h / 24)}j`;
}
function isCredit(type: TransactionType) {
  return type === TransactionType.RECEIVE || type === TransactionType.CASHU_IN;
}

function TxIcon({ type }: { type: TransactionType }) {
  const credit = isCredit(type);
  const isSaving = type === TransactionType.DEPOSIT_SAVING;
  const bg = isSaving ? colors.gold[100] : credit ? colors.successBg : colors.errorBg;
  const ic = isSaving ? colors.gold[600] : credit ? colors.success : colors.error;
  return (
    <View style={[styles.txIconWrap, { backgroundColor: bg }]}>
      {isSaving
        ? <IconSavings size={16} color={ic} strokeWidth={2} />
        : credit
          ? <IconArrowDownLeft size={16} color={ic} strokeWidth={2} />
          : <IconArrowUpRight size={16} color={ic} strokeWidth={2} />
      }
    </View>
  );
}

// ── Carte de balance animée ───────────────────────────────────────────────────
function BalanceCard({ balanceSats, balanceXof, lnAddress }: { balanceSats: number; balanceXof: number; lnAddress?: string }) {
  const shimmer = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 2400, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 2400, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });

  return (
    <View style={[styles.balanceCard, elevation.niveau2]}>
      {/* Top row */}
      <View style={styles.balanceTopRow}>
        <View style={styles.balanceBolt}>
          <IconBolt size={14} color={colors.gold[400]} strokeWidth={2} />
          <Text style={[textStyle('micro', colors.gold[300])]}>BITCOIN LIGHTNING</Text>
        </View>
        <View style={styles.trendBadge}>
          <IconTrendUp size={12} color={colors.gold[400]} />
        </View>
      </View>

      {/* Amount */}
      <Animated.Text
        style={[textStyle('amount', '#FFFFFF'), styles.satsAmount, { opacity: shimmerOpacity }]}
        accessibilityLabel={`${balanceSats.toLocaleString()} satoshis`}
      >
        {fmtSats(balanceSats)}
      </Animated.Text>
      <Text style={[textStyle('bodyMedium', colors.gold[300])]}>{fmtXof(balanceXof)}</Text>

      {/* Lightning address */}
      {lnAddress ? (
        <View style={styles.lnAddressRow}>
          <IconBolt size={10} color={colors.brand[300]} />
          <Text style={[textStyle('caption', colors.brand[300])]} numberOfLines={1}>{lnAddress}</Text>
        </View>
      ) : null}

      {/* Quick actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionPrimary]}
          onPress={() => router.push('/(tabs)/transfer')}
          accessibilityLabel="Envoyer des sats"
        >
          <IconSend size={15} color={colors.brand[950]} strokeWidth={2} />
          <Text style={[textStyle('captionMd', colors.brand[950])]}>Envoyer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionSecondary]}
          onPress={() => router.push('/(tabs)/transfer?tab=receive' as any)}
          accessibilityLabel="Recevoir des sats"
        >
          <IconArrowDownLeft size={15} color='#FFFFFF' strokeWidth={2} />
          <Text style={[textStyle('captionMd', '#FFFFFF')]}>Recevoir</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Raccourci ─────────────────────────────────────────────────────────────────
const SHORTCUTS = [
  { Icon: IconSavings, label: 'Épargne', route: '/(tabs)/savings', bg: colors.brand[100], ic: colors.brand[600] },
  { Icon: IconMobile,  label: 'MoMo',    route: '/(tabs)/momo',    bg: colors.gold[100],  ic: colors.gold[600] },
  { Icon: IconCashu,   label: 'Cashu',   route: '/(tabs)/cashu',   bg: colors.successBg,  ic: colors.success },
  { Icon: IconBolt,    label: 'LN',      route: '/(tabs)/transfer',bg: colors.infoBg,     ic: colors.info },
] as const;

function ShortcutBtn({ Icon, label, route, bg, ic }: typeof SHORTCUTS[number]) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={{ transform: [{ scale }], flex: 1 }}>
      <TouchableOpacity
        style={[styles.shortcut, elevation.card]}
        onPress={() => router.push(route as any)}
        onPressIn={() => Animated.spring(scale, { toValue: 0.94, useNativeDriver: true, speed: 50, bounciness: 0 }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 6 }).start()}
        activeOpacity={1}
        accessibilityLabel={label}
      >
        <View style={[styles.shortcutIcon, { backgroundColor: bg }]}>
          <Icon size={20} color={ic} strokeWidth={1.8} />
        </View>
        <Text style={[textStyle('micro', colors.inkSoft)]}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function DashboardScreen() {
  const { balanceSats, balanceXof, transactions, isLoading, fetchBalance, fetchTransactions, fetchRate } = useWalletStore();
  const user = useAuthStore((s) => s.appUser);
  const displayedTxs = transactions.slice(0, 5);

  useEffect(() => { fetchRate(); fetchBalance(); fetchTransactions(); }, []);

  const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;

  return (
    <View style={styles.root}>
      <SafeWrapper edges={['top']}>
        <ScreenHeader
          title={`Bonjour${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
          subtitle="Votre coffre Bitcoin Lightning"
        />
      </SafeWrapper>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => { fetchBalance(); fetchTransactions(); }}
            tintColor={colors.gold[500]}
            colors={[colors.gold[500]]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Balance card */}
        <BalanceCard
          balanceSats={balanceSats}
          balanceXof={balanceXof}
          lnAddress={user?.lnurlAddress ?? user?.lnurl_address}
        />

        {/* Shortcuts */}
        <View style={styles.shortcuts}>
          {SHORTCUTS.map((s) => <ShortcutBtn key={s.label} {...s} />)}
        </View>

        {/* Transaction history */}
        <View style={styles.section}>
          <Text style={[textStyle('h3', colors.ink), styles.sectionTitle]}>
            Dernières transactions
          </Text>
          {displayedTxs.length === 0 ? (
            <View style={[styles.txList, elevation.card, styles.emptyState]}>
              <IconBolt size={28} color={colors.inkMuted} strokeWidth={1.4} />
              <Text style={[textStyle('body', colors.inkMuted), { textAlign: 'center' }]}>
                Aucune transaction pour l'instant.{'\n'}Envoyez ou recevez des sats !
              </Text>
            </View>
          ) : (
            <View style={[styles.txList, elevation.card]}>
              {displayedTxs.map((tx, idx) => (
                <View
                  key={tx.id}
                  style={[styles.txRow, idx < displayedTxs.length - 1 && styles.txBorder]}
                >
                  <TxIcon type={tx.type} />
                  <View style={{ flex: 1 }}>
                    <Text style={[textStyle('bodyMedium', colors.ink)]} numberOfLines={1}>
                      {tx.memo || 'Transaction'}
                    </Text>
                    <Text style={[textStyle('caption', colors.inkMuted)]}>
                      {relDate(tx.created_at)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Text style={[textStyle('bodyMedium', isCredit(tx.type) ? colors.success : colors.error)]}>
                      {isCredit(tx.type) ? '+' : '−'}{tx.amount_sats.toLocaleString()} sats
                    </Text>
                    <Badge
                      label={
                        tx.type === TransactionType.DEPOSIT_SAVING
                          ? 'Épargne'
                          : isCredit(tx.type)
                            ? 'Reçu'
                            : 'Envoyé'
                      }
                      variant={
                        tx.type === TransactionType.DEPOSIT_SAVING
                          ? 'warning'
                          : isCredit(tx.type)
                            ? 'success'
                            : 'error'
                      }
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.base, gap: spacing.lg, paddingBottom: spacing.xxl },

  // Balance card
  balanceCard: {
    backgroundColor: colors.brand[900],
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.brand[700],
  },
  balanceTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceBolt: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  trendBadge: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  satsAmount: { marginTop: spacing.xs },
  lnAddressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 2 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  actionBtn: {
    flex: 1, height: 44, borderRadius: radius.button,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  actionPrimary:   { backgroundColor: colors.gold[500] },
  actionSecondary: { backgroundColor: colors.brand[600] },

  // Shortcuts
  shortcuts: { flexDirection: 'row', gap: spacing.sm },
  shortcut: {
    flex: 1, paddingVertical: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.card,
    alignItems: 'center', gap: spacing.xs,
    borderWidth: 1, borderColor: colors.borderLight,
  },
  shortcutIcon: { width: 40, height: 40, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center' },

  // Transactions
  section:      { gap: spacing.sm },
  sectionTitle: { paddingHorizontal: spacing.xs },
  txList: {
    backgroundColor: colors.surface, borderRadius: radius.card,
    borderWidth: 1, borderColor: colors.borderLight, overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.base, paddingVertical: spacing.md, gap: spacing.sm,
  },
  txBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  txIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: spacing.xl, gap: spacing.md,
  },
});
