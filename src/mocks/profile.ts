import type { UserOrderSummary, UserProfile } from '../types/profile';
import { MAYA, npr } from './fixtures';

/** The customer the demo seller is chatting with. */
export const customerProfile: UserProfile = {
  participant: MAYA,
  role: 'customer',
  presence: 'Active now',
  online: true,
  verified: true,
  stats: [
    { id: 'orders', value: '6', label: 'Orders' },
    { id: 'completed', value: '5', label: 'Completed' },
    { id: 'cancelled', value: '0', label: 'Cancelled' },
  ],
  phone: '+977 9841-234567',
  location: 'Lazimpat, Kathmandu',
  memberSince: 'March 2024',
};

/** The same chat from the other side: the store a customer is talking to. */
export const sellerProfile: UserProfile = {
  participant: {
    id: 'downtown',
    name: 'Downtown Electronics Store',
    avatarUri: 'https://i.pravatar.cc/120?img=12',
  },
  role: 'seller',
  presence: 'Usually replies within 10 min',
  online: true,
  verified: true,
  stats: [
    { id: 'rating', value: '4.8', label: 'Rating' },
    { id: 'orders', value: '1.2k', label: 'Orders' },
    { id: 'response', value: '10 min', label: 'Reply time' },
  ],
  phone: '+977 9812345678',
  location: 'Lazimpat Road, Kathmandu',
  hours: 'Sun – Fri · 10:00 AM – 7:00 PM',
  memberSince: 'January 2023',
};

export const userOrders: UserOrderSummary[] = [
  { orderId: '12', status: 'Ready for Pickup', tone: 'warning', date: 'Aug 31, 2026', itemCount: 4, total: npr(4250) },
  { orderId: '9', status: 'Picked Up', tone: 'success', date: 'Aug 29, 2026', itemCount: 2, total: npr(3100) },
  { orderId: '7', status: 'Delivered', tone: 'success', date: 'Aug 12, 2026', itemCount: 1, total: npr(2800) },
  { orderId: '4', status: 'Cancelled', tone: 'danger', date: 'Jul 30, 2026', itemCount: 3, total: npr(1950) },
];
