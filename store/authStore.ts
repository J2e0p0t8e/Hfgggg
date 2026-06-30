import { create } from "zustand";
import { api } from "@/lib/api";
import type { User } from "@/types";

interface AppUserState {
  appUser: User | null;
  isLoadingAppUser: boolean;
  fetchAppUser: () => Promise<void>;
  setAppUser: (user: User | null) => void;
  clearAppUser: () => void;
}

export const useAppUserStore = create<AppUserState>((set) => ({
  appUser: null,
  isLoadingAppUser: false,

  fetchAppUser: async () => {
    set({ isLoadingAppUser: true });
    try {
      const { data } = await api.get<User>("/api/users/me");
      set({ appUser: data });
    } catch {
      set({ appUser: null });
    } finally {
      set({ isLoadingAppUser: false });
    }
  },

  setAppUser: (user) => set({ appUser: user }),
  clearAppUser: () => set({ appUser: null }),
}));

// Alias de compatibilité — à migrer progressivement vers useAppUserStore
export const useAuthStore = useAppUserStore;
