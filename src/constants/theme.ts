import { Platform } from 'react-native';

// ─── Palette Premium — douce, profonde, moderne ───────────────────────────────
export const colors = {
  // Fond principal — presque blanc bleuté
  bg:        '#F7F6FB',
  bgDeep:    '#EFECF8',
  // Surface des cartes
  surface:   '#FFFFFF',
  surfaceAlt:'#F2EEF9',
  // Violet profond (marque)
  brand: {
    950: '#180A28',
    900: '#231040',
    800: '#341760',
    700: '#4A2280',
    600: '#6535A8',
    500: '#8150CC',
    400: '#A074E0',
    300: '#C4A8F0',
    200: '#E0D0F8',
    100: '#F4EFFE',
  },
  // Or — accentuation premium
  gold: {
    700: '#7A5500',
    600: '#9B6C00',
    500: '#C08B00',
    400: '#DEAD3A',
    300: '#F0CC6A',
    200: '#F8E5A0',
    100: '#FDF6DC',
  },
  // Neutres texte
  ink:        '#18102E',
  inkMid:     '#3E2F5E',
  inkSoft:    '#7060A0',
  inkMuted:   '#A899C8',
  // Sémantique
  success:    '#0F7A48',
  successBg:  '#E6F6EE',
  error:      '#B03020',
  errorBg:    '#FAEAE6',
  warning:    '#A06010',
  warningBg:  '#FEF3E2',
  info:       '#1A5FAA',
  infoBg:     '#E6F0FF',
  // Bordures
  border:     '#E4DCF4',
  borderLight:'#F0ECFA',
} as const;

// ─── Espacements ─────────────────────────────────────────────────────────────
export const spacing = {
  xs:   4,
  sm:   8,
  md:   12,
  base: 16,
  lg:   24,
  xl:   32,
  xxl:  48,
  xxxl: 64,
} as const;

// ─── Rayons ───────────────────────────────────────────────────────────────────
export const radius = {
  xs:     4,
  sm:     8,
  input:  10,
  button: 14,
  card:   20,
  lg:     28,
  pill:   999,
} as const;

// ─── Typographie — Poppins ────────────────────────────────────────────────────
export const typography = {
  display:    { fontSize: 34, fontWeight: '700' as const, lineHeight: 44, letterSpacing: -0.5 },
  h1:         { fontSize: 26, fontWeight: '700' as const, lineHeight: 36, letterSpacing: -0.3 },
  h2:         { fontSize: 20, fontWeight: '600' as const, lineHeight: 28, letterSpacing: -0.2 },
  h3:         { fontSize: 16, fontWeight: '600' as const, lineHeight: 23 },
  h4:         { fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  amount:     { fontSize: 32, fontWeight: '700' as const, lineHeight: 42, letterSpacing: -0.5 },
  amountSm:   { fontSize: 20, fontWeight: '600' as const, lineHeight: 28 },
  body:       { fontSize: 14, fontWeight: '400' as const, lineHeight: 22 },
  bodyMedium: { fontSize: 14, fontWeight: '500' as const, lineHeight: 22 },
  caption:    { fontSize: 12, fontWeight: '400' as const, lineHeight: 18 },
  captionMd:  { fontSize: 12, fontWeight: '500' as const, lineHeight: 18 },
  micro:      { fontSize: 10, fontWeight: '500' as const, lineHeight: 14, letterSpacing: 0.5 },
} as const;

// ─── Élévation ────────────────────────────────────────────────────────────────
export const elevation = {
  niveau1: Platform.select({
    web: { boxShadow: '0 1px 4px rgba(100,60,180,0.07)' },
    default: {
      shadowColor: '#4A2280',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.07,
      shadowRadius: 4,
      elevation: 2,
    },
  })!,
  niveau2: Platform.select({
    web: { boxShadow: '0 4px 16px rgba(100,60,180,0.10)' },
    default: {
      shadowColor: '#4A2280',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.10,
      shadowRadius: 16,
      elevation: 5,
    },
  })!,
  niveau3: Platform.select({
    web: { boxShadow: '0 8px 32px rgba(100,60,180,0.16)' },
    default: {
      shadowColor: '#4A2280',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 32,
      elevation: 10,
    },
  })!,
  card: Platform.select({
    web: { boxShadow: '0 2px 8px rgba(100,60,180,0.08), 0 0 0 1px rgba(228,220,244,0.8)' },
    default: {
      shadowColor: '#4A2280',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
  })!,
} as const;

// ─── Polices Poppins ──────────────────────────────────────────────────────────
export const fonts = {
  'Poppins_300Light':    require('../assets/fonts/Poppins-Light.ttf'),
  'Poppins_400Regular':  require('../assets/fonts/Poppins-Regular.ttf'),
  'Poppins_500Medium':   require('../assets/fonts/Poppins-Medium.ttf'),
  'Poppins_600SemiBold': require('../assets/fonts/Poppins-SemiBold.ttf'),
  'Poppins_700Bold':     require('../assets/fonts/Poppins-Bold.ttf'),
  'Poppins_800ExtraBold':require('../assets/fonts/Poppins-ExtraBold.ttf'),
} as const;

// ─── Helper textStyle ─────────────────────────────────────────────────────────
export function textStyle(
  variant: keyof typeof typography,
  color: string = colors.ink,
): object {
  const t = typography[variant];
  const fw = t.fontWeight;
  const familyMap: Record<string, string> = {
    '300': 'Poppins_300Light',
    '400': 'Poppins_400Regular',
    '500': 'Poppins_500Medium',
    '600': 'Poppins_600SemiBold',
    '700': 'Poppins_700Bold',
    '800': 'Poppins_800ExtraBold',
  };
  return { ...t, fontFamily: familyMap[fw] ?? 'Poppins_400Regular', color };
}
