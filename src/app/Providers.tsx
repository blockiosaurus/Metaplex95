'use client';
import { ReactNode } from 'react';
import { SolanaProvider } from '@/providers/SolanaProvider';
import { UmiProvider } from '@/providers/UmiProvider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SolanaProvider>
      <UmiProvider>{children}</UmiProvider>
    </SolanaProvider>
  );
}
