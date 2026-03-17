// ─── Storage Interface ───────────────────────────────────────
// Narrow contract so adapters can be swapped (file, IndexedDB, cloud).

import type {
  SerializableRun,
  DashboardEvent,
  RunId,
  AgentSession,
  AgentId,
} from '@agent-dash/core';

export interface StorageAdapter {
  // Runs
  saveRun(run: SerializableRun): Promise<void>;
  getRun(id: RunId): Promise<SerializableRun | null>;
  listRuns(limit?: number, offset?: number): Promise<SerializableRun[]>;
  deleteRun(id: RunId): Promise<void>;

  // Events / timeline
  appendEvents(events: DashboardEvent[]): Promise<void>;
  getEvents(runId: RunId): Promise<DashboardEvent[]>;
  getAllEvents(): Promise<DashboardEvent[]>;

  // Agents
  saveAgent(agent: AgentSession): Promise<void>;
  getAgent(id: AgentId): Promise<AgentSession | null>;
  listAgents(): Promise<AgentSession[]>;

  // Lifecycle
  initialize(): Promise<void>;
  close(): Promise<void>;
}
