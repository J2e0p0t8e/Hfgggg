import { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Alert, StyleSheet, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { StepIndicator } from '@/components/StepIndicator';
import { colors, spacing, textStyle, radius, elevation } from '@/constants/theme';
import { useSavingsStore } from '@/store/savingsStore';
import { useWalletStore } from '@/store/walletStore';
import { IconChevronLeft, IconLock, IconSavings, IconCheck } from '@/components/Icons';

// Icon-based vault categories instead of emojis
const VAULT_ICONS = [
  { id: 'travel',   label: 'Voyage' },
  { id: 'phone',    label: 'Mobile' },
  { id: 'home',     label: 'Maison' },
  { id: 'savings',  label: 'Épargne' },
  { id: 'lock',     label: 'Sécurité' },
  { id: 'bolt',     label: 'Lightning' },
];

const STEPS = ['Nom', 'Montant', 'Date'];

const SafeWrapper = Platform.OS === 'web' ? View : SafeAreaView;

export default function NewSavingsGoalScreen() {
  const { createGoal } = useSavingsStore();
  const rate = useWalletStore((s) => s.rate);

  const [step, setStep]             = useState(0);
  const [name, setName]             = useState('');
  const [selectedIcon, setSelectedIcon] = useState('savings');
  const [targetSats, setTargetSats] = useState('');
  const [unlockDate, setUnlockDate] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [errors, setErrors]         = useState<{ name?: string; sats?: string; date?: string }>({});

  function validateStep(): boolean {
    if (step === 0 && !name.trim()) { setErrors({ name: 'Donnez un nom à votre coffre.' }); return false; }
    if (step === 1) {
      const s = parseInt(targetSats, 10);
      if (!targetSats || isNaN(s) || s <= 0) { setErrors({ sats: 'Entrez un montant cible en sats.' }); return false; }
    }
    if (step === 2 && !unlockDate.trim()) { setErrors({ date: 'Choisissez une date (AAAA-MM-JJ).' }); return false; }
    setErrors({});
    return true;
  }

  function nextStep() { if (validateStep()) setStep((s) => Math.min(s + 1, STEPS.length - 1)); }

  async function handleCreate() {
    if (!validateStep()) return;
    const date = new Date(unlockDate);
    if (isNaN(date.getTime()) || date <= new Date()) {
      setErrors({ date: 'La date de déblocage doit être dans le futur.' }); return;
    }
    setIsCreating(true);
    try {
      await createGoal({
        name: name.trim(),
        emoji: selectedIcon,
        targetAmountSats: parseInt(targetSats, 10),
        lockedUntil: date.toISOString(),
      });
      Alert.alert(
        'Coffre créé',
        `${name.trim()} — ${parseInt(targetSats).toLocaleString()} sats`,
        [{ text: 'Super !', onPress: () => router.back() }],
      );
    } catch {
      Alert.alert('Erreur', 'Impossible de créer le coffre. Veuillez réessayer.');
    } finally { setIsCreating(false); }
  }

  return (
    <View style={styles.root}>
      <SafeWrapper edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => (step > 0 ? setStep((s) => s - 1) : router.back())}
            accessibilityLabel="Retour"
          >
            <IconChevronLeft size={20} color='#FFFFFF' strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[textStyle('h3', '#FFFFFF')]}>Nouveau coffre</Text>
            <Text style={[textStyle('caption', colors.brand[300])]}>{STEPS[step]}</Text>
          </View>
        </View>
      </SafeWrapper>

      {/* Stepper */}
      <View style={styles.stepperBar}>
        <StepIndicator steps={STEPS} current={step} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Step 0 — Name & icon */}
        {step === 0 && (
          <View style={[styles.card, elevation.card]}>
            <Text style={[textStyle('h3', colors.ink)]}>Nom du coffre</Text>

            {/* Icon category selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.iconRow}>
                {VAULT_ICONS.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.iconBtn, selectedIcon === item.id && styles.iconBtnActive]}
                    onPress={() => setSelectedIcon(item.id)}
                    accessibilityLabel={item.label}
                  >
                    <IconSavings size={22} color={selectedIcon === item.id ? colors.brand[700] : colors.inkSoft} strokeWidth={selectedIcon === item.id ? 2.2 : 1.6} />
                    <Text style={[textStyle('micro', selectedIcon === item.id ? colors.brand[700] : colors.inkSoft)]}>{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Preview */}
            <View style={styles.preview}>
              <View style={styles.previewIcon}>
                <IconSavings size={32} color={colors.gold[300]} strokeWidth={1.8} />
              </View>
              <Text style={[textStyle('h3', '#FFFFFF')]}>{name || 'Mon coffre'}</Text>
            </View>

            <Input
              label="Nom du coffre"
              placeholder="Voyage à Paris"
              value={name}
              onChangeText={setName}
              autoCapitalize="sentences"
              error={errors.name}
              accessibilityLabel="Champ nom du coffre"
            />
            <Button label="Suivant" onPress={nextStep} variant="primary" />
          </View>
        )}

        {/* Step 1 — Target amount */}
        {step === 1 && (
          <View style={[styles.card, elevation.card]}>
            <Text style={[textStyle('h3', colors.ink)]}>Montant cible</Text>
            <Input
              label="Montant (sats)"
              placeholder="500 000"
              value={targetSats}
              onChangeText={setTargetSats}
              keyboardType="numeric"
              error={errors.sats}
              hint={targetSats && !isNaN(parseInt(targetSats, 10))
                ? `≈ ${Math.round(parseInt(targetSats) * rate).toLocaleString('fr-FR')} FCFA`
                : undefined}
              accessibilityLabel="Champ montant cible en sats"
            />
            <Button label="Suivant" onPress={nextStep} variant="primary" />
          </View>
        )}

        {/* Step 2 — Unlock date */}
        {step === 2 && (
          <View style={[styles.card, elevation.card]}>
            <Text style={[textStyle('h3', colors.ink)]}>Date de déblocage</Text>
            <View style={styles.lockInfo}>
              <View style={styles.lockIconWrap}>
                <IconLock size={20} color={colors.brand[600]} strokeWidth={1.8} />
              </View>
              <Text style={[textStyle('body', colors.inkSoft), { flex: 1 }]}>
                Vos sats seront verrouillés jusqu'à cette date. Impossible de les retirer avant.
              </Text>
            </View>
            <Input
              label="Date (AAAA-MM-JJ)"
              placeholder="2026-12-31"
              value={unlockDate}
              onChangeText={setUnlockDate}
              keyboardType="numbers-and-punctuation"
              error={errors.date}
              accessibilityLabel="Champ date de déblocage"
            />
            <Button
              label="Créer mon coffre"
              leftIcon={<IconCheck size={16} color={colors.brand[950]} strokeWidth={2.5} />}
              onPress={handleCreate}
              loading={isCreating}
              variant="primary"
            />
          </View>
        )}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },

  header: {
    backgroundColor: colors.brand[900], flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.base, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.brand[700],
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },

  stepperBar: {
    backgroundColor: colors.brand[950], paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.brand[800],
  },

  content: { padding: spacing.base, gap: spacing.md },

  card: {
    backgroundColor: colors.surface, borderRadius: radius.card,
    padding: spacing.lg, gap: spacing.md,
    borderWidth: 1, borderColor: colors.borderLight,
  },

  iconRow: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs },
  iconBtn: {
    width: 60, height: 60, borderRadius: radius.button,
    alignItems: 'center', justifyContent: 'center', gap: 4,
    borderWidth: 1.5, borderColor: colors.borderLight, backgroundColor: colors.bg,
  },
  iconBtnActive: { borderColor: colors.brand[400], backgroundColor: colors.brand[100] },

  preview: {
    backgroundColor: colors.brand[900], borderRadius: radius.card,
    padding: spacing.lg, alignItems: 'center', gap: spacing.sm,
    borderWidth: 1, borderColor: colors.brand[700],
  },
  previewIcon: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },

  lockInfo: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md,
    backgroundColor: colors.brand[100], borderRadius: radius.button,
    borderWidth: 1, borderColor: colors.brand[200], padding: spacing.md,
  },
  lockIconWrap: { marginTop: 2 },
});
