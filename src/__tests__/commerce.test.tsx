import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { CommerceCardActions } from '../components/chat/commerce/CommerceCardActions';
import {
  OfferReviewMessage,
  OrderConfirmationMessage,
  OrderRequestMessage,
  OrderStatusMessage,
  PickupInformationMessage,
} from '../components/chat/commerce/messages';
import { ORDER_OUTCOMES } from '../components/chat/commerce/orderOutcomes';
import { MessageBubble } from '../components/chat/primitives/MessageBubble';
import {
  offerReview,
  orderConfirmation,
  orderConfirmedStatus,
  orderRequestWithProposal,
  pickupInformation,
} from '../mocks/commerce';
import type { OrderOutcome } from '../types/messages';

const OUTCOMES = Object.keys(ORDER_OUTCOMES) as OrderOutcome[];
const onAction = jest.fn();

function inBubble(card: ReactElement) {
  return render(
    <MessageBubble direction="incoming" padding="card" fullWidth>
      {card}
    </MessageBubble>,
  );
}

describe('order outcomes', () => {
  it('uses the agreed copy', () => {
    expect(Object.fromEntries(OUTCOMES.map((outcome) => [outcome, ORDER_OUTCOMES[outcome].label]))).toEqual({
      accepted: 'This order was accepted.',
      'declined-by-seller': 'This order was declined by seller.',
      'declined-by-customer': 'This order was declined by customer.',
      'modified-by-seller': 'This order was modified by seller.',
      expired: 'This order was expired.',
      'cancelled-by-customer': 'This order was cancelled by customer.',
      'picked-up': 'This order was picked up.',
      delivered: 'This order was delivered.',
    });
  });

  it.each(OUTCOMES)('shows the %s notice on an order request', async (outcome) => {
    await inBubble(<OrderRequestMessage order={{ ...orderRequestWithProposal, outcome }} onAction={onAction} />);
    expect(screen.getByText(ORDER_OUTCOMES[outcome].label)).toBeTruthy();
  });

  it('is supported by every commerce card', async () => {
    const label = ORDER_OUTCOMES.expired.label;
    const cards = [
      <OrderRequestMessage key="request" order={{ ...orderRequestWithProposal, outcome: 'expired' }} />,
      <OrderConfirmationMessage key="confirmation" order={{ ...orderConfirmation, outcome: 'expired' }} />,
      <OfferReviewMessage key="offer" offer={{ ...offerReview, outcome: 'expired' }} />,
      <PickupInformationMessage key="pickup" pickup={{ ...pickupInformation, outcome: 'expired' }} />,
      <OrderStatusMessage key="status" status={{ ...orderConfirmedStatus, outcome: 'expired' }} />,
    ];

    for (const card of cards) {
      const view = await inBubble(card);
      expect(screen.getByText(label)).toBeTruthy();
      await view.unmount();
    }
  });

  it('replaces the action buttons once the outcome is final', async () => {
    await inBubble(<OrderRequestMessage order={{ ...orderRequestWithProposal, outcome: 'accepted' }} onAction={onAction} />);
    expect(screen.queryByTestId('commerce-action-review-order')).toBeNull();
    expect(screen.queryByTestId('commerce-action-decline')).toBeNull();
  });

  it('keeps the action buttons for a non-final outcome', async () => {
    await inBubble(<OfferReviewMessage offer={{ ...offerReview, outcome: 'modified-by-seller' }} onAction={onAction} />);
    expect(screen.getByText('This order was modified by seller.')).toBeTruthy();
    expect(screen.getByTestId('commerce-action-review-offer')).toBeTruthy();
  });

  it('accepts copy overrides', async () => {
    await inBubble(
      <PickupInformationMessage
        pickup={{ ...pickupInformation, outcome: 'picked-up' }}
        outcomeLabels={{ 'picked-up': 'Collected by the customer.' }}
      />,
    );
    expect(screen.getByText('Collected by the customer.')).toBeTruthy();
  });
});

describe('CommerceCardActions', () => {
  it('locks the other actions while one is pending', async () => {
    let settle!: () => void;
    const pending = new Promise<void>((resolve) => {
      settle = resolve;
    });
    const handler = jest.fn(() => pending);
    await render(<CommerceCardActions actions={[{ id: 'accept' }, { id: 'decline' }]} onAction={handler} />);

    await fireEvent.press(screen.getByTestId('commerce-action-accept'));
    expect(screen.getByTestId('commerce-action-decline')).toBeDisabled();

    await fireEvent.press(screen.getByTestId('commerce-action-decline'));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith('accept');

    await act(async () => settle());
    expect(screen.getByTestId('commerce-action-decline')).not.toBeDisabled();
  });

  it('does not lock anything for synchronous handlers', async () => {
    const handler = jest.fn();
    await render(<CommerceCardActions actions={[{ id: 'get-directions' }, { id: 'call-phone' }]} onAction={handler} />);

    await fireEvent.press(screen.getByTestId('commerce-action-get-directions'));
    await fireEvent.press(screen.getByTestId('commerce-action-call-phone'));

    expect(handler).toHaveBeenCalledTimes(2);
  });
});
