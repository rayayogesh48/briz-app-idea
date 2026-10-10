import type { Tone } from '../theme/theme';

/* -------------------------------------------------------------------------- */
/*  Common contract                                                           */
/* -------------------------------------------------------------------------- */

export type MessageDirection = 'incoming' | 'outgoing';

export type MessageDeliveryStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

/** Position of a message inside a run of consecutive messages from one sender. */
export type GroupPosition = 'single' | 'first' | 'middle' | 'last';

export interface Reaction {
  emoji: string;
  count: number;
  reactedByMe?: boolean;
}

/** Snapshot of the message being replied to. */
export interface ReplyReference {
  messageId: string;
  senderName: string;
  /** Short text summary of the original message. */
  preview: string;
  thumbnailUri?: string;
}

export interface Participant {
  id: string;
  name: string;
  avatarUri?: string;
}

interface MessageBase<TType extends string, TPayload> {
  id: string;
  type: TType;
  senderId: string;
  direction: MessageDirection;
  /** ISO 8601 timestamp. */
  createdAt: string;
  deliveryStatus?: MessageDeliveryStatus;
  replyTo?: ReplyReference;
  /** Name of the original sender when the message was forwarded. */
  forwardedFrom?: string;
  reactions?: Reaction[];
  edited?: boolean;
  /** Free-form data owned by the consuming app; never read by the library. */
  metadata?: Record<string, unknown>;
  payload: TPayload;
}

/* -------------------------------------------------------------------------- */
/*  Text                                                                      */
/* -------------------------------------------------------------------------- */

export interface TextPayload {
  text: string;
}

/** A message deleted for everyone leaves this placeholder; the original content is gone. */
export interface DeletedPayload {
  /** ISO 8601 time of deletion, when known. */
  deletedAt?: string;
}

export interface LinkPreviewPayload {
  /** Optional message text shown above the preview card. */
  text?: string;
  url: string;
  title: string;
  description?: string;
  domain: string;
  thumbnailUri?: string;
}

export type RichTextSegment =
  | { kind: 'text'; text: string; bold?: boolean; italic?: boolean }
  | { kind: 'link'; text: string; url: string }
  | { kind: 'mention'; text: string; userId: string }
  | { kind: 'hashtag'; text: string; tag: string };

export interface RichTextPayload {
  segments: RichTextSegment[];
}

/* -------------------------------------------------------------------------- */
/*  Media                                                                     */
/* -------------------------------------------------------------------------- */

export interface ImageAsset {
  uri: string;
  /** Intrinsic pixel dimensions, used to reserve layout before the image loads. */
  width: number;
  height: number;
  /** Screen-reader description. */
  alt?: string;
}

export interface ImagePayload {
  image: ImageAsset;
  caption?: string;
}

export interface GalleryPayload {
  images: ImageAsset[];
  caption?: string;
}

export interface VideoPayload {
  thumbnail: ImageAsset;
  durationSeconds: number;
  caption?: string;
}

export interface VideoNotePayload {
  thumbnailUri: string;
  durationSeconds: number;
}

export interface VoicePayload {
  durationSeconds: number;
  /** Normalised amplitudes in the range 0–1. */
  waveform: number[];
}

export interface AudioFilePayload {
  title: string;
  artist?: string;
  durationSeconds: number;
}

export interface GifPayload {
  image: ImageAsset;
}

export interface StickerPayload {
  uri: string;
  /** Rendered edge length in points. */
  size?: number;
  alt?: string;
}

/* -------------------------------------------------------------------------- */
/*  Files                                                                     */
/* -------------------------------------------------------------------------- */

export type FileKind = 'pdf' | 'document' | 'spreadsheet' | 'generic';

export type FileTransferState = 'idle' | 'downloading' | 'completed' | 'error';

export interface FilePayload {
  kind: FileKind;
  fileName: string;
  /** Extension without the leading dot, e.g. `pdf`. */
  extension: string;
  sizeBytes: number;
  pageCount?: number;
  transferState: FileTransferState;
  /** Download progress in the range 0–1 while `transferState` is `downloading`. */
  progress?: number;
  caption?: string;
}

/* -------------------------------------------------------------------------- */
/*  Interactive                                                               */
/* -------------------------------------------------------------------------- */

export interface Money {
  amount: number;
  /** ISO 4217 code, e.g. `NPR`. */
  currency: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface PollPayload {
  question: string;
  options: PollOption[];
  /** Option the current user voted for, if any. */
  selectedOptionId?: string;
  closed: boolean;
}

export interface LocationPayload {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  /** Pre-rendered static map. A neutral placeholder is drawn when omitted. */
  mapPreviewUri?: string;
}

export interface ContactPayload {
  name: string;
  phone: string;
  avatarUri?: string;
}

export type ContactActionId = 'call' | 'save';

export type RsvpResponse = 'going' | 'maybe' | 'declined';

export type EventStatus = 'scheduled' | 'cancelled' | 'ended';

export interface EventPayload {
  title: string;
  /** ISO 8601. */
  startsAt: string;
  endsAt?: string;
  location?: string;
  status: EventStatus;
  rsvp?: RsvpResponse;
}

export type PaymentStatus = 'requested' | 'pending' | 'completed' | 'failed' | 'cancelled';

export type PaymentActionId = 'pay' | 'retry' | 'view-receipt';

export interface PaymentPayload {
  amount: Money;
  /** The other party: recipient for outgoing payments, sender for incoming. */
  counterpartyName: string;
  status: PaymentStatus;
  note?: string;
}

export type ActionCardIcon = 'bell' | 'package' | 'truck' | 'calendar' | 'wallet' | 'info' | 'lock';

export type ActionButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerGhost' | 'plain';

export interface CardActionConfig {
  id: string;
  label: string;
  variant?: ActionButtonVariant;
  disabled?: boolean;
}

export interface StatusDescriptor {
  label: string;
  tone: Tone;
}

export interface ActionCardPayload {
  icon?: ActionCardIcon;
  title: string;
  description?: string;
  imageUri?: string;
  fields?: { label: string; value: string }[];
  status?: StatusDescriptor;
  actions?: CardActionConfig[];
}

/* -------------------------------------------------------------------------- */
/*  Commerce (Briz)                                                           */
/* -------------------------------------------------------------------------- */

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: Money;
  /** Counter-offer price. Renders the original struck through with a "Proposed" tag. */
  proposedUnitPrice?: Money;
}

export type CommerceActionId =
  | 'review-order'
  | 'review-offer'
  | 'accept'
  | 'decline'
  | 'view-order-details'
  | 'view-all-items'
  | 'modify-order'
  | 'cancel-order'
  | 'get-directions'
  | 'call-phone'
  | 'view-receipt';

/**
 * How an order ended up (or changed). Any commerce card can carry one; it is
 * shown as a notice at the bottom of the card.
 */
export type OrderOutcome =
  | 'accepted'
  | 'declined-by-seller'
  | 'declined-by-customer'
  | 'modified-by-seller'
  | 'expired'
  | 'cancelled-by-customer'
  | 'picked-up'
  | 'delivered';

export interface CommerceActionConfig {
  id: CommerceActionId;
  /** Overrides the default label for this action. */
  label?: string;
  disabled?: boolean;
}

interface OrderPayloadBase {
  orderId: string;
  items: OrderItem[];
  /** Total number of line items when `items` is a truncated preview. */
  totalItemCount?: number;
  total: Money;
  notes?: string;
  /** Outcome notice. Final outcomes replace the action buttons. */
  outcome?: OrderOutcome;
  actions?: CommerceActionConfig[];
}

export type OrderRequestPayload = OrderPayloadBase;
export type OrderConfirmationPayload = OrderPayloadBase;
export type OfferReviewPayload = OrderPayloadBase;

export interface SchedulePayload {
  /** Short lead-in, e.g. "Customer wants pickup at". */
  label?: string;
  /** Pre-formatted schedule text, e.g. "Aug 31 · 10:30 – 11:00 AM". */
  value: string;
}

export interface PickupInformationPayload {
  orderId: string;
  total: Money;
  storeName: string;
  schedule: SchedulePayload;
  address: string;
  phone: string;
  /** Outcome notice. Final outcomes replace the action buttons. */
  outcome?: OrderOutcome;
  actions?: CommerceActionConfig[];
}

export interface OrderStatusPayload {
  heading: string;
  tone?: Tone;
  orderId: string;
  total: Money;
  schedule?: SchedulePayload;
  /** Informational footnote. */
  notice?: string;
  /** Outcome notice. Final outcomes replace the action buttons. */
  outcome?: OrderOutcome;
  actions?: CommerceActionConfig[];
}

export type OrderStepState = 'done' | 'current' | 'upcoming';

export interface OrderTimelineStep {
  id: string;
  label: string;
  state: OrderStepState;
  /** Pre-formatted time the step happened, or is expected. */
  time?: string;
}

/** Progress of an order through its stages. */
export interface OrderTimelinePayload {
  orderId: string;
  steps: OrderTimelineStep[];
  /** Outcome notice. Final outcomes replace the action buttons. */
  outcome?: OrderOutcome;
  actions?: CommerceActionConfig[];
}

/** A product shared into the conversation. */
export interface ProductPayload {
  productId: string;
  name: string;
  price: Money;
  /** Shown struck through beside `price` when the product is discounted. */
  originalPrice?: Money;
  imageUri?: string;
  description?: string;
  /** Omit when stock isn't known. */
  inStock?: boolean;
  actions?: CardActionConfig[];
}

/** Official receipt or invoice card for a completed / paid order. */
export interface OrderReceiptPayload {
  orderId: string;
  invoiceNumber: string;
  date: string;
  items: OrderItem[];
  subtotal: Money;
  discount?: Money;
  tax?: Money;
  total: Money;
  paymentMethod: string;
  paymentStatus?: 'paid' | 'pending' | 'refunded';
  notes?: string;
  actions?: CommerceActionConfig[];
}

/** Prompt for rating and review after an order has been picked up or delivered. */
export interface RatingPromptPayload {
  orderId: string;
  storeName: string;
  title?: string;
  rating?: number;
  tags?: string[];
  selectedTags?: string[];
  feedback?: string;
  submitted?: boolean;
}

/* -------------------------------------------------------------------------- */
/*  System-style messages                                                     */
/* -------------------------------------------------------------------------- */

export type CallOutcome = 'completed' | 'missed' | 'declined';

export interface CallEventPayload {
  callType: 'voice' | 'video';
  outcome: CallOutcome;
  durationSeconds?: number;
}

export type SystemNoticeIcon = 'lock' | 'info' | 'check' | 'x' | 'clock' | 'ban';

export interface SystemNoticePayload {
  text: string;
  tone?: Tone;
  icon?: SystemNoticeIcon;
}

/* -------------------------------------------------------------------------- */
/*  Unions                                                                    */
/* -------------------------------------------------------------------------- */

export type TextMessage = MessageBase<'text', TextPayload>;
export type ReplyTextMessage = MessageBase<'reply', TextPayload> & { replyTo: ReplyReference };
export type ForwardedTextMessage = MessageBase<'forwarded', TextPayload> & { forwardedFrom: string };
export type DeletedMessageData = MessageBase<'deleted', DeletedPayload>;
export type LinkPreviewMessageData = MessageBase<'link-preview', LinkPreviewPayload>;
export type RichTextMessageData = MessageBase<'rich-text', RichTextPayload>;
export type ImageMessageData = MessageBase<'image', ImagePayload>;
export type GalleryMessageData = MessageBase<'gallery', GalleryPayload>;
export type VideoMessageData = MessageBase<'video', VideoPayload>;
export type VideoNoteMessageData = MessageBase<'video-note', VideoNotePayload>;
export type VoiceMessageData = MessageBase<'voice', VoicePayload>;
export type AudioFileMessageData = MessageBase<'audio', AudioFilePayload>;
export type GifMessageData = MessageBase<'gif', GifPayload>;
export type StickerMessageData = MessageBase<'sticker', StickerPayload>;
export type FileMessageData = MessageBase<'file', FilePayload>;
export type PollMessageData = MessageBase<'poll', PollPayload>;
export type LocationMessageData = MessageBase<'location', LocationPayload>;
export type ContactMessageData = MessageBase<'contact', ContactPayload>;
export type EventMessageData = MessageBase<'event', EventPayload>;
export type PaymentMessageData = MessageBase<'payment', PaymentPayload>;
export type ActionCardMessageData = MessageBase<'action-card', ActionCardPayload>;
export type OrderRequestMessageData = MessageBase<'order-request', OrderRequestPayload>;
export type OrderConfirmationMessageData = MessageBase<'order-confirmation', OrderConfirmationPayload>;
export type PickupInformationMessageData = MessageBase<'pickup-information', PickupInformationPayload>;
export type OfferReviewMessageData = MessageBase<'offer-review', OfferReviewPayload>;
export type OrderStatusMessageData = MessageBase<'order-status', OrderStatusPayload>;
export type OrderTimelineMessageData = MessageBase<'order-timeline', OrderTimelinePayload>;
export type ProductMessageData = MessageBase<'product', ProductPayload>;
export type OrderReceiptMessageData = MessageBase<'order-receipt', OrderReceiptPayload>;
export type RatingPromptMessageData = MessageBase<'rating-prompt', RatingPromptPayload>;
export type CallEventMessageData = MessageBase<'call-event', CallEventPayload>;
export type SystemNoticeMessageData = MessageBase<'system-notice', SystemNoticePayload>;

export type ChatMessage =
  | TextMessage
  | ReplyTextMessage
  | ForwardedTextMessage
  | DeletedMessageData
  | LinkPreviewMessageData
  | RichTextMessageData
  | ImageMessageData
  | GalleryMessageData
  | VideoMessageData
  | VideoNoteMessageData
  | VoiceMessageData
  | AudioFileMessageData
  | GifMessageData
  | StickerMessageData
  | FileMessageData
  | PollMessageData
  | LocationMessageData
  | ContactMessageData
  | EventMessageData
  | PaymentMessageData
  | ActionCardMessageData
  | OrderRequestMessageData
  | OrderConfirmationMessageData
  | PickupInformationMessageData
  | OfferReviewMessageData
  | OrderStatusMessageData
  | OrderTimelineMessageData
  | ProductMessageData
  | OrderReceiptMessageData
  | RatingPromptMessageData
  | CallEventMessageData
  | SystemNoticeMessageData;

export type MessageType = ChatMessage['type'];

/** Narrows `ChatMessage` to the member with the given `type`. */
export type MessageOfType<T extends MessageType> = Extract<ChatMessage, { type: T }>;

/* -------------------------------------------------------------------------- */
/*  List items                                                                */
/* -------------------------------------------------------------------------- */

export interface DateDividerItem {
  kind: 'date-divider';
  id: string;
  /** ISO 8601 date the following messages belong to. */
  date: string;
}

export interface UnreadDividerItem {
  kind: 'unread-divider';
  id: string;
  count: number;
}

export interface MessageListItem {
  kind: 'message';
  id: string;
  message: ChatMessage;
  groupPosition: GroupPosition;
}

/** A row in a rendered conversation: a message or a divider. */
export type ChatListItem = MessageListItem | DateDividerItem | UnreadDividerItem;
