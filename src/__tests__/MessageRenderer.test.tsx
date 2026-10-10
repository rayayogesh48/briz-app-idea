import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { CONVERSATION } from '../mocks/conversation';
import { stamp } from '../mocks/fixtures';
import { GALLERY_MESSAGES } from '../mocks/gallery';
import { MessageRenderer } from '../renderer/MessageRenderer';
import { getMessagePresentation } from '../renderer/messagePresentation';
import type { MessageAction } from '../types/actions';
import type { ChatMessage, MessageType } from '../types/messages';

const ALL_TYPES: MessageType[] = [
  'text',
  'reply',
  'forwarded',
  'deleted',
  'link-preview',
  'rich-text',
  'image',
  'gallery',
  'video',
  'video-note',
  'voice',
  'audio',
  'gif',
  'sticker',
  'file',
  'poll',
  'location',
  'contact',
  'event',
  'payment',
  'action-card',
  'order-request',
  'order-confirmation',
  'pickup-information',
  'offer-review',
  'order-status',
  'order-timeline',
  'product',
  'order-receipt',
  'rating-prompt',
  'call-event',
  'system-notice',
];

const SAMPLES = [...GALLERY_MESSAGES, ...CONVERSATION];

function renderMessage(element: ReactElement) {
  return render(<GestureHandlerRootView>{element}</GestureHandlerRootView>);
}

function sample<T extends MessageType>(type: T): Extract<ChatMessage, { type: T }> {
  const message = SAMPLES.find((candidate) => candidate.type === type);
  if (!message) throw new Error(`No mock message of type ${type}`);
  return message as Extract<ChatMessage, { type: T }>;
}

describe('MessageRenderer routing', () => {
  it('has mock coverage for every message type', () => {
    expect(new Set(SAMPLES.map((message) => message.type))).toEqual(new Set(ALL_TYPES));
  });

  it.each(ALL_TYPES)('renders a %s message through its own component', async (type) => {
    await renderMessage(<MessageRenderer message={sample(type)} />);
    expect(screen.getByTestId(`message-${type}`)).toBeTruthy();
  });

  it('renders type-specific content', async () => {
    const withProposal = SAMPLES.find((message) => message.type === 'order-request' && message.payload.orderId === '12')!;
    await renderMessage(<MessageRenderer message={withProposal} />);
    expect(screen.getByText('Order Request #12')).toBeTruthy();
    expect(screen.getByText('Proposed')).toBeTruthy();
    expect(screen.getByText('Rs. 300')).toBeTruthy();
  });

  it('throws on an unknown message type instead of rendering a fallback bubble', async () => {
    const unknown = { ...stamp('x', 'incoming', '09:00'), type: 'hologram', payload: {} } as unknown as ChatMessage;
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(async () => {
      await renderMessage(<MessageRenderer message={unknown} />);
    }).rejects.toThrow(/Unhandled message type/);
    consoleError.mockRestore();
  });
});

describe('message presentation', () => {
  it('uses card bubbles for commerce messages', () => {
    expect(getMessagePresentation(sample('pickup-information'))).toEqual({
      shell: 'bubble',
      padding: 'card',
      fullWidth: true,
    });
  });

  it('drops the bubble for stickers and emoji-only text', () => {
    expect(getMessagePresentation(sample('sticker')).shell).toBe('bare');
    const emoji: ChatMessage = { ...stamp('e', 'incoming', '09:00'), type: 'text', payload: { text: '🎉' } };
    expect(getMessagePresentation(emoji).shell).toBe('bare');
  });

  it('routes call events and notices around the message shell', () => {
    expect(getMessagePresentation(sample('call-event')).shell).toBe('system');
    expect(getMessagePresentation(sample('system-notice')).shell).toBe('system');
  });
});

describe('message actions', () => {
  it('emits a typed commerce action with the order id', async () => {
    const actions: MessageAction[] = [];
    const message = sample('order-request');
    await renderMessage(<MessageRenderer message={message} onAction={(action) => void actions.push(action)} />);

    await fireEvent.press(screen.getByTestId('commerce-action-review-order'));

    expect(actions).toEqual([
      { type: 'commerce-action', messageId: message.id, orderId: '18', actionId: 'review-order' },
    ]);
  });

  it('emits poll votes', async () => {
    const onAction = jest.fn();
    const message = sample('poll');
    await renderMessage(<MessageRenderer message={message} onAction={onAction} />);

    await fireEvent.press(screen.getByLabelText('1:00 – 1:30 PM'));

    expect(onAction).toHaveBeenCalledWith({ type: 'poll-vote', messageId: message.id, optionId: 'b' });
  });

  it('disables action buttons when no handler is provided', async () => {
    await renderMessage(<MessageRenderer message={sample('order-request')} />);
    expect(screen.getByTestId('commerce-action-review-order')).toBeDisabled();
  });
});
