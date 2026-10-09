export interface RadiusTokens {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  pill: number;
  /** Message bubble corners. */
  bubble: number;
  /**
   * Tightened bottom corner on the sender's side (bottom-right for outgoing,
   * bottom-left for incoming), which anchors a bubble to its sender.
   */
  bubbleJoin: number;
  /** Media that hugs the bubble edge: `bubble` minus the media padding, so the corners stay concentric. */
  media: number;
}

export const radius: RadiusTokens = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  pill: 999,
  bubble: 12,
  bubbleJoin: 4,
  media: 8,
};
