// The app acknowledges every event, which makes some appliances clear it at once.
const ACKNOWLEDGE_WINDOW_MS = 10_000;

/** Event name -> when it was raised. */
export type OpenEvents = Record<string, number>;

export class OpenMaintenance {
  private readonly open: Map<string, number>;

  constructor(stored: OpenEvents = {}) {
    this.open = new Map(Object.entries(stored));
  }

  has(event: string): boolean {
    return this.open.has(event);
  }

  raise(event: string, now: number): void {
    this.open.set(event, now);
  }

  /** Returns whether the maintenance was carried out, as opposed to only acknowledged. */
  clear(event: string, now: number): boolean {
    const raisedAt = this.open.get(event);
    if (raisedAt == null) return false;
    this.open.delete(event);
    return now - raisedAt >= ACKNOWLEDGE_WINDOW_MS;
  }

  toStore(): OpenEvents {
    return Object.fromEntries(this.open);
  }
}
