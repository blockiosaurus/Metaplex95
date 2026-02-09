'use client';

import { useState, useEffect } from 'react';
import styles from './BootScreen.module.css';

interface BootScreenProps {
  onComplete: () => void;
}

export function BootScreen({ onComplete }: BootScreenProps) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 2500),
      setTimeout(() => onComplete(), 3500),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div className={styles.boot}>
      <div className={styles.content}>
        <h1 className={styles.title}>YeetPlex 95</h1>
        <p className={styles.subtitle}>Memecoin Launchpad</p>
        <div className={styles.messages}>
          {phase >= 1 && <p>Connecting to Solana network...</p>}
          {phase >= 2 && <p>Loading Genesis protocol...</p>}
          {phase >= 3 && <p>Starting desktop...</p>}
        </div>
        {phase >= 1 && (
          <div
            role="progressbar"
            aria-valuenow={phase * 33}
            aria-valuemin={0}
            aria-valuemax={100}
            className={styles.progress}
          >
            <div style={{ width: `${phase * 33}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}
