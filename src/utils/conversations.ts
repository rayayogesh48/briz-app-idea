import type { ConversationFilterId, ConversationSummary } from '../types/conversations';

export function isUnread(conversation: ConversationSummary): boolean {
  return (conversation.unreadCount ?? 0) > 0 || conversation.markedUnread === true;
}

/** Pinned conversations first, then most recent activity first. */
export function sortConversations(conversations: readonly ConversationSummary[]): ConversationSummary[] {
  return [...conversations].sort((a, b) => {
    if ((a.isPinned === true) !== (b.isPinned === true)) return a.isPinned ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export interface ConversationFilterOptions {
  /** Case-insensitive match on the participant's name, the preview text or the draft. */
  query?: string;
  filter?: ConversationFilterId;
}

function matchesFilter(conversation: ConversationSummary, filter: ConversationFilterId): boolean {
  switch (filter) {
    case 'all':
      return !conversation.isArchived && !conversation.isRequest;
    case 'unread':
      return !conversation.isArchived && !conversation.isRequest && isUnread(conversation);
    case 'orders':
      return !conversation.isArchived && !conversation.isRequest && conversation.preview.kind === 'order';
    case 'requests':
      return conversation.isRequest === true;
    case 'archived':
      return conversation.isArchived === true;
  }
}

export function filterConversations(
  conversations: readonly ConversationSummary[],
  { query = '', filter = 'all' }: ConversationFilterOptions = {},
): ConversationSummary[] {
  const needle = query.trim().toLowerCase();
  return conversations.filter((conversation) => {
    if (!matchesFilter(conversation, filter)) return false;
    if (!needle) return true;
    const haystack = [conversation.participant.name, conversation.preview.text, conversation.draft ?? ''];
    return haystack.some((value) => value.toLowerCase().includes(needle));
  });
}

/** How many conversations each built-in filter would show. */
export function countByFilter(conversations: readonly ConversationSummary[]): Record<ConversationFilterId, number> {
  const active = conversations.filter((c) => !c.isArchived && !c.isRequest);
  return {
    all: active.length,
    unread: active.filter(isUnread).length,
    orders: active.filter((c) => c.preview.kind === 'order').length,
    requests: conversations.filter((c) => c.isRequest === true).length,
    archived: conversations.filter((c) => c.isArchived === true).length,
  };
}

/** Local chat-list state changes. */
export type ConversationEvent =
  /** Read → marked unread; unread (by count or flag) → read. */
  | { type: 'toggle-read'; conversationId: string }
  | { type: 'mark-read'; conversationId: string }
  | { type: 'toggle-pin'; conversationId: string }
  | { type: 'toggle-mute'; conversationId: string }
  | { type: 'toggle-archive'; conversationId: string }
  | { type: 'accept-request'; conversationId: string }
  | { type: 'delete'; conversationId: string };

/** Pure reducer over the conversation list. Unknown ids are no-ops. */
export function conversationsReducer(
  conversations: readonly ConversationSummary[],
  event: ConversationEvent,
): ConversationSummary[] {
  if (event.type === 'delete') {
    return conversations.filter((conversation) => conversation.id !== event.conversationId);
  }

  return conversations.map((conversation) => {
    if (conversation.id !== event.conversationId) return conversation;
    switch (event.type) {
      case 'toggle-read':
        return isUnread(conversation)
          ? { ...conversation, unreadCount: 0, markedUnread: false }
          : { ...conversation, markedUnread: true };
      case 'mark-read':
        return isUnread(conversation) ? { ...conversation, unreadCount: 0, markedUnread: false } : conversation;
      case 'toggle-pin':
        return { ...conversation, isPinned: !conversation.isPinned };
      case 'toggle-mute':
        return { ...conversation, isMuted: !conversation.isMuted };
      case 'toggle-archive':
        return { ...conversation, isArchived: !conversation.isArchived };
      case 'accept-request':
        return { ...conversation, isRequest: false };
    }
  });
}
