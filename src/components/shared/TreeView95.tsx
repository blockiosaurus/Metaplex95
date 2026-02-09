'use client';
import { useState } from 'react';
import styles from './TreeView95.module.css';

export interface TreeNode {
  id: string;
  label: string;
  icon?: string;
  children?: TreeNode[];
}

interface TreeView95Props {
  nodes: TreeNode[];
  onSelect?: (node: TreeNode) => void;
  selectedId?: string;
}

export function TreeView95({ nodes, onSelect, selectedId }: TreeView95Props) {
  return (
    <div className="tree-view" style={{ height: '100%' }}>
      <ul>
        {nodes.map((node) => (
          <TreeItem key={node.id} node={node} onSelect={onSelect} selectedId={selectedId} />
        ))}
      </ul>
    </div>
  );
}

function TreeItem({ node, onSelect, selectedId }: { node: TreeNode; onSelect?: (node: TreeNode) => void; selectedId?: string }) {
  const [open, setOpen] = useState(true);
  const hasChildren = node.children && node.children.length > 0;
  return (
    <li>
      <div className={`${styles.item} ${selectedId === node.id ? styles.selected : ''}`} onClick={() => { if (hasChildren) setOpen(!open); onSelect?.(node); }}>
        {hasChildren && <span className={styles.toggle}>{open ? '\uD83D\uDCC2' : '\uD83D\uDCC1'}</span>}
        {!hasChildren && <span className={styles.toggle}>{'\uD83D\uDCC4'}</span>}
        <span>{node.label}</span>
      </div>
      {hasChildren && open && (
        <ul>{node.children!.map((child) => <TreeItem key={child.id} node={child} onSelect={onSelect} selectedId={selectedId} />)}</ul>
      )}
    </li>
  );
}
