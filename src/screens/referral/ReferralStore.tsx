import { createContext, useCallback, useContext, useMemo, useReducer, useState, type ReactNode } from 'react';

import { DEMO_NOW, buildPreset, type ReferralPresetId } from '../../mocks/referral';
import {
  referralReducer,
  type Referral,
  type ReferralAction,
  type ReferralData,
  type Referrer,
  type Reward,
} from '../../utils/referralModel';
import {
  getDailyLimit,
  getPayoutEligibility,
  isActiveState,
  summarizeEarnings,
  type DailyLimit,
  type EarningsSummary,
  type PayoutEligibility,
} from '../../utils/referralRules';

/** Device conditions the prototype can't read on web, switchable from the demo panel. */
export interface DeviceSimulation {
  whatsappInstalled: boolean;
  contactsPermission: 'granted' | 'denied';
  /** Whether the seller's link install was attributed (false shows the code fallback). */
  linkTracking: boolean;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** Actions without their timestamp; the store stamps them with the demo clock. */
export type TimedAction = DistributiveOmit<Extract<ReferralAction, { at: string }>, 'at'>;

interface ReferralStoreValue {
  data: ReferralData;
  /** The demo clock: the fixed demo date plus the time since the app opened. */
  now: () => Date;
  dispatch: (action: TimedAction) => void;
  dispatchRaw: (action: ReferralAction) => void;
  preset: ReferralPresetId;
  loadPreset: (id: ReferralPresetId) => void;
  device: DeviceSimulation;
  setDevice: (patch: Partial<DeviceSimulation>) => void;

  me: Referrer;
  myReferrals: Referral[];
  myRewards: Reward[];
  earnings: EarningsSummary;
  eligibility: PayoutEligibility;
  dailyLimit: DailyLimit;
  approvedCount: number;
  inProgressCount: number;
  unreadCount: number;
  referredByOthersPhones: Set<string>;
}

const ReferralStoreContext = createContext<ReferralStoreValue | null>(null);

/** The demo clock: the fixed demo date, ticking forward in real time from when the scenario loaded. */
let clockStartedAt = Date.now();
function demoNow(): Date {
  return new Date(DEMO_NOW + (Date.now() - clockStartedAt));
}
function resetDemoClock() {
  clockStartedAt = Date.now();
}

export function ReferralStoreProvider({ children, initialPreset = 'sample' }: { children: ReactNode; initialPreset?: ReferralPresetId }) {
  const [data, dispatchRaw] = useReducer(referralReducer, initialPreset, buildPreset);
  const [preset, setPreset] = useState<ReferralPresetId>(initialPreset);
  const [device, setDeviceState] = useState<DeviceSimulation>({
    whatsappInstalled: true,
    contactsPermission: 'granted',
    linkTracking: true,
  });
  const now = demoNow;

  const dispatch = useCallback(
    (action: TimedAction) => dispatchRaw({ ...action, at: now().toISOString() } as ReferralAction),
    [now],
  );

  const loadPreset = useCallback((id: ReferralPresetId) => {
    resetDemoClock();
    setPreset(id);
    dispatchRaw({ type: 'LOAD', data: buildPreset(id) });
  }, []);

  const setDevice = useCallback((patch: Partial<DeviceSimulation>) => setDeviceState((current) => ({ ...current, ...patch })), []);

  const value = useMemo<ReferralStoreValue>(() => {
    const me = data.referrers.find((referrer) => referrer.id === data.meId) as Referrer;
    const myReferrals = data.referrals
      .filter((referral) => referral.referrerId === data.meId)
      .sort((a, b) => b.invitedAt.localeCompare(a.invitedAt));
    const myRewards = data.rewards
      .filter((reward) => reward.referrerId === data.meId)
      .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
    const earnings = summarizeEarnings(myRewards);
    const referredByOthersPhones = new Set(
      data.referrals
        .filter((referral) => referral.referrerId !== data.meId && (isActiveState(referral.state) || referral.state === 'approved'))
        .map((referral) => referral.phone),
    );
    return {
      data,
      now,
      dispatch,
      dispatchRaw,
      preset,
      loadPreset,
      device,
      setDevice,
      me,
      myReferrals,
      myRewards,
      earnings,
      eligibility: getPayoutEligibility(earnings.earned),
      // The prototype's "today" is the fixed demo date.
      dailyLimit: getDailyLimit(data.inviteLog, new Date(DEMO_NOW)),
      approvedCount: myReferrals.filter((referral) => referral.state === 'approved').length,
      inProgressCount: myReferrals.filter((referral) => isActiveState(referral.state)).length,
      unreadCount: data.notifications.filter((notification) => !notification.read).length,
      referredByOthersPhones,
    };
  }, [data, now, dispatch, preset, loadPreset, device, setDevice]);

  return <ReferralStoreContext.Provider value={value}>{children}</ReferralStoreContext.Provider>;
}

/** For screens outside Refer & Earn that only show a preview (e.g. the home banner). */
export function useOptionalReferralStore(): ReferralStoreValue | null {
  return useContext(ReferralStoreContext);
}

export function useReferralStore(): ReferralStoreValue {
  const value = useContext(ReferralStoreContext);
  if (!value) throw new Error('useReferralStore must be used inside ReferralStoreProvider');
  return value;
}
