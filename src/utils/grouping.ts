import type {
  ChatListItem,
  ChatMessage,
  GroupPosition,
  MessageType,
} from '../types/messages';

/** Messages further apart than this start a new group. */
const GROUP_WINDOW_MS = 5 * 60 * 1000;

const UNGROUPED_TYPES: ReadonlySet<MessageType> = new Set(['call-event', 'system-notice']);

function dayKey(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function belongTogether(a: ChatMessage, b: ChatMessage): boolean {
  if (UNGROUPED_TYPES.has(a.type) || UNGROUPED_TYPES.has(b.type)) return false;
  if (a.senderId !== b.senderId || a.direction !== b.direction) return false;
  if (dayKey(a.createdAt) !== dayKey(b.createdAt)) return false;
  return Math.abs(new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) <= GROUP_WINDOW_MS;
}

function resolvePosition(joinsPrevious: boolean, joinsNext: boolean): GroupPosition {
  if (joinsPrevious && joinsNext) return 'middle';
  if (joinsPrevious) return 'last';
  if (joinsNext) return 'first';
  return 'single';
}

export interface BuildListOptions {
  /** Insert an unread divider before the message with this id. */
  firstUnreadMessageId?: string;
  unreadCount?: number;
}

/**
 * Turns chronologically ordered messages into list rows: inserts a date divider
 * whenever the day changes and assigns each message its group position.
 */
export function buildChatListItems(messages: readonly ChatMessage[], options: BuildListOptions = {}): ChatListItem[] {
  const items: ChatListItem[] = [];

  messages.forEach((message, index) => {
    const previous = messages[index - 1];
    const next = messages[index + 1];
    const startsNewDay = !previous || dayKey(previous.createdAt) !== dayKey(message.createdAt);
    const isFirstUnread = message.id === options.firstUnreadMessageId;
    const nextIsFirstUnread = next?.id === options.firstUnreadMessageId;

    if (startsNewDay) {
      items.push({ kind: 'date-divider', id: `date-${dayKey(message.createdAt)}`, date: message.createdAt });
    }
    if (isFirstUnread) {
      items.push({ kind: 'unread-divider', id: `unread-${message.id}`, count: options.unreadCount ?? 1 });
    }

    const joinsPrevious = !!previous && !isFirstUnread && belongTogether(previous, message);
    const joinsNext = !!next && !nextIsFirstUnread && belongTogether(message, next);

    items.push({
      kind: 'message',
      id: message.id,
      message,
      groupPosition: resolvePosition(joinsPrevious, joinsNext),
    });
  });

  return items;
}
