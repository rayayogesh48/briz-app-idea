import { createContext, useContext } from 'react';

export type ReferralFilter = 'all' | 'in_progress' | 'approved' | 'closed';

export type ReferralRoute =
  | { name: 'dashboard' }
  | { name: 'invite'; phone?: string; sellerName?: string; shopName?: string }
  | { name: 'referrals'; filter?: ReferralFilter }
  | { name: 'detail'; id: string }
  | { name: 'earnings' }
  /** `from: 'history'` returns to Withdrawal history after submitting instead of opening a new one. */
  | { name: 'withdraw'; from?: 'history' }
  /** `returnTo: 'withdraw'` sends the user straight back to the withdrawal once the account is saved. */
  | { name: 'payoutMethod'; returnTo?: 'withdraw' }
  | { name: 'payoutDetails' }
  | { name: 'notifications' }
  | { name: 'howItWorks' }
  | { name: 'terms' }
  | { name: 'seller'; referralId?: string }
  | { name: 'components' };

export interface ReferralNav {
  push: (route: ReferralRoute) => void;
  /** Goes back one screen; leaves Refer & Earn from the first one. */
  pop: () => void;
  /** Replaces the current screen. */
  replace: (route: ReferralRoute) => void;
  /** Drops everything above the dashboard and opens `route` on top of it. */
  resetTo: (route: ReferralRoute) => void;
  exit: () => void;
  openAdmin: () => void;
}

export const ReferralNavContext = createContext<ReferralNav | null>(null);

export function useReferralNav(): ReferralNav {
  const nav = useContext(ReferralNavContext);
  if (!nav) throw new Error('useReferralNav must be used inside the Refer & Earn navigator');
  return nav;
}
