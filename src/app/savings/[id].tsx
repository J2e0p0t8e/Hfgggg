import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Alert, StyleSheet, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { SavingsStatus } from '@/types';
import { VaultCard } from '@/components/VaultCard';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Badge } from '@/components/Badge';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { useSavingsStore } from '@/store/savingsStore';
import { useWalletStore } from '@/store/walletStore';
import { IconChevronLeft, IconLock, IconUnlock, IconBolt } from '@/components/Icons';

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}
function daysLeft(iso: string) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;

export default function SavingsGoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { goals, isLoading, fetchGoals, deposit, unlock } = useSavingsStore();
  const { rate, fetchBalance } = useWalletStore();

  const [depositAmount, setDepositAmount] = useState('');
  const [isDepositing, setIsDepositing]   = useState(false);
  const [isUnlocking, setIsUnlocking]     = useState(false);

  useEffect(() => { if (goals.length === 0) fetchGoals(); }, []);

  const goal = goals.find((g) => g.id === id);

  if (isLoading && !goal) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.brand[500]} />
      </View>
    );
  }

  if (!goal) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}>
        <IconLock size={48} color={colors.inkMuted} strokeWidth={1.4} />
        <Text style={[textStyle('h2', colors.ink), { marginTop: spacing.md }]}>Coffre introuvable</Text>
        <Text style={[textStyle('body', colors.inkSoft), { marginTop: spacing.xs, textAlign: 'center' }]}>
          Cet objectif n'existe pas ou a été supprimé.
        </Text>
        <View style={{ marginTop: spacing.lg }}>
          <Button label="Retour" onPress={() => router.back()} variant="ghost" fullWidth={false} />
        </View>
      </SafeAreaView>
    );
  }

  const days       = daysLeft(goal.locked_until);
  const isUnlocked = days === 0 || goal.status === SavingsStatus.UNLOCKED;

  async function handleDeposit() {
    const sats = parseInt(depositAmount, 10);
    if (!depositAmount || isNaN(sats) || sats <= 0) { Alert.alert('Montant invalide', 'Entrez un montant en sats.'); return; }
    setIsDepositing(true);
    try {
      await deposit(goal!.id, sats);
      fetchBalance();
      Alert.alert('Dépôt effectué', `${sats.toLocaleString()} sats ajoutés à votre coffre.`);
      setDepositAmount('');
    } catch (e: any) {
      Alert.alert('Erreur', e?.response?.data?.error ?? 'Erreur lors du dépôt.');
    } finally { setIsDepositing(false); }
  }

  async function handleWithdraw() {
    if (!isUnlocked) {
      Alert.alert('Coffre verrouillé', `Ce coffre sera débloqué dans ${days} jour${days > 1 ? 's' : ''}, le ${fmtDate(goal!.locked_until)}.`);
      return;
    }
    Alert.alert(
      'Retirer les sats',
      `Voulez-vous retirer ${goal!.current_amount_sats.toLocaleString()} sats vers votre wallet principal ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Retirer', style: 'destructive', onPress: async () => {
            setIsUnlocking(true);
            try {
              await unlock(goal!.id);
              fetchBalance();
              Alert.alert('Retrait effectué', 'Vos sats sont revenus sur votre wallet principal.');
            } catch (e: any) {
              Alert.alert('Erreur', e?.response?.data?.error ?? 'Retrait échoué.');
            } finally { setIsUnlocking(false); }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.root}>
      <SafeWrapper edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            accessibilityLabel="Retour"
          >
            <IconChevronLeft size={20} color='#FFFFFF' strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={[textStyle('h3', '#FFFFFF')]}>Détail du coffre</Text>
        </View>
      </SafeWrapper>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <VaultCard
          name={goal.name}
          emoji={goal.emoji}
          currentSats={goal.current_amount_sats}
          targetSats={goal.target_amount_sats}
          currentXof={Math.round(goal.current_amount_sats * rate)}
          lockedUntil={goal.locked_until}
          status={goal.status}
        />

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Épargné',  value: `${goal.current_amount_sats.toLocaleString()} sats` },
            { label: 'Objectif', value: `${goal.target_amount_sats.toLocaleString()} sats` },
            { label: 'Restant',  value: `${Math.max(0, goal.target_amount_sats - goal.current_amount_sats).toLocaleString()} sats` },
          ].map(({ label, value }) => (
            <View key={label} style={[styles.statCard, elevation.card]}>
              <Text style={[textStyle('caption', colors.inkSoft)]}>{label}</Text>
              <Text style={[textStyle('captionMd', colors.ink)]} numberOfLines={1}>{value}</Text>
            </View>
          ))}
        </View>

        {/* Lock status */}
        <View style={[styles.lockCard, elevation.card]}>
          {isUnlocked
            ? <IconUnlock size={24} color={colors.gold[500]} strokeWidth={1.8} />
            : <IconLock size={24} color={colors.brand[500]} strokeWidth={1.8} />
          }
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[textStyle('bodyMedium', colors.ink)]}>
              {isUnlocked ? 'Coffre débloqué' : `Déblocage dans ${days} jour${days > 1 ? 's' : ''}`}
            </Text>
            <Text style={[textStyle('caption', colors.inkSoft)]}>{fmtDate(goal.locked_until)}</Text>
          </View>
          <Badge
            label={isUnlocked ? 'Disponible' : 'Verrouillé'}
            variant={isUnlocked ? 'gold' : 'brand'}
          />
        </View>

        {/* Deposit */}
        <View style={[styles.card, elevation.card]}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconWrap}>
              <IconBolt size={16} color={colors.brand[600]} strokeWidth={2} />
            </View>
            <Text style={[textStyle('h4', colors.ink)]}>Déposer des sats</Text>
          </View>
          <View style={styles.depositRow}>
            <Input
              placeholder="Montant en sats"
              value={depositAmount}
              onChangeText={setDepositAmount}
              keyboardType="numeric"
              style={{ flex: 1 }}
              accessibilityLabel="Champ montant à déposer"
            />
            <Button
              label="OK"
              onPress={handleDeposit}
              loading={isDepositing}
              variant="secondary"
              fullWidth={false}
            />
          </View>
        </View>

        {/* Withdraw */}
        <Button
          label={
            isUnlocking ? 'Retrait en cours…'
              : isUnlocked ? 'Retirer les sats'
                : `Verrouillé — encore ${days}j`
          }
          onPress={handleWithdraw}
          variant={isUnlocked ? 'danger' : 'outline'}
          disabled={!isUnlocked || isUnlocking}
          loading={isUnlocking}
        />

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },

  header: {
    backgroundColor: colors.brand[900], flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.base, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.brand[700],
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },

  content:  { padding: spacing.base, gap: spacing.md, paddingBottom: spacing.xxl },

  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statCard: {
    flex: 1, backgroundColor: colors.surface, borderRadius: radius.card,
    padding: spacing.md, gap: 2, borderWidth: 1, borderColor: colors.borderLight,
  },

  lockCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.md,
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    borderWidth: 1, borderColor: colors.borderLight,
  },

  card: {
    backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.lg,
    gap: spacing.md, borderWidth: 1, borderColor: colors.borderLight,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardIconWrap: {
    width: 28, height: 28, borderRadius: radius.xs,
    backgroundColor: colors.brand[100], alignItems: 'center', justifyContent: 'center',
  },
  depositRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' },
});
