import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { ATTACHMENT_OPTIONS, type AttachmentOptionId } from './attachmentOptions';

export interface AttachmentMenuProps {
  visible: boolean;
  /** Entries to show, in order. */
  options: readonly AttachmentOptionId[];
  /** Called with the chosen option. The menu does not close itself. */
  onSelect: (option: AttachmentOptionId) => void;
  onClose: () => void;
}

const ICON_CIRCLE = 52;

/** Bottom sheet listing what can be attached to a message. It only reports the choice; the app opens the picker. */
export function AttachmentMenu({ visible, options, onSelect, onClose }: AttachmentMenuProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close attachment menu"
        />
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.grabber} />
          <ChatText variant="titleSmall" style={styles.title} accessibilityRole="header">
            Share
          </ChatText>
          <View style={styles.grid}>
            {options.map((id) => {
              const { label, icon: Icon, tone } = ATTACHMENT_OPTIONS[id];
              const { foreground, container } = getToneColors(colors, tone);
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    triggerHaptic('selection');
                    onSelect(id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  testID={`attachment-option-${id}`}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                >
                  <View style={[styles.iconCircle, { backgroundColor: container }]}>
                    <Icon size={24} color={foreground} strokeWidth={1.75} />
                  </View>
                  <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
                    {label}
                  </ChatText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
    sheet: {
      width: '100%',
      maxWidth: 480,
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xxxl,
      boxShadow: theme.shadows.lg,
    },
    grabber: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.outline,
      marginBottom: theme.spacing.lg,
    },
    title: { paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.md },
    grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: theme.spacing.xl },
    option: { width: '25%', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.xs },
    iconCircle: {
      width: ICON_CIRCLE,
      height: ICON_CIRCLE,
      borderRadius: ICON_CIRCLE / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.6, transform: [{ scale: 0.96 }] },
  });
