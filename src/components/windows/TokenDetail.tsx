'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTokenStore } from '@/stores/tokenStore';
import { useGenesis } from '@/hooks/useGenesis';
import { Button95, ProgressBar95, Dialog95 } from '@/components/shared';
import { formatSol, formatTokenAmount, solToLamports } from '@/lib/genesis';
import { DEFAULT_TOKEN_DECIMALS } from '@/lib/constants';
import type { TokenLaunch } from '@/types';
import styles from './TokenDetail.module.css';

function formatTimeRemaining(launch: TokenLaunch): string {
  const now = Math.floor(Date.now() / 1000);
  const endTime = launch.status === 'depositing'
    ? Number(launch.depositEnd)
    : launch.status === 'claiming'
    ? Number(launch.claimEnd)
    : 0;
  if (!endTime) return 'N/A';
  const remaining = endTime - now;
  if (remaining <= 0) return 'Ended';
  if (remaining < 60) return `${remaining}s remaining`;
  if (remaining < 3600) return `${Math.floor(remaining / 60)}m remaining`;
  if (remaining < 86400) {
    const hours = Math.floor(remaining / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    return `${hours}h ${minutes}m remaining`;
  }
  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  return `${days}d ${hours}h remaining`;
}

function getStatusClass(status: string): string {
  switch (status) {
    case 'depositing': return styles.depositing;
    case 'claiming': return styles.claiming;
    case 'graduated': return styles.graduated;
    case 'ended': return styles.ended;
    case 'failed': return styles.failed;
    default: return '';
  }
}

export function TokenDetail({ windowId, data }: { windowId: string; data?: any }) {
  const mintAddress = data as string;
  const { launches } = useTokenStore();
  const { loading, deposit, withdraw, claim } = useGenesis();
  const [solAmount, setSolAmount] = useState('');
  const [dialog, setDialog] = useState<{
    title: string;
    icon: 'error' | 'warning' | 'info' | 'question';
    message: string;
  } | null>(null);
  const [, setTick] = useState(0);

  // Tick to update countdown
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 10_000);
    return () => clearInterval(timer);
  }, []);

  const launch = useMemo(
    () => launches.find((l) => l.mint === mintAddress),
    [launches, mintAddress]
  );

  const handleDeposit = useCallback(async () => {
    if (!launch || !solAmount) return;
    const amount = parseFloat(solAmount);
    if (isNaN(amount) || amount <= 0) {
      setDialog({ title: 'Error', icon: 'error', message: 'Please enter a valid SOL amount.' });
      return;
    }
    const lamports = solToLamports(amount);
    const success = await deposit(launch.genesisAccount, launch.mint, lamports);
    if (success) {
      setSolAmount('');
      setDialog({ title: 'Success', icon: 'info', message: `Successfully deposited ${amount} SOL!` });
    } else {
      setDialog({ title: 'Error', icon: 'error', message: 'Deposit failed. Please try again.' });
    }
  }, [launch, solAmount, deposit]);

  const handleWithdraw = useCallback(async () => {
    if (!launch || !solAmount) return;
    const amount = parseFloat(solAmount);
    if (isNaN(amount) || amount <= 0) {
      setDialog({ title: 'Error', icon: 'error', message: 'Please enter a valid SOL amount to withdraw.' });
      return;
    }
    const lamports = solToLamports(amount);
    const success = await withdraw(launch.genesisAccount, launch.mint, lamports);
    if (success) {
      setSolAmount('');
      setDialog({ title: 'Success', icon: 'info', message: `Successfully withdrew ${amount} SOL!` });
    } else {
      setDialog({ title: 'Error', icon: 'error', message: 'Withdrawal failed. Please try again.' });
    }
  }, [launch, solAmount, withdraw]);

  const handleClaim = useCallback(async () => {
    if (!launch) return;
    const success = await claim(launch.genesisAccount, launch.mint);
    if (success) {
      setDialog({ title: 'Success', icon: 'info', message: 'Tokens claimed successfully!' });
    } else {
      setDialog({ title: 'Error', icon: 'error', message: 'Claim failed. Please try again.' });
    }
  }, [launch, claim]);

  if (!launch) {
    return (
      <div className={styles.notFound}>
        <p>Token not found. It may not have loaded yet.</p>
      </div>
    );
  }

  // Progress: use solRaised. Display as percentage of a reasonable target.
  // Since there is no explicit goal, show a bar relative to baseTokenAllocation worth
  // Cap at 100 for display purposes, using a log scale approximation for visual interest
  const solRaisedNum = Number(launch.solRaised) / 1e9;
  const progressValue = Math.min(100, solRaisedNum > 0 ? Math.min(100, Math.log10(solRaisedNum + 1) * 33) : 0);

  return (
    <div className={styles.container}>
      {/* Header */}
      <fieldset>
        <legend>Token Info</legend>
        <div className={styles.header}>
          <h3>
            {launch.name || 'Unnamed Token'}
            {launch.symbol ? ` (${launch.symbol})` : ''}
          </h3>
          <div className={styles.mintAddress}>{launch.mint}</div>
          <span className={`${styles.statusBadge} ${getStatusClass(launch.status)}`}>
            {launch.status.toUpperCase()}
          </span>
        </div>
      </fieldset>

      {/* Stats */}
      <div className={styles.statsGrid}>
        <div className={styles.statBox}>
          <div className={styles.label}>SOL Raised</div>
          <div className={styles.value}>{formatSol(launch.solRaised)}</div>
        </div>
        <div className={styles.statBox}>
          <div className={styles.label}>Deposits</div>
          <div className={styles.value}>{Number(launch.depositCount)}</div>
        </div>
        <div className={styles.statBox}>
          <div className={styles.label}>Time Remaining</div>
          <div className={styles.value}>{formatTimeRemaining(launch)}</div>
        </div>
        <div className={styles.statBox}>
          <div className={styles.label}>Total Supply</div>
          <div className={styles.value}>{formatTokenAmount(launch.totalSupply, DEFAULT_TOKEN_DECIMALS)}</div>
        </div>
      </div>

      {/* Progress */}
      <fieldset>
        <legend>Fundraise Progress</legend>
        <div className={styles.progressSection}>
          <div className={styles.progressLabel}>
            <span>{formatSol(launch.solRaised)} raised</span>
            <span>{Number(launch.depositCount)} depositors</span>
          </div>
          <ProgressBar95 value={progressValue} style={{ width: '100%' }} />
        </div>
      </fieldset>

      {/* Actions */}
      <fieldset>
        <legend>Actions</legend>
        <div className={styles.actionSection}>
          {launch.status === 'depositing' && (
            <>
              <div className={styles.depositRow}>
                <div className="field-row-stacked" style={{ flex: 1 }}>
                  <label htmlFor={`deposit-${windowId}`}>SOL Amount</label>
                  <input
                    id={`deposit-${windowId}`}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={solAmount}
                    onChange={(e) => setSolAmount(e.target.value)}
                    style={{ fontSize: 11 }}
                  />
                </div>
              </div>
              <div className={styles.buttonRow}>
                <Button95 onClick={handleDeposit} disabled={loading || !solAmount}>
                  Deposit SOL
                </Button95>
                <Button95 onClick={handleWithdraw} disabled={loading || !solAmount}>
                  Withdraw
                </Button95>
              </div>
            </>
          )}

          {launch.status === 'claiming' && (
            <div className={styles.buttonRow}>
              <Button95 onClick={handleClaim} disabled={loading}>
                Claim Tokens
              </Button95>
            </div>
          )}

          {(launch.status === 'ended' || launch.status === 'graduated' || launch.status === 'failed') && (
            <p style={{ color: '#808080', fontSize: 11 }}>
              This launch has {launch.status}. No further actions available.
            </p>
          )}
        </div>
      </fieldset>

      {/* Dialog */}
      {dialog && (
        <Dialog95
          title={dialog.title}
          icon={dialog.icon}
          message={dialog.message}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
