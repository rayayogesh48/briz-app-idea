import type {
  ChatMessage,
  MessageDeliveryStatus,
  OrderOutcome,
  FileTransferState,
  PaymentStatus,
  PollPayload,
  Reaction,
  RsvpResponse,
  StatusDescriptor,
} from '../types/messages';
import { isOrderLinkedMessage } from './orderLinked';

/** State changes a conversation supports locally. Network sync is the app's concern. */
export type ChatEvent =
  | { type: 'append'; message: ChatMessage }
  /** Delete for the current user only: the message disappears from their list. */
  | { type: 'delete'; messageId: string }
  /** Delete for everyone: the message stays in place as a "deleted" placeholder. */
  | { type: 'delete-for-everyone'; messageId: string; deletedAt?: string }
  | { type: 'edit-text'; messageId: string; text: string }
  | { type: 'set-delivery-status'; messageId: string; status: MessageDeliveryStatus }
  | { type: 'toggle-reaction'; messageId: string; emoji: string }
  | { type: 'poll-vote'; messageId: string; optionId: string }
  | { type: 'event-rsvp'; messageId: string; response: RsvpResponse }
  | { type: 'set-file-transfer'; messageId: string; state: FileTransferState; progress?: number }
  | { type: 'set-payment-status'; messageId: string; status: PaymentStatus }
  /** Records how an order ended up on any commerce card. */
  | { type: 'set-order-outcome'; messageId: string; outcome: OrderOutcome }
  /** Replaces an action card's buttons with a status notice. */
  | { type: 'resolve'; messageId: string; resolution: StatusDescriptor }
  | { type: 'prepend'; messages: readonly ChatMessage[] }
  | { type: 'batch-delete'; messageIds: readonly string[] }
  | { type: 'submit-rating'; messageId: string; rating: number; tags?: string[]; feedback?: string };

/** Adds, increments, or withdraws the current user's reaction. */
export function toggleReaction(reactions: readonly Reaction[] = [], emoji: string): Reaction[] {
  const existing = reactions.find((reaction) => reaction.emoji === emoji);
  if (!existing) return [...reactions, { emoji, count: 1, reactedByMe: true }];

  return reactions
    .map((reaction) => {
      if (reaction.emoji !== emoji) return reaction;
      return reaction.reactedByMe
        ? { ...reaction, count: reaction.count - 1, reactedByMe: false }
        : { ...reaction, count: reaction.count + 1, reactedByMe: true };
    })
    .filter((reaction) => reaction.count > 0);
}

/** Casts, moves, or (when the same option is chosen again) retracts a vote. Closed polls are immutable. */
export function applyPollVote(poll: PollPayload, optionId: string): PollPayload {
  if (poll.closed || !poll.options.some((option) => option.id === optionId)) return poll;

  const previous = poll.selectedOptionId;
  const next = previous === optionId ? undefined : optionId;
  return {
    ...poll,
    selectedOptionId: next,
    options: poll.options.map((option) => {
      let votes = option.votes;
      if (option.id === previous) votes -= 1;
      if (option.id === next) votes += 1;
      return votes === option.votes ? option : { ...option, votes: Math.max(0, votes) };
    }),
  };
}

function updateMessage(
  messages: readonly ChatMessage[],
  messageId: string,
  update: (message: ChatMessage) => ChatMessage,
): ChatMessage[] {
  return messages.map((message) => (message.id === messageId ? update(message) : message));
}

function setOrderOutcome(message: ChatMessage, outcome: OrderOutcome): ChatMessage {
  // Each case is spelled out so the payload keeps its own type.
  switch (message.type) {
    case 'order-request':
      return { ...message, payload: { ...message.payload, outcome } };
    case 'order-confirmation':
      return { ...message, payload: { ...message.payload, outcome } };
    case 'offer-review':
      return { ...message, payload: { ...message.payload, outcome } };
    case 'pickup-information':
      return { ...message, payload: { ...message.payload, outcome } };
    case 'order-status':
      return { ...message, payload: { ...message.payload, outcome } };
    case 'order-timeline':
      return { ...message, payload: { ...message.payload, outcome } };
    default:
      return message;
  }
}

/** Pure reducer over an ordered message list. Unknown ids and mismatched types are no-ops. */
export function chatReducer(messages: readonly ChatMessage[], event: ChatEvent): ChatMessage[] {
  switch (event.type) {
    case 'append':
      return [...messages, event.message];

    // Order-linked cards are the record of an order, so every delete path leaves them in place.
    case 'delete':
      return messages.filter((message) => message.id !== event.messageId || isOrderLinkedMessage(message));

    case 'delete-for-everyone':
      // Keep identity and position; drop content, quote, reactions and anything else the original carried.
      return updateMessage(messages, event.messageId, (message) =>
        isOrderLinkedMessage(message)
          ? message
          : {
              id: message.id,
              type: 'deleted',
              senderId: message.senderId,
              direction: message.direction,
              createdAt: message.createdAt,
              payload: { deletedAt: event.deletedAt },
            },
      );

    case 'edit-text':
      return updateMessage(messages, event.messageId, (message) =>
        message.type === 'text' || message.type === 'reply' || message.type === 'forwarded'
          ? { ...message, edited: true, payload: { ...message.payload, text: event.text } }
          : message,
      );

    case 'set-delivery-status':
      return updateMessage(messages, event.messageId, (message) => ({ ...message, deliveryStatus: event.status }));

    case 'toggle-reaction':
      return updateMessage(messages, event.messageId, (message) => ({
        ...message,
        reactions: toggleReaction(message.reactions, event.emoji),
      }));

    case 'poll-vote':
      return updateMessage(messages, event.messageId, (message) =>
        message.type === 'poll' ? { ...message, payload: applyPollVote(message.payload, event.optionId) } : message,
      );

    case 'event-rsvp':
      return updateMessage(messages, event.messageId, (message) =>
        message.type === 'event' && message.payload.status === 'scheduled'
          ? { ...message, payload: { ...message.payload, rsvp: event.response } }
          : message,
      );

    case 'set-file-transfer':
      return updateMessage(messages, event.messageId, (message) =>
        message.type === 'file'
          ? { ...message, payload: { ...message.payload, transferState: event.state, progress: event.progress } }
          : message,
      );

    case 'set-payment-status':
      return updateMessage(messages, event.messageId, (message) =>
        message.type === 'payment' ? { ...message, payload: { ...message.payload, status: event.status } } : message,
      );

    case 'set-order-outcome':
      return updateMessage(messages, event.messageId, (message) => setOrderOutcome(message, event.outcome));

    case 'resolve':
      return updateMessage(messages, event.messageId, (message) =>
        message.type === 'action-card'
          ? { ...message, payload: { ...message.payload, status: event.resolution, actions: [] } }
          : message,
      );

    case 'prepend':
      return [...event.messages, ...messages];

    case 'batch-delete': {
      const toRemove = new Set(event.messageIds);
      return messages.filter((m) => !toRemove.has(m.id) || isOrderLinkedMessage(m));
    }

    case 'submit-rating':
      return updateMessage(messages, event.messageId, (message) =>
        message.type === 'rating-prompt'
          ? {
              ...message,
              payload: {
                ...message.payload,
                rating: event.rating,
                selectedTags: event.tags ?? message.payload.selectedTags,
                feedback: event.feedback ?? message.payload.feedback,
                submitted: true,
              },
            }
          : message,
      );
  }
}
