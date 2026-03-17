import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Manages the webview panel that hosts the Agent Dashboard UI.
 * Loads the bundled React app and pushes live state from FileStorage.
 */
export class DashboardPanel {
  public static readonly viewType = 'agentDash.dashboard';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private readonly _storageDir: string;
  private _disposables: vscode.Disposable[] = [];
  private _disposeCallbacks: (() => void)[] = [];
  private _ready = false;

  static create(context: vscode.ExtensionContext, storageDir: string): DashboardPanel {
    const column = vscode.ViewColumn.One;
    const panel = vscode.window.createWebviewPanel(
      DashboardPanel.viewType,
      'Agent Dashboard',
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(context.extensionUri, 'dist', 'webview'),
        ],
      },
    );

    return new DashboardPanel(panel, context.extensionUri, storageDir);
  }

  private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, storageDir: string) {
    this._panel = panel;
    this._extensionUri = extensionUri;
    this._storageDir = storageDir;
    this._panel.webview.html = this._getHtmlForWebview();

    this._panel.webview.onDidReceiveMessage(
      (message) => this._handleMessage(message),
      null,
      this._disposables,
    );

    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
  }

  reveal() {
    this._panel.reveal(vscode.ViewColumn.One);
  }

  onDispose(callback: () => void) {
    this._disposeCallbacks.push(callback);
  }

  /** Push current storage state to the webview */
  async refreshState() {
    if (!this._ready) return;
    const runs = await this._readRuns();
    const events = await this._readEvents();
    const agents = await this._readAgents();
    this._panel.webview.postMessage({ type: 'state', runs, events, agents });
  }

  dispose() {
    this._panel.dispose();
    this._disposables.forEach((d) => d.dispose());
    this._disposables = [];
    this._disposeCallbacks.forEach((cb) => cb());
  }

  // ─── Private ──────────────────────────────────────────────

  private async _handleMessage(message: { type: string; payload?: unknown }) {
    switch (message.type) {
      case 'ready':
        this._ready = true;
        await this.refreshState();
        break;
      case 'control':
        // Future: forward control commands to MCP server
        break;
    }
  }

  private async _readRuns(): Promise<unknown[]> {
    const runsDir = path.join(this._storageDir, 'runs');
    try {
      const files = fs.readdirSync(runsDir).filter((f) => f.endsWith('.json'));
      return files.map((f) => {
        const raw = fs.readFileSync(path.join(runsDir, f), 'utf-8');
        return JSON.parse(raw);
      }).sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
    } catch {
      return [];
    }
  }

  private async _readEvents(): Promise<unknown[]> {
    try {
      const raw = fs.readFileSync(path.join(this._storageDir, 'events.json'), 'utf-8');
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  private async _readAgents(): Promise<unknown[]> {
    try {
      const raw = fs.readFileSync(path.join(this._storageDir, 'agents.json'), 'utf-8');
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  private _getHtmlForWebview(): string {
    const webview = this._panel.webview;
    const webviewDir = vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview');

    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(webviewDir, 'main.js'));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(webviewDir, 'style.css'));
    const reactFlowCssUri = webview.asWebviewUri(vscode.Uri.joinPath(webviewDir, 'reactflow.css'));

    const nonce = getNonce();

    return /* html */ `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy"
    content="default-src 'none';
      style-src ${webview.cspSource} 'unsafe-inline' https://fonts.googleapis.com;
      font-src ${webview.cspSource} https://fonts.gstatic.com;
      script-src 'nonce-${nonce}';
      img-src ${webview.cspSource} data:;" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="${reactFlowCssUri}" />
  <link rel="stylesheet" href="${styleUri}" />
  <style>
    body { margin: 0; padding: 0; background: #0a0a0f; overflow: hidden; }
    #root { width: 100vw; height: 100vh; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" type="module" src="${scriptUri}"></script>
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
