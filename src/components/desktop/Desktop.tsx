'use client';

import { useState, useCallback } from 'react';
import { useWindowManager, WindowState } from '@/hooks/useWindowManager';
import { WindowManager } from './WindowManager';
import { Taskbar } from './Taskbar';
import { DesktopIcon } from './DesktopIcon';
import { BootScreen } from './BootScreen';
import styles from './Desktop.module.css';

const DESKTOP_ICONS = [
  { label: 'Token Explorer', icon: '\u{1F310}', type: 'explorer' },
  { label: 'New Launch', icon: '\u{1F680}', type: 'wizard' },
  { label: 'My Tokens', icon: '\u{1F4C1}', type: 'portfolio' },
  { label: 'Network Neighborhood', icon: '\u{1F50C}', type: 'wallet' },
  { label: 'Recycle Bin', icon: '\u{1F5D1}\u{FE0F}', type: 'about' },
];

const WINDOW_DEFAULTS: Record<
  string,
  { title: string; width: number; height: number }
> = {
  explorer: { title: 'Token Explorer', width: 700, height: 500 },
  wizard: { title: 'New Token Wizard', width: 550, height: 450 },
  portfolio: { title: 'My Tokens', width: 600, height: 450 },
  wallet: { title: 'Network Neighborhood', width: 400, height: 300 },
  settings: { title: 'Settings', width: 400, height: 350 },
  about: { title: 'About YeetPlex', width: 350, height: 250 },
  detail: { title: 'Token Details', width: 600, height: 500 },
};

export function Desktop() {
  const [booted, setBooted] = useState(false);
  const { openWindow } = useWindowManager();

  const handleOpenWindow = useCallback(
    (type: string, data?: any) => {
      const defaults = WINDOW_DEFAULTS[type] || {
        title: type,
        width: 500,
        height: 400,
      };
      const offset = Math.random() * 60;
      openWindow({
        id: data ? `${type}-${data}` : type,
        title: defaults.title,
        type: type as WindowState['type'],
        x: 100 + offset,
        y: 50 + offset,
        width: defaults.width,
        height: defaults.height,
        minimized: false,
        maximized: false,
        data,
      });
    },
    [openWindow]
  );

  if (!booted) return <BootScreen onComplete={() => setBooted(true)} />;

  return (
    <div className={styles.desktop}>
      <div className={styles.icons}>
        {DESKTOP_ICONS.map((icon) => (
          <DesktopIcon
            key={icon.type}
            label={icon.label}
            icon={icon.icon}
            onDoubleClick={() => handleOpenWindow(icon.type)}
          />
        ))}
      </div>
      <WindowManager />
      <Taskbar onOpenWindow={handleOpenWindow} />
    </div>
  );
}
