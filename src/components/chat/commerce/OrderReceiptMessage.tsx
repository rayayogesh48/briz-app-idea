import { CheckCircle2, Download, ReceiptText, Share2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { OrderReceiptPayload } from '../../../types/messages';
import { formatMoney as defaultFormatMoney, type MoneyFormatter } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';
import { StatusBadge } from '../primitives/StatusBadge';
import { CommerceCardHeader, CommerceNote } from './sections';

export interface OrderReceiptMessageProps {
  receipt?: OrderReceiptPayload;
  payload?: OrderReceiptPayload;
  formatMoney?: MoneyFormatter;
  onAction?: (actionId: string) => void;
}

export function OrderReceiptMessage({
  receipt,
  payload,
  formatMoney = defaultFormatMoney,
  onAction,
}: OrderReceiptMessageProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const data = (receipt ?? payload)!;
  const statusTone = data.paymentStatus === 'paid' ? 'success' : data.paymentStatus === 'refunded' ? 'danger' : 'warning';
  const statusLabel = data.paymentStatus === 'paid' ? 'Paid' : data.paymentStatus === 'refunded' ? 'Refunded' : 'Pending';

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <CommerceCardHeader title={`Invoice #${data.invoiceNumber}`} icon={ReceiptText} tone="success" />
        <StatusBadge label={statusLabel} tone={statusTone} size="sm" />
      </View>

      <View style={styles.metaRow}>
        <ChatText variant="bodySmall" color="textSecondary">
          Order #{data.orderId} • {data.date}
        </ChatText>
      </View>

      <View style={styles.divider} />

      <View style={styles.itemsList}>
        {data.items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <View style={styles.itemInfo}>
              <ChatText variant="titleSmall" numberOfLines={1}>
                {item.name}
              </ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Qty: {item.quantity} × {formatMoney(item.unitPrice)}
              </ChatText>
            </View>
            <ChatText variant="labelLarge">
              {formatMoney({ amount: item.quantity * item.unitPrice.amount, currency: item.unitPrice.currency })}
            </ChatText>
          </View>
        ))}
      </View>

      <View style={styles.divider} />

      <View style={styles.summarySection}>
        <View style={styles.summaryRow}>
          <ChatText variant="bodySmall" color="textSecondary">
            Subtotal
          </ChatText>
          <ChatText variant="bodySmall">{formatMoney(data.subtotal)}</ChatText>
        </View>

        {data.discount ? (
          <View style={styles.summaryRow}>
            <ChatText variant="bodySmall" color="accentSuccess">
              Discount
            </ChatText>
            <ChatText variant="bodySmall" color="accentSuccess">
              -{formatMoney(data.discount)}
            </ChatText>
          </View>
        ) : null}

        {data.tax ? (
          <View style={styles.summaryRow}>
            <ChatText variant="bodySmall" color="textSecondary">
              Tax
            </ChatText>
            <ChatText variant="bodySmall">{formatMoney(data.tax)}</ChatText>
          </View>
        ) : null}

        <View style={[styles.summaryRow, styles.totalRow]}>
          <ChatText variant="title">Total Amount</ChatText>
          <ChatText variant="title" color="accentPrimary">
            {formatMoney(data.total)}
          </ChatText>
        </View>

        <View style={styles.paymentMethodRow}>
          <CheckCircle2 size={16} color={colors.accentSuccess} strokeWidth={2} />
          <ChatText variant="bodySmall" color="textSecondary">
            Paid with <ChatText variant="labelMedium">{data.paymentMethod}</ChatText>
          </ChatText>
        </View>
      </View>

      {data.notes ? (
        <View style={styles.noteContainer}>
          <CommerceNote text={data.notes} />
        </View>
      ) : null}

      <View style={styles.actionsRow}>
        <MessageActionButton
          label="Download Receipt"
          icon={Download}
          variant="secondary"
          onPress={onAction ? () => onAction('download-receipt') : undefined}
        />
        <MessageActionButton
          label="Share"
          icon={Share2}
          variant="secondary"
          onPress={onAction ? () => onAction('share-receipt') : undefined}
        />
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      gap: theme.spacing.md,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    metaRow: {
      marginTop: -theme.spacing.xs,
    },
    divider: {
      height: theme.layout.borderWidth,
      backgroundColor: theme.colors.outline,
      marginVertical: theme.spacing.xxs,
    },
    itemsList: {
      gap: theme.spacing.sm,
    },
    itemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    itemInfo: {
      flex: 1,
    },
    summarySection: {
      gap: theme.spacing.xs,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    totalRow: {
      paddingTop: theme.spacing.xs,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
      marginTop: theme.spacing.xxs,
    },
    paymentMethodRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      marginTop: theme.spacing.xs,
    },
    noteContainer: {
      paddingTop: theme.spacing.xxs,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.xs,
    },
  });
