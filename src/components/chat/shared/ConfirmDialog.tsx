import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  /** Explains what will happen. */
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Renders the confirm option in the danger color. */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Centred two-option confirmation for a single consequential action. Tapping outside cancels. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
        />
        <View style={styles.dialog} accessibilityRole="alert" accessibilityViewIsModal>
          <View style={styles.text}>
            <ChatText variant="title" accessibilityRole="header" style={styles.centered}>
              {title}
            </ChatText>
            {message ? (
              <ChatText variant="bodySmall" color="textSecondary" style={styles.centered}>
                {message}
              </ChatText>
            ) : null}
          </View>
          <Pressable
            onPress={onConfirm}
            accessibilityRole="button"
            accessibilityLabel={confirmLabel}
            testID="confirm-dialog-confirm"
            style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.surfaceContainer }]}
          >
            <ChatText variant="titleSmall" color={destructive ? 'accentDanger' : 'accentPrimary'}>
              {confirmLabel}
            </ChatText>
          </Pressable>
          <Pressable
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel={cancelLabel}
            testID="confirm-dialog-cancel"
            style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.surfaceContainer }]}
          >
            <ChatText variant="bodySmall">{cancelLabel}</ChatText>
          </Pressable>
        </View>
      </View>
    </Modal>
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
    text: { padding: theme.spacing.xxl, paddingBottom: theme.spacing.xl, gap: theme.spacing.md },
    centered: { textAlign: 'center' },
    option: {
      minHeight: theme.layout.touchTarget + theme.spacing.xs,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outline,
    },
  });
