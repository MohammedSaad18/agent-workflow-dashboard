// ─── Run State Materializer ──────────────────────────────────
// Applies dashboard events to produce/update a WorkflowRun.
// Deterministic: replaying the same events yields the same state.

import type {
  DashboardEvent,
  WorkflowRun,
  WorkflowNode,
  WorkflowEdge,
  RunStatus,
  NodeStatus,
  RunId,
  AgentSession,
  AgentId,
} from './types.js';
import { EventBus } from './event-bus.js';

export interface DashboardState {
  runs: Map<RunId, WorkflowRun>;
  agents: Map<AgentId, AgentSession>;
  activeRunId: RunId | null;
}

export function createEmptyState(): DashboardState {
  return {
    runs: new Map(),
    agents: new Map(),
    activeRunId: null,
  };
}

export function applyEvent(state: DashboardState, event: DashboardEvent): DashboardState {
  const { type, payload } = event;
  const p = payload as Record<string, any>;

  switch (type) {
    case 'agent.registered': {
      const agent: AgentSession = {
        id: p.agentId ?? event.agentId!,
        name: p.name ?? 'Unknown Agent',
        connectedAt: event.timestamp,
        activeRunIds: [],
        metadata: p.metadata,
      };
      state.agents.set(agent.id, agent);
      break;
    }
    case 'agent.disconnected': {
      const id = p.agentId ?? event.agentId!;
      const agent = state.agents.get(id);
      if (agent) {
        agent.disconnectedAt = event.timestamp;
      }
      break;
    }
    case 'run.created': {
      const run: WorkflowRun = {
        id: p.runId ?? event.runId!,
        workflowId: p.workflowId,
        name: p.name ?? 'Untitled Run',
        status: 'pending',
        agentId: p.agentId ?? event.agentId ?? '',
        nodes: new Map(),
        edges: new Map(),
        startedAt: event.timestamp,
        metadata: p.metadata,
      };
      state.runs.set(run.id, run);
      state.activeRunId = run.id;

      // Link to agent
      const ag = state.agents.get(run.agentId);
      if (ag) ag.activeRunIds.push(run.id);
      break;
    }
    case 'run.started': {
      const run = state.runs.get(event.runId!);
      if (run) {
        run.status = 'running';
        run.startedAt = event.timestamp;
      }
      break;
    }
    case 'run.completed':
    case 'run.failed':
    case 'run.cancelled': {
      const run = state.runs.get(event.runId!);
      if (run) {
        run.status = type.split('.')[1] as RunStatus;
        run.completedAt = event.timestamp;
        run.duration =
          new Date(event.timestamp).getTime() - new Date(run.startedAt).getTime();
      }
      break;
    }
    case 'run.paused': {
      const run = state.runs.get(event.runId!);
      if (run) run.status = 'paused';
      break;
    }
    case 'run.resumed': {
      const run = state.runs.get(event.runId!);
      if (run) run.status = 'running';
      break;
    }
    case 'node.added': {
      const run = state.runs.get(event.runId!);
      if (run) {
        const node: WorkflowNode = {
          id: p.nodeId ?? event.nodeId!,
          runId: event.runId!,
          label: p.label ?? 'Node',
          type: p.type ?? 'action',
          status: p.status ?? 'pending',
          agentId: p.agentId,
          input: p.input,
          retryCount: 0,
          metadata: p.metadata,
          position: p.position,
        };
        run.nodes.set(node.id, node);
      }
      break;
    }
    case 'node.updated':
    case 'node.status_changed': {
      const run = state.runs.get(event.runId!);
      const node = run?.nodes.get(event.nodeId ?? p.nodeId);
      if (node) {
        if (p.status) node.status = p.status as NodeStatus;
        if (p.output !== undefined) node.output = p.output;
        if (p.error !== undefined) node.error = p.error;
        if (p.label) node.label = p.label;
        if (p.startedAt) node.startedAt = p.startedAt;
        if (p.completedAt) node.completedAt = p.completedAt;
        if (p.duration !== undefined) node.duration = p.duration;
        if (p.retryCount !== undefined) node.retryCount = p.retryCount;
        if (p.metadata) node.metadata = { ...node.metadata, ...p.metadata };
      }
      break;
    }
    case 'edge.added': {
      const run = state.runs.get(event.runId!);
      if (run) {
        const edge: WorkflowEdge = {
          id: p.edgeId ?? `${p.source}->${p.target}`,
          runId: event.runId!,
          source: p.source,
          target: p.target,
          label: p.label,
          animated: p.animated,
          metadata: p.metadata,
        };
        run.edges.set(edge.id, edge);
      }
      break;
    }
    case 'edge.removed': {
      const run = state.runs.get(event.runId!);
      run?.edges.delete(p.edgeId);
      break;
    }
    default:
      // Control events and task events are recorded in the timeline
      // but don't mutate run graph state yet
      break;
  }

  return state;
}

/** Create a materializer that listens to an EventBus and maintains state */
export function createMaterializer(bus: EventBus) {
  let state = createEmptyState();

  const unsubscribe = bus.on('*', (event) => {
    state = applyEvent(state, event);
  });

  return {
    getState: () => state,
    destroy: unsubscribe,
    /** Rebuild state from scratch by replaying all events */
    rebuild: () => {
      state = createEmptyState();
      bus.replay((event) => {
        state = applyEvent(state, event);
      });
    },
  };
}
