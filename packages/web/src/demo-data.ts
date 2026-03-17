// ─── Demo Data Seeder ────────────────────────────────────────
// Seeds the store with realistic demo data so the dashboard
// looks alive on first load even without a connected agent.

import type { SerializableRun, DashboardEvent } from '@agent-dash/core';

const now = new Date();
const ts = (offsetMs: number) => new Date(now.getTime() + offsetMs).toISOString();

export const demoRuns: SerializableRun[] = [
  {
    id: 'run_demo_001',
    name: 'Code Review Pipeline',
    status: 'running',
    agentId: 'agent_copilot',
    startedAt: ts(-120_000),
    nodes: [
      { id: 'n1', runId: 'run_demo_001', label: 'Fetch PR Diff', type: 'tool-call', status: 'completed', retryCount: 0, startedAt: ts(-120_000), completedAt: ts(-115_000), duration: 5000 },
      { id: 'n2', runId: 'run_demo_001', label: 'Parse Changed Files', type: 'transform', status: 'completed', retryCount: 0, startedAt: ts(-115_000), completedAt: ts(-112_000), duration: 3000 },
      { id: 'n3', runId: 'run_demo_001', label: 'Analyze Security', type: 'llm-inference', status: 'running', retryCount: 0, startedAt: ts(-112_000) },
      { id: 'n4', runId: 'run_demo_001', label: 'Analyze Performance', type: 'llm-inference', status: 'running', retryCount: 0, startedAt: ts(-112_000) },
      { id: 'n5', runId: 'run_demo_001', label: 'Check Style Guide', type: 'llm-inference', status: 'queued', retryCount: 0 },
      { id: 'n6', runId: 'run_demo_001', label: 'Merge Results', type: 'transform', status: 'pending', retryCount: 0 },
      { id: 'n7', runId: 'run_demo_001', label: 'Post Review Comment', type: 'tool-call', status: 'pending', retryCount: 0 },
    ],
    edges: [
      { id: 'n1->n2', runId: 'run_demo_001', source: 'n1', target: 'n2' },
      { id: 'n2->n3', runId: 'run_demo_001', source: 'n2', target: 'n3' },
      { id: 'n2->n4', runId: 'run_demo_001', source: 'n2', target: 'n4' },
      { id: 'n2->n5', runId: 'run_demo_001', source: 'n2', target: 'n5' },
      { id: 'n3->n6', runId: 'run_demo_001', source: 'n3', target: 'n6', animated: true },
      { id: 'n4->n6', runId: 'run_demo_001', source: 'n4', target: 'n6', animated: true },
      { id: 'n5->n6', runId: 'run_demo_001', source: 'n5', target: 'n6' },
      { id: 'n6->n7', runId: 'run_demo_001', source: 'n6', target: 'n7' },
    ],
  },
  {
    id: 'run_demo_002',
    name: 'Data Migration',
    status: 'completed',
    agentId: 'agent_etl',
    startedAt: ts(-600_000),
    completedAt: ts(-300_000),
    duration: 300_000,
    nodes: [
      { id: 'm1', runId: 'run_demo_002', label: 'Connect to Source DB', type: 'tool-call', status: 'completed', retryCount: 0, duration: 2000 },
      { id: 'm2', runId: 'run_demo_002', label: 'Extract Schema', type: 'transform', status: 'completed', retryCount: 0, duration: 8000 },
      { id: 'm3', runId: 'run_demo_002', label: 'Transform Records', type: 'transform', status: 'completed', retryCount: 1, duration: 180_000 },
      { id: 'm4', runId: 'run_demo_002', label: 'Validate Data', type: 'decision', status: 'completed', retryCount: 0, duration: 45_000 },
      { id: 'm5', runId: 'run_demo_002', label: 'Write to Target', type: 'tool-call', status: 'completed', retryCount: 0, duration: 65_000 },
    ],
    edges: [
      { id: 'm1->m2', runId: 'run_demo_002', source: 'm1', target: 'm2' },
      { id: 'm2->m3', runId: 'run_demo_002', source: 'm2', target: 'm3' },
      { id: 'm3->m4', runId: 'run_demo_002', source: 'm3', target: 'm4' },
      { id: 'm4->m5', runId: 'run_demo_002', source: 'm4', target: 'm5' },
    ],
  },
  {
    id: 'run_demo_003',
    name: 'Bug Triage Agent',
    status: 'failed',
    agentId: 'agent_triage',
    startedAt: ts(-900_000),
    completedAt: ts(-850_000),
    duration: 50_000,
    nodes: [
      { id: 'b1', runId: 'run_demo_003', label: 'Fetch New Issues', type: 'tool-call', status: 'completed', retryCount: 0, duration: 3000 },
      { id: 'b2', runId: 'run_demo_003', label: 'Classify Severity', type: 'llm-inference', status: 'completed', retryCount: 0, duration: 12_000 },
      { id: 'b3', runId: 'run_demo_003', label: 'Assign Team', type: 'decision', status: 'failed', retryCount: 2, duration: 35_000, error: 'Team routing rules returned empty result' },
    ],
    edges: [
      { id: 'b1->b2', runId: 'run_demo_003', source: 'b1', target: 'b2' },
      { id: 'b2->b3', runId: 'run_demo_003', source: 'b2', target: 'b3' },
    ],
  },
];

export const demoEvents: DashboardEvent[] = [
  { id: 'evt_1', type: 'agent.registered', timestamp: ts(-130_000), sequenceNumber: 1, correlationId: 'agent_copilot', agentId: 'agent_copilot', payload: { name: 'Copilot Agent' } },
  { id: 'evt_2', type: 'run.created', timestamp: ts(-120_000), sequenceNumber: 2, correlationId: 'run_demo_001', runId: 'run_demo_001', agentId: 'agent_copilot', payload: { name: 'Code Review Pipeline' } },
  { id: 'evt_3', type: 'run.started', timestamp: ts(-120_000), sequenceNumber: 3, correlationId: 'run_demo_001', runId: 'run_demo_001', payload: {} },
  { id: 'evt_4', type: 'node.added', timestamp: ts(-120_000), sequenceNumber: 4, correlationId: 'run_demo_001', runId: 'run_demo_001', nodeId: 'n1', payload: { label: 'Fetch PR Diff', type: 'tool-call' } },
  { id: 'evt_5', type: 'node.status_changed', timestamp: ts(-115_000), sequenceNumber: 5, correlationId: 'run_demo_001', runId: 'run_demo_001', nodeId: 'n1', payload: { status: 'completed', duration: 5000 } },
  { id: 'evt_6', type: 'node.added', timestamp: ts(-115_000), sequenceNumber: 6, correlationId: 'run_demo_001', runId: 'run_demo_001', nodeId: 'n2', payload: { label: 'Parse Changed Files', type: 'transform' } },
  { id: 'evt_7', type: 'node.status_changed', timestamp: ts(-112_000), sequenceNumber: 7, correlationId: 'run_demo_001', runId: 'run_demo_001', nodeId: 'n2', payload: { status: 'completed', duration: 3000 } },
  { id: 'evt_8', type: 'node.added', timestamp: ts(-112_000), sequenceNumber: 8, correlationId: 'run_demo_001', runId: 'run_demo_001', nodeId: 'n3', payload: { label: 'Analyze Security', type: 'llm-inference' } },
  { id: 'evt_9', type: 'node.status_changed', timestamp: ts(-112_000), sequenceNumber: 9, correlationId: 'run_demo_001', runId: 'run_demo_001', nodeId: 'n3', payload: { status: 'running' } },
  { id: 'evt_10', type: 'node.added', timestamp: ts(-112_000), sequenceNumber: 10, correlationId: 'run_demo_001', runId: 'run_demo_001', nodeId: 'n4', payload: { label: 'Analyze Performance', type: 'llm-inference' } },
  { id: 'evt_11', type: 'node.status_changed', timestamp: ts(-112_000), sequenceNumber: 11, correlationId: 'run_demo_001', runId: 'run_demo_001', nodeId: 'n4', payload: { status: 'running' } },
  { id: 'evt_12', type: 'edge.added', timestamp: ts(-112_000), sequenceNumber: 12, correlationId: 'run_demo_001', runId: 'run_demo_001', payload: { source: 'n3', target: 'n6' } },
];
