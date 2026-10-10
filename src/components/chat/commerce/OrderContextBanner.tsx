import { ChevronRight, ShoppingBag, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Money } from '../../../types/messages';
import { formatMoney as defaultFormatMoney, type MoneyFormatter } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';
import { StatusBadge } from '../primitives/StatusBadge';

export interface OrderContextBannerProps {
  orderId: string;
  status: string;
  itemCount: number;
  total: Money;
  formatMoney?: MoneyFormatter;
  onPress?: () => void;
  onDismiss?: () => void;
}

/**
 * Sticky banner pinned under the header displaying the active order's status,
 * item count and total while chatting.
 */
export function OrderContextBanner({
  orderId,
  status,
  itemCount,
  total,
  formatMoney = defaultFormatMoney,
  onPress,
  onDismiss,
}: OrderContextBannerProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.banner}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`Active Order #${orderId}, ${status}, ${itemCount} items, total ${formatMoney(total)}`}
      >
        <View style={styles.iconContainer}>
          <ShoppingBag size={18} color={colors.accentPrimary} strokeWidth={2} />
        </View>

        <View style={styles.details}>
          <View style={styles.topLine}>
            <ChatText variant="labelMedium" numberOfLines={1}>
              Active Order #{orderId}
            </ChatText>
            <StatusBadge label={status} tone="success" size="sm" />
          </View>
          <ChatText variant="bodySmall" color="textSecondary" numberOfLines={1}>
            {itemCount} {itemCount === 1 ? 'item' : 'items'} • {formatMoney(total)}
          </ChatText>
        </View>

        <View style={styles.actionWrap}>
          <ChatText variant="labelSmall" color="accentPrimary">
            View
          </ChatText>
          <ChevronRight size={16} color={colors.accentPrimary} strokeWidth={2} />
        </View>
      </Pressable>

      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Dismiss order banner"
          style={styles.dismissButton}
        >
          <X size={16} color={colors.textSecondary} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
    },
    content: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    pressed: {
      opacity: 0.8,
    },
    iconContainer: {
      width: 32,
      height: 32,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.accentPrimaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    details: {
      flex: 1,
      gap: 2,
    },
    topLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    actionWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    dismissButton: {
      padding: theme.spacing.xs,
      marginStart: theme.spacing.xs,
    },
  });

