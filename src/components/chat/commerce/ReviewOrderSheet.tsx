import { Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { MoneyFormatter } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';
import type { OrderDetailsData } from './OrderDetailsCard';
import { CommerceNote, OrderItemList, OrderSummary } from './sections';

export type ReviewOrderDecision = 'accept' | 'decline';

export interface ReviewOrderSheetProps {
  visible: boolean;
  order: OrderDetailsData;
  /** Sheet heading. Defaults to "Review Order". */
  title?: string;
  formatMoney?: MoneyFormatter;
  /** Return a promise to keep the sheet open, showing progress, until it settles. */
  onDecide: (decision: ReviewOrderDecision) => void | Promise<void>;
  onClose: () => void;
}

/**
 * Bottom sheet where an order or offer is read in full and then accepted or
 * declined. The two choices carry the same weight; the card that opens the
 * sheet only offers "Review".
 */
export function ReviewOrderSheet({
  visible,
  order,
  title = 'Review Order',
  formatMoney,
  onDecide,
  onClose,
}: ReviewOrderSheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [pending, setPending] = useState<ReviewOrderDecision>();

  const decide = async (decision: ReviewOrderDecision) => {
    setPending(decision);
    try {
      await onDecide(decision);
      onClose();
    } finally {
      setPending(undefined);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close review" />
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ChatText variant="title">{title}</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Order #{order.orderId}
              </ChatText>
            </View>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close review">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            <OrderItemList items={order.items} totalItemCount={order.totalItemCount} formatMoney={formatMoney} />
            {order.notes ? <CommerceNote text={order.notes} /> : null}
            <OrderSummary total={order.total} formatMoney={formatMoney} />
          </ScrollView>

          <View style={styles.actions}>
            <View style={styles.action}>
              <MessageActionButton
                label="Decline"
                icon={X}
                variant="secondary"
                disabled={pending === 'accept'}
                onPress={() => decide('decline')}
                testID="review-order-decline"
              />
            </View>
            <View style={styles.action}>
              <MessageActionButton
                label="Accept"
                icon={Check}
                variant="secondary"
                disabled={pending === 'decline'}
                onPress={() => decide('accept')}
                testID="review-order-accept"
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'flex-end' },
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: theme.colors.scrim },
    sheet: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      maxHeight: '80%',
      paddingTop: theme.spacing.xl,
      boxShadow: theme.shadows.lg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
    },
    headerText: { flex: 1, gap: theme.spacing.xxs },
    scroll: { flexGrow: 0 },
    content: { padding: theme.spacing.xl, gap: theme.spacing.lg },
    actions: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xl,
    },
    action: { flex: 1 },
  });
