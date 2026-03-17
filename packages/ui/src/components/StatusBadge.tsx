// ─── Status Badge ────────────────────────────────────────────
import React from 'react';
import { clsx } from 'clsx';
import type { NodeStatus, RunStatus } from '@agent-dash/core';

const statusConfig: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  pending:   { bg: 'bg-status-pending/15',   text: 'text-status-pending',   dot: 'bg-status-pending',   label: 'Pending' },
  queued:    { bg: 'bg-status-queued/15',     text: 'text-status-queued',    dot: 'bg-status-queued',    label: 'Queued' },
  running:   { bg: 'bg-status-running/15',    text: 'text-status-running',   dot: 'bg-status-running',   label: 'Running' },
  completed: { bg: 'bg-status-completed/15',  text: 'text-status-completed', dot: 'bg-status-completed', label: 'Completed' },
  failed:    { bg: 'bg-status-failed/15',     text: 'text-status-failed',    dot: 'bg-status-failed',    label: 'Failed' },
  cancelled: { bg: 'bg-status-cancelled/15',  text: 'text-status-cancelled', dot: 'bg-status-cancelled', label: 'Cancelled' },
  skipped:   { bg: 'bg-status-skipped/15',    text: 'text-status-skipped',   dot: 'bg-status-skipped',   label: 'Skipped' },
  paused:    { bg: 'bg-status-paused/15',     text: 'text-status-paused',    dot: 'bg-status-paused',    label: 'Paused' },
  retrying:  { bg: 'bg-status-retrying/15',   text: 'text-status-retrying',  dot: 'bg-status-retrying',  label: 'Retrying' },
};

interface StatusBadgeProps {
  status: NodeStatus | RunStatus;
  size?: 'sm' | 'md';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', className }) => {
  const cfg = statusConfig[status] ?? statusConfig.pending;
  return (
    <span
      className={clsx(
        'status-badge transition-all duration-200',
        cfg.bg,
        cfg.text,
        size === 'sm' ? 'text-2xs px-1.5 py-0.5' : 'text-xs px-2.5 py-0.5',
        className,
      )}
    >
      <span className={clsx(
        'rounded-full shrink-0',
        cfg.dot,
        size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2',
        status === 'running' && 'animate-pulse',
      )} />
      {cfg.label}
    </span>
  );
};
