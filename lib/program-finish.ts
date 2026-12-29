const ACTIVE_STATES = new Set(["Run", "Pause", "ActionRequired"]);

// A dryer stays in "Run" while it guards against wrinkles, up to two hours after drying (#71).
const FINISH_EVENTS = new Set([
  "BSH.Common.Event.ProgramFinished",
  "LaundryCare.Dryer.Event.DryingProcessFinished",
]);

export function isFinishEvent(featureName: string): boolean {
  return FINISH_EVENTS.has(featureName);
}

// Appliances report the end as an event, as the state "Finished" or as both; each run counts once.
export class ProgramFinishTracker {
  private state: string | null = null;
  private finished = false;

  /** Returns whether this state is news of a finished program. */
  onState(state: string): boolean {
    const wasActive = this.isActive();
    const wasReported = wasActive && this.finished;
    this.state = state;
    if (this.isActive()) {
      if (!wasActive) this.finished = false;
      return false;
    }
    this.finished = state === "Finished";
    return this.finished && !wasReported;
  }

  /** Returns whether this event is news of a finished program. */
  onFinishEvent(): boolean {
    if (!this.isActive() || this.finished) return false;
    this.finished = true;
    return true;
  }

  isFinished(): boolean {
    return this.finished;
  }

  hasState(): boolean {
    return this.state != null;
  }

  private isActive(): boolean {
    return this.state != null && ACTIVE_STATES.has(this.state);
  }
}
