import { create } from 'zustand';
import type { TokenLaunch, UserDeposit } from '@/types';

interface TokenStore {
  launches: TokenLaunch[];
  userDeposits: UserDeposit[];
  loading: boolean;
  error: string | null;
  setLaunches: (launches: TokenLaunch[]) => void;
  setUserDeposits: (deposits: UserDeposit[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addLaunch: (launch: TokenLaunch) => void;
}

export const useTokenStore = create<TokenStore>((set) => ({
  launches: [],
  userDeposits: [],
  loading: false,
  error: null,
  setLaunches: (launches) => set({ launches }),
  setUserDeposits: (deposits) => set({ userDeposits: deposits }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  addLaunch: (launch) =>
    set((state) => ({ launches: [launch, ...state.launches] })),
}));
