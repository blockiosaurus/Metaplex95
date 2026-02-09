'use client';
import styles from './Dialog95.module.css';

interface Dialog95Props {
  title: string;
  icon?: 'error' | 'warning' | 'info' | 'question';
  message: string;
  buttons?: Array<{ label: string; onClick: () => void }>;
  onClose: () => void;
}

const ICON_MAP = {
  error: '\u274C',
  warning: '\u26A0\uFE0F',
  info: '\u2139\uFE0F',
  question: '\u2753',
};

export function Dialog95({ title, icon, message, buttons, onClose }: Dialog95Props) {
  const defaultButtons = buttons || [{ label: 'OK', onClick: onClose }];
  return (
    <div className={styles.overlay}>
      <div className="window" style={{ minWidth: 300 }}>
        <div className="title-bar">
          <div className="title-bar-text">{title}</div>
          <div className="title-bar-controls">
            <button aria-label="Close" onClick={onClose} />
          </div>
        </div>
        <div className="window-body">
          <div className={styles.content}>
            {icon && <span className={styles.icon}>{ICON_MAP[icon]}</span>}
            <p>{message}</p>
          </div>
          <div className={styles.buttons}>
            {defaultButtons.map((btn) => (
              <button key={btn.label} onClick={btn.onClick}>{btn.label}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
