// ─── Event Bus ───────────────────────────────────────────────
// Simple typed pub-sub for dashboard events. Platform-agnostic.

import type { DashboardEvent, DashboardEventType } from './types.js';

export type EventHandler = (event: DashboardEvent) => void;

export class EventBus {
  private handlers = new Map<DashboardEventType | '*', Set<EventHandler>>();
  private history: DashboardEvent[] = [];
  private seq = 0;

  on(type: DashboardEventType | '*', handler: EventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.handlers.get(type)?.delete(handler);
  }

  emit(event: Omit<DashboardEvent, 'sequenceNumber'> & { sequenceNumber?: number }): DashboardEvent {
    const fullEvent: DashboardEvent = {
      ...event,
      sequenceNumber: event.sequenceNumber ?? ++this.seq,
    };
    this.history.push(fullEvent);

    // Notify specific handlers
    this.handlers.get(fullEvent.type)?.forEach((h) => h(fullEvent));
    // Notify wildcard handlers
    this.handlers.get('*')?.forEach((h) => h(fullEvent));

    return fullEvent;
  }

  getHistory(): ReadonlyArray<DashboardEvent> {
    return this.history;
  }

  replay(handler: EventHandler): void {
    for (const event of this.history) {
      handler(event);
    }
  }

  clear(): void {
    this.history = [];
    this.seq = 0;
  }
}
