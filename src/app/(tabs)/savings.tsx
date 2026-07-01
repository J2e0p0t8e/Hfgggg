import { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform, ActivityIndicator, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { VaultCard } from '@/components/VaultCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { useSavingsStore } from '@/store/savingsStore';
import { useWalletStore } from '@/store/walletStore';
import { IconPlus, IconSavings, IconTrendUp } from '@/components/Icons';

const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;

function AddBtn() {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => router.push('/savings/new')}
        onPressIn={() => Animated.spring(scale, { toValue: 0.92, useNativeDriver: true, speed: 50, bounciness: 2 }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 6 }).start()}
        activeOpacity={1}
        accessibilityLabel="Créer un nouvel objectif"
      >
        <IconPlus size={18} color={colors.brand[700]} strokeWidth={2.2} />
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function SavingsScreen() {
  const { goals, isLoading, fetchGoals } = useSavingsStore();
  const rate = useWalletStore((s) => s.rate);

  useEffect(() => { fetchGoals(); }, []);

  const totalSats = goals.reduce((s, g) => s + g.current_amount_sats, 0);
  const totalXof  = Math.round(totalSats * rate);

  return (
    <View style={styles.root}>
      <SafeWrapper edges={['top']}>
        <ScreenHeader
          title="Épargne"
          subtitle={isLoading ? 'Chargement…' : `${goals.length} coffre${goals.length > 1 ? 's' : ''} actif${goals.length > 1 ? 's' : ''}`}
          right={<AddBtn />}
        />
      </SafeWrapper>

      {isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.brand[500]} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* Summary card */}
          <View style={[styles.summaryCard, elevation.niveau2]}>
            <View style={styles.summaryTopRow}>
              <View style={styles.summaryIconWrap}>
                <IconSavings size={20} color={colors.gold[300]} strokeWidth={1.8} />
              </View>
              <View style={styles.summaryTrend}>
                <IconTrendUp size={14} color={colors.gold[400]} />
              </View>
            </View>
            <Text style={[textStyle('body', colors.brand[200])]}>Total épargné</Text>
            <Text
              style={[textStyle('amountSm', '#FFFFFF')]}
              accessibilityLabel={`${totalSats.toLocaleString()} satoshis au total`}
            >
              {totalSats.toLocaleString('fr-FR')} sats
            </Text>
            <Text style={[textStyle('captionMd', colors.gold[300])]}>
              ≈ {totalXof.toLocaleString('fr-FR')} FCFA
            </Text>
          </View>

          {/* Vault list */}
          {goals.map((goal) => (
            <TouchableOpacity
              key={goal.id}
              onPress={() => router.push(`/savings/${goal.id}` as any)}
              activeOpacity={0.85}
              accessibilityLabel={`Coffre ${goal.name}`}
            >
              <VaultCard
                name={goal.name}
                emoji={goal.emoji}
                currentSats={goal.current_amount_sats}
                targetSats={goal.target_amount_sats}
                currentXof={Math.round(goal.current_amount_sats * rate)}
                lockedUntil={goal.locked_until}
                status={goal.status}
              />
            </TouchableOpacity>
          ))}

          {/* New vault CTA */}
          <TouchableOpacity
            style={styles.newCta}
            onPress={() => router.push('/savings/new')}
            accessibilityLabel="Créer un nouveau coffre d'épargne"
          >
            <IconPlus size={18} color={colors.brand[500]} strokeWidth={2} />
            <Text style={[textStyle('bodyMedium', colors.brand[500])]}>Nouveau coffre</Text>
          </TouchableOpacity>

          <View style={{ height: spacing.xxl }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  loader:  { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.base, gap: spacing.md },

  addBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brand[100],
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: colors.brand[200],
  },

  summaryCard: {
    backgroundColor: colors.brand[900], borderRadius: radius.lg,
    padding: spacing.lg, gap: spacing.xs,
    borderWidth: 1, borderColor: colors.brand[700],
  },
  summaryTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  summaryIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  summaryTrend: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },

  newCta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    borderWidth: 1.5, borderColor: colors.brand[200],
    borderStyle: 'dashed', borderRadius: radius.card,
    paddingVertical: spacing.lg,
    backgroundColor: colors.brand[100],
  },
});
