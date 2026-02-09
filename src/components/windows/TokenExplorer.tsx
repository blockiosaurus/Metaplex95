'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useTokenFeed } from '@/hooks/useTokenFeed';
import { useWindowManager } from '@/hooks/useWindowManager';
import { Button95, ListView95 } from '@/components/shared';
import type { ListColumn } from '@/components/shared';
import { formatSol } from '@/lib/genesis';
import type { TokenLaunch } from '@/types';
import styles from './TokenExplorer.module.css';

type SortMode = 'newest' | 'most-sol' | 'ending-soon';

function formatTimeLeft(launch: TokenLaunch): string {
  const now = Math.floor(Date.now() / 1000);
  if (launch.status === 'ended' || launch.status === 'graduated' || launch.status === 'failed') {
    return 'Ended';
  }
  // Show time until deposit end for depositing, claim end for claiming
  const endTime = launch.status === 'depositing'
    ? Number(launch.depositEnd)
    : Number(launch.claimEnd);
  const remaining = endTime - now;
  if (remaining <= 0) return 'Ended';
  if (remaining < 60) return `${remaining}s`;
  if (remaining < 3600) return `${Math.floor(remaining / 60)}m`;
  if (remaining < 86400) {
    const hours = Math.floor(remaining / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  return `${days}d ${hours}h`;
}

function getStatusClass(status: string): string {
  switch (status) {
    case 'depositing': return styles.statusDepositing;
    case 'claiming': return styles.statusClaiming;
    case 'graduated': return styles.statusGraduated;
    case 'ended': return styles.statusEnded;
    case 'failed': return styles.statusFailed;
    default: return '';
  }
}

export function TokenExplorer({ windowId, data }: { windowId: string; data?: any }) {
  const { launches, loading, refresh } = useTokenFeed();
  const { openWindow } = useWindowManager();
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [selectedIndex, setSelectedIndex] = useState<number | undefined>(undefined);
  const [, setTick] = useState(0);

  // Update countdown every 10 seconds
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 10_000);
    return () => clearInterval(timer);
  }, []);

  const sortedLaunches = useMemo(() => {
    const sorted = [...launches];
    switch (sortMode) {
      case 'newest':
        sorted.sort((a, b) => Number(b.depositStart) - Number(a.depositStart));
        break;
      case 'most-sol':
        sorted.sort((a, b) => Number(b.solRaised) - Number(a.solRaised));
        break;
      case 'ending-soon': {
        const now = Math.floor(Date.now() / 1000);
        sorted.sort((a, b) => {
          const aEnd = Number(a.depositEnd) - now;
          const bEnd = Number(b.depositEnd) - now;
          // Active launches first (positive remaining), then ended
          if (aEnd > 0 && bEnd > 0) return aEnd - bEnd;
          if (aEnd > 0) return -1;
          if (bEnd > 0) return 1;
          return bEnd - aEnd;
        });
        break;
      }
    }
    return sorted;
  }, [launches, sortMode]);

  const handleRowClick = useCallback((row: any) => {
    const launch = row._launch as TokenLaunch;
    setSelectedIndex(sortedLaunches.indexOf(launch));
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
  }, [openWindow, sortedLaunches]);

  const columns: ListColumn[] = useMemo(() => [
    {
      key: 'name',
      label: 'Name',
      width: 140,
    },
    {
      key: 'symbol',
      label: 'Symbol',
      width: 70,
    },
    {
      key: 'solRaised',
      label: 'SOL Raised',
      width: 100,
    },
    {
      key: 'timeLeft',
      label: 'Time Left',
      width: 80,
    },
    {
      key: 'status',
      label: 'Status',
      width: 80,
      render: (value: string) => (
        <span className={getStatusClass(value)}>{value}</span>
      ),
    },
  ], []);

  const tableData = useMemo(() =>
    sortedLaunches.map((launch) => ({
      name: launch.name || launch.mint.slice(0, 8) + '...',
      symbol: launch.symbol || '--',
      solRaised: formatSol(launch.solRaised),
      timeLeft: formatTimeLeft(launch),
      status: launch.status,
      _launch: launch,
    })),
    [sortedLaunches]
  );

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <Button95
          className={sortMode === 'newest' ? 'active' : ''}
          onClick={() => setSortMode('newest')}
          style={sortMode === 'newest' ? { fontWeight: 'bold' } : undefined}
        >
          Newest
        </Button95>
        <Button95
          className={sortMode === 'most-sol' ? 'active' : ''}
          onClick={() => setSortMode('most-sol')}
          style={sortMode === 'most-sol' ? { fontWeight: 'bold' } : undefined}
        >
          Most SOL
        </Button95>
        <Button95
          className={sortMode === 'ending-soon' ? 'active' : ''}
          onClick={() => setSortMode('ending-soon')}
          style={sortMode === 'ending-soon' ? { fontWeight: 'bold' } : undefined}
        >
          Ending Soon
        </Button95>
        <div className={styles.separator} />
        <Button95 onClick={refresh} disabled={loading}>
          Refresh
        </Button95>
      </div>

      <div className={styles.listArea}>
        {loading && launches.length === 0 ? (
          <div className={styles.emptyState}>Loading...</div>
        ) : sortedLaunches.length === 0 ? (
          <div className={styles.emptyState}>No launches found</div>
        ) : (
          <ListView95
            columns={columns}
            data={tableData}
            onRowClick={handleRowClick}
            selectedIndex={selectedIndex}
          />
        )}
      </div>

      <div className={styles.statusBar}>
        <span className={styles.statusSection}>
          {sortedLaunches.length} launch{sortedLaunches.length !== 1 ? 'es' : ''}
        </span>
        <span className={styles.statusSection}>
          {loading ? 'Refreshing...' : 'Ready'}
        </span>
      </div>
    </div>
  );
}
