import type { MessageDeliveryStatus, Participant } from './messages';

/** What the latest activity in a conversation was; picks the icon beside the preview text. */
export type ConversationPreviewKind = 'text' | 'photo' | 'order' | 'voice' | 'file';

export interface ConversationPreview {
  kind: ConversationPreviewKind;
  /** Pre-written summary, e.g. "Your order request was sent." */
  text: string;
  /** The current user sent the latest message. Shown as "You: …". */
  fromMe?: boolean;
  /** Delivery state of the current user's latest message; shown as a tick before the preview. */
  deliveryStatus?: MessageDeliveryStatus;
}

/** One row of the chat list. */
export interface ConversationSummary {
  id: string;
  /** The other party. */
  participant: Participant;
  preview: ConversationPreview;
  /** ISO 8601 time of the latest activity. */
  updatedAt: string;
  /** Messages the current user hasn't read. */
  unreadCount?: number;
  /** The user flagged a read conversation as unread. Shown as a dot without a number. */
  markedUnread?: boolean;
  /** The other party is online right now. */
  isOnline?: boolean;
  /** The other party is typing. Replaces the preview while true. */
  isTyping?: boolean;
  /** Unsent text the user left in this conversation's composer. */
  draft?: string;
  /** Pinned conversations sort above the rest. */
  isPinned?: boolean;
  /** Muted conversations show a muted icon and a de-emphasised unread badge. */
  isMuted?: boolean;
  /** Archived conversations are tucked away from the main list. */
  isArchived?: boolean;
  /** Unknown senders (message requests). */
  isRequest?: boolean;
}

/** Built-in chat-list filters. */
export type ConversationFilterId = 'all' | 'unread' | 'orders' | 'requests' | 'archived';

/** Entries of the conversation long-press sheet. */
export type ConversationActionId =
  | 'toggle-read'
  | 'toggle-pin'
  | 'toggle-mute'
  | 'toggle-archive'
  | 'view-profile'
  | 'view-order-history'
  | 'report'
  | 'block'
  | 'delete';

export interface Contact {
  id: string;
  name: string;
  avatarUri?: string;
  phone?: string;
  status?: string;
  isOnline?: boolean;
}

export interface GroupMember {
  participant: Participant;
  role: 'admin' | 'member';
}

export interface GroupDetails {
  id: string;
  name: string;
  avatarUri?: string;
  description?: string;
  createdAt: string;
  members: GroupMember[];
}
