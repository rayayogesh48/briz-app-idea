import { useWindowDimensions } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

/**
 * Widest a bubble may be on the current screen: the Figma reference width,
 * reduced proportionally on narrow devices.
 */
export function useBubbleMaxWidth(): number {
  const { width } = useWindowDimensions();
  const { layout } = useTheme();
  return Math.round(Math.min(layout.bubbleMaxWidth, width * layout.bubbleMaxWidthRatio));
}
