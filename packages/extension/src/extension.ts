import * as vscode from 'vscode';
import * as os from 'os';
import * as path from 'path';
import { DashboardPanel } from './dashboard-panel';
import { StorageWatcher } from './file-watcher';

const STORAGE_DIR = process.env.AGENT_DASH_DIR || path.join(os.homedir(), '.agent-dash');

let panel: DashboardPanel | undefined;
let watcher: StorageWatcher | undefined;

export function activate(context: vscode.ExtensionContext) {
  // Initialize storage watcher
  watcher = new StorageWatcher(STORAGE_DIR);
  watcher.onChange(() => {
    panel?.refreshState();
  });

  // ── Open Dashboard ─────────────────────────────────────────
  context.subscriptions.push(
    vscode.commands.registerCommand('agentDash.openDashboard', () => {
      if (panel) {
        panel.reveal();
      } else {
        panel = DashboardPanel.create(context, STORAGE_DIR);
        panel.onDispose(() => { panel = undefined; });
      }
    }),
  );

  // ── Copy MCP Config ────────────────────────────────────────
  context.subscriptions.push(
    vscode.commands.registerCommand('agentDash.copyMcpConfig', async () => {
      const mcpServerPath = path.join(context.extensionPath, 'dist', 'mcp-server.js');
      const config = JSON.stringify({
        "agent-workflow-dashboard": {
          command: "node",
          args: [mcpServerPath],
        }
      }, null, 2);
      await vscode.env.clipboard.writeText(config);
      vscode.window.showInformationMessage(
        'Agent Dashboard: MCP config copied to clipboard! Paste it into your agent\'s MCP server config.'
      );
    }),
  );

  // ── Show MCP Server Path ──────────────────────────────────
  context.subscriptions.push(
    vscode.commands.registerCommand('agentDash.showMcpPath', async () => {
      const mcpServerPath = path.join(context.extensionPath, 'dist', 'mcp-server.js');
      const selection = await vscode.window.showInformationMessage(
        `MCP Server: ${mcpServerPath}`,
        'Copy Path',
      );
      if (selection === 'Copy Path') {
        await vscode.env.clipboard.writeText(mcpServerPath);
      }
    }),
  );

  // Start watching storage for changes
  watcher.start();

  // Show a brief activation message
  const statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusItem.text = '$(pulse) Agent Dash';
  statusItem.tooltip = 'Agent Workflow Dashboard — Click to open';
  statusItem.command = 'agentDash.openDashboard';
  statusItem.show();
  context.subscriptions.push(statusItem);
}

export function deactivate() {
  panel?.dispose();
  panel = undefined;
  watcher?.stop();
  watcher = undefined;
}
