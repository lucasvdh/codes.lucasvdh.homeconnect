import type { EventSpec } from "./appliance-device";

const ignore: EventSpec = { ignore: true };

// Everyday notifications any appliance can send. Unmapped events count as a problem, so these
// are listed for every driver; program_finished already fires from the operation state.
export const COMMON_EVENTS: Record<string, EventSpec> = {
  "BSH.Common.Event.ProgramFinished": ignore,
  "BSH.Common.Event.ProgramAborted": ignore,
  "BSH.Common.Event.AlarmClockElapsed": ignore,
  "BSH.Common.Event.SoftwareDownloadAvailable": ignore,
  "BSH.Common.Event.SoftwareUpdateSuccessful": ignore,
  "BSH.Common.Event.DemoModeRunning": ignore,
  "BSH.Common.Event.ConnectLocalWiFi": ignore,
  "BSH.Common.Event.CustomerServiceRequest": ignore,
  "BSH.Common.Event.ConfirmPermanentRemoteStart": ignore,
  "BSH.Common.Event.HomeConnectApplianceDataMissing": ignore,
  "BSH.Common.Event.Favorite.001.ExternalTrigger": ignore,
  "BSH.Common.Event.Favorite.002.ExternalTrigger": ignore,
};

export function withCommonEvents(driverEvents: Record<string, EventSpec>): Record<string, EventSpec> {
  return { ...COMMON_EVENTS, ...driverEvents };
}
