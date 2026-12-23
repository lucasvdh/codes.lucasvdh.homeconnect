// A tile write is reported by Homey and again by the appliance; fire for one of them.
export class ChangeTracker {
  private readonly last = new Map<string, unknown>();

  isNew(capability: string, value: unknown): boolean {
    if (this.last.get(capability) === value) return false;
    this.last.set(capability, value);
    return true;
  }
}

// Boolean tokens need a real boolean; enum values go out as text.
export function changeToken(value: unknown): boolean | string {
  return typeof value === "boolean" ? value : String(value);
}
