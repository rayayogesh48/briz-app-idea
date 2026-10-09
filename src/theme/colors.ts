/**
 * Semantic color tokens. Components must reference these names, never raw hex values.
 * Light values come from the Briz App design system (Figma node 10809:447).
 */
export interface ColorTokens {
  /** Screen background behind the message list. */
  background: string;
  surface: string;
  surfaceContainer: string;
  surfaceDim: string;
  /** Translucent neutral used for secondary buttons on tinted surfaces. */
  surfaceOverlay: string;
  outline: string;

  textPrimary: string;
  textSecondary: string;
  textOnAccent: string;
  textOnMedia: string;

  accentPrimary: string;
  accentPrimaryContainer: string;
  accentSuccess: string;
  accentSuccessContainer: string;
  accentWarning: string;
  accentWarningContainer: string;
  accentDanger: string;
  accentDangerContainer: string;

  incomingBubble: string;
  incomingBubbleBorder: string;
  outgoingBubble: string;
  outgoingBubbleBorder: string;

  /** Dimmed backdrop behind modals and menus. */
  scrim: string;
  /** Overlay drawn on top of media for badges and controls. */
  mediaOverlay: string;
  /** Backdrop of the full-screen media viewer. */
  mediaBackdrop: string;
  /** Placeholder fill while media loads. */
  skeleton: string;
  /** Row highlight for selected messages. */
  selection: string;
}

export type ColorToken = keyof ColorTokens;

export const lightColors: ColorTokens = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceContainer: '#F1F1F1',
  surfaceDim: '#F9F9F9',
  surfaceOverlay: 'rgba(26, 2, 62, 0.08)',
  outline: '#EBEBEB',

  textPrimary: '#202020',
  textSecondary: '#646464',
  textOnAccent: '#FFFFFF',
  textOnMedia: '#FFFFFF',

  accentPrimary: '#3E63DD',
  accentPrimaryContainer: 'rgba(62, 99, 221, 0.09)',
  accentSuccess: '#30A46C',
  accentSuccessContainer: 'rgba(2, 186, 60, 0.09)',
  accentWarning: '#F76300',
  accentWarningContainer: 'rgba(255, 145, 1, 0.17)',
  accentDanger: '#E5484D',
  accentDangerContainer: 'rgba(255, 1, 1, 0.06)',

  incomingBubble: '#F1F1F1',
  incomingBubbleBorder: '#EBEBEB',
  outgoingBubble: '#FFFFFF',
  outgoingBubbleBorder: '#EBEBEB',

  scrim: 'rgba(0, 0, 0, 0.4)',
  mediaOverlay: 'rgba(0, 0, 0, 0.55)',
  mediaBackdrop: '#000000',
  skeleton: '#E4E4E4',
  selection: 'rgba(62, 99, 221, 0.1)',
};

export const darkColors: ColorTokens = {
  background: '#111113',
  surface: '#18191B',
  surfaceContainer: '#212225',
  surfaceDim: '#1B1C1F',
  surfaceOverlay: 'rgba(255, 255, 255, 0.1)',
  outline: '#2E3035',

  textPrimary: '#EDEEF0',
  textSecondary: '#B0B4BA',
  textOnAccent: '#FFFFFF',
  textOnMedia: '#FFFFFF',

  accentPrimary: '#7B9BF5',
  accentPrimaryContainer: 'rgba(123, 155, 245, 0.16)',
  accentSuccess: '#4CC38A',
  accentSuccessContainer: 'rgba(76, 195, 138, 0.16)',
  accentWarning: '#FF8B3E',
  accentWarningContainer: 'rgba(255, 139, 62, 0.18)',
  accentDanger: '#FF6369',
  accentDangerContainer: 'rgba(255, 99, 105, 0.16)',

  incomingBubble: '#212225',
  incomingBubbleBorder: '#2E3035',
  outgoingBubble: '#18191B',
  outgoingBubbleBorder: '#2E3035',

  scrim: 'rgba(0, 0, 0, 0.6)',
  mediaOverlay: 'rgba(0, 0, 0, 0.6)',
  mediaBackdrop: '#000000',
  skeleton: '#2A2C30',
  selection: 'rgba(123, 155, 245, 0.16)',
};
