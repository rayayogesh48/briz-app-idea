import type { ChatMessage, DateDividerItem, UnreadDividerItem } from '../types/messages';
import {
  asSentRequest,
  offerModifiedBySeller,
  offerReview,
  orderConfirmation,
  orderConfirmationCancelled,
  orderConfirmationForCustomer,
  orderConfirmationModified,
  orderConfirmationViewOnly,
  orderConfirmedStatus,
  orderDeliveredStatus,
  orderPickedUpStatus,
  orderReadyStatus,
  orderRequestAccepted,
  orderRequestDeclined,
  orderRequestDeclinedByCustomer,
  orderRequestExpired,
  orderRequestMultipleItems,
  orderRequestSingleItem,
  orderRequestWithProposal,
  orderTimeline,
  orderTimelineCompleted,
  pickupCompleted,
  pickupInformation,
  productOutOfStock,
  productShare,
} from './commerce';
import { BROKEN_IMAGE, EARTH_GIF, PARTY_STICKER, WAVEFORM, npr, photo, stamp } from './fixtures';

export type GalleryCategory =
  | 'text'
  | 'media'
  | 'files'
  | 'interactive'
  | 'system'
  | 'commerce'
  | 'chat-list'
  | 'shared';

/** Categories rendered from components directly rather than from message specimens. */
export type ShowcaseCategory = 'chat-list' | 'shared';

export const GALLERY_CATEGORIES: readonly { id: GalleryCategory; label: string }[] = [
  { id: 'text', label: 'Text' },
  { id: 'media', label: 'Media' },
  { id: 'files', label: 'Files' },
  { id: 'interactive', label: 'Interactive' },
  { id: 'system', label: 'System' },
  { id: 'commerce', label: 'Commerce' },
  { id: 'chat-list', label: 'Chat list' },
  { id: 'shared', label: 'Shared' },
];

export type SpecimenEntry = ChatMessage | DateDividerItem | UnreadDividerItem;

export interface GallerySpecimen {
  id: string;
  /** Component name shown as the specimen heading. */
  title: string;
  description?: string;
  entries: SpecimenEntry[];
  /** Starts a new group of specimens, with a heading above this one. */
  section?: { title: string; description: string };
  /** Compute group positions across the entries, as a conversation would. */
  grouped?: boolean;
}

const LONG_TEXT =
  'Thanks for the quick reply! To confirm: I need two of the 1.5 m USB-C cables and one 20 W charger. ' +
  'If the braided version is in stock I would prefer that, otherwise the standard one is fine. ' +
  'I can pick everything up tomorrow morning between 10:30 and 11:00, and I will pay in cash at the counter. ' +
  'Please let me know if anything changes on your side.';

const text: GallerySpecimen[] = [
  {
    id: 'text-bubble',
    title: 'TextBubble',
    description: 'Short, multiline, long, URL and emoji-only content in both directions.',
    entries: [
      { ...stamp('g-text-1', 'incoming', '09:30'), type: 'text', payload: { text: 'Hi! Is the 20W charger in stock?' } },
      {
        ...stamp('g-text-2', 'outgoing', '09:31'),
        deliveryStatus: 'read',
        type: 'text',
        payload: { text: 'Yes — we have six left.\nShall I reserve one for you?' },
      },
      { ...stamp('g-text-3', 'incoming', '09:32'), type: 'text', payload: { text: LONG_TEXT } },
      {
        ...stamp('g-text-4', 'outgoing', '09:33'),
        deliveryStatus: 'delivered',
        type: 'text',
        payload: { text: 'Specs are here: https://briz.app/p/20w-charger and at www.example.com/chargers.' },
      },
      { ...stamp('g-text-5', 'incoming', '09:34'), type: 'text', payload: { text: '🙌' } },
    ],
  },
  {
    id: 'text-delivery',
    title: 'Delivery states',
    description: 'Sending, sent, delivered, read and failed. Failed messages offer a retry.',
    entries: [
      { ...stamp('g-del-1', 'outgoing', '09:40'), deliveryStatus: 'sending', type: 'text', payload: { text: 'Sending…' } },
      { ...stamp('g-del-2', 'outgoing', '09:46'), deliveryStatus: 'sent', type: 'text', payload: { text: 'Sent' } },
      { ...stamp('g-del-3', 'outgoing', '09:52'), deliveryStatus: 'delivered', type: 'text', payload: { text: 'Delivered' } },
      { ...stamp('g-del-4', 'outgoing', '09:58'), deliveryStatus: 'read', type: 'text', payload: { text: 'Read' } },
      {
        ...stamp('g-del-5', 'outgoing', '10:04'),
        deliveryStatus: 'failed',
        type: 'text',
        payload: { text: 'This one could not be sent' },
      },
    ],
  },
  {
    id: 'text-grouping',
    title: 'Message grouping',
    description: 'First, middle and last positions sit closer together and share one timestamp.',
    grouped: true,
    entries: [
      { ...stamp('g-grp-1', 'incoming', '10:10'), type: 'text', payload: { text: 'First in group' } },
      { ...stamp('g-grp-2', 'incoming', '10:10'), type: 'text', payload: { text: 'Middle of the group' } },
      { ...stamp('g-grp-3', 'incoming', '10:11'), type: 'text', payload: { text: 'Last in group' } },
      { ...stamp('g-grp-4', 'outgoing', '10:12'), deliveryStatus: 'read', type: 'text', payload: { text: 'Got it' } },
      {
        ...stamp('g-grp-5', 'outgoing', '10:12'),
        deliveryStatus: 'read',
        edited: true,
        type: 'text',
        payload: { text: 'See you at 10:30' },
        reactions: [
          { emoji: '👍', count: 2, reactedByMe: true },
          { emoji: '❤️', count: 1 },
        ],
      },
    ],
  },
  {
    id: 'reply-message',
    title: 'ReplyMessage',
    description: 'The quoted message sits above the reply, with a caption. Tap the quote to fire the navigate callback.',
    entries: [
      {
        ...stamp('g-reply-1', 'incoming', '10:20'),
        type: 'reply',
        replyTo: { messageId: 'g-text-2', senderName: 'Downtown Electronics', preview: 'Yes — we have six left.' },
        payload: { text: 'Please reserve one for me.' },
      },
      {
        ...stamp('g-reply-2', 'outgoing', '10:21'),
        deliveryStatus: 'read',
        type: 'reply',
        replyTo: {
          messageId: 'g-img-1',
          senderName: 'Maya Shrestha',
          preview: 'Photo',
          thumbnailUri: photo('briz-cable', 120, 120).uri,
        },
        payload: { text: 'That is the braided one. Rs. 350 each.' },
      },
    ],
  },
  {
    id: 'deleted-message',
    title: 'DeletedMessage',
    description: 'Placeholder left after "Delete for everyone". Long-press any of your own messages and choose Delete to try the confirmation.',
    entries: [
      { ...stamp('g-deleted-1', 'incoming', '10:22'), type: 'deleted', payload: {} },
      { ...stamp('g-deleted-2', 'outgoing', '10:23'), deliveryStatus: 'read', type: 'deleted', payload: {} },
    ],
  },
  {
    id: 'forwarded-message',
    title: 'ForwardedMessage',
    entries: [
      {
        ...stamp('g-fwd-1', 'incoming', '10:24'),
        type: 'forwarded',
        forwardedFrom: 'Arjun Karki',
        payload: { text: 'The shop on Lazimpat road has the best prices for chargers.' },
      },
      {
        ...stamp('g-fwd-2', 'outgoing', '10:25'),
        deliveryStatus: 'delivered',
        type: 'forwarded',
        forwardedFrom: 'Briz Support',
        payload: { text: 'Store hours this week: 10 AM – 7 PM, closed Saturday.' },
      },
    ],
  },
  {
    id: 'link-preview-message',
    title: 'LinkPreviewMessage',
    entries: [
      {
        ...stamp('g-link-1', 'incoming', '10:28'),
        type: 'link-preview',
        payload: {
          text: 'Is this the same model? https://briz.app/p/20w-charger',
          url: 'https://briz.app/p/20w-charger',
          title: '20W USB-C Fast Charger — Compact GaN Wall Adapter',
          description: 'Charges a phone to 50% in 30 minutes. Works with USB-C PD devices.',
          domain: 'briz.app',
          thumbnailUri: photo('briz-charger', 600, 314).uri,
        },
      },
      {
        ...stamp('g-link-2', 'outgoing', '10:29'),
        deliveryStatus: 'read',
        type: 'link-preview',
        payload: {
          url: 'https://example.com/guides/usb-c',
          title: 'USB-C cable buying guide',
          domain: 'example.com',
        },
      },
    ],
  },
  {
    id: 'rich-text-message',
    title: 'RichTextMessage',
    description: 'Bold, italic, links, mentions and hashtags from typed segments.',
    entries: [
      {
        ...stamp('g-rich-1', 'outgoing', '10:32'),
        deliveryStatus: 'read',
        type: 'rich-text',
        payload: {
          segments: [
            { kind: 'text', text: 'Order update: ', bold: true },
            { kind: 'mention', text: '@Maya', userId: 'maya' },
            { kind: 'text', text: ' your items are ' },
            { kind: 'text', text: 'packed and ready', italic: true },
            { kind: 'text', text: '. Track it on ' },
            { kind: 'link', text: 'the order page', url: 'https://briz.app/orders/12' },
            { kind: 'text', text: ' ' },
            { kind: 'hashtag', text: '#order12', tag: 'order12' },
          ],
        },
      },
    ],
  },
];

const media: GallerySpecimen[] = [
  {
    id: 'image-message',
    title: 'ImageMessage',
    description: 'Sized from intrinsic dimensions; landscape, portrait, caption and a failed load.',
    entries: [
      {
        ...stamp('g-img-1', 'incoming', '11:00'),
        type: 'image',
        payload: { image: photo('briz-cable', 800, 600, 'Braided USB-C cable on a desk') },
      },
      {
        ...stamp('g-img-2', 'outgoing', '11:01'),
        deliveryStatus: 'read',
        type: 'image',
        payload: { image: photo('briz-shelf', 600, 800, 'Charger shelf in the store'), caption: 'This shelf, top row.' },
      },
      { ...stamp('g-img-3', 'incoming', '11:02'), type: 'image', payload: { image: BROKEN_IMAGE } },
    ],
  },
  {
    id: 'image-gallery-message',
    title: 'ImageGalleryMessage',
    description: 'Adaptive grid for 2, 3 and 4+ images with an overflow count.',
    entries: [
      {
        ...stamp('g-gal-1', 'incoming', '11:05'),
        type: 'gallery',
        payload: { images: [photo('briz-g1', 600, 600), photo('briz-g2', 600, 600)] },
      },
      {
        ...stamp('g-gal-2', 'outgoing', '11:06'),
        deliveryStatus: 'delivered',
        type: 'gallery',
        payload: { images: [photo('briz-g3', 600, 800), photo('briz-g4', 600, 600), photo('briz-g5', 600, 600)] },
      },
      {
        ...stamp('g-gal-3', 'incoming', '11:07'),
        type: 'gallery',
        payload: {
          images: ['g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12'].map((seed) => photo(`briz-${seed}`, 600, 600)),
          caption: 'All seven colour options.',
        },
      },
    ],
  },
  {
    id: 'video-message',
    title: 'VideoMessage',
    description: 'Thumbnail, play button and duration. Tapping fires the open-media callback.',
    entries: [
      {
        ...stamp('g-vid-1', 'incoming', '11:10'),
        type: 'video',
        payload: { thumbnail: photo('briz-video', 1280, 720), durationSeconds: 84, caption: 'Unboxing clip' },
      },
    ],
  },
  {
    id: 'video-note-message',
    title: 'VideoNoteMessage',
    description: 'Circular note. Tap to toggle the simulated play state and progress ring.',
    entries: [
      {
        ...stamp('g-vnote-1', 'outgoing', '11:12'),
        deliveryStatus: 'read',
        type: 'video-note',
        payload: { thumbnailUri: photo('briz-note', 400, 400).uri, durationSeconds: 18 },
      },
    ],
  },
  {
    id: 'voice-message',
    title: 'VoiceMessage',
    description: 'Play / pause, waveform progress and speed control (simulated, no audio).',
    entries: [
      { ...stamp('g-voice-1', 'incoming', '11:15'), type: 'voice', payload: { durationSeconds: 23, waveform: WAVEFORM } },
      {
        ...stamp('g-voice-2', 'outgoing', '11:16'),
        deliveryStatus: 'delivered',
        type: 'voice',
        payload: { durationSeconds: 7, waveform: WAVEFORM.slice(10, 40) },
      },
    ],
  },
  {
    id: 'audio-file-message',
    title: 'AudioFileMessage',
    entries: [
      {
        ...stamp('g-audio-1', 'incoming', '11:18'),
        type: 'audio',
        payload: { title: 'Store jingle — final mix.mp3', artist: 'Briz Studio', durationSeconds: 205 },
      },
    ],
  },
  {
    id: 'gif-message',
    title: 'GIFMessage',
    entries: [{ ...stamp('g-gif-1', 'outgoing', '11:20'), deliveryStatus: 'read', type: 'gif', payload: { image: EARTH_GIF } }],
  },
  {
    id: 'sticker-message',
    title: 'StickerMessage',
    description: 'Transparent background, no bubble.',
    entries: [
      { ...stamp('g-stk-1', 'incoming', '11:22'), type: 'sticker', payload: { uri: PARTY_STICKER, alt: 'Party popper' } },
      {
        ...stamp('g-stk-2', 'outgoing', '11:23'),
        deliveryStatus: 'read',
        type: 'sticker',
        payload: { uri: PARTY_STICKER, size: 88, alt: 'Party popper' },
      },
    ],
  },
];

const files: GallerySpecimen[] = [
  {
    id: 'file-variants',
    title: 'PDF · Document · Spreadsheet · Generic',
    description: 'One FileMessage layout with per-kind icon and tint. Tap an idle file to simulate a download.',
    entries: [
      {
        ...stamp('g-file-1', 'incoming', '12:00'),
        type: 'file',
        payload: {
          kind: 'pdf',
          fileName: 'Invoice-Order-12.pdf',
          extension: 'pdf',
          sizeBytes: 2_516_582,
          pageCount: 3,
          transferState: 'idle',
        },
      },
      {
        ...stamp('g-file-2', 'outgoing', '12:01'),
        deliveryStatus: 'read',
        type: 'file',
        payload: {
          kind: 'document',
          fileName: 'Warranty terms and conditions for accessories.docx',
          extension: 'docx',
          sizeBytes: 184_320,
          pageCount: 12,
          transferState: 'completed',
          caption: 'Warranty covers 12 months.',
        },
      },
      {
        ...stamp('g-file-3', 'incoming', '12:02'),
        type: 'file',
        payload: {
          kind: 'spreadsheet',
          fileName: 'Price-list-August.xlsx',
          extension: 'xlsx',
          sizeBytes: 48_230,
          transferState: 'idle',
        },
      },
      {
        ...stamp('g-file-4', 'outgoing', '12:03'),
        deliveryStatus: 'delivered',
        type: 'file',
        payload: {
          kind: 'generic',
          fileName: 'product-photos.zip',
          extension: 'zip',
          sizeBytes: 18_874_368,
          transferState: 'idle',
        },
      },
    ],
  },
  {
    id: 'file-states',
    title: 'Transfer states',
    description: 'Downloading with progress, completed, and error with retry.',
    entries: [
      {
        ...stamp('g-file-5', 'incoming', '12:06'),
        type: 'file',
        payload: {
          kind: 'pdf',
          fileName: 'Catalogue-2026.pdf',
          extension: 'pdf',
          sizeBytes: 9_437_184,
          pageCount: 48,
          transferState: 'downloading',
          progress: 0.42,
        },
      },
      {
        ...stamp('g-file-6', 'incoming', '12:12'),
        type: 'file',
        payload: {
          kind: 'spreadsheet',
          fileName: 'Stock-count.xlsx',
          extension: 'xlsx',
          sizeBytes: 92_160,
          transferState: 'completed',
        },
      },
      {
        ...stamp('g-file-7', 'incoming', '12:18'),
        type: 'file',
        payload: {
          kind: 'document',
          fileName: 'Return-policy.docx',
          extension: 'docx',
          sizeBytes: 61_440,
          transferState: 'error',
        },
      },
    ],
  },
];

const interactive: GallerySpecimen[] = [
  {
    id: 'poll-message',
    title: 'PollMessage',
    description: 'Vote, change or retract. Results show after voting; closed polls are read-only.',
    entries: [
      {
        ...stamp('g-poll-1', 'incoming', '13:00'),
        type: 'poll',
        payload: {
          question: 'Which pickup slot works best?',
          closed: false,
          options: [
            { id: 'a', label: '10:30 – 11:00 AM', votes: 4 },
            { id: 'b', label: '1:00 – 1:30 PM', votes: 2 },
            { id: 'c', label: '5:00 – 5:30 PM', votes: 1 },
          ],
        },
      },
      {
        ...stamp('g-poll-2', 'outgoing', '13:01'),
        deliveryStatus: 'read',
        type: 'poll',
        payload: {
          question: 'Preferred cable length?',
          closed: true,
          selectedOptionId: 'm',
          options: [
            { id: 's', label: '1 m', votes: 3 },
            { id: 'm', label: '1.5 m', votes: 9 },
            { id: 'l', label: '2 m', votes: 4 },
          ],
        },
      },
    ],
  },
  {
    id: 'location-message',
    title: 'LocationMessage',
    description: 'Uses a neutral placeholder map when no static preview is supplied.',
    entries: [
      {
        ...stamp('g-loc-1', 'outgoing', '13:05'),
        deliveryStatus: 'read',
        type: 'location',
        payload: {
          name: 'Downtown Electronics Store',
          address: 'Lazimpat Road, Kathmandu 44600',
          latitude: 27.7215,
          longitude: 85.3206,
        },
      },
    ],
  },
  {
    id: 'contact-message',
    title: 'ContactMessage',
    entries: [
      {
        ...stamp('g-contact-1', 'incoming', '13:08'),
        type: 'contact',
        payload: { name: 'Arjun Karki', phone: '+977 9801234567' },
      },
    ],
  },
  {
    id: 'event-message',
    title: 'EventMessage',
    description: 'RSVP updates local state. Cancelled events disable the choices.',
    entries: [
      {
        ...stamp('g-event-1', 'incoming', '13:10'),
        type: 'event',
        payload: {
          title: 'Store reopening sale',
          startsAt: '2026-09-05T10:00:00',
          endsAt: '2026-09-05T18:00:00',
          location: 'Downtown Electronics, Lazimpat',
          status: 'scheduled',
        },
      },
      {
        ...stamp('g-event-2', 'outgoing', '13:11'),
        deliveryStatus: 'delivered',
        type: 'event',
        payload: {
          title: 'Supplier demo day',
          startsAt: '2026-09-12T14:00:00',
          location: 'Online',
          status: 'cancelled',
          rsvp: 'going',
        },
      },
    ],
  },
  {
    id: 'payment-message',
    title: 'PaymentMessage',
    description: 'Requested, completed and failed. "Pay now" runs a simulated async payment.',
    entries: [
      {
        ...stamp('g-pay-1', 'incoming', '13:15'),
        type: 'payment',
        payload: { amount: npr(4250), counterpartyName: 'Maya', status: 'requested', note: 'Order #12 — cable and charger' },
      },
      {
        ...stamp('g-pay-2', 'outgoing', '13:16'),
        deliveryStatus: 'read',
        type: 'payment',
        payload: { amount: npr(1200), counterpartyName: 'Maya', status: 'completed' },
      },
      {
        ...stamp('g-pay-3', 'outgoing', '13:22'),
        deliveryStatus: 'delivered',
        type: 'payment',
        payload: { amount: npr(600), counterpartyName: 'Arjun', status: 'failed', note: 'Refund for returned case' },
      },
    ],
  },
  {
    id: 'action-card-message',
    title: 'ActionCardMessage',
    description: 'Generic card: icon, image, fields, status and actions are all optional.',
    entries: [
      {
        ...stamp('g-card-1', 'incoming', '13:25'),
        type: 'action-card',
        payload: {
          icon: 'truck',
          title: 'Delivery scheduled',
          description: 'Your courier will arrive tomorrow. Someone must be available to sign.',
          fields: [
            { label: 'Courier', value: 'Pathao Express' },
            { label: 'Window', value: '2:00 – 4:00 PM' },
            { label: 'Tracking', value: 'PX-48201' },
          ],
          actions: [
            { id: 'confirm', label: 'Confirm slot', variant: 'primary' },
            { id: 'reschedule', label: 'Reschedule' },
          ],
        },
      },
      {
        ...stamp('g-card-2', 'outgoing', '13:26'),
        deliveryStatus: 'read',
        type: 'action-card',
        payload: {
          icon: 'bell',
          title: 'Back in stock',
          description: 'Wireless Earbuds Pro are available again.',
          imageUri: photo('briz-earbuds', 600, 300).uri,
          status: { label: 'Limited stock', tone: 'warning' },
          actions: [{ id: 'notify', label: 'Notify customers', variant: 'primary' }],
        },
      },
    ],
  },
];

const system: GallerySpecimen[] = [
  {
    id: 'dividers',
    title: 'DateDivider · UnreadDivider',
    entries: [
      { kind: 'date-divider', id: 'g-date-1', date: '2026-08-31T09:00:00' },
      { ...stamp('g-sys-text-1', 'incoming', '14:00'), type: 'text', payload: { text: 'Good morning!' } },
      { kind: 'unread-divider', id: 'g-unread-1', count: 3 },
      { ...stamp('g-sys-text-2', 'incoming', '14:05'), type: 'text', payload: { text: 'Are you open today?' } },
    ],
  },
  {
    id: 'call-event-message',
    title: 'CallEventMessage',
    description: 'Completed, missed and declined calls. Unanswered calls offer "Call back".',
    entries: [
      {
        ...stamp('g-call-1', 'outgoing', '14:10'),
        type: 'call-event',
        payload: { callType: 'voice', outcome: 'completed', durationSeconds: 252 },
      },
      { ...stamp('g-call-2', 'incoming', '14:20'), type: 'call-event', payload: { callType: 'voice', outcome: 'missed' } },
      { ...stamp('g-call-3', 'incoming', '14:30'), type: 'call-event', payload: { callType: 'video', outcome: 'declined' } },
    ],
  },
  {
    id: 'system-notice',
    title: 'SystemNotice',
    entries: [
      {
        ...stamp('g-notice-1', 'incoming', '14:40'),
        type: 'system-notice',
        payload: { text: 'Messages in this chat are end-to-end encrypted.', icon: 'lock' },
      },
      {
        ...stamp('g-notice-2', 'incoming', '14:41'),
        type: 'system-notice',
        payload: { text: 'Maya changed the pickup time to 10:30 AM.', tone: 'primary', icon: 'info' },
      },
      {
        ...stamp('g-notice-3', 'incoming', '14:42'),
        type: 'system-notice',
        payload: { text: 'This order expires in 2 hours.', tone: 'warning' },
      },
    ],
  },
  {
    id: 'order-system-messages',
    title: 'Order system messages',
    description: 'Order events in the conversation flow. Tone and icon are set per message, so status never relies on colour alone.',
    entries: [
      {
        ...stamp('g-order-notice-1', 'incoming', '14:50'),
        type: 'system-notice',
        payload: { text: 'Order #12 has been accepted.', tone: 'success', icon: 'check' },
      },
      {
        ...stamp('g-order-notice-2', 'incoming', '14:51'),
        type: 'system-notice',
        payload: { text: 'You have declined this request.', tone: 'danger', icon: 'x' },
      },
      {
        ...stamp('g-order-notice-3', 'incoming', '14:52'),
        type: 'system-notice',
        payload: { text: 'Order #12 has been expired.', tone: 'neutral', icon: 'clock' },
      },
      {
        ...stamp('g-order-notice-4', 'incoming', '14:53'),
        type: 'system-notice',
        payload: { text: 'Order #12 has been cancelled by seller.', tone: 'danger', icon: 'ban' },
      },
    ],
  },
];

const sent = (id: string, time: string) => ({ ...stamp(id, 'outgoing', time), deliveryStatus: 'read' as const });
const received = (id: string, time: string) => stamp(id, 'incoming', time);

/** The order journey twice over: once as the seller sees the chat, once as the customer does. */
const commerce: GallerySpecimen[] = [
  {
    id: 'seller-order-request',
    section: {
      title: 'Seller flow',
      description: 'The chat as the seller sees it. The customer’s cards arrive on the left.',
    },
    title: '1 · Order request received',
    description:
      'Single item, multiple items, and a proposed price. The card only offers Review Order, which opens the review sheet with Accept and Decline.',
    entries: [
      { ...received('g-s-req-1', '15:00'), type: 'order-request', payload: orderRequestSingleItem },
      { ...received('g-s-req-2', '15:02'), type: 'order-request', payload: orderRequestMultipleItems },
      { ...received('g-s-req-3', '15:04'), type: 'order-request', payload: orderRequestWithProposal },
    ],
  },
  {
    id: 'seller-order-confirmed',
    title: '2 · Order confirmed',
    description: 'After accepting: the price, when the customer wants pickup, and what happens next.',
    entries: [{ ...sent('g-s-conf-1', '15:10'), type: 'order-status', payload: orderConfirmedStatus }],
  },
  {
    id: 'seller-modify-order',
    title: '3 · Modify order',
    description: 'Modify Order opens the price editor. Once sent, the card waits on the customer.',
    entries: [
      { ...sent('g-s-mod-1', '15:16'), type: 'order-confirmation', payload: orderConfirmation },
      { ...sent('g-s-mod-2', '15:18'), type: 'order-confirmation', payload: orderConfirmationModified },
    ],
  },
  {
    id: 'seller-order-completed',
    title: '4 · Order delivered / picked up',
    description: 'The closing card, with the price and when it happened.',
    entries: [
      { ...sent('g-s-done-1', '15:30'), type: 'order-status', payload: orderDeliveredStatus },
      { ...sent('g-s-done-2', '15:32'), type: 'order-status', payload: orderPickedUpStatus },
    ],
  },
  {
    id: 'customer-order-request',
    section: {
      title: 'Customer flow',
      description: 'The same journey as the customer sees it. Their own cards sit on the right.',
    },
    title: '1 · Order request sent',
    description: 'Single item, multiple items, and a proposed price. Nothing to act on until the seller answers.',
    entries: [
      { ...sent('g-c-req-1', '15:00'), type: 'order-request', payload: asSentRequest(orderRequestSingleItem) },
      { ...sent('g-c-req-2', '15:02'), type: 'order-request', payload: asSentRequest(orderRequestMultipleItems) },
      { ...sent('g-c-req-3', '15:04'), type: 'order-request', payload: asSentRequest(orderRequestWithProposal) },
    ],
  },
  {
    id: 'customer-order-confirmed',
    title: '2 · Order confirmed',
    description: 'Pickup information from the seller: price, store, time, address and phone.',
    entries: [
      { ...received('g-c-conf-1', '15:10'), type: 'pickup-information', payload: pickupInformation },
      { ...sent('g-c-conf-2', '15:12'), type: 'order-confirmation', payload: orderConfirmationForCustomer },
    ],
  },
  {
    id: 'customer-order-modified',
    title: '3 · Seller modified the order',
    description: 'Review Offer opens the same review sheet, where the customer accepts or declines.',
    entries: [{ ...received('g-c-mod-1', '15:18'), type: 'offer-review', payload: offerModifiedBySeller }],
  },
  {
    id: 'customer-order-completed',
    title: '4 · Order delivered / picked up',
    entries: [
      { ...received('g-c-done-1', '15:30'), type: 'order-status', payload: orderDeliveredStatus },
      { ...received('g-c-done-2', '15:32'), type: 'pickup-information', payload: pickupCompleted },
    ],
  },
  {
    id: 'order-outcomes',
    section: { title: 'More commerce cards', description: 'Outcomes and the cards outside the main order journey.' },
    title: 'Order outcomes',
    description: 'Any commerce card can carry an outcome. Final outcomes replace the actions.',
    entries: [
      { ...sent('g-out-1', '16:00'), type: 'order-request', payload: orderRequestAccepted },
      { ...sent('g-out-2', '16:02'), type: 'order-request', payload: orderRequestDeclined },
      { ...sent('g-out-3', '16:04'), type: 'order-request', payload: orderRequestDeclinedByCustomer },
      { ...received('g-out-4', '16:12'), type: 'order-request', payload: orderRequestExpired },
      { ...sent('g-out-5', '16:18'), type: 'order-confirmation', payload: orderConfirmationCancelled },
    ],
  },
  {
    id: 'offer-review-message',
    title: 'OfferReviewMessage',
    entries: [
      { ...received('g-offer-1', '15:24'), type: 'offer-review', payload: offerReview },
      { ...received('g-conf-2', '15:36'), type: 'order-confirmation', payload: orderConfirmationViewOnly },
    ],
  },
  {
    id: 'order-status-message',
    title: 'OrderStatusMessage',
    entries: [{ ...received('g-status-2', '15:54'), type: 'order-status', payload: orderReadyStatus }],
  },
  {
    id: 'order-timeline-message',
    title: 'OrderTimelineMessage',
    description: 'Order progress as a stepper: completed stages are checked, the current one is ringed.',
    entries: [
      { ...received('g-timeline-1', '15:44'), type: 'order-timeline', payload: orderTimeline },
      { ...sent('g-timeline-2', '15:46'), type: 'order-timeline', payload: orderTimelineCompleted },
    ],
  },
  {
    id: 'product-message',
    title: 'ProductMessage',
    description: 'A product shared into the chat, with discount, stock and actions.',
    entries: [
      { ...sent('g-product-1', '15:47'), type: 'product', payload: productShare },
      { ...received('g-product-2', '15:47'), type: 'product', payload: productOutOfStock },
    ],
  },
];

/** Message-driven specimens. The `shared` category is rendered from components directly. */
export const GALLERY_SPECIMENS: Record<Exclude<GalleryCategory, ShowcaseCategory>, GallerySpecimen[]> = {
  text,
  media,
  files,
  interactive,
  system,
  commerce,
};

export function isMessageEntry(entry: SpecimenEntry): entry is ChatMessage {
  return !('kind' in entry);
}

/** Every message used by the gallery, for seeding local state. */
export const GALLERY_MESSAGES: ChatMessage[] = Object.values(GALLERY_SPECIMENS)
  .flat()
  .flatMap((specimen) => specimen.entries.filter(isMessageEntry));
