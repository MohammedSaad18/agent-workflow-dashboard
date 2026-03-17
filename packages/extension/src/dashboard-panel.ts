import * as vscode from 'vscode';
import * as path from 'path';

/**
 * Manages the webview panel that hosts the Agent Dashboard UI.
 * The webview loads the built UI bundle from the web package.
 */
export class DashboardPanel {
  public static readonly viewType = 'agentDash.dashboard';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private _disposables: vscode.Disposable[] = [];
  private _disposeCallbacks: (() => void)[] = [];

  static create(context: vscode.ExtensionContext): DashboardPanel {
    const column = vscode.ViewColumn.Beside;
    const panel = vscode.window.createWebviewPanel(
      DashboardPanel.viewType,
      'Agent Dashboard',
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(context.extensionUri, 'dist'),
          vscode.Uri.joinPath(context.extensionUri, 'media'),
        ],
      },
    );

    return new DashboardPanel(panel, context.extensionUri);
  }

  private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
    this._panel = panel;
    this._extensionUri = extensionUri;
    this._panel.webview.html = this._getHtmlForWebview();

    // Listen for messages from the webview
    this._panel.webview.onDidReceiveMessage(
      (message) => this._handleMessage(message),
      null,
      this._disposables,
    );

    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
  }

  reveal() {
    this._panel.reveal(vscode.ViewColumn.Beside);
  }

  onDispose(callback: () => void) {
    this._disposeCallbacks.push(callback);
  }

  /** Send a message (e.g. events, state snapshot) to the webview. */
  postMessage(message: unknown) {
    this._panel.webview.postMessage(message);
  }

  dispose() {
    this._panel.dispose();
    this._disposables.forEach((d) => d.dispose());
    this._disposables = [];
    this._disposeCallbacks.forEach((cb) => cb());
  }

  // ─── Private ──────────────────────────────────────────────

  private _handleMessage(message: { type: string; payload?: unknown }) {
    switch (message.type) {
      case 'ready':
        // Webview has loaded — send initial state
        this.postMessage({ type: 'init', payload: {} });
        break;
      case 'control':
        // Forward control commands (retry, cancel, pause, resume)
        break;
    }
  }

  private _getHtmlForWebview(): string {
    const nonce = getNonce();

    return /* html */ `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy"
    content="default-src 'none';
      style-src ${this._panel.webview.cspSource} 'unsafe-inline' https://fonts.googleapis.com;
      font-src https://fonts.gstatic.com;
      script-src 'nonce-${nonce}';
      img-src ${this._panel.webview.cspSource} data:;" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <title>Agent Dashboard</title>
  <style>
    body {
      margin: 0; padding: 0;
      background: #0a0a0f;
      color: #e4e4e7;
      font-family: 'Inter', sans-serif;
      overflow: hidden;
    }
    #root {
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .loading {
      text-align: center;
      opacity: 0.5;
    }
    .loading h2 { font-weight: 500; margin-bottom: 8px; }
    .loading p { font-size: 13px; }
  </style>
</head>
<body>
  <div id="root">
    <div class="loading">
      <h2>Agent Workflow Dashboard</h2>
      <p>Waiting for agent connection...</p>
    </div>
  </div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    window.addEventListener('message', event => {
      const message = event.data;
      // Handle messages from the extension host
      console.log('[agent-dash] received:', message.type);
    });
    // Signal that the webview is ready
    vscode.postMessage({ type: 'ready' });
  </script>
</body>
</html>`;
  }
}

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
