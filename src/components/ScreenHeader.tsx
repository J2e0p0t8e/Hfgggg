import React from 'react';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, spacing, textStyle, radius } from '@/constants/theme';
import { IconChevronLeft, LogoBolt } from './Icons';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  showBack?: boolean;
  dark?: boolean;
}

export function ScreenHeader({ title, subtitle, right, showBack = false, dark = true }: ScreenHeaderProps) {
  const titleColor    = dark ? colors.surface : colors.ink;
  const subtitleColor = dark ? colors.brand[300] : colors.inkSoft;
  const bgColor       = dark ? colors.brand[900] : colors.bg;

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      {/* Logo ou bouton back */}
      {showBack ? (
        <TouchableOpacity
          style={[styles.iconBtn, { borderColor: dark ? colors.brand[700] : colors.border }]}
          onPress={() => router.back()}
          accessibilityLabel="Retour"
        >
          <IconChevronLeft size={20} color={titleColor} />
        </TouchableOpacity>
      ) : (
        <View style={styles.logoBadge}>
          <LogoBolt size={36} />
        </View>
      )}

      {/* Texte */}
      <View style={styles.content}>
        <Text style={[textStyle('h2', titleColor)]} numberOfLines={1}>{title}</Text>
        {subtitle ? (
          <Text style={[textStyle('caption', subtitleColor)]} numberOfLines={1}>{subtitle}</Text>
        ) : null}
      </View>

      {/* Slot droit */}
      {right ? <View style={styles.right}>{right}</View> : <View style={styles.rightPlaceholder} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logoBadge: {
    width: 40, height: 40,
    alignItems: 'center', justifyContent: 'center',
  },
  iconBtn: {
    width: 40, height: 40,
    borderRadius: radius.button,
    borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  content: { flex: 1, gap: 1 },
  right: { alignItems: 'flex-end' },
  rightPlaceholder: { width: 40 },
});
