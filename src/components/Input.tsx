import React, { useState, useRef } from 'react';
import {
  View, TextInput, Text, StyleSheet,
  TextInputProps, Animated, Platform,
} from 'react-native';
import { colors, radius, spacing, textStyle } from '@/constants/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Input({ label, error, hint, style, leftIcon, rightIcon, ...props }: InputProps) {
  const [focused, setFocused] = useState(false);
  const borderAnim = useRef(new Animated.Value(0)).current;

  function handleFocus() {
    setFocused(true);
    Animated.timing(borderAnim, { toValue: 1, duration: 180, useNativeDriver: false }).start();
    props.onFocus?.(null as any);
  }
  function handleBlur() {
    setFocused(false);
    Animated.timing(borderAnim, { toValue: 0, duration: 180, useNativeDriver: false }).start();
    props.onBlur?.(null as any);
  }

  const borderColor = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [error ? colors.error : colors.border, error ? colors.error : colors.brand[500]],
  });

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[textStyle('captionMd', focused ? colors.brand[600] : colors.inkSoft), styles.label]}>
          {label}
        </Text>
      ) : null}

      <Animated.View style={[styles.inputWrap, { borderColor }]}>
        {leftIcon ? <View style={styles.iconLeft}>{leftIcon}</View> : null}
        <TextInput
          style={[
            styles.input,
            leftIcon  ? { paddingLeft: 40 } : null,
            rightIcon ? { paddingRight: 40 } : null,
            style,
          ]}
          placeholderTextColor={colors.inkMuted}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...props}
        />
        {rightIcon ? <View style={styles.iconRight}>{rightIcon}</View> : null}
      </Animated.View>

      {error ? (
        <Text style={[textStyle('caption', colors.error), styles.hint]}>{error}</Text>
      ) : hint ? (
        <Text style={[textStyle('caption', colors.inkSoft), styles.hint]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label:   { marginBottom: 2 },
  inputWrap: {
    borderWidth: 1.5,
    borderRadius: radius.input,
    backgroundColor: colors.surface,
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 50,
    paddingHorizontal: spacing.base,
    color: colors.ink,
    fontSize: 14,
    fontFamily: 'Poppins_400Regular',
  },
  iconLeft: {
    position: 'absolute', left: spacing.md, zIndex: 1,
  },
  iconRight: {
    position: 'absolute', right: spacing.md, zIndex: 1,
  },
  hint: { marginTop: 2 },
});
