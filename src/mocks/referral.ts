import {
  makeLinkToken,
  referralReducer,
  type Payout,
  type Referral,
  type ReferralData,
  type ReferralNotification,
  type Referrer,
  type Reward,
  type StageEntry,
} from '../utils/referralModel';
import { REFERRAL_STAGES, type ReferralStage, type ReferralState } from '../utils/referralRules';

/**
 * Refer & Earn demo data (spec §25), consistent across every screen.
 *
 * Reconciliation: the spec lists five referrals with only Hari Electronics
 * approved, but also "3 approved referrals, NPR 600 earned". Two earlier
 * approved referrals — Gita Bakery (paid) and Bishnu Hardware (earned) — make
 * the numbers add up: NPR 600 earned in total, NPR 400 awaiting payout, NPR 200 paid.
 */

/** The prototype's fixed "today": Wed, Oct 28 2026, 10:30 local time. */
export const DEMO_NOW = new Date(2026, 9, 28, 10, 30).getTime();

function at(month: number, day: number, hour = 10, minute = 0): string {
  return new Date(2026, month - 1, day, hour, minute).toISOString();
}

export const ME_ID = 'me';
export const ADMIN_NAME = 'Pooja (Briz Ops)';

export const REFERRERS: Referrer[] = [
  { id: ME_ID, name: 'Ram Thapa', phone: '9841000001', code: 'RAMT24' },
  {
    id: 'sunita',
    name: 'Sunita Rai',
    phone: '9803000002',
    code: 'SUNR11',
    method: {
      kind: 'khalti',
      accountHolder: 'Sunita Rai',
      accountNumber: '9803000002',
      verified: true,
      savedAt: at(9, 2),
    },
  },
  { id: 'deepak', name: 'Deepak Joshi', phone: '9851000003', code: 'DEEJ07' },
  {
    id: 'anita',
    name: 'Anita Gurung',
    phone: '9846000004',
    code: 'ANIG19',
    method: {
      kind: 'bank',
      bankName: 'Nabil Bank',
      accountHolder: 'Anita Gurung',
      accountNumber: '01910017504523',
      verified: true,
      savedAt: at(8, 14),
    },
  },
];

interface ReferralSeed {
  id: string;
  referrerId?: string;
  shopName: string;
  sellerName: string;
  phone: string;
  channel?: Referral['channel'];
  /** Timestamps for each stage reached, starting with Invited. */
  stages: string[];
  end?: { state: Exclude<ReferralState, ReferralStage>; at: string; reason?: string };
  suspicious?: boolean;
}

function seed({ id, referrerId = ME_ID, shopName, sellerName, phone, channel = 'whatsapp', stages, end, suspicious }: ReferralSeed): Referral {
  const referrer = REFERRERS.find((item) => item.id === referrerId);
  const history: StageEntry[] = stages.map((time, index) => ({ stage: REFERRAL_STAGES[index] as ReferralStage, at: time }));
  const last = history[history.length - 1];
  return {
    id,
    referrerId,
    phone,
    shopName,
    sellerName,
    channel,
    invitedAt: stages[0] as string,
    lastSentAt: stages[0] as string,
    state: end?.state ?? last?.stage ?? 'invited',
    history,
    endedAt: end?.at,
    endReason: end?.reason,
    linkToken: makeLinkToken(referrer?.code ?? 'BRIZ', id),
    suspicious,
    reminders: 0,
  };
}

const MY_REFERRALS: Referral[] = [
  seed({
    id: 'ref-ram',
    shopName: "Ram's Store",
    sellerName: 'Ramesh Gurung',
    phone: '9841234567',
    stages: [at(10, 24, 9, 15), at(10, 24, 14, 2), at(10, 25, 11, 40), at(10, 26, 16, 20)],
  }),
  seed({
    id: 'ref-sita',
    shopName: 'Sita Grocery',
    sellerName: 'Sita Karki',
    phone: '9864567890',
    channel: 'sms',
    stages: [at(10, 27, 12, 10), at(10, 28, 8, 45)],
  }),
  seed({
    id: 'ref-mina',
    shopName: 'Mina Fashion',
    sellerName: 'Mina Tamang',
    phone: '9813456789',
    stages: [at(10, 25, 17, 30), at(10, 26, 8, 12), at(10, 27, 19, 5)],
  }),
  seed({
    id: 'ref-hari',
    shopName: 'Hari Electronics',
    sellerName: 'Hari Prasad Adhikari',
    phone: '9802345678',
    channel: 'sms',
    stages: [at(10, 17, 10, 5), at(10, 17, 18, 30), at(10, 18, 9, 10), at(10, 20, 13, 45), at(10, 24, 11, 0)],
  }),
  seed({
    id: 'ref-krishna',
    shopName: 'Krishna Shop',
    sellerName: 'Krishna Bhandari',
    phone: '9845678901',
    stages: [at(10, 18, 15, 0), at(10, 19, 10, 20)],
    end: { state: 'expired', at: at(10, 25, 15, 0) },
  }),
  seed({
    id: 'ref-bishnu',
    shopName: 'Bishnu Hardware',
    sellerName: 'Bishnu Shrestha',
    phone: '9818123456',
    stages: [at(10, 12, 11, 0), at(10, 12, 16, 40), at(10, 13, 10, 5), at(10, 15, 12, 30), at(10, 22, 15, 10)],
  }),
  seed({
    id: 'ref-gita',
    shopName: 'Gita Bakery',
    sellerName: 'Gita Maharjan',
    phone: '9808765432',
    channel: 'sms',
    stages: [at(10, 6, 9, 30), at(10, 6, 13, 0), at(10, 7, 10, 15), at(10, 9, 14, 0), at(10, 14, 11, 20)],
  }),
];

const OTHER_REFERRALS: Referral[] = [
  seed({
    id: 'ref-s1',
    referrerId: 'sunita',
    shopName: 'Pokhara Mart',
    sellerName: 'Bikram Thapa',
    phone: '9856011223',
    stages: [at(10, 2), at(10, 2, 15), at(10, 3), at(10, 5), at(10, 9)],
  }),
  seed({
    id: 'ref-s2',
    referrerId: 'sunita',
    shopName: 'Lalitpur Books',
    sellerName: 'Asha Shakya',
    phone: '9841556677',
    channel: 'sms',
    stages: [at(10, 8), at(10, 8, 17), at(10, 9), at(10, 11), at(10, 16)],
  }),
  seed({
    id: 'ref-s3',
    referrerId: 'sunita',
    shopName: 'Everest Sports',
    sellerName: 'Nima Sherpa',
    phone: '9860998877',
    stages: [at(10, 13), at(10, 13, 12), at(10, 14), at(10, 17), at(10, 23)],
  }),
  seed({
    id: 'ref-s4',
    referrerId: 'sunita',
    shopName: 'Thamel Crafts',
    sellerName: 'Prakash Tuladhar',
    phone: '9849111222',
    stages: [at(10, 26, 9), at(10, 26, 13), at(10, 27, 10)],
  }),
  seed({
    id: 'ref-d1',
    referrerId: 'deepak',
    shopName: 'Bhaktapur Dairy',
    sellerName: 'Sanjay Prajapati',
    phone: '9803445566',
    stages: [at(10, 10), at(10, 10, 14), at(10, 11), at(10, 14), at(10, 20)],
  }),
  seed({
    id: 'ref-d2',
    referrerId: 'deepak',
    shopName: 'Kirtipur Tailors',
    sellerName: 'Deepak J.',
    phone: '9851000099',
    stages: [at(10, 27, 18, 40)],
    suspicious: true,
  }),
  seed({
    id: 'ref-a1',
    referrerId: 'anita',
    shopName: 'Chitwan Agro Supplies',
    sellerName: 'Hem Raj Poudel',
    phone: '9855012345',
    stages: [at(10, 1), at(10, 1, 13), at(10, 2), at(10, 4), at(10, 8)],
  }),
  seed({
    id: 'ref-a2',
    referrerId: 'anita',
    shopName: 'Butwal Mobile Centre',
    sellerName: 'Rita Pandey',
    phone: '9857098765',
    stages: [at(10, 3), at(10, 3, 18), at(10, 4), at(10, 6), at(10, 12)],
  }),
  seed({
    id: 'ref-a3',
    referrerId: 'anita',
    shopName: 'Dharan Footwear',
    sellerName: 'Kamal Limbu',
    phone: '9842345098',
    channel: 'sms',
    stages: [at(10, 15), at(10, 15, 11), at(10, 16), at(10, 18), at(10, 21)],
  }),
];

function reward(referral: Referral, status: Reward['status'], extra: Partial<Reward> = {}): Reward {
  const approved = referral.history.find((entry) => entry.stage === 'approved');
  return {
    id: `rw-${referral.id}`,
    referralId: referral.id,
    referrerId: referral.referrerId,
    amount: 200,
    status,
    earnedAt: approved?.at ?? referral.invitedAt,
    ...extra,
  };
}

const ALL_REFERRALS = [...MY_REFERRALS, ...OTHER_REFERRALS];
const byId = (id: string) => ALL_REFERRALS.find((referral) => referral.id === id) as Referral;

const GITA_PAYOUT: Payout = {
  id: 'po-me-0',
  referrerId: ME_ID,
  rewardIds: ['rw-ref-gita'],
  amount: 200,
  method: {
    kind: 'esewa',
    accountHolder: 'Ram Thapa',
    accountNumber: '9841000001',
    verified: true,
    savedAt: at(10, 15),
  },
  status: 'paid',
  startedAt: at(10, 16, 10),
  paidAt: at(10, 18, 14, 5),
  paymentDate: at(10, 18, 14, 5),
  transactionId: 'ESW-4K8Q2M7Z',
  markedBy: ADMIN_NAME,
};

const ANITA_PAYOUT: Payout = {
  id: 'po-anita-1',
  referrerId: 'anita',
  rewardIds: ['rw-ref-a1', 'rw-ref-a2', 'rw-ref-a3'],
  amount: 600,
  method: REFERRERS[3]?.method as Payout['method'],
  status: 'processing',
  startedAt: at(10, 27, 16),
};

const REWARDS: Reward[] = [
  reward(byId('ref-gita'), 'paid', { processingAt: GITA_PAYOUT.startedAt, paidAt: GITA_PAYOUT.paymentDate, payoutId: GITA_PAYOUT.id }),
  reward(byId('ref-bishnu'), 'earned'),
  reward(byId('ref-hari'), 'earned'),
  reward(byId('ref-s1'), 'earned'),
  reward(byId('ref-s2'), 'earned'),
  reward(byId('ref-s3'), 'earned'),
  reward(byId('ref-d1'), 'earned'),
  reward(byId('ref-a1'), 'processing', { processingAt: ANITA_PAYOUT.startedAt, payoutId: ANITA_PAYOUT.id }),
  reward(byId('ref-a2'), 'processing', { processingAt: ANITA_PAYOUT.startedAt, payoutId: ANITA_PAYOUT.id }),
  reward(byId('ref-a3'), 'processing', { processingAt: ANITA_PAYOUT.startedAt, payoutId: ANITA_PAYOUT.id }),
];

/** Notifications for the signed-in user, newest first, built from the history above. */
const NOTIFICATIONS: ReferralNotification[] = [
  { id: 'n-sita-installed', kind: 'installed', at: at(10, 28, 8, 45), read: false, referralId: 'ref-sita' },
  { id: 'n-mina-registered', kind: 'registered', at: at(10, 27, 19, 5), read: false, referralId: 'ref-mina' },
  { id: 'n-ram-verification', kind: 'verification', at: at(10, 26, 16, 20), read: false, referralId: 'ref-ram' },
  { id: 'n-krishna-expired', kind: 'expired', at: at(10, 25, 15, 0), read: true, referralId: 'ref-krishna' },
  { id: 'n-hari-approved', kind: 'approved', at: at(10, 24, 11, 0), read: true, referralId: 'ref-hari' },
  { id: 'n-bishnu-approved', kind: 'approved', at: at(10, 22, 15, 10), read: true, referralId: 'ref-bishnu' },
  { id: 'n-gita-payout', kind: 'payout_sent', at: at(10, 18, 14, 5), read: true, payoutId: GITA_PAYOUT.id },
];

/** A Briz seller already on the platform — triggers "already registered". */
export const DEMO_REGISTERED_SELLER = '9851999888';
/** The user's own secondary account — triggers the duplicate-account error. */
export const DEMO_SECONDARY_ACCOUNT = '9841000002';

export const SAMPLE_DATA: ReferralData = {
  meId: ME_ID,
  referrers: REFERRERS,
  referrals: ALL_REFERRALS,
  rewards: REWARDS,
  payouts: [GITA_PAYOUT, ANITA_PAYOUT],
  inviteLog: [at(10, 27, 12, 10), at(10, 25, 17, 30), at(10, 24, 9, 15)],
  registeredSellerPhones: [
    DEMO_REGISTERED_SELLER,
    ...ALL_REFERRALS.filter((referral) => referral.state === 'approved').map((referral) => referral.phone),
  ],
  linkedAccountPhones: [DEMO_SECONDARY_ACCOUNT],
  notifications: NOTIFICATIONS,
};

/** Numbers for trying each invite outcome in the prototype. */
export const DEMO_TEST_NUMBERS: readonly { label: string; phone: string }[] = [
  { label: 'New seller (valid)', phone: '9812345670' },
  { label: 'Already invited by you', phone: '9841234567' },
  { label: 'Already a Briz seller', phone: DEMO_REGISTERED_SELLER },
  { label: 'Invited by another user', phone: '9849111222' },
  { label: 'Your own number', phone: '9841000001' },
  { label: 'Your other account', phone: DEMO_SECONDARY_ACCOUNT },
  { label: 'Expired — invite again', phone: '9845678901' },
  { label: 'Invalid number', phone: '12345' },
];

/** Contacts shown by the simulated contact picker. */
export const DEMO_CONTACTS: readonly { name: string; phone: string; note?: string }[] = [
  { name: 'Binod Kirana Pasal', phone: '9812345670' },
  { name: 'Durga Tailoring', phone: '9823456781' },
  { name: 'Kamala Didi (Momo shop)', phone: '9865432109' },
  { name: 'Ramesh Gurung', phone: '9841234567', note: "Ram's Store" },
  { name: 'Shyam Mobile Repair', phone: '9851999888' },
  { name: 'Sujata Beauty Parlour', phone: '9807654321' },
];

/** Referral codes the registration form knows about (for the code fallback). */
export function getKnownCodes(data: ReferralData) {
  return data.referrals
    .filter((referral) => referral.state !== 'expired' && referral.state !== 'not_eligible')
    .map((referral) => ({
      code: referral.linkToken,
      expiresAt: new Date(new Date(referral.invitedAt).getTime() + 7 * 86_400_000).toISOString(),
    }))
    .concat(
      data.referrers.map((referrer) => ({
        code: referrer.code,
        expiresAt: new Date(DEMO_NOW + 365 * 86_400_000).toISOString(),
      })),
    );
}

// ---------------------------------------------------------------------------
// Demo presets — each one is the sample data moved forward with real actions,
// so every preset obeys the same rules as the clickable flow.
// ---------------------------------------------------------------------------

export type ReferralPresetId =
  | 'sample'
  | 'withdraw-choice'
  | 'pending-ready'
  | 'first-below'
  | 'first-ready'
  | 'rejected'
  | 'empty'
  | 'one-left'
  | 'limit'
  | 'eligible'
  | 'processing'
  | 'paid'
  | 'closed';

export const REFERRAL_PRESETS: readonly { id: ReferralPresetId; label: string; description: string }[] = [
  { id: 'sample', label: 'Sample data', description: "Ram's Store in Verification · NPR 400 / 500" },
  { id: 'empty', label: 'New user (empty)', description: 'No referrals or rewards yet' },
  { id: 'one-left', label: '1 invite remaining', description: '4 of 5 invites used today' },
  { id: 'limit', label: 'Daily limit reached', description: '5 of 5 invites used today' },
  { id: 'first-below', label: 'First withdrawal, below NPR 500', description: 'No withdrawals yet · NPR 400 earned' },
  { id: 'first-ready', label: 'First withdrawal, ready', description: 'No withdrawals yet · NPR 600, no account' },
  { id: 'pending-ready', label: 'Payout pending + NPR 600 ready', description: 'NPR 800 on its way · NPR 600 waits for it' },
  { id: 'withdraw-choice', label: 'Ready to withdraw, NPR 1,000', description: 'eSewa saved · choose NPR 600, 800 or all' },
  { id: 'eligible', label: 'Eligible, no payout method', description: "Ram's Store approved · NPR 600 earned" },
  { id: 'processing', label: 'Payout processing', description: 'One rejected, then retried · Briz is paying NPR 600' },
  { id: 'rejected', label: 'Withdrawal rejected', description: 'NPR 600 returned to the balance, with remarks' },
  { id: 'paid', label: 'Payout paid', description: 'History: successful, rejected, successful' },
  { id: 'closed', label: 'Closed examples', description: 'Rejected, not eligible, cancelled reward and a fresh invite' },
];

const ESEWA = { kind: 'esewa' as const, accountHolder: 'Ram Thapa', accountNumber: '9841000001', pan: '301234567' };

export function buildPreset(id: ReferralPresetId): ReferralData {
  const today = (hour: number, minute = 0) => at(10, 28, hour, minute);
  let data = SAMPLE_DATA;
  const run = (...actions: Parameters<typeof referralReducer>[1][]) => {
    for (const action of actions) data = referralReducer(data, action);
  };

  switch (id) {
    case 'sample':
      return data;
    case 'empty':
      return {
        ...data,
        referrals: data.referrals.filter((referral) => referral.referrerId !== ME_ID),
        rewards: data.rewards.filter((item) => item.referrerId !== ME_ID),
        payouts: data.payouts.filter((item) => item.referrerId !== ME_ID),
        inviteLog: [],
        notifications: [],
      };
    case 'one-left':
      return { ...data, inviteLog: [...data.inviteLog, today(8), today(8, 20), today(9, 5), today(9, 40)] };
    case 'limit':
      return { ...data, inviteLog: [...data.inviteLog, today(8), today(8, 20), today(9, 5), today(9, 40), today(10, 10)] };
    case 'first-below':
    case 'first-ready': {
      // Nobody has been paid yet: drop the sample's past withdrawal. Gita's reward is
      // waiting (ready) or was cancelled (below the minimum).
      const gita = 'rw-ref-gita';
      return {
        ...data,
        payouts: data.payouts.filter((item) => item.referrerId !== ME_ID),
        notifications: data.notifications.filter((item) => item.kind !== 'payout_sent'),
        rewards: data.rewards.map((item) =>
          item.id !== gita
            ? item
            : id === 'first-ready'
              ? { ...item, status: 'earned' as const, payoutId: undefined, processingAt: undefined, paidAt: undefined }
              : {
                  ...item,
                  status: 'cancelled' as const,
                  payoutId: undefined,
                  processingAt: undefined,
                  paidAt: undefined,
                  cancelledAt: today(9, 0),
                  cancelReason: 'Duplicate store: this shop was already on Briz under another account.',
                },
        ),
      };
    }
    case 'withdraw-choice': {
      const approve = (referralId: string, ...steps: ('INSTALL' | 'REGISTER' | 'SUBMIT_DOCUMENTS')[]) =>
        run(...[...steps, 'APPROVE' as const].map((type, index) => ({ type: 'REFERRAL_EVENT' as const, at: today(8, index * 5), referralId, event: { type } })));
      approve('ref-ram');
      approve('ref-mina', 'SUBMIT_DOCUMENTS');
      approve('ref-sita', 'REGISTER', 'SUBMIT_DOCUMENTS');
      run({ type: 'SAVE_METHOD', at: today(9, 20), referrerId: ME_ID, method: ESEWA });
      return data;
    }
    case 'pending-ready': {
      // NPR 1,400 earned: NPR 800 is being paid, NPR 600 more is ready but waits (one payout at a time).
      const approve = (referralId: string, ...steps: ('INSTALL' | 'REGISTER' | 'SUBMIT_DOCUMENTS')[]) =>
        run(...[...steps, 'APPROVE' as const].map((type, index) => ({ type: 'REFERRAL_EVENT' as const, at: today(8, index * 5), referralId, event: { type } })));
      const extra: Referral[] = [
        seed({ id: 'ref-pooja', shopName: 'Pooja Cosmetics', sellerName: 'Pooja Rai', phone: '9813344556', stages: [at(10, 15, 9), at(10, 15, 11), at(10, 16, 10), at(10, 17, 12), at(10, 18, 15)] }),
        seed({ id: 'ref-anil', shopName: 'Anil Hardware', sellerName: 'Anil Tamang', phone: '9814455667', stages: [at(10, 16, 9), at(10, 16, 12), at(10, 17, 10), at(10, 18, 12), at(10, 19, 15)] }),
      ];
      data = { ...data, referrals: [...data.referrals, ...extra], rewards: [...data.rewards, ...extra.map((item) => reward(item, 'earned'))] };
      approve('ref-ram');
      approve('ref-mina', 'SUBMIT_DOCUMENTS');
      approve('ref-sita', 'REGISTER', 'SUBMIT_DOCUMENTS');
      run(
        { type: 'SAVE_METHOD', at: today(9, 20), referrerId: ME_ID, method: ESEWA },
        { type: 'START_PAYOUT', at: today(10, 0), referrerIds: [ME_ID], amount: 800 },
      );
      return data;
    }
    case 'eligible':
      run({ type: 'REFERRAL_EVENT', at: today(9, 0), referralId: 'ref-ram', event: { type: 'APPROVE' } });
      return data;
    case 'processing':
      run(
        { type: 'REFERRAL_EVENT', at: today(9, 0), referralId: 'ref-ram', event: { type: 'APPROVE' } },
        { type: 'SAVE_METHOD', at: today(9, 20), referrerId: ME_ID, method: ESEWA },
        { type: 'START_PAYOUT', at: today(9, 30), referrerIds: [ME_ID] },
        {
          type: 'REJECT_PAYOUT',
          at: today(9, 45),
          payoutId: `po-${ME_ID}-3`,
          remarks: "eSewa couldn't credit this wallet. Check the account can receive money, or use another one, then withdraw again.",
          admin: ADMIN_NAME,
        },
        { type: 'START_PAYOUT', at: today(10, 0), referrerIds: [ME_ID] },
      );
      return data;
    case 'rejected':
      run(
        { type: 'REFERRAL_EVENT', at: today(9, 0), referralId: 'ref-ram', event: { type: 'APPROVE' } },
        { type: 'SAVE_METHOD', at: today(9, 20), referrerId: ME_ID, method: ESEWA },
        { type: 'START_PAYOUT', at: today(9, 30), referrerIds: [ME_ID] },
        {
          type: 'REJECT_PAYOUT',
          at: today(9, 45),
          payoutId: `po-${ME_ID}-3`,
          remarks: "The account name on this eSewa wallet doesn't match your Briz name. Withdraw again to an account in your own name.",
          admin: ADMIN_NAME,
        },
      );
      return data;
    case 'paid':
      run(
        { type: 'REFERRAL_EVENT', at: today(9, 0), referralId: 'ref-ram', event: { type: 'APPROVE' } },
        { type: 'SAVE_METHOD', at: today(9, 20), referrerId: ME_ID, method: ESEWA },
        { type: 'START_PAYOUT', at: today(9, 30), referrerIds: [ME_ID] },
        {
          type: 'REJECT_PAYOUT',
          at: today(9, 45),
          payoutId: `po-${ME_ID}-3`,
          remarks: "eSewa couldn't credit this wallet. Check the account can receive money, or use another one, then withdraw again.",
          admin: ADMIN_NAME,
        },
        { type: 'START_PAYOUT', at: today(10, 0), referrerIds: [ME_ID] },
        {
          type: 'MARK_PAID',
          at: today(10, 25),
          payoutId: `po-${ME_ID}-4`,
          transactionId: 'ESW-7F3K9Q2M',
          paymentDate: today(10, 20),
          admin: ADMIN_NAME,
        },
      );
      return data;
    case 'closed': {
      const closed: Referral[] = [
        seed({
          id: 'ref-bikash',
          shopName: 'Bikash Traders',
          sellerName: 'Bikash Rana',
          phone: '9819988776',
          stages: [at(10, 19, 10), at(10, 19, 15), at(10, 20, 9), at(10, 21, 12)],
          end: { state: 'rejected', at: at(10, 26, 11), reason: 'Business documents could not be verified.' },
        }),
        seed({
          id: 'ref-laxmi',
          shopName: 'Laxmi Kirana',
          sellerName: 'Laxmi Adhikari',
          phone: '9842233445',
          channel: 'sms',
          stages: [at(10, 23, 13), at(10, 23, 18)],
          end: { state: 'not_eligible', at: at(10, 23, 18, 5), reason: 'This number is already registered or was previously referred.' },
        }),
        // Just invited today: hasn't installed Briz yet.
        seed({
          id: 'ref-nabin',
          shopName: 'Nabin Kirana',
          sellerName: 'Nabin Shrestha',
          phone: '9812345670',
          stages: [at(10, 28, 9, 0)],
        }),
        seed({
          id: 'ref-suman',
          shopName: 'Suman Mobile',
          sellerName: 'Suman K.C.',
          phone: '9867766554',
          stages: [at(10, 9, 9), at(10, 9, 12), at(10, 10, 10), at(10, 12, 15), at(10, 19, 16)],
        }),
      ];
      return {
        ...data,
        referrals: [...data.referrals, ...closed],
        rewards: [
          ...data.rewards,
          reward(closed.find((item) => item.id === 'ref-suman') as Referral, 'cancelled', {
            cancelledAt: at(10, 21, 12),
            cancelReason: 'The seller account was found to be a duplicate of an existing Briz account.',
          }),
        ],
        notifications: [
          { id: 'n-bikash-rejected', kind: 'rejected', at: at(10, 26, 11), read: false, referralId: 'ref-bikash' },
          ...data.notifications,
        ],
      };
    }
  }
}
