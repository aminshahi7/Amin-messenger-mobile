import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { Colors } from '@/constants/theme';
import type { Palette, ThemeName } from '@/constants/theme';

type ThemeContextValue = {
  theme: ThemeName;
  colors: Palette;
  setTheme: (theme: ThemeName) => Promise<void>;
};

const STORAGE_KEY = 'amin-messenger-theme';
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const [theme, setThemeState] = useState<ThemeName>('light');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (active && saved === 'dark') setThemeState('dark');
      })
      .catch((error: unknown) => console.error('Could not load theme preference:', error));
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<ThemeContextValue>(() => ({
    theme,
    colors: Colors[theme],
    async setTheme(nextTheme) {
      await AsyncStorage.setItem(STORAGE_KEY, nextTheme);
      setThemeState(nextTheme);
    },
  }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme must be used within AppThemeProvider.');
  return context;
}
