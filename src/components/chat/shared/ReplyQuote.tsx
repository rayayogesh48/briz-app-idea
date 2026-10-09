import { Image } from 'expo-image';
import { CornerUpLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useBubbleMaxWidth } from '../../../hooks/useBubbleMaxWidth';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { MessageDirection, ReplyReference } from '../../../types/messages';
import { ChatText } from '../primitives/ChatText';

/** How far the reply bubble tucks over the bottom of the quoted bubble. */
export const REPLY_QUOTE_OVERLAP = 10;

const THUMBNAIL_SIZE = 72;
const MAX_WIDTH_RATIO = 0.85;

export interface ReplyCaptionContext {
  /** Direction of the reply (not of the quoted message). */
  direction: MessageDirection;
  /** Who wrote the reply, when known. */
  replierName?: string;
  /** Who wrote the quoted message. */
  originalSenderName: string;
}

/** Builds the line above a quoted message, e.g. "You replied to Maya". */
export type ReplyCaptionFormatter = (context: ReplyCaptionContext) => string;

export const formatReplyCaption: ReplyCaptionFormatter = ({ direction, replierName, originalSenderName }) => {
  if (direction === 'outgoing') return `You replied to ${originalSenderName}`;
  return replierName ? `${replierName} replied to ${originalSenderName}` : `Replied to ${originalSenderName}`;
};

export interface ReplyQuoteProps {
  reply: ReplyReference;
  /** Direction of the reply; the quote sits on the same side. */
  direction: MessageDirection;
  /** Line above the quote. */
  caption: string;
  /** Called when the quote is tapped, e.g. to scroll to the original message. */
  onPress?: () => void;
}

/**
 * The quoted message of a reply, in the Messenger / Instagram style: a caption
 * and a muted copy of the original that sits above the reply bubble, which
 * tucks over its bottom edge. Rendered by the message shell, outside the bubble.
 */
export function ReplyQuote({ reply, direction, caption, onPress }: ReplyQuoteProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const maxWidth = Math.round(useBubbleMaxWidth() * MAX_WIDTH_RATIO);
  const isOutgoing = direction === 'outgoing';

  return (
    <View style={[styles.container, isOutgoing ? styles.alignEnd : styles.alignStart]}>
      <View style={styles.caption}>
        <CornerUpLeft size={12} color={colors.textSecondary} strokeWidth={2.25} />
        <ChatText variant="caption" color="textSecondary" numberOfLines={1} style={styles.captionText}>
          {caption}
        </ChatText>
      </View>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : 'text'}
        accessibilityLabel={`${caption}: ${reply.preview}`}
        accessibilityHint={onPress ? 'Shows the original message' : undefined}
        style={({ pressed }) => [styles.quote, { maxWidth }, pressed && styles.pressed]}
      >
        {reply.thumbnailUri ? (
          <Image source={{ uri: reply.thumbnailUri }} style={styles.thumbnail} contentFit="cover" />
        ) : (
          <ChatText color="textSecondary" numberOfLines={2}>
            {reply.preview}
          </ChatText>
        )}
      </Pressable>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { marginBottom: -REPLY_QUOTE_OVERLAP, maxWidth: '100%' },
    alignStart: { alignItems: 'flex-start' },
    alignEnd: { alignItems: 'flex-end' },
    caption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xs,
      maxWidth: '100%',
    },
    captionText: { flexShrink: 1 },
    quote: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      // Extra room at the bottom, because the reply bubble covers it.
      paddingBottom: theme.spacing.md + REPLY_QUOTE_OVERLAP,
      borderRadius: theme.radius.bubble,
      backgroundColor: theme.colors.surfaceDim,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
    },
    pressed: { opacity: 0.7 },
    thumbnail: {
      width: THUMBNAIL_SIZE,
      height: THUMBNAIL_SIZE,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.skeleton,
      opacity: 0.75,
    },
  });
