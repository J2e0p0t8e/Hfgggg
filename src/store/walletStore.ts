import { create } from 'zustand';
import { api } from '@/lib/api';
import type { Transaction } from '@/types';

interface WalletState {
  balanceSats: number;
  balanceXof: number;
  transactions: Transaction[];
  // ERR-005 : flags de chargement séparés pour éviter la race condition
  isLoadingBalance: boolean;
  isLoadingTransactions: boolean;
  /** Rétrocompatibilité — true si l'un ou l'autre est en chargement */
  isLoading: boolean;
  rate: number; // 1 sat en XOF

  fetchRate: () => Promise<void>;
  fetchBalance: () => Promise<void>;
  fetchTransactions: () => Promise<void>;
}

// ERR-014 / ERR-024 : fallback aligné sur le taux backend (≈ 0.65 XOF/sat pour BTC ≈ 65 000 000 XOF)
const FALLBACK_RATE = 0.65;

export const useWalletStore = create<WalletState>((set, get) => ({
  balanceSats: 0,
  balanceXof: 0,
  transactions: [],
  isLoadingBalance: false,
  isLoadingTransactions: false,
  isLoading: false,
  rate: FALLBACK_RATE,

  fetchRate: async () => {
    try {
      const { data } = await api.get<{ satToXof: number }>('/api/exchange/rate');
      if (data.satToXof && data.satToXof > 0) {
        set({ rate: data.satToXof });
      }
    } catch {
      // garde la valeur fallback — pas d'impact sur l'UX
    }
  },

  fetchBalance: async () => {
    set((s) => ({ isLoadingBalance: true, isLoading: true || s.isLoadingTransactions }));
    try {
      const { data } = await api.get<{ balanceSats: number }>('/api/wallet/balance');
      const rate = get().rate;
      set({
        balanceSats: data.balanceSats,
        balanceXof: Math.round(data.balanceSats * rate),
      });
    } catch (e: unknown) {
      // Wallet non encore créé → le provisionner silencieusement
      const status = (e as { response?: { status?: number } })?.response?.status;
      if (status === 404) {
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
      set((s) => ({ isLoadingBalance: false, isLoading: s.isLoadingTransactions }));
    }
  },

  fetchTransactions: async () => {
    set((s) => ({ isLoadingTransactions: true, isLoading: true || s.isLoadingBalance }));
    try {
      const { data } = await api.get<Transaction[]>('/api/wallet/transactions?limit=50');
      set({ transactions: data });
    } catch {
      // transactions inchangées si erreur réseau
    } finally {
      set((s) => ({ isLoadingTransactions: false, isLoading: s.isLoadingBalance }));
    }
  },
}));
