export interface CapabilitySyncPlan {
  add: string[];
  remove: string[];
}

// Several feature names can map to one capability, so it is usable when any of them is present.
export function planCapabilitySync(
  capabilityByFeature: Record<string, string>,
  presentFeatures: ReadonlySet<string>,
  declared: ReadonlySet<string>,
  current: ReadonlySet<string>,
): CapabilitySyncPlan {
  const usable = new Set<string>();
  for (const [featureName, capability] of Object.entries(capabilityByFeature)) {
    if (presentFeatures.has(featureName)) usable.add(capability);
  }

  const plan: CapabilitySyncPlan = { add: [], remove: [] };
  for (const capability of new Set(Object.values(capabilityByFeature))) {
    if (!declared.has(capability)) continue;
    if (usable.has(capability) && !current.has(capability)) plan.add.push(capability);
    else if (!usable.has(capability) && current.has(capability)) plan.remove.push(capability);
  }
  return plan;
}
