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
