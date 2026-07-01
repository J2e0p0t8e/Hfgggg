import { create } from 'zustand';
import { api } from '@/lib/api';
import type { SavingsGoal } from '@/types';

interface SavingsState {
  goals: SavingsGoal[];
  isLoading: boolean;
  error: string | null;

  fetchGoals: () => Promise<void>;
  createGoal: (payload: {
    name: string;
    emoji: string;
    targetAmountSats: number;
    lockedUntil: string;
  }) => Promise<SavingsGoal>;
  deposit: (id: string, amountSats: number) => Promise<SavingsGoal>;
  unlock: (id: string) => Promise<SavingsGoal>;
}

export const useSavingsStore = create<SavingsState>((set, get) => ({
  goals: [],
  isLoading: false,
  error: null,

  fetchGoals: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get<SavingsGoal[]>('/api/savings');
      set({ goals: data });
    } catch (e: any) {
      set({ error: e?.message ?? 'Erreur réseau' });
    } finally {
      set({ isLoading: false });
    }
  },

  createGoal: async (payload) => {
    const { data } = await api.post<SavingsGoal>('/api/savings', payload);
    set((s) => ({ goals: [data, ...s.goals] }));
    return data;
  },

  deposit: async (id, amountSats) => {
    const { data } = await api.post<SavingsGoal>(`/api/savings/${id}/deposit`, {
      amountSats,
    });
    set((s) => ({
      goals: s.goals.map((g) => (g.id === id ? data : g)),
    }));
    return data;
  },

  unlock: async (id) => {
    const { data } = await api.post<SavingsGoal>(`/api/savings/${id}/unlock`);
    set((s) => ({
      goals: s.goals.map((g) => (g.id === id ? data : g)),
    }));
    return data;
  },
}));
