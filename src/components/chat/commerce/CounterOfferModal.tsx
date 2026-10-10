import { Minus, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Money, OrderItem } from '../../../types/messages';
import { formatMoney as defaultFormatMoney, type MoneyFormatter } from '../../../utils/format';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';

export interface CounterOfferModalProps {
  visible: boolean;
  orderId: string;
  items: readonly OrderItem[];
  formatMoney?: MoneyFormatter;
  onSubmit: (proposedItems: OrderItem[]) => void;
  onClose: () => void;
}

export function CounterOfferModal({
  visible,
  orderId,
  items,
  formatMoney = defaultFormatMoney,
  onSubmit,
  onClose,
}: CounterOfferModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [prices, setPrices] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    items.forEach((item) => {
      map[item.id] = item.proposedUnitPrice?.amount ?? item.unitPrice.amount;
    });
    return map;
  });

  const step = 50;

  const handleAdjustPrice = (itemId: string, delta: number) => {
    triggerHaptic('selection');
    setPrices((prev) => {
      const current = prev[itemId] ?? 0;
      return { ...prev, [itemId]: Math.max(0, current + delta) };
    });
  };

  const originalTotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice.amount, 0);
  const proposedTotal = items.reduce((sum, item) => sum + item.quantity * (prices[item.id] ?? item.unitPrice.amount), 0);
  const currency = items[0]?.unitPrice.currency ?? 'NPR';

  const handleSubmit = () => {
    triggerHaptic('success');
    const proposedItems: OrderItem[] = items.map((item) => {
      const proposedAmount = prices[item.id] ?? item.unitPrice.amount;
      const proposedUnitPrice: Money = { amount: proposedAmount, currency: item.unitPrice.currency };
      return {
        ...item,
        proposedUnitPrice: proposedAmount !== item.unitPrice.amount ? proposedUnitPrice : undefined,
      };
    });
    onSubmit(proposedItems);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ChatText variant="title">Counter-Offer</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Edit proposed unit prices for Order #{orderId}
              </ChatText>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close counter-offer">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView style={styles.itemList} contentContainerStyle={styles.itemListContent}>
            {items.map((item) => {
              const currentPrice = prices[item.id] ?? item.unitPrice.amount;
              const isDifferent = currentPrice !== item.unitPrice.amount;

              return (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <ChatText variant="titleSmall" numberOfLines={1} style={styles.itemName}>
                      {item.name}
                    </ChatText>
                    <ChatText variant="bodySmall" color="textSecondary">
                      Qty: {item.quantity}
                    </ChatText>
                  </View>

                  <View style={styles.priceRow}>
                    <View style={styles.originalCol}>
                      <ChatText variant="labelSmall" color="textSecondary">
                        Original:
                      </ChatText>
                      <ChatText variant="bodySmall" color="textSecondary">
                        {formatMoney(item.unitPrice)}
                      </ChatText>
                    </View>

                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => handleAdjustPrice(item.id, -step)}
                        style={styles.stepperButton}
                        accessibilityLabel="Decrease price"
                      >
                        <Minus size={16} color={colors.textPrimary} strokeWidth={2} />
                      </Pressable>
                      <View style={styles.priceDisplay}>
                        <ChatText
                          variant="titleSmall"
                          color={isDifferent ? 'accentPrimary' : 'textPrimary'}
                        >
                          {formatMoney({ amount: currentPrice, currency: item.unitPrice.currency })}
                        </ChatText>
                      </View>
                      <Pressable
                        onPress={() => handleAdjustPrice(item.id, step)}
                        style={styles.stepperButton}
                        accessibilityLabel="Increase price"
                      >
                        <Plus size={16} color={colors.textPrimary} strokeWidth={2} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.totals}>
              <View style={styles.totalRow}>
                <ChatText variant="bodySmall" color="textSecondary">
                  Original Total:
                </ChatText>
                <ChatText variant="bodySmall" color="textSecondary">
                  {formatMoney({ amount: originalTotal, currency })}
                </ChatText>
              </View>
              <View style={styles.totalRow}>
                <ChatText variant="title">Proposed Total:</ChatText>
                <ChatText variant="title" color="accentPrimary">
                  {formatMoney({ amount: proposedTotal, currency })}
                </ChatText>
              </View>
            </View>

            <View style={styles.actionButtons}>
              <MessageActionButton
                label="Send Counter-Offer"
                variant="primary"
                onPress={handleSubmit}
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
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    scrim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.colors.scrim,
    },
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
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.md,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    headerText: {
      gap: theme.spacing.xxs,
    },
    itemList: {
      maxHeight: 340,
    },
    itemListContent: {
      padding: theme.spacing.xl,
      gap: theme.spacing.md,
    },
    itemCard: {
      padding: theme.spacing.md,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
      gap: theme.spacing.sm,
    },
    itemHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    itemName: {
      flex: 1,
      marginEnd: theme.spacing.sm,
    },
    priceRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    originalCol: {
      gap: 2,
    },
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
    },
    stepperButton: {
      width: 36,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    priceDisplay: {
      paddingHorizontal: theme.spacing.sm,
      minWidth: 80,
      alignItems: 'center',
    },
    footer: {
      padding: theme.spacing.xl,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      gap: theme.spacing.md,
    },
    totals: {
      gap: theme.spacing.xs,
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    actionButtons: {
      paddingTop: theme.spacing.xs,
    },
  });
