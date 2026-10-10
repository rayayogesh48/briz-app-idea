import type { Tone } from '../theme/theme';
import type { Money, Participant } from './messages';

/** Which side of a deal a person is on. Decides the wording and facts shown about them. */
export type UserRole = 'seller' | 'customer';

/** A headline number on a profile, e.g. "4.8" / "Rating". */
export interface UserStat {
  id: string;
  value: string;
  label: string;
}

export interface UserProfile {
  participant: Participant;
  role: UserRole;
  /** Presence line under the name, e.g. "Active now". */
  presence?: string;
  online?: boolean;
  /** Identity or business checked by the platform. */
  verified?: boolean;
  stats?: readonly UserStat[];
  phone?: string;
  /** Store address for a seller, delivery area for a customer. */
  location?: string;
  /** Opening hours. Sellers only. */
  hours?: string;
  memberSince?: string;
}

/** One order between the two people in the chat, as a row in the order list. */
export interface UserOrderSummary {
  orderId: string;
  /** Short status, e.g. "Ready for Pickup". */
  status: string;
  tone: Tone;
  date: string;
  itemCount: number;
  total: Money;
}

export type ReportReasonId = 'spam' | 'scam' | 'abusive' | 'fake-listing' | 'other';

export interface UserReport {
  reason: ReportReasonId;
  details?: string;
  /** The reporter also asked to block the user. */
  block: boolean;
}
