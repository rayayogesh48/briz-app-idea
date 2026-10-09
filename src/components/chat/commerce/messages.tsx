import { Info, ShoppingBag } from 'lucide-react-native';

import type {
  OfferReviewPayload,
  OrderConfirmationPayload,
  OrderRequestPayload,
  OrderStatusPayload,
  PickupInformationPayload,
} from '../../../types/messages';
import type { MoneyFormatter } from '../../../utils/format';
import type { CommerceActionCallback } from './CommerceCardActions';
import { CommerceMessageCard } from './CommerceMessageCard';
import { OrderDetailsCard } from './OrderDetailsCard';
import { isFinalOutcome, type OrderOutcomeLabels } from './orderOutcomes';
import { CommerceCardHeader, CommerceInfoNotice, ContactInfo, OrderReference, ScheduleInfo } from './sections';

interface CommerceMessageProps {
  /** Card title. Defaults to the message name plus the order id. */
  title?: string;
  formatMoney?: MoneyFormatter;
  /** Copy overrides for the outcome notice, e.g. for localisation. */
  outcomeLabels?: OrderOutcomeLabels;
  /** Receives the id of the pressed action, including inline links such as `view-all-items`. */
  onAction?: CommerceActionCallback;
}

export interface OrderRequestMessageProps extends CommerceMessageProps {
  order: OrderRequestPayload;
}

/** A customer's order request, optionally with proposed (counter-offer) prices. */
export function OrderRequestMessage({ order, title, ...rest }: OrderRequestMessageProps) {
  return <OrderDetailsCard {...rest} order={order} icon={ShoppingBag} title={title ?? `Order Request #${order.orderId}`} />;
}

export interface OrderConfirmationMessageProps extends CommerceMessageProps {
  order: OrderConfirmationPayload;
}

/** Confirmed items and final total, with follow-up actions such as modify or cancel. */
export function OrderConfirmationMessage({ order, title, ...rest }: OrderConfirmationMessageProps) {
  return (
    <OrderDetailsCard {...rest} order={order} icon={ShoppingBag} title={title ?? `Order Confirmation #${order.orderId}`} />
  );
}

export interface OfferReviewMessageProps extends CommerceMessageProps {
  offer: OfferReviewPayload;
}

/** A seller's offer on requested items, awaiting review or decline. */
export function OfferReviewMessage({ offer, title, ...rest }: OfferReviewMessageProps) {
  return <OrderDetailsCard {...rest} order={offer} icon={ShoppingBag} title={title ?? `Offer Review #${offer.orderId}`} />;
}

export interface PickupInformationMessageProps extends CommerceMessageProps {
  pickup: PickupInformationPayload;
}

/** Where and when to collect an order, with directions and call actions. */
export function PickupInformationMessage({
  pickup,
  title = 'Pickup Information',
  formatMoney,
  outcomeLabels,
  onAction,
}: PickupInformationMessageProps) {
  return (
    <CommerceMessageCard
      header={
        <CommerceCardHeader title={title} icon={Info} tone={isFinalOutcome(pickup.outcome) ? 'neutral' : undefined} />
      }
      outcome={pickup.outcome}
      outcomeLabels={outcomeLabels}
      actions={pickup.actions}
      onAction={onAction}
    >
      <OrderReference
        orderId={pickup.orderId}
        total={pickup.total}
        formatMoney={formatMoney}
        onPress={onAction ? () => void onAction('view-order-details') : undefined}
      />
      <ContactInfo
        name={pickup.storeName}
        schedule={pickup.schedule}
        address={pickup.address}
        phone={pickup.phone}
      />
    </CommerceMessageCard>
  );
}

export interface OrderStatusMessageProps extends CommerceMessageProps {
  status: OrderStatusPayload;
}

/** Order status update: heading, order reference, schedule and an informational note. */
export function OrderStatusMessage({ status, title, formatMoney, outcomeLabels, onAction }: OrderStatusMessageProps) {
  return (
    <CommerceMessageCard
      header={<CommerceCardHeader title={title ?? `${status.heading} #${status.orderId}`} icon={Info} tone={status.tone} />}
      outcome={status.outcome}
      outcomeLabels={outcomeLabels}
      actions={status.actions}
      onAction={onAction}
    >
      <OrderReference
        orderId={status.orderId}
        total={status.total}
        tone={status.tone}
        formatMoney={formatMoney}
        onPress={onAction ? () => void onAction('view-order-details') : undefined}
      />
      {status.schedule ? <ScheduleInfo schedule={status.schedule} variant="boxed" tone={status.tone} /> : null}
      {status.notice ? <CommerceInfoNotice text={status.notice} /> : null}
    </CommerceMessageCard>
  );
}
