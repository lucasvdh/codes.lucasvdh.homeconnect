import { DeviceConfig, FeatureDescriptor } from "./types";

const OPERATION_STATES = {
  "0": "Inactive",
  "1": "Ready",
  "2": "DelayedStart",
  "3": "Run",
  "4": "Pause",
  "5": "ActionRequired",
  "6": "Finished",
  "7": "Error",
  "8": "Aborting",
};

const SWITCHES_TO_STANDBY = new Set(["Oven", "CoffeeMaker"]);

function standardValues(featureName: string, applianceType: string): Record<string, string> | null {
  if (featureName === "BSH.Common.Status.OperationState") return OPERATION_STATES;
  if (featureName === "BSH.Common.Setting.PowerState") {
    return SWITCHES_TO_STANDBY.has(applianceType)
      ? { "2": "On", "3": "Standby" }
      : { "1": "Off", "2": "On" };
  }
  return null;
}

// Some appliances come without names for these (#56); the numbers are the same on every appliance.
export function withStandardEnums(config: DeviceConfig): DeviceConfig {
  const features: Record<string, FeatureDescriptor> = { ...config.features };
  for (const [uid, feature] of Object.entries(features)) {
    if (feature.values) continue;
    const values = standardValues(feature.name, config.description?.type ?? "");
    if (values) features[uid] = { ...feature, values };
  }
  return { ...config, features };
}
