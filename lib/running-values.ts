// An idle appliance still sends stale values for these; applying them fights
// reconcileDerivedState() and makes the tiles flicker.
const RUNNING_ONLY_FEATURES = new Set([
  "BSH.Common.Option.RemainingProgramTime",
  "BSH.Common.Option.ElapsedProgramTime",
  "BSH.Common.Option.StartInRelative",
  "BSH.Common.Option.ProgramProgress",
  "Dishcare.Dishwasher.Status.ProgramPhase",
]);

const STATE_FEATURES = new Set(["BSH.Common.Setting.PowerState", "BSH.Common.Status.OperationState"]);

export function isRunningOnly(featureName: string): boolean {
  return RUNNING_ONLY_FEATURES.has(featureName);
}

// So a start reported together with its progress isn't judged by the old state.
export function stateFirst(values: Record<string, unknown>): Array<[string, unknown]> {
  const entries = Object.entries(values);
  return [
    ...entries.filter(([name]) => STATE_FEATURES.has(name)),
    ...entries.filter(([name]) => !STATE_FEATURES.has(name)),
  ];
}
