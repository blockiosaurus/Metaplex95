# YeetPlex - Metaplex Genesis Memecoin Launchpad

## Overview

YeetPlex is a memecoin launchpad powered by Metaplex Genesis, styled as a full Windows 95 desktop simulation. Users create and participate in fair-launch token launches using Genesis LaunchPool V2 buckets, with automatic graduation to Raydium V2 CPMM for DEX liquidity.

## Architecture

### Tech Stack

- **Framework:** Next.js 14+ (App Router), React 18
- **Solana:** @solana/web3.js, @solana/wallet-adapter-react, Umi (Genesis client)
- **Styling:** 98.css library for Win95/98 components + CSS Modules for custom styling
- **State:** React Context (window manager) + Zustand (app state: tokens, portfolio)
- **Network:** Configurable via NEXT_PUBLIC_SOLANA_NETWORK (devnet/mainnet/localnet)

### Genesis Integration

- LaunchPool V2 bucket for deposit phase (SOL deposits, proportional token distribution)
- Raydium V2 CPMM bucket for graduation (migrate liquidity to Raydium)
- Token creation sequence: initializeV2 -> addLaunchPoolBucketV2 -> addRaydiumCpmmBucketV2 -> finalizeV2

### Page Structure

Single route (/) renders full desktop. All interactions in draggable Win95 windows. No traditional page navigation.

## Windows 95 Desktop System

### Core Components

- **Desktop** - Full viewport, teal wallpaper, grid of clickable icons
- **Taskbar** - Start button, running window tabs, system tray (clock, wallet, network)
- **Start Menu** - Cascading: New Token, My Portfolio, Token Explorer, Settings, Shut Down
- **Window Manager** - Z-index stacking, focus, minimize/maximize/close, drag, resize

### Desktop Icons

- "My Tokens" (portfolio) - folder icon
- "Token Explorer" (live feed) - globe icon
- "New Launch" (wizard) - rocket icon
- "Recycle Bin" - decorative
- "Network Neighborhood" - wallet connection

### Authentic Win95 Touches

- Boot sequence animation on first load
- Hourglass cursor during transactions
- Error dialogs for failed txns (classic X icon)
- Win95-style progress bars for countdowns
- File > Exit menu items in windows

## Features

### 1. Token Creation Wizard

Win95 wizard dialog with Back/Next/Finish:

1. Welcome - intro text
2. Token Info - name, symbol, description, image upload
3. Supply - total supply (default 1B), decimals (default 6)
4. Launch Pool Config - deposit duration, claim delay, fees
5. Graduation - SOL target, Raydium allocation percentages
6. Review & Launch - summary, Finish triggers on-chain txns

On-chain sequence:
1. Create mint + metadata (Metaplex Token Metadata)
2. initializeV2 - Genesis account
3. addLaunchPoolBucketV2 - deposit bucket with time conditions
4. addRaydiumCpmmBucketV2 - graduation bucket
5. finalizeV2 - lock config

### 2. Token Explorer (Live Feed)

Windows Explorer-style ListView:

- Columns: Icon, Name, Symbol, SOL Raised, Progress, Time Left, Status
- Sort: Newest, Most SOL, Ending Soon, Graduated
- Status: Depositing (green), Claiming (blue), Graduated (gold), Ended
- Click row opens Token Detail window
- Auto-refresh via polling (10-15s)
- Data from GPA queries filtered by LaunchPool V2 state

### 3. Token Detail View

Per-token interaction window:

- Header: name, symbol, image
- Stats: total SOL, deposit count, user deposit, time remaining
- Progress bar (Win95 style) for SOL vs target
- Actions: Deposit/Withdraw/Claim based on phase
- Tabs: Details, Depositors, About
- Graduation progress: "Installing Raydium Liquidity..." dialog

### 4. User Portfolio

TreeView sidebar:

- Active Deposits - tokens with pending deposits
- Claimable - tokens ready to claim
- Completed - past launches
- Created by Me - user's launched tokens

Right panel: deposit details, estimated tokens, action buttons.

## Data Flow

### Token Creation
User fills wizard -> builds transactions -> signs with wallet -> Genesis accounts created on-chain

### Deposit
User selects amount -> depositLaunchPoolV2 instruction -> updates bucket state -> refreshes UI

### Claim
Deposit window ends -> claim delay passes -> user clicks Claim -> claimLaunchPoolV2 instruction

### Graduation
Conditions met -> graduation transaction executes -> liquidity migrates to Raydium CPMM

## File Structure

```
yeetplex/
  src/
    app/
      layout.tsx          # Root layout, providers
      page.tsx            # Desktop environment
      globals.css         # Global styles
    components/
      desktop/
        Desktop.tsx       # Main desktop container
        Taskbar.tsx       # Bottom taskbar
        StartMenu.tsx     # Start menu
        DesktopIcon.tsx   # Clickable icons
      windows/
        WindowManager.tsx # Window state & rendering
        Window.tsx        # Draggable window chrome
        TokenWizard.tsx   # Creation wizard
        TokenExplorer.tsx # Live feed
        TokenDetail.tsx   # Token view
        Portfolio.tsx     # User portfolio
        Settings.tsx      # Network config
        WalletConnect.tsx # Wallet dialog
      shared/
        Button95.tsx      # Win95 button
        ProgressBar95.tsx # Win95 progress bar
        ListView95.tsx    # Win95 list view
        TreeView95.tsx    # Win95 tree view
        Dialog95.tsx      # Win95 dialog/alert
        Toolbar95.tsx     # Win95 toolbar
    hooks/
      useWindowManager.ts # Window state management
      useGenesis.ts       # Genesis program interactions
      useTokenFeed.ts     # Token feed polling
      usePortfolio.ts     # User portfolio state
    lib/
      genesis.ts          # Genesis client setup
      solana.ts           # Solana connection config
      constants.ts        # Program IDs, defaults
    stores/
      tokenStore.ts       # Zustand: token data
      portfolioStore.ts   # Zustand: user positions
    types/
      index.ts            # Shared types
  public/
    icons/               # Win95 icon sprites
    sounds/              # Win95 sounds (startup, error, etc.)
    wallpapers/          # Desktop wallpapers
```
