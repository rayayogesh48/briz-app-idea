import { useCallback, useEffect, useRef, type Dispatch } from 'react';

import type { MessageAction, MessageActionHandler } from '../../types/actions';
import type {
  ChatMessage,
  CommerceActionId,
  MessageDirection,
  OrderOutcome,
  SystemNoticePayload,
} from '../../types/messages';
import { assertNever } from '../../utils/assertNever';
import type { ChatEvent } from '../../utils/chatReducer';
import type { AnchorRect } from '../../utils/popoverLayout';

const NETWORK_DELAY_MS = 900;

/**
 * Outcome a demo action leads to. The demo user is the seller, so a card they
 * received is from the customer: declining it is a decline by the seller.
 */
function getDemoOutcome(actionId: CommerceActionId, direction: MessageDirection): OrderOutcome | undefined {
  switch (actionId) {
    case 'accept':
    case 'review-order':
    case 'review-offer':
      return 'accepted';
    case 'decline':
      return direction === 'incoming' ? 'declined-by-seller' : 'declined-by-customer';
    case 'cancel-order':
      return 'cancelled-by-customer';
    case 'modify-order':
      return 'modified-by-seller';
    default:
      return undefined;
  }
}

/** System message that follows an order action in the conversation, where the demo has copy for it. */
function getOrderNotice(outcome: OrderOutcome, orderId: string): SystemNoticePayload | undefined {
  switch (outcome) {
    case 'accepted':
      return { text: `Order #${orderId} has been accepted.`, tone: 'success', icon: 'check' };
    case 'declined-by-seller':
      return { text: 'You have declined this request.', tone: 'danger', icon: 'x' };
    case 'cancelled-by-customer':
      return { text: `Order #${orderId} has been cancelled by customer.`, tone: 'danger', icon: 'ban' };
    default:
      return undefined;
  }
}

/** The message a long-press menu is open for, and where its bubble is on screen. */
export interface MenuTarget {
  messageId: string;
  anchor?: AnchorRect;
}

export interface DemoActionOptions {
  messages: readonly ChatMessage[];
  dispatch: Dispatch<ChatEvent>;
  /** Shows a short note describing a callback the demo has no real effect for. */
  notify: (text: string) => void;
  onOpenMenu: (target: MenuTarget) => void;
  onReply: (messageId: string) => void;
  onNavigateToMessage?: (messageId: string) => void;
  /** Opens the media viewer. Falls back to a callback note when omitted. */
  onOpenMedia?: (messageId: string, index: number) => void;
}

/**
 * Demo-only stand-in for an app's action handling: applies local state changes
 * and simulates latency so async button states are visible. No network calls.
 */
export function useDemoActionHandler(options: DemoActionOptions): MessageActionHandler {
  // Read through a ref so the returned handler stays referentially stable and rows stay memoised.
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const failedOnce = useRef(new Set<string>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  const later = useCallback((run: () => void, delayMs: number) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, delayMs);
    timers.current.add(timer);
  }, []);

  const wait = useCallback(
    (delayMs = NETWORK_DELAY_MS) => new Promise<void>((resolve) => later(resolve, delayMs)),
    [later],
  );

  const simulateDownload = useCallback(
    (messageId: string) => {
      const steps = [0.15, 0.4, 0.65, 0.9];
      latest.current.dispatch({ type: 'set-file-transfer', messageId, state: 'downloading', progress: 0 });
      steps.forEach((progress, index) => {
        later(
          () => latest.current.dispatch({ type: 'set-file-transfer', messageId, state: 'downloading', progress }),
          350 * (index + 1),
        );
      });
      later(
        () => latest.current.dispatch({ type: 'set-file-transfer', messageId, state: 'completed' }),
        350 * (steps.length + 1),
      );
    },
    [later],
  );

  return useCallback(
    (action: MessageAction): void | Promise<void> => {
      const { dispatch, notify, messages } = latest.current;
      const { messageId } = action;

      switch (action.type) {
        case 'toggle-reaction':
          return dispatch({ type: 'toggle-reaction', messageId, emoji: action.emoji });
        case 'poll-vote':
          return dispatch({ type: 'poll-vote', messageId, optionId: action.optionId });
        case 'event-rsvp':
          return dispatch({ type: 'event-rsvp', messageId, response: action.response });
        case 'long-press':
          return latest.current.onOpenMenu({ messageId, anchor: action.anchor });
        case 'swipe-reply':
          return latest.current.onReply(messageId);
        case 'press-reply-preview':
          if (latest.current.onNavigateToMessage) return latest.current.onNavigateToMessage(action.targetMessageId);
          return notify(`Navigate to message ${action.targetMessageId}`);

        case 'retry-send':
          dispatch({ type: 'set-delivery-status', messageId, status: 'sending' });
          return later(() => latest.current.dispatch({ type: 'set-delivery-status', messageId, status: 'sent' }), 1200);

        case 'open-file': {
          const message = messages.find((candidate) => candidate.id === messageId);
          if (message?.type !== 'file') return;
          if (message.payload.transferState === 'completed') return notify(`Open ${message.payload.fileName}`);
          if (message.payload.transferState === 'downloading') return;
          return simulateDownload(messageId);
        }

        case 'commerce-action': {
          const direction = messages.find((candidate) => candidate.id === messageId)?.direction ?? 'incoming';
          const outcome = getDemoOutcome(action.actionId, direction);
          if (!outcome) return notify(`Order #${action.orderId}: ${action.actionId}`);
          return wait().then(() => {
            latest.current.dispatch({ type: 'set-order-outcome', messageId, outcome });
            const notice = getOrderNotice(outcome, action.orderId);
            if (!notice) return;
            latest.current.dispatch({
              type: 'append',
              message: {
                id: `notice-${messageId}-${outcome}`,
                type: 'system-notice',
                senderId: 'system',
                direction: 'incoming',
                createdAt: new Date().toISOString(),
                payload: notice,
              },
            });
          });
        }

        case 'payment-action':
          if (action.actionId === 'view-receipt') return notify('Open receipt');
          // The first retry fails on purpose so the button's error state can be seen.
          if (action.actionId === 'retry' && !failedOnce.current.has(messageId)) {
            failedOnce.current.add(messageId);
            return wait().then(() => {
              throw new Error('Simulated payment failure');
            });
          }
          return wait().then(() => latest.current.dispatch({ type: 'set-payment-status', messageId, status: 'completed' }));

        case 'card-action':
          return wait().then(() =>
            latest.current.dispatch({
              type: 'resolve',
              messageId,
              resolution: { tone: 'success', label: `Done: ${action.actionId}` },
            }),
          );

        case 'contact-action':
          return wait(500).then(() => latest.current.notify(`Contact action: ${action.actionId}`));
        case 'open-location':
          return notify(`Open Maps at ${action.latitude}, ${action.longitude}`);
        case 'open-link':
          return notify(`Open link: ${action.url}`);
        case 'open-media':
          if (latest.current.onOpenMedia) return latest.current.onOpenMedia(messageId, action.index);
          return notify(`Open media viewer at index ${action.index}`);
        case 'press-mention':
          return notify(`Open profile: ${action.userId}`);
        case 'press-hashtag':
          return notify(`Search #${action.tag}`);
        case 'call-back':
          return notify('Start a call');
        default:
          return assertNever(action, 'message action');
      }
    },
    [later, simulateDownload, wait],
  );
}
