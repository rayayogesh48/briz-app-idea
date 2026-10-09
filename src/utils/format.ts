import type { Money } from '../types/messages';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** `09:34` — 24-hour local time, matching the Figma timestamp. */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** `10:30 AM` */
export function formatTime12h(iso: string): string {
  const date = new Date(iso);
  const hours = date.getHours();
  return `${hours % 12 === 0 ? 12 : hours % 12}:${pad(date.getMinutes())} ${hours < 12 ? 'AM' : 'PM'}`;
}

/**
 * Chat-list timestamp: `11.14 am` today, `Yesterday`, or `Aug 30` (with the
 * year when it differs from `now`).
 */
export function formatConversationTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (dayDiff === 0) {
    const hours = date.getHours();
    return `${hours % 12 === 0 ? 12 : hours % 12}.${pad(date.getMinutes())} ${hours < 12 ? 'am' : 'pm'}`;
  }
  if (dayDiff === 1) return 'Yesterday';
  const base = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return date.getFullYear() === now.getFullYear() ? base : `${base}, ${date.getFullYear()}`;
}

/** `Today`, `Yesterday`, or `Mon, Aug 31` (with the year when it differs from `now`). */
export function formatDayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (dayDiff === 0) return 'Today';
  if (dayDiff === 1) return 'Yesterday';
  const base = `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return date.getFullYear() === now.getFullYear() ? base : `${base}, ${date.getFullYear()}`;
}

/** `Aug 31 · 10:30 – 11:00 AM` style range for events. */
export function formatEventRange(startsAt: string, endsAt?: string): string {
  const start = new Date(startsAt);
  const day = `${WEEKDAYS[start.getDay()]}, ${MONTHS[start.getMonth()]} ${start.getDate()}`;
  const from = formatTime12h(startsAt);
  return endsAt ? `${day} · ${from} – ${formatTime12h(endsAt)}` : `${day} · ${from}`;
}

export function getMonthAbbreviation(iso: string): string {
  return MONTHS[new Date(iso).getMonth()] ?? '';
}

/** `0:07`, `3:25`, `1:02:03` */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = pad(seconds % 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`;
}

const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

/** `842 B`, `2.4 MB`, `12 GB` */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), FILE_SIZE_UNITS.length - 1);
  const value = bytes / 1024 ** exponent;
  const rounded = exponent === 0 || value >= 10 ? Math.round(value).toString() : value.toFixed(1);
  return `${rounded} ${FILE_SIZE_UNITS[exponent]}`;
}

function groupThousands(value: number): string {
  const [whole = '0', fraction] = Math.abs(value).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction && fraction !== '00' ? `${grouped}.${fraction}` : grouped;
}

const CURRENCY_PREFIXES: Record<string, string> = {
  NPR: 'Rs. ',
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

/** Formats money for display. Receives the raw value so apps can localise freely. */
export type MoneyFormatter = (money: Money) => string;

/** `Rs. 4,250` — default formatter; unknown currencies fall back to `CODE 1,234`. */
export const formatMoney: MoneyFormatter = ({ amount, currency }) => {
  const prefix = CURRENCY_PREFIXES[currency] ?? `${currency} `;
  return `${amount < 0 ? '-' : ''}${prefix}${groupThousands(amount)}`;
};

/** `JD` for "Jane Doe"; a single letter for one-word names. */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|‍|️|\s)+$/u;

/** True when `text` is one to three emoji and nothing else. */
export function isEmojiOnly(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || !EMOJI_ONLY.test(trimmed)) return false;
  const count = trimmed.match(/\p{Extended_Pictographic}/gu)?.length ?? 0;
  return count >= 1 && count <= 3;
}
