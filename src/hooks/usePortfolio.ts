'use client';

import type { UserDeposit } from '@/types';

interface UsePortfolioReturn {
  deposits: UserDeposit[];
  loading: boolean;
}

/**
 * Placeholder hook for user portfolio/deposits.
 * Will be implemented in a future task to fetch the user's
 * LaunchPoolDepositV2 PDAs and compute estimated token allocations.
 */
export function usePortfolio(): UsePortfolioReturn {
  return {
    deposits: [],
    loading: false,
  };
}
