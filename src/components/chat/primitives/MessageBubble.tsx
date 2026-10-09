import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useBubbleMaxWidth } from '../../../hooks/useBubbleMaxWidth';
import { useTheme } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { GroupPosition, MessageDirection } from '../../../types/messages';
import { BubbleContext, getDirectionTone, type BubbleContextValue } from './BubbleContext';
import { MessageTail } from './MessageTail';

/** Inner padding preset. `media` hugs images; `card` matches Briz action cards. */
export type BubblePadding = 'text' | 'card' | 'media' | 'none';

export interface MessageBubbleProps {
  direction: MessageDirection;
  groupPosition?: GroupPosition;
  padding?: BubblePadding;
  /** `bare` drops the surface, border and tail (stickers, video notes). */
  variant?: 'filled' | 'bare';
  /** Stretch to the maximum width instead of hugging content. */
  fullWidth?: boolean;
  /** Overrides the responsive maximum width. */
  maxWidth?: number;
  /** Forces the pointed tail on or off. Defaults to the theme's `layout.bubbleTail` on `single` and `last` messages. */
  showTail?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function getBubblePadding(theme: Theme, padding: BubblePadding): { horizontal: number; vertical: number } {
  switch (padding) {
    case 'text':
      return { horizontal: theme.spacing.lg, vertical: theme.spacing.md };
    case 'card':
      return { horizontal: theme.spacing.lg, vertical: theme.spacing.lg };
    case 'media':
      return { horizontal: theme.spacing.xs, vertical: theme.spacing.xs };
    case 'none':
      return { horizontal: 0, vertical: 0 };
  }
}

/** The message surface: background, border, corner radius and tail. */
export function MessageBubble({
  direction,
  groupPosition = 'single',
  padding = 'text',
  variant = 'filled',
  fullWidth = false,
  maxWidth,
  showTail,
  style,
  children,
}: MessageBubbleProps) {
  const theme = useTheme();
  const responsiveMaxWidth = useBubbleMaxWidth();
  const resolvedMaxWidth = maxWidth ?? responsiveMaxWidth;
  const isFilled = variant === 'filled';
  const insets = getBubblePadding(theme, padding);
  const borderWidth = isFilled ? theme.layout.borderWidth : 0;
  const contentWidth = resolvedMaxWidth - 2 * (insets.horizontal + borderWidth);

  const isIncoming = direction === 'incoming';
  const backgroundColor = isIncoming ? theme.colors.incomingBubble : theme.colors.outgoingBubble;
  const borderColor = isIncoming ? theme.colors.incomingBubbleBorder : theme.colors.outgoingBubbleBorder;
  const endsGroup = groupPosition === 'single' || groupPosition === 'last';
  const hasTail = isFilled && (showTail ?? (theme.layout.bubbleTail && endsGroup));

  // The bottom corner on the sender's side is tightened so direction reads without a
  // tail: bottom-left for incoming, bottom-right for outgoing.
  const { bubble, bubbleJoin } = theme.radius;
  const senderBottom = hasTail ? bubble : bubbleJoin;
  const corners = isIncoming
    ? {
        borderTopStartRadius: bubble,
        borderBottomStartRadius: senderBottom,
        borderTopEndRadius: bubble,
        borderBottomEndRadius: bubble,
      }
    : {
        borderTopStartRadius: bubble,
        borderBottomStartRadius: bubble,
        borderTopEndRadius: bubble,
        borderBottomEndRadius: senderBottom,
      };

  const context = useMemo<BubbleContextValue>(
    () => ({ direction, tone: getDirectionTone(direction), contentWidth }),
    [direction, contentWidth],
  );

  return (
    <BubbleContext.Provider value={context}>
      <View
        style={[
          styles.bubble,
          {
            maxWidth: resolvedMaxWidth,
            paddingHorizontal: insets.horizontal,
            paddingVertical: insets.vertical,
          },
          fullWidth && { width: resolvedMaxWidth },
          isFilled && { backgroundColor, borderColor, borderWidth, ...corners },
          style,
        ]}
      >
        {hasTail ? (
          <MessageTail direction={direction} color={backgroundColor} borderColor={borderColor} />
        ) : null}
        {children}
      </View>
    </BubbleContext.Provider>
  );
}

const styles = StyleSheet.create({
  bubble: { flexShrink: 1 },
});
