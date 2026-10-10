import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';

export interface QuickRepliesProps {
  /** Suggested replies, in order. */
  replies: readonly string[];
  /** Called with the chosen reply. Send it, or place it in the composer. */
  onSelect: (reply: string) => void;
  /** Opens the saved replies manager sheet. */
  onOpenMore?: () => void;
}

/** One-tap suggested replies above the composer. Renders nothing when empty. */
export function QuickReplies({ replies, onSelect, onOpenMore }: QuickRepliesProps) {
  const styles = useThemedStyles(createStyles);
  if (replies.length === 0 && !onOpenMore) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
      style={styles.strip}
    >
      {onOpenMore ? (
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            onOpenMore();
          }}
          hitSlop={{ top: 4, bottom: 4 }}
          accessibilityRole="button"
          accessibilityLabel="Saved replies"
          style={({ pressed }) => [styles.chip, styles.moreChip, pressed && styles.pressed]}
        >
          <ChatText variant="labelSmall" color="accentPrimary" numberOfLines={1}>
            Saved ⚡
          </ChatText>
        </Pressable>
      ) : null}
      {replies.map((reply) => (
        <Pressable
          key={reply}
          onPress={() => {
            triggerHaptic('selection');
            onSelect(reply);
          }}
          hitSlop={{ top: 4, bottom: 4 }}
          accessibilityRole="button"
          accessibilityLabel={`Quick reply: ${reply}`}
          style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
        >
          <ChatText variant="bodySmall" color="accentPrimary" numberOfLines={1}>
            {reply}
          </ChatText>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    strip: { flexGrow: 0, backgroundColor: theme.colors.surface },
    content: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md, gap: theme.spacing.md },
    chip: {
      minHeight: 36,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
      borderRadius: theme.radius.pill,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.accentPrimary,
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    moreChip: {
      borderStyle: 'dashed',
      backgroundColor: theme.colors.surfaceDim,
      borderColor: theme.colors.outline,
    },
    pressed: { opacity: 0.6 },
  });
