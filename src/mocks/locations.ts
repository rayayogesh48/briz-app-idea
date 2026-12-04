import type { HomeProduct } from './home';
import { npr } from './fixtures';

/** Mock data for the location switch. Nothing here comes from a device or a geocoder. */

export type AreaId = 'lalitpur' | 'kathmandu';

export interface AppLocation {
  id: string;
  /** Saved nickname such as "Home" or "Work". Without one, the locality name is used as the label. */
  label?: string;
  /** Locality, e.g. "Thamel". */
  name: string;
  address: string;
  /** Shown in the app bar instead of "locality, city", for a saved place known by its full address. */
  appBarText?: string;
  /** Which mock discovery dataset this location belongs to. */
  areaId: AreaId;
  /** What kind of saved address this is. Picks its icon. */
  kind?: AddressKind;
  /** Floor or unit, for a saved address. */
  unit?: string;
  /** Landmark or directions, for a saved address. */
  note?: string;
  /** Mock distance from where the user is, e.g. "342 m". */
  distance?: string;
  /** Set when the pin is far from the user's own position, in km. Triggers a warning on the map. */
  farAwayKm?: number;
  /** False where Briz doesn't operate yet. Such a place can be found but not chosen. */
  serviceable?: boolean;
}

export type AddressKind = 'home' | 'work' | 'other';

export const HOME_LOCATION: AppLocation = {
  id: 'home',
  label: 'Home',
  kind: 'home',
  name: 'Patan',
  address: 'Patan Durbar Square, Lalitpur, Nepal',
  distance: '1.2 km',
  areaId: 'lalitpur',
};

export const WORK_LOCATION: AppLocation = {
  id: 'work',
  label: 'Work',
  kind: 'work',
  unit: '3rd floor, Unit 302',
  name: 'New Baneshwor',
  address: 'New Baneshwor Chowk, Kathmandu, Nepal',
  distance: '5.4 km',
  areaId: 'kathmandu',
};

export const THAMEL_LOCATION: AppLocation = {
  id: 'thamel',
  name: 'Thamel',
  address: 'Thamel Marg, Kathmandu, Nepal',
  distance: '6.8 km',
  areaId: 'kathmandu',
};

/** A saved address long enough to test truncation in the app bar. */
export const LONG_ADDRESS_LOCATION: AppLocation = {
  id: 'home-long',
  label: 'Home',
  name: 'Mangal Bazaar',
  address: 'Ground floor, House 214, 9th Main Road, near Krishna Mandir, Mangal Bazaar, Patan, Lalitpur 44700, Nepal',
  appBarText: 'Ground floor, House 214, 9th Main Road, near Krishna Mandir, Mangal Bazaar, Patan, Lalitpur',
  areaId: 'lalitpur',
};

/** What simulated detection resolves to when it succeeds. */
export const DETECTED_LOCATION: AppLocation = {
  id: 'detected',
  name: 'Kupondole',
  address: 'Kupondole Height, Lalitpur, Nepal',
  distance: '0 m',
  areaId: 'lalitpur',
};

export const JAWALAKHEL_LOCATION: AppLocation = {
  id: 'jawalakhel',
  name: 'Jawalakhel',
  address: 'Jawalakhel Chowk, Lalitpur, Nepal',
  distance: '342 m',
  areaId: 'lalitpur',
};

export const PULCHOWK_LOCATION: AppLocation = {
  id: 'pulchowk',
  name: 'Pulchowk',
  address: 'Pulchowk Road, Lalitpur, Nepal',
  distance: '780 m',
  areaId: 'lalitpur',
};

/** Found by search, but outside the area Briz serves. */
export const NOT_SERVICEABLE_LOCATION: AppLocation = {
  id: 'pokhara-lakeside',
  name: 'Lakeside',
  address: 'Lakeside Road, Pokhara, Nepal',
  distance: '204 km',
  serviceable: false,
  areaId: 'kathmandu',
};

/** Places close to the simulated current position, offered without searching. */
export const NEARBY_LOCATIONS: readonly AppLocation[] = [DETECTED_LOCATION, JAWALAKHEL_LOCATION, PULCHOWK_LOCATION];

export const INITIAL_SAVED_ADDRESSES: readonly AppLocation[] = [HOME_LOCATION, WORK_LOCATION];

/**
 * Where the map pin can land. There is no real map: moving the pin steps
 * through these, as if each drag had settled on the next building.
 */
export const MAP_SPOTS: readonly AppLocation[] = [
  { id: 'spot-euro-school', name: 'Bagdol', address: 'Euro School, Bagdol, Lalitpur', areaId: 'lalitpur' },
  {
    id: 'spot-saathi-sewa',
    name: 'Bagdol',
    address: 'Sundhara Saathi Sewa Office, Bagdol Road, Bagdol, Lalitpur',
    areaId: 'lalitpur',
  },
  { id: 'spot-ekta-marg', name: 'Bagdol', address: 'Ekta Marg, Bagdol, Lalitpur', areaId: 'lalitpur' },
  { id: 'spot-tiger-futsal', name: 'Bagdol', address: 'Tiger Futsal, Inar Chowk Marg, Lalitpur', areaId: 'lalitpur' },
];

/** A pin dropped a long way from the user, to show the distance warning. */
export const FAR_MAP_SPOT: AppLocation = {
  id: 'spot-far',
  name: 'Bhaktapur',
  address: 'Bhaktapur Durbar Square, Bhaktapur',
  farAwayKm: 14,
  areaId: 'kathmandu',
};

/** Everything the picker's search can find. */
export const SEARCHABLE_LOCATIONS: readonly AppLocation[] = [
  HOME_LOCATION,
  WORK_LOCATION,
  THAMEL_LOCATION,
  { id: 'patan-dhoka', name: 'Patan Dhoka', address: 'Patan Dhoka Road, Lalitpur, Nepal', distance: '1.5 km', areaId: 'lalitpur' },
  JAWALAKHEL_LOCATION,
  PULCHOWK_LOCATION,
  { id: 'boudha', name: 'Boudha', address: 'Boudhanath Sadak, Kathmandu, Nepal', distance: '9.1 km', areaId: 'kathmandu' },
  { id: 'lazimpat', name: 'Lazimpat', address: 'Lazimpat Road, Kathmandu, Nepal', distance: '6.2 km', areaId: 'kathmandu' },
  NOT_SERVICEABLE_LOCATION,
  DETECTED_LOCATION,
  LONG_ADDRESS_LOCATION,
];

export const INITIAL_RECENT_LOCATIONS: readonly AppLocation[] = [HOME_LOCATION, WORK_LOCATION, THAMEL_LOCATION];

/** The short name of a place in the picker: the nickname if there is one, otherwise the locality. */
export function getLocationLabel(location: AppLocation): string {
  return location.label ?? location.name;
}

export function searchLocations(query: string): AppLocation[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return SEARCHABLE_LOCATIONS.filter((location) =>
    `${location.label ?? ''} ${location.name} ${location.address}`.toLowerCase().includes(needle),
  );
}

export interface NearbyStore {
  id: string;
  name: string;
  category: string;
  distance: string;
}

export interface AreaDiscovery {
  /** Area name used in section titles. */
  name: string;
  products: readonly HomeProduct[];
  stores: readonly NearbyStore[];
}

/** What "nearby" means in each area. Switching location swaps the whole set, distances included. */
export const AREA_DISCOVERY: Record<AreaId, AreaDiscovery> = {
  lalitpur: {
    name: 'Lalitpur',
    products: [
      { id: 'trimmer', name: 'TrimMaster Pro 3000', price: npr(1000), distance: '0.4 KM', featured: true },
      {
        id: 'chair',
        name: 'Ergonomics Office Chair Contemporary Design S-313 Series',
        price: npr(14850),
        photo: 'chair',
        distance: '1.6 KM',
        featured: true,
      },
      {
        id: 'cooling-pad',
        name: 'Laptop Cooling Pad 4 Fans Adjustable 10 Inch to 17 Inch Notebook Cooler',
        price: npr(1975),
        photo: 'coolingPad',
        distance: '2.1 KM',
        featured: true,
      },
    ],
    stores: [
      { id: 'patan-electronics', name: 'Patan Electronics', category: 'Electronics', distance: '0.4 KM' },
      { id: 'mangal-handicrafts', name: 'Mangal Bazaar Handicrafts', category: 'Arts & Handicrafts', distance: '0.7 KM' },
      { id: 'jawalakhel-fitness', name: 'Jawalakhel Fitness Store', category: 'Health & Fitness', distance: '1.9 KM' },
    ],
  },
  kathmandu: {
    name: 'Kathmandu',
    products: [
      {
        id: 'speaker',
        name: 'New Xiaomi Outdoor Bluetooth Speaker Camp 40W',
        price: npr(19949),
        photo: 'speaker',
        distance: '0.3 KM',
        featured: true,
      },
      {
        id: 'bangle',
        name: 'Golden metal bangle nepali cultural bala',
        price: npr(351),
        photo: 'bangle',
        distance: '0.9 KM',
      },
      {
        id: 'creatine',
        name: 'Wellcore Pure Micronised Creatine Monohydrate Powder 250g',
        price: npr(1000),
        photo: 'creatine',
        distance: '2.4 KM',
      },
    ],
    stores: [
      { id: 'downtown-electronics', name: 'Downtown Electronics Store', category: 'Electronics', distance: '0.3 KM' },
      { id: 'thamel-outdoor', name: 'Thamel Outdoor Gear', category: 'Sports & Outdoors', distance: '1.1 KM' },
      { id: 'newroad-jewellers', name: 'New Road Jewellers', category: 'Jewellery', distance: '1.8 KM' },
    ],
  },
};

/** The line under "Shopping from" in the app bar, e.g. "New Baneshwor, Kathmandu". */
export function getShoppingFromText(location: AppLocation): string {
  return location.appBarText ?? `${location.name}, ${AREA_DISCOVERY[location.areaId].name}`;
}
