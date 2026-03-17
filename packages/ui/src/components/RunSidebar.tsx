// ─── Run Sidebar ─────────────────────────────────────────────
// Left sidebar listing all workflow runs with status and quick nav.

import React from 'react';
import { clsx } from 'clsx';
import { Activity, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import type { RunId, WorkflowRun } from '@agent-dash/core';
import { StatusBadge } from './StatusBadge.js';
import { useDashboardStore } from '../store.js';

function formatRelativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 60_000) return 'just now';
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m ago`;
  if (ms < 86_400_000) return `${Math.floor(ms / 3_600_000)}h ago`;
  return `${Math.floor(ms / 86_400_000)}d ago`;
}

export const RunSidebar: React.FC = () => {
  const runs = useDashboardStore((s) => s.runs);
  const activeRunId = useDashboardStore((s) => s.activeRunId);
  const setActiveRun = useDashboardStore((s) => s.setActiveRun);
  const sidebarOpen = useDashboardStore((s) => s.sidebarOpen);
  const setSidebarOpen = useDashboardStore((s) => s.setSidebarOpen);
  const connectionStatus = useDashboardStore((s) => s.connectionStatus);

  const runList = Array.from(runs.values()).sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  );

  if (!sidebarOpen) {
    return (
      <div className="w-12 bg-surface-1 border-r border-border flex flex-col items-center py-3">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg hover:bg-surface-3 text-txt-muted hover:text-txt-primary transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <div className="mt-4 space-y-2">
          {runList.slice(0, 5).map((run) => (
            <button
              key={run.id}
              onClick={() => setActiveRun(run.id)}
              className={clsx(
                'w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all',
                activeRunId === run.id
                  ? 'bg-accent text-white shadow-glow'
                  : 'bg-surface-3 text-txt-muted hover:bg-surface-4',
              )}
            >
              {run.name.charAt(0).toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-64 bg-surface-1 border-r border-border flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-semibold text-txt-primary">Runs</h2>
        </div>
        <div className="flex items-center gap-1">
          <ConnectionDot status={connectionStatus} />
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1 rounded-lg hover:bg-surface-3 text-txt-muted hover:text-txt-primary transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Run List */}
      <div className="flex-1 overflow-y-auto py-2">
        {runList.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Clock className="w-8 h-8 text-txt-muted mx-auto mb-2" />
            <p className="text-xs text-txt-muted">No runs yet</p>
            <p className="text-2xs text-txt-muted mt-1">Runs will appear when agents connect</p>
          </div>
        ) : (
          runList.map((run) => (
            <RunItem
              key={run.id}
              run={run}
              isActive={run.id === activeRunId}
              onSelect={() => setActiveRun(run.id)}
            />
          ))
        )}
      </div>
    </div>
  );
};

const RunItem: React.FC<{ run: WorkflowRun; isActive: boolean; onSelect: () => void }> = ({
  run,
  isActive,
  onSelect,
}) => (
  <button
    onClick={onSelect}
    className={clsx(
      'w-full text-left px-3 py-2.5 mx-1 rounded-lg transition-all duration-150',
      isActive
        ? 'bg-accent/10 border border-accent/20'
        : 'hover:bg-surface-2/60 border border-transparent',
    )}
    style={{ width: 'calc(100% - 8px)' }}
  >
    <div className="flex items-center justify-between mb-1">
      <span className={clsx('text-xs font-medium truncate', isActive ? 'text-accent-light' : 'text-txt-primary')}>
        {run.name}
      </span>
      <StatusBadge status={run.status} size="sm" />
    </div>
    <div className="flex items-center gap-2 text-2xs text-txt-muted">
      <span className="font-mono">{run.nodes.size} nodes</span>
      <span>·</span>
      <span>{formatRelativeTime(run.startedAt)}</span>
    </div>
  </button>
);

const ConnectionDot: React.FC<{ status: string }> = ({ status }) => {
  const color = {
    connected: 'bg-status-completed',
    disconnected: 'bg-status-failed',
    connecting: 'bg-status-cancelled animate-pulse',
  }[status] ?? 'bg-status-pending';

  return (
    <div className="flex items-center gap-1.5 mr-1">
      <div className={clsx('w-1.5 h-1.5 rounded-full', color)} />
      <span className="text-2xs text-txt-muted capitalize">{status}</span>
    </div>
  );
};
