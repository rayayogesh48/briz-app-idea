import {
  CalendarDays,
  Camera,
  ChartNoAxesColumn,
  FileText,
  Images,
  MapPin,
  UserRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';

import type { Tone } from '../../../theme/theme';

export type AttachmentOptionId =
  | 'photos'
  | 'camera'
  | 'document'
  | 'location'
  | 'contact'
  | 'poll'
  | 'payment'
  | 'event';

export interface AttachmentOptionMeta {
  label: string;
  icon: LucideIcon;
  tone: Tone;
}

/** Label, icon and tint of each attach-menu entry. */
export const ATTACHMENT_OPTIONS: Record<AttachmentOptionId, AttachmentOptionMeta> = {
  photos: { label: 'Photos', icon: Images, tone: 'primary' },
  camera: { label: 'Camera', icon: Camera, tone: 'neutral' },
  document: { label: 'Document', icon: FileText, tone: 'danger' },
  location: { label: 'Location', icon: MapPin, tone: 'success' },
  contact: { label: 'Contact', icon: UserRound, tone: 'primary' },
  poll: { label: 'Poll', icon: ChartNoAxesColumn, tone: 'warning' },
  payment: { label: 'Payment', icon: Wallet, tone: 'success' },
  event: { label: 'Event', icon: CalendarDays, tone: 'warning' },
};

/** Every option, in menu order. Pass a subset to `MessageComposer` to hide entries. */
export const DEFAULT_ATTACHMENT_OPTIONS: readonly AttachmentOptionId[] = [
  'photos',
  'camera',
  'document',
  'location',
  'contact',
  'poll',
  'payment',
  'event',
];
