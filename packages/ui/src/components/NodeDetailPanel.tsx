// ─── Node Detail Panel ───────────────────────────────────────
// Slide-out panel showing selected node details including I/O, timing, metadata.

import React from 'react';
import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { StatusBadge } from './StatusBadge.js';
import { NodeIcon } from './NodeIcon.js';
import { useDashboardStore } from '../store.js';

export const NodeDetailPanel: React.FC = () => {
  const node = useDashboardStore((s) => s.getSelectedNode());
  const setSelectedNode = useDashboardStore((s) => s.setSelectedNode);

  if (!node) return null;

  return (
    <div className="w-80 bg-surface-1 border-l border-border flex flex-col animate-slide-in-right">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-surface-3 flex items-center justify-center shrink-0">
            <NodeIcon type={node.type} className="w-3.5 h-3.5 text-txt-secondary" />
          </div>
          <h3 className="text-sm font-semibold text-txt-primary truncate">{node.label}</h3>
        </div>
        <button
          onClick={() => setSelectedNode(null)}
          className="p-1 rounded-lg hover:bg-surface-3 text-txt-muted hover:text-txt-primary transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Status */}
        <Section title="Status">
          <StatusBadge status={node.status} />
        </Section>

        {/* Timing */}
        <Section title="Timing">
          <div className="space-y-1">
            {node.startedAt && <InfoRow label="Started" value={new Date(node.startedAt).toLocaleTimeString()} />}
            {node.completedAt && <InfoRow label="Completed" value={new Date(node.completedAt).toLocaleTimeString()} />}
            {node.duration != null && (
              <InfoRow label="Duration" value={node.duration < 1000 ? `${node.duration}ms` : `${(node.duration / 1000).toFixed(2)}s`} />
            )}
            <InfoRow label="Retries" value={String(node.retryCount)} />
          </div>
        </Section>

        {/* Type */}
        <Section title="Details">
          <div className="space-y-1">
            <InfoRow label="Type" value={node.type} />
            <InfoRow label="ID" value={node.id} mono />
            {node.agentId && <InfoRow label="Agent" value={node.agentId} mono />}
          </div>
        </Section>

        {/* Input */}
        {node.input != null && (
          <Section title="Input">
            <pre className="text-2xs text-txt-secondary bg-surface-0 rounded-lg p-3 overflow-auto max-h-40 font-mono">
              {typeof node.input === 'string' ? node.input : JSON.stringify(node.input, null, 2)}
            </pre>
          </Section>
        )}

        {/* Output */}
        {node.output != null && (
          <Section title="Output">
            <pre className="text-2xs text-txt-secondary bg-surface-0 rounded-lg p-3 overflow-auto max-h-40 font-mono">
              {typeof node.output === 'string' ? node.output : JSON.stringify(node.output, null, 2)}
            </pre>
          </Section>
        )}

        {/* Error */}
        {node.error && (
          <Section title="Error">
            <div className="text-xs text-status-failed bg-status-failed/10 rounded-lg p-3 font-mono">
              {node.error}
            </div>
          </Section>
        )}

        {/* Metadata */}
        {node.metadata && Object.keys(node.metadata).length > 0 && (
          <Section title="Metadata">
            <pre className="text-2xs text-txt-secondary bg-surface-0 rounded-lg p-3 overflow-auto max-h-40 font-mono">
              {JSON.stringify(node.metadata, null, 2)}
            </pre>
          </Section>
        )}
      </div>
    </div>
  );
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div>
    <h4 className="text-2xs font-semibold text-txt-muted uppercase tracking-wider mb-2">{title}</h4>
    {children}
  </div>
);

const InfoRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono }) => (
  <div className="flex justify-between items-center text-xs">
    <span className="text-txt-muted">{label}</span>
    <span className={clsx('text-txt-secondary', mono && 'font-mono text-2xs')}>{value}</span>
  </div>
);
