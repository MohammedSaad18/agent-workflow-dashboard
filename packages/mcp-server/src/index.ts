// Re-export the MCP server factory and utilities.
// CLI entry point is in cli.ts (built separately).

export { createDashboardMcpServer } from './server.js';
export type { McpServerOptions } from './server.js';
export { randomId } from './utils.js';
