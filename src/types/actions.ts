import type { AnchorRect } from '../utils/popoverLayout';
import type {
  CommerceActionId,
  ContactActionId,
  PaymentActionId,
  RsvpResponse,
} from './messages';

/** Entries of the long-press message menu. */
export type MessageMenuActionId = 'reply' | 'forward' | 'copy' | 'pin' | 'react' | 'edit' | 'info' | 'select' | 'report' | 'delete';

/**
 * Everything a rendered message can ask the consuming app to do.
 * Every action carries the id of the message that produced it.
 */
export type MessageAction =
  | { type: 'open-media'; messageId: string; index: number }
  /** The "Report" link on a safety warning. */
  | { type: 'report-message'; messageId: string }
  | { type: 'open-link'; messageId: string; url: string }
  | { type: 'open-file'; messageId: string }
  | { type: 'press-reply-preview'; messageId: string; targetMessageId: string }
  | { type: 'press-mention'; messageId: string; userId: string }
  | { type: 'press-hashtag'; messageId: string; tag: string }
  | { type: 'toggle-reaction'; messageId: string; emoji: string }
  | { type: 'show-reactions-detail'; messageId: string }
  /** `anchor` is the bubble's window rectangle, for anchoring a popover. Absent if it couldn't be measured. */
  | { type: 'long-press'; messageId: string; anchor?: AnchorRect }
  | { type: 'swipe-reply'; messageId: string }
  | { type: 'retry-send'; messageId: string }
  | { type: 'poll-vote'; messageId: string; optionId: string }
  | { type: 'open-location'; messageId: string; latitude: number; longitude: number }
  | { type: 'contact-action'; messageId: string; actionId: ContactActionId }
  | { type: 'event-rsvp'; messageId: string; response: RsvpResponse }
  | { type: 'payment-action'; messageId: string; actionId: PaymentActionId }
  | { type: 'card-action'; messageId: string; actionId: string }
  | { type: 'commerce-action'; messageId: string; orderId: string; actionId: CommerceActionId }
  | { type: 'rating-submit'; messageId: string; orderId: string; rating: number; tags?: string[]; feedback?: string }
  | { type: 'call-back'; messageId: string };

export type MessageActionType = MessageAction['type'];

/**
 * Receives message actions. Return a promise to drive the pressed control's
 * loading / success / error states; a rejected promise shows the error state.
 */
export type MessageActionHandler = (action: MessageAction) => void | Promise<void>;
