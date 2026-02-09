'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useUmi } from '@/providers/UmiProvider';
import { useTokenStore } from '@/stores/tokenStore';
import {
  getGenesisAccountV2GpaBuilder,
  findLaunchPoolBucketV2Pda,
  safeFetchLaunchPoolBucketV2,
  Key,
} from '@metaplex-foundation/genesis';
import { publicKey } from '@metaplex-foundation/umi';
import { getLaunchStatus } from '@/lib/genesis';
import type { TokenLaunch } from '@/types';

const REFRESH_INTERVAL_MS = 15_000;

export function useTokenFeed() {
  const umi = useUmi();
  const { launches, setLaunches } = useTokenStore();
  const loadingRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    useTokenStore.getState().setLoading(true);

    try {
      // Fetch all GenesisAccountV2 accounts via GPA builder filtering by key discriminator
      const genesisAccounts = await getGenesisAccountV2GpaBuilder(umi)
        .whereField('key', Key.GenesisAccountV2)
        .getDeserialized();

      const launchResults: TokenLaunch[] = [];

      for (const genesis of genesisAccounts) {
        try {
          const genesisPublicKey = publicKey(genesis.publicKey);

          // Derive and fetch the launchpool bucket at index 0
          const bucketPda = findLaunchPoolBucketV2Pda(umi, {
            genesisAccount: genesisPublicKey,
            bucketIndex: 0,
          });

          const bucket = await safeFetchLaunchPoolBucketV2(umi, bucketPda);
          if (!bucket) continue;

          // Extract time conditions from the bucket
          let depositStart = 0n;
          let depositEnd = 0n;
          let claimStart = 0n;
          let claimEnd = 0n;

          if (bucket.depositStartCondition.__kind === 'TimeAbsolute') {
            depositStart = bucket.depositStartCondition.time;
          }
          if (bucket.depositEndCondition.__kind === 'TimeAbsolute') {
            depositEnd = bucket.depositEndCondition.time;
          }
          if (bucket.claimStartCondition.__kind === 'TimeAbsolute') {
            claimStart = bucket.claimStartCondition.time;
          }
          if (bucket.claimEndCondition.__kind === 'TimeAbsolute') {
            claimEnd = bucket.claimEndCondition.time;
          }

          const status = getLaunchStatus(
            depositStart,
            depositEnd,
            claimStart,
            claimEnd
          );

          launchResults.push({
            genesisAccount: genesis.publicKey.toString(),
            mint: genesis.baseMint.toString(),
            name: '', // Token metadata not stored on GenesisAccountV2 directly
            symbol: '',
            uri: '',
            totalSupply: genesis.totalSupplyBaseToken,
            solRaised: bucket.quoteTokenDepositTotal,
            depositCount: bucket.depositCount,
            claimCount: bucket.claimCount,
            status,
            depositStart,
            depositEnd,
            claimStart,
            claimEnd,
            baseTokenAllocation: bucket.bucket.baseTokenAllocation,
            weightedTotal: bucket.weightedQuoteTokenTotal,
            authority: genesis.authority.toString(),
          });
        } catch {
          // Skip accounts that fail to deserialize or fetch
          continue;
        }
      }

      setLaunches(launchResults);
      useTokenStore.getState().setError(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to fetch launches';
      useTokenStore.getState().setError(message);
    } finally {
      loadingRef.current = false;
      useTokenStore.getState().setLoading(false);
    }
  }, [umi, setLaunches]);

  useEffect(() => {
    refresh();

    intervalRef.current = setInterval(refresh, REFRESH_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [refresh]);

  return {
    launches,
    loading: useTokenStore.getState().loading,
    refresh,
  };
}
