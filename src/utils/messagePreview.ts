import type { ChatMessage, ImageAsset } from '../types/messages';
import { assertNever } from './assertNever';

/** One-line plain-text summary of a message, for reply previews, copy and screen readers. */
export function getMessagePreview(message: ChatMessage): string {
  switch (message.type) {
    case 'text':
    case 'reply':
    case 'forwarded':
      return message.payload.text;
    case 'deleted':
      return 'This message was deleted';
    case 'link-preview':
      return message.payload.text ?? message.payload.title;
    case 'rich-text':
      return message.payload.segments.map((segment) => segment.text).join('');
    case 'image':
      return message.payload.caption ?? 'Photo';
    case 'gallery':
      return message.payload.caption ?? `${message.payload.images.length} photos`;
    case 'video':
      return message.payload.caption ?? 'Video';
    case 'video-note':
      return 'Video message';
    case 'voice':
      return 'Voice message';
    case 'audio':
      return message.payload.title;
    case 'gif':
      return 'GIF';
    case 'sticker':
      return message.payload.alt ?? 'Sticker';
    case 'file':
      return message.payload.fileName;
    case 'poll':
      return `Poll: ${message.payload.question}`;
    case 'location':
      return `Location: ${message.payload.name}`;
    case 'contact':
      return `Contact: ${message.payload.name}`;
    case 'event':
      return `Event: ${message.payload.title}`;
    case 'payment':
      return 'Payment';
    case 'action-card':
      return message.payload.title;
    case 'order-request':
      return `Order request #${message.payload.orderId}`;
    case 'order-confirmation':
      return `Order confirmation #${message.payload.orderId}`;
    case 'offer-review':
      return `Offer for order #${message.payload.orderId}`;
    case 'pickup-information':
      return `Pickup information for order #${message.payload.orderId}`;
    case 'order-timeline':
      return `Order #${message.payload.orderId} progress`;
    case 'product':
      return message.payload.name;
    case 'order-receipt':
      return `Receipt #${message.payload.invoiceNumber}`;
    case 'rating-prompt':
      return `Rate order #${message.payload.orderId}`;
    case 'order-status':
      return message.payload.heading;
    case 'call-event':
      return message.payload.callType === 'video' ? 'Video call' : 'Voice call';
    case 'system-notice':
      return message.payload.text;
    default:
      return assertNever(message, 'message type');
  }
}

/** Images a message can show full screen, in order. Empty for types with nothing to view. */
export function getMessageImages(message: ChatMessage): ImageAsset[] {
  switch (message.type) {
    case 'image':
    case 'gif':
      return [message.payload.image];
    case 'gallery':
      return message.payload.images;
    default:
      return [];
  }
}
