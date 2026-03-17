// ─── Storage File Watcher ────────────────────────────────────
// Watches the shared storage directory for changes from the MCP server.

import * as fs from 'fs';
import * as path from 'path';

export class StorageWatcher {
  private watchers: fs.FSWatcher[] = [];
  private callbacks: (() => void)[] = [];
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private storageDir: string) {}

  onChange(cb: () => void): void {
    this.callbacks.push(cb);
  }

  start(): void {
    const runsDir = path.join(this.storageDir, 'runs');

    // Ensure directories exist
    fs.mkdirSync(runsDir, { recursive: true });
    const eventsFile = path.join(this.storageDir, 'events.json');
    if (!fs.existsSync(eventsFile)) {
      fs.writeFileSync(eventsFile, '[]', 'utf-8');
    }
    const agentsFile = path.join(this.storageDir, 'agents.json');
    if (!fs.existsSync(agentsFile)) {
      fs.writeFileSync(agentsFile, '[]', 'utf-8');
    }

    // Watch the runs directory for new/changed run files
    try {
      const w = fs.watch(runsDir, { persistent: false }, () => this.debouncedNotify());
      this.watchers.push(w);
    } catch {
      // Directory might not exist yet, will be created on first MCP call
    }

    // Watch events.json
    try {
      const w = fs.watch(eventsFile, { persistent: false }, () => this.debouncedNotify());
      this.watchers.push(w);
    } catch {}

    // Watch agents.json
    try {
      const w = fs.watch(agentsFile, { persistent: false }, () => this.debouncedNotify());
      this.watchers.push(w);
    } catch {}
  }

  private debouncedNotify(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      for (const cb of this.callbacks) {
        try { cb(); } catch {}
      }
    }, 250);
  }

  stop(): void {
    for (const w of this.watchers) {
      try { w.close(); } catch {}
    }
    this.watchers = [];
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }
}
