import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { DEMO_PHONE, DEMO_STORE_DESCRIPTION, DEMO_STORE_ITEMS, STORE_LOCATION, type DeliveryOption } from '../../mocks/onboarding';
import { seedVerifiedPhone, type VerifiedPhone } from '../../utils/phoneVerification';

/**
 * The seller's phone numbers, kept apart on purpose:
 * - `accountPhone` signs in and secures the account; it is verified at registration.
 * - `storeContacts` are shown to customers, primary first. The list starts with the account
 *   phone, and only OTP-verified numbers can be added to it or swapped into it.
 */
export const MAX_STORE_CONTACTS = 3;

export interface StoreContactChange {
  number: string;
  verifiedAt: number;
  source: 'registration' | 'onboarding' | 'settings';
  action?: 'added' | 'changed' | 'removed' | 'primary';
}

export interface StoreProfile {
  ownerName: string;
  storeName: string;
  category: string;
  storeType?: string;
  items: readonly string[];
  location: string;
  delivery: DeliveryOption;
  description: string;
  photos: number;
}

export interface SellerAccountState {
  accountPhone: VerifiedPhone | null;
  /** Customer-facing numbers, all OTP-verified. The first is the primary number. */
  storeContacts: readonly VerifiedPhone[];
  contactHistory: readonly StoreContactChange[];
  profile: StoreProfile;
}

export interface SellerAccountActions {
  /** A new registration: the verified login number (or none, for Google/Apple) becomes the default store contact. */
  registerAccount: (phone: VerifiedPhone | null) => void;
  /** Adds another customer-facing number. Only accepts an OTP-verified number. */
  addStoreContact: (phone: VerifiedPhone, source: StoreContactChange['source']) => void;
  /** Swaps one store number for an OTP-verified one, in the same position. The account phone is untouched. */
  replaceStoreContact: (previous: string, phone: VerifiedPhone, source: StoreContactChange['source']) => void;
  /** Removes a secondary number. The primary number stays until another one is made primary. */
  removeStoreContact: (number: string, source: StoreContactChange['source']) => void;
  makePrimaryContact: (number: string, source: StoreContactChange['source']) => void;
  updateProfile: (patch: Partial<StoreProfile>) => void;
}

const DEMO_VERIFIED_AT = Date.UTC(2026, 10, 18, 4, 30);
const DEMO_ACCOUNT = seedVerifiedPhone(DEMO_PHONE, DEMO_VERIFIED_AT);

/** Demo seller for Store Settings and Seller Management when opened without running onboarding first. */
export const DEMO_SELLER: SellerAccountState = {
  accountPhone: DEMO_ACCOUNT,
  storeContacts: [DEMO_ACCOUNT],
  contactHistory: [{ number: DEMO_PHONE, verifiedAt: DEMO_VERIFIED_AT, source: 'registration', action: 'added' }],
  profile: {
    ownerName: 'Ram Shrestha',
    storeName: 'Hamro Pasal',
    category: 'Electronics',
    items: DEMO_STORE_ITEMS,
    location: STORE_LOCATION,
    delivery: 'online',
    description: DEMO_STORE_DESCRIPTION,
    photos: 0,
  },
};

type SellerAccountContext = SellerAccountState &
  SellerAccountActions & {
    /** The primary store number, or null when the store has none yet. */
    storeContact: VerifiedPhone | null;
  };

const Context = createContext<SellerAccountContext | null>(null);

export function SellerAccountProvider({ children, initial = DEMO_SELLER }: { children: ReactNode; initial?: SellerAccountState }) {
  const [state, setState] = useState<SellerAccountState>(initial);

  const value = useMemo<SellerAccountContext>(() => {
    const log = (current: SellerAccountState, entry: StoreContactChange) => [...current.contactHistory, entry];
    return {
      ...state,
      storeContact: state.storeContacts[0] ?? null,
      registerAccount: (phone) =>
        setState((current) => ({
          ...current,
          accountPhone: phone,
          storeContacts: phone ? [phone] : [],
          contactHistory: phone ? [{ number: phone.number, verifiedAt: phone.verifiedAt, source: 'registration', action: 'added' }] : [],
        })),
      addStoreContact: (phone, source) =>
        setState((current) =>
          current.storeContacts.length >= MAX_STORE_CONTACTS || current.storeContacts.some((c) => c.number === phone.number)
            ? current
            : {
                ...current,
                storeContacts: [...current.storeContacts, phone],
                contactHistory: log(current, { number: phone.number, verifiedAt: phone.verifiedAt, source, action: 'added' }),
              },
        ),
      replaceStoreContact: (previous, phone, source) =>
        setState((current) => ({
          ...current,
          storeContacts: current.storeContacts.map((c) => (c.number === previous ? phone : c)),
          contactHistory: log(current, { number: phone.number, verifiedAt: phone.verifiedAt, source, action: 'changed' }),
        })),
      removeStoreContact: (number, source) =>
        setState((current) => {
          const index = current.storeContacts.findIndex((c) => c.number === number);
          if (index <= 0) return current;
          return {
            ...current,
            storeContacts: current.storeContacts.filter((c) => c.number !== number),
            contactHistory: log(current, { number, verifiedAt: Date.now(), source, action: 'removed' }),
          };
        }),
      makePrimaryContact: (number, source) =>
        setState((current) => {
          const target = current.storeContacts.find((c) => c.number === number);
          if (!target || current.storeContacts[0] === target) return current;
          return {
            ...current,
            storeContacts: [target, ...current.storeContacts.filter((c) => c !== target)],
            contactHistory: log(current, { number, verifiedAt: Date.now(), source, action: 'primary' }),
          };
        }),
      updateProfile: (patch) => setState((current) => ({ ...current, profile: { ...current.profile, ...patch } })),
    };
  }, [state]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSellerAccount(): SellerAccountContext {
  const context = useContext(Context);
  if (!context) throw new Error('useSellerAccount must be used inside SellerAccountProvider');
  return context;
}
