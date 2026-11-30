import { create } from 'zustand';
import type { User } from '@medcore/types';

interface AuthState {
  user: User | null;
  setUser: (user: User) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,

  setUser: (user) => set({ user }),

  clearSession: () => set({ user: null }),
}));
