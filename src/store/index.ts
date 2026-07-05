import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  role: 'admin' | 'store_manager' | 'procurement_manager' | 'warehouse_staff';
  full_name: string;
}

interface AppState {
  user: User | null;
  sidebarOpen: boolean;
  darkMode: boolean;
  currentPage: string;
  notifications: number;
  setUser: (user: User | null) => void;
  toggleSidebar: () => void;
  toggleDarkMode: () => void;
  setCurrentPage: (page: string) => void;
  setNotificationCount: (count: number) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      sidebarOpen: true,
      darkMode: false,
      currentPage: 'dashboard',
      notifications: 0,
      setUser: (user) => set({ user }),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
      setCurrentPage: (page) => set({ currentPage: page }),
      setNotificationCount: (count) => set({ notifications: count }),
    }),
    {
      name: 'inventory-app-storage',
      partialize: (state) => ({ darkMode: state.darkMode }),
    }
  )
);

export type { User, AppState };
