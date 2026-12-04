import { DEMO_NOW, ME_ID, SAMPLE_DATA, buildPreset, getKnownCodes } from '../mocks/referral';
import { referralReducer, type ReferralData } from '../utils/referralModel';
import {
  DAILY_INVITE_LIMIT,
  PAYOUT_MINIMUM,
  REWARD_AMOUNT,
  checkInvite,
  checkReferralCode,
  getDailyLimit,
  getDaysLeft,
  getExpiresAt,
  getPayoutEligibility,
  getPayoutReadiness,
  getSimpleStatus,
  getSimpleStepDates,
  getSimpleStepReached,
  getPayoutBreakdown,
  getBalanceCaption,
  getWithdrawOptions,
  maskPan,
  validatePan,
  maskPhone,
  normalizeNepalMobile,
  shouldExpire,
  summarizeEarnings,
  transitionReferral,
  transitionReward,
  validatePayoutMethod,
  type InviteCheckInput,
} from '../utils/referralRules';

const NOW = new Date(DEMO_NOW);
const iso = (day: number, hour = 10) => new Date(2026, 9, day, hour).toISOString();

const mine = (data: ReferralData) => data.rewards.filter((reward) => reward.referrerId === ME_ID);

describe('referral stage machine', () => {
  it('moves forward one stage at a time and never skips', () => {
    expect(transitionReferral('invited', { type: 'INSTALL' })).toBe('app_installed');
    expect(transitionReferral('app_installed', { type: 'REGISTER' })).toBe('registered');
    expect(transitionReferral('registered', { type: 'SUBMIT_DOCUMENTS' })).toBe('verification');
    expect(transitionReferral('verification', { type: 'APPROVE' })).toBe('approved');
    expect(transitionReferral('invited', { type: 'REGISTER' })).toBeNull();
    expect(transitionReferral('registered', { type: 'APPROVE' })).toBeNull();
  });

  it('only rejects stores under verification', () => {
    expect(transitionReferral('verification', { type: 'REJECT' })).toBe('rejected');
    expect(transitionReferral('registered', { type: 'REJECT' })).toBeNull();
  });

  it('treats approved and end states as terminal', () => {
    for (const state of ['approved', 'rejected', 'expired', 'not_eligible'] as const) {
      expect(transitionReferral(state, { type: 'EXPIRE' })).toBeNull();
      expect(transitionReferral(state, { type: 'MARK_NOT_ELIGIBLE' })).toBeNull();
      expect(transitionReferral(state, { type: 'INSTALL' })).toBeNull();
    }
  });
});

describe('7-day tracking window', () => {
  const invitedAt = iso(20, 9);

  it('ends exactly 7 days after the invitation', () => {
    expect(getExpiresAt(invitedAt)).toBe(iso(27, 9));
    expect(getDaysLeft(invitedAt, new Date(iso(21, 9)))).toBe(6);
    expect(getDaysLeft(invitedAt, new Date(iso(27, 9)))).toBe(0);
  });

  it("expires only the seller's own steps, not stores already under review", () => {
    const after = new Date(iso(27, 9));
    expect(shouldExpire('invited', invitedAt, after)).toBe(true);
    expect(shouldExpire('registered', invitedAt, after)).toBe(true);
    expect(shouldExpire('verification', invitedAt, after)).toBe(false);
    expect(shouldExpire('approved', invitedAt, after)).toBe(false);
    expect(shouldExpire('invited', invitedAt, new Date(iso(26, 9)))).toBe(false);
  });

  it('expires due referrals through the reducer and notifies the referrer', () => {
    const later = new Date(2026, 10, 5).toISOString();
    const next = referralReducer(SAMPLE_DATA, { type: 'EXPIRE_DUE', at: later });
    expect(next.referrals.find((r) => r.id === 'ref-mina')?.state).toBe('expired');
    expect(next.referrals.find((r) => r.id === 'ref-ram')?.state).toBe('verification');
    expect(next.notifications.some((n) => n.kind === 'expired' && n.referralId === 'ref-mina')).toBe(true);
  });
});

describe('daily invite limit', () => {
  it('counts only invitations sent today', () => {
    const log = [iso(27), iso(28, 8), iso(28, 9)];
    expect(getDailyLimit(log, NOW)).toEqual({ used: 2, limit: 5, remaining: 3, reached: false });
  });

  it('blocks the sixth invitation of the day', () => {
    const data = buildPreset('limit');
    expect(getDailyLimit(data.inviteLog, NOW).reached).toBe(true);
    const result = checkInvite(baseInput({ rawPhone: '9812345670', invitesSentToday: DAILY_INVITE_LIMIT }));
    expect(result).toEqual({ ok: false, reason: 'daily_limit' });
  });
});

function baseInput(overrides: Partial<InviteCheckInput>): InviteCheckInput {
  return {
    rawPhone: '',
    selfPhone: '9841000001',
    ownReferrals: SAMPLE_DATA.referrals.filter((r) => r.referrerId === ME_ID),
    registeredSellerPhones: new Set(SAMPLE_DATA.registeredSellerPhones),
    referredByOthersPhones: new Set(['9849111222']),
    linkedAccountPhones: new Set(SAMPLE_DATA.linkedAccountPhones),
    invitesSentToday: 0,
    ...overrides,
  };
}

describe('invite eligibility', () => {
  it('validates and normalises Nepali mobile numbers', () => {
    expect(normalizeNepalMobile('+977 981-234-5670')).toBe('9812345670');
    expect(normalizeNepalMobile('9771234')).toBeNull();
    expect(normalizeNepalMobile('12345')).toBeNull();
    expect(checkInvite(baseInput({ rawPhone: '12345' }))).toEqual({ ok: false, reason: 'invalid_phone' });
  });

  it('accepts a new seller', () => {
    expect(checkInvite(baseInput({ rawPhone: '9812345670' }))).toEqual({ ok: true, phone: '9812345670', isReinvite: false });
  });

  it('rejects self-referrals and duplicate accounts', () => {
    expect(checkInvite(baseInput({ rawPhone: '9841000001' }))).toMatchObject({ ok: false, reason: 'self_referral' });
    expect(checkInvite(baseInput({ rawPhone: '9841000002' }))).toMatchObject({ ok: false, reason: 'duplicate_account' });
  });

  it('points to the existing referral when the user already invited the number', () => {
    expect(checkInvite(baseInput({ rawPhone: '9841234567' }))).toEqual({
      ok: false,
      reason: 'already_invited',
      phone: '9841234567',
      referralId: 'ref-ram',
    });
  });

  it('excludes existing sellers and numbers referred by someone else', () => {
    expect(checkInvite(baseInput({ rawPhone: '9851999888' }))).toMatchObject({ reason: 'already_registered' });
    // An approved referral's seller is now a Briz seller.
    expect(checkInvite(baseInput({ rawPhone: '9856011223' }))).toMatchObject({ reason: 'already_registered' });
    expect(checkInvite(baseInput({ rawPhone: '9849111222' }))).toMatchObject({ reason: 'referred_by_other' });
  });

  it('lets the user invite an expired referral again', () => {
    expect(checkInvite(baseInput({ rawPhone: '9845678901' }))).toEqual({ ok: true, phone: '9845678901', isReinvite: true });
  });

  it('masks phone numbers', () => {
    expect(maskPhone('9841234567')).toBe('+977 984•••••67');
  });
});

describe('rewards', () => {
  it('creates a reward only when the referral is approved', () => {
    let data = SAMPLE_DATA;
    const step = (type: 'INSTALL' | 'REGISTER' | 'SUBMIT_DOCUMENTS' | 'APPROVE') => {
      data = referralReducer(data, { type: 'REFERRAL_EVENT', at: iso(28, 11), referralId: 'ref-sita', event: { type } });
      return data.rewards.find((reward) => reward.referralId === 'ref-sita');
    };
    expect(step('REGISTER')).toBeUndefined();
    expect(step('SUBMIT_DOCUMENTS')).toBeUndefined();
    expect(step('APPROVE')).toMatchObject({ amount: REWARD_AMOUNT, status: 'earned' });
  });

  it('gives nothing for a rejected store', () => {
    const next = referralReducer(SAMPLE_DATA, {
      type: 'REFERRAL_EVENT',
      at: iso(28, 11),
      referralId: 'ref-ram',
      event: { type: 'REJECT', reason: 'Business documents could not be verified.' },
    });
    expect(next.referrals.find((r) => r.id === 'ref-ram')).toMatchObject({ state: 'rejected', endReason: 'Business documents could not be verified.' });
    expect(next.rewards.some((reward) => reward.referralId === 'ref-ram')).toBe(false);
  });

  it('matches the sample totals: NPR 600 earned, 400 waiting, 200 paid', () => {
    const summary = summarizeEarnings(mine(SAMPLE_DATA));
    expect(summary).toMatchObject({ lifetime: 600, earned: 400, processing: 0, paid: 200 });
  });

  it('keeps the payout status machine separate: Earned → Processing → Paid, or Cancelled', () => {
    expect(transitionReward('earned', { type: 'START_PROCESSING' })).toBe('processing');
    expect(transitionReward('processing', { type: 'MARK_PAID' })).toBe('paid');
    expect(transitionReward('earned', { type: 'MARK_PAID' })).toBeNull();
    expect(transitionReward('paid', { type: 'CANCEL', reason: 'Fraud' })).toBeNull();
    expect(transitionReward('earned', { type: 'CANCEL', reason: ' ' })).toBeNull();
    expect(transitionReward('earned', { type: 'CANCEL', reason: 'Duplicate account' })).toBe('cancelled');
  });
});

describe('NPR 500 payout threshold', () => {
  it('reports how far the balance is from the minimum', () => {
    expect(getPayoutEligibility(400)).toEqual({ eligible: false, balance: 400, minimum: PAYOUT_MINIMUM, remaining: 100, progress: 0.8 });
    expect(getPayoutEligibility(500).eligible).toBe(true);
    expect(getPayoutEligibility(600)).toMatchObject({ eligible: true, remaining: 0, progress: 1 });
  });

  it('needs both the minimum and a verified payout method before a payout starts', () => {
    expect(getPayoutReadiness(400, true)).toBe('below_minimum');
    expect(getPayoutReadiness(600, false)).toBe('no_method');
    expect(getPayoutReadiness(600, true)).toBe('ready');

    const eligible = buildPreset('eligible');
    expect(summarizeEarnings(mine(eligible)).earned).toBe(600);
    // No payout method yet: starting a payout does nothing.
    expect(referralReducer(eligible, { type: 'START_PAYOUT', at: iso(28, 12), referrerIds: [ME_ID] })).toBe(eligible);
  });

  it('runs the payout to Paid with a transaction reference', () => {
    const processing = buildPreset('processing');
    expect(summarizeEarnings(mine(processing))).toMatchObject({ earned: 0, processing: 600, paid: 200 });
    const paid = buildPreset('paid');
    expect(summarizeEarnings(mine(paid))).toMatchObject({ earned: 0, processing: 0, paid: 800 });
    const payout = paid.payouts.find((item) => item.referrerId === ME_ID && item.transactionId === 'ESW-7F3K9Q2M');
    expect(payout).toMatchObject({ status: 'paid', amount: 600, markedBy: 'Pooja (Briz Ops)' });
    expect(paid.notifications[0]?.kind).toBe('payout_sent');
  });
});

describe('payout method', () => {
  it('requires every field, a valid number and an account in the referrer name', () => {
    const errors = validatePayoutMethod({ kind: 'esewa', accountHolder: '', accountNumber: '123', ownershipConfirmed: false }, 'Ram Thapa');
    expect(Object.keys(errors).sort()).toEqual(['accountHolder', 'accountNumber', 'ownershipConfirmed']);
    expect(
      validatePayoutMethod({ kind: 'khalti', accountHolder: 'Shyam Thapa', accountNumber: '9841000001', ownershipConfirmed: true }, 'Ram Thapa')
        .accountHolder,
    ).toMatch('must be in your name');
    expect(
      validatePayoutMethod({ kind: 'bank', bankName: 'Nabil Bank', accountHolder: 'ram  thapa', accountNumber: '0191001750452', ownershipConfirmed: true }, 'Ram Thapa'),
    ).toEqual({});
  });
});

describe('referral code fallback', () => {
  it('applies a known code and gives one generic error otherwise', () => {
    const known = getKnownCodes(SAMPLE_DATA);
    expect(checkReferralCode(' ramt24 ', known, NOW)).toEqual({ ok: true, code: 'RAMT24' });
    expect(checkReferralCode('NOPE99', known, NOW)).toEqual({ ok: false, reason: 'invalid_or_expired' });
    expect(checkReferralCode('', known, NOW)).toEqual({ ok: false, reason: 'empty' });
  });
});

describe("referrer's three-milestone view", () => {
  it('maps the five tracked stages onto Invited → Joined → Verified', () => {
    expect(getSimpleStatus('invited')).toBe('invited');
    expect(getSimpleStatus('app_installed')).toBe('invited');
    expect(getSimpleStatus('registered')).toBe('joined');
    expect(getSimpleStatus('verification')).toBe('joined');
    expect(getSimpleStatus('approved')).toBe('verified');
    expect(getSimpleStatus('rejected')).toBe('not_verified');
    expect(getSimpleStatus('expired')).toBe('expired');
    expect(getSimpleStatus('not_eligible')).toBe('not_eligible');
  });

  it('dates Joined at registration and Verified at approval', () => {
    const history = [
      { stage: 'invited' as const, at: iso(20) },
      { stage: 'app_installed' as const, at: iso(21) },
      { stage: 'registered' as const, at: iso(22) },
    ];
    expect(getSimpleStepReached(history)).toBe('joined');
    expect(getSimpleStepDates(history)).toEqual({ invited: iso(20), joined: iso(22), verified: undefined });
    expect(getSimpleStepReached(history.slice(0, 2))).toBe('invited');
  });
});

describe('withdrawals', () => {
  it('waits for a pending payout before the next one (one at a time)', () => {
    expect(getBalanceCaption(600, 800, 1600)).toMatchObject({ text: 'Ready · withdraw once your NPR 800 payout is paid', waiting: true, showProgress: false });
    expect(getBalanceCaption(0, 800, 1000).text).toBeUndefined();
    expect(getBalanceCaption(400, 600, 1000)).toMatchObject({ text: 'NPR 100 more to withdraw · minimum NPR 500', showProgress: true });
    expect(getBalanceCaption(600, undefined, 600).text).toBe('Ready to withdraw');
  });

  it('deducts 10% TDS before the payout', () => {
    expect(getPayoutBreakdown(600)).toEqual({ gross: 600, tds: 60, net: 540 });
    expect(getPayoutBreakdown(1000)).toEqual({ gross: 1000, tds: 100, net: 900 });
  });

  it('checks the PAN: 9 digits', () => {
    expect(validatePan('')).toBe('Enter your PAN number.');
    expect(validatePan('12345')).toBe('PAN numbers have 9 digits.');
    expect(validatePan('301234567')).toBeUndefined();
    expect(maskPan('301234567')).toBe('••••••567');
  });

  it('offers whole-reward amounts from the minimum up, plus everything', () => {
    expect(getWithdrawOptions([200, 200])).toEqual([]);
    expect(getWithdrawOptions([200, 200, 200])).toEqual([600]);
    expect(getWithdrawOptions([200, 200, 200, 200, 200])).toEqual([600, 800, 1000]);
    // Long balances: three quick amounts and "All".
    expect(getWithdrawOptions(Array(10).fill(200))).toEqual([600, 800, 1000, 2000]);
  });

  it('withdraws part of the balance, oldest rewards first', () => {
    const ready = referralReducer(buildPreset('eligible'), {
      type: 'SAVE_METHOD',
      at: iso(28, 11),
      referrerId: ME_ID,
      method: { kind: 'esewa', accountHolder: 'Ram Thapa', accountNumber: '9841000001' },
    });
    const next = referralReducer(ready, { type: 'START_PAYOUT', at: iso(28, 12), referrerIds: [ME_ID], amount: 400 });
    const payout = next.payouts[next.payouts.length - 1];
    expect(payout).toMatchObject({ amount: 400, status: 'processing' });
    expect(summarizeEarnings(mine(next))).toMatchObject({ earned: 200, processing: 400 });
  });

  it('rejects with remarks and returns the money to the balance', () => {
    const processing = buildPreset('processing');
    const payout = processing.payouts.find((item) => item.referrerId === ME_ID && item.status === 'processing');
    if (!payout) throw new Error('expected a pending payout');
    expect(referralReducer(processing, { type: 'REJECT_PAYOUT', at: iso(28, 13), payoutId: payout.id, remarks: '  ', admin: 'Ops' })).toBe(processing);
    const rejected = referralReducer(processing, { type: 'REJECT_PAYOUT', at: iso(28, 13), payoutId: payout.id, remarks: 'Name mismatch', admin: 'Ops' });
    expect(rejected.payouts.find((item) => item.id === payout.id)).toMatchObject({ status: 'rejected', remarks: 'Name mismatch' });
    expect(summarizeEarnings(mine(rejected))).toMatchObject({ earned: 600, processing: 0 });
    expect(rejected.notifications[0]?.kind).toBe('payout_rejected');
  });
});
