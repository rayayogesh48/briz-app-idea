/**
 * The Refer & Earn data model and its reducer. Pure: no React, no clock of its
 * own (every action carries the time it happened at), so it is testable.
 */
import {
  REWARD_AMOUNT,
  getExpiresAt,
  shouldExpire,
  transitionReferral,
  transitionReward,
  type PayoutMethodKind,
  type ReferralEvent,
  type ReferralStage,
  type ReferralState,
  type RewardStatus,
} from './referralRules';

export type InviteChannel = 'whatsapp' | 'sms';

export interface StageEntry {
  stage: ReferralStage;
  at: string;
}

export interface Referral {
  id: string;
  referrerId: string;
  phone: string;
  sellerName?: string;
  shopName?: string;
  channel: InviteChannel;
  invitedAt: string;
  /** Last time the invitation or a reminder was sent. */
  lastSentAt: string;
  state: ReferralState;
  /** Completed stages with their timestamps, oldest first. */
  history: StageEntry[];
  /** When the referral ended (rejected / expired / not eligible). */
  endedAt?: string;
  /** Reason the user may see, for rejected / not eligible. */
  endReason?: string;
  /** Unique, trackable link token. */
  linkToken: string;
  /** Admin-only flag. */
  suspicious?: boolean;
  reminders: number;
}

export interface Reward {
  id: string;
  referralId: string;
  referrerId: string;
  amount: number;
  status: RewardStatus;
  earnedAt: string;
  processingAt?: string;
  paidAt?: string;
  payoutId?: string;
  cancelledAt?: string;
  cancelReason?: string;
}

export interface PayoutMethod {
  kind: PayoutMethodKind;
  accountHolder: string;
  /** PAN (Nepal tax ID, 9 digits), asked with each withdrawal. */
  pan?: string;
  accountNumber: string;
  bankName?: string;
  verified: boolean;
  savedAt: string;
}

export interface Payout {
  id: string;
  referrerId: string;
  rewardIds: string[];
  amount: number;
  method: PayoutMethod;
  /** processing = pending with Briz · paid = successful · rejected = returned to the balance, with remarks. */
  status: 'processing' | 'paid' | 'rejected';
  startedAt: string;
  rejectedAt?: string;
  /** Why Briz rejected it, shown to the referrer. */
  remarks?: string;
  paidAt?: string;
  /** Payment date entered by the admin (may differ from when it was recorded). */
  paymentDate?: string;
  transactionId?: string;
  markedBy?: string;
}

export interface Referrer {
  id: string;
  name: string;
  phone: string;
  code: string;
  method?: PayoutMethod;
}

export type NotificationKind =
  | 'installed'
  | 'registered'
  | 'verification'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'payout_sent'
  | 'payout_rejected';

export interface ReferralNotification {
  id: string;
  kind: NotificationKind;
  at: string;
  read: boolean;
  referralId?: string;
  payoutId?: string;
}

export interface ReferralData {
  /** The signed-in referrer. */
  meId: string;
  referrers: Referrer[];
  referrals: Referral[];
  rewards: Reward[];
  payouts: Payout[];
  /** When the signed-in user sent each invitation (new or resent), for the daily limit. */
  inviteLog: string[];
  /** Phone numbers that already belong to a Briz seller. */
  registeredSellerPhones: string[];
  /** Numbers linked to the signed-in user's other accounts. */
  linkedAccountPhones: string[];
  notifications: ReferralNotification[];
}

export type ReferralAction =
  | {
      type: 'INVITE';
      at: string;
      id: string;
      phone: string;
      channel: InviteChannel;
      sellerName?: string;
      shopName?: string;
    }
  | { type: 'RESEND'; at: string; referralId: string; channel: InviteChannel }
  | { type: 'REMIND'; at: string; referralId: string; channel: InviteChannel }
  | { type: 'REFERRAL_EVENT'; at: string; referralId: string; event: ReferralEvent }
  | { type: 'EXPIRE_DUE'; at: string }
  | { type: 'SAVE_METHOD'; at: string; referrerId: string; method: Omit<PayoutMethod, 'savedAt' | 'verified'> }
  /**
   * `amount` withdraws part of the balance (whole rewards, oldest first); omitted takes everything.
   * `details` are the payout details typed on the Withdraw form; without them the saved ones are used.
   */
  | { type: 'START_PAYOUT'; at: string; referrerIds: string[]; amount?: number; details?: Omit<PayoutMethod, 'savedAt' | 'verified'> }
  /** "Save information for next time" unticked: forget the saved payout details. */
  | { type: 'CLEAR_METHOD'; referrerId: string }
  | { type: 'REJECT_PAYOUT'; at: string; payoutId: string; remarks: string; admin: string }
  | {
      type: 'MARK_PAID';
      at: string;
      payoutId: string;
      transactionId: string;
      paymentDate: string;
      admin: string;
    }
  | { type: 'CANCEL_REWARD'; at: string; rewardId: string; reason: string }
  | { type: 'TOGGLE_SUSPICIOUS'; referralId: string }
  | { type: 'MARK_READ'; id: string }
  | { type: 'MARK_ALL_READ' }
  | { type: 'LOAD'; data: ReferralData };

const STAGE_NOTIFICATION: Partial<Record<ReferralState, NotificationKind>> = {
  app_installed: 'installed',
  registered: 'registered',
  verification: 'verification',
  approved: 'approved',
  rejected: 'rejected',
  expired: 'expired',
};

function notify(data: ReferralData, notification: Omit<ReferralNotification, 'id' | 'read'>): ReferralNotification[] {
  // Only the signed-in referrer's events become notifications in this app.
  return [{ ...notification, id: `n-${notification.kind}-${notification.at}-${data.notifications.length}`, read: false }, ...data.notifications];
}

function replace<T extends { id: string }>(list: T[], id: string, update: (item: T) => T): T[] {
  return list.map((item) => (item.id === id ? update(item) : item));
}

export function makeLinkToken(referrerCode: string, referralId: string): string {
  // Deterministic, unique per referral.
  let hash = 0;
  for (const char of `${referrerCode}:${referralId}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return `${referrerCode}-${hash.toString(36).toUpperCase().slice(0, 5)}`;
}

export function referralLink(token: string): string {
  return `https://briz.app/join/${token}`;
}

function applyReferralEvent(data: ReferralData, referralId: string, event: ReferralEvent, at: string): ReferralData {
  const referral = data.referrals.find((item) => item.id === referralId);
  if (!referral) return data;
  const next = transitionReferral(referral.state, event);
  if (!next) return data;

  const isStage = next !== 'rejected' && next !== 'expired' && next !== 'not_eligible';
  const updated: Referral = {
    ...referral,
    state: next,
    history: isStage ? [...referral.history, { stage: next, at }] : referral.history,
    endedAt: isStage ? referral.endedAt : at,
    endReason:
      event.type === 'REJECT'
        ? event.reason
        : event.type === 'MARK_NOT_ELIGIBLE'
          ? 'This number is already registered or was previously referred.'
          : referral.endReason,
  };

  let rewards = data.rewards;
  // The reward exists only once the store is approved.
  if (next === 'approved' && !rewards.some((reward) => reward.referralId === referralId)) {
    rewards = [
      ...rewards,
      {
        id: `rw-${referralId}`,
        referralId,
        referrerId: referral.referrerId,
        amount: REWARD_AMOUNT,
        status: 'earned',
        earnedAt: at,
      },
    ];
  }

  const kind = STAGE_NOTIFICATION[next];
  const notifications =
    kind && referral.referrerId === data.meId ? notify(data, { kind, at, referralId }) : data.notifications;

  return { ...data, referrals: replace(data.referrals, referralId, () => updated), rewards, notifications };
}

export function referralReducer(data: ReferralData, action: ReferralAction): ReferralData {
  switch (action.type) {
    case 'LOAD':
      return action.data;

    case 'INVITE': {
      const me = data.referrers.find((referrer) => referrer.id === data.meId);
      const referral: Referral = {
        id: action.id,
        referrerId: data.meId,
        phone: action.phone,
        sellerName: action.sellerName?.trim() || undefined,
        shopName: action.shopName?.trim() || undefined,
        channel: action.channel,
        invitedAt: action.at,
        lastSentAt: action.at,
        state: 'invited',
        history: [{ stage: 'invited', at: action.at }],
        linkToken: makeLinkToken(me?.code ?? 'BRIZ', action.id),
        reminders: 0,
      };
      return { ...data, referrals: [referral, ...data.referrals], inviteLog: [...data.inviteLog, action.at] };
    }

    case 'RESEND': {
      const referral = data.referrals.find((item) => item.id === action.referralId);
      if (!referral) return data;
      if (referral.state === 'expired') {
        // An expired referral is invited again as a new referral with a new 7-day window.
        return referralReducer(data, {
          type: 'INVITE',
          at: action.at,
          id: `${referral.id}-r${data.referrals.length}`,
          phone: referral.phone,
          channel: action.channel,
          sellerName: referral.sellerName,
          shopName: referral.shopName,
        });
      }
      if (referral.state !== 'invited' && referral.state !== 'app_installed' && referral.state !== 'registered') {
        return data;
      }
      return {
        ...data,
        referrals: replace(data.referrals, referral.id, (item) => ({ ...item, lastSentAt: action.at, channel: action.channel })),
        inviteLog: [...data.inviteLog, action.at],
      };
    }

    case 'REMIND':
      return {
        ...data,
        referrals: replace(data.referrals, action.referralId, (item) =>
          item.state === 'invited' || item.state === 'app_installed' || item.state === 'registered' || item.state === 'verification'
            ? { ...item, lastSentAt: action.at, reminders: item.reminders + 1, channel: action.channel }
            : item,
        ),
      };

    case 'REFERRAL_EVENT':
      return applyReferralEvent(data, action.referralId, action.event, action.at);

    case 'EXPIRE_DUE': {
      const now = new Date(action.at);
      return data.referrals
        .filter((referral) => shouldExpire(referral.state, referral.invitedAt, now))
        .reduce(
          (current, referral) => applyReferralEvent(current, referral.id, { type: 'EXPIRE' }, getExpiresAt(referral.invitedAt)),
          data,
        );
    }

    case 'SAVE_METHOD':
      return {
        ...data,
        referrers: replace(data.referrers, action.referrerId, (referrer) => ({
          ...referrer,
          // Saving runs the ownership check; the prototype treats a saved method as verified.
          method: { ...action.method, verified: true, savedAt: action.at },
        })),
      };

    case 'CLEAR_METHOD':
      return { ...data, referrers: replace(data.referrers, action.referrerId, ({ method: _forgotten, ...referrer }) => referrer) };

    case 'START_PAYOUT': {
      let next = data;
      for (const referrerId of action.referrerIds) {
        const referrer = next.referrers.find((item) => item.id === referrerId);
        const available = next.rewards
          .filter((reward) => reward.referrerId === referrerId && reward.status === 'earned')
          .sort((a, b) => a.earnedAt.localeCompare(b.earnedAt));
        // Oldest rewards first, until the requested amount is covered.
        const earned: typeof available = [];
        let covered = 0;
        for (const reward of available) {
          if (action.amount !== undefined && covered >= action.amount) break;
          earned.push(reward);
          covered += reward.amount;
        }
        const method = action.details ? { ...action.details, verified: true, savedAt: action.at } : referrer?.method;
        if (!method?.verified || earned.length === 0) continue;
        const payoutId = `po-${referrerId}-${next.payouts.length + 1}`;
        const rewardIds = earned.map((reward) => reward.id);
        next = {
          ...next,
          rewards: next.rewards.map((reward) =>
            rewardIds.includes(reward.id)
              ? {
                  ...reward,
                  status: transitionReward(reward.status, { type: 'START_PROCESSING' }) ?? reward.status,
                  processingAt: action.at,
                  payoutId,
                }
              : reward,
          ),
          payouts: [
            ...next.payouts,
            {
              id: payoutId,
              referrerId,
              rewardIds,
              amount: earned.reduce((sum, reward) => sum + reward.amount, 0),
              method,
              status: 'processing',
              startedAt: action.at,
            },
          ],
        };
      }
      return next;
    }

    case 'MARK_PAID': {
      const payout = data.payouts.find((item) => item.id === action.payoutId);
      if (!payout || payout.status !== 'processing' || !action.transactionId.trim()) return data;
      const next: ReferralData = {
        ...data,
        payouts: replace(data.payouts, payout.id, (item) => ({
          ...item,
          status: 'paid',
          paidAt: action.at,
          paymentDate: action.paymentDate,
          transactionId: action.transactionId.trim(),
          markedBy: action.admin,
        })),
        rewards: data.rewards.map((reward) =>
          reward.payoutId === payout.id
            ? { ...reward, status: transitionReward(reward.status, { type: 'MARK_PAID' }) ?? reward.status, paidAt: action.paymentDate }
            : reward,
        ),
      };
      return payout.referrerId === data.meId
        ? { ...next, notifications: notify(next, { kind: 'payout_sent', at: action.at, payoutId: payout.id }) }
        : next;
    }

    case 'REJECT_PAYOUT': {
      const payout = data.payouts.find((item) => item.id === action.payoutId);
      if (!payout || payout.status !== 'processing' || !action.remarks.trim()) return data;
      const next: ReferralData = {
        ...data,
        payouts: replace(data.payouts, payout.id, (item) => ({
          ...item,
          status: 'rejected',
          rejectedAt: action.at,
          remarks: action.remarks.trim(),
          markedBy: action.admin,
        })),
        // The money goes back to the balance: the rewards are earned again.
        rewards: data.rewards.map((reward) =>
          reward.payoutId === payout.id
            ? { ...reward, status: transitionReward(reward.status, { type: 'RETURN' }) ?? reward.status, payoutId: undefined, processingAt: undefined }
            : reward,
        ),
      };
      return payout.referrerId === data.meId
        ? { ...next, notifications: notify(next, { kind: 'payout_rejected', at: action.at, payoutId: payout.id }) }
        : next;
    }

    case 'CANCEL_REWARD':
      return {
        ...data,
        rewards: replace(data.rewards, action.rewardId, (reward) => {
          const status = transitionReward(reward.status, { type: 'CANCEL', reason: action.reason });
          return status ? { ...reward, status, cancelledAt: action.at, cancelReason: action.reason.trim() } : reward;
        }),
      };

    case 'TOGGLE_SUSPICIOUS':
      return {
        ...data,
        referrals: replace(data.referrals, action.referralId, (item) => ({ ...item, suspicious: !item.suspicious })),
      };

    case 'MARK_READ':
      return {
        ...data,
        notifications: data.notifications.map((item) => (item.id === action.id ? { ...item, read: true } : item)),
      };

    case 'MARK_ALL_READ':
      return { ...data, notifications: data.notifications.map((item) => ({ ...item, read: true })) };
  }
}

/** Display name for a referral: shop first, then seller, then the masked number. */
export function referralTitle(referral: Pick<Referral, 'shopName' | 'sellerName'>, fallback: string): string {
  return referral.shopName ?? referral.sellerName ?? fallback;
}
