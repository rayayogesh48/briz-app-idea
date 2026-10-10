import { CheckSquare, Forward, Trash2, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';

export interface MultiSelectActionBarProps {
  selectedCount: number;
  totalCount?: number;
  onSelectAll?: () => void;
  onForward: () => void;
  onDelete: () => void;
  onCancel: () => void;
  bottomInset?: number;
}

export function MultiSelectActionBar({
  selectedCount,
  totalCount,
  onSelectAll,
  onForward,
  onDelete,
  onCancel,
  bottomInset = 0,
}: MultiSelectActionBarProps) {
  const { colors, spacing } = useTheme();
  const styles = useThemedStyles(createStyles);

  const hasSelection = selectedCount > 0;
  const isAllSelected = totalCount !== undefined && totalCount > 0 && selectedCount === totalCount;

  return (
    <View style={[styles.container, { paddingBottom: Math.max(bottomInset, spacing.md) }]}>
      <View style={styles.topRow}>
        <View style={styles.countWrapper}>
          <ChatText variant="title">
            {selectedCount} {selectedCount === 1 ? 'message' : 'messages'} selected
          </ChatText>
        </View>

        <View style={styles.topActions}>
          {onSelectAll && totalCount ? (
            <Pressable
              onPress={() => {
                triggerHaptic('selection');
                onSelectAll();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={isAllSelected ? 'Deselect all' : 'Select all'}
              style={styles.topButton}
            >
              <CheckSquare size={16} color={colors.accentPrimary} strokeWidth={2} />
              <ChatText variant="labelMedium" color="accentPrimary">
                {isAllSelected ? 'Deselect all' : 'Select all'}
              </ChatText>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              onCancel();
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Cancel selection"
            style={styles.cancelButton}
          >
            <X size={18} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      <View style={styles.actionRow}>
        <Pressable
          onPress={() => {
            if (!hasSelection) return;
            triggerHaptic('selection');
            onForward();
          }}
          disabled={!hasSelection}
          accessibilityRole="button"
          accessibilityLabel={`Forward ${selectedCount} messages`}
          style={({ pressed }) => [
            styles.actionButton,
            styles.forwardButton,
            !hasSelection && styles.buttonDisabled,
            pressed && styles.buttonPressed,
          ]}
        >
          <Forward size={18} color={hasSelection ? colors.accentPrimary : colors.textSecondary} strokeWidth={2} />
          <ChatText variant="labelMedium" color={hasSelection ? 'accentPrimary' : 'textSecondary'}>
            Forward
          </ChatText>
        </Pressable>

        <Pressable
          onPress={() => {
            if (!hasSelection) return;
            triggerHaptic('selection');
            onDelete();
          }}
          disabled={!hasSelection}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${selectedCount} messages`}
          style={({ pressed }) => [
            styles.actionButton,
            styles.deleteButton,
            !hasSelection && styles.buttonDisabled,
            pressed && styles.buttonPressed,
          ]}
        >
          <Trash2 size={18} color={hasSelection ? colors.accentDanger : colors.textSecondary} strokeWidth={2} />
          <ChatText variant="labelMedium" color={hasSelection ? 'accentDanger' : 'textSecondary'}>
            Delete
          </ChatText>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.colors.surface,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
      gap: theme.spacing.md,
      boxShadow: theme.shadows.lg,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    countWrapper: {
      flex: 1,
    },
    topActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    topButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.xxs,
    },
    cancelButton: {
      padding: theme.spacing.xs,
    },
    actionRow: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    actionButton: {
      flex: 1,
      height: 42,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      backgroundColor: theme.colors.surfaceContainer,
    },
    forwardButton: {
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    deleteButton: {
      backgroundColor: theme.colors.accentDangerContainer,
    },
    buttonDisabled: {
      opacity: 0.4,
    },
    buttonPressed: {
      transform: [{ scale: 0.97 }],
    },
  });
