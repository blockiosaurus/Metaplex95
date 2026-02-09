'use client';

import { useState, useCallback, useMemo } from 'react';
import { useGenesis } from '@/hooks/useGenesis';
import { useWindowManager } from '@/hooks/useWindowManager';
import { WizardDialog95, TextInput95, Button95, Dialog95 } from '@/components/shared';
import type { WizardStep } from '@/components/shared';
import { DEFAULT_TOKEN_DECIMALS, DEFAULT_TOTAL_SUPPLY } from '@/lib/constants';
import { formatTokenAmount } from '@/lib/genesis';
import styles from './TokenWizard.module.css';

interface WizardFormState {
  name: string;
  symbol: string;
  uri: string;
  totalSupply: bigint;
  decimals: number;
  depositDuration: number; // seconds
  claimDelay: number; // seconds
  poolPercent: number; // launchpool percentage (e.g. 80)
}

const SUPPLY_PRESETS: Array<{ label: string; value: bigint }> = [
  { label: '1B', value: 1_000_000_000n },
  { label: '100M', value: 100_000_000n },
  { label: '10M', value: 10_000_000n },
];

const DURATION_PRESETS: Array<{ label: string; seconds: number }> = [
  { label: '1h', seconds: 3600 },
  { label: '6h', seconds: 21600 },
  { label: '12h', seconds: 43200 },
  { label: '24h', seconds: 86400 },
];

const CLAIM_DELAY_PRESETS: Array<{ label: string; seconds: number }> = [
  { label: '5 min', seconds: 300 },
  { label: '30 min', seconds: 1800 },
  { label: '1 hour', seconds: 3600 },
];

const ALLOCATION_PRESETS: Array<{ label: string; pool: number }> = [
  { label: '80 / 20', pool: 80 },
  { label: '70 / 30', pool: 70 },
  { label: '60 / 40', pool: 60 },
];

export function TokenWizard({ windowId, data }: { windowId: string; data?: any }) {
  const { createLaunch, loading } = useGenesis();
  const { closeWindow } = useWindowManager();

  const [form, setForm] = useState<WizardFormState>({
    name: '',
    symbol: '',
    uri: '',
    totalSupply: DEFAULT_TOTAL_SUPPLY,
    decimals: DEFAULT_TOKEN_DECIMALS,
    depositDuration: 86400,
    claimDelay: 1800,
    poolPercent: 80,
  });

  const [dialog, setDialog] = useState<{
    title: string;
    icon: 'error' | 'warning' | 'info' | 'question';
    message: string;
    onClose?: () => void;
  } | null>(null);

  const updateForm = useCallback(<K extends keyof WizardFormState>(key: K, value: WizardFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Calculate allocations in token units (with decimals)
  const supplyWithDecimals = useMemo(
    () => form.totalSupply * BigInt(10 ** form.decimals),
    [form.totalSupply, form.decimals]
  );
  const poolAllocation = useMemo(
    () => (supplyWithDecimals * BigInt(form.poolPercent)) / 100n,
    [supplyWithDecimals, form.poolPercent]
  );
  const raydiumAllocation = useMemo(
    () => supplyWithDecimals - poolAllocation,
    [supplyWithDecimals, poolAllocation]
  );

  const handleFinish = useCallback(async () => {
    if (!form.name.trim()) {
      setDialog({ title: 'Validation Error', icon: 'warning', message: 'Please enter a token name.' });
      return;
    }
    if (!form.symbol.trim()) {
      setDialog({ title: 'Validation Error', icon: 'warning', message: 'Please enter a token symbol.' });
      return;
    }

    const result = await createLaunch({
      name: form.name.trim(),
      symbol: form.symbol.trim(),
      uri: form.uri.trim(),
      totalSupply: supplyWithDecimals,
      decimals: form.decimals,
      depositDurationSeconds: form.depositDuration,
      claimDelaySeconds: form.claimDelay,
      raydiumBaseTokenAllocation: raydiumAllocation,
      launchPoolBaseTokenAllocation: poolAllocation,
    });

    if (result) {
      setDialog({
        title: 'Launch Created!',
        icon: 'info',
        message: `Token "${form.name}" has been created successfully!\n\nMint: ${result.mint.slice(0, 20)}...`,
        onClose: () => {
          setDialog(null);
          closeWindow(windowId);
        },
      });
    } else {
      setDialog({ title: 'Launch Failed', icon: 'error', message: 'Failed to create the token launch. Please check your wallet and try again.' });
    }
  }, [form, createLaunch, closeWindow, windowId, supplyWithDecimals, poolAllocation, raydiumAllocation]);

  const handleCancel = useCallback(() => {
    closeWindow(windowId);
  }, [closeWindow, windowId]);

  const formatDuration = (seconds: number): string => {
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours`;
    return `${Math.floor(seconds / 86400)} days`;
  };

  const steps: WizardStep[] = useMemo(() => [
    {
      id: 'welcome',
      title: 'Welcome to the Token Launch Wizard',
      content: (
        <div className={styles.stepContent}>
          <p className={styles.welcomeText}>
            This wizard will guide you through creating a new token launch on
            Solana using Metaplex Genesis.
          </p>
          <p className={styles.welcomeText}>
            You will configure your token&apos;s name, supply, launch duration,
            and allocation split between the launchpool and Raydium liquidity.
          </p>
          <p className={styles.welcomeText}>
            Make sure your wallet is connected and has enough SOL for
            transaction fees before proceeding.
          </p>
          <p className={styles.welcomeText}>
            Click <b>Next</b> to begin.
          </p>
        </div>
      ),
    },
    {
      id: 'token-info',
      title: 'Token Information',
      content: (
        <div className={styles.stepContent}>
          <TextInput95
            label="Token Name"
            id="wizard-name"
            value={form.name}
            onChange={(e) => updateForm('name', e.target.value)}
            placeholder="e.g. YeetCoin"
            maxLength={32}
          />
          <TextInput95
            label="Token Symbol"
            id="wizard-symbol"
            value={form.symbol}
            onChange={(e) => updateForm('symbol', e.target.value)}
            placeholder="e.g. YEET"
            maxLength={10}
          />
          <TextInput95
            label="Metadata URI (optional)"
            id="wizard-uri"
            value={form.uri}
            onChange={(e) => updateForm('uri', e.target.value)}
            placeholder="https://..."
          />
        </div>
      ),
      validate: () => {
        if (!form.name.trim() || !form.symbol.trim()) {
          setDialog({ title: 'Missing Info', icon: 'warning', message: 'Please enter both a token name and symbol.' });
          return false;
        }
        return true;
      },
    },
    {
      id: 'supply',
      title: 'Token Supply',
      content: (
        <div className={styles.stepContent}>
          <div className="field-row-stacked" style={{ width: '100%' }}>
            <label>Total Supply (before decimals)</label>
            <div className={styles.presetRow}>
              {SUPPLY_PRESETS.map((preset) => (
                <Button95
                  key={preset.label}
                  onClick={() => updateForm('totalSupply', preset.value)}
                  className={form.totalSupply === preset.value ? styles.active : ''}
                  style={form.totalSupply === preset.value ? { fontWeight: 'bold' } : undefined}
                >
                  {preset.label}
                </Button95>
              ))}
            </div>
            <div style={{ marginTop: 4, fontSize: 11, color: '#808080' }}>
              Selected: {formatTokenAmount(form.totalSupply, 0)} tokens
            </div>
          </div>
          <div className="field-row-stacked" style={{ width: '100%' }}>
            <label htmlFor="wizard-decimals">Decimals</label>
            <input
              id="wizard-decimals"
              type="number"
              min={0}
              max={18}
              value={form.decimals}
              onChange={(e) => updateForm('decimals', Math.max(0, Math.min(18, parseInt(e.target.value) || 0)))}
              style={{ width: 60 }}
            />
          </div>
        </div>
      ),
    },
    {
      id: 'launch-config',
      title: 'Launch Configuration',
      content: (
        <div className={styles.stepContent}>
          <div className="field-row-stacked" style={{ width: '100%' }}>
            <label>Deposit Duration</label>
            <div className={styles.presetRow}>
              {DURATION_PRESETS.map((preset) => (
                <Button95
                  key={preset.label}
                  onClick={() => updateForm('depositDuration', preset.seconds)}
                  style={form.depositDuration === preset.seconds ? { fontWeight: 'bold' } : undefined}
                >
                  {preset.label}
                </Button95>
              ))}
            </div>
            <div style={{ marginTop: 4, fontSize: 11, color: '#808080' }}>
              Deposits open for {formatDuration(form.depositDuration)}
            </div>
          </div>
          <div className="field-row-stacked" style={{ width: '100%' }}>
            <label>Claim Delay (after deposits close)</label>
            <div className={styles.presetRow}>
              {CLAIM_DELAY_PRESETS.map((preset) => (
                <Button95
                  key={preset.label}
                  onClick={() => updateForm('claimDelay', preset.seconds)}
                  style={form.claimDelay === preset.seconds ? { fontWeight: 'bold' } : undefined}
                >
                  {preset.label}
                </Button95>
              ))}
            </div>
            <div style={{ marginTop: 4, fontSize: 11, color: '#808080' }}>
              Claims begin {formatDuration(form.claimDelay)} after deposits end
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'allocation',
      title: 'Token Allocation',
      content: (
        <div className={styles.stepContent}>
          <div className="field-row-stacked" style={{ width: '100%' }}>
            <label>Launch Pool / Raydium Split</label>
            <div className={styles.presetRow}>
              {ALLOCATION_PRESETS.map((preset) => (
                <Button95
                  key={preset.label}
                  onClick={() => updateForm('poolPercent', preset.pool)}
                  style={form.poolPercent === preset.pool ? { fontWeight: 'bold' } : undefined}
                >
                  {preset.label}
                </Button95>
              ))}
            </div>
          </div>
          <div className={styles.allocationBar}>
            <div
              className={styles.allocationPool}
              style={{ width: `${form.poolPercent}%` }}
            >
              Pool {form.poolPercent}%
            </div>
            <div
              className={styles.allocationRaydium}
              style={{ width: `${100 - form.poolPercent}%` }}
            >
              Raydium {100 - form.poolPercent}%
            </div>
          </div>
          <div style={{ fontSize: 11, color: '#808080', marginTop: 4 }}>
            <div>Launch Pool: {formatTokenAmount(form.totalSupply * BigInt(form.poolPercent) / 100n, 0)} tokens</div>
            <div>Raydium LP: {formatTokenAmount(form.totalSupply * BigInt(100 - form.poolPercent) / 100n, 0)} tokens</div>
          </div>
        </div>
      ),
    },
    {
      id: 'review',
      title: 'Review & Launch',
      content: (
        <div className={styles.stepContent}>
          <p style={{ fontSize: 11, marginBottom: 8 }}>
            Please review your token launch settings before proceeding:
          </p>
          <table className={styles.reviewTable}>
            <tbody>
              <tr><td>Name</td><td>{form.name || '(not set)'}</td></tr>
              <tr><td>Symbol</td><td>{form.symbol || '(not set)'}</td></tr>
              <tr><td>Metadata URI</td><td>{form.uri || '(none)'}</td></tr>
              <tr><td>Total Supply</td><td>{formatTokenAmount(form.totalSupply, 0)}</td></tr>
              <tr><td>Decimals</td><td>{form.decimals}</td></tr>
              <tr><td>Deposit Duration</td><td>{formatDuration(form.depositDuration)}</td></tr>
              <tr><td>Claim Delay</td><td>{formatDuration(form.claimDelay)}</td></tr>
              <tr><td>Pool Allocation</td><td>{form.poolPercent}%</td></tr>
              <tr><td>Raydium Allocation</td><td>{100 - form.poolPercent}%</td></tr>
            </tbody>
          </table>
          <p style={{ fontSize: 11, marginTop: 8, color: '#808080' }}>
            Click <b>Launch</b> to create your token. This will send multiple
            transactions to the Solana blockchain.
          </p>
        </div>
      ),
    },
  ], [form, updateForm]);

  return (
    <div className={styles.container}>
      <WizardDialog95
        title="New Token Launch Wizard"
        steps={steps}
        onFinish={handleFinish}
        onCancel={handleCancel}
        finishLabel={loading ? 'Launching...' : 'Launch'}
        sideImage={
          <div className={styles.sideImage}>
            <span>&#x1F680;</span>
            <span className={styles.sideImageText}>YeetPlex<br />Token Launcher</span>
          </div>
        }
      />
      {dialog && (
        <Dialog95
          title={dialog.title}
          icon={dialog.icon}
          message={dialog.message}
          onClose={dialog.onClose || (() => setDialog(null))}
        />
      )}
    </div>
  );
}
