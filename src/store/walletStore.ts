import { create } from 'zustand';
import { api } from '@/lib/api';
import type { Transaction } from '@/types';

interface WalletState {
  balanceSats: number;
  balanceXof: number;
  transactions: Transaction[];
  isLoading: boolean;
  rate: number; // 1 sat en XOF

  fetchRate: () => Promise<void>;
  fetchBalance: () => Promise<void>;
  fetchTransactions: () => Promise<void>;
}

const FALLBACK_RATE = 0.33; // utilisé si /api/exchange/rate est inaccessible

export const useWalletStore = create<WalletState>((set, get) => ({
  balanceSats: 0,
  balanceXof: 0,
  transactions: [],
  isLoading: false,
  rate: FALLBACK_RATE,

  fetchRate: async () => {
    try {
      const { data } = await api.get<{ satToXof: number }>('/api/exchange/rate');
      set({ rate: data.satToXof });
    } catch {
      // garde la valeur fallback
    }
  },

  fetchBalance: async () => {
    set({ isLoading: true });
    try {
      const { data } = await api.get<{ balanceSats: number }>('/api/wallet/balance');
      const rate = get().rate;
      set({
        balanceSats: data.balanceSats,
        balanceXof: Math.round(data.balanceSats * rate),
      });
    } catch (e: any) {
      // Wallet non encore créé → le provisionner silencieusement
      if (e?.response?.status === 404) {
        try {
          await api.post('/api/users/provision');
          // Réessayer une fois après provision
          const { data } = await api.get<{ balanceSats: number }>('/api/wallet/balance');
          const rate = get().rate;
          set({
            balanceSats: data.balanceSats,
            balanceXof: Math.round(data.balanceSats * rate),
          });
        } catch {
          // toujours inchangé
        }
      }
    } finally {
      set({ isLoading: false });
    }
  },

  fetchTransactions: async () => {
    set({ isLoading: true });
    try {
      const { data } = await api.get<Transaction[]>('/api/wallet/transactions');
      set({ transactions: data });
    } catch {
      // transactions inchangées si erreur réseau
    } finally {
      set({ isLoading: false });
    }
  },
}));
