/**
 * Refer & Earn business rules and the two state machines that drive the feature.
 *
 * The referral stage model (where a seller is in onboarding) and the reward /
 * payout model (where the money is) are deliberately separate types with
 * separate transition tables. Nothing in this file knows about React.
 */

// ---------------------------------------------------------------------------
// Program constants (spec §2)
// ---------------------------------------------------------------------------

export const REWARD_AMOUNT = 200;
export const PAYOUT_MINIMUM = 500;
export const TRACKING_DAYS = 7;
export const DAILY_INVITE_LIMIT = 5;
export const COUNTRY_CODE = '+977';

const DAY_MS = 86_400_000;

// ---------------------------------------------------------------------------
// Referral stage machine
// ---------------------------------------------------------------------------

/** The five referral stages, in order. These names are used everywhere. */
export const REFERRAL_STAGES = ['invited', 'app_installed', 'registered', 'verification', 'approved'] as const;
export type ReferralStage = (typeof REFERRAL_STAGES)[number];

/** Terminal states a referral can end in instead of Approved. */
export type ReferralEndState = 'rejected' | 'expired' | 'not_eligible';

/** Where a referral is right now: one of the five stages, or an end state. */
export type ReferralState = ReferralStage | ReferralEndState;

export type ReferralEvent =
  | { type: 'INSTALL' }
  | { type: 'REGISTER' }
  | { type: 'SUBMIT_DOCUMENTS' }
  | { type: 'APPROVE' }
  | { type: 'REJECT'; reason?: string }
  | { type: 'EXPIRE' }
  | { type: 'MARK_NOT_ELIGIBLE' };

export const STAGE_LABELS: Record<ReferralStage, string> = {
  invited: 'Invited',
  app_installed: 'App installed',
  registered: 'Registered',
  verification: 'Verification',
  approved: 'Approved',
};

export const END_STATE_LABELS: Record<ReferralEndState, string> = {
  rejected: 'Rejected',
  expired: 'Expired',
  not_eligible: 'Not eligible',
};

export function getReferralStateLabel(state: ReferralState): string {
  return isEndState(state) ? END_STATE_LABELS[state] : STAGE_LABELS[state];
}

export const STAGE_DESCRIPTIONS: Record<ReferralStage, string> = {
  invited: 'Invite sent.',
  app_installed: 'The seller installed Briz through your invitation.',
  registered: 'The seller created their Briz account.',
  verification: 'The seller submitted documents and their store is under review.',
  approved: "The seller's store was approved.",
};

/** "Next step" copy for the referral detail (spec §11). */
export const STAGE_NEXT_STEP: Record<ReferralStage, string> = {
  invited: 'Waiting for the seller to install Briz.',
  app_installed: 'Your seller has installed Briz. They need to register next.',
  registered: 'The seller has registered. They need to complete their store setup.',
  verification: 'The seller has submitted their documents. Briz is reviewing their store.',
  approved: "Congratulations! You've earned NPR 200.",
};

export function isEndState(state: ReferralState): state is ReferralEndState {
  return state === 'rejected' || state === 'expired' || state === 'not_eligible';
}

export function isStage(state: ReferralState): state is ReferralStage {
  return !isEndState(state);
}

/** Active = still moving through the stages (not approved, not ended). */
export function isActiveState(state: ReferralState): boolean {
  return isStage(state) && state !== 'approved';
}

export function stageIndex(stage: ReferralStage): number {
  return REFERRAL_STAGES.indexOf(stage);
}

const FORWARD: Partial<Record<ReferralEvent['type'], { from: ReferralStage; to: ReferralStage }>> = {
  INSTALL: { from: 'invited', to: 'app_installed' },
  REGISTER: { from: 'app_installed', to: 'registered' },
  SUBMIT_DOCUMENTS: { from: 'registered', to: 'verification' },
  APPROVE: { from: 'verification', to: 'approved' },
};

/**
 * Pure transition function. Returns the next state, or `null` when the event
 * is not allowed from `state`.
 *
 * - Stages only move forward, one at a time.
 * - Only a store under Verification can be Approved or Rejected.
 * - Only the seller's own steps (Invited → Registered) can expire; once
 *   documents are submitted, review time is on Briz, so tracking is locked.
 * - Not eligible applies to any active referral before approval.
 * - End states and Approved are terminal.
 */
export function transitionReferral(state: ReferralState, event: ReferralEvent): ReferralState | null {
  const forward = FORWARD[event.type];
  if (forward) return state === forward.from ? forward.to : null;
  switch (event.type) {
    case 'REJECT':
      return state === 'verification' ? 'rejected' : null;
    case 'EXPIRE':
      return canExpire(state) ? 'expired' : null;
    case 'MARK_NOT_ELIGIBLE':
      return isActiveState(state) ? 'not_eligible' : null;
    default:
      return null;
  }
}

/** The forward event that moves a stage on, for the demo controls. */
export function nextStageEvent(state: ReferralState): ReferralEvent | null {
  switch (state) {
    case 'invited':
      return { type: 'INSTALL' };
    case 'app_installed':
      return { type: 'REGISTER' };
    case 'registered':
      return { type: 'SUBMIT_DOCUMENTS' };
    case 'verification':
      return { type: 'APPROVE' };
    default:
      return null;
  }
}

/** Stages that the tracking window applies to. */
export function canExpire(state: ReferralState): boolean {
  return state === 'invited' || state === 'app_installed' || state === 'registered';
}

/** The reward is created only when a referral reaches Approved. */
export function earnsReward(state: ReferralState): boolean {
  return state === 'approved';
}

// ---------------------------------------------------------------------------
// Reward / payout machine — separate from referral stages
// ---------------------------------------------------------------------------

export type RewardStatus = 'earned' | 'processing' | 'paid' | 'cancelled';

export type RewardEvent = { type: 'START_PROCESSING' } | { type: 'MARK_PAID' } | { type: 'RETURN' } | { type: 'CANCEL'; reason: string };

export const REWARD_STATUS_LABELS: Record<RewardStatus, string> = {
  earned: 'Earned',
  processing: 'Processing',
  paid: 'Paid',
  cancelled: 'Cancelled',
};

export const REWARD_STATUS_COPY: Record<RewardStatus, string> = {
  earned: 'Your reward is earned and waiting for payout.',
  processing: 'Your payout is being processed by Briz.',
  paid: 'Your reward has been paid.',
  cancelled: 'Your reward has been cancelled.',
};

/**
 * Earned → Processing → Paid. Earned or Processing can be Cancelled by the
 * Briz team. Paid and Cancelled are terminal.
 */
export function transitionReward(status: RewardStatus, event: RewardEvent): RewardStatus | null {
  switch (event.type) {
    case 'START_PROCESSING':
      return status === 'earned' ? 'processing' : null;
    case 'MARK_PAID':
      return status === 'processing' ? 'paid' : null;
    // A rejected withdrawal puts its rewards back in the balance.
    case 'RETURN':
      return status === 'processing' ? 'earned' : null;
    case 'CANCEL':
      return (status === 'earned' || status === 'processing') && event.reason.trim().length > 0 ? 'cancelled' : null;
  }
}

export interface RewardLike {
  amount: number;
  status: RewardStatus;
}

export interface EarningsSummary {
  /** Earned and waiting for payout. */
  earned: number;
  processing: number;
  paid: number;
  cancelled: number;
  /** Everything approved and not cancelled. */
  lifetime: number;
  earnedCount: number;
}

export function summarizeEarnings(rewards: readonly RewardLike[]): EarningsSummary {
  const summary: EarningsSummary = { earned: 0, processing: 0, paid: 0, cancelled: 0, lifetime: 0, earnedCount: 0 };
  for (const reward of rewards) {
    summary[reward.status] += reward.amount;
    if (reward.status === 'earned') summary.earnedCount += 1;
    if (reward.status !== 'cancelled') summary.lifetime += reward.amount;
  }
  return summary;
}

export interface PayoutEligibility {
  eligible: boolean;
  balance: number;
  minimum: number;
  /** How much more is needed; 0 when eligible. */
  remaining: number;
  /** 0–1 for the progress bar. */
  progress: number;
}

/** Rewards accumulate until the Earned balance reaches the minimum. */
export function getPayoutEligibility(earnedBalance: number, minimum = PAYOUT_MINIMUM): PayoutEligibility {
  const eligible = earnedBalance >= minimum;
  return {
    eligible,
    balance: earnedBalance,
    minimum,
    remaining: eligible ? 0 : minimum - earnedBalance,
    progress: Math.min(1, Math.max(0, earnedBalance / minimum)),
  };
}

/** What stands between a referrer and a payout, for the admin queue. */
export type PayoutReadiness = 'ready' | 'below_minimum' | 'no_method';

export function getPayoutReadiness(earnedBalance: number, hasVerifiedMethod: boolean): PayoutReadiness {
  if (earnedBalance < PAYOUT_MINIMUM) return 'below_minimum';
  if (!hasVerifiedMethod) return 'no_method';
  return 'ready';
}

// ---------------------------------------------------------------------------
// Tracking window
// ---------------------------------------------------------------------------

export function getExpiresAt(invitedAt: string): string {
  return new Date(new Date(invitedAt).getTime() + TRACKING_DAYS * DAY_MS).toISOString();
}

/**
 * Days left in the tracking window, to the nearest day: a fresh invite reads
 * "7 days left", one sent 6 days 2 hours ago reads "1 day left". 0 in the final
 * half-day and once the window has passed.
 */
export function getDaysLeft(invitedAt: string, now: Date): number {
  const ms = new Date(getExpiresAt(invitedAt)).getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.round(ms / DAY_MS);
}

/** True when a referral should move to Expired at `now`. */
export function shouldExpire(state: ReferralState, invitedAt: string, now: Date): boolean {
  return canExpire(state) && now.getTime() >= new Date(getExpiresAt(invitedAt)).getTime();
}

/** Calm, contextual copy; `daysLeft` 0 on an active referral means its last day. */
export function getExpiryCopy(daysLeft: number): string {
  if (daysLeft <= 0) return 'Less than a day left';
  if (daysLeft === 1) return '1 day left';
  return `${daysLeft} days left`;
}

// ---------------------------------------------------------------------------
// Daily invite limit
// ---------------------------------------------------------------------------

function sameLocalDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function countInvitesToday(sentAt: readonly string[], now: Date): number {
  return sentAt.filter((iso) => sameLocalDay(new Date(iso), now)).length;
}

export interface DailyLimit {
  used: number;
  limit: number;
  remaining: number;
  reached: boolean;
}

export function getDailyLimit(sentAt: readonly string[], now: Date, limit = DAILY_INVITE_LIMIT): DailyLimit {
  const used = Math.min(limit, countInvitesToday(sentAt, now));
  return { used, limit, remaining: limit - used, reached: used >= limit };
}

// ---------------------------------------------------------------------------
// Phone numbers
// ---------------------------------------------------------------------------

/**
 * Normalises a Nepali mobile number to its 10 local digits (`98XXXXXXXX`).
 * Accepts spaces, dashes and a leading +977 / 977 / 0. Returns `null` when it
 * isn't a valid Nepal mobile number (96x/97x/98x).
 */
export function normalizeNepalMobile(input: string): string | null {
  let digits = input.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+977')) digits = digits.slice(4);
  else if (digits.startsWith('977') && digits.length === 13) digits = digits.slice(3);
  if (!/^\d+$/.test(digits)) return null;
  return /^9[678]\d{8}$/.test(digits) ? digits : null;
}

/** `+977 984•••••67` — enough to recognise, not enough to expose. */
export function maskPhone(local: string): string {
  if (local.length < 5) return `${COUNTRY_CODE} ${local}`;
  return `${COUNTRY_CODE} ${local.slice(0, 3)}${'•'.repeat(local.length - 5)}${local.slice(-2)}`;
}

/** `+977 984-1234567` for the user's own entries. */
export function formatPhone(local: string): string {
  return `${COUNTRY_CODE} ${local.slice(0, 3)}-${local.slice(3)}`;
}

// ---------------------------------------------------------------------------
// Invite eligibility (spec §2, §8)
// ---------------------------------------------------------------------------

export interface OwnReferralLike {
  id: string;
  phone: string;
  state: ReferralState;
}

export interface InviteCheckInput {
  rawPhone: string;
  selfPhone: string;
  /** The referrer's own referrals. */
  ownReferrals: readonly OwnReferralLike[];
  /** Numbers that already belong to a Briz seller. */
  registeredSellerPhones: ReadonlySet<string>;
  /** Numbers with an active or approved referral from another Briz user. */
  referredByOthersPhones: ReadonlySet<string>;
  /** Numbers linked to the referrer's own accounts (secondary / duplicate). */
  linkedAccountPhones?: ReadonlySet<string>;
  invitesSentToday: number;
}

export type InviteCheck =
  | { ok: true; phone: string; isReinvite: boolean }
  | { ok: false; reason: 'invalid_phone' }
  | { ok: false; reason: 'daily_limit' }
  | { ok: false; reason: 'self_referral'; phone: string }
  | { ok: false; reason: 'duplicate_account'; phone: string }
  | { ok: false; reason: 'already_invited'; phone: string; referralId: string }
  | { ok: false; reason: 'already_registered'; phone: string }
  | { ok: false; reason: 'referred_by_other'; phone: string };

/**
 * Checks whether an invitation may be sent. Order matters: the format comes
 * first, then the referrer's own identity, then their own referrals (so they
 * are pointed at the existing referral), then the program-wide rules.
 *
 * An Expired referral of the user's own may be re-invited; it starts a new
 * 7-day window.
 */
export function checkInvite(input: InviteCheckInput): InviteCheck {
  const phone = normalizeNepalMobile(input.rawPhone);
  if (!phone) return { ok: false, reason: 'invalid_phone' };
  if (phone === input.selfPhone) return { ok: false, reason: 'self_referral', phone };
  if (input.linkedAccountPhones?.has(phone)) return { ok: false, reason: 'duplicate_account', phone };

  const own = input.ownReferrals.filter((referral) => referral.phone === phone);
  const live = own.find((referral) => referral.state !== 'expired');
  if (live) {
    if (live.state === 'not_eligible') return { ok: false, reason: 'already_registered', phone };
    if (live.state === 'rejected') return { ok: false, reason: 'already_registered', phone };
    return { ok: false, reason: 'already_invited', phone, referralId: live.id };
  }
  if (input.registeredSellerPhones.has(phone)) return { ok: false, reason: 'already_registered', phone };
  if (input.referredByOthersPhones.has(phone)) return { ok: false, reason: 'referred_by_other', phone };
  if (input.invitesSentToday >= DAILY_INVITE_LIMIT) return { ok: false, reason: 'daily_limit' };
  return { ok: true, phone, isReinvite: own.length > 0 };
}

// ---------------------------------------------------------------------------
// Referral codes (spec §20)
// ---------------------------------------------------------------------------

export interface ReferralCodeLike {
  code: string;
  /** ISO time after which the code no longer applies. */
  expiresAt: string;
}

export type ReferralCodeCheck = { ok: true; code: string } | { ok: false; reason: 'empty' | 'invalid_or_expired' };

export function normalizeReferralCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, '');
}

/** One error for both unknown and expired codes, so nothing about the referrer leaks. */
export function checkReferralCode(
  input: string,
  known: readonly ReferralCodeLike[],
  now: Date,
): ReferralCodeCheck {
  const code = normalizeReferralCode(input);
  if (!code) return { ok: false, reason: 'empty' };
  const match = known.find((entry) => entry.code === code);
  if (!match || new Date(match.expiresAt).getTime() <= now.getTime()) {
    return { ok: false, reason: 'invalid_or_expired' };
  }
  return { ok: true, code };
}

// ---------------------------------------------------------------------------
// Payout method validation (spec §14)
// ---------------------------------------------------------------------------

export type PayoutMethodKind = 'esewa' | 'khalti' | 'bank';

export interface PayoutMethodDraft {
  kind: PayoutMethodKind;
  accountHolder: string;
  /** Wallet number (eSewa / Khalti) or bank account number. */
  accountNumber: string;
  bankName?: string;
  ownershipConfirmed: boolean;
}

export type PayoutMethodErrors = Partial<
  Record<'accountHolder' | 'accountNumber' | 'bankName' | 'ownershipConfirmed', string>
>;

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function validatePayoutMethod(draft: PayoutMethodDraft, profileName: string): PayoutMethodErrors {
  const errors: PayoutMethodErrors = {};
  const holder = draft.accountHolder.trim();
  if (!holder) errors.accountHolder = 'Enter the account holder name.';
  else if (normalizeName(holder) !== normalizeName(profileName)) {
    errors.accountHolder = `The account must be in your name (${profileName}).`;
  }

  if (draft.kind === 'bank') {
    if (!draft.bankName?.trim()) errors.bankName = 'Choose your bank.';
    const account = draft.accountNumber.replace(/\s/g, '');
    if (!account) errors.accountNumber = 'Enter your account number.';
    else if (!/^\d{8,20}$/.test(account)) errors.accountNumber = 'Account numbers have 8 to 20 digits.';
  } else {
    if (!draft.accountNumber.trim()) errors.accountNumber = 'Enter your wallet number.';
    else if (!normalizeNepalMobile(draft.accountNumber)) {
      errors.accountNumber = 'Enter the 10-digit mobile number linked to your wallet.';
    }
  }

  if (!draft.ownershipConfirmed) errors.ownershipConfirmed = 'Confirm that this account is in your name.';
  return errors;
}

/** Tax deducted at source on referral payouts (10%), shown before the user submits. */
export const TDS_RATE = 0.1;

/** What the referrer actually receives: gross amount, TDS deducted, net. */
export function getPayoutBreakdown(amount: number): { gross: number; tds: number; net: number } {
  const tds = Math.round(amount * TDS_RATE);
  return { gross: amount, tds, net: amount - tds };
}

/** Nepal PAN: 9 digits. Returns an error message, or undefined when valid. */
export function validatePan(value: string): string | undefined {
  const digits = value.replace(/\s/g, '');
  if (!digits) return 'Enter your PAN number.';
  if (!/^\d{9}$/.test(digits)) return 'PAN numbers have 9 digits.';
  return undefined;
}

/** `•••••6789` */
export function maskPan(value: string): string {
  const digits = value.replace(/\s/g, '');
  return digits.length <= 3 ? digits : `${'•'.repeat(digits.length - 3)}${digits.slice(-3)}`;
}

/** `••••••4567` */
export function maskAccount(value: string): string {
  const digits = value.replace(/\s/g, '');
  if (digits.length <= 4) return digits;
  return `${'•'.repeat(Math.min(6, digits.length - 4))}${digits.slice(-4)}`;
}

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

/** `NPR 1,200` — the program copy uses NPR throughout. */
export function formatNpr(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const grouped = Math.round(Math.abs(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}NPR ${grouped}`;
}

// ---------------------------------------------------------------------------
// The referrer's view: three milestones (spec stages kept underneath)
// ---------------------------------------------------------------------------

/**
 * What a referrer needs to know, and nothing more: did they join, were they
 * verified, what did I earn. The five tracked stages map onto three milestones:
 * Invited (invited, app installed) → Joined (registered, under review) → Verified (approved).
 */
export const SIMPLE_STEPS = ['invited', 'joined', 'verified'] as const;
export type SimpleStep = (typeof SIMPLE_STEPS)[number];

/** The referrer-facing status: a milestone, or why it stopped. */
export type SimpleStatus = SimpleStep | 'expired' | 'not_verified' | 'not_eligible';

export const SIMPLE_STATUS_LABELS: Record<SimpleStatus, string> = {
  invited: 'Invited',
  joined: 'Joined',
  verified: 'Verified',
  expired: 'Expired',
  not_verified: 'Not verified',
  not_eligible: 'Not eligible',
};

export function getSimpleStatus(state: ReferralState): SimpleStatus {
  switch (state) {
    case 'invited':
    case 'app_installed':
      return 'invited';
    case 'registered':
    case 'verification':
      return 'joined';
    case 'approved':
      return 'verified';
    case 'expired':
      return 'expired';
    case 'rejected':
      return 'not_verified';
    case 'not_eligible':
      return 'not_eligible';
  }
}

/** The milestone a referral last reached (for ended referrals, where it stopped). */
export function getSimpleStepReached(history: readonly { stage: ReferralStage }[]): SimpleStep {
  const last = history[history.length - 1]?.stage ?? 'invited';
  if (last === 'approved') return 'verified';
  if (last === 'registered' || last === 'verification') return 'joined';
  return 'invited';
}

/** When each milestone was reached: Joined = registered, Verified = approved. */
export function getSimpleStepDates(history: readonly { stage: ReferralStage; at: string }[]): Partial<Record<SimpleStep, string>> {
  const at = (stage: ReferralStage) => history.find((entry) => entry.stage === stage)?.at;
  return { invited: at('invited'), joined: at('registered'), verified: at('approved') };
}

/** Withdrawal status in the referrer's words. */
export const PAYOUT_STATUS_LABELS = { processing: 'Pending', paid: 'Successful', rejected: 'Rejected' } as const;

/**
 * Amounts a referrer can withdraw. Rewards are paid whole (NPR 200 each,
 * oldest first), so the choices are the running totals from the minimum up.
 * Up to three smaller amounts plus the full balance ("All"), which is the default.
 */
export function getWithdrawOptions(rewardAmounts: readonly number[], minimum = PAYOUT_MINIMUM): number[] {
  const totals: number[] = [];
  let sum = 0;
  for (const amount of rewardAmounts) {
    sum += amount;
    if (sum >= minimum) totals.push(sum);
  }
  if (totals.length <= 4) return totals;
  return [...totals.slice(0, 3), totals[totals.length - 1] as number];
}

/**
 * The line under the balance on the money cards. One payout at a time: while one
 * is pending, a balance that reaches the minimum waits for it to be paid.
 * `text` is undefined when there's nothing to add (the pending callout says it all).
 */
export function getBalanceCaption(available: number, pending: number | undefined, totalEarned: number): { text?: string; showProgress: boolean; waiting: boolean } {
  if (pending !== undefined) {
    if (available >= PAYOUT_MINIMUM) {
      return { text: `Ready · withdraw once your ${formatNpr(pending)} payout is paid`, showProgress: false, waiting: true };
    }
    if (available === 0) return { showProgress: false, waiting: false };
    return { text: `${formatNpr(PAYOUT_MINIMUM - available)} more to withdraw · minimum ${formatNpr(PAYOUT_MINIMUM)}`, showProgress: true, waiting: false };
  }
  if (available >= PAYOUT_MINIMUM) return { text: 'Ready to withdraw', showProgress: false, waiting: false };
  if (totalEarned === 0) return { text: `Earn ${formatNpr(REWARD_AMOUNT)} per approved store · withdraw from ${formatNpr(PAYOUT_MINIMUM)}`, showProgress: true, waiting: false };
  return { text: `${formatNpr(PAYOUT_MINIMUM - available)} more to withdraw · minimum ${formatNpr(PAYOUT_MINIMUM)}`, showProgress: true, waiting: false };
}

// ---------------------------------------------------------------------------
// Referral status vs reward status — two separate things, never merged.
// ---------------------------------------------------------------------------

/** What happened to the invited seller. */
export type ReferralStatus = 'invited' | 'joined' | 'under_review' | 'verified' | 'not_approved' | 'expired' | 'not_eligible';

export const REFERRAL_STATUS_LABELS: Record<ReferralStatus, string> = {
  invited: 'Invited',
  joined: 'Joined',
  under_review: 'Under review',
  verified: 'Verified',
  not_approved: 'Not approved',
  expired: 'Expired',
  not_eligible: 'Not eligible',
};

/** One short line per status, used on the list. */
export const REFERRAL_STATUS_LINES: Record<Exclude<ReferralStatus, 'verified'>, string> = {
  invited: 'Hasn’t joined Briz yet',
  joined: 'Seller has registered on Briz',
  under_review: 'Briz is reviewing their store',
  not_approved: 'Store verification was unsuccessful',
  expired: 'Didn’t join within 7 days',
  not_eligible: 'Already registered on Briz',
};

export function getReferralStatus(state: ReferralState): ReferralStatus {
  switch (state) {
    case 'invited':
    case 'app_installed':
      return 'invited';
    case 'registered':
      return 'joined';
    case 'verification':
      return 'under_review';
    case 'approved':
      return 'verified';
    case 'rejected':
      return 'not_approved';
    case 'expired':
      return 'expired';
    case 'not_eligible':
      return 'not_eligible';
  }
}

/** Where the NPR 200 stands for this referral. Earned is not paid. */
export type RewardOutcome = 'pending' | 'earned' | 'processing' | 'paid' | 'cancelled' | 'not_earned' | 'not_eligible';

export const REWARD_OUTCOME_LABELS: Record<RewardOutcome, string> = {
  pending: 'Pending',
  earned: 'Earned',
  processing: 'Processing',
  paid: 'Paid',
  cancelled: 'Cancelled',
  not_earned: 'Not earned',
  not_eligible: 'Not eligible',
};

export function getRewardOutcome(state: ReferralState, rewardStatus?: RewardStatus): RewardOutcome {
  if (state === 'approved') {
    if (rewardStatus === 'cancelled') return 'cancelled';
    if (rewardStatus === 'paid') return 'paid';
    if (rewardStatus === 'processing') return 'processing';
    return 'earned';
  }
  if (state === 'not_eligible') return 'not_eligible';
  if (state === 'rejected' || state === 'expired') return 'not_earned';
  return 'pending';
}
