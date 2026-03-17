import React, { useEffect } from 'react';
import { DashboardLayout, useDashboardStore, type DashboardStore } from '@agent-dash/ui';
import { demoRuns, demoEvents } from './demo-data.js';

export const App: React.FC = () => {
  const setRuns = useDashboardStore((s: DashboardStore) => s.setRuns);
  const setEvents = useDashboardStore((s: DashboardStore) => s.setEvents);
  const setActiveRun = useDashboardStore((s: DashboardStore) => s.setActiveRun);
  const setConnectionStatus = useDashboardStore((s: DashboardStore) => s.setConnectionStatus);

  useEffect(() => {
    // Seed with demo data on mount
    setRuns(demoRuns);
    setEvents(demoEvents);
    setActiveRun('run_demo_001');
    setConnectionStatus('connected');
  }, [setRuns, setEvents, setActiveRun, setConnectionStatus]);

  return <DashboardLayout />;
};
