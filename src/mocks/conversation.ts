import type { ChatMessage } from '../types/messages';
import {
  orderConfirmedStatus,
  orderReceipt,
  orderRequestWithProposal,
  orderTimeline,
  pickupInformation,
  productShare,
  ratingPrompt,
} from './commerce';
import { WAVEFORM, photo, stamp } from './fixtures';

const YESTERDAY = '2026-08-30';

/** A buyer–seller conversation that exercises most message types. Ordered oldest first. */
export const CONVERSATION: ChatMessage[] = [
  {
    ...stamp('c-1', 'incoming', '17:02', YESTERDAY),
    type: 'system-notice',
    payload: { text: 'Messages in this chat are end-to-end encrypted.', icon: 'lock' },
  },
  {
    ...stamp('c-2', 'incoming', '17:04', YESTERDAY),
    type: 'text',
    payload: { text: 'Hi! Do you have USB-C fast charging cables?' },
  },
  {
    ...stamp('c-3', 'incoming', '17:04', YESTERDAY),
    type: 'image',
    payload: { image: photo('briz-cable', 800, 600, 'Braided USB-C cable'), caption: 'Something like this one.' },
  },
  {
    ...stamp('c-4', 'outgoing', '17:09', YESTERDAY),
    deliveryStatus: 'read',
    type: 'text',
    payload: { text: 'Hello Maya! Yes, the 1.5 m braided cable is Rs. 350.' },
  },
  {
    ...stamp('c-5', 'outgoing', '17:09', YESTERDAY),
    deliveryStatus: 'read',
    type: 'link-preview',
    payload: {
      url: 'https://briz.app/p/usb-c-cable',
      title: 'USB-C to USB-C Fast Charging Cable 1.5m',
      description: '60W braided cable with a 12-month warranty.',
      domain: 'briz.app',
      thumbnailUri: photo('briz-cable-2', 600, 314).uri,
    },
    reactions: [{ emoji: '👍', count: 1 }],
  },
  { ...stamp('c-5b', 'outgoing', '17:12', YESTERDAY), deliveryStatus: 'read', type: 'product', payload: productShare },
  {
    ...stamp('c-6', 'incoming', '17:15', YESTERDAY),
    type: 'voice',
    payload: { durationSeconds: 14, waveform: WAVEFORM },
  },
  {
    ...stamp('c-7', 'incoming', '17:31', YESTERDAY),
    type: 'call-event',
    payload: { callType: 'voice', outcome: 'missed' },
  },
  {
    ...stamp('c-8', 'incoming', '09:20'),
    type: 'text',
    payload: { text: 'Good morning! I would like to order the cable and a 20W charger.' },
  },
  {
    ...stamp('c-9', 'incoming', '09:21'),
    type: 'text',
    payload: { text: 'Could you do Rs. 300 for the cable?' },
  },
  { ...stamp('c-10', 'incoming', '09:22'), type: 'order-request', payload: orderRequestWithProposal },
  {
    ...stamp('c-11', 'outgoing', '09:30'),
    deliveryStatus: 'read',
    type: 'reply',
    replyTo: { messageId: 'c-9', senderName: 'Maya Shrestha', preview: 'Could you do Rs. 300 for the cable?' },
    payload: { text: 'Rs. 300 works since you are taking the charger too.' },
    reactions: [{ emoji: '🙏', count: 1 }],
  },
  { ...stamp('c-12', 'outgoing', '09:34'), deliveryStatus: 'read', type: 'order-status', payload: orderConfirmedStatus },
  {
    ...stamp('c-13', 'outgoing', '09:35'),
    deliveryStatus: 'read',
    type: 'file',
    payload: {
      kind: 'pdf',
      fileName: 'Invoice-Order-12.pdf',
      extension: 'pdf',
      sizeBytes: 2_516_582,
      pageCount: 3,
      transferState: 'completed',
    },
  },
  {
    ...stamp('c-14', 'incoming', '09:41'),
    type: 'poll',
    payload: {
      question: 'Which pickup slot should I book?',
      closed: false,
      options: [
        { id: 'a', label: '10:30 – 11:00 AM', votes: 1 },
        { id: 'b', label: '1:00 – 1:30 PM', votes: 0 },
      ],
    },
  },
  {
    ...stamp('c-15', 'outgoing', '09:44'),
    deliveryStatus: 'delivered',
    type: 'location',
    payload: {
      name: 'Downtown Electronics Store',
      address: 'Lazimpat Road, Kathmandu 44600',
      latitude: 27.7215,
      longitude: 85.3206,
    },
  },
  { ...stamp('c-15b', 'outgoing', '09:46'), deliveryStatus: 'delivered', type: 'order-timeline', payload: orderTimeline },
  { ...stamp('c-16', 'incoming', '09:50'), type: 'pickup-information', payload: pickupInformation },
  { ...stamp('c-17', 'incoming', '09:52'), type: 'text', payload: { text: 'Perfect, see you at 10:30!' } },
  { ...stamp('c-18', 'incoming', '09:52'), type: 'text', payload: { text: '🎉' } },
  { ...stamp('c-19', 'outgoing', '10:45'), deliveryStatus: 'read', type: 'order-receipt', payload: orderReceipt },
  { ...stamp('c-20', 'incoming', '10:50'), type: 'rating-prompt', payload: ratingPrompt },
];

/** First message the seller has not read yet. */
export const FIRST_UNREAD_MESSAGE_ID = 'c-16';
export const UNREAD_COUNT = 3;

/** One-tap replies offered above the composer. */
export const QUICK_REPLIES: readonly string[] = [
  'Yes, it’s in stock.',
  'Your order is ready for pickup.',
  'We’re open until 7 PM.',
  'Let me check and get back to you.',
];

/** What the simulated customer answers, in order, repeating. */
export const SIMULATED_REPLIES: readonly string[] = ['Got it, thank you!', 'Sounds good 👍', 'Okay, see you soon.'];

/** Older messages prepended when the user scrolls to top to exercise pagination. */
export const OLDER_MESSAGES: readonly ChatMessage[] = [
  {
    ...stamp('c-old-1', 'incoming', '14:20', '2026-08-29'),
    type: 'text',
    payload: { text: 'Hello, are you located near the Narayanhiti museum gate?' },
  },
  {
    ...stamp('c-old-2', 'outgoing', '14:25', '2026-08-29'),
    deliveryStatus: 'read',
    type: 'text',
    payload: { text: 'Yes, exactly! Just 200m north on the main road.' },
  },
  {
    ...stamp('c-old-3', 'incoming', '14:26', '2026-08-29'),
    type: 'text',
    payload: { text: 'Great, thanks for confirming! I will visit soon.' },
  },
];
