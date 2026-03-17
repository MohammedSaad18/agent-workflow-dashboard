# Agent Workflow Dashboard

> Monitor agent workflows as live DAGs — VS Code extension + browser app, powered by MCP.

A real-time dashboard for visualizing and monitoring AI agent task execution. Agents connect via [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) to register workflows, emit nodes and edges, and update statuses — and you watch it all unfold as an interactive directed acyclic graph.

Think **n8n meets agent observability**.

---

## Features

- **Live DAG Visualization** — Watch agent workflows render as interactive node graphs with auto-layout
- **9 Node Statuses** — Pending, Queued, Running, Completed, Failed, Cancelled, Skipped, Paused, Retrying — each with distinct visual treatment
- **Node Detail Panel** — Click any node to inspect status, timing, retries, inputs/outputs, and errors
- **Run History Sidebar** — Browse and switch between workflow runs with agent/status filtering
- **Timeline View** — Chronological event log of everything the agent reported
- **MCP Server** — 10 tools for agent telemetry, querying, and run control (retry, cancel, pause, resume)
- **Dual Interface** — VS Code extension with webview panel + standalone browser app
- **Dark Theme** — Modern glassmorphism design system with status-aware color coding
- **Local-Only Storage** — In-memory or file-based — no cloud dependencies

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   pnpm monorepo                     │
├──────────────┬──────────────┬───────────────────────┤
│  @agent-dash │  @agent-dash │    @agent-dash        │
│    /core     │   /storage   │    /mcp-server        │
│  types, bus  │  memory/file │  10 MCP tools         │
│  materializer│  adapters    │  stdio transport       │
├──────────────┴──────────────┴───────────────────────┤
│                  @agent-dash/ui                      │
│  React components · Zustand store · Tailwind design  │
├─────────────────────┬───────────────────────────────┤
│  @agent-dash/web    │  @agent-dash/extension        │
│  Vite browser app   │  VS Code webview panel        │
└─────────────────────┴───────────────────────────────┘
```

### Packages

| Package | Description |
|---|---|
| `packages/core` | Domain types, event bus, state materializer — zero dependencies |
| `packages/storage` | Storage adapters (in-memory, file-based JSON) |
| `packages/mcp-server` | MCP server with telemetry, query, and control tools |
| `packages/ui` | React component library + Zustand store + Tailwind design system |
| `packages/web` | Standalone browser app (Vite) |
| `packages/extension` | VS Code extension with webview panel |

---

## Quick Start

### Prerequisites

- **Node.js** ≥ 18
- **pnpm** ≥ 8

### Install & Build

```bash
# Clone
git clone https://github.com/MohammedSaad18/agent-workflow-dashboard.git
cd agent-workflow-dashboard

# Install dependencies
pnpm install

# Build all packages
pnpm build
```

### Run the Browser App

```bash
pnpm dev:web
```

Open the URL printed in the terminal (default: `http://localhost:5173`). The app ships with demo data showing three sample workflows.

### Run the VS Code Extension

1. Open this repo in VS Code
2. Press `F5` to launch the Extension Development Host
3. Run command: **Agent Dashboard: Open Dashboard**

---

## MCP Integration

The MCP server exposes tools that any agent can call to report its workflow:

### Telemetry Tools (agents call these)

| Tool | Description |
|---|---|
| `register_agent` | Register an agent session |
| `create_run` | Create a new workflow run |
| `start_run` | Mark a run as started |
| `add_node` | Add a task node to the graph |
| `update_node` | Update node status/output/error |
| `add_edge` | Connect two nodes |
| `complete_run` | Mark a run as finished |

### Query Tools (dashboard reads these)

| Tool | Description |
|---|---|
| `get_run` | Get full run state |
| `list_runs` | List all workflow runs |
| `get_timeline` | Get event timeline for a run |

### Control Tools

| Tool | Description |
|---|---|
| `control_run` | Retry, cancel, pause, or resume a run |

### Connect an Agent

Add to your MCP client config:

```json
{
  "mcpServers": {
    "agent-dashboard": {
      "command": "node",
      "args": ["./packages/mcp-server/dist/index.js"]
    }
  }
}
```

Then from your agent, call the tools:

```
→ register_agent({ name: "My Agent" })
← { agentId: "agent-abc123" }

→ create_run({ agentId: "agent-abc123", workflowName: "Data Pipeline" })
← { runId: "run-xyz789" }

→ add_node({ runId: "run-xyz789", label: "Fetch Data", type: "action" })
← { nodeId: "n1" }

→ update_node({ runId: "run-xyz789", nodeId: "n1", status: "running" })
→ update_node({ runId: "run-xyz789", nodeId: "n1", status: "completed" })
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Language | TypeScript 5.x |
| UI Framework | React 18 |
| Graph Engine | @xyflow/react (React Flow) |
| State Management | Zustand |
| Styling | Tailwind CSS 3.4 |
| Build (library) | Vite 5 + tsc |
| Build (extension) | esbuild |
| Protocol | Model Context Protocol (MCP) |
| Monorepo | pnpm workspaces |

---

## Project Structure

```
agent-workflow-dashboard/
├── packages/
│   ├── core/              # Domain types, event bus, state materializer
│   ├── storage/           # In-memory & file storage adapters
│   ├── mcp-server/        # MCP server (10 tools, stdio transport)
│   ├── ui/                # React components + store + design system
│   ├── web/               # Browser app (Vite + demo data)
│   └── extension/         # VS Code extension (webview panel)
├── package.json           # Root workspace config
├── pnpm-workspace.yaml    # Workspace package paths
└── tsconfig.base.json     # Shared TypeScript config
```

---

## Scripts

| Command | Description |
|---|---|
| `pnpm build` | Build all packages |
| `pnpm dev:web` | Start browser app dev server |
| `pnpm build:core` | Build core package only |
| `pnpm build:mcp` | Build MCP server only |
| `pnpm build:ui` | Build UI library only |
| `pnpm clean` | Clean all dist folders |
| `pnpm typecheck` | Type-check all packages |

---

## License

MIT
