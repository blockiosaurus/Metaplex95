'use client';

import { useWindowManager } from '@/hooks/useWindowManager';
import { Button95 } from '@/components/shared';

export function AboutWindow({ windowId, data }: { windowId: string; data?: any }) {
  const { closeWindow } = useWindowManager();

  return (
    <div style={{
      padding: 16,
      fontSize: 11,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 12,
      height: '100%',
      justifyContent: 'center',
    }}>
      <div style={{ fontSize: 32, marginBottom: 4 }}>&#x1F680;</div>
      <h2 style={{ fontSize: 16, margin: 0, fontWeight: 'bold' }}>YeetPlex 95</h2>
      <p style={{ margin: 0, color: '#808080' }}>Version 0.1.0</p>

      <fieldset style={{ width: '100%', textAlign: 'center' }}>
        <legend>About</legend>
        <div style={{ padding: 8, lineHeight: 1.6 }}>
          <p style={{ margin: '0 0 4px 0' }}>Powered by <b>Metaplex Genesis</b></p>
          <p style={{ margin: '0 0 4px 0' }}>Built on <b>Solana</b></p>
          <p style={{ margin: 0, color: '#808080', fontSize: 10 }}>
            A Windows 95-themed memecoin launchpad
          </p>
        </div>
      </fieldset>

      <Button95
        onClick={() => closeWindow(windowId)}
        style={{ minWidth: 80, marginTop: 4 }}
      >
        OK
      </Button95>
    </div>
  );
}
