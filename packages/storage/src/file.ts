// ─── JSON File Storage Adapter ───────────────────────────────
// Durable local storage using JSON files. Suitable for the
// VS Code extension host and CLI environments.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import type {
  SerializableRun,
  DashboardEvent,
  RunId,
  AgentSession,
  AgentId,
} from '@agent-dash/core';
import type { StorageAdapter } from './interface.js';

export class FileStorage implements StorageAdapter {
  private dir: string;

  constructor(baseDir: string) {
    this.dir = baseDir;
  }

  private runsDir() { return join(this.dir, 'runs'); }
  private eventsFile() { return join(this.dir, 'events.json'); }
  private agentsFile() { return join(this.dir, 'agents.json'); }

  async initialize() {
    await mkdir(this.runsDir(), { recursive: true });
    if (!existsSync(this.eventsFile())) await writeFile(this.eventsFile(), '[]', 'utf-8');
    if (!existsSync(this.agentsFile())) await writeFile(this.agentsFile(), '[]', 'utf-8');
  }

  async close() {}

  async saveRun(run: SerializableRun) {
    const file = join(this.runsDir(), `${run.id}.json`);
    await writeFile(file, JSON.stringify(run, null, 2), 'utf-8');
  }

  async getRun(id: RunId) {
    const file = join(this.runsDir(), `${id}.json`);
    if (!existsSync(file)) return null;
    return JSON.parse(await readFile(file, 'utf-8')) as SerializableRun;
  }

  async listRuns(limit = 50, offset = 0) {
    const { readdir } = await import('node:fs/promises');
    const files = await readdir(this.runsDir());
    const runs: SerializableRun[] = [];
    for (const f of files) {
      if (!f.endsWith('.json')) continue;
      const data = JSON.parse(await readFile(join(this.runsDir(), f), 'utf-8'));
      runs.push(data);
    }
    runs.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
    return runs.slice(offset, offset + limit);
  }

  async deleteRun(id: RunId) {
    const file = join(this.runsDir(), `${id}.json`);
    const { unlink } = await import('node:fs/promises');
    if (existsSync(file)) await unlink(file);
    // Also remove events for this run
    const events = await this.getAllEvents();
    const filtered = events.filter((e) => e.runId !== id);
    await writeFile(this.eventsFile(), JSON.stringify(filtered, null, 2), 'utf-8');
  }

  async appendEvents(events: DashboardEvent[]) {
    const existing = await this.getAllEvents();
    existing.push(...events);
    await writeFile(this.eventsFile(), JSON.stringify(existing, null, 2), 'utf-8');
  }

  async getEvents(runId: RunId) {
    const all = await this.getAllEvents();
    return all.filter((e) => e.runId === runId).sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  }

  async getAllEvents() {
    const raw = await readFile(this.eventsFile(), 'utf-8');
    return JSON.parse(raw) as DashboardEvent[];
  }

  async saveAgent(agent: AgentSession) {
    const agents = await this.listAgents();
    const idx = agents.findIndex((a) => a.id === agent.id);
    if (idx >= 0) agents[idx] = agent;
    else agents.push(agent);
    await writeFile(this.agentsFile(), JSON.stringify(agents, null, 2), 'utf-8');
  }

  async getAgent(id: AgentId) {
    const agents = await this.listAgents();
    return agents.find((a) => a.id === id) ?? null;
  }

  async listAgents() {
    const raw = await readFile(this.agentsFile(), 'utf-8');
    return JSON.parse(raw) as AgentSession[];
  }
}
