'use client';

import { useState, useEffect } from 'react';
import { useWindowManager } from '@/hooks/useWindowManager';
import { StartMenu } from './StartMenu';
import styles from './Taskbar.module.css';
import { SOLANA_NETWORK } from '@/lib/constants';

interface TaskbarProps {
  onOpenWindow: (type: string) => void;
}

export function Taskbar({ onOpenWindow }: TaskbarProps) {
  const { windows, focusWindow, restoreWindow } = useWindowManager();
  const [startOpen, setStartOpen] = useState(false);
  const [time, setTime] = useState('');

  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        })
      );
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  const menuItems = [
    {
      label: 'New Token...',
      icon: '\u{1F680}',
      onClick: () => onOpenWindow('wizard'),
    },
    {
      label: 'Token Explorer',
      icon: '\u{1F310}',
      onClick: () => onOpenWindow('explorer'),
    },
    {
      label: 'My Portfolio',
      icon: '\u{1F4C1}',
      onClick: () => onOpenWindow('portfolio'),
    },
    {
      label: 'Settings',
      icon: '\u{2699}\u{FE0F}',
      onClick: () => onOpenWindow('settings'),
      divider: true,
    },
    {
      label: 'Connect Wallet',
      icon: '\u{1F50C}',
      onClick: () => onOpenWindow('wallet'),
      divider: true,
    },
  ];

  return (
    <div className={styles.taskbar}>
      {startOpen && (
        <StartMenu items={menuItems} onClose={() => setStartOpen(false)} />
      )}
      <button
        className={styles.startButton}
        onClick={() => setStartOpen(!startOpen)}
      >
        <span className={styles.startLogo}>{'\u{1FA9F}'}</span>
        <span className={styles.startText}>Start</span>
      </button>
      <div className={styles.separator} />
      <div className={styles.tasks}>
        {windows.map((win) => (
          <button
            key={win.id}
            className={`${styles.taskButton} ${!win.minimized ? styles.active : ''}`}
            onClick={() => {
              if (win.minimized) restoreWindow(win.id);
              focusWindow(win.id);
            }}
          >
            {win.title}
          </button>
        ))}
      </div>
      <div className={styles.tray}>
        <span className={styles.trayItem}>{'\u{1F534}'}</span>
        <span
          className={styles.trayItem}
          title={`Network: ${SOLANA_NETWORK}`}
        >
          {SOLANA_NETWORK === 'mainnet-beta' ? '\u{1F310}' : '\u{1F9EA}'}
        </span>
        <span className={styles.clock}>{time}</span>
      </div>
    </div>
  );
}
