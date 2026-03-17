#!/usr/bin/env node
// ─── MCP Server CLI ─────────────────────────────────────────
// Standalone entry point. Agents run this via stdio transport.
// Storage defaults to ~/.agent-dash/ (override with AGENT_DASH_DIR).

import { createDashboardMcpServer } from './server.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { FileStorage } from '@agent-dash/storage';
import { join } from 'node:path';
import { homedir } from 'node:os';

const storageDir = process.env.AGENT_DASH_DIR || join(homedir(), '.agent-dash');

async function main() {
  const storage = new FileStorage(storageDir);
  await storage.initialize();
  const { server } = createDashboardMcpServer({ storage });
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('MCP server failed:', err);
  process.exit(1);
});
