import type { Dispatch } from 'react';

import { CounterOfferModal } from '../../components/chat/commerce/CounterOfferModal';
import { ReviewOrderSheet } from '../../components/chat/commerce/ReviewOrderSheet';
import type { MessageActionHandler } from '../../types/actions';
import type { ChatMessage } from '../../types/messages';
import type { ChatEvent } from '../../utils/chatReducer';

/** Which order card, if any, has a sheet open over it. */
export interface OrderSheetTarget {
  kind: 'review' | 'modify';
  messageId: string;
}

export interface DemoOrderSheetsProps {
  target: OrderSheetTarget | undefined;
  message: ChatMessage | undefined;
  onAction: MessageActionHandler;
  dispatch: Dispatch<ChatEvent>;
  notify: (text: string) => void;
  onClose: () => void;
}

/**
 * The sheets an order card opens in the demo: "Review" leads to accept /
 * decline, "Modify Order" to the price editor. Decisions go back through the
 * demo action handler, so they settle the card like any other action.
 */
export function DemoOrderSheets({ target, message, onAction, dispatch, notify, onClose }: DemoOrderSheetsProps) {
  if (!target || !message) return null;

  if (target.kind === 'review' && (message.type === 'order-request' || message.type === 'offer-review')) {
    const { payload } = message;
    return (
      <ReviewOrderSheet
        visible
        order={payload}
        title={message.type === 'offer-review' ? 'Review Offer' : 'Review Order'}
        onDecide={(decision) =>
          onAction({ type: 'commerce-action', messageId: message.id, orderId: payload.orderId, actionId: decision })
        }
        onClose={onClose}
      />
    );
  }

  if (target.kind === 'modify' && message.type === 'order-confirmation') {
    return (
      <CounterOfferModal
        key={message.id}
        visible
        orderId={message.payload.orderId}
        items={message.payload.items}
        onSubmit={() => {
          dispatch({ type: 'set-order-outcome', messageId: message.id, outcome: 'modified-by-seller' });
          notify('Modified order sent to the customer');
        }}
        onClose={onClose}
      />
    );
  }

  return null;
}
