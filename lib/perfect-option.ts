export type Perfect = "SpeedPerfect" | "EcoPerfect";

const VARIO_PERFECT = "homeconnect_vario_perfect";
const OWN_CAPABILITY: Record<Perfect, string> = {
  SpeedPerfect: "homeconnect_speed_perfect",
  EcoPerfect: "homeconnect_eco_perfect",
};

interface WasherOptions {
  has: (capability: string) => boolean;
  varioPerfect: unknown;
}

// Some washers have a switch per option, others one VarioPerfect choice. Null: nothing to change.
export function perfectWrite(
  option: Perfect,
  enabled: boolean,
  washer: WasherOptions,
): { capability: string; value: boolean | string } | null {
  const own = OWN_CAPABILITY[option];
  if (washer.has(own) || !washer.has(VARIO_PERFECT)) return { capability: own, value: enabled };
  if (enabled) return { capability: VARIO_PERFECT, value: option };
  return washer.varioPerfect === option ? { capability: VARIO_PERFECT, value: "Off" } : null;
}
