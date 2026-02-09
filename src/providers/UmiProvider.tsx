'use client';

import { createContext, useContext, useMemo, ReactNode } from 'react';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { mplToolbox } from '@metaplex-foundation/mpl-toolbox';
import { mplTokenMetadata } from '@metaplex-foundation/mpl-token-metadata';
import { genesis } from '@metaplex-foundation/genesis';
import { walletAdapterIdentity } from '@metaplex-foundation/umi-signer-wallet-adapters';
import { useWallet } from '@solana/wallet-adapter-react';
import type { Umi } from '@metaplex-foundation/umi';
import { RPC_URL } from '@/lib/constants';

const UmiContext = createContext<Umi | null>(null);

export function UmiProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const umi = useMemo(() => {
    const u = createUmi(RPC_URL)
      .use(mplToolbox())
      .use(mplTokenMetadata())
      .use(genesis());
    if (wallet.publicKey) {
      u.use(walletAdapterIdentity(wallet));
    }
    return u;
  }, [wallet]);

  return <UmiContext.Provider value={umi}>{children}</UmiContext.Provider>;
}

export function useUmi(): Umi {
  const umi = useContext(UmiContext);
  if (!umi) throw new Error('useUmi must be used within UmiProvider');
  return umi;
}
