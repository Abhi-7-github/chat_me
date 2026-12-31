import { create } from 'zustand';
import { defaultUser } from '../data/mockData';

const AUTH_STORAGE_KEY = 'lee_chat_auth_session';

function loadInitialAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        isAuthenticated: Boolean(parsed.isAuthenticated),
        user: parsed.user || defaultUser,
      };
    }
  } catch {
    // ignore
  }
  return {
    isAuthenticated: true,
    user: defaultUser,
  };
}

const initial = loadInitialAuth();

export const useAuthStore = create((set) => ({
  isAuthenticated: initial.isAuthenticated,
  user: initial.user,

  loginSuccess: (user) => {
    const nextUser = { ...defaultUser, ...user };
    try {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ isAuthenticated: true, user: nextUser })
      );
    } catch {
      // ignore
    }
    set({ isAuthenticated: true, user: nextUser });
  },

  logout: () => {
    try {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ isAuthenticated: false, user: defaultUser })
      );
    } catch {
      // ignore
    }
    set({ isAuthenticated: false });
  },

  updateProfile: (updates) =>
    set((state) => {
      const updated = { ...state.user, ...updates };
      try {
        localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ isAuthenticated: state.isAuthenticated, user: updated })
        );
      } catch {
        // ignore
      }
      return { user: updated };
    }),
}));
