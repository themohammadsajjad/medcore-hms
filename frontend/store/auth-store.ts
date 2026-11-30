import { create } from 'zustand';
import type { User } from '@medcore/types';
import { DEMO_ENABLED, DEMO_USERS } from '@/constants/demo-users';

const SESSION_KEY = 'medcore-demo-session';
const SESSION_DURATION = 30 * 60 * 1000;

interface AuthState {
  user: User | null;
  expiresAt: number | null;
  ready: boolean;
  setUser: (user: User) => void;
  restoreSession: () => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  expiresAt: null,
  ready: false,

  setUser: (user) => {
    if (!DEMO_ENABLED) return;

    const account = DEMO_USERS.find((item) => item.id === user.id);

    if (!account) return;

    const expiresAt = Date.now() + SESSION_DURATION;

    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId: account.id, expiresAt }));

    set({ user: account, expiresAt, ready: true });
  },

  restoreSession: () => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);

      if (DEMO_ENABLED && raw) {
        const session = JSON.parse(raw);

        const account = DEMO_USERS.find((item) => item.id === session.userId);

        if (
          account &&
          typeof session.expiresAt === 'number' &&
          session.expiresAt > Date.now() &&
          session.expiresAt <= Date.now() + SESSION_DURATION
        ) {
          set({
            user: account,
            expiresAt: session.expiresAt,
            ready: true,
          });
          return;
        }
      }

      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Invalid or unavailable browser storage is treated as signed out.
    }

    set({ user: null, expiresAt: null, ready: true });
  },

  clearSession: () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Clear in-memory state even if storage is unavailable.
    }

    set({ user: null, expiresAt: null, ready: true });
  },
}));
