export interface SpacingTokens {
  none: number;
  xxs: number;
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
  xxxl: number;
}

export const spacing: SpacingTokens = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  xxxl: 32,
};

/** Fixed dimensions shared across the message shell. */
export interface LayoutTokens {
  /** Upper bound for a bubble's width (Figma reference width). */
  bubbleMaxWidth: number;
  /** Share of the available width a bubble may take on narrow screens. */
  bubbleMaxWidthRatio: number;
  /** Minimum interactive size in points. */
  touchTarget: number;
  /** Height of filled card buttons. */
  buttonHeight: number;
  avatarSize: number;
  /** Draw the pointed tail on the last bubble of a group. Off by default. */
  bubbleTail: boolean;
  tailWidth: number;
  tailHeight: number;
  borderWidth: number;
}

export const layout: LayoutTokens = {
  bubbleMaxWidth: 300,
  bubbleMaxWidthRatio: 0.8,
  touchTarget: 44,
  buttonHeight: 40,
  avatarSize: 28,
  bubbleTail: false,
  tailWidth: 15,
  tailHeight: 18,
  borderWidth: 1,
};
