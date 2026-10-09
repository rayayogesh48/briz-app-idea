import { advancePlayback, initialPlaybackState, nextPlaybackRate } from '../hooks/useSimulatedPlayback';
import type { ChatMessage } from '../types/messages';
import {
  formatDuration,
  formatFileSize,
  formatMoney,
  formatTime,
  getInitials,
  isEmojiOnly,
} from '../utils/format';
import { buildChatListItems } from '../utils/grouping';
import { fitMediaSize, resample } from '../utils/media';
import { computePopoverLayout } from '../utils/popoverLayout';

function text(id: string, direction: 'incoming' | 'outgoing', createdAt: string): ChatMessage {
  return {
    id,
    type: 'text',
    senderId: direction === 'incoming' ? 'maya' : 'me',
    direction,
    createdAt,
    payload: { text: id },
  };
}

describe('format', () => {
  it('formats money with a currency prefix and thousands separators', () => {
    expect(formatMoney({ amount: 4250, currency: 'NPR' })).toBe('Rs. 4,250');
    expect(formatMoney({ amount: 1234567.5, currency: 'USD' })).toBe('$1,234,567.50');
    expect(formatMoney({ amount: 99, currency: 'XYZ' })).toBe('XYZ 99');
    expect(formatMoney({ amount: -20, currency: 'NPR' })).toBe('-Rs. 20');
  });

  it('formats file sizes in human-readable units', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(842)).toBe('842 B');
    expect(formatFileSize(2_516_582)).toBe('2.4 MB');
    expect(formatFileSize(18_874_368)).toBe('18 MB');
  });

  it('formats durations', () => {
    expect(formatDuration(7)).toBe('0:07');
    expect(formatDuration(205)).toBe('3:25');
    expect(formatDuration(3723)).toBe('1:02:03');
  });

  it('formats local 24-hour timestamps', () => {
    expect(formatTime('2026-08-31T09:34:00')).toBe('09:34');
  });

  it('detects emoji-only text', () => {
    expect(isEmojiOnly('🎉')).toBe(true);
    expect(isEmojiOnly('👍 ❤️')).toBe(true);
    expect(isEmojiOnly('ok 👍')).toBe(false);
    expect(isEmojiOnly('🎉🎉🎉🎉')).toBe(false);
    expect(isEmojiOnly('')).toBe(false);
  });

  it('derives initials', () => {
    expect(getInitials('Maya Shrestha')).toBe('MS');
    expect(getInitials('briz')).toBe('B');
  });
});

describe('media', () => {
  it('fits media inside the available width while keeping the aspect ratio', () => {
    expect(fitMediaSize({ width: 800, height: 600 }, { maxWidth: 280 })).toEqual({ width: 280, height: 210 });
  });

  it('clamps very tall media to the maximum height', () => {
    expect(fitMediaSize({ width: 600, height: 2400 }, { maxWidth: 280, maxHeight: 320 }).height).toBe(320);
  });

  it('resamples to the requested number of buckets', () => {
    expect(resample([0, 1, 0, 1], 2)).toEqual([0.5, 0.5]);
    expect(resample([], 4)).toEqual([]);
  });
});

describe('buildChatListItems', () => {
  const messages = [
    text('a', 'incoming', '2026-08-30T17:00:00'),
    text('b', 'incoming', '2026-08-31T09:00:00'),
    text('c', 'incoming', '2026-08-31T09:01:00'),
    text('d', 'incoming', '2026-08-31T09:02:00'),
    text('e', 'outgoing', '2026-08-31T09:03:00'),
    text('f', 'outgoing', '2026-08-31T09:30:00'),
  ];

  it('inserts a date divider whenever the day changes', () => {
    const kinds = buildChatListItems(messages).map((item) => item.kind);
    expect(kinds.filter((kind) => kind === 'date-divider')).toHaveLength(2);
    expect(kinds[0]).toBe('date-divider');
  });

  it('assigns group positions by sender, direction and time gap', () => {
    const positions = Object.fromEntries(
      buildChatListItems(messages).flatMap((item) => (item.kind === 'message' ? [[item.id, item.groupPosition]] : [])),
    );
    expect(positions).toEqual({ a: 'single', b: 'first', c: 'middle', d: 'last', e: 'single', f: 'single' });
  });

  it('breaks a group at the unread divider', () => {
    const items = buildChatListItems(messages, { firstUnreadMessageId: 'c', unreadCount: 2 });
    const unreadIndex = items.findIndex((item) => item.kind === 'unread-divider');
    expect(items[unreadIndex]).toMatchObject({ count: 2 });
    expect(items[unreadIndex + 1]).toMatchObject({ id: 'c', groupPosition: 'first' });
    expect(items[unreadIndex - 1]).toMatchObject({ id: 'b', groupPosition: 'single' });
  });

  it('never groups system-style messages', () => {
    const call: ChatMessage = {
      id: 'call',
      type: 'call-event',
      senderId: 'maya',
      direction: 'incoming',
      createdAt: '2026-08-31T09:02:30',
      payload: { callType: 'voice', outcome: 'missed' },
    };
    const items = buildChatListItems([messages[2]!, call, messages[3]!]);
    expect(items.filter((item) => item.kind === 'message').map((item) => item.kind === 'message' && item.groupPosition)).toEqual([
      'single',
      'single',
      'single',
    ]);
  });
});

describe('simulated playback', () => {
  it('advances by elapsed time scaled by the rate', () => {
    const playing = { ...initialPlaybackState, isPlaying: true, rate: 2 as const };
    expect(advancePlayback(playing, 500, 10).positionSeconds).toBe(1);
  });

  it('does nothing while paused', () => {
    expect(advancePlayback(initialPlaybackState, 500, 10)).toBe(initialPlaybackState);
  });

  it('stops and rewinds at the end', () => {
    const nearEnd = { isPlaying: true, positionSeconds: 9.95, rate: 1 as const };
    expect(advancePlayback(nearEnd, 100, 10)).toEqual({ isPlaying: false, positionSeconds: 0, rate: 1 });
  });

  it('cycles through playback rates', () => {
    expect(nextPlaybackRate(1)).toBe(1.5);
    expect(nextPlaybackRate(1.5)).toBe(2);
    expect(nextPlaybackRate(2)).toBe(1);
  });
});

describe('computePopoverLayout', () => {
  const window = { width: 390, height: 800 };
  const base = { window, aboveHeight: 52, belowHeight: 184, gap: 8, margin: 12 };

  it('leaves the bubble where it was pressed when everything fits', () => {
    const layout = computePopoverLayout({ ...base, anchor: { x: 16, y: 300, width: 200, height: 40 } });
    expect(layout).toEqual({ previewTop: 300, previewHeight: 40, aboveTop: 240, belowTop: 348 });
  });

  it('slides up when the action list would run off the bottom', () => {
    const layout = computePopoverLayout({ ...base, anchor: { x: 16, y: 740, width: 200, height: 40 } });
    expect(layout.belowTop + base.belowHeight).toBeLessThanOrEqual(window.height - base.margin);
    expect(layout.previewTop).toBe(556);
  });

  it('slides down when the reaction bar would run off the top', () => {
    const layout = computePopoverLayout({
      ...base,
      insets: { top: 47, bottom: 34 },
      anchor: { x: 16, y: 10, width: 200, height: 40 },
    });
    expect(layout.aboveTop).toBe(47 + base.margin);
  });

  it('clips a bubble that is taller than the space between the bar and the list', () => {
    const layout = computePopoverLayout({ ...base, anchor: { x: 16, y: -200, width: 300, height: 1200 } });
    expect(layout.previewHeight).toBe(800 - 12 - 60 - 12 - 192);
    expect(layout.aboveTop).toBe(12);
    expect(layout.belowTop + base.belowHeight).toBe(window.height - base.margin);
  });
});
