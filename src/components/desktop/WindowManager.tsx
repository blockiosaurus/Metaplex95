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

const WINDOW_COMPONENTS: Record<
  string,
  React.ComponentType<{ windowId: string; data?: any }>
> = {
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
