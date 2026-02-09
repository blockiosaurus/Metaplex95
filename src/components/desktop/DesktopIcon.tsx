'use client';

import styles from './DesktopIcon.module.css';

interface DesktopIconProps {
  label: string;
  icon: string;
  onDoubleClick: () => void;
}

export function DesktopIcon({ label, icon, onDoubleClick }: DesktopIconProps) {
  return (
    <div className={styles.icon} onDoubleClick={onDoubleClick}>
      <div className={styles.image}>{icon}</div>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
