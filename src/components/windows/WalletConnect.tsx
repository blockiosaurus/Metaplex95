'use client';

import { useState, useEffect, useCallback } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { Button95 } from '@/components/shared';

export function WalletConnect({ windowId, data }: { windowId: string; data?: any }) {
  const { connected, publicKey, disconnect, select, wallets, wallet, connect } = useWallet();
  const { connection } = useConnection();
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);

  // Fetch balance when connected
  useEffect(() => {
    if (!connected || !publicKey) {
      setBalance(null);
      return;
    }

    let cancelled = false;
    const fetchBalance = async () => {
      setBalanceLoading(true);
      try {
        const lamports = await connection.getBalance(publicKey);
        if (!cancelled) {
          setBalance(lamports / LAMPORTS_PER_SOL);
        }
      } catch {
        if (!cancelled) setBalance(null);
      } finally {
        if (!cancelled) setBalanceLoading(false);
      }
    };

    fetchBalance();
    const interval = setInterval(fetchBalance, 15_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [connected, publicKey, connection]);

  const handleDisconnect = useCallback(async () => {
    try {
      await disconnect();
    } catch {
      // ignore
    }
  }, [disconnect]);

  const truncatedAddress = publicKey
    ? `${publicKey.toBase58().slice(0, 6)}...${publicKey.toBase58().slice(-4)}`
    : '';

  return (
    <div style={{ padding: 12, fontSize: 11, display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
      <fieldset>
        <legend>Wallet Connection</legend>
        {!connected ? (
          <div style={{ padding: 8, textAlign: 'center' }}>
            <p style={{ marginBottom: 12 }}>No wallet connected.</p>
            {wallets.length === 0 ? (
              <p style={{ color: '#808080' }}>
                No wallet adapters found. Please install a Solana wallet extension (e.g. Phantom, Solflare).
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                <p style={{ color: '#808080', marginBottom: 4 }}>Available wallets:</p>
                {wallets.map((w) => (
                  <Button95
                    key={w.adapter.name}
                    onClick={() => {
                      select(w.adapter.name);
                      setTimeout(async () => {
                        try { await connect(); } catch { /* user rejected */ }
                      }, 100);
                    }}
                    style={{ minWidth: 180 }}
                  >
                    Connect {w.adapter.name}
                  </Button95>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div style={{ padding: 8 }}>
            <div className="field-row" style={{ marginBottom: 6 }}>
              <label style={{ width: 60, fontWeight: 'bold' }}>Status:</label>
              <span style={{ color: '#008000', fontWeight: 'bold' }}>Connected</span>
            </div>
            <div className="field-row" style={{ marginBottom: 6 }}>
              <label style={{ width: 60, fontWeight: 'bold' }}>Wallet:</label>
              <span>{wallet?.adapter.name || 'Unknown'}</span>
            </div>
            <div className="field-row" style={{ marginBottom: 6 }}>
              <label style={{ width: 60, fontWeight: 'bold' }}>Address:</label>
              <span style={{ fontFamily: 'monospace', fontSize: 10 }}>{truncatedAddress}</span>
            </div>
            <div className="field-row" style={{ marginBottom: 12 }}>
              <label style={{ width: 60, fontWeight: 'bold' }}>Balance:</label>
              <span>
                {balanceLoading
                  ? 'Loading...'
                  : balance !== null
                  ? `${balance.toFixed(4)} SOL`
                  : 'Error'}
              </span>
            </div>
            <div style={{ textAlign: 'center' }}>
              <Button95 onClick={handleDisconnect} style={{ minWidth: 120 }}>
                Disconnect
              </Button95>
            </div>
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>Network</legend>
        <div style={{ padding: 4 }}>
          <div className="field-row" style={{ marginBottom: 4 }}>
            <label style={{ width: 50, fontWeight: 'bold' }}>RPC:</label>
            <span style={{ fontSize: 10, fontFamily: 'monospace', wordBreak: 'break-all' }}>
              {connection?.rpcEndpoint || 'Unknown'}
            </span>
          </div>
        </div>
      </fieldset>
    </div>
  );
}
