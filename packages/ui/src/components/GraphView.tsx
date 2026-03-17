// ─── Graph View ──────────────────────────────────────────────
// Renders the workflow DAG using React Flow with custom nodes.

import React, { useMemo, useCallback, useState } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  applyNodeChanges,
  applyEdgeChanges,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { WorkflowRun } from '@agent-dash/core';
import { WorkflowNodeComponent } from './WorkflowNode.js';
import { useDashboardStore } from '../store.js';

const nodeTypes = { workflow: WorkflowNodeComponent };

/** Auto-layout simple top-to-bottom DAG */
function autoLayout(run: WorkflowRun): { nodes: Node[]; edges: Edge[] } {
  const nodeList = Array.from(run.nodes.values());
  const edgeList = Array.from(run.edges.values());

  // Build adjacency for topological sort
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();
  for (const n of nodeList) {
    inDegree.set(n.id, 0);
    children.set(n.id, []);
  }
  for (const e of edgeList) {
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
    children.get(e.source)?.push(e.target);
  }

  // BFS topological order
  const queue: string[] = [];
  for (const [id, deg] of inDegree) {
    if (deg === 0) queue.push(id);
  }
  const levels = new Map<string, number>();
  const levelBuckets = new Map<number, string[]>();
  let maxLevel = 0;

  while (queue.length > 0) {
    const id = queue.shift()!;
    const lvl = levels.get(id) ?? 0;
    if (!levelBuckets.has(lvl)) levelBuckets.set(lvl, []);
    levelBuckets.get(lvl)!.push(id);
    maxLevel = Math.max(maxLevel, lvl);

    for (const child of children.get(id) ?? []) {
      const next = Math.max(levels.get(child) ?? 0, lvl + 1);
      levels.set(child, next);
      const newDeg = (inDegree.get(child) ?? 1) - 1;
      inDegree.set(child, newDeg);
      if (newDeg === 0) queue.push(child);
    }
  }

  // Position by level
  const HORIZONTAL_GAP = 280;
  const VERTICAL_GAP = 120;
  const nodes = nodeList.map((n) => {
    const lvl = levels.get(n.id) ?? 0;
    const bucket = levelBuckets.get(lvl) ?? [n.id];
    const idx = bucket.indexOf(n.id);
    const totalWidth = bucket.length * HORIZONTAL_GAP;
    return {
      id: n.id,
      type: 'workflow' as const,
      position: n.position ?? {
        x: idx * HORIZONTAL_GAP - totalWidth / 2 + HORIZONTAL_GAP / 2,
        y: lvl * VERTICAL_GAP,
      },
      data: n as unknown as Record<string, unknown>,
    };
  }) satisfies Node[];

  const edges: Edge[] = edgeList.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    animated: e.animated ?? e.metadata?.animated === true,
    style: { stroke: '#334155', strokeWidth: 2 },
    labelStyle: { fill: '#94a3b8', fontSize: 11 },
  }));

  return { nodes, edges };
}

export const GraphView: React.FC = () => {
  const activeRun = useDashboardStore((s) => {
    const id = s.activeRunId;
    return id ? s.runs.get(id) : undefined;
  });

  const { nodes: layoutNodes, edges: layoutEdges } = useMemo(() => {
    if (!activeRun) return { nodes: [] as Node[], edges: [] as Edge[] };
    return autoLayout(activeRun);
  }, [activeRun]);

  const [nodes, setNodes] = useState<Node[]>(layoutNodes);
  const [edges, setEdges] = useState<Edge[]>(layoutEdges);

  React.useEffect(() => {
    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [layoutNodes, layoutEdges]);

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );
  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [],
  );

  if (!activeRun) {
    return (
      <div className="flex-1 flex items-center justify-center bg-surface-0">
        <div className="text-center animate-fade-in">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surface-2 flex items-center justify-center">
            <svg className="w-8 h-8 text-txt-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-txt-primary mb-1">No Run Selected</h3>
          <p className="text-sm text-txt-muted">Select a workflow run from the sidebar to view</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative" style={{ width: '100%', height: '100%' }}>
      <ReactFlowProvider>
      <ReactFlow
        key={activeRun?.id}
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.3}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        className="bg-surface-0"
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#1e293b" />
        <Controls className="!bg-surface-2 !border-border !rounded-xl !shadow-card" />
        <MiniMap
          nodeColor={(node) => {
            const d = node.data as any;
            const colors: Record<string, string> = {
              running: '#3b82f6',
              completed: '#10b981',
              failed: '#ef4444',
              cancelled: '#f59e0b',
              pending: '#64748b',
            };
            return colors[d?.status] ?? '#64748b';
          }}
          maskColor="rgba(10, 10, 15, 0.8)"
          className="!bg-surface-2 !border-border"
        />
      </ReactFlow>
      </ReactFlowProvider>

      {/* Run status header overlay */}
      <div className="absolute top-4 left-4 right-4 pointer-events-none">
        <div className="inline-flex items-center gap-3 glass-card px-4 py-2 pointer-events-auto">
          <h2 className="text-sm font-semibold text-txt-primary">{activeRun.name}</h2>
          <span className="text-2xs text-txt-muted font-mono">
            {activeRun.nodes.size} nodes · {activeRun.edges.size} edges
          </span>
        </div>
      </div>
    </div>
  );
};
