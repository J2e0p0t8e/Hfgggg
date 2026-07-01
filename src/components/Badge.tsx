import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing, textStyle } from '@/constants/theme';

export type BadgeVariant = 'success' | 'error' | 'warning' | 'info' | 'gold' | 'brand' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  leftIcon?: React.ReactNode;
  dot?: boolean;
}

const variantMap: Record<BadgeVariant, { bg: string; text: string; dot: string }> = {
  success: { bg: colors.successBg, text: colors.success,   dot: colors.success },
  error:   { bg: colors.errorBg,   text: colors.error,     dot: colors.error },
  warning: { bg: colors.warningBg, text: colors.warning,   dot: colors.warning },
  info:    { bg: colors.infoBg,    text: colors.info,      dot: colors.info },
  gold:    { bg: colors.gold[100], text: colors.gold[600],  dot: colors.gold[500] },
  brand:   { bg: colors.brand[100],text: colors.brand[700], dot: colors.brand[500] },
  neutral: { bg: colors.bgDeep,    text: colors.inkSoft,   dot: colors.inkMuted },
};

export function Badge({ label, variant = 'brand', leftIcon, dot = false }: BadgeProps) {
  const v = variantMap[variant];
  return (
    <View style={[styles.base, { backgroundColor: v.bg }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: v.dot }]} /> : null}
      {leftIcon ? <View>{leftIcon}</View> : null}
      <Text style={[textStyle('micro', v.text), { fontWeight: '600' }]}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    gap: 5,
  },
  dot: {
    width: 6, height: 6,
    borderRadius: 3,
  },
});
