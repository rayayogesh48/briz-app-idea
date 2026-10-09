import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export type DeleteScope = 'for-you' | 'for-everyone';

export interface DeleteMessageDialogProps {
  visible: boolean;
  /**
   * Offer "Delete for everyone". Usually true only for the user's own messages
   * that haven't already been deleted.
   */
  canDeleteForEveryone?: boolean;
  /** Called with the chosen scope. The dialog does not close itself. */
  onConfirm: (scope: DeleteScope) => void;
  onCancel: () => void;
}

/**
 * Confirmation shown before deleting a message. "Delete for everyone" removes
 * it from the conversation for all participants; "Delete for you" only hides
 * it for the current user.
 */
export function DeleteMessageDialog({
  visible,
  canDeleteForEveryone = false,
  onConfirm,
  onCancel,
}: DeleteMessageDialogProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
        />
        <View style={styles.dialog} accessibilityRole="alert" accessibilityViewIsModal>
          <View style={styles.text}>
            <ChatText variant="title" accessibilityRole="header">
              Delete message?
            </ChatText>
            <ChatText variant="bodySmall" color="textSecondary">
              {canDeleteForEveryone
                ? 'Delete it for everyone in this chat, or only for you. This can’t be undone.'
                : 'This message will be removed for you. Others in the chat will still see it.'}
            </ChatText>
          </View>

          <View>
            {canDeleteForEveryone ? (
              <DialogOption
                label="Delete for everyone"
                destructive
                onPress={() => onConfirm('for-everyone')}
                testID="delete-for-everyone"
              />
            ) : null}
            <DialogOption label="Delete for you" destructive onPress={() => onConfirm('for-you')} testID="delete-for-you" />
            <DialogOption label="Cancel" onPress={onCancel} testID="delete-cancel" />
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface DialogOptionProps {
  label: string;
  destructive?: boolean;
  onPress: () => void;
  testID: string;
}

function DialogOption({ label, destructive = false, onPress, testID }: DialogOptionProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.surfaceContainer }]}
    >
      <ChatText variant={destructive ? 'titleSmall' : 'bodySmall'} color={destructive ? 'accentDanger' : 'textPrimary'}>
        {label}
      </ChatText>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xxl },
    dialog: {
      width: '100%',
      maxWidth: 320,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
      boxShadow: theme.shadows.lg,
    },
    text: { padding: theme.spacing.xxl, paddingBottom: theme.spacing.xl, gap: theme.spacing.md, alignItems: 'center' },
    option: {
      minHeight: theme.layout.touchTarget + theme.spacing.xs,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outline,
    },
  });
