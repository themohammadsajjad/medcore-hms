import { create } from 'zustand';

interface SidebarState {
  collapsed: boolean;
  mobileOpen: boolean;
  toggleSidebar: () => void;
  setMobileOpen: (open: boolean) => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  collapsed: false,
  mobileOpen: false,

  toggleSidebar: () =>
    set((state) => ({
      collapsed: !state.collapsed,
    })),

  setMobileOpen: (mobileOpen) => set({ mobileOpen }),
}));
