// ─── Dashboard Layout ────────────────────────────────────────
// Main layout composing sidebar, graph, timeline, and detail panel.

import React from 'react';
import { RunSidebar } from './RunSidebar.js';
import { GraphView } from './GraphView.js';
import { TimelinePanel } from './TimelinePanel.js';
import { NodeDetailPanel } from './NodeDetailPanel.js';
import { useDashboardStore } from '../store.js';

export const DashboardLayout: React.FC = () => {
  const selectedNodeId = useDashboardStore((s) => s.selectedNodeId);

  return (
    <div className="h-screen w-screen flex bg-surface-0 text-txt-primary overflow-hidden dark">
      {/* Left sidebar — run list */}
      <RunSidebar />

      {/* Center — graph + timeline */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Graph area */}
        <div className="flex-1 min-h-0 flex">
          <GraphView />
        </div>

        {/* Bottom timeline */}
        <div className="h-56 shrink-0">
          <TimelinePanel />
        </div>
      </div>

      {/* Right panel — node detail (when selected) */}
      {selectedNodeId && <NodeDetailPanel />}
    </div>
  );
};
