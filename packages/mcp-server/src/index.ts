#!/usr/bin/env node
// ─── Agent Dashboard MCP Server ──────────────────────────────
// Exposes tools for agents to register, create runs, emit nodes/edges/events,
// and for the dashboard to query state and issue control commands.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { EventBus, createMaterializer, toSerializableRun } from '@agent-dash/core';
import { InMemoryStorage } from '@agent-dash/storage';
import type { StorageAdapter } from '@agent-dash/storage';
import { randomId } from './utils.js';

export function createDashboardMcpServer(storage?: StorageAdapter) {
  const bus = new EventBus();
  const materializer = createMaterializer(bus);
  const store = storage ?? new InMemoryStorage();

  const server = new McpServer({
    name: 'agent-workflow-dashboard',
    version: '0.1.0',
  });

  // ── Telemetry Tools (agents call these) ──────────────────

  server.tool(
    'register_agent',
    'Register an agent session with the dashboard',
    {
      agentId: z.string().optional().describe('Unique agent identifier (auto-generated if omitted)'),
      name: z.string().describe('Human-readable agent name'),
      metadata: z.record(z.unknown()).optional(),
    },
    async (params) => {
      const agentId = params.agentId || randomId('agent');
      bus.emit({
        id: randomId('evt'),
        type: 'agent.registered',
        timestamp: new Date().toISOString(),
        correlationId: agentId,
        agentId,
        payload: { agentId, name: params.name, metadata: params.metadata },
      });
      const agent = materializer.getState().agents.get(agentId);
      if (agent) await store.saveAgent(agent);
      return { content: [{ type: 'text', text: JSON.stringify({ agentId }) }] };
    },
  );

  server.tool(
    'create_run',
    'Create a new workflow run',
    {
      runId: z.string().optional(),
      agentId: z.string().describe('The agent creating this run'),
      name: z.string().describe('Run name'),
      workflowId: z.string().optional(),
      metadata: z.record(z.unknown()).optional(),
    },
    async (params) => {
      const runId = params.runId || randomId('run');
      const event = bus.emit({
        id: randomId('evt'),
        type: 'run.created',
        timestamp: new Date().toISOString(),
        correlationId: runId,
        runId,
        agentId: params.agentId,
        payload: { runId, name: params.name, agentId: params.agentId, workflowId: params.workflowId, metadata: params.metadata },
      });
      await store.appendEvents([event]);
      const run = materializer.getState().runs.get(runId);
      if (run) await store.saveRun(toSerializableRun(run));
      return { content: [{ type: 'text', text: JSON.stringify({ runId }) }] };
    },
  );

  server.tool(
    'start_run',
    'Mark a run as started/running',
    { runId: z.string() },
    async (params) => {
      const event = bus.emit({
        id: randomId('evt'),
        type: 'run.started',
        timestamp: new Date().toISOString(),
        correlationId: params.runId,
        runId: params.runId,
        payload: {},
      });
      await store.appendEvents([event]);
      const run = materializer.getState().runs.get(params.runId);
      if (run) await store.saveRun(toSerializableRun(run));
      return { content: [{ type: 'text', text: 'ok' }] };
    },
  );

  server.tool(
    'add_node',
    'Add a node to a workflow run',
    {
      runId: z.string(),
      nodeId: z.string().optional(),
      label: z.string(),
      type: z.enum(['tool-call', 'llm-inference', 'decision', 'action', 'sub-agent', 'input', 'output', 'transform']).default('action'),
      status: z.enum(['pending', 'queued', 'running', 'completed', 'failed', 'cancelled', 'skipped', 'paused', 'retrying']).default('pending'),
      metadata: z.record(z.unknown()).optional(),
      position: z.object({ x: z.number(), y: z.number() }).optional(),
    },
    async (params) => {
      const nodeId = params.nodeId || randomId('node');
      const event = bus.emit({
        id: randomId('evt'),
        type: 'node.added',
        timestamp: new Date().toISOString(),
        correlationId: params.runId,
        runId: params.runId,
        nodeId,
        payload: { nodeId, label: params.label, type: params.type, status: params.status, metadata: params.metadata, position: params.position },
      });
      await store.appendEvents([event]);
      const run = materializer.getState().runs.get(params.runId);
      if (run) await store.saveRun(toSerializableRun(run));
      return { content: [{ type: 'text', text: JSON.stringify({ nodeId }) }] };
    },
  );

  server.tool(
    'update_node',
    'Update a node status, output, error, or other fields',
    {
      runId: z.string(),
      nodeId: z.string(),
      status: z.enum(['pending', 'queued', 'running', 'completed', 'failed', 'cancelled', 'skipped', 'paused', 'retrying']).optional(),
      output: z.unknown().optional(),
      error: z.string().optional(),
      duration: z.number().optional(),
      metadata: z.record(z.unknown()).optional(),
    },
    async (params) => {
      const event = bus.emit({
        id: randomId('evt'),
        type: 'node.status_changed',
        timestamp: new Date().toISOString(),
        correlationId: params.runId,
        runId: params.runId,
        nodeId: params.nodeId,
        payload: {
          nodeId: params.nodeId,
          status: params.status,
          output: params.output,
          error: params.error,
          duration: params.duration,
          startedAt: params.status === 'running' ? new Date().toISOString() : undefined,
          completedAt: params.status === 'completed' || params.status === 'failed' ? new Date().toISOString() : undefined,
          metadata: params.metadata,
        },
      });
      await store.appendEvents([event]);
      const run = materializer.getState().runs.get(params.runId);
      if (run) await store.saveRun(toSerializableRun(run));
      return { content: [{ type: 'text', text: 'ok' }] };
    },
  );

  server.tool(
    'add_edge',
    'Add an edge connecting two nodes in a run',
    {
      runId: z.string(),
      source: z.string().describe('Source node ID'),
      target: z.string().describe('Target node ID'),
      label: z.string().optional(),
      animated: z.boolean().optional().default(false),
    },
    async (params) => {
      const edgeId = `${params.source}->${params.target}`;
      const event = bus.emit({
        id: randomId('evt'),
        type: 'edge.added',
        timestamp: new Date().toISOString(),
        correlationId: params.runId,
        runId: params.runId,
        payload: { edgeId, source: params.source, target: params.target, label: params.label, animated: params.animated },
      });
      await store.appendEvents([event]);
      const run = materializer.getState().runs.get(params.runId);
      if (run) await store.saveRun(toSerializableRun(run));
      return { content: [{ type: 'text', text: JSON.stringify({ edgeId }) }] };
    },
  );

  server.tool(
    'complete_run',
    'Mark a run as completed',
    { runId: z.string(), status: z.enum(['completed', 'failed', 'cancelled']).default('completed') },
    async (params) => {
      const eventType = `run.${params.status}` as const;
      const event = bus.emit({
        id: randomId('evt'),
        type: eventType,
        timestamp: new Date().toISOString(),
        correlationId: params.runId,
        runId: params.runId,
        payload: {},
      });
      await store.appendEvents([event]);
      const run = materializer.getState().runs.get(params.runId);
      if (run) await store.saveRun(toSerializableRun(run));
      return { content: [{ type: 'text', text: 'ok' }] };
    },
  );

  // ── Query Tools (dashboard reads these) ──────────────────

  server.tool(
    'get_run',
    'Get the current state of a workflow run',
    { runId: z.string() },
    async (params) => {
      const run = materializer.getState().runs.get(params.runId);
      if (!run) return { content: [{ type: 'text', text: 'Run not found' }], isError: true };
      return { content: [{ type: 'text', text: JSON.stringify(toSerializableRun(run), null, 2) }] };
    },
  );

  server.tool(
    'list_runs',
    'List all workflow runs',
    { limit: z.number().optional().default(50) },
    async (params) => {
      const runs = Array.from(materializer.getState().runs.values())
        .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
        .slice(0, params.limit)
        .map(toSerializableRun);
      return { content: [{ type: 'text', text: JSON.stringify(runs, null, 2) }] };
    },
  );

  server.tool(
    'get_timeline',
    'Get timeline events for a run',
    { runId: z.string() },
    async (params) => {
      const events = bus.getHistory().filter((e) => e.runId === params.runId);
      return { content: [{ type: 'text', text: JSON.stringify(events, null, 2) }] };
    },
  );

  // ── Control Tools (dashboard issues these) ───────────────

  server.tool(
    'control_run',
    'Issue a control command: retry, cancel, pause, resume',
    {
      action: z.enum(['retry', 'cancel', 'pause', 'resume']),
      runId: z.string(),
      nodeId: z.string().optional().describe('Target node for retry'),
    },
    async (params) => {
      const eventType = `control.${params.action}` as const;
      const event = bus.emit({
        id: randomId('evt'),
        type: eventType,
        timestamp: new Date().toISOString(),
        correlationId: params.runId,
        runId: params.runId,
        nodeId: params.nodeId,
        payload: { action: params.action, nodeId: params.nodeId },
      });
      await store.appendEvents([event]);

      // Apply run-level state changes for pause/cancel/resume
      if (params.action === 'cancel') {
        bus.emit({ id: randomId('evt'), type: 'run.cancelled', timestamp: new Date().toISOString(), correlationId: params.runId, runId: params.runId, payload: {} });
      } else if (params.action === 'pause') {
        bus.emit({ id: randomId('evt'), type: 'run.paused', timestamp: new Date().toISOString(), correlationId: params.runId, runId: params.runId, payload: {} });
      } else if (params.action === 'resume') {
        bus.emit({ id: randomId('evt'), type: 'run.resumed', timestamp: new Date().toISOString(), correlationId: params.runId, runId: params.runId, payload: {} });
      }

      return { content: [{ type: 'text', text: `${params.action} issued` }] };
    },
  );

  return { server, bus, materializer, store };
}

// ── CLI entry point ──────────────────────────────────────────
async function main() {
  const { server, store } = createDashboardMcpServer();
  await store.initialize();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('MCP server failed:', err);
  process.exit(1);
});
