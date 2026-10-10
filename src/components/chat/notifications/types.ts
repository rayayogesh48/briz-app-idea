export type InAppNotificationPreviewKind =
  | 'text'
  | 'photo'
  | 'multi_photo'
  | 'video'
  | 'voice'
  | 'file'
  | 'order'
  | 'hidden';

export interface InAppNotificationSender {
  id: string;
  name: string;
  avatarUri?: string;
}

export interface InAppNotificationGroup {
  id: string;
  name: string;
  avatarUri?: string;
}

export interface InAppNotificationPayload {
  /** Unique ID of this notification */
  id: string;
  /** Target conversation ID to navigate to upon tap */
  conversationId: string;
  /** Message sender */
  sender: InAppNotificationSender;
  /** Group chat information if this message was sent to a group */
  group?: InAppNotificationGroup;
  /** Preview classification */
  previewKind: InAppNotificationPreviewKind;
  /** Message body or description */
  text?: string;
  /** Optional image thumbnail (e.g. photo, video frame, product or document preview) */
  attachmentThumbnailUri?: string;
  /** For multi-photo previews: number of photos sent */
  attachmentCount?: number;
  /** For voice messages: audio duration in milliseconds */
  durationMs?: number;
  /** For documents: file name, e.g. "invoice.pdf" */
  fileName?: string;
  /** For order updates: status phrase, e.g. "Your order is ready for pickup" */
  orderStatusText?: string;
  /** Timestamp displayed in header; defaults to 'Now' */
  timestamp?: string;
  /** Count of unread/grouped messages from this conversation */
  unreadCount?: number;
  /** Suppressed if true */
  isMuted?: boolean;
}

export interface InAppNotificationContextValue {
  /** Queue and display a new in-app notification banner */
  showNotification: (notification: InAppNotificationPayload) => void;
  /** Manually dismiss the current banner without marking messages as read */
  dismissCurrent: () => void;
  /** ID of the conversation screen currently being viewed by the user (suppresses banners for that chat) */
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  /**
   * Mutes or unmutes a conversation. Banners for a muted conversation are
   * dropped, whatever the notification's own `isMuted` says.
   */
  setConversationMuted: (conversationId: string, muted: boolean) => void;
  isConversationMuted: (conversationId: string) => boolean;
  /** When enabled, masks all previews as 'New message' for privacy */
  previewDisabled: boolean;
  setPreviewDisabled: (disabled: boolean) => void;
  /** Reduced motion flag */
  reducedMotion: boolean;
  setReducedMotion: (reduced: boolean) => void;
}

