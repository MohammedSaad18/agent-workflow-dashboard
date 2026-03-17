// ─── Zustand Store ───────────────────────────────────────────
// Platform-agnostic dashboard state consumed by all UI components.

import { create } from 'zustand';
import type {
  WorkflowRun,
  WorkflowNode,
  DashboardEvent,
  RunId,
  NodeId,
  AgentSession,
  AgentId,
  SerializableRun,
} from '@agent-dash/core';
import { fromSerializableRun } from '@agent-dash/core';

export interface DashboardStore {
  // State
  runs: Map<RunId, WorkflowRun>;
  agents: Map<AgentId, AgentSession>;
  events: DashboardEvent[];
  activeRunId: RunId | null;
  selectedNodeId: NodeId | null;
  sidebarOpen: boolean;
  connectionStatus: 'connected' | 'disconnected' | 'connecting';

  // Actions
  setRuns: (runs: SerializableRun[]) => void;
  upsertRun: (run: SerializableRun) => void;
  removeRun: (id: RunId) => void;
  setActiveRun: (id: RunId | null) => void;
  setSelectedNode: (id: NodeId | null) => void;
  setSidebarOpen: (open: boolean) => void;
  setConnectionStatus: (status: 'connected' | 'disconnected' | 'connecting') => void;
  addEvent: (event: DashboardEvent) => void;
  setEvents: (events: DashboardEvent[]) => void;
  setAgents: (agents: AgentSession[]) => void;

  // Selectors (derived)
  getActiveRun: () => WorkflowRun | undefined;
  getSelectedNode: () => WorkflowNode | undefined;
  getRunEvents: (runId: RunId) => DashboardEvent[];
}

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  runs: new Map(),
  agents: new Map(),
  events: [],
  activeRunId: null,
  selectedNodeId: null,
  sidebarOpen: true,
  connectionStatus: 'disconnected',

  setRuns: (runs) =>
    set({
      runs: new Map(runs.map((r) => [r.id, fromSerializableRun(r)])),
    }),

  upsertRun: (run) =>
    set((s) => {
      const next = new Map(s.runs);
      next.set(run.id, fromSerializableRun(run));
      return { runs: next };
    }),

  removeRun: (id) =>
    set((s) => {
      const next = new Map(s.runs);
      next.delete(id);
      return { runs: next, activeRunId: s.activeRunId === id ? null : s.activeRunId };
    }),

  setActiveRun: (id) => set({ activeRunId: id, selectedNodeId: null }),
  setSelectedNode: (id) => set({ selectedNodeId: id }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),

  addEvent: (event) =>
    set((s) => ({ events: [...s.events, event] })),

  setEvents: (events) => set({ events }),

  setAgents: (agents) =>
    set({ agents: new Map(agents.map((a) => [a.id, a])) }),

  getActiveRun: () => {
    const { runs, activeRunId } = get();
    return activeRunId ? runs.get(activeRunId) : undefined;
  },

  getSelectedNode: () => {
    const run = get().getActiveRun();
    const nodeId = get().selectedNodeId;
    return run && nodeId ? run.nodes.get(nodeId) : undefined;
  },

  getRunEvents: (runId) => {
    return get().events.filter((e) => e.runId === runId);
  },
}));
