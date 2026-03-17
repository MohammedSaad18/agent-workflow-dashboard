// ─── Custom Workflow Node ─────────────────────────────────────
// Rich node rendered inside React Flow with status, type icon, and timing.

import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { clsx } from 'clsx';
import type { WorkflowNode } from '@agent-dash/core';
import { StatusBadge } from './StatusBadge.js';
import { NodeIcon } from './NodeIcon.js';
import { useDashboardStore } from '../store.js';

export type WorkflowNodeData = WorkflowNode;

export const WorkflowNodeComponent: React.FC<NodeProps> = memo(({ id, data, selected }) => {
  const d = data as unknown as WorkflowNodeData;
  const selectedNodeId = useDashboardStore((s) => s.selectedNodeId);
  const setSelectedNode = useDashboardStore((s) => s.setSelectedNode);
  const isSelected = selectedNodeId === id;

  const borderColor = {
    pending: 'border-status-pending/30',
    queued: 'border-status-queued/30',
    running: 'border-status-running/60',
    completed: 'border-status-completed/40',
    failed: 'border-status-failed/40',
    cancelled: 'border-status-cancelled/30',
    skipped: 'border-status-skipped/30',
    paused: 'border-status-paused/30',
    retrying: 'border-status-retrying/40',
  }[d.status] ?? 'border-border';

  return (
    <div
      onClick={() => setSelectedNode(isSelected ? null : id)}
      className={clsx(
        'relative group cursor-pointer',
        'bg-surface-2 border rounded-xl px-4 py-3 min-w-[180px] max-w-[260px]',
        'transition-all duration-200 ease-out',
        borderColor,
        d.status === 'running' && 'node-running',
        isSelected && 'glow-ring border-accent',
        !isSelected && 'hover:border-border-hover hover:shadow-card-hover',
      )}
    >
      {/* Input handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-surface-4 !border-2 !border-surface-2 !-top-1.5"
      />

      {/* Header */}
      <div className="flex items-start gap-2.5 mb-2">
        <div className={clsx(
          'flex items-center justify-center w-8 h-8 rounded-lg shrink-0',
          'bg-surface-3 text-txt-secondary',
        )}>
          <NodeIcon type={d.type} className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-txt-primary truncate leading-tight">
            {d.label}
          </div>
          <div className="text-2xs text-txt-muted mt-0.5 font-mono uppercase tracking-wider">
            {d.type}
          </div>
        </div>
      </div>

      {/* Status row */}
      <div className="flex items-center justify-between gap-2">
        <StatusBadge status={d.status} size="sm" />
        {d.duration != null && (
          <span className="text-2xs text-txt-muted font-mono">
            {d.duration < 1000 ? `${d.duration}ms` : `${(d.duration / 1000).toFixed(1)}s`}
          </span>
        )}
      </div>

      {/* Error indicator */}
      {d.error && (
        <div className="mt-2 text-2xs text-status-failed bg-status-failed/10 rounded-lg px-2 py-1 truncate">
          {d.error}
        </div>
      )}

      {/* Output handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !bg-surface-4 !border-2 !border-surface-2 !-bottom-1.5"
      />
    </div>
  );
});

WorkflowNodeComponent.displayName = 'WorkflowNodeComponent';
