import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { UserOrderSummary } from '../../../types/profile';
import { formatMoney as defaultFormatMoney, type MoneyFormatter } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';
import { StatusBadge } from '../primitives/StatusBadge';

export interface OrderListItemProps {
  order: UserOrderSummary;
  formatMoney?: MoneyFormatter;
  onPress?: () => void;
}

/** One order in a person's order list: id and status, then date, item count and total. */
export function OrderListItem({ order, formatMoney = defaultFormatMoney, onPress }: OrderListItemProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const total = formatMoney(order.total);
  const items = `${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'}`;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`Order ${order.orderId}, ${order.status}, ${order.date}, ${items}, ${total}`}
      testID={`order-list-item-${order.orderId}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <View style={styles.top}>
          <ChatText variant="titleSmall">Order #{order.orderId}</ChatText>
          <StatusBadge label={order.status} tone={order.tone} size="sm" />
        </View>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {order.date} · {items}
        </ChatText>
      </View>
      <ChatText variant="labelLarge">{total}</ChatText>
      {onPress ? <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} /> : null}
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 56,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    text: { flex: 1, gap: theme.spacing.xxs },
    top: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: theme.spacing.md },
    pressed: { backgroundColor: theme.colors.surfaceContainer },
  });
