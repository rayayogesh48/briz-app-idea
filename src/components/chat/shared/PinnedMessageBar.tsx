import { Pin, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface PinnedMessageBarProps {
  /** One-line summary of the pinned message. */
  preview: string;
  /** Tapping the bar, e.g. to scroll to the message. */
  onPress?: () => void;
  /** Shows an unpin button. */
  onUnpin?: () => void;
}

/** Bar under the chat header that keeps one pinned message within reach. */
export function PinnedMessageBar({ preview, onPress, onUnpin }: PinnedMessageBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.bar}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel={`Pinned message: ${preview}`}
        accessibilityHint={onPress ? 'Shows the message' : undefined}
        testID="pinned-message-bar"
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}
      >
        <View style={[styles.rule, { backgroundColor: colors.accentPrimary }]} />
        <Pin size={16} color={colors.accentPrimary} strokeWidth={2} />
        <View style={styles.text}>
          <ChatText variant="labelMedium" color="accentPrimary">
            Pinned message
          </ChatText>
          <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
            {preview}
          </ChatText>
        </View>
      </Pressable>
      {onUnpin ? (
        <Pressable
          onPress={onUnpin}
          accessibilityRole="button"
          accessibilityLabel="Unpin message"
          testID="pinned-message-unpin"
          style={({ pressed }) => [styles.unpin, pressed && styles.pressed]}
        >
          <X size={18} color={colors.textSecondary} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    content: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: theme.layout.touchTarget,
      paddingStart: theme.spacing.xl,
      paddingVertical: theme.spacing.sm,
    },
    rule: { width: 2, alignSelf: 'stretch', borderRadius: 1 },
    text: { flex: 1 },
    unpin: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.6 },
  });
