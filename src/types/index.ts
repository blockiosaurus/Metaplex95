export interface TokenLaunch {
  genesisAccount: string;
  mint: string;
  name: string;
  symbol: string;
  uri: string;
  totalSupply: bigint;
  solRaised: bigint;
  depositCount: bigint;
  claimCount: bigint;
  status: 'depositing' | 'claiming' | 'graduated' | 'ended' | 'failed';
  depositStart: bigint;
  depositEnd: bigint;
  claimStart: bigint;
  claimEnd: bigint;
  baseTokenAllocation: bigint;
  weightedTotal: bigint;
  authority: string;
}

export interface UserDeposit {
  mint: string;
  name: string;
  symbol: string;
  depositPda: string;
  amountDeposited: bigint;
  weightedAmount: bigint;
  claimed: boolean;
  refunded: boolean;
  estimatedTokens: bigint;
}

export interface CreateTokenParams {
  name: string;
  symbol: string;
  uri: string;
  totalSupply: bigint;
  decimals: number;
  depositDurationSeconds: number;
  claimDelaySeconds: number;
  raydiumBaseTokenAllocation: bigint;
  launchPoolBaseTokenAllocation: bigint;
}
