'use client';

import { SOLANA_NETWORK, RPC_URL } from '@/lib/constants';

export function Settings({ windowId, data }: { windowId: string; data?: any }) {
  return (
    <div style={{ padding: 12, fontSize: 11, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <fieldset>
        <legend>Network Configuration</legend>
        <div style={{ padding: 8 }}>
          <div className="field-row-stacked" style={{ width: '100%', marginBottom: 8 }}>
            <label style={{ fontWeight: 'bold' }}>Solana Network</label>
            <input
              type="text"
              value={SOLANA_NETWORK}
              readOnly
              style={{ fontSize: 11, background: '#e0e0e0' }}
            />
          </div>
          <div className="field-row-stacked" style={{ width: '100%' }}>
            <label style={{ fontWeight: 'bold' }}>RPC Endpoint</label>
            <input
              type="text"
              value={RPC_URL}
              readOnly
              style={{ background: '#e0e0e0', fontFamily: 'monospace', fontSize: 10 }}
            />
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend>About</legend>
        <div style={{ padding: 8, lineHeight: 1.6 }}>
          <p>YeetPlex uses Metaplex Genesis for on-chain token launches on the Solana blockchain.</p>
          <p style={{ color: '#808080', marginTop: 8 }}>
            To change network settings, update the environment variables in
            <code style={{ background: '#e0e0e0', padding: '0 4px', fontFamily: 'monospace' }}> .env.local </code>
            and restart the application.
          </p>
        </div>
      </fieldset>

      <fieldset>
        <legend>Environment Variables</legend>
        <div style={{ padding: 8, fontSize: 10, fontFamily: 'monospace', color: '#808080' }}>
          <div>NEXT_PUBLIC_SOLANA_NETWORK={SOLANA_NETWORK}</div>
          <div>NEXT_PUBLIC_RPC_URL={RPC_URL}</div>
        </div>
      </fieldset>
    </div>
  );
}
