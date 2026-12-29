import type { EventSpec, EventTriggerSpec } from "./appliance-device";

// Anything an appliance sends that is in neither its driver's map nor COMMON_EVENTS counts as a problem.

const ignore: EventSpec = { ignore: true };
const ignored = (prefix: string, names: string[]): Record<string, EventSpec> =>
  Object.fromEntries(names.map((name) => [`${prefix}${name}`, ignore]));

// App-wide maintenance card only, without a device card.
const maintenance: EventSpec = { alert: "maintenance" };
const maintenanceOnly = (prefix: string, names: string[]): Record<string, EventSpec> =>
  Object.fromEntries(names.map((name) => [`${prefix}${name}`, maintenance]));

const withToken = (
  triggerKey: string,
  token: string,
  value: string,
  alert?: EventTriggerSpec["alert"],
): EventTriggerSpec => ({ triggerKey, alert, tokens: () => ({ [token]: value }) });

const softwareUpdate: EventTriggerSpec = { triggerKey: "softwareUpdateAvailable" };
const aquaStop: EventTriggerSpec = { triggerKey: "aquaStopOccurred", alert: "problem" };
const lowWaterPressure: EventTriggerSpec = { triggerKey: "lowWaterPressure", alert: "problem" };

function carbonFilterEvents(prefix: string, nearly: string, full: string, filter: string) {
  return {
    [`${prefix}${nearly}`]: withToken("carbonFilterNearlySaturated", "filter", filter, "maintenance"),
    [`${prefix}${full}`]: withToken("carbonFilterSaturated", "filter", filter, "maintenance"),
  };
}

// Most ovens put Cavity.001 in the name; some (e.g. Siemens HS658GXS) leave it out.
function ovenEvents(prefix: string): Record<string, EventSpec> {
  const preheat: EventTriggerSpec = {
    triggerKey: "preheatFinished",
    tokens: (name) => ({ mode: name.includes("FastPreheat") ? "fast" : "regular" }),
  };
  const probe = (kind: string) => withToken("meatProbeAttention", "kind", kind);
  const door = (kind: string) => withToken("doorAttention", "kind", kind);
  const water = (kind: string) => withToken("waterContainerAttention", "kind", kind, "maintenance");
  const descaling: EventTriggerSpec = { triggerKey: "descalingRequired", alert: "maintenance" };
  const events: Record<string, EventSpec> = {
    PreheatFinished: preheat,
    FastPreheatFinished: preheat,
    RegularPreheatFinished: preheat,
    AlarmClockElapsed: { triggerKey: "alarmClockElapsed" },
    MeatprobeTemperatureReached: { triggerKey: "meatProbeTempReached" },
    MeatprobeNecessary: probe("necessary"),
    MaxMeatprobeTemperatureExceeded: probe("max_exceeded"),
    UnplugMeatprobe: probe("unplug"),
    MeatprobeContinueCooking: probe("continue_cooking"),
    MeatprobeIncompatibleOperation: probe("incompatible"),
    InsertFoodNow: withToken("insertFood", "when", "now"),
    InsertFoodLater: withToken("insertFood", "when", "later"),
    TurnFoodNow: withToken("turnFood", "when", "now"),
    TurnFoodNowMeatprobe: withToken("turnFood", "when", "now"),
    TurnJointNow: withToken("turnFood", "when", "now"),
    TurnNowRemoveDefrostedParts: withToken("turnFood", "when", "now"),
    TurnFoodLater: withToken("turnFood", "when", "later"),
    OpenDoor: door("open"),
    CloseDoor: door("close"),
    LeaveDoorOpen: door("leave_open"),
    OpenDoorInfrequently: door("open_infrequently"),
    CavityTemperatureTooHigh: { triggerKey: "cavityTempTooHigh", alert: "problem" },
    OperatingTimeLimitReached: { triggerKey: "operatingTimeLimitReached", alert: "problem" },
    SubsequentCookingRequest: { triggerKey: "subsequentCookingRequest" },
    EasyClean: { triggerKey: "easyCleanRequired", alert: "maintenance" },
    PyrolysisRemoveTank: { triggerKey: "pyrolysisRemoveTank" },
    OvenLockWhileCoolingDown: { triggerKey: "coolingLockActive" },
    DescaleBeforeSteam: descaling,
    DescalingReminder: descaling,
    DescalingRequest: descaling,
    FillWaterContainer: water("fill"),
    WaterContainerEmpty: water("fill"),
    WaterContainerNearlyEmpty: water("nearly_empty"),
    // Comes after every steam program, so no maintenance alert.
    EmptyWaterContainer: withToken("waterContainerAttention", "kind", "empty"),
    InsertWaterContainer: water("insert"),
  };
  return {
    ...Object.fromEntries(Object.entries(events).map(([name, spec]) => [`${prefix}${name}`, spec])),
    ...maintenanceOnly(prefix, ["ForceFlushing", "ForceFlushingPureSteam", "ForceDraining", "EcolysisRequired"]),
    ...ignored(prefix, [
      "AfterPyrolysisCleaning",
      "ApplySteamShot",
      "BakingTrayHintDeactivated",
      "CavityHeatup",
      "CavityTemperatureTooHighInfo",
      "ClockPermanentOn",
      "CloseFrontPanel",
      "CutNow",
      "CutOpenLater",
      "DescalingCompleted",
      "DryCompartment",
      "EstimationTimedOut",
      "IsNotShownAgain",
      "MicrowaveBakingTrayHint",
      "PrepareDescaling",
      "PrepareDescalingPureSteam",
      "PrepareDrying",
      "ProgramAborted",
      "ProgramFinished",
      "PyroRemoveAccessory",
      "RinseWaterTank",
      "StirLater",
      "StirNow",
      "ToColdForSteamBoost",
      "UserInteractionRequired",
      "WipeOutCavity",
      "WipeOutCavityEasyClean",
    ]),
  };
}

const oven: Record<string, EventSpec> = {
  ...ovenEvents("Cooking.Oven.Event."),
  ...ovenEvents("Cooking.Oven.Event.Cavity.001."),
  // Ovens without Cavity.001 use the shared name for their kitchen timer.
  "BSH.Common.Event.AlarmClockElapsed": { triggerKey: "alarmClockElapsed" },
  "BSH.Common.Event.AquaStopOccured": aquaStop,
  "BSH.Common.Event.LowWaterPressure": lowWaterPressure,
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

const hood: Record<string, EventSpec> = {
  "Cooking.Common.Event.Hood.GreaseFilterMaxSaturationNearlyReached": {
    triggerKey: "greaseFilterNearlySaturated",
    alert: "maintenance",
  },
  "Cooking.Common.Event.Hood.GreaseFilterMaxSaturationReached": {
    triggerKey: "greaseFilterSaturated",
    alert: "maintenance",
  },
  ...carbonFilterEvents(
    "Cooking.Common.Event.Hood.",
    "CarbonFilterMaxSaturationNearlyReached",
    "CarbonFilterMaxSaturationReached",
    "standard",
  ),
  ...carbonFilterEvents(
    "Cooking.Common.Event.Hood.",
    "RegenerativeCarbonFilterMaxSaturationNearlyReached",
    "RegenerativeCarbonFilterMaxSaturationReached",
    "regenerative",
  ),
  ...carbonFilterEvents(
    "Cooking.Common.Event.Hood.",
    "RegenerativeCarbonFilterLifeTimeNearlyExceeded",
    "RegenerativeCarbonFilterLifeTimeExceeded",
    "regenerative",
  ),
  ...carbonFilterEvents(
    "Cooking.Hood.Event.",
    "LongLifeCarbonFilterSaturationNearlyReached",
    "LongLifeCarbonFilterSaturationReached",
    "long_life",
  ),
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

const hob: Record<string, EventSpec> = {
  "Cooking.Common.Event.ApplianceOverheated": { triggerKey: "overheated", alert: "problem" },
  "Cooking.Hob.Event.Error.OperatingTimeLimitReached": {
    triggerKey: "operatingTimeLimitReached",
    alert: "problem",
  },
  "Cooking.Common.Event.PreheatFinished": { triggerKey: "preheatFinished" },
  // Hobs with a built-in extractor.
  ...carbonFilterEvents(
    "Cooking.Hob.Event.",
    "CarbonFilterMaxSaturationNearlyReached",
    "CarbonFilterMaxSaturationReached",
    "standard",
  ),
  "Cooking.Hob.Event.CookingSensorBatteryEmpty": maintenance,
  ...ignored("Cooking.Hob.Event.", [
    "CookingSensorDetected",
    "CookingSensorPairingSuccessful",
    "CookingSensorRequired",
    "Error.MaxNumberBLEGadgets",
    "Error.BLEGadgetNeedsPairing",
  ]),
  "Cooking.Common.Event.ConfirmActionAtAppliance": ignore,
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

const warmingdrawer: Record<string, EventSpec> = {
  "Cooking.Common.Event.PreheatFinished": { triggerKey: "preheatFinished" },
  "Cooking.Oven.Event.OperatingTimeLimitReached": {
    triggerKey: "operatingTimeLimitReached",
    alert: "problem",
  },
  "Cooking.Oven.Event.CavityHeatup": ignore,
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

const idosLow = (dispenser: string) => withToken("idosLow", "dispenser", dispenser, "maintenance");

const washer: Record<string, EventSpec> = {
  "LaundryCare.Washer.Event.IDos1FillLevelPoor": idosLow("1"),
  "LaundryCare.Washer.Event.IDos2FillLevelPoor": idosLow("2"),
  "LaundryCare.Washer.Event.DrumCleanReminder": { triggerKey: "drumCleanReminder", alert: "maintenance" },
  ...ignored("LaundryCare.Washer.Event.", [
    "IDos.IDosOpenTray",
    "ReleaseRinseHoldPending",
    "Soak.PauseEntered",
    "Soak.PauseLeft",
  ]),
  ...ignored("LaundryCare.Common.Event.", ["DelayedShutdown", "DelayedShutdownCanceled", "FoamDetection"]),
  "BSH.Common.Event.AquaStopOccured": aquaStop,
  "BSH.Common.Event.LowWaterPressure": lowWaterPressure,
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

const lintFilter: EventTriggerSpec = { triggerKey: "lintFilterFull", alert: "maintenance" };

const dryerCare: EventTriggerSpec = { triggerKey: "machineCareReminder", alert: "maintenance" };

const dryer: Record<string, EventSpec> = {
  "LaundryCare.Dryer.Event.LintFilterFull": lintFilter,
  "LaundryCare.Dryer.Event.DryerSelfCleaning.CleanLintFilter": lintFilter,
  "LaundryCare.Dryer.Event.EasyClean.Filter.RemindCleaning": lintFilter,
  "LaundryCare.Dryer.Event.CondensateContainerFull": {
    triggerKey: "condensateContainerFull",
    alert: "maintenance",
  },
  "LaundryCare.Dryer.Event.DryerSelfCleaning.CleanSelfCleaningModule": dryerCare,
  "LaundryCare.Dryer.Event.Maintenance.Remind": dryerCare,
  ...maintenanceOnly("LaundryCare.Dryer.Event.", ["RefresherContainerEmpty"]),
  ...ignored("LaundryCare.Dryer.Event.", [
    "ConnectedDry.DontDry",
    "ConnectedDry.DontDrySilk",
    "ConnectedDry.LaundryTooMoist",
    "ConnectedDry.NoDryingProgram",
    "ConnectedDry.SingleDryLargeItems",
    "ConnectedDry.UseBasket",
    "ConnectedDry.WasherTooLoaded",
    "CoolDownPhaseRunning",
    "DryingProcessFinished",
    // Steps within the appliance's own maintenance program.
    "Maintenance.DepthFillAgent",
    "Maintenance.DepthFillWater",
    "Maintenance.DrainSet",
    "Maintenance.QuickFillWater",
    "ProgramFeedback.CupboardDry.Request",
    "ProgramFeedback.CupboardDryPlus.Request",
    "ProgramFeedback.IronDry.Request",
  ]),
  ...ignored("LaundryCare.Common.Event.", ["DelayedShutdown", "DelayedShutdownCanceled"]),
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

const saltLow = (severity: string) => withToken("saltLow", "severity", severity, "maintenance");
const rinseAidLow = (severity: string) => withToken("rinseAidLow", "severity", severity, "maintenance");
const drainingIssue = (kind: string) => withToken("drainingIssue", "kind", kind, "problem");
const filterCheck: EventTriggerSpec = { triggerKey: "filterCheckRequired", alert: "maintenance" };
const machineCare: EventTriggerSpec = { triggerKey: "machineCareReminder", alert: "maintenance" };

const dishwasher: Record<string, EventSpec> = {
  "Dishcare.Dishwasher.Event.SaltLack": saltLow("empty"),
  "Dishcare.Dishwasher.Event.SaltNearlyEmpty": saltLow("nearly_empty"),
  "Dishcare.Dishwasher.Event.ProgramBlockedSaltLack": saltLow("empty"),
  "Dishcare.Dishwasher.Event.RinseAidLack": rinseAidLow("empty"),
  "Dishcare.Dishwasher.Event.RinseAidNearlyEmpty": rinseAidLow("nearly_empty"),
  "Dishcare.Dishwasher.Event.CheckFilterSystem": filterCheck,
  "Dishcare.Dishwasher.Event.SmartFilterCleaningReminder": filterCheck,
  "Dishcare.Dishwasher.Event.MachineCareReminder": machineCare,
  "Dishcare.Dishwasher.Event.MachineCareAndFilterCleaningReminder": machineCare,
  "Dishcare.Dishwasher.Event.MachineCareAndLowMaintenanceFilterCleaningReminder": machineCare,
  "Dishcare.Dishwasher.Event.DrainingNotPossible": drainingIssue("draining_not_possible"),
  "Dishcare.Dishwasher.Event.DrainPumpBlocked": drainingIssue("pump_blocked"),
  "Dishcare.Dishwasher.Event.LowVoltage": { triggerKey: "lowVoltage", alert: "problem" },
  "Dishcare.Dishwasher.Event.WaterheaterCalcified": {
    triggerKey: "waterHeaterCalcified",
    alert: "maintenance",
  },
  "Dishcare.Dishwasher.Event.InternalError": { triggerKey: "internalError", alert: "problem" },
  "Dishcare.Dishwasher.Event.ProgramFinishedSanitized": ignore,
  ...ignored("Dishcare.Dishwasher.Event.LearningDishwasher.Feedback.", [
    "NotPossible.BottleWashEnabledLastProgramRun",
    "NotPossible.CLSModeEnabledLastProgramRun",
    "NotPossible.LastProgramRunNotFinishedSuccessfully",
    "NotPossible.PretreatmentEnabledLastProgramRun",
    "NotPossible.SpeedModeEnabledLastProgramRun",
    "Requested",
    "RequestedStillSatisfied",
    "WillNotBePossible.BottleWashEnabled",
    "WillNotBePossible.CLSModeEnabled",
    "WillNotBePossible.PretreatmentEnabled",
    "WillNotBePossible.SpeedModeEnabled",
  ]),
  "BSH.Common.Event.AquaStopOccured": aquaStop,
  "BSH.Common.Event.LowWaterPressure": lowWaterPressure,
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

const COFFEE = "ConsumerProducts.CoffeeMaker.Event.";

const COFFEE_REMINDERS = [
  "DescalingIn20Cups",
  "DescalingIn15Cups",
  "DescalingIn10Cups",
  "DescalingIn5Cups",
  "DeviceShouldBeDescaled",
  "DeviceDescalingOverdue",
  "DeviceDescalingBlockage",
  "DeviceShouldBeCleaned",
  "DeviceCleaningOverdue",
  "CalcNCleanIn20Cups",
  "CalcNCleanIn15Cups",
  "CalcNCleanIn10Cups",
  "CalcNCleanIn5Cups",
  "DeviceShouldBeCalcNCleaned",
  "DeviceCalcNCleanOverdue",
  "DeviceCalcNCleanBlockage",
  "CleanBrewingUnit",
  "CleanBrewingUnitManually",
  "CleanMilkTank",
  "SpecialRinsing",
];

const numbered = (name: string, count: number): string[] =>
  Array.from({ length: count }, (_, i) => `${name}${i + 1}`);

const coffeemaker: Record<string, EventSpec> = {
  [`${COFFEE}BeanContainerEmpty`]: { triggerKey: "beanContainerEmpty", alert: "maintenance" },
  [`${COFFEE}WaterTankEmpty`]: { triggerKey: "waterTankEmpty", alert: "maintenance" },
  [`${COFFEE}DripTrayFull`]: { triggerKey: "dripTrayFull", alert: "maintenance" },
  [`${COFFEE}KeepMilkTankCool`]: { triggerKey: "keepMilkTankCool" },
  ...Object.fromEntries(
    COFFEE_REMINDERS.map((name) => [
      `${COFFEE}${name}`,
      withToken("maintenanceRequired", "reminder", name, "maintenance"),
    ]),
  ),
  ...maintenanceOnly(COFFEE, [
    "BeanContainerNearlyEmpty",
    "DripTrayOverFull",
    "DripTrayTooFullForThisKindOfBeverage",
    "NotEnoughPomaceCapacityForThisKindOfBeverage",
    "NotEnoughWaterForThisKindOfBeverage",
    "PomaceCaveFull",
    "WaterCriticallyEmpty",
    "WaterFilterShouldBeChanged",
    "WaterTankNearlyEmpty",
  ]),
  // Prompts and steps the user walks through at the machine; faults are left unmapped.
  ...ignored(COFFEE, [
    "AdjustGrindSetting",
    "ApplianceSwitchesOff",
    "BUCoverIsMissing",
    "BeanContainerIsNotPresent",
    "BeanContainerNotFullyInserted",
    "BrewingUnitCleaningSuccessfully",
    "BrewingUnitIsMissing",
    "CalcNCleanSuccessfully",
    ...numbered("CleanBrewingUnitStep", 13),
    "CleanFillWaterTank",
    ...numbered("CleanOutletStep", 7),
    "CleanOutletSuccessfully",
    "CleaningSuccessfully",
    "CloseDoor",
    "CoffeeOutletMissing",
    "DeactivatePlaylist",
    "DescalingSuccessfully",
    "DripTrayNotInserted",
    "EmptyDripTray",
    "EmptyDripTrayRemoveContainer",
    "EmptyMilkTank",
    "EmptyWaterTank",
    "Enjoy",
    "FillDescaler",
    "FillWatertank",
    "InsertMilkContainerDuringMaintenance",
    "InsertMilkTank",
    "InsertWaterFilter",
    "InsertWaterFilterSuccessfully",
    "MaintenanceContinue",
    "MilkContainerConnected",
    "MilkContainerRemoved",
    "MilkStillOK",
    "MilkSystemCleaningSuccessfully",
    "MilkTankIsNotPresent",
    "MilkTubeRemoved",
    "ObserveLocalAdvice",
    "Place05lContainerUnderOutlet",
    "PlaceContainerUnderOutlet",
    "PlaceMilkHoseInDripPan",
    "PomaceContainerMissing",
    "PowderDrawerHasBeenClosed",
    "PowderDrawerIsOpen",
    "PreparationResume",
    "PrepareWaterFilterChange",
    "RefillEmptyBeanContainer",
    "RefillEmptyWaterTank",
    "RefillRemovedMilkContainer",
    "Remove05lContainerUnderOutlet",
    "RemoveContainerEmptyDripTray",
    "RemoveMilkContainer",
    "RemoveMilkTank",
    "RemoveMilkTube",
    "RemoveWaterFilter",
    "RemoveWaterFilterSuccessfully",
    "ReplaceWaterFilterSuccessfully",
    "SpecialRinsingSuccessfully",
    "ThrowCleaningDiscInTheDrawer",
    "TurnAromaRingToA",
    "TurnAromaRingToB",
    "TurnAromaRingToC",
    "WaterTankNotInserted",
  ]),
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

const doorAlarm = (compartment: string) => withToken("doorAlarm", "compartment", compartment);
const temperatureAlarm = (compartment: string) =>
  withToken("temperatureAlarm", "compartment", compartment, "problem");
const waterFilter: EventTriggerSpec = { triggerKey: "waterFilter", alert: "maintenance" };

const fridge: Record<string, EventSpec> = {
  "Refrigeration.FridgeFreezer.Event.DoorAlarmRefrigerator": doorAlarm("Fridge"),
  "Refrigeration.Common.Event.Door.AlarmRefrigerator": doorAlarm("Fridge"),
  "Refrigeration.FridgeFreezer.Event.DoorAlarmFreezer": doorAlarm("Freezer"),
  "Refrigeration.Common.Event.Door.AlarmFreezer": doorAlarm("Freezer"),
  "Refrigeration.FridgeFreezer.Event.DoorAlarmChillerCommon": doorAlarm("Chiller"),
  "Refrigeration.Common.Event.Door.AlarmChillerCommon": doorAlarm("Chiller"),
  "Refrigeration.FridgeFreezer.Event.TemperatureAlarmFreezer": temperatureAlarm("Freezer"),
  "Refrigeration.Common.Event.Freezer.TemperatureAlarm": temperatureAlarm("Freezer"),
  "Refrigeration.Common.Event.ChillerCommon.TemperatureAlarm": temperatureAlarm("Chiller"),
  "Refrigeration.Common.Event.Dispenser.WaterFilterFull": waterFilter,
  "Refrigeration.Common.Event.Dispenser.WaterFilterAlmostFull": waterFilter,
  ...maintenanceOnly("Refrigeration.Common.Event.Dispenser.", ["EmptyIceHopper", "WaterTankEmpty"]),
  // Dispenser reminders, not errors.
  "Refrigeration.Common.Event.Dispenser.IceExpired": ignore,
  "Refrigeration.Common.Event.WaterExpired": ignore,
  "Refrigeration.Common.Event.Dispenser.PartyModeEmptyIceHopper": ignore,
  "Refrigeration.Common.Event.IceMaker.QuickIceBinFull": ignore,
  "BSH.Common.Event.SoftwareUpdateAvailable": softwareUpdate,
};

/** Keyed by driver id. */
export const EVENT_MAPS = {
  oven,
  hood,
  hob,
  warmingdrawer,
  washer,
  // Two appliance descriptions list exactly the events of a washer, none of a dryer.
  washerdryer: washer,
  dryer,
  dishwasher,
  coffeemaker,
  fridge,
};
