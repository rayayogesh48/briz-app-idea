import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
  ContactPickerModal,
  CounterOfferModal,
  EmojiPickerSheet,
  ForwardPickerModal,
  InChatSearchBar,
  LoadOlderSpinner,
  MessageInfoSheet,
  MultiSelectActionBar,
  OrderContextBanner,
  OrderReceiptMessage,
  RatingPromptMessage,
  ReactionsDetailSheet,
  ReviewOrderSheet,
  SavedRepliesModal,
} from '..';
import { orderReceipt, orderRequestWithProposal, ratingPrompt } from '../mocks/commerce';
import { MOCK_CONTACTS } from '../mocks/contacts';
import { CONVERSATIONS } from '../mocks/conversations';
import { MAYA } from '../mocks/fixtures';

async function wrap(element: ReactElement) {
  return await render(<GestureHandlerRootView>{element}</GestureHandlerRootView>);
}

describe('OrderReceiptMessage', () => {
  it('renders invoice details, items, subtotal and payment method', async () => {
    await wrap(<OrderReceiptMessage receipt={orderReceipt} />);
    expect(screen.getByText('Invoice #INV-2026-0831-01')).toBeTruthy();
    expect(screen.getByText('USB-C to USB-C Fast Charging Cable 1.5m')).toBeTruthy();
    expect(screen.getByText('20W Fast Charger')).toBeTruthy();
    expect(screen.getByText('eSewa Mobile Wallet')).toBeTruthy();
    expect(screen.getByText('Download Receipt')).toBeTruthy();
  });
});

describe('RatingPromptMessage', () => {
  it('renders rating stars, tags and submits rating', async () => {
    const onSubmit = jest.fn();
    await wrap(
      <RatingPromptMessage
        prompt={ratingPrompt}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByText('How was your experience?')).toBeTruthy();

    // Tap 5 stars
    await fireEvent.press(screen.getByLabelText('5 stars'));
    expect(screen.getByText('Fast service')).toBeTruthy();
    expect(screen.getByText('Great quality')).toBeTruthy();

    // Select a tag
    await fireEvent.press(screen.getByText('Fast service'));
    // Write feedback
    await fireEvent.changeText(screen.getByLabelText('Feedback message'), '  Quick and easy pickup.  ');
    // Submit
    await fireEvent.press(screen.getByText('Submit Review'));
    expect(onSubmit).toHaveBeenCalledWith(5, ['Fast service'], 'Quick and easy pickup.');
    expect(screen.getByText('Quick and easy pickup.')).toBeTruthy();
  });

  it('renders submitted thank you state', async () => {
    await wrap(
      <RatingPromptMessage
        prompt={{ ...ratingPrompt, submitted: true, rating: 5, selectedTags: ['Fast service'] }}
      />,
    );
    expect(screen.getByText('Thanks for your feedback!')).toBeTruthy();
    expect(screen.getByText('Fast service')).toBeTruthy();
  });
});

describe('OrderContextBanner', () => {
  it('renders order id, status, item count, total and fires callbacks', async () => {
    const onPress = jest.fn();
    const onDismiss = jest.fn();
    await wrap(
      <OrderContextBanner
        orderId="12"
        status="Ready for Pickup"
        itemCount={4}
        total={{ amount: 4250, currency: 'NPR' }}
        onPress={onPress}
        onDismiss={onDismiss}
      />,
    );
    expect(screen.getByText('Active Order #12')).toBeTruthy();
    expect(screen.getByText('Ready for Pickup')).toBeTruthy();
    expect(screen.getByText('4 items • Rs. 4,250')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Active Order #12, Ready for Pickup, 4 items, total Rs. 4,250'));
    expect(onPress).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText('Dismiss order banner'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('InChatSearchBar', () => {
  it('renders search input, match count, and triggers cycling callbacks', async () => {
    const onChangeText = jest.fn();
    const onNext = jest.fn();
    const onPrev = jest.fn();
    const onClose = jest.fn();

    await wrap(
      <InChatSearchBar
        value="cable"
        onChangeText={onChangeText}
        matchCount={3}
        currentMatchIndex={1}
        onNextMatch={onNext}
        onPrevMatch={onPrev}
        onClose={onClose}
      />,
    );

    expect(screen.getByText('2 of 3')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Next match'));
    expect(onNext).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText('Previous match'));
    expect(onPrev).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText('Close search'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('MultiSelectActionBar', () => {
  it('renders selection count and fires select all, forward, delete, cancel', async () => {
    const onSelectAll = jest.fn();
    const onForward = jest.fn();
    const onDelete = jest.fn();
    const onCancel = jest.fn();

    await wrap(
      <MultiSelectActionBar
        selectedCount={2}
        totalCount={5}
        onSelectAll={onSelectAll}
        onForward={onForward}
        onDelete={onDelete}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByText('2 messages selected')).toBeTruthy();

    await fireEvent.press(screen.getByText('Select all'));
    expect(onSelectAll).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Forward'));
    expect(onForward).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Delete'));
    expect(onDelete).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText('Cancel selection'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('ForwardPickerModal', () => {
  it('renders conversations and forwards selected messages', async () => {
    const onForward = jest.fn();
    const onClose = jest.fn();

    await wrap(
      <ForwardPickerModal
        visible
        conversations={CONVERSATIONS}
        messageCount={2}
        onForward={onForward}
        onClose={onClose}
      />,
    );

    expect(screen.getByText('Forward Message')).toBeTruthy();
    expect(screen.getByText('Maya Shrestha')).toBeTruthy();

    await fireEvent.press(screen.getByText('Maya Shrestha'));
    await fireEvent.press(screen.getByText('Forward to 1 chat'));

    expect(onForward).toHaveBeenCalledWith(['conv-maya']);
  });
});

describe('MessageInfoSheet', () => {
  it('renders message delivery timeline', async () => {
    const onClose = jest.fn();
    const msg = {
      id: 'm1',
      senderId: 'me',
      direction: 'outgoing' as const,
      createdAt: '2026-08-31T10:30:00',
      deliveryStatus: 'read' as const,
      type: 'text' as const,
      payload: { text: 'Hello Maya!' },
    };

    await wrap(<MessageInfoSheet visible message={msg} onClose={onClose} />);

    expect(screen.getByText('Message Info')).toBeTruthy();
    expect(screen.getByText('Hello Maya!')).toBeTruthy();
    expect(screen.getByText('Read')).toBeTruthy();
    expect(screen.getByText('Delivered')).toBeTruthy();
    expect(screen.getByText('Sent')).toBeTruthy();
  });
});

describe('ReactionsDetailSheet', () => {
  it('renders tabs and reactor participants', async () => {
    const onClose = jest.fn();
    await wrap(
      <ReactionsDetailSheet
        visible
        reactions={[{ emoji: '👍', count: 1 }]}
        reactors={[{ participant: MAYA, emoji: '👍', reactedAt: 'Today · 10:32 AM' }]}
        onClose={onClose}
      />,
    );

    expect(screen.getByText('Reactions')).toBeTruthy();
    expect(screen.getByText('All 1')).toBeTruthy();
    expect(screen.getByText('Maya Shrestha')).toBeTruthy();
    expect(screen.getByText('Today · 10:32 AM')).toBeTruthy();
  });
});

describe('EmojiPickerSheet', () => {
  it('renders categories and calls onSelectEmoji on pick', async () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();

    await wrap(<EmojiPickerSheet visible onSelectEmoji={onSelect} onClose={onClose} />);

    expect(screen.getByText('Emojis')).toBeTruthy();
    expect(screen.getByText('Smileys')).toBeTruthy();
    expect(screen.getByText('Gestures')).toBeTruthy();

    // Pick an emoji
    await fireEvent.press(screen.getByText('😀'));
    expect(onSelect).toHaveBeenCalledWith('😀');
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ContactPickerModal', () => {
  it('renders contact list and triggers contact selection', async () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();

    await wrap(
      <ContactPickerModal
        visible
        contacts={MOCK_CONTACTS}
        onSelectContact={onSelect}
        onClose={onClose}
      />,
    );

    expect(screen.getByText('New Chat')).toBeTruthy();
    expect(screen.getByText('Maya Thapa')).toBeTruthy();
    expect(screen.getByText('Busy crafting orders')).toBeTruthy();

    await fireEvent.press(screen.getByText('Maya Thapa'));
    expect(onSelect).toHaveBeenCalledWith(MOCK_CONTACTS[0]);
    expect(onClose).toHaveBeenCalled();
  });
});

describe('SavedRepliesModal', () => {
  it('renders categories and selects canned reply', async () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();

    await wrap(<SavedRepliesModal visible onSelect={onSelect} onClose={onClose} />);

    expect(screen.getByText('Saved Replies')).toBeTruthy();
    expect(screen.getByText('Stock')).toBeTruthy();
    expect(screen.getByText('Yes, in stock and ready for you.')).toBeTruthy();

    await fireEvent.press(screen.getByText('Yes, in stock and ready for you.'));
    expect(onSelect).toHaveBeenCalledWith('Yes, in stock and ready for you.');
    expect(onClose).toHaveBeenCalled();
  });
});

describe('CounterOfferModal', () => {
  it('allows price adjustment and submission', async () => {
    const onSubmit = jest.fn();
    const onClose = jest.fn();

    await wrap(
      <CounterOfferModal
        visible
        orderId="12"
        items={orderReceipt.items}
        onSubmit={onSubmit}
        onClose={onClose}
      />,
    );

    expect(screen.getByText('Counter-Offer')).toBeTruthy();
    expect(screen.getByText('Edit proposed unit prices for Order #12')).toBeTruthy();
    expect(screen.getByText('Send Counter-Offer')).toBeTruthy();

    await fireEvent.press(screen.getByText('Send Counter-Offer'));
    expect(onSubmit).toHaveBeenCalled();
  });
});

describe('LoadOlderSpinner', () => {
  it('renders activity indicator when loading', async () => {
    await wrap(<LoadOlderSpinner loading hasMore />);
    expect(screen.getByText('Loading older messages...')).toBeTruthy();
  });

  it('renders nothing when not loading and no more', async () => {
    await wrap(<LoadOlderSpinner loading={false} hasMore={false} />);
    expect(screen.queryByText('Loading older messages...')).toBeNull();
  });
});

describe('ReviewOrderSheet', () => {
  it('shows the order in full and reports the decision', async () => {
    const onDecide = jest.fn();
    const onClose = jest.fn();
    await wrap(<ReviewOrderSheet visible order={orderRequestWithProposal} onDecide={onDecide} onClose={onClose} />);

    expect(screen.getByText('Review Order')).toBeTruthy();
    expect(screen.getByText('Order #12')).toBeTruthy();
    expect(screen.getByText('20W Fast Charger')).toBeTruthy();
    expect(screen.getByText('Please pack both items together.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('review-order-decline'));
    expect(onDecide).toHaveBeenCalledWith('decline');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the request card to a single Review Order action', () => {
    expect(orderRequestWithProposal.actions).toEqual([{ id: 'review-order' }]);
  });
});
