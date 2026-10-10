import type { ChatMessage } from '../types/messages';

/**
 * Whether a message is a commerce card that must stay where it was sent: the
 * chat's record of an order, or a product shared into it. Such a card can't be
 * forwarded to another chat or deleted from this one.
 */
export function isOrderLinkedMessage(message: ChatMessage): boolean {
  switch (message.type) {
    case 'order-request':
    case 'order-confirmation':
    case 'offer-review':
    case 'pickup-information':
    case 'order-status':
    case 'order-timeline':
    case 'order-receipt':
    case 'rating-prompt':
    case 'product':
      return true;
    default:
      return false;
  }
}
