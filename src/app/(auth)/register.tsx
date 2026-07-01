import { useState } from 'react';
import {
  View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, router } from 'expo-router';
import { useSignUp } from '@clerk/clerk-expo';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { StepIndicator } from '@/components/StepIndicator';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { api } from '@/lib/api';
import { LogoBolt } from '@/components/Icons';
import { IconBitcoin } from '@/components/Icons';

const STEPS = ['Compte', 'Vérification', 'Wallet'];

export default function RegisterScreen() {
  const [step, setStep]         = useState(0);
  const [name, setName]         = useState('');
  const [phone, setPhone]       = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp]           = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const { signUp, setActive, isLoaded } = useSignUp();

  async function handleSignUp() {
    setError('');
    if (!isLoaded) { setError('Initialisation en cours, réessayez dans quelques secondes.'); return; }
    if (!name || !email || !password || !phone) { setError('Veuillez remplir tous les champs.'); return; }
    setLoading(true);
    try {
      await signUp.create({ emailAddress: email.trim().toLowerCase(), password, firstName: name.trim() });
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setStep(1);
    } catch (err: unknown) {
      const clerkErrors = (err as any)?.errors;
      setError(clerkErrors?.length > 0
        ? clerkErrors.map((e: any) => e.message ?? e.longMessage ?? e.code).join('\n')
        : (err as any)?.message ?? 'Création du compte échouée. Vérifiez vos informations.');
    } finally { setLoading(false); }
  }

  async function handleVerifyOtp() {
    setError('');
    if (!otp.trim()) { setError('Entrez le code reçu par e-mail.'); return; }
    if (!isLoaded) return;
    setLoading(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({ code: otp.trim() });
      if (result.status === 'complete') {
        setStep(2); // afficher l'étape "Wallet en cours..."

        // 1. Activer la session Clerk → donne un token à l'intercepteur axios
        await setActive({ session: result.createdSessionId });

        // 2. Créer le profil Neon + wallet LNbits (le token JWT est maintenant disponible)
        try {
          await api.post('/api/users', {
            email: email.trim().toLowerCase(),
            name:  name.trim(),
            phone: phone.trim(),
          });
        } catch (err: any) {
          // Si /api/users échoue, useAuth.ts appellera /provision au prochain chargement
          console.warn('[register] /api/users failed:', err?.response?.data?.error ?? err?.message);
        }

        // 3. Naviguer vers le dashboard
        router.replace('/(tabs)/dashboard');
      }
    } catch (err: unknown) {
      const clerkErrors = (err as any)?.errors;
      setError(clerkErrors?.length > 0
        ? clerkErrors.map((e: any) => e.message ?? e.longMessage ?? e.code).join('\n')
        : (err as any)?.message ?? 'Code incorrect. Vérifiez votre e-mail.');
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
          {/* Header */}
          <View style={styles.header}>
            <LogoBolt size={48} />
            <Text style={[textStyle('h1', '#FFFFFF'), styles.title]}>Créer un compte</Text>
            <Text style={[textStyle('body', colors.brand[300])]}>
              Un wallet Lightning est créé automatiquement
            </Text>
          </View>

          {/* Step indicator */}
          <StepIndicator steps={STEPS} current={step} />

          {/* Card */}
          <View style={[styles.card, elevation.niveau2]}>

            {/* Step 0 — Registration form */}
            {step === 0 && (
              <View style={{ gap: spacing.md }}>
                <Text style={[textStyle('h3', colors.ink)]}>Vos informations</Text>
                <Input
                  label="Nom complet"
                  placeholder="Fatou Diallo"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  accessibilityLabel="Champ nom complet"
                />
                <Input
                  label="E-mail"
                  placeholder="vous@exemple.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="Champ e-mail"
                />
                <Input
                  label="Téléphone"
                  placeholder="+225 07 00 00 00"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  accessibilityLabel="Champ téléphone"
                />
                <Input
                  label="Mot de passe"
                  placeholder="••••••••"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  accessibilityLabel="Champ mot de passe"
                  error={error || undefined}
                />
                <View style={styles.infoBox}>
                  <IconBitcoin size={14} color={colors.gold[600]} strokeWidth={1.8} />
                  <Text style={[textStyle('caption', colors.gold[700]), { flex: 1 }]}>
                    Un wallet Bitcoin Lightning sera automatiquement créé et associé à votre compte.
                  </Text>
                </View>
                <Button label="Créer mon compte" onPress={handleSignUp} loading={loading} variant="primary" />
              </View>
            )}

            {/* Step 1 — OTP */}
            {step === 1 && (
              <View style={{ gap: spacing.md }}>
                <Text style={[textStyle('h3', colors.ink)]}>Vérification e-mail</Text>
                <View style={styles.infoBox}>
                  <Text style={[textStyle('caption', colors.gold[700]), { flex: 1 }]}>
                    Un code de vérification a été envoyé à <Text style={{ fontFamily: 'Poppins_600SemiBold' }}>{email}</Text>. Vérifiez aussi vos spams.
                  </Text>
                </View>
                <Input
                  label="Code de vérification (6 chiffres)"
                  placeholder="123456"
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="Code OTP"
                  error={error || undefined}
                />
                <Button label="Vérifier mon e-mail" onPress={handleVerifyOtp} loading={loading} variant="primary" />
              </View>
            )}
          </View>

          {/* Login link */}
          <View style={styles.linkRow}>
            <Text style={[textStyle('caption', colors.brand[400])]}>Déjà un compte ? </Text>
            <Link href="/(auth)/login">
              <Text style={[textStyle('captionMd', colors.gold[400]), { textDecorationLine: 'underline' }]}>
                Se connecter
              </Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.brand[950] },
  scroll: { flexGrow: 1, padding: spacing.xl, gap: spacing.lg },

  header: { alignItems: 'center', gap: spacing.sm },
  title:  { marginTop: spacing.xs },

  card: {
    backgroundColor: colors.surface, borderRadius: radius.lg,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.borderLight,
  },

  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
    backgroundColor: colors.gold[100], borderRadius: radius.button,
    borderWidth: 1, borderColor: colors.gold[300], padding: spacing.md,
  },

  linkRow: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
});
