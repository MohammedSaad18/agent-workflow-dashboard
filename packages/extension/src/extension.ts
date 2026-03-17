import * as vscode from 'vscode';
import { DashboardPanel } from './dashboard-panel.js';

let panel: DashboardPanel | undefined;

export function activate(context: vscode.ExtensionContext) {
  // Register the open-dashboard command
  context.subscriptions.push(
    vscode.commands.registerCommand('agentDash.openDashboard', () => {
      if (panel) {
        panel.reveal();
      } else {
        panel = DashboardPanel.create(context);
        panel.onDispose(() => { panel = undefined; });
      }
    }),
  );

  // Register the start-mcp-server command (placeholder for real MCP stdio bridge)
  context.subscriptions.push(
    vscode.commands.registerCommand('agentDash.startMcpServer', async () => {
      vscode.window.showInformationMessage('Agent Dashboard: MCP server ready on stdio');
    }),
  );
}

export function deactivate() {
  panel?.dispose();
  panel = undefined;
}
