import { CircleAlert, CircleCheck, CircleX, Clock, HandCoins, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme, Tone } from '../../../theme/theme';
import type { PaymentActionId, PaymentPayload, PaymentStatus } from '../../../types/messages';
import { formatMoney, type MoneyFormatter } from '../../../utils/format';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';
import { StatusBadge } from '../primitives/StatusBadge';

export interface PaymentMessageProps {
  payment: PaymentPayload;
  formatMoney?: MoneyFormatter;
  /** Called with `pay`, `retry` or `view-receipt` depending on the status. */
  onAction?: (actionId: PaymentActionId) => void | Promise<void>;
}

interface StatusMeta {
  label: string;
  tone: Tone;
  icon: LucideIcon;
}

const STATUS_META: Record<PaymentStatus, StatusMeta> = {
  requested: { label: 'Requested', tone: 'warning', icon: HandCoins },
  pending: { label: 'Processing', tone: 'neutral', icon: Clock },
  completed: { label: 'Paid', tone: 'success', icon: CircleCheck },
  failed: { label: 'Failed', tone: 'danger', icon: CircleAlert },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: CircleX },
};

interface PaymentCta {
  id: PaymentActionId;
  label: string;
  variant: 'primary' | 'secondary';
}

function getCta(status: PaymentStatus, isIncoming: boolean): PaymentCta | undefined {
  // Only the party who owes money can pay a request or retry a failed payment.
  if (status === 'requested' && isIncoming) return { id: 'pay', label: 'Pay now', variant: 'primary' };
  if (status === 'failed' && !isIncoming) return { id: 'retry', label: 'Retry payment', variant: 'primary' };
  if (status === 'completed') return { id: 'view-receipt', label: 'View receipt', variant: 'secondary' };
  return undefined;
}

function getHeading(status: PaymentStatus, isIncoming: boolean, name: string): string {
  if (status === 'requested') return isIncoming ? `${name} requested` : `You requested from ${name}`;
  return isIncoming ? `${name} sent you` : `You sent ${name}`;
}

/** Payment or payment request: amount, counterparty, status and the relevant action. */
export function PaymentMessage({ payment, formatMoney: format = formatMoney, onAction }: PaymentMessageProps) {
  const { direction } = useBubble();
  const styles = useThemedStyles(createStyles);
  const isIncoming = direction === 'incoming';
  const meta = STATUS_META[payment.status];
  const cta = getCta(payment.status, isIncoming);

  return (
    <View style={styles.container}>
      <View style={styles.summary}>
        <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
          {getHeading(payment.status, isIncoming, payment.counterpartyName)}
        </ChatText>
        <ChatText
          variant="display"
          style={payment.status === 'cancelled' && styles.struck}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {format(payment.amount)}
        </ChatText>
        <StatusBadge label={meta.label} tone={meta.tone} icon={meta.icon} />
      </View>
      {payment.note ? (
        <ChatText variant="bodySmall" color="textSecondary">
          {payment.note}
        </ChatText>
      ) : null}
      {cta ? (
        <MessageActionButton
          label={cta.label}
          variant={cta.variant}
          onPress={onAction ? () => onAction(cta.id) : undefined}
          disabled={!onAction}
        />
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { gap: theme.spacing.lg },
    summary: { gap: theme.spacing.xs },
    struck: { textDecorationLine: 'line-through', opacity: 0.6 },
  });
