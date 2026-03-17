// ─── Core Domain Types ───────────────────────────────────────
// All shared types for the agent workflow dashboard.
// Platform-agnostic — no imports from vscode, DOM, or Node.

// ─── Identifiers ─────────────────────────────────────────────
export type WorkflowId = string;
export type RunId = string;
export type NodeId = string;
export type EdgeId = string;
export type AgentId = string;
export type EventId = string;
export type TaskId = string;
export type CorrelationId = string;

// ─── Node Status ─────────────────────────────────────────────
export type NodeStatus =
  | 'pending'
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'skipped'
  | 'paused'
  | 'retrying';

export const TERMINAL_STATUSES: ReadonlySet<NodeStatus> = new Set([
  'completed',
  'failed',
  'cancelled',
  'skipped',
]);

// ─── Run Status ──────────────────────────────────────────────
export type RunStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'paused';

// ─── Workflow Definition ─────────────────────────────────────
export interface WorkflowDefinition {
  id: WorkflowId;
  name: string;
  description?: string;
  createdAt: string; // ISO 8601
  updatedAt: string;
  metadata?: Record<string, unknown>;
}

// ─── Workflow Node ───────────────────────────────────────────
export interface WorkflowNode {
  id: NodeId;
  runId: RunId;
  label: string;
  type: string; // e.g. 'tool-call', 'llm-inference', 'decision', 'action', 'sub-agent'
  status: NodeStatus;
  agentId?: AgentId;
  input?: unknown;
  output?: unknown;
  error?: string;
  startedAt?: string;
  completedAt?: string;
  duration?: number; // ms
  retryCount: number;
  metadata?: Record<string, unknown>;
  position?: { x: number; y: number };
}

// ─── Workflow Edge ───────────────────────────────────────────
export interface WorkflowEdge {
  id: EdgeId;
  runId: RunId;
  source: NodeId;
  target: NodeId;
  label?: string;
  animated?: boolean;
  metadata?: Record<string, unknown>;
}

// ─── Workflow Run ────────────────────────────────────────────
export interface WorkflowRun {
  id: RunId;
  workflowId?: WorkflowId;
  name: string;
  status: RunStatus;
  agentId: AgentId;
  nodes: Map<NodeId, WorkflowNode>;
  edges: Map<EdgeId, WorkflowEdge>;
  startedAt: string;
  completedAt?: string;
  duration?: number;
  metadata?: Record<string, unknown>;
}

// ─── Agent Session ───────────────────────────────────────────
export interface AgentSession {
  id: AgentId;
  name: string;
  connectedAt: string;
  disconnectedAt?: string;
  activeRunIds: RunId[];
  metadata?: Record<string, unknown>;
}

// ─── Task Record ─────────────────────────────────────────────
export interface TaskRecord {
  id: TaskId;
  runId: RunId;
  nodeId: NodeId;
  title: string;
  detail?: string;
  status: NodeStatus;
  createdAt: string;
  updatedAt: string;
}

// ─── Timeline Events ─────────────────────────────────────────
export type DashboardEventType =
  | 'agent.registered'
  | 'agent.disconnected'
  | 'run.created'
  | 'run.started'
  | 'run.completed'
  | 'run.failed'
  | 'run.cancelled'
  | 'run.paused'
  | 'run.resumed'
  | 'node.added'
  | 'node.updated'
  | 'node.status_changed'
  | 'edge.added'
  | 'edge.removed'
  | 'task.added'
  | 'task.updated'
  | 'control.retry'
  | 'control.cancel'
  | 'control.pause'
  | 'control.resume';

export interface DashboardEvent {
  id: EventId;
  type: DashboardEventType;
  timestamp: string; // ISO 8601
  sequenceNumber: number;
  correlationId: CorrelationId;
  runId?: RunId;
  nodeId?: NodeId;
  agentId?: AgentId;
  payload: unknown;
}

// ─── Control Actions ─────────────────────────────────────────
export type ControlAction = 'start' | 'retry' | 'cancel' | 'pause' | 'resume';

export interface ControlCommand {
  action: ControlAction;
  runId: RunId;
  nodeId?: NodeId;
  issuedAt: string;
  metadata?: Record<string, unknown>;
}

// ─── Serializable Run (for persistence) ─────────────────────
export interface SerializableRun {
  id: RunId;
  workflowId?: WorkflowId;
  name: string;
  status: RunStatus;
  agentId: AgentId;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  startedAt: string;
  completedAt?: string;
  duration?: number;
  metadata?: Record<string, unknown>;
}

// ─── Helpers ─────────────────────────────────────────────────
export function toSerializableRun(run: WorkflowRun): SerializableRun {
  return {
    ...run,
    nodes: Array.from(run.nodes.values()),
    edges: Array.from(run.edges.values()),
  };
}

export function fromSerializableRun(data: SerializableRun): WorkflowRun {
  return {
    ...data,
    nodes: new Map(data.nodes.map((n) => [n.id, n])),
    edges: new Map(data.edges.map((e) => [e.id, e])),
  };
}
