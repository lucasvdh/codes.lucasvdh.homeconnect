"use strict";

export interface ConsumptionCounter {
  capability: string;
  /** Appliance units per capability unit: energy arrives in Wh, water in mL. */
  divisor: number;
  /** A lifetime total, which Homey Energy must never see go down. */
  cumulative: boolean;
}

// Not in CAPABILITY_MAP: many appliances list a counter they never report, so the capability is
// only added with the first real reading.
export const CONSUMPTION_COUNTERS: Record<string, ConsumptionCounter> = {
  "BSH.Common.Status.Program.All.Energy.Consumed": {
    capability: "meter_power",
    divisor: 1000,
    cumulative: true,
  },
  "BSH.Common.Status.Program.All.Water.Consumed": {
    capability: "meter_water",
    divisor: 1_000_000,
    cumulative: true,
  },
  "BSH.Common.Status.Program.Last.Energy.Consumed": {
    capability: "homeconnect_last_program_energy",
    divisor: 1000,
    cumulative: false,
  },
  "BSH.Common.Status.Program.Last.Water.Consumed": {
    capability: "homeconnect_last_program_water",
    divisor: 1000,
    cumulative: false,
  },
};

/** The value to store, or null to keep what is there. `current` is null before the first reading. */
export function nextConsumptionValue(
  counter: ConsumptionCounter,
  raw: unknown,
  current: unknown,
): number | null {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) return null;
  const value = raw / counter.divisor;
  if (typeof current !== "number") return value > 0 ? value : null;
  if (value === current || (counter.cumulative && value < current)) return null;
  return value;
}
