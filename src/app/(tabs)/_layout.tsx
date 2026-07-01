import { Tabs } from 'expo-router';
import { View, StyleSheet, Platform, Pressable, Animated } from 'react-native';
import { colors, spacing, radius, elevation } from '@/constants/theme';
import {
  IconHome, IconSend, IconSavings, IconMobile, IconCashu, IconSettings,
} from '@/components/Icons';
import React, { useRef } from 'react';

const TABS = [
  { name: 'dashboard', label: 'Accueil',    Icon: IconHome },
  { name: 'transfer',  label: 'Envoyer',    Icon: IconSend },
  { name: 'momo',      label: 'MoMo',       Icon: IconMobile },
  { name: 'savings',   label: 'Épargne',    Icon: IconSavings },
  { name: 'cashu',     label: 'Cashu',      Icon: IconCashu },
  { name: 'settings',  label: 'Réglages',   Icon: IconSettings },
] as const;

function TabButton({
  focused, Icon, label,
}: {
  focused: boolean;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  label: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    Animated.spring(scale, {
      toValue: focused ? 1.08 : 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 8,
    }).start();
  }, [focused]);

  return (
    <Animated.View style={[styles.tabItem, { transform: [{ scale }] }]}>
      <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
        <Icon
          size={20}
          color={focused ? colors.brand[600] : colors.inkMuted}
          strokeWidth={focused ? 2.2 : 1.6}
        />
      </View>
    </Animated.View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabButton focused={focused} Icon={t.Icon} label={t.label} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.borderLight,
    borderTopWidth: 1,
    height: Platform.OS === 'ios' ? 84 : 68,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: 8,
    paddingHorizontal: spacing.xs,
    ...elevation.card,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
  },
  iconWrap: {
    width: 44,
    height: 36,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.brand[100],
  },
});
