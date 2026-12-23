import { FeatureDescriptor } from "./types";

export type Decoder = (v: unknown, feature?: FeatureDescriptor) => unknown;
export type Encoder = (v: unknown, feature?: FeatureDescriptor) => unknown;

export const passthrough: Decoder = (v) => v;

/** "BSH.Common.EnumType.OperationState.Run" -> "Run"; passthrough otherwise. */
export const decodeLastSegment: Decoder = (v) =>
  typeof v === "string" && v.includes(".") ? v.split(".").pop() : v;

// "h:mm" like the appliance display. A string, because a number can't be a status indicator.
export function formatMinutes(minutes: unknown): string | null {
  if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes < 0) return null;
  const total = Math.round(minutes);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export const decodeBool: Decoder = (v) => v === true || v === "true" || v === 1 || v === "1";

// "600Watt" -> "600 W"; "Max" has no wattage.
export const decodeMicrowavePower: Decoder = (v) => {
  if (v === "Max") return v;
  const watts = typeof v === "string" ? /^(\d+)Watt$/.exec(v) : null;
  return watts ? `${watts[1]} W` : null;
};

export const decodeSecondsToMinutes: Decoder = (v) => {
  if (v == null) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.round(n / 60) : v;
};

export const decodeNumber: Decoder = (v) => {
  if (v == null) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : v;
};

// "...SpinSpeed.RPM1200" -> 1200, "GC40" -> 40.
// "Off" / "Cold" -> null, shown as "-" rather than a misleading 0.
export const decodeEnumToNumber: Decoder = (v) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const segment = v.includes(".") ? v.slice(v.lastIndexOf(".") + 1) : v;
  const digits = segment.match(/\d+/);
  if (digits) return Number(digits[0]);
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// Already 0-100 (IDDF refCID 11 / refDID A0), so no scaling (#9).
export const decodePercent: Decoder = (v) => {
  if (v == null) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : v;
};

export const encodeBool: Encoder = (v) => v === true;

export const encodeNumber: Encoder = (v) => (typeof v === "number" ? v : Number(v));

export const encodeMinutesToSeconds: Encoder = (v) =>
  typeof v === "number" ? Math.round(v * 60) : v;

export const encodeEnumIndex: Encoder = (v, feature) => {
  if (!feature?.values) return null;
  const target = String(v);
  for (const [num, name] of Object.entries(feature.values)) {
    if (name === target || (typeof name === "string" && name.endsWith(`.${target}`))) {
      return Number(num);
    }
  }
  return null;
};

/** PowerState: boolean <-> enum index ("On" / "Off" or "Standby"). */
export const encodePowerState: Encoder = (v, feature) => {
  if (!feature?.values) return null;
  if (v === true) {
    for (const [num, name] of Object.entries(feature.values)) {
      if (name === "On" || (typeof name === "string" && name.endsWith(".On"))) {
        return Number(num);
      }
    }
  } else {
    for (const candidate of ["Standby", "Off"]) {
      for (const [num, name] of Object.entries(feature.values)) {
        if (
          name === candidate ||
          (typeof name === "string" && name.endsWith(`.${candidate}`))
        ) {
          return Number(num);
        }
      }
    }
  }
  return null;
};

export const decodePowerState: Decoder = (v) =>
  v === "On" || v === 2 || v === "BSH.Common.EnumType.PowerState.On";

// Door enums end in Open or Closed; anything else is unknown rather than closed.
export const decodeDoorOpen: Decoder = (v) => {
  const state = decodeLastSegment(v);
  if (state === "Open") return true;
  if (state === "Closed") return false;
  return null;
};
