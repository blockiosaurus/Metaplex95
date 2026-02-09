'use client';

interface ProgressBar95Props {
  value: number; // 0-100
  style?: React.CSSProperties;
}

export function ProgressBar95({ value, style }: ProgressBar95Props) {
  return (
    <div role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} style={style}>
      <div style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
