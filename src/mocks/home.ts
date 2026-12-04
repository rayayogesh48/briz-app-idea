import type { Money } from '../types/messages';
import { npr } from './fixtures';

/** Demo content for the Briz home page, mirroring the Figma reference. */

export interface HomeCategory {
  id: string;
  label: string;
  icon: 'agriculture' | 'arts' | 'bakery' | 'books' | 'clothing' | 'beauty' | 'computers';
}

export const HOME_CATEGORIES: readonly HomeCategory[] = [
  { id: 'agriculture', label: 'Agriculture & Farming', icon: 'agriculture' },
  { id: 'arts', label: 'Arts & Handicrafts', icon: 'arts' },
  { id: 'bakery', label: 'Bakery & Sweets', icon: 'bakery' },
  { id: 'books', label: 'Books & Stationery', icon: 'books' },
  { id: 'clothing', label: 'Clothing & Apparel', icon: 'clothing' },
  { id: 'beauty', label: 'Beauty & Cosmetics', icon: 'beauty' },
  { id: 'computers', label: 'Computers & Laptops', icon: 'computers' },
];

export interface HomeProduct {
  id: string;
  name: string;
  price: Money;
  photo?: 'creatine' | 'speaker' | 'bangle' | 'chair' | 'coolingPad';
  /** Distance to the store. Shown as a badge on the photo. */
  distance?: string;
  featured?: boolean;
}

export const RECENTLY_VIEWED: readonly HomeProduct[] = [
  {
    id: 'creatine',
    name: 'Wellcore Pure Micronised Creatine Monohydrate Powder 250g 83 Servings Unflavored Rapid',
    price: npr(1000),
    photo: 'creatine',
  },
  {
    id: 'speaker',
    name: 'New Xiaomi Outdoor Bluetooth Speaker Camp 40W HARMAN Audioefx IP66 Outdoor Camping Portable Sound 14 Hours Long Battery Life DZ-21A-03',
    price: npr(19949),
    photo: 'speaker',
  },
  { id: 'bangle', name: 'Golden metal bangle nepali cultural bala', price: npr(351), photo: 'bangle' },
];

/** Words that rotate through the search field as a hint of what can be requested. */
export const SEARCH_HINTS: readonly string[] = ['Protein', 'Iphone 17', 'Trimmer', 'Smart Lock', 'Television', 'Headset'];

/** Prototype areas reachable from the home page. Not part of the product design. */
export interface Exploration {
  id: 'chat' | 'location' | 'referral' | 'onboarding';
  title: string;
  description: string;
  status: 'ready' | 'next';
}

export const EXPLORATIONS: readonly Exploration[] = [
  {
    id: 'chat',
    title: 'Chat module',
    description: 'Messages, order flows, safety, profiles and every conversation preview.',
    status: 'ready',
  },
  {
    id: 'location',
    title: 'Location switch',
    description: '“Shopping from” in the app bar above. Pick a place and the nearby products and stores change.',
    status: 'ready',
  },
  {
    id: 'referral',
    title: 'Refer & Earn',
    description: 'Invite sellers, track onboarding, earn NPR 200 per approved store, and get paid. Includes the admin panel.',
    status: 'ready',
  },
  {
    id: 'onboarding',
    title: 'Seller login & onboarding',
    description: 'Phone login, OTP, store setup, business verification and the terms review. Store settings and the internal seller view show the verified contact numbers.',
    status: 'ready',
  },
];
