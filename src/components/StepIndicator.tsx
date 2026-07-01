import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing, textStyle } from '@/constants/theme';
import { IconCheck } from '@/components/Icons';

interface StepIndicatorProps {
  steps: string[];
  current: number; // 0-based
}

export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <View style={styles.row} accessibilityRole="progressbar">
      {steps.map((label, i) => {
        const done   = i < current;
        const active = i === current;

        const dotBg     = done ? colors.gold[500] : active ? colors.gold[500] : 'transparent';
        const dotBorder = done || active ? colors.gold[500] : colors.brand[600];
        const textColor = active ? colors.gold[400] : done ? colors.inkSoft : colors.brand[400];

        return (
          <React.Fragment key={i}>
            <View style={styles.stepCol}>
              {/* Dot */}
              <View style={[styles.dot, { backgroundColor: dotBg, borderColor: dotBorder }]}>
                {done ? (
                  <IconCheck size={13} color={colors.brand[950]} strokeWidth={3} />
                ) : (
                  <Text style={[textStyle('captionMd', active ? colors.brand[950] : colors.brand[500])]}>
                    {i + 1}
                  </Text>
                )}
              </View>
              {/* Label */}
              <Text style={[textStyle('micro', textColor), styles.stepLabel]} numberOfLines={1}>
                {label}
              </Text>
            </View>

            {/* Connector */}
            {i < steps.length - 1 ? (
              <View style={[styles.line, { backgroundColor: done ? colors.gold[400] : colors.brand[700] }]} />
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const DOT = 28;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  stepCol: {
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 56,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { textAlign: 'center', maxWidth: 64 },
  line: {
    flex: 1,
    height: 2,
    marginBottom: spacing.lg,
    marginHorizontal: spacing.xs,
  },
});
