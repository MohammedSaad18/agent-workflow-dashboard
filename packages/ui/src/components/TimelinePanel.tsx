// ─── Timeline Panel ──────────────────────────────────────────
// Shows chronological events for the active run with type icons and timing.

import React from 'react';
import { clsx } from 'clsx';
import type { DashboardEvent } from '@agent-dash/core';
import { useDashboardStore } from '../store.js';

const eventIcons: Record<string, string> = {
  'run.created': '🟢',
  'run.started': '▶️',
  'run.completed': '✅',
  'run.failed': '❌',
  'run.cancelled': '⛔',
  'run.paused': '⏸️',
  'run.resumed': '▶️',
  'node.added': '➕',
  'node.updated': '🔄',
  'node.status_changed': '🔀',
  'edge.added': '🔗',
  'edge.removed': '✂️',
  'control.retry': '🔁',
  'control.cancel': '🚫',
  'control.pause': '⏸️',
  'control.resume': '▶️',
  'agent.registered': '🤖',
  'agent.disconnected': '📴',
  'task.added': '📋',
  'task.updated': '📝',
};

function formatTime(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });
}

function eventSummary(event: DashboardEvent): string {
  const p = event.payload as Record<string, any>;
  switch (event.type) {
    case 'run.created': return `Run "${p.name}" created`;
    case 'run.started': return 'Run started';
    case 'run.completed': return 'Run completed';
    case 'run.failed': return 'Run failed';
    case 'node.added': return `Node "${p.label}" added`;
    case 'node.status_changed': return `Node → ${p.status}`;
    case 'edge.added': return `Edge ${p.source} → ${p.target}`;
    case 'control.retry': return `Retry${p.nodeId ? ` node ${p.nodeId}` : ''}`;
    case 'control.cancel': return 'Cancel issued';
    default: return event.type.replace('.', ' ');
  }
}

export const TimelinePanel: React.FC = () => {
  const events = useDashboardStore((s) => {
    const id = s.activeRunId;
    return id ? s.events.filter((e) => e.runId === id) : [];
  });

  return (
    <div className="h-full flex flex-col bg-surface-1 border-t border-border">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="text-xs font-semibold text-txt-secondary uppercase tracking-wider">Timeline</h3>
        <span className="text-2xs text-txt-muted font-mono">{events.length} events</span>
      </div>

      {/* Event list */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {events.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-txt-muted">
            No events yet
          </div>
        ) : (
          events.map((event, i) => (
            <div
              key={event.id}
              className={clsx(
                'flex items-start gap-3 px-3 py-2 rounded-lg text-sm animate-fade-in',
                'hover:bg-surface-2/60 transition-colors duration-150',
              )}
              style={{ animationDelay: `${i * 20}ms` }}
            >
              <div className="text-sm mt-0.5 shrink-0 w-5 text-center">
                {eventIcons[event.type] ?? '📌'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-txt-primary text-xs font-medium truncate">
                  {eventSummary(event)}
                </div>
                <div className="text-2xs text-txt-muted font-mono mt-0.5">
                  {formatTime(event.timestamp)} · #{event.sequenceNumber}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
