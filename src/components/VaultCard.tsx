import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors, radius, spacing, textStyle, elevation } from '@/constants/theme';
import { Badge } from './Badge';
import { IconLock, IconUnlock, IconCheck } from './Icons';

interface VaultCardProps {
  name: string;
  emoji?: string;
  currentSats: number;
  targetSats: number;
  currentXof: number;
  lockedUntil: string;
  status: 'ACTIVE' | 'UNLOCKED' | 'COMPLETED';
}

function daysLeft(iso: string) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

const statusConfig = {
  ACTIVE:    { variant: 'brand' as const,   label: 'En cours', Icon: IconLock },
  UNLOCKED:  { variant: 'gold' as const,    label: 'Débloqué', Icon: IconUnlock },
  COMPLETED: { variant: 'success' as const, label: 'Atteint',  Icon: IconCheck },
};

export function VaultCard({ name, currentSats, targetSats, currentXof, lockedUntil, status }: VaultCardProps) {
  const pct  = Math.min(100, targetSats > 0 ? Math.round((currentSats / targetSats) * 100) : 0);
  const days = daysLeft(lockedUntil);
  const sc   = statusConfig[status];
  const Icon = sc.Icon;

  // Animation de la barre de progression
  const progressAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: pct / 100,
      duration: 800,
      delay: 200,
      useNativeDriver: false,
    }).start();
  }, [pct]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.card, elevation.card]}>
      {/* Accentuation gauche colorée */}
      <View style={[
        styles.accent,
        { backgroundColor: status === 'COMPLETED' ? colors.success : status === 'UNLOCKED' ? colors.gold[400] : colors.brand[500] }
      ]} />

      <View style={styles.body}>
        {/* Ligne titre + badge */}
        <View style={styles.topRow}>
          <View style={styles.nameRow}>
            <View style={[styles.iconWrap, { backgroundColor: colors.brand[100] }]}>
              <Icon size={16} color={colors.brand[600]} />
            </View>
            <Text style={[textStyle('h4', colors.ink)]} numberOfLines={1}>{name}</Text>
          </View>
          <Badge label={sc.label} variant={sc.variant} dot />
        </View>

        {/* Montants */}
        <View style={styles.amountRow}>
          <Text style={[textStyle('amountSm', colors.ink)]}>
            {currentSats.toLocaleString('fr-FR')}
            <Text style={[textStyle('caption', colors.inkSoft)]}> sats</Text>
          </Text>
          <Text style={[textStyle('caption', colors.inkSoft)]}>
            {(currentXof).toLocaleString('fr-FR')} FCFA
          </Text>
        </View>

        {/* Barre de progression */}
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth as any }]} />
        </View>
        <View style={styles.progressLabels}>
          <Text style={[textStyle('micro', colors.brand[500])]}>
            {pct}%
          </Text>
          <Text style={[textStyle('micro', colors.inkMuted)]}>
            / {targetSats.toLocaleString('fr-FR')} sats
          </Text>
        </View>

        {/* Date */}
        <View style={styles.dateRow}>
          <Icon size={12} color={status === 'ACTIVE' && days > 0 ? colors.inkSoft : colors.gold[500]} />
          <Text style={[textStyle('micro', status === 'ACTIVE' && days > 0 ? colors.inkSoft : colors.gold[600])]}>
            {status === 'ACTIVE'
              ? days > 0 ? `Déblocage dans ${days} j — ${fmtDate(lockedUntil)}` : 'Prêt à débloquer'
              : fmtDate(lockedUntil)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  accent: {
    width: 4,
    borderRadius: 2,
    marginVertical: spacing.md,
    marginLeft: spacing.sm,
  },
  body: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  iconWrap: {
    width: 28, height: 28,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  progressTrack: {
    height: 4,
    backgroundColor: colors.bgDeep,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.brand[500],
    borderRadius: radius.pill,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -2,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});
