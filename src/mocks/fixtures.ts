import type { ImageAsset, MessageDirection, Money, Participant } from '../types/messages';

/** Shared, deterministic building blocks for demo data. Nothing here is random. */

export const ME: Participant = { id: 'me', name: 'Downtown Electronics' };
export const MAYA: Participant = { id: 'maya', name: 'Maya Shrestha', avatarUri: 'https://i.pravatar.cc/120?img=47' };
export const ARJUN: Participant = { id: 'arjun', name: 'Arjun Karki' };

export const PARTICIPANTS: Record<string, Participant> = {
  [ME.id]: ME,
  [MAYA.id]: MAYA,
  [ARJUN.id]: ARJUN,
};

/** Picsum returns the same photo for a given seed, so previews are stable across reloads. */
export function photo(seed: string, width: number, height: number, alt?: string): ImageAsset {
  return { uri: `https://picsum.photos/seed/${seed}/${width}/${height}`, width, height, alt };
}

export const BROKEN_IMAGE: ImageAsset = {
  uri: 'https://picsum.photos/id/0/does-not-exist.jpg',
  width: 800,
  height: 600,
  alt: 'Unavailable photo',
};

export const EARTH_GIF: ImageAsset = {
  uri: 'https://upload.wikimedia.org/wikipedia/commons/2/2c/Rotating_earth_%28large%29.gif',
  width: 400,
  height: 400,
  alt: 'Rotating Earth',
};

export const PARTY_STICKER = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f389.svg';

export const npr = (amount: number): Money => ({ amount, currency: 'NPR' });

/** Synthetic voice-note envelope. */
export const WAVEFORM: number[] = Array.from({ length: 56 }, (_, index) =>
  Number((0.18 + 0.82 * Math.abs(Math.sin(index * 0.72) * Math.cos(index * 0.21))).toFixed(3)),
);

interface MessageStamp {
  id: string;
  senderId: string;
  direction: MessageDirection;
  createdAt: string;
}

/**
 * Common fields for a demo message. `time` is local `HH:mm` on the given day,
 * so the rendered timestamps don't depend on the device time zone.
 */
export function stamp(id: string, direction: MessageDirection, time: string, day = '2026-08-31'): MessageStamp {
  return {
    id,
    senderId: direction === 'outgoing' ? ME.id : MAYA.id,
    direction,
    createdAt: `${day}T${time}:00`,
  };
}
