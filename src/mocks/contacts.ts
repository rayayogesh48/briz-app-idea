import type { Contact } from '../types/conversations';

export const MOCK_CONTACTS: readonly Contact[] = [
  {
    id: 'contact-maya',
    name: 'Maya Thapa',
    phone: '+977 9841-234567',
    avatarUri: 'https://i.pravatar.cc/120?img=47',
    status: 'Busy crafting orders',
  },
  {
    id: 'contact-sagar',
    name: 'Sagar Mobile Hub',
    phone: '+977 9801-112233',
    avatarUri: 'https://i.pravatar.cc/120?img=12',
    status: 'Open 10 AM - 8 PM',
  },
  {
    id: 'contact-anil',
    name: 'Anil Shrestha',
    phone: '+977 9851-998877',
    avatarUri: 'https://i.pravatar.cc/120?img=33',
    status: 'Available',
  },
  {
    id: 'contact-pramila',
    name: 'Pramila Joshi',
    phone: '+977 9812-445566',
    avatarUri: 'https://i.pravatar.cc/120?img=25',
    status: 'Away for lunch',
  },
  {
    id: 'contact-rohan',
    name: 'Rohan Sharma',
    phone: '+977 9860-778899',
    avatarUri: 'https://i.pravatar.cc/120?img=15',
    status: 'At Kathmandu store',
  },
  {
    id: 'contact-briz-support',
    name: 'Briz Merchant Care',
    phone: '+977 1-4567890',
    status: 'Official Support · Always active',
  },
];

