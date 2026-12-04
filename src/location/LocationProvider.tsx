import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import {
  AREA_DISCOVERY,
  HOME_LOCATION,
  INITIAL_RECENT_LOCATIONS,
  INITIAL_SAVED_ADDRESSES,
  type AppLocation,
  type AreaDiscovery,
} from '../mocks/locations';

/** How many recent locations the picker keeps. */
const MAX_RECENTS = 4;

export interface LocationContextValue {
  /** The location the app is browsing in. */
  selected: AppLocation;
  /** Most recently chosen first. */
  recents: readonly AppLocation[];
  /** Addresses the user saved with a name, such as Home and Work. */
  savedAddresses: readonly AppLocation[];
  /** Nearby products and stores for the selected location's area. */
  discovery: AreaDiscovery;
  selectLocation: (location: AppLocation) => void;
  /** Adds an address, or replaces the saved one with the same id. */
  saveAddress: (address: AppLocation) => void;
  deleteAddress: (id: string) => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

/**
 * The one selected location for the whole app, with its saved addresses, held
 * in local state. Screens read it from here instead of keeping their own copy,
 * so a change shows up everywhere at once. Nothing is persisted or sent anywhere.
 */
export function LocationProvider({ children }: PropsWithChildren) {
  const [selected, setSelected] = useState<AppLocation>(HOME_LOCATION);
  const [recents, setRecents] = useState<readonly AppLocation[]>(INITIAL_RECENT_LOCATIONS);
  const [savedAddresses, setSavedAddresses] = useState<readonly AppLocation[]>(INITIAL_SAVED_ADDRESSES);

  const selectLocation = useCallback((location: AppLocation) => {
    setSelected(location);
    setRecents((current) => [location, ...current.filter((entry) => entry.id !== location.id)].slice(0, MAX_RECENTS));
  }, []);

  const saveAddress = useCallback((address: AppLocation) => {
    setSavedAddresses((current) =>
      current.some((entry) => entry.id === address.id)
        ? current.map((entry) => (entry.id === address.id ? address : entry))
        : [...current, address],
    );
    // An edit to the address being shopped from shows in the app bar straight away.
    setSelected((current) => (current.id === address.id ? address : current));
  }, []);

  const deleteAddress = useCallback((id: string) => {
    setSavedAddresses((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const value = useMemo<LocationContextValue>(
    () => ({
      selected,
      recents,
      savedAddresses,
      discovery: AREA_DISCOVERY[selected.areaId],
      selectLocation,
      saveAddress,
      deleteAddress,
    }),
    [deleteAddress, recents, saveAddress, savedAddresses, selectLocation, selected],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useSelectedLocation(): LocationContextValue {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useSelectedLocation must be used within a LocationProvider');
  return context;
}
