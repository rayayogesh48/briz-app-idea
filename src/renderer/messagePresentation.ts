import type { BubblePadding } from '../components/chat/primitives/MessageBubble';
import type { ChatMessage, MessageType } from '../types/messages';
import { isEmojiOnly } from '../utils/format';

export interface MessagePresentation {
  /**
   * `bubble` — standard surface with tail.
   * `bare` — aligned like a message but with no surface (stickers, video notes).
   * `system` — centered event that bypasses the message shell entirely.
   */
  shell: 'bubble' | 'bare' | 'system';
  padding: BubblePadding;
  /** Stretch the bubble to its maximum width (cards) instead of hugging content. */
  fullWidth: boolean;
}

const text: MessagePresentation = { shell: 'bubble', padding: 'text', fullWidth: false };
const media: MessagePresentation = { shell: 'bubble', padding: 'media', fullWidth: false };
const card: MessagePresentation = { shell: 'bubble', padding: 'card', fullWidth: true };
const bare: MessagePresentation = { shell: 'bare', padding: 'none', fullWidth: false };
const system: MessagePresentation = { shell: 'system', padding: 'none', fullWidth: false };

/**
 * How each message type sits in the shell. Typed as a full `Record`, so adding
 * a message type without deciding its presentation is a compile error.
 */
const PRESENTATION: Record<MessageType, MessagePresentation> = {
  text,
  reply: text,
  forwarded: text,
  deleted: text,
  'link-preview': text,
  'rich-text': text,
  image: media,
  gallery: media,
  video: media,
  'video-note': bare,
  voice: text,
  audio: text,
  gif: media,
  sticker: bare,
  file: text,
  poll: card,
  location: media,
  contact: card,
  event: card,
  payment: card,
  'action-card': card,
  'order-request': card,
  'order-confirmation': card,
  'pickup-information': card,
  'offer-review': card,
  'order-status': card,
  'order-timeline': card,
  product: card,
  'order-receipt': card,
  'rating-prompt': card,
  'call-event': system,
  'system-notice': system,
};

export function getMessagePresentation(message: ChatMessage): MessagePresentation {
  // Jumbo emoji float without a bubble, unless they carry a forwarded header.
  if (
    message.type === 'text' &&
    !message.forwardedFrom &&
    isEmojiOnly(message.payload.text)
  ) {
    return bare;
  }
  // Data from a server can carry a type this build doesn't know. Fail with a clear message.
  const presentation: MessagePresentation | undefined = PRESENTATION[message.type];
  if (!presentation) {
    throw new Error(`Unhandled message type: ${JSON.stringify(message.type)}`);
  }
  return presentation;
}
