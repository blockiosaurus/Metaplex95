import { publicKey } from '@metaplex-foundation/umi';

export const GENESIS_PROGRAM_ID = publicKey(
  process.env.NEXT_PUBLIC_GENESIS_PROGRAM_ID || 'GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B'
);
export const FEE_WALLET = publicKey('9kFjQsxtpBsaw8s7aUyiY3wazYDNgFP4Lj5rsBVVF8tb');
export const WRAPPED_SOL_MINT = publicKey('So11111111111111111111111111111111111111112');
export const SOLANA_NETWORK = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://api.devnet.solana.com';
export const DEFAULT_TOKEN_DECIMALS = 9;
export const DEFAULT_TOTAL_SUPPLY = 1_000_000_000n;
export const DEFAULT_DEPOSIT_FEE_BPS = 200n;
export const BPS_DIVISOR = 10_000n;
