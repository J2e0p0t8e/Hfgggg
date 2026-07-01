import React, { useRef } from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator,
  StyleSheet, View, Animated, Platform,
} from 'react-native';
import { colors, radius, spacing, textStyle, elevation } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ReactNode;
  accessibilityLabel?: string;
}

const variantConfig: Record<ButtonVariant, {
  bg: string; bgDisabled: string;
  text: string; textDisabled: string;
  border?: string;
}> = {
  primary: {
    bg: colors.gold[500], bgDisabled: colors.gold[200],
    text: colors.brand[950], textDisabled: colors.brand[300],
  },
  secondary: {
    bg: colors.brand[700], bgDisabled: colors.brand[200],
    text: '#FFFFFF', textDisabled: colors.brand[300],
  },
  ghost: {
    bg: 'transparent', bgDisabled: 'transparent',
    text: colors.brand[600], textDisabled: colors.inkMuted,
    border: colors.brand[200],
  },
  outline: {
    bg: 'transparent', bgDisabled: 'transparent',
    text: colors.brand[700], textDisabled: colors.inkMuted,
    border: colors.brand[400],
  },
  danger: {
    bg: colors.error, bgDisabled: colors.errorBg,
    text: '#FFFFFF', textDisabled: colors.error,
  },
};

const sizeConfig = {
  sm: { height: 36, px: spacing.md,  textVariant: 'captionMd' as const },
  md: { height: 48, px: spacing.lg,  textVariant: 'bodyMedium' as const },
  lg: { height: 56, px: spacing.xl,  textVariant: 'h4' as const },
};

export function Button({
  label, onPress, variant = 'primary', loading = false,
  disabled = false, fullWidth = true, size = 'md',
  leftIcon, accessibilityLabel,
}: ButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const cfg  = variantConfig[variant];
  const sz   = sizeConfig[size];
  const isDisabled = disabled || loading;

  function onPressIn() {
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 50, bounciness: 2 }).start();
  }
  function onPressOut() {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 4 }).start();
  }

  return (
    <Animated.View style={[{ transform: [{ scale }] }, fullWidth && { alignSelf: 'stretch' }]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={isDisabled}
        activeOpacity={1}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: isDisabled }}
        style={[
          styles.base,
          {
            height: sz.height,
            paddingHorizontal: sz.px,
            backgroundColor: isDisabled ? cfg.bgDisabled : cfg.bg,
            borderWidth: cfg.border ? 1.5 : 0,
            borderColor: cfg.border ?? 'transparent',
            opacity: isDisabled ? 0.6 : 1,
          },
          !isDisabled && variant === 'primary' && elevation.niveau2,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={isDisabled ? cfg.textDisabled : cfg.text} size="small" />
        ) : (
          <View style={styles.inner}>
            {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
            <Text style={[textStyle(sz.textVariant, isDisabled ? cfg.textDisabled : cfg.text), styles.label]}>
              {label}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  inner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  leftIcon: { marginRight: 2 },
  label: { fontWeight: '600' },
});
