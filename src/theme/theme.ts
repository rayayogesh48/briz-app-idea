import { darkColors, lightColors, type ColorTokens } from './colors';
import { radius, type RadiusTokens } from './radius';
import { shadows, type ShadowTokens } from './shadows';
import { layout, spacing, type LayoutTokens, type SpacingTokens } from './spacing';
import { typography, type TypographyTokens } from './typography';

export interface Theme {
  name: string;
  isDark: boolean;
  colors: ColorTokens;
  typography: TypographyTokens;
  spacing: SpacingTokens;
  radius: RadiusTokens;
  shadows: ShadowTokens;
  layout: LayoutTokens;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export type ThemeOverrides = DeepPartial<Theme>;

export const lightTheme: Theme = {
  name: 'light',
  isDark: false,
  colors: lightColors,
  typography,
  spacing,
  radius,
  shadows,
  layout,
};

export const darkTheme: Theme = {
  ...lightTheme,
  name: 'dark',
  isDark: true,
  colors: darkColors,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeDeep<T extends object>(base: T, overrides: DeepPartial<T>): T {
  const result = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) continue;
    const current = result[key];
    result[key] = isPlainObject(current) && isPlainObject(value) ? mergeDeep(current, value) : value;
  }
  // The loop only replaces keys with same-shaped values, so the result is still a T.
  return result as T;
}

/** Returns a new theme with `overrides` merged over `base` (light by default). */
export function createTheme(overrides: ThemeOverrides, base: Theme = lightTheme): Theme {
  return mergeDeep(base, overrides);
}

/** Semantic tone used by badges, buttons and commerce accents. */
export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

export interface ToneColors {
  foreground: string;
  container: string;
}

export function getToneColors(colors: ColorTokens, tone: Tone): ToneColors {
  switch (tone) {
    case 'primary':
      return { foreground: colors.accentPrimary, container: colors.accentPrimaryContainer };
    case 'success':
      return { foreground: colors.accentSuccess, container: colors.accentSuccessContainer };
    case 'warning':
      return { foreground: colors.accentWarning, container: colors.accentWarningContainer };
    case 'danger':
      return { foreground: colors.accentDanger, container: colors.accentDangerContainer };
    case 'neutral':
      return { foreground: colors.textSecondary, container: colors.surfaceOverlay };
  }
}
