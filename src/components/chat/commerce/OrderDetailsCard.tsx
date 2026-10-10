import type { LucideIcon } from 'lucide-react-native';

import type { Tone } from '../../../theme/theme';
import type { CommerceActionConfig, Money, OrderItem, OrderOutcome } from '../../../types/messages';
import type { MoneyFormatter } from '../../../utils/format';
import type { CommerceActionCallback } from './CommerceCardActions';
import { CommerceMessageCard } from './CommerceMessageCard';
import { isFinalOutcome, type OrderOutcomeLabels } from './orderOutcomes';
import { CommerceCardHeader, CommerceNote, OrderItemList, OrderSummary } from './sections';

export interface OrderDetailsData {
  orderId: string;
  items: readonly OrderItem[];
  totalItemCount?: number;
  total: Money;
  notes?: string;
  outcome?: OrderOutcome;
  actions?: readonly CommerceActionConfig[];
}

export interface OrderDetailsCardProps {
  title: string;
  icon: LucideIcon;
  order: OrderDetailsData;
  /** Header accent. Orders with a final outcome default to a neutral header, as in Figma. */
  tone?: Tone;
  formatMoney?: MoneyFormatter;
  outcomeLabels?: OrderOutcomeLabels;
  onAction?: CommerceActionCallback;
}

/**
 * Shared layout for the item-list cards (order request, order confirmation,
 * offer review): header, items, notes, then the total directly above the
 * decision. The outcome notice and actions come from `CommerceMessageCard`.
 */
export function OrderDetailsCard({
  title,
  icon,
  order,
  tone,
  formatMoney,
  outcomeLabels,
  onAction,
}: OrderDetailsCardProps) {
  return (
    <CommerceMessageCard
      header={
        <CommerceCardHeader
          title={title}
          icon={icon}
          tone={tone ?? (isFinalOutcome(order.outcome) ? 'neutral' : undefined)}
        />
      }
      outcome={order.outcome}
      outcomeLabels={outcomeLabels}
      actions={order.actions}
      onAction={onAction}
    >
      <OrderItemList
        items={order.items}
        totalItemCount={order.totalItemCount}
        formatMoney={formatMoney}
        onViewAll={onAction ? () => void onAction('view-all-items') : undefined}
      />
      {order.notes ? <CommerceNote text={order.notes} /> : null}
      <OrderSummary total={order.total} formatMoney={formatMoney} />
    </CommerceMessageCard>
  );
}
