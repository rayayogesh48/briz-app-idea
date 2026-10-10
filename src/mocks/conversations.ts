import type { ConversationSummary } from '../types/conversations';
import { MAYA } from './fixtures';

/** "Now" for the chat-list demo, so the sample times read as today and yesterday on any date. */
export const CHAT_LIST_NOW = new Date('2026-08-31T12:00:00');

/** Covers every row state: unread, online, typing, draft, own message with ticks, pinned, muted. */
export const CONVERSATIONS: ConversationSummary[] = [
  {
    id: 'conv-maya',
    participant: MAYA,
    preview: { kind: 'text', text: 'Perfect, see you at 10:30!' },
    unreadCount: 3,
    isOnline: true,
    isPinned: true,
    updatedAt: '2026-08-31T11:14:00',
  },
  {
    id: 'conv-sagar',
    participant: { id: 'sagar', name: 'Sagar Mobile Hub' },
    preview: { kind: 'order', text: 'Your order request was sent.', fromMe: true, deliveryStatus: 'delivered' },
    isOnline: true,
    updatedAt: '2026-08-31T10:52:00',
  },
  {
    id: 'conv-himal',
    participant: { id: 'himal', name: 'Himal Electronics', avatarUri: 'https://i.pravatar.cc/120?img=12' },
    preview: { kind: 'photo', text: 'Photo received.' },
    isTyping: true,
    isOnline: true,
    updatedAt: '2026-08-31T09:40:00',
  },
  {
    id: 'conv-pooja',
    participant: { id: 'pooja', name: 'Pooja Gadgets', avatarUri: 'https://i.pravatar.cc/120?img=32' },
    preview: { kind: 'voice', text: 'Voice message' },
    unreadCount: 1,
    isMuted: true,
    updatedAt: '2026-08-31T08:05:00',
  },
  {
    id: 'conv-bishal',
    participant: { id: 'bishal', name: 'Bishal Computers' },
    preview: { kind: 'text', text: 'Yes, the keyboard is in stock.' },
    draft: 'Great, can you hold one for',
    updatedAt: '2026-08-31T07:30:00',
  },
  {
    id: 'conv-arjun',
    participant: { id: 'arjun', name: 'Arjun Karki' },
    preview: { kind: 'file', text: 'Invoice-Order-9.pdf', fromMe: true, deliveryStatus: 'read' },
    updatedAt: '2026-08-30T18:22:00',
  },
  {
    id: 'conv-kanti',
    participant: { id: 'kanti', name: 'Kantipur Audio', avatarUri: 'https://i.pravatar.cc/120?img=5' },
    preview: { kind: 'order', text: 'Order #7 is ready for pickup.' },
    markedUnread: true,
    updatedAt: '2026-08-30T14:02:00',
  },
  {
    id: 'conv-new-road',
    participant: { id: 'newroad', name: 'New Road Accessories and Repair Centre', avatarUri: 'https://i.pravatar.cc/120?img=60' },
    preview: { kind: 'text', text: 'We can have the screen protector fitted by tomorrow afternoon if that works.' },
    isArchived: true,
    updatedAt: '2026-08-27T15:10:00',
  },
  {
    id: 'conv-request-nitesh',
    participant: { id: 'nitesh', name: 'Nitesh Electronics', avatarUri: 'https://i.pravatar.cc/120?img=22' },
    preview: { kind: 'text', text: 'Hello, do you accept wholesale supply orders?' },
    isRequest: true,
    unreadCount: 1,
    updatedAt: '2026-08-26T11:00:00',
  },
];
