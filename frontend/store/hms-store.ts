import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createAdminData, type AdminData } from '@/lib/admin-demo';

interface HmsState {
  data: AdminData;
  update: (fn: (data: AdminData) => AdminData) => void;
}
// Demo records are shared across role sessions in this browser tab only.
export const useHmsStore = create<HmsState>()(
  persist(
    (set) => ({
      data: createAdminData(new Date().toISOString().slice(0, 10)),
      update: (fn) => set((state) => ({ data: fn(state.data) })),
    }),
    {
      name: 'medcore-fictional-hms-v1',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ data: state.data }),
    },
  ),
);
