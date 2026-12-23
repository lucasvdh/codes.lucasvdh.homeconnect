import { FeatureDescriptor } from "./types";

export const VENTING_LEVEL = "Cooking.Common.Option.Hood.VentingLevel";
export const INTENSIVE_LEVEL = "Cooking.Common.Option.Hood.IntensiveLevel";
const BOOST = "Cooking.Common.Option.Hood.Boost";

type Options = Record<string, unknown>;

// The Home Connect app sends every speed option with each change, the unused ones off. Some hoods
// refuse a start without them, others refuse an option their Venting program lacks.
export function ventingAttempts(
  chosen: Options,
  findFeature: (name: string) => FeatureDescriptor | undefined,
): Options[] {
  const complete: Options = {};
  if (findFeature(BOOST)) complete[BOOST] = false;
  for (const name of [INTENSIVE_LEVEL, VENTING_LEVEL]) {
    const off = findFeature(name)?.values?.["0"];
    if (off) complete[name] = off;
  }
  Object.assign(complete, chosen);
  const isSame = Object.keys(complete).length === Object.keys(chosen).length;
  return isSame ? [chosen] : [complete, chosen];
}
