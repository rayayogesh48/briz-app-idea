import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Reaction } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';

export interface MessageReactionsProps {
  reactions: readonly Reaction[];
  /** Toggles the current user's reaction for the pressed emoji. */
  onToggle?: (emoji: string) => void;
  /** Long-pressing or tapping details opens who reacted with what. */
  onPressDetails?: () => void;
  align?: 'start' | 'end';
}

const PILL_HEIGHT = 28;

/** Row of emoji reaction pills. The current user's reactions are outlined and announced as selected. */
export function MessageReactions({ reactions, onToggle, onPressDetails, align = 'start' }: MessageReactionsProps) {
  const { colors, layout } = useTheme();
  const styles = useThemedStyles(createStyles);
  const visible = reactions.filter((reaction) => reaction.count > 0);
  if (visible.length === 0) return null;

  const slop = (layout.touchTarget - PILL_HEIGHT) / 2;

  return (
    <View style={[styles.row, align === 'end' && styles.alignEnd]}>
      {visible.map((reaction) => {
        const mine = reaction.reactedByMe === true;
        return (
          <Pressable
            key={reaction.emoji}
            disabled={!onToggle && !onPressDetails}
            onPress={() => {
              triggerHaptic('selection');
              onToggle?.(reaction.emoji);
            }}
            onLongPress={
              onPressDetails
                ? () => {
                    triggerHaptic('impact');
                    onPressDetails();
                  }
                : undefined
            }
            hitSlop={{ top: slop, bottom: slop, left: 2, right: 2 }}
            accessibilityRole="button"
            accessibilityState={{ selected: mine }}
            accessibilityLabel={`${reaction.emoji} ${reaction.count} ${reaction.count === 1 ? 'reaction' : 'reactions'}`}
            accessibilityHint={mine ? 'Removes your reaction' : 'Adds your reaction'}
            style={({ pressed }) => [
              styles.pill,
              { borderColor: mine ? colors.accentPrimary : colors.outline },
              pressed && styles.pressed,
            ]}
          >
            {/* The tint sits on an opaque pill, so the bubble edge underneath never shows through. */}
            {mine ? <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.accentPrimaryContainer }]} /> : null}
            <ChatText style={styles.emoji} allowFontScaling={false}>
              {reaction.emoji}
            </ChatText>
            <ChatText variant="labelSmall" color={mine ? 'accentPrimary' : 'textSecondary'} allowFontScaling={false}>
              {reaction.count}
            </ChatText>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      // Pills straddle the bubble's bottom edge. The overlap equals the text bubble's
      // padding, so a pill never covers message content.
      marginTop: -theme.spacing.md,
      // Keeps the pills clear of the next bubble when no footer follows.
      marginBottom: theme.spacing.xs,
    },
    alignEnd: { justifyContent: 'flex-end' },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      height: PILL_HEIGHT,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.pill,
      borderWidth: theme.layout.borderWidth,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
      boxShadow: theme.shadows.sm,
    },
    emoji: { fontSize: 15, lineHeight: 20 },
    pressed: { transform: [{ scale: 0.94 }] },
  });
