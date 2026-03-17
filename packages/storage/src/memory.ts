// ─── In-Memory Storage Adapter ───────────────────────────────
// Used for tests, short-lived sessions, and as a fallback.

import type {
  SerializableRun,
  DashboardEvent,
  RunId,
  AgentSession,
  AgentId,
} from '@agent-dash/core';
import type { StorageAdapter } from './interface.js';

export class InMemoryStorage implements StorageAdapter {
  private runs = new Map<RunId, SerializableRun>();
  private events: DashboardEvent[] = [];
  private agents = new Map<AgentId, AgentSession>();

  async initialize() {}
  async close() {}

  async saveRun(run: SerializableRun) {
    this.runs.set(run.id, structuredClone(run));
  }

  async getRun(id: RunId) {
    const r = this.runs.get(id);
    return r ? structuredClone(r) : null;
  }

  async listRuns(limit = 50, offset = 0) {
    const all = Array.from(this.runs.values())
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
    return all.slice(offset, offset + limit);
  }

  async deleteRun(id: RunId) {
    this.runs.delete(id);
    this.events = this.events.filter((e) => e.runId !== id);
  }

  async appendEvents(events: DashboardEvent[]) {
    this.events.push(...structuredClone(events));
  }

  async getEvents(runId: RunId) {
    return this.events
      .filter((e) => e.runId === runId)
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  }

  async getAllEvents() {
    return [...this.events].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  }

  async saveAgent(agent: AgentSession) {
    this.agents.set(agent.id, structuredClone(agent));
  }

  async getAgent(id: AgentId) {
    const a = this.agents.get(id);
    return a ? structuredClone(a) : null;
  }

  async listAgents() {
    return Array.from(this.agents.values());
  }
}
