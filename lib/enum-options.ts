import { FeatureDescriptor } from "./types";

export interface EnumOption {
  id: string;
  title: unknown;
}

/** The options this appliance has, or all of them when it doesn't say. */
export function supportedOptions(all: EnumOption[], feature?: FeatureDescriptor): EnumOption[] {
  const members = Object.values(feature?.values ?? {}).map((name) => name.split(".").pop());
  const supported = all.filter(({ id }) => members.includes(id));
  return supported.length > 0 ? supported : all;
}
