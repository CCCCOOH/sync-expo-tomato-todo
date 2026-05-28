/**
 * Material Design 3 Theme Configuration
 *
 * Defines the complete MD3 color system with Light and Dark themes,
 * typography scale, and shape values. These tokens are consumed by
 * Tailwind/NativeWind for styling and can be used programmatically.
 */

// ============================================================================
// MD3 Color Roles
// ============================================================================

export interface MD3Colors {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  surfaceDim: string;
  surfaceBright: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  shadow: string;
  scrim: string;
}

export const md3LightColors: MD3Colors = {
  primary: '#6750A4',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EADDFF',
  onPrimaryContainer: '#21005D',

  secondary: '#625B71',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E8DEF8',
  onSecondaryContainer: '#1D192B',

  tertiary: '#7D5260',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFD8E4',
  onTertiaryContainer: '#31111D',

  error: '#B3261E',
  onError: '#FFFFFF',
  errorContainer: '#F9DEDC',
  onErrorContainer: '#410E0B',

  background: '#FFFBFE',
  onBackground: '#1C1B1F',

  surface: '#FFFBFE',
  onSurface: '#1C1B1F',
  surfaceVariant: '#E7E0EC',
  onSurfaceVariant: '#49454F',

  surfaceDim: '#DCD8E0',
  surfaceBright: '#FFFBFE',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F7F2FA',
  surfaceContainer: '#F3EDF7',
  surfaceContainerHigh: '#ECE6F0',
  surfaceContainerHighest: '#E6E0E9',

  outline: '#79747E',
  outlineVariant: '#CAC4D0',

  inverseSurface: '#313033',
  inverseOnSurface: '#F4EFF4',
  inversePrimary: '#D0BCFF',

  shadow: '#000000',
  scrim: '#000000',
};

export const md3DarkColors: MD3Colors = {
  primary: '#D0BCFF',
  onPrimary: '#381E72',
  primaryContainer: '#4F378B',
  onPrimaryContainer: '#EADDFF',

  secondary: '#CCC2DC',
  onSecondary: '#332D41',
  secondaryContainer: '#4A4458',
  onSecondaryContainer: '#E8DEF8',

  tertiary: '#EFB8C8',
  onTertiary: '#492532',
  tertiaryContainer: '#633B48',
  onTertiaryContainer: '#FFD8E4',

  error: '#F2B8B5',
  onError: '#601410',
  errorContainer: '#8C1D18',
  onErrorContainer: '#F9DEDC',

  background: '#1C1B1F',
  onBackground: '#E6E1E5',

  surface: '#1C1B1F',
  onSurface: '#E6E1E5',
  surfaceVariant: '#49454F',
  onSurfaceVariant: '#CAC4D0',

  surfaceDim: '#141316',
  surfaceBright: '#3B383E',
  surfaceContainerLowest: '#0F0D13',
  surfaceContainerLow: '#1C1B1F',
  surfaceContainer: '#201F24',
  surfaceContainerHigh: '#2B292E',
  surfaceContainerHighest: '#363439',

  outline: '#938F99',
  outlineVariant: '#49454F',

  inverseSurface: '#E6E1E5',
  inverseOnSurface: '#313033',
  inversePrimary: '#6750A4',

  shadow: '#000000',
  scrim: '#000000',
};

// ============================================================================
// Chart colors (for statistics and poster)
// ============================================================================

export const chartColors = {
  light: [
    '#6750A4', // Primary
    '#B3261E', // Error
    '#7D5260', // Tertiary
    '#625B71', // Secondary
    '#386A20', // Green
    '#1A6C8C', // Blue
    '#8C5000', // Orange
    '#5C4A5E', // Purple-grey
    '#006A67', // Teal
    '#9A4300', // Deep orange
  ],
  dark: [
    '#D0BCFF', // Primary
    '#F2B8B5', // Error
    '#EFB8C8', // Tertiary
    '#CCC2DC', // Secondary
    '#A1D68A', // Green
    '#87CEEB', // Blue
    '#FFB870', // Orange
    '#C5B0CC', // Purple-grey
    '#4DD0C8', // Teal
    '#FF9955', // Deep orange
  ],
};

// ============================================================================
// Typography Scale (MD3 Type Scale)
// ============================================================================

export interface MD3Typography {
  displayLarge: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  displayMedium: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  displaySmall: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  headlineLarge: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  headlineMedium: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  headlineSmall: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  titleLarge: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  titleMedium: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  titleSmall: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  labelLarge: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  labelMedium: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  labelSmall: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  bodyLarge: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  bodyMedium: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
  bodySmall: { fontSize: number; lineHeight: number; letterSpacing: number; fontWeight: string };
}

export const typography: MD3Typography = {
  displayLarge: { fontSize: 57, lineHeight: 64, letterSpacing: -0.25, fontWeight: '400' },
  displayMedium: { fontSize: 45, lineHeight: 52, letterSpacing: 0, fontWeight: '400' },
  displaySmall: { fontSize: 36, lineHeight: 44, letterSpacing: 0, fontWeight: '400' },
  headlineLarge: { fontSize: 32, lineHeight: 40, letterSpacing: 0, fontWeight: '400' },
  headlineMedium: { fontSize: 28, lineHeight: 36, letterSpacing: 0, fontWeight: '400' },
  headlineSmall: { fontSize: 24, lineHeight: 32, letterSpacing: 0, fontWeight: '400' },
  titleLarge: { fontSize: 22, lineHeight: 28, letterSpacing: 0, fontWeight: '400' },
  titleMedium: { fontSize: 16, lineHeight: 24, letterSpacing: 0.15, fontWeight: '500' },
  titleSmall: { fontSize: 14, lineHeight: 20, letterSpacing: 0.1, fontWeight: '500' },
  labelLarge: { fontSize: 14, lineHeight: 20, letterSpacing: 0.1, fontWeight: '500' },
  labelMedium: { fontSize: 12, lineHeight: 16, letterSpacing: 0.5, fontWeight: '500' },
  labelSmall: { fontSize: 11, lineHeight: 16, letterSpacing: 0.5, fontWeight: '500' },
  bodyLarge: { fontSize: 16, lineHeight: 24, letterSpacing: 0.5, fontWeight: '400' },
  bodyMedium: { fontSize: 14, lineHeight: 20, letterSpacing: 0.25, fontWeight: '400' },
  bodySmall: { fontSize: 12, lineHeight: 16, letterSpacing: 0.4, fontWeight: '400' },
};

// ============================================================================
// Shape (Corner Radius Scale)
// ============================================================================

export const shapes = {
  none: 0,
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  extraLarge: 28,
  full: 9999,
} as const;

// ============================================================================
// Elevation (Shadow) tokens
// ============================================================================

export const elevation = {
  level0: { shadowColor: '#000', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0 },
  level1: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.15, shadowRadius: 1, elevation: 1 },
  level2: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 2, elevation: 2 },
  level3: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 4 },
  level4: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.15, shadowRadius: 6, elevation: 6 },
  level5: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 8 },
} as const;

// ============================================================================
// Theme lookup helper
// ============================================================================

export function getTheme(isDark: boolean): MD3Colors {
  return isDark ? md3DarkColors : md3LightColors;
}

export function getChartColor(index: number, isDark: boolean): string {
  const palette = isDark ? chartColors.dark : chartColors.light;
  return palette[index % palette.length];
}
