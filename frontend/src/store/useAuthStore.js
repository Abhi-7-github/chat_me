import { create } from 'zustand';
import { authService, mapBackendUser } from '../services/authService';
import { chatService } from '../services/chatService';
import { socketService } from '../services/socketService';
import { useChatStore } from './useChatStore';

const AUTH_STORAGE_KEY = 'lee_chat_auth_session';

const emptyUser = {
  id: null,
  fullName: '',
  username: '',
  email: '',
  phone: '',
  about: '',
  avatarUrl: null,
  avatarColor: '#172D75',
  initials: 'LC',
  status: 'Offline',
};

function loadInitialAuth() {
  const token = authService.getAccessToken();
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw && token) {
      const parsed = JSON.parse(raw);
      return {
        isAuthenticated: Boolean(parsed.isAuthenticated),
        user: parsed.user || emptyUser,
      };
    }
  } catch {
    // ignore
  }
  return {
    isAuthenticated: false,
    user: emptyUser,
  };
}

const initial = loadInitialAuth();

async function connectAndHydrate() {
  const token = authService.getAccessToken();
  if (!token) return;
  await useChatStore.getState().hydrateFromBackend();
  const freshToken = authService.getAccessToken();
  if (freshToken) {
    socketService.connect(freshToken);
    useChatStore.getState().bindSocketListeners();
  }
}

if (initial.isAuthenticated) {
  setTimeout(() => {
    connectAndHydrate();
  }, 0);
}

export const useAuthStore = create((set) => ({
  isAuthenticated: initial.isAuthenticated,
  user: initial.user,

  loginSuccess: (user) => {
    let resolvedUser = user;
    if (!resolvedUser?.id) {
      try {
        const pendingRaw = localStorage.getItem('lee_chat_pending_user');
        if (pendingRaw) {
          resolvedUser = JSON.parse(pendingRaw);
          localStorage.removeItem('lee_chat_pending_user');
        }
      } catch {
        // ignore
      }
    }

    const nextUser = { ...emptyUser, ...resolvedUser };
    try {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ isAuthenticated: true, user: nextUser })
      );
    } catch {
      // ignore
    }
    set({ isAuthenticated: true, user: nextUser });
    connectAndHydrate();
  },

  logout: () => {
    authService.logout();
    socketService.disconnect();
    useChatStore.getState().resetStore();
    try {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ isAuthenticated: false, user: emptyUser })
      );
    } catch {
      // ignore
    }
    set({ isAuthenticated: false, user: emptyUser });
  },

  updateProfile: async (updates) => {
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
    });

    if (authService.getAccessToken()) {
      try {
        const res = await chatService.updateMyProfile({
          ...(updates.fullName !== undefined ? { displayName: updates.fullName } : {}),
          ...(updates.about !== undefined ? { bio: updates.about } : {}),
          ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl } : {}),
        });
        if (res?.user) {
          const mapped = mapBackendUser(res.user);
          set((state) => ({ user: { ...state.user, ...mapped } }));
        }
      } catch {
        // Keep optimistic local update if request fails
      }
    }
  },
}));
