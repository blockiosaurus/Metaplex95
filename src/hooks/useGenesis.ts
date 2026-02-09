'use client';

import { useState, useCallback } from 'react';
import { useUmi } from '@/providers/UmiProvider';
import {
  createTokenLaunch,
  depositToLaunchPool,
  withdrawFromLaunchPool,
  claimFromLaunchPool,
} from '@/lib/genesis';
import type { CreateTokenParams } from '@/types';

interface UseGenesisReturn {
  loading: boolean;
  error: string | null;
  createLaunch: (
    params: CreateTokenParams
  ) => Promise<{ mint: string; genesisAccount: string } | null>;
  deposit: (
    genesisAccount: string,
    baseMint: string,
    amount: bigint
  ) => Promise<boolean>;
  withdraw: (
    genesisAccount: string,
    baseMint: string,
    amount: bigint
  ) => Promise<boolean>;
  claim: (genesisAccount: string, baseMint: string) => Promise<boolean>;
}

export function useGenesis(): UseGenesisReturn {
  const umi = useUmi();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createLaunch = useCallback(
    async (
      params: CreateTokenParams
    ): Promise<{ mint: string; genesisAccount: string } | null> => {
      setLoading(true);
      setError(null);
      document.body.classList.add('waiting');
      try {
        const result = await createTokenLaunch(umi, params);
        return result;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to create launch';
        setError(message);
        return null;
      } finally {
        setLoading(false);
        document.body.classList.remove('waiting');
      }
    },
    [umi]
  );

  const deposit = useCallback(
    async (
      genesisAccount: string,
      baseMint: string,
      amount: bigint
    ): Promise<boolean> => {
      setLoading(true);
      setError(null);
      document.body.classList.add('waiting');
      try {
        await depositToLaunchPool(umi, genesisAccount, baseMint, amount);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to deposit';
        setError(message);
        return false;
      } finally {
        setLoading(false);
        document.body.classList.remove('waiting');
      }
    },
    [umi]
  );

  const withdraw = useCallback(
    async (
      genesisAccount: string,
      baseMint: string,
      amount: bigint
    ): Promise<boolean> => {
      setLoading(true);
      setError(null);
      document.body.classList.add('waiting');
      try {
        await withdrawFromLaunchPool(umi, genesisAccount, baseMint, amount);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to withdraw';
        setError(message);
        return false;
      } finally {
        setLoading(false);
        document.body.classList.remove('waiting');
      }
    },
    [umi]
  );

  const claim = useCallback(
    async (genesisAccount: string, baseMint: string): Promise<boolean> => {
      setLoading(true);
      setError(null);
      document.body.classList.add('waiting');
      try {
        await claimFromLaunchPool(umi, genesisAccount, baseMint);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to claim';
        setError(message);
        return false;
      } finally {
        setLoading(false);
        document.body.classList.remove('waiting');
      }
    },
    [umi]
  );

  return { loading, error, createLaunch, deposit, withdraw, claim };
}
