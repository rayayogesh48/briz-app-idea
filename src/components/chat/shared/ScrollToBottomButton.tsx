import { ChevronDown } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface ScrollToBottomButtonProps {
  /** Render the button. Usually true while the list is scrolled away from the latest message. */
  visible: boolean;
  /** New messages that arrived while scrolled away. Shown as a badge. */
  unseenCount?: number;
  onPress: () => void;
}

const SIZE = 40;
const MAX_COUNT = 99;

/** Floating button that returns to the latest message, with a count of what arrived meanwhile. */
export function ScrollToBottomButton({ visible, unseenCount = 0, onPress }: ScrollToBottomButtonProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  if (!visible) return null;

  const label =
    unseenCount > 0
      ? `Scroll to latest, ${unseenCount} new ${unseenCount === 1 ? 'message' : 'messages'}`
      : 'Scroll to latest message';

  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID="scroll-to-bottom"
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <ChevronDown size={22} color={colors.textPrimary} strokeWidth={2} />
      {unseenCount > 0 ? (
        <View style={styles.badge}>
          <ChatText variant="labelSmall" color="textOnAccent" allowFontScaling={false}>
            {unseenCount > MAX_COUNT ? `${MAX_COUNT}+` : unseenCount}
          </ChatText>
        </View>
      ) : null}
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      position: 'absolute',
      end: theme.spacing.xl,
      bottom: theme.spacing.lg,
      width: SIZE,
      height: SIZE,
      borderRadius: SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      boxShadow: theme.shadows.lg,
    },
    pressed: { transform: [{ scale: 0.94 }] },
    badge: {
      position: 'absolute',
      top: -6,
      end: -4,
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      paddingHorizontal: theme.spacing.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentPrimary,
    },
  });
