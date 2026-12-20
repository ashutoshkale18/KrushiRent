import React, { createContext, useContext, useState } from 'react';

export interface UserLocation {
  label: string;
  lat?: number;
  lng?: number;
  talukaId?: string;
  villageId?: string;
  isGps?: boolean;
}

interface LocationContextType {
  userLocation: UserLocation | null;
  setUserLocation: (loc: UserLocation | null) => void;
  isLocationModalOpen: boolean;
  setIsLocationModalOpen: (open: boolean) => void;
  openLocationPicker: () => void;
  closeLocationPicker: () => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

const STORAGE_KEY = 'kr_user_location';

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [userLocation, setUserLocationState] = useState<UserLocation | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const setUserLocation = (loc: UserLocation | null) => {
    setUserLocationState(loc);
    if (loc) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const openLocationPicker = () => setIsLocationModalOpen(true);
  const closeLocationPicker = () => setIsLocationModalOpen(false);

  return (
    <LocationContext.Provider
      value={{
        userLocation,
        setUserLocation,
        isLocationModalOpen,
        setIsLocationModalOpen,
        openLocationPicker,
        closeLocationPicker,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useUserLocation() {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useUserLocation must be used within a LocationProvider');
  }
  return context;
}
