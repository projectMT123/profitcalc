export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textOnPrimary: string;
  primary: string;
  primaryMuted: string;
  positive: string;
  positiveMuted: string;
  negative: string;
  negativeMuted: string;
  warning: string;
  premium: string;
  premiumMuted: string;
  inputBackground: string;
  overlay: string;
}

export const lightPalette: Palette = {
  background: '#F4F6F8',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2F5',
  border: '#DCE3E9',
  text: '#0F172A',
  textMuted: '#5B6B7C',
  textOnPrimary: '#FFFFFF',
  primary: '#0F766E',
  primaryMuted: '#CCEFEA',
  positive: '#047857',
  positiveMuted: '#D1FAE5',
  negative: '#B91C1C',
  negativeMuted: '#FEE2E2',
  warning: '#B45309',
  premium: '#7C3AED',
  premiumMuted: '#EDE9FE',
  inputBackground: '#F8FAFC',
  overlay: 'rgba(15, 23, 42, 0.45)',
};

export const darkPalette: Palette = {
  background: '#0B1117',
  surface: '#131C24',
  surfaceAlt: '#1A252F',
  border: '#26333F',
  text: '#E8EEF3',
  textMuted: '#93A3B3',
  textOnPrimary: '#04201D',
  primary: '#2DD4BF',
  primaryMuted: '#123B37',
  positive: '#34D399',
  positiveMuted: '#0F2F25',
  negative: '#F87171',
  negativeMuted: '#3A1717',
  warning: '#FBBF24',
  premium: '#A78BFA',
  premiumMuted: '#2A2145',
  inputBackground: '#0F171E',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export const typography = {
  display: { fontSize: 34, fontWeight: '700', letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  label: { fontSize: 14, fontWeight: '500' },
  caption: { fontSize: 12, fontWeight: '500' },
} as const;

export type TypographyVariant = keyof typeof typography;

export interface Theme {
  dark: boolean;
  colors: Palette;
}
