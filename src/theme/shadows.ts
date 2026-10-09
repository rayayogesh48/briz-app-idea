export interface ShadowTokens {
  none: string;
  /** Floating chips such as reaction pills. */
  sm: string;
  /** Menus and sheets. */
  lg: string;
}

export const shadows: ShadowTokens = {
  none: 'none',
  sm: '0px 1px 2px rgba(0, 0, 0, 0.08)',
  lg: '0px 8px 24px rgba(0, 0, 0, 0.16)',
};
