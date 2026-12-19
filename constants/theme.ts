import { Platform } from 'react-native';

export interface ThemePalette {
  background: string;
  surface: string;
  surfaceElevated: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
  accentSoft: string;
  border: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
}

export const LightPalette: ThemePalette = {
  background: '#FAF8F5',
  surface: '#FFFFFF',
  surfaceElevated: '#F3EFEA',
  text: '#1C1917',
  textMuted: '#57534E',
  textSubtle: '#78716C',
  accent: '#6D28D9',
  accentSoft: '#EDE9FE',
  border: '#E7E2DA',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
};

export const DarkPalette: ThemePalette = {
  background: '#111013',
  surface: '#1A181E',
  surfaceElevated: '#242129',
  text: '#F5F2EB',
  textMuted: '#B8B2A6',
  textSubtle: '#8D867B',
  accent: '#A78BFA',
  accentSoft: '#2E2348',
  border: '#2B2832',
  success: '#4ADE80',
  successSoft: '#143321',
  warning: '#FBBF24',
  warningSoft: '#3B2B11',
  danger: '#F87171',
  dangerSoft: '#3F1818',
};

export function getPalette(scheme: 'light' | 'dark' | null | undefined): ThemePalette {
  return scheme === 'dark' ? DarkPalette : LightPalette;
}

export const EditorialFonts = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia, serif',
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'system-ui, sans-serif',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
};
