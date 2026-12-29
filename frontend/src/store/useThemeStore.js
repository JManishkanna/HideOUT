import { create } from 'zustand';
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  readStoredThemeId,
} from '../utils/themes.js';

const initialThemeId = typeof window !== 'undefined' ? readStoredThemeId() : 'midnight-sanctuary';
if (typeof document !== 'undefined') {
  applyThemeToDocument(initialThemeId);
}

export const useThemeStore = create((set) => ({
  themeId: initialThemeId,
  setTheme: (nextThemeId) => {
    const theme = applyThemeToDocument(nextThemeId);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    set({ themeId: theme.id });
  },
}));
