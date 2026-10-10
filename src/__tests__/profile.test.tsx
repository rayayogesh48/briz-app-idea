import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  BlockedBar,
  ConversationIntro,
  DEAL_SAFELY_TEXT,
  MessageRenderer,
  MessageRequestBar,
  ProductContextBanner,
  ReportUserSheet,
  UserDetailView,
  detectSafetyRisks,
  type ChatMessage,
  type MessageAction,
  type UserDetailViewProps,
} from '..';
import { productShare } from '../mocks/commerce';
import { customerProfile, sellerProfile, userOrders } from '../mocks/profile';
import { PLAYGROUND_SCENARIOS, getCounterpartId, getScenario, getScenariosFor } from '../mocks/scenarios';

function detail(overrides: Partial<UserDetailViewProps> = {}) {
  const props: UserDetailViewProps = {
    user: customerProfile,
    orders: userOrders,
    onBack: jest.fn(),
    onPressMute: jest.fn(),
    onPressReport: jest.fn(),
    onPressBlock: jest.fn(),
    ...overrides,
  };
  return { props, view: render(<UserDetailView {...props} />) };
}

describe('ConversationIntro', () => {
  it('always shows the Deal Safely notice, with no way to switch it off', async () => {
    await render(<ConversationIntro user={sellerProfile} />);
    expect(screen.getByText('Downtown Electronics Store')).toBeTruthy();
    expect(screen.getByTestId('deal-safely-notice')).toBeTruthy();
    expect(screen.getByText(new RegExp(DEAL_SAFELY_TEXT.slice(0, 40)))).toBeTruthy();
  });
});

describe('UserDetailView', () => {
  it('lists the first three orders and the person’s information', async () => {
    await detail().view;
    expect(screen.getByText('Customer details')).toBeTruthy();
    expect(screen.getByTestId('order-list-item-12')).toBeTruthy();
    expect(screen.getByTestId('order-list-item-7')).toBeTruthy();
    expect(screen.queryByTestId('order-list-item-4')).toBeNull();
    expect(screen.getByText('+977 9841-234567')).toBeTruthy();
  });

  it('uses seller wording for a seller', async () => {
    await detail({ user: sellerProfile }).view;
    expect(screen.getByText('Seller details')).toBeTruthy();
    expect(screen.getByText('Report seller')).toBeTruthy();
    expect(screen.getByText('Block seller')).toBeTruthy();
  });

  it('shows the muted, pinned, reported and blocked states', async () => {
    const { props, view } = detail({
      mutedLabel: 'For 8 hours',
      pinnedPreview: 'Pickup at 10:30',
      reported: true,
      blocked: true,
    });
    await view;

    expect(screen.getByText('Muted · For 8 hours')).toBeTruthy();
    expect(screen.getByText('Pickup at 10:30')).toBeTruthy();
    expect(screen.getByText('Your report is under review')).toBeTruthy();
    expect(screen.getByTestId('user-detail-blocked')).toBeTruthy();

    await fireEvent.press(screen.getByText('Unblock customer'));
    expect(props.onPressBlock).toHaveBeenCalledTimes(1);
  });
});

describe('ReportUserSheet', () => {
  it('needs a reason, then reports it and confirms', async () => {
    const onSubmit = jest.fn();
    await render(<ReportUserSheet visible name="Maya" onSubmit={onSubmit} onClose={jest.fn()} />);

    expect(screen.getByTestId('report-submit')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('report-reason-scam'));
    await fireEvent.press(screen.getByTestId('report-also-block'));
    await fireEvent.press(screen.getByTestId('report-submit'));

    expect(onSubmit).toHaveBeenCalledWith({ reason: 'scam', details: undefined, block: true });
    expect(await screen.findByTestId('report-submitted')).toBeTruthy();
  });
});

describe('BlockedBar', () => {
  it('offers to unblock', async () => {
    const onUnblock = jest.fn();
    await render(<BlockedBar name="Maya" onUnblock={onUnblock} />);
    await fireEvent.press(screen.getByLabelText('Unblock Maya'));
    expect(onUnblock).toHaveBeenCalledTimes(1);
  });
});

describe('detectSafetyRisks', () => {
  it('flags phone numbers, outside payment links and requests to leave the app', () => {
    expect(detectSafetyRisks('My number is 9801234567')).toEqual(['phone-number']);
    expect(detectSafetyRisks('+977 9812-345678')).toEqual(['phone-number']);
    expect(detectSafetyRisks('Pay here https://esewa-pay.example.com/send')).toEqual(['payment-link']);
    expect(detectSafetyRisks('Let us talk on WhatsApp')).toEqual(['off-platform']);
    expect(detectSafetyRisks('WhatsApp me on 9801234567')).toEqual(['phone-number', 'off-platform']);
  });

  it('leaves prices, order numbers and ordinary links alone', () => {
    expect(detectSafetyRisks('Order #12 is ready, the total is Rs. 4,250.')).toEqual([]);
    expect(detectSafetyRisks('Pickup is 10:30 - 11:00 on Aug 31, 2026')).toEqual([]);
    expect(detectSafetyRisks('Photos here: https://example.com/album/2026')).toEqual([]);
  });
});

describe('safety warning on a message', () => {
  const risky = (direction: ChatMessage['direction']): ChatMessage => ({
    id: 'risky',
    type: 'text',
    senderId: 'maya',
    direction,
    createdAt: '2026-08-31T09:00:00',
    payload: { text: 'Call me on 9801234567' },
  });

  it('warns under a received message and reports it', async () => {
    const actions: MessageAction[] = [];
    await render(<MessageRenderer message={risky('incoming')} onAction={(action) => void actions.push(action)} />);
    expect(screen.getByTestId('safety-warning')).toBeTruthy();

    await fireEvent.press(screen.getByText(/Report/));
    expect(actions).toEqual([{ type: 'report-message', messageId: 'risky' }]);
  });

  it('does not warn on your own message, or when switched off', async () => {
    const own = await render(<MessageRenderer message={risky('outgoing')} />);
    expect(screen.queryByTestId('safety-warning')).toBeNull();
    await own.unmount();

    await render(<MessageRenderer message={risky('incoming')} safetyWarnings={false} />);
    expect(screen.queryByTestId('safety-warning')).toBeNull();
  });
});

describe('ReportUserSheet for one message', () => {
  it('quotes the message being reported', async () => {
    await render(
      <ReportUserSheet visible name="Maya" messagePreview="Call me on 9801234567" onSubmit={jest.fn()} onClose={jest.fn()} />,
    );
    expect(screen.getByText('Report message')).toBeTruthy();
    expect(screen.getByTestId('report-message-quote')).toBeTruthy();
  });
});

describe('MessageRequestBar', () => {
  it('offers accept, delete and block', async () => {
    const onAccept = jest.fn();
    const onDelete = jest.fn();
    const onBlock = jest.fn();
    await render(<MessageRequestBar name="Nitesh" onAccept={onAccept} onDelete={onDelete} onBlock={onBlock} />);

    expect(screen.getByText('Nitesh wants to message you')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('message-request-accept'));
    await fireEvent.press(screen.getByTestId('message-request-delete'));
    await fireEvent.press(screen.getByTestId('message-request-block'));
    expect([onAccept, onDelete, onBlock].map((fn) => fn.mock.calls.length)).toEqual([1, 1, 1]);
  });
});

describe('ProductContextBanner', () => {
  it('names the product the chat is about', async () => {
    const onPress = jest.fn();
    await render(<ProductContextBanner product={productShare} onPress={onPress} />);
    expect(screen.getByText('Asking about')).toBeTruthy();
    expect(screen.getByText(productShare.name)).toBeTruthy();

    await fireEvent.press(screen.getByText(productShare.name));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('playground scenarios', () => {
  it('have unique ids and consistent references', () => {
    const ids = PLAYGROUND_SCENARIOS.map((scenario) => scenario.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const scenario of PLAYGROUND_SCENARIOS) {
      const messageIds = scenario.messages.map((message) => message.id);
      expect(new Set(messageIds).size).toBe(messageIds.length);
      // Whatever a scenario points at must exist in it.
      for (const id of [scenario.pinnedId, scenario.activeOrder?.messageId, scenario.unread?.firstUnreadMessageId]) {
        if (id) expect(messageIds).toContain(id);
      }
    }
  });

  it('pair each side with its counterpart', () => {
    expect(getCounterpartId(getScenario('order-completed'))).toBe('customer-order-completed');
    expect(getCounterpartId(getScenario('customer-order-completed'))).toBe('order-completed');
    // No customer-side "full conversation": fall back to that side's first preview.
    expect(getCounterpartId(getScenario('full'))).toBe('customer-new');
  });

  it('show the store, not the customer, as the sender on the customer side', () => {
    for (const scenario of getScenariosFor('customer')) {
      const senders = scenario.messages.filter((message) => message.direction === 'incoming').map((message) => message.senderId);
      expect(senders).not.toContain('maya');
    }
    const sent = getScenario('customer-order-waiting').messages.find((message) => message.type === 'order-request');
    expect(sent?.direction).toBe('outgoing');
    expect(sent?.type === 'order-request' ? sent.payload.actions : 'n/a').toBeUndefined();
  });

  it('cover the start of a chat and completed orders', () => {
    expect(getScenario('new').messages).toHaveLength(0);
    const receipts = (id: string) => getScenario(id).messages.filter((message) => message.type === 'order-receipt');
    expect(receipts('order-completed')).toHaveLength(1);
    expect(receipts('orders-completed')).toHaveLength(3);
  });
});
