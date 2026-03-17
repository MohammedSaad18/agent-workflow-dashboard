import React, { useEffect } from 'react';
import { DashboardLayout, useDashboardStore } from '@agent-dash/ui';
import type { DashboardStore } from '@agent-dash/ui';

declare function acquireVsCodeApi(): {
  postMessage(msg: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
};

const vscode = acquireVsCodeApi();

export const App: React.FC = () => {
  const setRuns = useDashboardStore((s: DashboardStore) => s.setRuns);
  const setEvents = useDashboardStore((s: DashboardStore) => s.setEvents);
  const setAgents = useDashboardStore((s: DashboardStore) => s.setAgents);
  const setActiveRun = useDashboardStore((s: DashboardStore) => s.setActiveRun);
  const setConnectionStatus = useDashboardStore((s: DashboardStore) => s.setConnectionStatus);

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      const msg = e.data;
      if (msg.type === 'state') {
        setRuns(msg.runs ?? []);
        setEvents(msg.events ?? []);
        if (msg.agents) setAgents(msg.agents);
        setConnectionStatus(msg.runs?.length ? 'connected' : 'disconnected');

        // Auto-select first run if none selected
        const store = useDashboardStore.getState();
        if (msg.runs?.length && !store.activeRunId) {
          setActiveRun(msg.runs[0].id);
        }
      }
    };

    window.addEventListener('message', handler);
    // Signal readiness to extension host
    vscode.postMessage({ type: 'ready' });
    return () => window.removeEventListener('message', handler);
  }, [setRuns, setEvents, setAgents, setActiveRun, setConnectionStatus]);

  return <DashboardLayout />;
};
