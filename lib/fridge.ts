import { decodeDoorOpen } from "./codecs";
import { FeatureDescriptor } from "./types";

export const FRIDGE_TYPES = new Set(["FridgeFreezer", "Refrigerator", "Freezer"]);

export type Compartment = "fridge" | "freezer";

export function deviceClassFor(type: string | undefined): string {
  if (type === "Refrigerator") return "fridge";
  if (type === "Freezer") return "freezer";
  return "fridge_and_freezer";
}

// Older appliances use Refrigeration.FridgeFreezer.*, newer ones Refrigeration.Common.*.
export const DOOR_FEATURES: Record<string, Compartment> = {
  "Refrigeration.FridgeFreezer.Status.DoorRefrigerator": "fridge",
  "Refrigeration.Common.Status.Door.Refrigerator": "fridge",
  "Refrigeration.FridgeFreezer.Status.DoorFreezer": "freezer",
  "Refrigeration.Common.Status.Door.Freezer": "freezer",
};

export const SETPOINT_FEATURES: Record<string, Compartment> = {
  "Refrigeration.FridgeFreezer.Setting.SetpointTemperatureRefrigerator": "fridge",
  "Refrigeration.Common.Setting.Refrigerator.SetpointTemperature": "fridge",
  "Refrigeration.FridgeFreezer.Setting.SetpointTemperatureFreezer": "freezer",
  "Refrigeration.Common.Setting.Freezer.SetpointTemperature": "freezer",
};

export interface DoorChange {
  compartment: Compartment;
  open: boolean;
}

// Updates `doors` in place. A first reading is not a change, so a reconnect doesn't fire triggers.
export function doorChanges(values: Record<string, unknown>, doors: Map<Compartment, boolean>): DoorChange[] {
  const changes: DoorChange[] = [];
  for (const [name, raw] of Object.entries(values)) {
    const compartment = DOOR_FEATURES[name];
    if (!compartment) continue;
    const open = decodeDoorOpen(raw);
    if (typeof open !== "boolean") continue;
    const previous = doors.get(compartment);
    doors.set(compartment, open);
    if (previous === undefined || previous === open) continue;
    changes.push({ compartment, open });
  }
  return changes;
}

export interface SetpointRange {
  min: number;
  max: number;
  step: number;
}

export function setpointRange(feature: FeatureDescriptor | undefined): SetpointRange | null {
  const min = Number(feature?.min);
  const max = Number(feature?.max);
  if (feature?.min == null || feature?.max == null || !Number.isFinite(min) || !Number.isFinite(max) || min >= max) {
    return null;
  }
  const step = Number(feature.stepSize);
  return { min, max, step: Number.isFinite(step) && step > 0 ? step : 1 };
}

// Must stay in step with COMPARTMENTS in tools/generate-drivers.mjs.
export const COMPARTMENT_TITLES: Record<Compartment, Record<"en" | "nl" | "de", string>> = {
  fridge: { en: "Fridge", nl: "Koelkast", de: "Kühlschrank" },
  freezer: { en: "Freezer", nl: "Vriezer", de: "Gefrierschrank" },
};
