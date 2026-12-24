/**
 * ORBYNIX Design System tokens mirrored 1:1 from the website:
 *   - tailwind.config.ts (ink, electric, mint)
 *   - app/globals.css (#f7f9fc canvas, #e8edf5 chart grid, Arial/Helvetica stack)
 *   - components/ui.tsx (radii, card shadows, slate/accent badges)
 */
export const colors = {
  ink: '#0a1732',
  electric: '#2f80ff',
  mint: '#2dd4bf',

  canvas: '#f7f9fc',
  surface: '#ffffff',
  surfaceMuted: '#f8fafc',

  border: '#e2e8f0',
  borderSubtle: '#f1f5f9',
  chartGrid: '#e8edf5',

  textPrimary: '#0a1732',
  textBody: '#475569',
  textSecondary: '#64748b',
  textMuted: '#94a3b8',
  textFaint: '#cbd5e1',
  textOnDark: '#ffffff',
  textOnDarkMuted: '#cbd5e1',

  blueSoft: '#eff6ff',
  blueBorder: '#dbeafe',
  blueDark: '#1e3a8a',

  greenSoft: '#ecfdf5',
  greenText: '#047857',
  greenAccent: '#059669',
  greenDot: '#10b981',
  greenOnDark: '#6ee7b7',

  purpleSoft: '#f5f3ff',
  purpleText: '#7c3aed',

  orangeSoft: '#fff7ed',
  orangeBorder: '#fed7aa',
  orangeText: '#ea580c',
  orangeDark: '#c2410c',

  redSoft: '#fef2f2',
  redText: '#dc2626',

  slateSoft: '#f1f5f9',
  slateText: '#64748b',
  slateDot: '#94a3b8',

  amberSoft: '#fef3c7',
  amberText: '#b45309',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  xxl: 24,
  pill: 999,
} as const;

export const shadows = {
  card: {
    shadowColor: '#14253f',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 2,
  },
  logo: {
    shadowColor: '#2f80ff',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 4,
  },
  button: {
    shadowColor: '#2f80ff',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 3,
  },
} as const;

export type AccentTone = 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'slate' | 'amber';

export const accentPalette: Record<AccentTone, { bg: string; text: string }> = {
  blue: { bg: colors.blueSoft, text: colors.electric },
  green: { bg: colors.greenSoft, text: colors.greenText },
  purple: { bg: colors.purpleSoft, text: colors.purpleText },
  orange: { bg: colors.orangeSoft, text: colors.orangeText },
  red: { bg: colors.redSoft, text: colors.redText },
  slate: { bg: colors.slateSoft, text: colors.slateText },
  amber: { bg: colors.amberSoft, text: colors.amberText },
};
