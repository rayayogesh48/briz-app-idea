import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { createTheme, lightTheme, type Theme, type ThemeOverrides } from './theme';

const ThemeContext = createContext<Theme>(lightTheme);

export interface ThemeProviderProps {
  /** Base theme. Defaults to the light Briz theme. */
  theme?: Theme;
  /** Token overrides merged over the base theme. Pass a stable reference. */
  overrides?: ThemeOverrides;
  children: ReactNode;
}

export function ThemeProvider({ theme = lightTheme, overrides, children }: ThemeProviderProps) {
  const value = useMemo(() => (overrides ? createTheme(overrides, theme) : theme), [theme, overrides]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

const styleCache = new WeakMap<(theme: Theme) => unknown, WeakMap<Theme, unknown>>();

/**
 * Resolves a module-level style factory against the active theme. Results are
 * cached per (factory, theme), so list rows don't rebuild style sheets on mount.
 */
export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  const theme = useTheme();
  let perTheme = styleCache.get(factory);
  if (!perTheme) {
    perTheme = new WeakMap();
    styleCache.set(factory, perTheme);
  }
  if (!perTheme.has(theme)) {
    perTheme.set(theme, factory(theme));
  }
  // The cache is keyed by `factory`, so the stored value is that factory's return type.
  return perTheme.get(theme) as T;
}
