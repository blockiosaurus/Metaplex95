'use client';
import styles from './ListView95.module.css';

export interface ListColumn {
  key: string;
  label: string;
  width?: number;
  render?: (value: any, row: any) => React.ReactNode;
}

interface ListView95Props {
  columns: ListColumn[];
  data: any[];
  onRowClick?: (row: any) => void;
  selectedIndex?: number;
}

export function ListView95({ columns, data, onRowClick, selectedIndex }: ListView95Props) {
  return (
    <div className={styles.container}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={col.width ? { width: col.width } : undefined}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i} onClick={() => onRowClick?.(row)} className={i === selectedIndex ? styles.selected : ''}>
              {columns.map((col) => (
                <td key={col.key}>{col.render ? col.render(row[col.key], row) : row[col.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
