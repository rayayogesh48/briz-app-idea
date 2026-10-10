import { StyleSheet, View } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';

export interface MessageRequestBarProps {
  /** Name of the person asking to chat. */
  name: string;
  /** Return a promise to show progress on the pressed button. */
  onAccept: () => void | Promise<void>;
  onDelete: () => void | Promise<void>;
  onBlock: () => void | Promise<void>;
  /** Bottom safe-area inset. */
  bottomInset?: number;
}

/**
 * Takes the composer's place on a first-contact chat. The recipient reads the
 * message without the sender knowing, then accepts, deletes or blocks; the
 * three choices carry the same weight.
 */
export function MessageRequestBar({ name, onAccept, onDelete, onBlock, bottomInset = 0 }: MessageRequestBarProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.bar, { paddingBottom: styles.bar.paddingVertical + bottomInset }]} testID="message-request-bar">
      <View style={styles.text}>
        <ChatText variant="titleSmall" style={styles.centered}>
          {name} wants to message you
        </ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary" style={styles.centered}>
          You haven’t chatted before. They won’t know you’ve seen this until you accept.
        </ChatText>
      </View>
      <View style={styles.actions}>
        <View style={styles.action}>
          <MessageActionButton label="Block" variant="secondary" onPress={onBlock} testID="message-request-block" />
        </View>
        <View style={styles.action}>
          <MessageActionButton label="Delete" variant="secondary" onPress={onDelete} testID="message-request-delete" />
        </View>
        <View style={styles.action}>
          <MessageActionButton label="Accept" variant="secondary" onPress={onAccept} testID="message-request-accept" />
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    bar: {
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      backgroundColor: theme.colors.surface,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
    },
    text: { gap: theme.spacing.xxs },
    centered: { textAlign: 'center' },
    actions: { flexDirection: 'row', gap: theme.spacing.md },
    action: { flex: 1 },
  });
