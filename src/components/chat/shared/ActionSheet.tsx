import type { LucideIcon } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface ActionSheetItem<TId extends string = string> {
  id: TId;
  label: string;
  icon: LucideIcon;
  /** Renders the row in the danger color. */
  destructive?: boolean;
}

export interface ActionSheetProps<TId extends string = string> {
  visible: boolean;
  items: readonly ActionSheetItem<TId>[];
  /** Optional heading, e.g. the name of what the actions apply to. */
  title?: string;
  /** Bottom safe-area inset. */
  bottomInset?: number;
  /** Called with the chosen item id. The sheet does not close itself. */
  onSelect: (id: TId) => void;
  onClose: () => void;
}

/** Bottom sheet listing actions for one object, with an icon per row. Tapping outside closes it. */
export function ActionSheet<TId extends string = string>({
  visible,
  items,
  title,
  bottomInset = 0,
  onSelect,
  onClose,
}: ActionSheetProps<TId>) {
  const { colors, spacing } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(bottomInset, spacing.xl) }]}
          accessibilityRole="menu"
          accessibilityViewIsModal
        >
          <View style={styles.grabber} />
          {title ? (
            <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1} style={styles.title}>
              {title}
            </ChatText>
          ) : null}
          {items.map(({ id, label, icon: Icon, destructive }) => {
            const color = destructive ? colors.accentDanger : colors.textPrimary;
            return (
              <Pressable
                key={id}
                onPress={() => onSelect(id)}
                accessibilityRole="menuitem"
                accessibilityLabel={label}
                testID={`action-sheet-${id}`}
                style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surfaceContainer }]}
              >
                <Icon size={24} color={destructive ? colors.accentDanger : colors.textSecondary} strokeWidth={1.75} />
                <ChatText variant="bodyLarge" style={[styles.label, { color }]}>
                  {label}
                </ChatText>
              </Pressable>
            );
          })}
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
      paddingTop: theme.spacing.md,
      boxShadow: theme.shadows.lg,
    },
    grabber: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.outline,
      marginBottom: theme.spacing.md,
    },
    title: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.md },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xl,
      minHeight: 56,
      paddingHorizontal: theme.spacing.xl,
    },
    label: { flex: 1 },
  });
