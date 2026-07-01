import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import {
  IconShield, IconBell, IconGlobe, IconBitcoin,
  IconLogout, IconChevronRight, IconUser,
} from '@/components/Icons';

interface SettingItem {
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  iconBg: string;
  iconColor: string;
  label: string;
  description?: string;
  action: () => void;
}

export default function SettingsScreen() {
  const { signOut } = useAuth();
  const user = useAuthStore((s) => s.appUser);

  function handleSignOut() {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Se déconnecter', style: 'destructive',
          onPress: async () => { await signOut(); router.replace('/(auth)/login'); },
        },
      ]
    );
  }

  const settings: SettingItem[] = [
    { Icon: IconShield,  iconBg: colors.infoBg,    iconColor: colors.info,    label: 'Sécurité',      description: 'Authentification biométrique, PIN', action: () => Alert.alert('Info', 'Fonctionnalité à venir') },
    { Icon: IconBell,    iconBg: colors.gold[100],  iconColor: colors.gold[600], label: 'Notifications', description: 'Alertes de transaction et d\'épargne',   action: () => Alert.alert('Info', 'Fonctionnalité à venir') },
    { Icon: IconGlobe,   iconBg: colors.successBg,  iconColor: colors.success,  label: 'Devise',        description: 'XOF (FCFA) - Franc CFA',            action: () => Alert.alert('Info', 'Fonctionnalité à venir') },
    { Icon: IconBitcoin, iconBg: colors.brand[100], iconColor: colors.brand[600], label: 'Réseau',       description: 'Lightning Mainnet (LNbits)',          action: () => {} },
  ];

  const initial = user?.name?.charAt(0).toUpperCase() ?? 'U';

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']}>
        <ScreenHeader title="Paramètres" subtitle="Gérez votre compte et préférences" />
      </SafeAreaView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Profile card */}
        <View style={[styles.profileCard, elevation.card]}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[textStyle('h3', colors.ink)]} numberOfLines={1}>
              {user?.name ?? 'Utilisateur'}
            </Text>
            <Text style={[textStyle('caption', colors.inkSoft)]} numberOfLines={1}>
              {user?.email ?? ''}
            </Text>
            {(user?.lnurlAddress ?? user?.lnurl_address) ? (
              <Text style={[textStyle('micro', colors.brand[500])]} numberOfLines={1}>
                {user.lnurlAddress ?? user.lnurl_address}
              </Text>
            ) : null}
          </View>
          <View style={styles.userIcon}>
            <IconUser size={20} color={colors.inkMuted} strokeWidth={1.6} />
          </View>
        </View>

        {/* General settings */}
        <View style={styles.section}>
          <Text style={[textStyle('h4', colors.inkSoft), styles.sectionLabel]}>GÉNÉRAL</Text>
          <View style={[styles.settingsList, elevation.card]}>
            {settings.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.settingItem, index < settings.length - 1 && styles.settingBorder]}
                onPress={item.action}
                activeOpacity={0.7}
              >
                <View style={[styles.settingIconWrap, { backgroundColor: item.iconBg }]}>
                  <item.Icon size={18} color={item.iconColor} strokeWidth={1.8} />
                </View>
                <View style={styles.settingText}>
                  <Text style={[textStyle('bodyMedium', colors.ink)]}>{item.label}</Text>
                  {item.description ? (
                    <Text style={[textStyle('caption', colors.inkSoft)]}>{item.description}</Text>
                  ) : null}
                </View>
                <IconChevronRight size={18} color={colors.inkMuted} strokeWidth={2} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Danger zone */}
        <View style={styles.section}>
          <Text style={[textStyle('h4', colors.inkSoft), styles.sectionLabel]}>COMPTE</Text>
          <View style={[styles.settingsList, elevation.card]}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleSignOut}
              activeOpacity={0.7}
            >
              <View style={[styles.settingIconWrap, { backgroundColor: colors.errorBg }]}>
                <IconLogout size={18} color={colors.error} strokeWidth={1.8} />
              </View>
              <View style={styles.settingText}>
                <Text style={[textStyle('bodyMedium', colors.error)]}>Se déconnecter</Text>
                <Text style={[textStyle('caption', colors.inkSoft)]}>Déconnexion de votre compte</Text>
              </View>
              <IconChevronRight size={18} color={colors.error} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[textStyle('micro', colors.inkMuted)]}>MaTrust v1.0.0 · Bitcoin Hackathon 2026</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.base, gap: spacing.lg, paddingBottom: spacing.xxl },

  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.card,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.borderLight,
  },
  avatarWrap: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: colors.gold[500],
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: colors.brand[950] },
  profileInfo: { flex: 1, gap: 2 },
  userIcon: { opacity: 0.4 },

  section: { gap: spacing.sm },
  sectionLabel: { paddingHorizontal: spacing.xs, letterSpacing: 0.8 },

  settingsList: {
    backgroundColor: colors.surface, borderRadius: radius.card,
    borderWidth: 1, borderColor: colors.borderLight, overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.base, paddingVertical: spacing.md, gap: spacing.md,
  },
  settingBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  settingIconWrap: {
    width: 36, height: 36, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  settingText: { flex: 1, gap: 2 },

  footer: { alignItems: 'center', paddingTop: spacing.md },
});
