import { create } from 'zustand';
import { applyTheme } from '../theme/theme';

applyTheme();

export const useThemeStore = create((set) => ({
  preference: 'light',
  resolvedTheme: 'light',
  fontSize: 'medium',
  wallpaper: 'pure-white',

  setThemePreference: () => {
    applyTheme();
    set({ preference: 'light', resolvedTheme: 'light' });
  },

  syncSystemTheme: () => {
    applyTheme();
    set({ resolvedTheme: 'light' });
  },

  setFontSize: (fontSize) => set({ fontSize }),
  setWallpaper: (wallpaper) => set({ wallpaper }),
}));
