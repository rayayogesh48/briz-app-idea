import {
  FileText,
  Image as ImageIcon,
  Layers,
  Mic,
  ShoppingBag,
  Video,
  type LucideIcon,
} from 'lucide-react-native';

import { formatDuration } from '../../../utils/format';
import type { InAppNotificationPayload } from './types';

export interface FormattedNotificationPreview {
  title: string;
  subtitleAttribution?: string;
  previewText: string;
  icon?: LucideIcon;
  thumbnailUri?: string;
  unreadCount?: number;
  timeLabel: string;
}

export function formatNotificationPreview(
  notification: InAppNotificationPayload,
  previewDisabled = false
): FormattedNotificationPreview {
  const timeLabel = notification.timestamp ?? 'Now';
  const unreadCount = notification.unreadCount && notification.unreadCount > 1 ? notification.unreadCount : undefined;

  // Title formatting: sender name vs group chat attribution
  let title = notification.sender.name;
  let subtitleAttribution: string | undefined;

  if (notification.group) {
    title = `${notification.sender.name} in ${notification.group.name}`;
    subtitleAttribution = notification.group.name;
  }

  // If preview is disabled for privacy
  if (previewDisabled || notification.previewKind === 'hidden') {
    return {
      title,
      subtitleAttribution,
      previewText: 'New message',
      timeLabel,
      unreadCount,
    };
  }

  switch (notification.previewKind) {
    case 'photo':
      return {
        title,
        subtitleAttribution,
        previewText: notification.text?.trim() ? notification.text : 'Sent a photo',
        icon: ImageIcon,
        thumbnailUri: notification.attachmentThumbnailUri,
        timeLabel,
        unreadCount,
      };

    case 'multi_photo': {
      const count = notification.attachmentCount ?? 2;
      return {
        title,
        subtitleAttribution,
        previewText: `Sent ${count} photos`,
        icon: Layers,
        thumbnailUri: notification.attachmentThumbnailUri,
        timeLabel,
        unreadCount,
      };
    }

    case 'video':
      return {
        title,
        subtitleAttribution,
        previewText: notification.text?.trim() ? notification.text : 'Sent a video',
        icon: Video,
        thumbnailUri: notification.attachmentThumbnailUri,
        timeLabel,
        unreadCount,
      };

    case 'voice': {
      const durationSec = notification.durationMs ? Math.round(notification.durationMs / 1000) : 24;
      const formatted = formatDuration(durationSec);
      return {
        title,
        subtitleAttribution,
        previewText: `Voice message · ${formatted}`,
        icon: Mic,
        timeLabel,
        unreadCount,
      };
    }

    case 'file': {
      const name = notification.fileName || notification.text || 'document.pdf';
      return {
        title,
        subtitleAttribution,
        previewText: `Document · ${name}`,
        icon: FileText,
        thumbnailUri: notification.attachmentThumbnailUri,
        timeLabel,
        unreadCount,
      };
    }

    case 'order': {
      const status = notification.orderStatusText || notification.text || 'Your order is ready for pickup';
      return {
        title,
        subtitleAttribution,
        previewText: status,
        icon: ShoppingBag,
        thumbnailUri: notification.attachmentThumbnailUri,
        timeLabel,
        unreadCount,
      };
    }

    case 'text':
    default:
      return {
        title,
        subtitleAttribution,
        previewText: notification.text || 'Sent a message',
        thumbnailUri: notification.attachmentThumbnailUri,
        timeLabel,
        unreadCount,
      };
  }
}

