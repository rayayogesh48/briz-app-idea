import { Ban } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface BlockedBarProps {
  /** Name of the blocked person. */
  name: string;
  onUnblock: () => void;
  /** Bottom safe-area inset. */
  bottomInset?: number;
}

/** Takes the composer's place while the other person is blocked: says why you can't write, and offers the way back. */
export function BlockedBar({ name, onUnblock, bottomInset = 0 }: BlockedBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.bar, { paddingBottom: styles.bar.paddingVertical + bottomInset }]} testID="blocked-bar">
      <Ban size={20} color={colors.textSecondary} strokeWidth={2} />
      <View style={styles.text}>
        <ChatText variant="titleSmall">You blocked {name}</ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary">
          You can’t message or call each other. Orders already placed are not affected.
        </ChatText>
      </View>
      <Pressable
        onPress={onUnblock}
        accessibilityRole="button"
        accessibilityLabel={`Unblock ${name}`}
        hitSlop={8}
        style={({ pressed }) => [styles.unblock, pressed && styles.pressed]}
      >
        <ChatText variant="labelMedium">Unblock</ChatText>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      backgroundColor: theme.colors.surface,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
    },
    text: { flex: 1, gap: theme.spacing.xxs },
    unblock: {
      minHeight: 32,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    pressed: { opacity: 0.6 },
  });
