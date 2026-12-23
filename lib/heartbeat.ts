import WebSocket from "ws";

const DEFAULT_INTERVAL_MS = 20_000;
const HANDSHAKE_INTERVALS = 2;

export interface HeartbeatOptions {
  intervalMs?: number;
  /** Whether the Home Connect handshake is done. */
  isReady: () => boolean;
  /** Called just before the socket is terminated. */
  onDead: (reason: string) => void;
}

// An appliance that drops off the Wi-Fi sends no close, so the socket would look open forever.
export class Heartbeat {
  private readonly timer: NodeJS.Timeout;
  private heard = false;
  private intervals = 0;

  constructor(
    private readonly ws: WebSocket,
    private readonly options: HeartbeatOptions,
  ) {
    const markAlive = (): void => {
      this.heard = true;
    };
    for (const event of ["open", "message", "ping", "pong"]) ws.on(event, markAlive);
    this.timer = setInterval(() => this.check(), options.intervalMs ?? DEFAULT_INTERVAL_MS);
  }

  stop(): void {
    clearInterval(this.timer);
  }

  private check(): void {
    this.intervals++;
    if (!this.heard) {
      this.declareDead("connection timed out: no sign of life from the appliance");
    } else if (!this.options.isReady() && this.intervals >= HANDSHAKE_INTERVALS) {
      this.declareDead("handshake timed out");
    } else {
      this.heard = false;
      if (this.ws.readyState === WebSocket.OPEN) this.ws.ping();
    }
  }

  private declareDead(reason: string): void {
    this.stop();
    this.options.onDead(reason);
    this.ws.terminate();
  }
}
