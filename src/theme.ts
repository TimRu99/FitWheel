import { AccentPaletteId, ThemeMode } from './types';

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceHigh: string;
  border: string;
  borderLight: string;
  headerBg: string;

  text: string;
  textSecondary: string;
  textMuted: string;

  accent: string;
  accentDim: string;
  accentBorder: string;
  accentText: string;

  cyan: string;
  cyanDim: string;
  orange: string;
  orangeDim: string;
  purple: string;
  purpleDim: string;
  green: string;
  greenDim: string;
  danger: string;
  dangerDim: string;
  gold: string;
  goldDim: string;

  wheelSlices: string[];
  wheelDots: string[];
  wheelOuterRing: string;
}

export interface AccentPaletteMeta {
  id: AccentPaletteId;
  name: string;
  description: string;
  darkAccent: string;
  lightAccent: string;
  darkText: string;
  lightText: string;
}

export const ACCENT_PALETTES: AccentPaletteMeta[] = [
  {
    id: 'lime',
    name: 'Volt Lime',
    description: 'Klassischer Performance-Look mit hohem Kontrast',
    darkAccent: '#C6FF00',
    lightAccent: '#65A30D',
    darkText: '#0B0D12',
    lightText: '#FFFFFF',
  },
  {
    id: 'cyan',
    name: 'Electric Cyan',
    description: 'Clean, futuristisch & ruhig im Studio',
    darkAccent: '#22D3EE',
    lightAccent: '#0891B2',
    darkText: '#061318',
    lightText: '#FFFFFF',
  },
  {
    id: 'orange',
    name: 'Inferno Orange',
    description: 'Energetisch, warm & motivierend',
    darkAccent: '#FF7A2F',
    lightAccent: '#EA580C',
    darkText: '#140B06',
    lightText: '#FFFFFF',
  },
  {
    id: 'crimson',
    name: 'Iron Red',
    description: 'Oldschool-Powerlifting-Vibe',
    darkAccent: '#FF4D6D',
    lightAccent: '#E11D48',
    darkText: '#FFFFFF',
    lightText: '#FFFFFF',
  },
  {
    id: 'violet',
    name: 'Hyper Violet',
    description: 'Modern & auffällig ohne grell zu sein',
    darkAccent: '#A78BFA',
    lightAccent: '#7C3AED',
    darkText: '#0F0A1A',
    lightText: '#FFFFFF',
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getThemeColors(mode: ThemeMode, accentId: AccentPaletteId): ThemeColors {
  const palette = ACCENT_PALETTES.find((p) => p.id === accentId) ?? ACCENT_PALETTES[0];
  const isDark = mode === 'dark';
  const accent = isDark ? palette.darkAccent : palette.lightAccent;
  const accentText = isDark ? palette.darkText : palette.lightText;

  if (isDark) {
    return {
      bg: '#090B10',
      surface: '#121621',
      surfaceElevated: '#1A2030',
      surfaceHigh: '#242C40',
      border: '#232B3D',
      borderLight: '#333F58',
      headerBg: '#0E121B',

      text: '#F5F7FA',
      textSecondary: '#A3AEBF',
      textMuted: '#8A96AC',

      accent,
      accentDim: hexToRgba(accent, 0.14),
      accentBorder: hexToRgba(accent, 0.38),
      accentText,

      cyan: '#22D3EE',
      cyanDim: 'rgba(34, 211, 238, 0.14)',
      orange: '#FF8A3D',
      orangeDim: 'rgba(255, 138, 61, 0.15)',
      purple: '#A78BFA',
      purpleDim: 'rgba(167, 139, 250, 0.15)',
      green: '#34D399',
      greenDim: 'rgba(52, 211, 153, 0.14)',
      danger: '#FF5C6C',
      dangerDim: 'rgba(255, 92, 108, 0.14)',
      gold: '#FFD166',
      goldDim: 'rgba(255, 209, 102, 0.15)',

      wheelSlices: ['#1A243B', '#183244', '#262040', '#193530', '#332435', '#212E42', '#26321F', '#35291E'],
      wheelDots: ['#60A5FA', '#22D3EE', '#A78BFA', '#34D399', '#F472B6', '#38BDF8', accent, '#FB923C'],
      wheelOuterRing: '#2A344B',
    };
  }

  return {
    bg: '#F3F5F9',
    surface: '#FFFFFF',
    surfaceElevated: '#ECEFF5',
    surfaceHigh: '#E0E5EF',
    border: '#DCE2EC',
    borderLight: '#C5CEDE',
    headerBg: '#FFFFFF',

    text: '#101828',
    textSecondary: '#475467',
    textMuted: '#5D6B82',

    accent,
    accentDim: hexToRgba(accent, 0.12),
    accentBorder: hexToRgba(accent, 0.42),
    accentText,

    cyan: '#0891B2',
    cyanDim: 'rgba(8, 145, 178, 0.11)',
    orange: '#EA580C',
    orangeDim: 'rgba(234, 88, 12, 0.12)',
    purple: '#7C3AED',
    purpleDim: 'rgba(124, 58, 237, 0.12)',
    green: '#059669',
    greenDim: 'rgba(5, 150, 105, 0.12)',
    danger: '#DC2626',
    dangerDim: 'rgba(220, 38, 38, 0.1)',
    gold: '#B45309',
    goldDim: 'rgba(180, 83, 9, 0.12)',

    wheelSlices: ['#DCE7FF', '#D5F0F5', '#E9E1FF', '#D7F3E9', '#FCE2EF', '#DCEBFF', '#E9F5D0', '#FDEBD8'],
    wheelDots: ['#2563EB', '#0891B2', '#7C3AED', '#059669', '#DB2777', '#0284C7', accent, '#EA580C'],
    wheelOuterRing: '#CBD4E1',
  };
}

// Keep static defaults available for initial fallback
export const Colors = getThemeColors('dark', 'cyan');

export const Spacing = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
};

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};
