import { Decoder, Encoder, decodeBool, decodeLastSegment, encodeBool, encodeEnumIndex } from "./codecs";

interface AliasedRow {
  capability: string;
  decode: Decoder;
  encode?: Encoder;
}

const speedPerfect: AliasedRow = {
  capability: "homeconnect_speed_perfect",
  decode: decodeBool,
  encode: encodeBool,
};

const dryingTarget: AliasedRow = {
  capability: "homeconnect_drying_target",
  decode: decodeLastSegment,
  encode: encodeEnumIndex,
};

const idos = (dispenser: 1 | 2): AliasedRow => ({
  capability: `homeconnect_idos${dispenser}_active`,
  decode: decodeBool,
  encode: encodeBool,
});

// Features that appliances spell in more than one way; each spelling is a CAPABILITY_MAP row.
export const ALIASED_ROWS: Record<string, AliasedRow> = {
  "LaundryCare.Washer.Option.IDos1.Active": idos(1),
  "LaundryCare.Washer.Option.IDos1Active": idos(1),
  "LaundryCare.Washer.Option.IDos2.Active": idos(2),
  "LaundryCare.Washer.Option.IDos2Active": idos(2),
  "LaundryCare.Washer.Option.SpeedPerfect": speedPerfect,
  "LaundryCare.Common.Option.SpeedPerfect": speedPerfect,
  "LaundryCare.Dryer.Option.DryingTarget": dryingTarget,
  "LaundryCare.WasherDryer.Option.DryingTarget": dryingTarget,
  "Cooking.Oven.Status.Cavity.001.MeatprobePlugged": {
    capability: "homeconnect_meat_probe_plugged",
    decode: decodeBool,
  },
  "Cooking.Oven.Status.MeatprobePlugged": {
    capability: "homeconnect_meat_probe_plugged",
    decode: decodeBool,
  },
};
