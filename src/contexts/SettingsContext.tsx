import React, { createContext, useContext, useState, ReactNode } from 'react';

type GameSettings = {
  musicOn: boolean;
  sfxOn: boolean;
};

type SettingsContextType = {
  settings: GameSettings;
  toggleMusic: () => void;
  toggleSfx: () => void;
};

// Create context with default values
const SettingsContext = createContext<SettingsContextType>({
  settings: {
    musicOn: true,
    sfxOn: true,
  },
  toggleMusic: () => {},
  toggleSfx: () => {},
});

// Provider component
export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<GameSettings>({
    musicOn: true,
    sfxOn: true,
  });

  const toggleMusic = () => {
    setSettings((prev) => ({
      ...prev,
      musicOn: !prev.musicOn,
    }));
  };

  const toggleSfx = () => {
    setSettings((prev) => ({
      ...prev,
      sfxOn: !prev.sfxOn,
    }));
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        toggleMusic,
        toggleSfx,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

// Custom hook for easier context use
export const useSettings = () => useContext(SettingsContext); 