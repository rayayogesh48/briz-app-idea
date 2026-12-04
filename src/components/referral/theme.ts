import { createTheme, darkTheme, type Theme } from '../../theme/theme';

/**
 * Refer & Earn's own dark look. The rest of Briz is light; this section is a
 * deliberate change of room, so it reads as a distinct place in the app.
 * Built from the Briz dark tokens with a deeper, blue-tinted night palette.
 *
 * Contrast: body text #F2F3F7 on #0A0B10 is ~18:1, secondary #A1A7B8 ~8:1,
 * accent #8FA6FF ~7.6:1 — accents are safe for text, not just icons.
 */
export const referralTheme: Theme = createTheme(
  {
    name: 'referral-dark',
    colors: {
      background: '#0A0B10',
      surface: '#13151D',
      surfaceContainer: '#1B1E29',
      surfaceDim: '#0E1016',
      surfaceOverlay: 'rgba(255, 255, 255, 0.07)',
      outline: '#242836',

      textPrimary: '#F2F3F7',
      textSecondary: '#A1A7B8',
      textOnAccent: '#FFFFFF',

      accentPrimary: '#8FA6FF',
      accentPrimaryContainer: 'rgba(143, 166, 255, 0.13)',
      accentSuccess: '#4ADE9B',
      accentSuccessContainer: 'rgba(74, 222, 155, 0.13)',
      accentWarning: '#FFAA5C',
      accentWarningContainer: 'rgba(255, 170, 92, 0.14)',
      accentDanger: '#FF7A7F',
      accentDangerContainer: 'rgba(255, 122, 127, 0.13)',

      scrim: 'rgba(0, 0, 0, 0.62)',
      skeleton: '#2A2E3D',
      selection: 'rgba(143, 166, 255, 0.14)',
    },
    shadows: {
      sm: '0px 1px 2px rgba(0, 0, 0, 0.5)',
      lg: '0px 16px 40px rgba(0, 0, 0, 0.55)',
    },
  },
  darkTheme,
);

/** Hero gradient, bottom → middle → top: Briz blue #3E63DD at the scalloped edge, deepening to navy at the top. */
export const HERO_GRADIENT = ['#3E63DD', '#2F4BC0', '#1C2A7A'] as const;

/** Light glow behind the illustration: a soft periwinkle. */
export const HERO_LIGHT = '#DCE5FF';

/** Secondary text on the hero gradient; stays above 4.5:1 down to #3E63DD. */
export const HERO_TEXT_SECONDARY = '#E6ECFF';

/** Frosted card sitting on the hero (earnings). */
export const HERO_GLASS = {
  background: 'rgba(255, 255, 255, 0.12)',
  pressed: 'rgba(255, 255, 255, 0.18)',
  border: 'rgba(255, 255, 255, 0.22)',
  track: 'rgba(255, 255, 255, 0.2)',
} as const;

/**
 * Shop illustration colours for the purple hero: a light storefront with a
 * pink-to-violet awning, outlined in deep purple. The approval badge stays green
 * because it means "approved".
 */
export const HERO_ILLUSTRATION = {
  halo: 'rgba(255, 255, 255, 0.14)',
  body: '#F7F0FF',
  awningFrom: '#F472B6',
  awningTo: '#A855F7',
  outline: '#6D28D9',
  glass: '#E9D5FF',
} as const;

/** Clean surface tokens for secondary ledger cards. */
export const HERO_CARD = {
  background: '#13182B',
  pressed: '#19203A',
  border: 'rgba(143, 166, 255, 0.24)',
  divider: 'rgba(143, 166, 255, 0.16)',
  track: 'rgba(143, 166, 255, 0.18)',
} as const;
