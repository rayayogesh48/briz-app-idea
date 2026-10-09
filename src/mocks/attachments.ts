import type { AttachmentOptionId } from '../components/chat/composer/attachmentOptions';
import type { MessageOfType, MessageType } from '../types/messages';
import { ARJUN, WAVEFORM, npr, photo } from './fixtures';

/** The type-specific half of a message: what a composer produces before the app stamps id, sender and time. */
export type MessageContent = {
  [T in MessageType]: Pick<MessageOfType<T>, 'type' | 'payload'>;
}[Exclude<MessageType, 'reply' | 'forwarded'>];

/**
 * Demo stand-in for a device picker: returns sample content for an attach-menu
 * option. `sequence` varies the photo so repeated sends differ, deterministically.
 */
export function createAttachmentContent(option: AttachmentOptionId, sequence: number): MessageContent {
  switch (option) {
    case 'photos':
      return {
        type: 'gallery',
        payload: {
          images: [1, 2, 3].map((index) => photo(`briz-pick-${sequence}-${index}`, 600, 600)),
        },
      };
    case 'camera':
      return { type: 'image', payload: { image: photo(`briz-camera-${sequence}`, 800, 600, 'Photo from camera') } };
    case 'document':
      return {
        type: 'file',
        payload: {
          kind: 'pdf',
          fileName: 'Warranty-card.pdf',
          extension: 'pdf',
          sizeBytes: 412_600,
          pageCount: 2,
          transferState: 'completed',
        },
      };
    case 'location':
      return {
        type: 'location',
        payload: {
          name: 'Downtown Electronics Store',
          address: 'Lazimpat Road, Kathmandu 44600',
          latitude: 27.7215,
          longitude: 85.3206,
        },
      };
    case 'contact':
      return { type: 'contact', payload: { name: ARJUN.name, phone: '+977 9801234567' } };
    case 'poll':
      return {
        type: 'poll',
        payload: {
          question: 'When would you like to collect your order?',
          closed: false,
          options: [
            { id: 'morning', label: 'Morning', votes: 0 },
            { id: 'afternoon', label: 'Afternoon', votes: 0 },
            { id: 'evening', label: 'Evening', votes: 0 },
          ],
        },
      };
    case 'payment':
      return {
        type: 'payment',
        payload: { amount: npr(4250), counterpartyName: 'Maya', status: 'requested', note: 'Order #12' },
      };
    case 'event':
      return {
        type: 'event',
        payload: {
          title: 'Order #12 pickup',
          startsAt: '2026-08-31T10:30:00',
          endsAt: '2026-08-31T11:00:00',
          location: 'Downtown Electronics, Lazimpat',
          status: 'scheduled',
        },
      };
  }
}

/** Sample voice note for a recording of the given length. The waveform is synthetic. */
export function createVoiceContent(durationSeconds: number): MessageContent {
  return { type: 'voice', payload: { durationSeconds, waveform: WAVEFORM } };
}
