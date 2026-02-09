import type { Umi } from '@metaplex-foundation/umi';
import {
  generateSigner,
  publicKey,
  transactionBuilder,
} from '@metaplex-foundation/umi';
import { setComputeUnitLimit } from '@metaplex-foundation/mpl-toolbox';
import {
  initializeV2,
  addLaunchPoolBucketV2,
  addRaydiumCpmmBucketV2,
  finalizeV2,
  depositLaunchPoolV2,
  withdrawLaunchPoolV2,
  claimLaunchPoolV2,
  findGenesisAccountV2Pda,
  findLaunchPoolBucketV2Pda,
  findRaydiumCpmmBucketV2Pda,
  findRaydiumBucketSignerPda,
} from '@metaplex-foundation/genesis';
import type { ConditionArgs } from '@metaplex-foundation/genesis';
import type { CreateTokenParams } from '@/types';

/**
 * Build a TimeAbsolute condition with the correct shape expected
 * by the Genesis on-chain program.
 */
function makeTimeAbsoluteCondition(unixTimestamp: bigint): ConditionArgs {
  return {
    __kind: 'TimeAbsolute',
    padding: Array(47).fill(0),
    time: unixTimestamp,
    triggeredTimestamp: null,
  };
}

/**
 * Create a full token launch: initialize mint + genesis, add launchpool bucket,
 * add raydium bucket, and finalize. Each step is a separate transaction with
 * a compute budget of 400,000 units.
 */
export async function createTokenLaunch(
  umi: Umi,
  params: CreateTokenParams
): Promise<{ mint: string; genesisAccount: string }> {
  const baseMint = generateSigner(umi);

  // ---- Step 1: Initialize ----
  const initTx = transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      initializeV2(umi, {
        baseMint,
        fundingMode: 0,
        totalSupplyBaseToken: params.totalSupply,
        name: params.name,
        uri: params.uri,
        symbol: params.symbol,
        decimals: params.decimals,
      })
    );
  await initTx.sendAndConfirm(umi);

  // Derive the genesis account PDA
  const genesisAccountPda = findGenesisAccountV2Pda(umi, {
    baseMint: publicKey(baseMint),
    genesisIndex: 0,
  });
  const genesisAccountKey = publicKey(genesisAccountPda);
  const baseMintKey = publicKey(baseMint);

  // ---- Step 2: Add LaunchPool Bucket (index 0) ----
  const now = BigInt(Math.floor(Date.now() / 1000));
  const depositStart = now;
  const depositEnd = now + BigInt(params.depositDurationSeconds);
  const claimStart = depositEnd + BigInt(params.claimDelaySeconds);
  const claimEnd = claimStart + BigInt(86400 * 30); // 30 day claim window

  const addLaunchPoolTx = transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      addLaunchPoolBucketV2(umi, {
        genesisAccount: genesisAccountPda,
        baseMint: baseMintKey,
        bucketIndex: 0,
        baseTokenAllocation: params.launchPoolBaseTokenAllocation,
        depositStartCondition: makeTimeAbsoluteCondition(depositStart),
        depositEndCondition: makeTimeAbsoluteCondition(depositEnd),
        claimStartCondition: makeTimeAbsoluteCondition(claimStart),
        claimEndCondition: makeTimeAbsoluteCondition(claimEnd),
      })
    );
  await addLaunchPoolTx.sendAndConfirm(umi);

  // ---- Step 3: Add Raydium CPMM Bucket (index 1) ----
  const raydiumBucketPda = findRaydiumCpmmBucketV2Pda(umi, {
    genesisAccount: genesisAccountKey,
    bucketIndex: 1,
  });
  const raydiumBucketSignerPda = findRaydiumBucketSignerPda(umi, {
    bucket: publicKey(raydiumBucketPda),
  });

  const addRaydiumTx = transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      addRaydiumCpmmBucketV2(umi, {
        genesisAccount: genesisAccountPda,
        baseMint: baseMintKey,
        bucket: raydiumBucketPda,
        bucketSigner: raydiumBucketSignerPda,
        bucketIndex: 1,
        baseTokenAllocation: params.raydiumBaseTokenAllocation,
        startCondition: makeTimeAbsoluteCondition(claimStart),
      })
    );
  await addRaydiumTx.sendAndConfirm(umi);

  // ---- Step 4: Finalize ----
  const launchPoolBucketPda = findLaunchPoolBucketV2Pda(umi, {
    genesisAccount: genesisAccountKey,
    bucketIndex: 0,
  });

  const finalizeTx = transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      finalizeV2(umi, {
        baseMint: baseMintKey,
        genesisAccount: genesisAccountPda,
      }).addRemainingAccounts([
        {
          pubkey: publicKey(launchPoolBucketPda),
          isSigner: false,
          isWritable: true,
        },
        {
          pubkey: publicKey(raydiumBucketPda),
          isSigner: false,
          isWritable: true,
        },
      ])
    );
  await finalizeTx.sendAndConfirm(umi);

  return {
    mint: baseMintKey.toString(),
    genesisAccount: genesisAccountKey.toString(),
  };
}

/**
 * Deposit SOL (wrapped) into a launchpool bucket at index 0.
 */
export async function depositToLaunchPool(
  umi: Umi,
  genesisAccount: string,
  baseMint: string,
  amount: bigint
): Promise<void> {
  const genesisAccountKey = publicKey(genesisAccount);
  const baseMintKey = publicKey(baseMint);

  const bucketPda = findLaunchPoolBucketV2Pda(umi, {
    genesisAccount: genesisAccountKey,
    bucketIndex: 0,
  });

  const tx = transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      depositLaunchPoolV2(umi, {
        genesisAccount: genesisAccountKey,
        bucket: bucketPda,
        baseMint: baseMintKey,
        amountQuoteToken: amount,
      })
    );
  await tx.sendAndConfirm(umi);
}

/**
 * Withdraw SOL from a launchpool bucket at index 0.
 */
export async function withdrawFromLaunchPool(
  umi: Umi,
  genesisAccount: string,
  baseMint: string,
  amount: bigint
): Promise<void> {
  const genesisAccountKey = publicKey(genesisAccount);
  const baseMintKey = publicKey(baseMint);

  const bucketPda = findLaunchPoolBucketV2Pda(umi, {
    genesisAccount: genesisAccountKey,
    bucketIndex: 0,
  });

  const tx = transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      withdrawLaunchPoolV2(umi, {
        genesisAccount: genesisAccountKey,
        bucket: bucketPda,
        baseMint: baseMintKey,
        amountQuoteToken: amount,
      })
    );
  await tx.sendAndConfirm(umi);
}

/**
 * Claim tokens from a launchpool bucket at index 0.
 */
export async function claimFromLaunchPool(
  umi: Umi,
  genesisAccount: string,
  baseMint: string
): Promise<void> {
  const genesisAccountKey = publicKey(genesisAccount);
  const baseMintKey = publicKey(baseMint);

  const bucketPda = findLaunchPoolBucketV2Pda(umi, {
    genesisAccount: genesisAccountKey,
    bucketIndex: 0,
  });

  const tx = transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      claimLaunchPoolV2(umi, {
        genesisAccount: genesisAccountKey,
        bucket: bucketPda,
        baseMint: baseMintKey,
      })
    );
  await tx.sendAndConfirm(umi);
}

/**
 * Determine the current status of a launch based on its time conditions.
 */
export function getLaunchStatus(
  depositStart: bigint,
  depositEnd: bigint,
  claimStart: bigint,
  claimEnd: bigint
): 'depositing' | 'claiming' | 'graduated' | 'ended' | 'failed' {
  const now = BigInt(Math.floor(Date.now() / 1000));

  if (now < depositStart) {
    return 'depositing'; // upcoming, show as depositing
  }
  if (now >= depositStart && now < depositEnd) {
    return 'depositing';
  }
  if (now >= depositEnd && now < claimStart) {
    return 'graduated'; // between deposit end and claim start
  }
  if (now >= claimStart && now < claimEnd) {
    return 'claiming';
  }
  return 'ended';
}

/**
 * Format lamports to a human-readable SOL string.
 */
export function formatSol(lamports: bigint): string {
  const sol = Number(lamports) / 1e9;
  if (sol >= 1_000_000) {
    return `${(sol / 1_000_000).toFixed(2)}M SOL`;
  }
  if (sol >= 1_000) {
    return `${(sol / 1_000).toFixed(2)}K SOL`;
  }
  return `${sol.toFixed(4)} SOL`;
}

/**
 * Format a token amount with M/K suffixes.
 */
export function formatTokenAmount(amount: bigint, decimals: number): string {
  const value = Number(amount) / Math.pow(10, decimals);
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(2)}K`;
  }
  return value.toFixed(2);
}

/**
 * Convert a SOL amount (as a number) to lamports (as a bigint).
 */
export function solToLamports(sol: number): bigint {
  return BigInt(Math.round(sol * 1e9));
}
