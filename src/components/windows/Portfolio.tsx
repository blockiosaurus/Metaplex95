'use client';

import { useState, useMemo, useCallback } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useTokenStore } from '@/stores/tokenStore';
import { useWindowManager } from '@/hooks/useWindowManager';
import { TreeView95, Button95 } from '@/components/shared';
import type { TreeNode } from '@/components/shared';
import { formatSol, formatTokenAmount } from '@/lib/genesis';
import { DEFAULT_TOKEN_DECIMALS } from '@/lib/constants';
import type { TokenLaunch } from '@/types';
import styles from './Portfolio.module.css';

function getStatusClass(status: string): string {
  switch (status) {
    case 'depositing': return styles.statusDepositing;
    case 'claiming': return styles.statusClaiming;
    case 'graduated': return styles.statusGraduated;
    case 'ended': return styles.statusEnded;
    default: return '';
  }
}

export function Portfolio({ windowId, data }: { windowId: string; data?: any }) {
  const { connected, publicKey } = useWallet();
  const { launches } = useTokenStore();
  const { openWindow } = useWindowManager();
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  const walletAddress = publicKey?.toBase58() || '';

  // Categorize launches
  const categories = useMemo(() => {
    const active: TokenLaunch[] = [];
    const claimable: TokenLaunch[] = [];
    const completed: TokenLaunch[] = [];
    const createdByMe: TokenLaunch[] = [];

    for (const launch of launches) {
      if (launch.status === 'depositing') active.push(launch);
      if (launch.status === 'claiming') claimable.push(launch);
      if (launch.status === 'ended' || launch.status === 'graduated') completed.push(launch);
      if (walletAddress && launch.authority === walletAddress) createdByMe.push(launch);
    }

    return { active, claimable, completed, createdByMe };
  }, [launches, walletAddress]);

  // Build tree nodes
  const treeNodes: TreeNode[] = useMemo(() => {
    const makeChildren = (list: TokenLaunch[]): TreeNode[] =>
      list.map((l) => ({
        id: `token-${l.mint}`,
        label: l.name || l.mint.slice(0, 8) + '...',
      }));

    return [
      {
        id: 'cat-active',
        label: `Active Deposits (${categories.active.length})`,
        children: makeChildren(categories.active),
      },
      {
        id: 'cat-claimable',
        label: `Claimable (${categories.claimable.length})`,
        children: makeChildren(categories.claimable),
      },
      {
        id: 'cat-completed',
        label: `Completed (${categories.completed.length})`,
        children: makeChildren(categories.completed),
      },
      {
        id: 'cat-created',
        label: `Created by Me (${categories.createdByMe.length})`,
        children: makeChildren(categories.createdByMe),
      },
    ];
  }, [categories]);

  const handleSelect = useCallback((node: TreeNode) => {
    setSelectedId(node.id);
  }, []);

  const handleOpenDetail = useCallback((launch: TokenLaunch) => {
    openWindow({
      id: `detail-${launch.mint}`,
      title: `Token: ${launch.name || launch.mint.slice(0, 8)}`,
      type: 'detail',
      x: 150 + Math.random() * 60,
      y: 80 + Math.random() * 60,
      width: 600,
      height: 500,
      minimized: false,
      maximized: false,
      data: launch.mint,
    });
  }, [openWindow]);

  // Determine what to show in the right panel
  const selectedLaunch = useMemo(() => {
    if (!selectedId || !selectedId.startsWith('token-')) return null;
    const mint = selectedId.replace('token-', '');
    return launches.find((l) => l.mint === mint) || null;
  }, [selectedId, launches]);

  const selectedCategory = useMemo(() => {
    if (!selectedId) return null;
    switch (selectedId) {
      case 'cat-active': return { name: 'Active Deposits', launches: categories.active };
      case 'cat-claimable': return { name: 'Claimable', launches: categories.claimable };
      case 'cat-completed': return { name: 'Completed', launches: categories.completed };
      case 'cat-created': return { name: 'Created by Me', launches: categories.createdByMe };
      default: return null;
    }
  }, [selectedId, categories]);

  if (!connected) {
    return (
      <div className={styles.connectMessage}>
        <p>Connect wallet to view portfolio</p>
      </div>
    );
  }

  const renderDetailPanel = () => {
    // Show individual token details
    if (selectedLaunch) {
      return (
        <div className={styles.detailPanel}>
          <fieldset>
            <legend>Token Details</legend>
            <div className={styles.tokenItem}>
              <div className={styles.name}>
                {selectedLaunch.name || 'Unnamed Token'}
                {selectedLaunch.symbol ? ` (${selectedLaunch.symbol})` : ''}
              </div>
              <div className={styles.detail}>Mint: {selectedLaunch.mint}</div>
              <div className={styles.detail}>
                Status: <span className={getStatusClass(selectedLaunch.status)}>{selectedLaunch.status}</span>
              </div>
              <div className={styles.detail}>SOL Raised: {formatSol(selectedLaunch.solRaised)}</div>
              <div className={styles.detail}>Deposits: {Number(selectedLaunch.depositCount)}</div>
              <div className={styles.detail}>Total Supply: {formatTokenAmount(selectedLaunch.totalSupply, DEFAULT_TOKEN_DECIMALS)}</div>
            </div>
          </fieldset>
          <Button95 onClick={() => handleOpenDetail(selectedLaunch)}>
            Open Details
          </Button95>
        </div>
      );
    }

    // Show category list
    if (selectedCategory) {
      return (
        <div className={styles.detailPanel}>
          <div className={styles.categoryHeader}>{selectedCategory.name}</div>
          {selectedCategory.launches.length === 0 ? (
            <div className={styles.emptyCategory}>No tokens in this category.</div>
          ) : (
            selectedCategory.launches.map((launch) => (
              <div
                key={launch.mint}
                className={styles.tokenItem}
                style={{ cursor: 'pointer' }}
                onClick={() => handleOpenDetail(launch)}
              >
                <div className={styles.name}>
                  {launch.name || launch.mint.slice(0, 8) + '...'}
                  {launch.symbol ? ` (${launch.symbol})` : ''}
                </div>
                <div className={styles.detail}>
                  {formatSol(launch.solRaised)} -- {Number(launch.depositCount)} deposits
                </div>
              </div>
            ))
          )}
        </div>
      );
    }

    // Default
    return (
      <div className={styles.detailPanel}>
        <div className={styles.emptyCategory}>
          Select a category or token from the tree on the left.
        </div>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.treePanel}>
        <TreeView95
          nodes={treeNodes}
          onSelect={handleSelect}
          selectedId={selectedId}
        />
      </div>
      {renderDetailPanel()}
    </div>
  );
}
