import { create } from 'zustand';
import { bindAuthCallbacks, performSilentRefresh, setAccessToken } from '../services/api.js';
import { authService } from '../services/authService.js';
import { coupleService } from '../services/coupleService.js';
import { userService } from '../services/userService.js';

export const useAuthStore = create((set, get) => {
  bindAuthCallbacks({
    onUpdate: (data) => {
      set({
        user: data.user,
        couple: data.couple || null,
        isAuthenticated: true,
        isBootstrapping: false,
      });
    },
    onClear: () => {
      set({
        user: null,
        couple: null,
        isAuthenticated: false,
        isBootstrapping: false,
      });
    },
  });

  return {
    user: null,
    couple: null,
    isAuthenticated: false,
    isBootstrapping: true,

    bootstrap: async () => {
      try {
        await performSilentRefresh();
      } catch {
        set({ user: null, couple: null, isAuthenticated: false, isBootstrapping: false });
      }
    },

    applyAuthPayload: (payload) => {
      setAccessToken(payload.accessToken);
      set({
        user: payload.user,
        couple: payload.couple || null,
        isAuthenticated: true,
        isBootstrapping: false,
      });
    },

    setUser: (user) => set({ user }),
    setCouple: (couple) => set({ couple }),

    refreshProfile: async () => {
      const [user, couple] = await Promise.all([userService.getMe(), coupleService.getMyCouple()]);
      set({ user, couple });
      return { user, couple };
    },

    logout: async () => {
      try {
        await authService.logout();
      } finally {
        setAccessToken(null);
        set({ user: null, couple: null, isAuthenticated: false });
      }
    },

    logoutAll: async () => {
      try {
        await authService.logoutAll();
      } finally {
        setAccessToken(null);
        set({ user: null, couple: null, isAuthenticated: false });
      }
    },

    clearLocal: () => {
      setAccessToken(null);
      set({ user: null, couple: null, isAuthenticated: false });
    },
  };
});
