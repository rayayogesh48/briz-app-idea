import {
  Archive,
  ArchiveRestore,
  Ban,
  BellOff,
  Info,
  Mail,
  MailOpen,
  Pin,
  PinOff,
  ShoppingCart,
  Trash2,
  TriangleAlert,
  Volume2,
} from 'lucide-react-native';

import type { ConversationActionId, ConversationSummary } from '../../../types/conversations';
import { isUnread } from '../../../utils/conversations';
import type { ActionSheetItem } from '../shared/ActionSheet';

export interface ConversationActionsOptions {
  /**
   * The conversation the sheet is for. When given, the sheet starts with the
   * read, pin and mute toggles, worded for its current state.
   */
  conversation?: ConversationSummary;
  /** The other party's role, so a buyer sees "View Seller Profile" and a seller "View Customer Profile". */
  counterpart?: string;
}

/** Rows of the conversation long-press sheet. */
export function getConversationActions({
  conversation,
  counterpart = 'Seller',
}: ConversationActionsOptions = {}): ActionSheetItem<ConversationActionId>[] {
  const toggles: ActionSheetItem<ConversationActionId>[] = conversation
    ? [
        isUnread(conversation)
          ? { id: 'toggle-read', label: 'Mark as Read', icon: MailOpen }
          : { id: 'toggle-read', label: 'Mark as Unread', icon: Mail },
        conversation.isPinned
          ? { id: 'toggle-pin', label: 'Unpin', icon: PinOff }
          : { id: 'toggle-pin', label: 'Pin to Top', icon: Pin },
        conversation.isMuted
          ? { id: 'toggle-mute', label: 'Unmute', icon: Volume2 }
          : { id: 'toggle-mute', label: 'Mute Notifications', icon: BellOff },
        conversation.isArchived
          ? { id: 'toggle-archive', label: 'Unarchive Chat', icon: ArchiveRestore }
          : { id: 'toggle-archive', label: 'Archive Chat', icon: Archive },
      ]
    : [];

  return [
    ...toggles,
    { id: 'view-profile', label: `View ${counterpart} Profile`, icon: Info },
    { id: 'view-order-history', label: 'View Order History', icon: ShoppingCart },
    { id: 'report', label: `Report ${counterpart}`, icon: TriangleAlert },
    { id: 'block', label: `Block ${counterpart}`, icon: Ban, destructive: true },
    { id: 'delete', label: 'Delete Conversation', icon: Trash2, destructive: true },
  ];
}
