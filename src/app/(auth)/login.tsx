import { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { useSignIn } from '@clerk/clerk-expo';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { LogoBolt } from '@/components/Icons';
import { IconBolt } from '@/components/Icons';

export default function LoginScreen() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const { signIn, setActive, isLoaded } = useSignIn();

  async function handleSignIn() {
    setError('');
    if (!email || !password) { setError('Veuillez remplir tous les champs.'); return; }
    if (!isLoaded) return;
    setLoading(true);
    try {
      const result = await signIn.create({ identifier: email.trim().toLowerCase(), password });
      if (result.status === 'complete') await setActive({ session: result.createdSessionId });
    } catch {
      setError('Email ou mot de passe incorrect. Vérifiez vos identifiants.');
    } finally { setLoading(false); }
  }

  return (
    <SafeAreaView style={styles.safe} edges={Platform.OS !== 'web' ? ['top', 'bottom'] : []}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo + branding */}
          <View style={styles.logoBlock}>
            <LogoBolt size={72} />
            <Text style={[textStyle('display', '#FFFFFF'), styles.brandName]}>MaTrust</Text>
            <View style={styles.tagRow}>
              <IconBolt size={12} color={colors.gold[400]} strokeWidth={2} />
              <Text style={[textStyle('caption', colors.brand[300])]}>Votre coffre Bitcoin Lightning</Text>
            </View>
          </View>

          {/* Card */}
          <View style={[styles.card, elevation.niveau2]}>
            <Text style={[textStyle('h2', colors.ink)]}>Connexion</Text>
            <Text style={[textStyle('caption', colors.inkSoft)]}>Bienvenue — entrez vos identifiants</Text>

            <View style={{ marginTop: spacing.sm, gap: spacing.md }}>
              <Input
                label="Adresse e-mail"
                placeholder="vous@exemple.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                accessibilityLabel="Champ adresse e-mail"
              />
              <Input
                label="Mot de passe"
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                textContentType="password"
                accessibilityLabel="Champ mot de passe"
                error={error || undefined}
              />
            </View>

            <Button
              label="Se connecter"
              onPress={handleSignIn}
              loading={loading}
              disabled={!isLoaded}
              variant="primary"
            />

            <View style={styles.linkRow}>
              <Text style={[textStyle('caption', colors.inkSoft)]}>Pas encore de compte ? </Text>
              <Link href="/(auth)/register">
                <Text style={[textStyle('captionMd', colors.brand[600]), { textDecorationLine: 'underline' }]}>
                  Créer un compte
                </Text>
              </Link>
            </View>
          </View>

          {/* Décoration bas */}
          <View style={styles.decoRow}>
            <View style={styles.decoLine} />
            <Text style={[textStyle('micro', colors.brand[400])]}>SÉCURISÉ PAR CLERK</Text>
            <View style={styles.decoLine} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.brand[950] },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },

  logoBlock: { alignItems: 'center', gap: spacing.sm },
  brandName: { marginTop: spacing.xs },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

  card: {
    backgroundColor: colors.surface, borderRadius: radius.lg,
    padding: spacing.lg, gap: spacing.md,
    borderWidth: 1, borderColor: colors.borderLight,
  },

  linkRow: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: spacing.xs },

  decoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  decoLine: { flex: 1, height: 1, backgroundColor: colors.brand[800] },
});
