# YeetPlex Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a Windows 95-themed memecoin launchpad powered by Metaplex Genesis LaunchPool V2 + Raydium V2 CPMM graduation.

**Architecture:** Next.js 14 App Router with React 18. Single-page desktop simulation using 98.css for Win95 styling. Zustand for state management. Genesis JS client (`@metaplex-foundation/genesis`) for on-chain interactions via Umi. Configurable Solana network (devnet/mainnet/localnet).

**Tech Stack:** Next.js 14, React 18, TypeScript, 98.css, Zustand, @solana/web3.js, @solana/wallet-adapter-react, @metaplex-foundation/umi, @metaplex-foundation/genesis

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.js`
- Create: `.gitignore`
- Create: `.env.local`
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`

**Step 1: Initialize Next.js project**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex
npx create-next-app@latest . --typescript --tailwind=no --eslint --app --src-dir --import-alias="@/*" --use-pnpm
```

Expected: Project scaffolded with Next.js 14+ App Router

**Step 2: Install core dependencies**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex
pnpm add 98.css zustand @solana/web3.js @solana/wallet-adapter-base @solana/wallet-adapter-react @solana/wallet-adapter-react-ui @solana/wallet-adapter-wallets @metaplex-foundation/umi @metaplex-foundation/umi-bundle-defaults @metaplex-foundation/mpl-toolbox @metaplex-foundation/mpl-token-metadata
```

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex
pnpm add -D @types/node @types/react @types/react-dom
```

**Step 3: Install Genesis client from local path**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex
pnpm add /Users/kelliott/ChatTGE/genesis/clients/js
```

Note: If local install fails, copy the built client or use `file:` protocol in package.json.

**Step 4: Create environment config**

Create `.env.local`:
```
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_GENESIS_PROGRAM_ID=GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B
```

**Step 5: Update next.config.js for Solana compatibility**

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      os: false,
      path: false,
      crypto: false,
    };
    return config;
  },
};

module.exports = nextConfig;
```

**Step 6: Create minimal layout.tsx**

```tsx
// src/app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'YeetPlex - Memecoin Launchpad',
  description: 'Launch memecoins on Solana with Metaplex Genesis',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

**Step 7: Create minimal page.tsx**

```tsx
// src/app/page.tsx
export default function Home() {
  return <div>YeetPlex Loading...</div>;
}
```

**Step 8: Verify build**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex && pnpm build
```

Expected: Build succeeds with no errors

**Step 9: Commit**

```bash
git init && git add -A && git commit -m "feat: scaffold Next.js project with Solana dependencies"
```

---

## Task 2: Solana & Genesis Provider Setup

**Files:**
- Create: `src/lib/constants.ts`
- Create: `src/lib/solana.ts`
- Create: `src/providers/SolanaProvider.tsx`
- Create: `src/providers/UmiProvider.tsx`
- Modify: `src/app/layout.tsx`

**Step 1: Create constants**

```typescript
// src/lib/constants.ts
import { publicKey } from '@metaplex-foundation/umi';

export const GENESIS_PROGRAM_ID = publicKey(
  process.env.NEXT_PUBLIC_GENESIS_PROGRAM_ID || 'GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B'
);

export const FEE_WALLET = publicKey('9kFjQsxtpBsaw8s7aUyiY3wazYDNgFP4Lj5rsBVVF8tb');

export const WRAPPED_SOL_MINT = publicKey('So11111111111111111111111111111111111111112');

export const SOLANA_NETWORK = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';

export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://api.devnet.solana.com';

export const DEFAULT_TOKEN_DECIMALS = 9;
export const DEFAULT_TOTAL_SUPPLY = 1_000_000_000n; // 1 billion
export const DEFAULT_DEPOSIT_FEE_BPS = 200n; // 2%
export const BPS_DIVISOR = 10_000n;
```

**Step 2: Create Solana wallet provider**

```tsx
// src/providers/SolanaProvider.tsx
'use client';

import { useMemo, ReactNode } from 'react';
import {
  ConnectionProvider,
  WalletProvider,
} from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { RPC_URL } from '@/lib/constants';

import '@solana/wallet-adapter-react-ui/styles.css';

export function SolanaProvider({ children }: { children: ReactNode }) {
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
    []
  );

  return (
    <ConnectionProvider endpoint={RPC_URL}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
```

**Step 3: Create Umi provider with Genesis plugin**

```tsx
// src/providers/UmiProvider.tsx
'use client';

import { createContext, useContext, useMemo, ReactNode } from 'react';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { mplToolbox } from '@metaplex-foundation/mpl-toolbox';
import { mplTokenMetadata } from '@metaplex-foundation/mpl-token-metadata';
import { genesis } from '@metaplex-foundation/genesis';
import { walletAdapterIdentity } from '@metaplex-foundation/umi-signer-wallet-adapters';
import { useWallet } from '@solana/wallet-adapter-react';
import type { Umi } from '@metaplex-foundation/umi';
import { RPC_URL } from '@/lib/constants';

const UmiContext = createContext<Umi | null>(null);

export function UmiProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();

  const umi = useMemo(() => {
    const u = createUmi(RPC_URL)
      .use(mplToolbox())
      .use(mplTokenMetadata())
      .use(genesis());

    if (wallet.publicKey) {
      u.use(walletAdapterIdentity(wallet));
    }

    return u;
  }, [wallet]);

  return <UmiContext.Provider value={umi}>{children}</UmiContext.Provider>;
}

export function useUmi(): Umi {
  const umi = useContext(UmiContext);
  if (!umi) throw new Error('useUmi must be used within UmiProvider');
  return umi;
}
```

**Step 4: Wire providers into layout**

Update `src/app/layout.tsx` to wrap children with SolanaProvider > UmiProvider.

**Step 5: Install wallet adapter UI dependency**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex
pnpm add @metaplex-foundation/umi-signer-wallet-adapters
```

**Step 6: Verify dev server starts**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex && pnpm dev
```

Expected: Dev server starts without errors on localhost:3000

**Step 7: Commit**

```bash
git add -A && git commit -m "feat: add Solana wallet and Umi/Genesis providers"
```

---

## Task 3: Win95 Design System & Base Components

**Files:**
- Create: `src/app/globals.css` (replace)
- Create: `src/components/shared/Button95.tsx`
- Create: `src/components/shared/ProgressBar95.tsx`
- Create: `src/components/shared/Dialog95.tsx`
- Create: `src/components/shared/ListView95.tsx`
- Create: `src/components/shared/TreeView95.tsx`
- Create: `src/components/shared/Toolbar95.tsx`
- Create: `src/components/shared/Tabs95.tsx`
- Create: `src/components/shared/TextInput95.tsx`
- Create: `src/components/shared/WizardDialog95.tsx`

**Step 1: Set up globals.css with 98.css import and custom Win95 styles**

```css
/* src/app/globals.css */
@import '98.css';

:root {
  --win95-desktop: #008080;
  --win95-window-bg: #c0c0c0;
  --win95-title-active: #000080;
  --win95-title-inactive: #808080;
  --win95-title-text: #ffffff;
  --win95-button-face: #c0c0c0;
  --win95-button-highlight: #ffffff;
  --win95-button-shadow: #808080;
  --win95-button-dark-shadow: #000000;
  --win95-selection: #000080;
  --win95-selection-text: #ffffff;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  height: 100%;
  overflow: hidden;
  font-family: 'Pixelated MS Sans Serif', Arial, sans-serif;
  font-size: 11px;
}

/* Custom cursor styles */
body {
  cursor: default;
}

body.waiting {
  cursor: wait;
}

body.waiting * {
  cursor: wait !important;
}

/* Desktop selection */
::selection {
  background: var(--win95-selection);
  color: var(--win95-selection-text);
}

/* Scrollbar styling */
::-webkit-scrollbar {
  width: 16px;
  height: 16px;
}

::-webkit-scrollbar-track {
  background: var(--win95-button-face);
}

::-webkit-scrollbar-thumb {
  background: var(--win95-button-face);
  border: 1px solid;
  border-color: var(--win95-button-highlight) var(--win95-button-dark-shadow)
    var(--win95-button-dark-shadow) var(--win95-button-highlight);
}
```

**Step 2: Create Button95 component**

```tsx
// src/components/shared/Button95.tsx
'use client';

import { ButtonHTMLAttributes, ReactNode } from 'react';

interface Button95Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'default' | 'flat';
}

export function Button95({ children, variant = 'default', className = '', ...props }: Button95Props) {
  return (
    <button className={className} {...props}>
      {children}
    </button>
  );
}
```

Note: 98.css auto-styles `<button>` elements. We wrap for consistency but rely on 98.css defaults.

**Step 3: Create ProgressBar95**

```tsx
// src/components/shared/ProgressBar95.tsx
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
```

Note: 98.css styles `[role=progressbar]` automatically with Win95 look.

**Step 4: Create Dialog95**

```tsx
// src/components/shared/Dialog95.tsx
'use client';

import { ReactNode } from 'react';
import styles from './Dialog95.module.css';

interface Dialog95Props {
  title: string;
  icon?: 'error' | 'warning' | 'info' | 'question';
  message: string;
  buttons?: Array<{ label: string; onClick: () => void; default?: boolean }>;
  onClose: () => void;
}

const ICON_MAP = {
  error: '❌',
  warning: '⚠️',
  info: 'ℹ️',
  question: '❓',
};

export function Dialog95({ title, icon, message, buttons, onClose }: Dialog95Props) {
  const defaultButtons = buttons || [{ label: 'OK', onClick: onClose, default: true }];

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
              <button key={btn.label} onClick={btn.onClick}>
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
```

Create CSS module:
```css
/* src/components/shared/Dialog95.module.css */
.overlay {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  background: rgba(0, 0, 0, 0.3);
}

.content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.icon {
  font-size: 32px;
  flex-shrink: 0;
}

.buttons {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
```

**Step 5: Create ListView95**

```tsx
// src/components/shared/ListView95.tsx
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
              <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr
              key={i}
              onClick={() => onRowClick?.(row)}
              className={i === selectedIndex ? styles.selected : ''}
            >
              {columns.map((col) => (
                <td key={col.key}>
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

```css
/* src/components/shared/ListView95.module.css */
.container {
  border: 2px inset;
  background: white;
  overflow: auto;
  flex: 1;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}

.table th {
  background: var(--win95-button-face, #c0c0c0);
  border: 1px solid;
  border-color: #fff #808080 #808080 #fff;
  padding: 2px 6px;
  text-align: left;
  position: sticky;
  top: 0;
  user-select: none;
  font-weight: normal;
}

.table td {
  padding: 1px 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.table tr:hover {
  background: #000080;
  color: #fff;
  cursor: pointer;
}

.selected {
  background: #000080 !important;
  color: #fff !important;
}
```

**Step 6: Create TreeView95**

```tsx
// src/components/shared/TreeView95.tsx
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

function TreeItem({
  node,
  onSelect,
  selectedId,
}: {
  node: TreeNode;
  onSelect?: (node: TreeNode) => void;
  selectedId?: string;
}) {
  const [open, setOpen] = useState(true);
  const hasChildren = node.children && node.children.length > 0;

  return (
    <li>
      <div
        className={`${styles.item} ${selectedId === node.id ? styles.selected : ''}`}
        onClick={() => {
          if (hasChildren) setOpen(!open);
          onSelect?.(node);
        }}
      >
        {hasChildren && <span className={styles.toggle}>{open ? '📂' : '📁'}</span>}
        {!hasChildren && <span className={styles.toggle}>📄</span>}
        <span>{node.label}</span>
      </div>
      {hasChildren && open && (
        <ul>
          {node.children!.map((child) => (
            <TreeItem key={child.id} node={child} onSelect={onSelect} selectedId={selectedId} />
          ))}
        </ul>
      )}
    </li>
  );
}
```

```css
/* src/components/shared/TreeView95.module.css */
.item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 1px 4px;
  cursor: pointer;
  user-select: none;
}

.item:hover {
  background: #000080;
  color: #fff;
}

.selected {
  background: #000080 !important;
  color: #fff !important;
}

.toggle {
  flex-shrink: 0;
  font-size: 14px;
}
```

**Step 7: Create Tabs95**

```tsx
// src/components/shared/Tabs95.tsx
'use client';

import { useState, ReactNode } from 'react';

interface Tab {
  id: string;
  label: string;
  content: ReactNode;
}

interface Tabs95Props {
  tabs: Tab[];
  defaultTab?: string;
}

export function Tabs95({ tabs, defaultTab }: Tabs95Props) {
  const [active, setActive] = useState(defaultTab || tabs[0]?.id);

  return (
    <div>
      <menu role="tablist">
        {tabs.map((tab) => (
          <li key={tab.id} role="tab" aria-selected={active === tab.id} onClick={() => setActive(tab.id)}>
            <a href={`#${tab.id}`}>{tab.label}</a>
          </li>
        ))}
      </menu>
      <div className="window" role="tabpanel" style={{ margin: 0 }}>
        <div className="window-body">
          {tabs.find((t) => t.id === active)?.content}
        </div>
      </div>
    </div>
  );
}
```

**Step 8: Create TextInput95**

```tsx
// src/components/shared/TextInput95.tsx
'use client';

import { InputHTMLAttributes } from 'react';

interface TextInput95Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function TextInput95({ label, id, ...props }: TextInput95Props) {
  return (
    <div className="field-row-stacked" style={{ width: '100%' }}>
      {label && <label htmlFor={id}>{label}</label>}
      <input id={id} type="text" {...props} />
    </div>
  );
}
```

**Step 9: Create WizardDialog95**

```tsx
// src/components/shared/WizardDialog95.tsx
'use client';

import { useState, ReactNode } from 'react';
import styles from './WizardDialog95.module.css';

export interface WizardStep {
  id: string;
  title: string;
  content: ReactNode;
  validate?: () => boolean;
}

interface WizardDialog95Props {
  title: string;
  steps: WizardStep[];
  onFinish: () => void;
  onCancel: () => void;
  finishLabel?: string;
  sideImage?: ReactNode;
}

export function WizardDialog95({
  title,
  steps,
  onFinish,
  onCancel,
  finishLabel = 'Finish',
  sideImage,
}: WizardDialog95Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;

  const goBack = () => setCurrentStep((s) => Math.max(0, s - 1));
  const goNext = () => {
    const step = steps[currentStep];
    if (step.validate && !step.validate()) return;
    setCurrentStep((s) => Math.min(steps.length - 1, s + 1));
  };

  return (
    <div className={styles.wizard}>
      <div className={styles.body}>
        {sideImage && <div className={styles.sidebar}>{sideImage}</div>}
        <div className={styles.content}>
          <h3 className={styles.stepTitle}>{steps[currentStep].title}</h3>
          <hr />
          <div className={styles.stepContent}>{steps[currentStep].content}</div>
        </div>
      </div>
      <hr />
      <div className={styles.footer}>
        <button onClick={onCancel}>Cancel</button>
        <button disabled={isFirst} onClick={goBack}>
          &lt; Back
        </button>
        {isLast ? (
          <button onClick={onFinish}>{finishLabel}</button>
        ) : (
          <button onClick={goNext}>Next &gt;</button>
        )}
      </div>
    </div>
  );
}
```

```css
/* src/components/shared/WizardDialog95.module.css */
.wizard {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.body {
  display: flex;
  flex: 1;
  gap: 12px;
  padding: 8px;
}

.sidebar {
  width: 160px;
  flex-shrink: 0;
  background: #000080;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12px;
}

.content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.stepTitle {
  font-size: 13px;
  font-weight: bold;
  margin-bottom: 4px;
}

.stepContent {
  flex: 1;
  margin-top: 8px;
  overflow-y: auto;
}

.footer {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  padding: 8px;
}
```

**Step 10: Verify all components render**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex && pnpm build
```

Expected: Build succeeds

**Step 11: Commit**

```bash
git add -A && git commit -m "feat: add Win95 design system with 98.css and shared components"
```

---

## Task 4: Window Manager System

**Files:**
- Create: `src/hooks/useWindowManager.ts`
- Create: `src/components/desktop/Window.tsx`
- Create: `src/components/desktop/Window.module.css`
- Create: `src/components/desktop/WindowManager.tsx`

**Step 1: Create window manager hook with Zustand**

```typescript
// src/hooks/useWindowManager.ts
import { create } from 'zustand';

export interface WindowState {
  id: string;
  title: string;
  type: 'explorer' | 'detail' | 'wizard' | 'portfolio' | 'settings' | 'wallet' | 'about';
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  data?: any; // window-specific data (e.g., token mint for detail view)
}

interface WindowManagerState {
  windows: WindowState[];
  nextZIndex: number;
  openWindow: (window: Omit<WindowState, 'zIndex'>) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  maximizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  resizeWindow: (id: string, width: number, height: number) => void;
}

export const useWindowManager = create<WindowManagerState>((set) => ({
  windows: [],
  nextZIndex: 1,
  openWindow: (win) =>
    set((state) => {
      // If window with same ID exists, just focus it
      const existing = state.windows.find((w) => w.id === win.id);
      if (existing) {
        return {
          windows: state.windows.map((w) =>
            w.id === win.id
              ? { ...w, minimized: false, zIndex: state.nextZIndex }
              : w
          ),
          nextZIndex: state.nextZIndex + 1,
        };
      }
      return {
        windows: [...state.windows, { ...win, zIndex: state.nextZIndex }],
        nextZIndex: state.nextZIndex + 1,
      };
    }),
  closeWindow: (id) =>
    set((state) => ({
      windows: state.windows.filter((w) => w.id !== id),
    })),
  focusWindow: (id) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, zIndex: state.nextZIndex } : w
      ),
      nextZIndex: state.nextZIndex + 1,
    })),
  minimizeWindow: (id) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, minimized: true } : w
      ),
    })),
  maximizeWindow: (id) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, maximized: true } : w
      ),
    })),
  restoreWindow: (id) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, maximized: false, minimized: false } : w
      ),
    })),
  moveWindow: (id, x, y) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, x, y } : w
      ),
    })),
  resizeWindow: (id, width, height) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, width, height } : w
      ),
    })),
}));
```

**Step 2: Create draggable Window component**

```tsx
// src/components/desktop/Window.tsx
'use client';

import { useRef, useCallback, ReactNode } from 'react';
import { useWindowManager, WindowState } from '@/hooks/useWindowManager';
import styles from './Window.module.css';

interface WindowProps {
  window: WindowState;
  children: ReactNode;
  menuBar?: ReactNode;
}

export function Window({ window: win, children, menuBar }: WindowProps) {
  const { closeWindow, focusWindow, minimizeWindow, maximizeWindow, restoreWindow, moveWindow } =
    useWindowManager();
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (win.maximized) return;
      focusWindow(win.id);
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: win.x,
        origY: win.y,
      };

      const onMouseMove = (e: MouseEvent) => {
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        moveWindow(win.id, dragRef.current.origX + dx, dragRef.current.origY + dy);
      };

      const onMouseUp = () => {
        dragRef.current = null;
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    },
    [win.id, win.x, win.y, win.maximized, focusWindow, moveWindow]
  );

  if (win.minimized) return null;

  const windowStyle: React.CSSProperties = win.maximized
    ? { position: 'absolute', top: 0, left: 0, right: 0, bottom: 28, zIndex: win.zIndex }
    : {
        position: 'absolute',
        top: win.y,
        left: win.x,
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
      };

  return (
    <div
      className={`window ${styles.window}`}
      style={windowStyle}
      onMouseDown={() => focusWindow(win.id)}
    >
      <div className="title-bar" onMouseDown={onMouseDown}>
        <div className="title-bar-text">{win.title}</div>
        <div className="title-bar-controls">
          <button aria-label="Minimize" onClick={() => minimizeWindow(win.id)} />
          <button
            aria-label={win.maximized ? 'Restore' : 'Maximize'}
            onClick={() => (win.maximized ? restoreWindow(win.id) : maximizeWindow(win.id))}
          />
          <button aria-label="Close" onClick={() => closeWindow(win.id)} />
        </div>
      </div>
      {menuBar}
      <div className={`window-body ${styles.body}`}>{children}</div>
    </div>
  );
}
```

```css
/* src/components/desktop/Window.module.css */
.window {
  display: flex;
  flex-direction: column;
  box-shadow: 2px 2px 8px rgba(0, 0, 0, 0.3);
}

.body {
  flex: 1;
  overflow: auto;
  display: flex;
  flex-direction: column;
}
```

**Step 3: Create WindowManager that renders all open windows**

```tsx
// src/components/desktop/WindowManager.tsx
'use client';

import { useWindowManager } from '@/hooks/useWindowManager';
import { Window } from './Window';
import { TokenExplorer } from '@/components/windows/TokenExplorer';
import { TokenDetail } from '@/components/windows/TokenDetail';
import { TokenWizard } from '@/components/windows/TokenWizard';
import { Portfolio } from '@/components/windows/Portfolio';
import { Settings } from '@/components/windows/Settings';
import { WalletConnect } from '@/components/windows/WalletConnect';
import { AboutWindow } from '@/components/windows/AboutWindow';

const WINDOW_COMPONENTS: Record<string, React.ComponentType<{ windowId: string; data?: any }>> = {
  explorer: TokenExplorer,
  detail: TokenDetail,
  wizard: TokenWizard,
  portfolio: Portfolio,
  settings: Settings,
  wallet: WalletConnect,
  about: AboutWindow,
};

export function WindowManager() {
  const { windows } = useWindowManager();

  return (
    <>
      {windows.map((win) => {
        const Component = WINDOW_COMPONENTS[win.type];
        if (!Component) return null;
        return (
          <Window key={win.id} window={win}>
            <Component windowId={win.id} data={win.data} />
          </Window>
        );
      })}
    </>
  );
}
```

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: add window manager with draggable Win95 windows"
```

---

## Task 5: Desktop Environment (Desktop, Taskbar, Start Menu, Icons)

**Files:**
- Create: `src/components/desktop/Desktop.tsx`
- Create: `src/components/desktop/Desktop.module.css`
- Create: `src/components/desktop/Taskbar.tsx`
- Create: `src/components/desktop/Taskbar.module.css`
- Create: `src/components/desktop/StartMenu.tsx`
- Create: `src/components/desktop/StartMenu.module.css`
- Create: `src/components/desktop/DesktopIcon.tsx`
- Create: `src/components/desktop/DesktopIcon.module.css`
- Create: `src/components/desktop/BootScreen.tsx`
- Create: `src/components/desktop/BootScreen.module.css`
- Modify: `src/app/page.tsx`

**Step 1: Create DesktopIcon component**

```tsx
// src/components/desktop/DesktopIcon.tsx
'use client';

import styles from './DesktopIcon.module.css';

interface DesktopIconProps {
  label: string;
  icon: string; // emoji or image path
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
```

```css
/* src/components/desktop/DesktopIcon.module.css */
.icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 75px;
  padding: 4px;
  cursor: pointer;
  user-select: none;
}

.icon:hover .label {
  background: #000080;
  color: #fff;
}

.image {
  font-size: 32px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.label {
  text-align: center;
  color: #fff;
  font-size: 11px;
  padding: 1px 3px;
  word-break: break-word;
  text-shadow: 1px 1px 1px #000;
}
```

**Step 2: Create StartMenu component**

```tsx
// src/components/desktop/StartMenu.tsx
'use client';

import styles from './StartMenu.module.css';

interface MenuItem {
  label: string;
  icon: string;
  onClick: () => void;
  divider?: boolean;
}

interface StartMenuProps {
  items: MenuItem[];
  onClose: () => void;
}

export function StartMenu({ items, onClose }: StartMenuProps) {
  return (
    <>
      <div className={styles.backdrop} onClick={onClose} />
      <div className={styles.menu}>
        <div className={styles.sidebar}>
          <span className={styles.sidebarText}>YeetPlex95</span>
        </div>
        <div className={styles.items}>
          {items.map((item, i) => (
            <div key={i}>
              {item.divider && <hr className={styles.divider} />}
              <button
                className={styles.item}
                onClick={() => {
                  item.onClick();
                  onClose();
                }}
              >
                <span className={styles.itemIcon}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
```

```css
/* src/components/desktop/StartMenu.module.css */
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 9998;
}

.menu {
  position: fixed;
  bottom: 28px;
  left: 0;
  z-index: 9999;
  background: #c0c0c0;
  border: 2px outset #c0c0c0;
  display: flex;
  min-width: 200px;
  box-shadow: 2px -2px 4px rgba(0, 0, 0, 0.3);
}

.sidebar {
  width: 24px;
  background: linear-gradient(to top, #000080, #1084d0);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 4px;
}

.sidebarText {
  color: #c0c0c0;
  font-weight: bold;
  font-size: 16px;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  letter-spacing: 1px;
}

.items {
  flex: 1;
  padding: 2px;
}

.item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 4px 8px;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 11px;
  text-align: left;
}

.item:hover {
  background: #000080;
  color: #fff;
}

.itemIcon {
  font-size: 20px;
  width: 24px;
  text-align: center;
}

.divider {
  margin: 2px 4px;
  border: none;
  border-top: 1px solid #808080;
  border-bottom: 1px solid #fff;
}
```

**Step 3: Create Taskbar component**

```tsx
// src/components/desktop/Taskbar.tsx
'use client';

import { useState, useEffect } from 'react';
import { useWindowManager } from '@/hooks/useWindowManager';
import { useWallet } from '@solana/wallet-adapter-react';
import { StartMenu } from './StartMenu';
import styles from './Taskbar.module.css';
import { SOLANA_NETWORK } from '@/lib/constants';

interface TaskbarProps {
  onOpenWindow: (type: string) => void;
}

export function Taskbar({ onOpenWindow }: TaskbarProps) {
  const { windows, focusWindow, restoreWindow } = useWindowManager();
  const { connected, publicKey } = useWallet();
  const [startOpen, setStartOpen] = useState(false);
  const [time, setTime] = useState('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        })
      );
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  const menuItems = [
    { label: 'New Token...', icon: '🚀', onClick: () => onOpenWindow('wizard') },
    { label: 'Token Explorer', icon: '🌐', onClick: () => onOpenWindow('explorer') },
    { label: 'My Portfolio', icon: '📁', onClick: () => onOpenWindow('portfolio') },
    { label: 'Settings', icon: '⚙️', onClick: () => onOpenWindow('settings'), divider: true },
    {
      label: connected ? 'Disconnect Wallet' : 'Connect Wallet',
      icon: '🔌',
      onClick: () => onOpenWindow('wallet'),
      divider: true,
    },
  ];

  return (
    <div className={styles.taskbar}>
      {startOpen && <StartMenu items={menuItems} onClose={() => setStartOpen(false)} />}
      <button className={styles.startButton} onClick={() => setStartOpen(!startOpen)}>
        <span className={styles.startLogo}>🪟</span>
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
        <span
          className={styles.trayItem}
          title={connected ? `${publicKey?.toBase58().slice(0, 8)}...` : 'Not connected'}
        >
          {connected ? '🟢' : '🔴'}
        </span>
        <span className={styles.trayItem} title={`Network: ${SOLANA_NETWORK}`}>
          {SOLANA_NETWORK === 'mainnet-beta' ? '🌐' : '🧪'}
        </span>
        <span className={styles.clock}>{time}</span>
      </div>
    </div>
  );
}
```

```css
/* src/components/desktop/Taskbar.module.css */
.taskbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 28px;
  background: #c0c0c0;
  border-top: 1px solid #fff;
  display: flex;
  align-items: center;
  padding: 2px;
  z-index: 9000;
  gap: 2px;
}

.startButton {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  font-weight: bold;
  font-size: 11px;
  height: 22px;
  min-width: 54px;
}

.startLogo {
  font-size: 16px;
}

.startText {
  font-weight: bold;
}

.separator {
  width: 2px;
  height: 20px;
  border-left: 1px solid #808080;
  border-right: 1px solid #fff;
  margin: 0 2px;
}

.tasks {
  flex: 1;
  display: flex;
  gap: 2px;
  overflow: hidden;
}

.taskButton {
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  padding: 1px 6px;
  height: 22px;
  text-align: left;
}

.active {
  font-weight: bold;
}

.tray {
  display: flex;
  align-items: center;
  gap: 4px;
  border: 1px inset #c0c0c0;
  padding: 1px 6px;
  height: 22px;
}

.trayItem {
  font-size: 12px;
  cursor: pointer;
}

.clock {
  font-size: 11px;
  min-width: 50px;
  text-align: center;
}
```

**Step 4: Create BootScreen component**

```tsx
// src/components/desktop/BootScreen.tsx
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
          <div role="progressbar" aria-valuenow={phase * 33} aria-valuemin={0} aria-valuemax={100} className={styles.progress}>
            <div style={{ width: `${phase * 33}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}
```

```css
/* src/components/desktop/BootScreen.module.css */
.boot {
  position: fixed;
  inset: 0;
  background: #000080;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  color: #fff;
}

.content {
  text-align: center;
}

.title {
  font-size: 48px;
  font-family: 'Pixelated MS Sans Serif', Arial, sans-serif;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 14px;
  margin-bottom: 32px;
  opacity: 0.8;
}

.messages {
  font-size: 12px;
  margin-bottom: 24px;
  min-height: 60px;
}

.messages p {
  margin: 4px 0;
}

.progress {
  width: 300px;
  margin: 0 auto;
}
```

**Step 5: Create Desktop component (ties everything together)**

```tsx
// src/components/desktop/Desktop.tsx
'use client';

import { useState, useCallback } from 'react';
import { useWindowManager } from '@/hooks/useWindowManager';
import { WindowManager } from './WindowManager';
import { Taskbar } from './Taskbar';
import { DesktopIcon } from './DesktopIcon';
import { BootScreen } from './BootScreen';
import styles from './Desktop.module.css';

const DESKTOP_ICONS = [
  { label: 'Token Explorer', icon: '🌐', type: 'explorer' },
  { label: 'New Launch', icon: '🚀', type: 'wizard' },
  { label: 'My Tokens', icon: '📁', type: 'portfolio' },
  { label: 'Network\nNeighborhood', icon: '🔌', type: 'wallet' },
  { label: 'Recycle Bin', icon: '🗑️', type: 'about' },
];

const WINDOW_DEFAULTS: Record<string, { title: string; width: number; height: number }> = {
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
      const defaults = WINDOW_DEFAULTS[type] || { title: type, width: 500, height: 400 };
      // Slight random offset so windows don't stack exactly
      const offset = Math.random() * 60;
      openWindow({
        id: data ? `${type}-${data}` : type,
        title: defaults.title,
        type: type as any,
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

  if (!booted) {
    return <BootScreen onComplete={() => setBooted(true)} />;
  }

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
```

```css
/* src/components/desktop/Desktop.module.css */
.desktop {
  position: fixed;
  inset: 0;
  background: #008080;
  overflow: hidden;
  padding-bottom: 28px; /* taskbar height */
}

.icons {
  display: flex;
  flex-direction: column;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px;
  height: calc(100vh - 36px);
  align-content: flex-start;
}
```

**Step 6: Update page.tsx to render Desktop**

```tsx
// src/app/page.tsx
'use client';

import { Desktop } from '@/components/desktop/Desktop';

export default function Home() {
  return <Desktop />;
}
```

**Step 7: Verify dev server renders desktop**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex && pnpm dev
```

Expected: Desktop shows boot screen, then teal desktop with icons and taskbar

**Step 8: Commit**

```bash
git add -A && git commit -m "feat: add desktop environment with taskbar, start menu, icons, and boot screen"
```

---

## Task 6: Genesis Integration Hooks

**Files:**
- Create: `src/lib/genesis.ts`
- Create: `src/hooks/useGenesis.ts`
- Create: `src/hooks/useTokenFeed.ts`
- Create: `src/hooks/usePortfolio.ts`
- Create: `src/stores/tokenStore.ts`
- Create: `src/types/index.ts`

**Step 1: Create shared types**

```typescript
// src/types/index.ts
import type { PublicKey } from '@metaplex-foundation/umi';

export interface TokenLaunch {
  genesisAccount: string;
  mint: string;
  name: string;
  symbol: string;
  uri: string;
  totalSupply: bigint;
  solRaised: bigint;
  depositCount: bigint;
  claimCount: bigint;
  status: 'depositing' | 'claiming' | 'graduated' | 'ended' | 'failed';
  depositStart: bigint;
  depositEnd: bigint;
  claimStart: bigint;
  claimEnd: bigint;
  baseTokenAllocation: bigint;
  weightedTotal: bigint;
  authority: string;
}

export interface UserDeposit {
  mint: string;
  name: string;
  symbol: string;
  depositPda: string;
  amountDeposited: bigint;
  weightedAmount: bigint;
  claimed: boolean;
  refunded: boolean;
  estimatedTokens: bigint;
}

export interface CreateTokenParams {
  name: string;
  symbol: string;
  uri: string;
  totalSupply: bigint;
  decimals: number;
  depositDurationSeconds: number;
  claimDelaySeconds: number;
  raydiumBaseTokenAllocation: bigint;
  launchPoolBaseTokenAllocation: bigint;
}
```

**Step 2: Create Genesis helper library**

```typescript
// src/lib/genesis.ts
import {
  publicKey,
  generateSigner,
  transactionBuilder,
  type Umi,
  type PublicKey,
  type Signer,
} from '@metaplex-foundation/umi';
import {
  initializeV2,
  addLaunchPoolBucketV2,
  addRaydiumCpmmBucketV2,
  finalizeV2,
  depositLaunchPoolV2,
  withdrawLaunchPoolV2,
  claimLaunchPoolV2,
  findGenesisAccountV2Pda,
  findLaunchPoolBucketV2Pda,
  findRaydiumCpmmBucketV2Pda,
  findLaunchPoolDepositV2Pda,
  findRaydiumBucketSignerPda,
  fetchGenesisAccountV2,
  fetchLaunchPoolBucketV2,
  fetchLaunchPoolDepositV2,
  safeFetchLaunchPoolDepositV2,
  fetchAllLaunchPoolBucketV2,
  fetchAllGenesisAccountV2,
  WRAPPED_SOL_MINT,
  FEE_WALLET,
} from '@metaplex-foundation/genesis';
import { setComputeUnitLimit } from '@metaplex-foundation/mpl-toolbox';
import type { CreateTokenParams, TokenLaunch } from '@/types';

export async function createTokenLaunch(
  umi: Umi,
  params: CreateTokenParams
): Promise<{ mint: Signer; genesisAccount: PublicKey }> {
  const baseMint = generateSigner(umi);
  const now = BigInt(Math.floor(Date.now() / 1000));
  const depositEnd = now + BigInt(params.depositDurationSeconds);
  const claimStart = depositEnd + BigInt(params.claimDelaySeconds);
  const claimEnd = claimStart + 86400n; // 24h claim window

  const padding47 = Array(47).fill(0);

  // Step 1: Initialize Genesis Account
  const initTx = initializeV2(umi, {
    baseMint,
    fundingMode: 0,
    totalSupplyBaseToken: params.totalSupply,
    name: params.name,
    uri: params.uri,
    symbol: params.symbol,
    decimals: params.decimals,
  });

  const [genesisAccount] = findGenesisAccountV2Pda(umi, {
    baseMint: baseMint.publicKey,
    genesisIndex: 0,
  });

  // Step 2: Add LaunchPool Bucket
  const addLaunchPoolTx = addLaunchPoolBucketV2(umi, {
    genesisAccount,
    baseMint: baseMint.publicKey,
    bucketIndex: 0,
    baseTokenAllocation: params.launchPoolBaseTokenAllocation,
    depositStartCondition: {
      __kind: 'TimeAbsolute',
      padding: padding47,
      time: now,
      triggeredTimestamp: null,
    },
    depositEndCondition: {
      __kind: 'TimeAbsolute',
      padding: padding47,
      time: depositEnd,
      triggeredTimestamp: null,
    },
    claimStartCondition: {
      __kind: 'TimeAbsolute',
      padding: padding47,
      time: claimStart,
      triggeredTimestamp: null,
    },
    claimEndCondition: {
      __kind: 'TimeAbsolute',
      padding: padding47,
      time: claimEnd,
      triggeredTimestamp: null,
    },
  });

  // Step 3: Add Raydium CPMM Bucket
  const [raydiumBucket] = findRaydiumCpmmBucketV2Pda(umi, {
    genesisAccount,
    bucketIndex: 1,
  });

  const [bucketSigner] = findRaydiumBucketSignerPda(umi, {
    bucket: raydiumBucket,
  });

  const addRaydiumTx = addRaydiumCpmmBucketV2(umi, {
    genesisAccount,
    baseMint: baseMint.publicKey,
    bucket: raydiumBucket,
    bucketSigner,
    bucketIndex: 1,
    baseTokenAllocation: params.raydiumBaseTokenAllocation,
    startCondition: {
      __kind: 'TimeAbsolute',
      padding: padding47,
      time: claimStart,
      triggeredTimestamp: null,
    },
  });

  // Step 4: Finalize
  const [launchPoolBucket] = findLaunchPoolBucketV2Pda(umi, {
    genesisAccount,
    bucketIndex: 0,
  });

  const finalizeTx = finalizeV2(umi, {
    baseMint: baseMint.publicKey,
    genesisAccount,
  }).addRemainingAccounts([
    { pubkey: publicKey(launchPoolBucket), isSigner: false, isWritable: false },
    { pubkey: publicKey(raydiumBucket), isSigner: false, isWritable: false },
  ]);

  // Execute all transactions
  await transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(initTx)
    .sendAndConfirm(umi);

  await transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(addLaunchPoolTx)
    .sendAndConfirm(umi);

  await transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(addRaydiumTx)
    .sendAndConfirm(umi);

  await transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(finalizeTx)
    .sendAndConfirm(umi);

  return { mint: baseMint, genesisAccount };
}

export async function depositToLaunchPool(
  umi: Umi,
  genesisAccount: PublicKey,
  baseMint: PublicKey,
  amount: bigint
) {
  const [bucket] = findLaunchPoolBucketV2Pda(umi, {
    genesisAccount,
    bucketIndex: 0,
  });

  await transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      depositLaunchPoolV2(umi, {
        genesisAccount,
        bucket,
        baseMint,
        amountQuoteToken: amount,
      })
    )
    .sendAndConfirm(umi);
}

export async function withdrawFromLaunchPool(
  umi: Umi,
  genesisAccount: PublicKey,
  baseMint: PublicKey,
  amount: bigint
) {
  const [bucket] = findLaunchPoolBucketV2Pda(umi, {
    genesisAccount,
    bucketIndex: 0,
  });

  await transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      withdrawLaunchPoolV2(umi, {
        genesisAccount,
        bucket,
        baseMint,
        amountQuoteToken: amount,
      })
    )
    .sendAndConfirm(umi);
}

export async function claimFromLaunchPool(
  umi: Umi,
  genesisAccount: PublicKey,
  baseMint: PublicKey
) {
  const [bucket] = findLaunchPoolBucketV2Pda(umi, {
    genesisAccount,
    bucketIndex: 0,
  });

  await transactionBuilder()
    .add(setComputeUnitLimit(umi, { units: 400_000 }))
    .add(
      claimLaunchPoolV2(umi, {
        genesisAccount,
        bucket,
        baseMint,
      })
    )
    .sendAndConfirm(umi);
}

export function getLaunchStatus(
  depositStart: bigint,
  depositEnd: bigint,
  claimStart: bigint,
  claimEnd: bigint
): TokenLaunch['status'] {
  const now = BigInt(Math.floor(Date.now() / 1000));
  if (now < depositStart) return 'depositing'; // not started yet but coming
  if (now >= depositStart && now < depositEnd) return 'depositing';
  if (now >= depositEnd && now < claimStart) return 'ended'; // waiting for claim
  if (now >= claimStart && now < claimEnd) return 'claiming';
  return 'ended';
}

export function formatSol(lamports: bigint): string {
  const sol = Number(lamports) / 1_000_000_000;
  return sol.toFixed(4);
}

export function formatTokenAmount(amount: bigint, decimals: number = 9): string {
  const divisor = 10 ** decimals;
  const num = Number(amount) / divisor;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(2)}K`;
  return num.toFixed(2);
}

export function solToLamports(sol: number): bigint {
  return BigInt(Math.floor(sol * 1_000_000_000));
}
```

**Step 3: Create token feed store with Zustand**

```typescript
// src/stores/tokenStore.ts
import { create } from 'zustand';
import type { TokenLaunch, UserDeposit } from '@/types';

interface TokenStore {
  launches: TokenLaunch[];
  userDeposits: UserDeposit[];
  loading: boolean;
  error: string | null;
  setLaunches: (launches: TokenLaunch[]) => void;
  setUserDeposits: (deposits: UserDeposit[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addLaunch: (launch: TokenLaunch) => void;
}

export const useTokenStore = create<TokenStore>((set) => ({
  launches: [],
  userDeposits: [],
  loading: false,
  error: null,
  setLaunches: (launches) => set({ launches }),
  setUserDeposits: (deposits) => set({ userDeposits: deposits }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  addLaunch: (launch) => set((state) => ({ launches: [launch, ...state.launches] })),
}));
```

**Step 4: Create useGenesis hook**

```typescript
// src/hooks/useGenesis.ts
'use client';

import { useCallback, useState } from 'react';
import { useUmi } from '@/providers/UmiProvider';
import {
  createTokenLaunch,
  depositToLaunchPool,
  withdrawFromLaunchPool,
  claimFromLaunchPool,
  solToLamports,
} from '@/lib/genesis';
import { publicKey } from '@metaplex-foundation/umi';
import type { CreateTokenParams } from '@/types';

export function useGenesis() {
  const umi = useUmi();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createLaunch = useCallback(
    async (params: CreateTokenParams) => {
      setLoading(true);
      setError(null);
      try {
        document.body.classList.add('waiting');
        const result = await createTokenLaunch(umi, params);
        return result;
      } catch (err: any) {
        setError(err.message || 'Failed to create token');
        throw err;
      } finally {
        setLoading(false);
        document.body.classList.remove('waiting');
      }
    },
    [umi]
  );

  const deposit = useCallback(
    async (genesisAccountStr: string, mintStr: string, solAmount: number) => {
      setLoading(true);
      setError(null);
      try {
        document.body.classList.add('waiting');
        await depositToLaunchPool(
          umi,
          publicKey(genesisAccountStr),
          publicKey(mintStr),
          solToLamports(solAmount)
        );
      } catch (err: any) {
        setError(err.message || 'Deposit failed');
        throw err;
      } finally {
        setLoading(false);
        document.body.classList.remove('waiting');
      }
    },
    [umi]
  );

  const withdraw = useCallback(
    async (genesisAccountStr: string, mintStr: string, solAmount: number) => {
      setLoading(true);
      setError(null);
      try {
        document.body.classList.add('waiting');
        await withdrawFromLaunchPool(
          umi,
          publicKey(genesisAccountStr),
          publicKey(mintStr),
          solToLamports(solAmount)
        );
      } catch (err: any) {
        setError(err.message || 'Withdrawal failed');
        throw err;
      } finally {
        setLoading(false);
        document.body.classList.remove('waiting');
      }
    },
    [umi]
  );

  const claim = useCallback(
    async (genesisAccountStr: string, mintStr: string) => {
      setLoading(true);
      setError(null);
      try {
        document.body.classList.add('waiting');
        await claimFromLaunchPool(
          umi,
          publicKey(genesisAccountStr),
          publicKey(mintStr)
        );
      } catch (err: any) {
        setError(err.message || 'Claim failed');
        throw err;
      } finally {
        setLoading(false);
        document.body.classList.remove('waiting');
      }
    },
    [umi]
  );

  return { createLaunch, deposit, withdraw, claim, loading, error };
}
```

**Step 5: Create useTokenFeed hook**

```typescript
// src/hooks/useTokenFeed.ts
'use client';

import { useEffect, useCallback } from 'react';
import { useUmi } from '@/providers/UmiProvider';
import { useTokenStore } from '@/stores/tokenStore';
import {
  fetchAllGenesisAccountV2,
  fetchLaunchPoolBucketV2,
  findLaunchPoolBucketV2Pda,
} from '@metaplex-foundation/genesis';
import { getLaunchStatus } from '@/lib/genesis';
import type { TokenLaunch } from '@/types';

export function useTokenFeed() {
  const umi = useUmi();
  const { launches, setLaunches, setLoading, loading } = useTokenStore();

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const genesisAccounts = await fetchAllGenesisAccountV2(umi);

      const launchPromises = genesisAccounts.map(async (genesis): Promise<TokenLaunch | null> => {
        try {
          const [bucketPda] = findLaunchPoolBucketV2Pda(umi, {
            genesisAccount: genesis.publicKey,
            bucketIndex: 0,
          });

          const bucket = await fetchLaunchPoolBucketV2(umi, bucketPda);

          const depositStart =
            bucket.depositStartCondition.__kind === 'TimeAbsolute'
              ? bucket.depositStartCondition.time
              : 0n;
          const depositEnd =
            bucket.depositEndCondition.__kind === 'TimeAbsolute'
              ? bucket.depositEndCondition.time
              : 0n;
          const claimStart =
            bucket.claimStartCondition.__kind === 'TimeAbsolute'
              ? bucket.claimStartCondition.time
              : 0n;
          const claimEnd =
            bucket.claimEndCondition.__kind === 'TimeAbsolute'
              ? bucket.claimEndCondition.time
              : 0n;

          return {
            genesisAccount: genesis.publicKey.toString(),
            mint: genesis.baseMint.toString(),
            name: '', // Fetched from metadata separately
            symbol: '',
            uri: '',
            totalSupply: genesis.totalSupplyBaseToken,
            solRaised: bucket.quoteTokenDepositTotal,
            depositCount: bucket.depositCount,
            claimCount: bucket.claimCount,
            status: getLaunchStatus(depositStart, depositEnd, claimStart, claimEnd),
            depositStart,
            depositEnd,
            claimStart,
            claimEnd,
            baseTokenAllocation: bucket.bucket.baseTokenAllocation,
            weightedTotal: bucket.weightedQuoteTokenTotal,
            authority: genesis.authority.toString(),
          };
        } catch {
          return null;
        }
      });

      const results = await Promise.all(launchPromises);
      setLaunches(results.filter((r): r is TokenLaunch => r !== null));
    } catch (err) {
      console.error('Failed to fetch token feed:', err);
    } finally {
      setLoading(false);
    }
  }, [umi, setLaunches, setLoading]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 15000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { launches, loading, refresh };
}
```

**Step 6: Commit**

```bash
git add -A && git commit -m "feat: add Genesis integration hooks, token store, and helper library"
```

---

## Task 7: Window Content Components - Placeholder Stubs

**Files:**
- Create: `src/components/windows/TokenExplorer.tsx`
- Create: `src/components/windows/TokenDetail.tsx`
- Create: `src/components/windows/TokenWizard.tsx`
- Create: `src/components/windows/Portfolio.tsx`
- Create: `src/components/windows/Settings.tsx`
- Create: `src/components/windows/WalletConnect.tsx`
- Create: `src/components/windows/AboutWindow.tsx`

**Step 1: Create all window stubs**

Each window component receives `{ windowId: string; data?: any }` and renders placeholder content so the app compiles and runs. We will fill in real content in subsequent tasks.

```tsx
// src/components/windows/TokenExplorer.tsx
'use client';
export function TokenExplorer({ windowId }: { windowId: string; data?: any }) {
  return <div style={{ padding: 8 }}>Token Explorer - Loading...</div>;
}
```

(Create similar stubs for TokenDetail, TokenWizard, Portfolio, Settings, WalletConnect, AboutWindow)

**Step 2: Verify app builds and runs**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex && pnpm build
```

Expected: Build succeeds. Desktop renders with windows opening from icons/start menu.

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add window content stubs for all window types"
```

---

## Task 8: Token Explorer Window (Live Feed)

**Files:**
- Modify: `src/components/windows/TokenExplorer.tsx`
- Create: `src/components/windows/TokenExplorer.module.css`

**Step 1: Implement TokenExplorer with ListView95**

Full implementation with sorting, status badges, countdown timers, progress indicators, and click-to-open-detail. Uses `useTokenFeed` for data and `useWindowManager` to open detail windows.

Key features:
- Toolbar with sort buttons (Newest, Most SOL, Ending Soon)
- ListView95 with columns: Name, Symbol, SOL Raised, Progress, Time Left, Status
- Status rendered as colored text
- Progress bar in the Progress column
- Click row opens TokenDetail window with that token's mint

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: implement Token Explorer with live feed and sorting"
```

---

## Task 9: Token Detail Window

**Files:**
- Modify: `src/components/windows/TokenDetail.tsx`
- Create: `src/components/windows/TokenDetail.module.css`

**Step 1: Implement TokenDetail**

Receives `data` (mint address) from window state. Shows:
- Header with token name, symbol
- Stats row: SOL raised, deposits, your deposit, time remaining
- Large Win95 progress bar for fundraise progress
- Action area with Deposit/Withdraw/Claim buttons depending on phase
- Deposit input field (SOL amount)
- Tabs95 for Details / About

Uses `useGenesis` hook for deposit/withdraw/claim actions. Shows Dialog95 on success/error.

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: implement Token Detail view with deposit/withdraw/claim"
```

---

## Task 10: Token Creation Wizard

**Files:**
- Modify: `src/components/windows/TokenWizard.tsx`
- Create: `src/components/windows/TokenWizard.module.css`

**Step 1: Implement TokenWizard using WizardDialog95**

Steps:
1. Welcome - intro text
2. Token Info - name, symbol, description inputs, image URL field
3. Supply - total supply with preset buttons (1B, 100M, 10M), decimals dropdown
4. Launch Config - deposit duration selector (1h/6h/12h/24h), claim delay (5min/30min/1h)
5. Graduation - allocation split (slider or preset: 80/20, 70/30, 60/40 launchpool/raydium)
6. Review - summary of all settings, Finish button

On Finish: calls `useGenesis().createLaunch()`, shows progress dialog, then success/error dialog.

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: implement Token Creation Wizard with Genesis integration"
```

---

## Task 11: Wallet Connection & Settings Windows

**Files:**
- Modify: `src/components/windows/WalletConnect.tsx`
- Modify: `src/components/windows/Settings.tsx`
- Modify: `src/components/windows/AboutWindow.tsx`

**Step 1: Implement WalletConnect**

Uses `@solana/wallet-adapter-react` hooks. Shows wallet list as Win95 list, connect/disconnect button, shows connected address.

**Step 2: Implement Settings**

Simple form with network selector (devnet/mainnet/localnet), RPC URL input.

**Step 3: Implement AboutWindow**

Static window with YeetPlex branding, version, credits.

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: implement wallet, settings, and about windows"
```

---

## Task 12: Portfolio Window

**Files:**
- Modify: `src/components/windows/Portfolio.tsx`
- Create: `src/components/windows/Portfolio.module.css`

**Step 1: Implement Portfolio with TreeView95**

Left panel: TreeView with categories (Active Deposits, Claimable, Completed, Created by Me).
Right panel: Details for selected item with action buttons.

Uses `useTokenFeed` + wallet public key to filter user's positions.

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: implement Portfolio window with tree view and user positions"
```

---

## Task 13: Polish & Final Integration

**Files:**
- Various touch-ups across all components
- Create: `public/favicon.ico`

**Step 1: Add hourglass cursor during transactions**

Already implemented via `document.body.classList.add('waiting')` in useGenesis hook.

**Step 2: Add error dialogs for failed transactions**

Use Dialog95 with `icon="error"` in all catch blocks.

**Step 3: Add success confirmation dialogs**

After successful deposit/claim/create, show Dialog95 with `icon="info"`.

**Step 4: Wire up detail window opening from explorer**

When clicking a row in TokenExplorer, open a TokenDetail window with the token's mint as data.

**Step 5: Final build and verification**

Run:
```bash
cd /Users/kelliott/Metaplex/AI/yeetplex && pnpm build
```

Expected: Clean build, all features working.

**Step 6: Commit**

```bash
git add -A && git commit -m "feat: polish UI, add error handling, wire up all windows"
```

---

## Execution Order Summary

| Task | Description | Dependencies |
|------|-------------|-------------|
| 1 | Project scaffolding | None |
| 2 | Solana & Genesis providers | Task 1 |
| 3 | Win95 design system | Task 1 |
| 4 | Window manager | Task 3 |
| 5 | Desktop environment | Task 3, 4 |
| 6 | Genesis integration hooks | Task 2 |
| 7 | Window content stubs | Task 4, 5 |
| 8 | Token Explorer | Task 6, 7 |
| 9 | Token Detail | Task 6, 7 |
| 10 | Token Wizard | Task 6, 7 |
| 11 | Wallet/Settings/About | Task 7 |
| 12 | Portfolio | Task 6, 7 |
| 13 | Polish & integration | Tasks 8-12 |

Tasks 3+4+5 can be parallelized with Task 2+6. Tasks 8-12 can be parallelized.
