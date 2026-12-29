"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { EVENT_MAPS } = require(path.join(root, ".homeybuild", "lib", "event-maps.js"));
const { withCommonEvents } = require(path.join(root, ".homeybuild", "lib", "common-events.js"));

// Event names only, from appliance descriptions; never add keys, serials or addresses.
const APPLIANCES = require("./fixtures/appliance-events.json");

const OVEN_FAULTS = ["ApplianceModuleError", "ErrorCodeE0502", "ErrorPermanentButtonPressing"];
const cavity = (names) => names.map((n) => `Cooking.Oven.Event.Cavity.001.${n}`);
const laundry = [
  "DoorNotLockable",
  "DoorNotUnlockable",
  "DoorOpen",
  "FatalErrorOccured",
  "SupplyPower.BlackedOut",
  "SupplyPower.SupplyVoltageTooLow",
].map((n) => `LaundryCare.Common.Event.${n}`);
const WASHER_FAULTS = [
  ...laundry,
  ...[
    "Circulation.Pump.ErrorLockedRotor",
    "Circulation.Pump.ErrorMaxTorque",
    "IDosUnitDefect",
    "PumpError",
    "Spin.SpinAbort",
    "WaterSupply.WarmWaterAbsent",
  ].map((n) => `LaundryCare.Washer.Event.${n}`),
  "LaundryCare.Common.Event.DoorLock.WaterLevelTooHigh",
];
const coffee = (names) => names.map((n) => `ConsumerProducts.CoffeeMaker.Event.${n}`);
const COFFEE_FAULTS = [
  "DeviceIsToCold4C",
  "PowerSupplyError",
  "PressOnOff",
  "RestartAppliance",
  "SwitchOffPower30sekBackOn",
  "SystemHasRunDry",
  "UnderOverVoltage",
];
const FRIDGE_FAULTS = ["Refrigeration.Common.Event.ApplianceError", "Refrigeration.Common.Event.LowVoltageHint"];
const HOB_MODULE = "Cooking.Common.Event.ApplianceModuleError";

// Every other event of these appliances must be ignored, maintenance or have a trigger.
const PROBLEMS = {
  "SIEMENS SX87TX02CE": [],
  "SIEMENS SN95EX07CE": [],
  SX63HX52BE: [],
  "BOSCH DWK91LT60": [],
  LC91KLT60: [],
  "SIEMENS HN978GMB1": cavity([...OVEN_FAULTS, "ErrorDoorLatch", "ErrorMicrowaveSystem", "ErrorSteamSystem"]),
  "SIEMENS CM776GMB1F": cavity([...OVEN_FAULTS, "ErrorDoorLatch", "ErrorMicrowaveSystem"]),
  "SIEMENS BD711C1B0": cavity([...OVEN_FAULTS, "ErrorSteamSystem"]),
  HB774G1B1: cavity([...OVEN_FAULTS, "ErrorDoorLatch"]),
  "Siemens HS658GXS6": ["Cooking.Oven.Event.ApplianceModuleError", "Cooking.Oven.Event.BakingSensorProgramAborted"],
  HSG636XS6: ["Cooking.Oven.Event.ApplianceModuleError", "Cooking.Oven.Event.BakingSensorProgramAborted"],
  "SIEMENS EX801HVC1E": [
    HOB_MODULE,
    "Cooking.Hob.Event.Error.IABOTemperatureTooHigh",
    "Cooking.Hob.Event.Error.OperatingVoltageError",
  ],
  "SIEMENS EX87BNX68E": [HOB_MODULE],
  EX851LYV5E: [HOB_MODULE],
  "SIEMENS BI710C1B1": [HOB_MODULE],
  WGB244A7NL: WASHER_FAULTS,
  WNC254AS0: WASHER_FAULTS,
  WNC244070: WASHER_FAULTS.filter((name) => !name.endsWith("IDosUnitDefect")),
  WQB246C7NL: [...laundry, "LaundryCare.Dryer.Event.EvaporatorFrozen"],
  CT836LEB6: coffee(COFFEE_FAULTS),
  TQ703D07: coffee([
    ...COFFEE_FAULTS,
    "CallHotline",
    "GrinderError",
    "HeaterError",
    "TemperatureError",
    "WaterDistribError",
  ]),
  T18IF905SP: FRIDGE_FAULTS,
  T36IR905SP: FRIDGE_FAULTS,
};

for (const { driver, appliance, events } of APPLIANCES) {
  test(`${appliance} (${driver}): only real faults count as a problem`, () => {
    const map = withCommonEvents(EVENT_MAPS[driver]);
    const unmapped = events.filter((name) => !map[name]);
    assert.deepEqual(unmapped.sort(), [...PROBLEMS[appliance]].sort());
  });
}

const specFor = (driver, name) => withCommonEvents(EVENT_MAPS[driver])[name];

test("ovens with and without Cavity.001 use the same triggers", () => {
  for (const name of ["PreheatFinished", "OperatingTimeLimitReached", "SubsequentCookingRequest", "DescalingRequest"]) {
    const flat = specFor("oven", `Cooking.Oven.Event.${name}`);
    assert.ok(flat.triggerKey, name);
    assert.equal(specFor("oven", `Cooking.Oven.Event.Cavity.001.${name}`).triggerKey, flat.triggerKey);
  }
});

test("maintenance events fire a maintenance alert and their card", () => {
  const cases = [
    ["dryer", "LaundryCare.Dryer.Event.LintFilterFull", "lintFilterFull"],
    ["dryer", "LaundryCare.Dryer.Event.DryerSelfCleaning.CleanSelfCleaningModule", "machineCareReminder"],
    ["washer", "LaundryCare.Washer.Event.DrumCleanReminder", "drumCleanReminder"],
    ["hood", "Cooking.Common.Event.Hood.CarbonFilterMaxSaturationReached", "carbonFilterSaturated"],
    ["hood", "Cooking.Hood.Event.LongLifeCarbonFilterSaturationNearlyReached", "carbonFilterNearlySaturated"],
    ["hob", "Cooking.Hob.Event.CarbonFilterMaxSaturationReached", "carbonFilterSaturated"],
    ["oven", "Cooking.Oven.Event.Cavity.001.DescalingRequest", "descalingRequired"],
    ["oven", "Cooking.Oven.Event.WaterContainerEmpty", "waterContainerAttention"],
  ];
  for (const [driver, name, triggerKey] of cases) {
    const spec = specFor(driver, name);
    assert.equal(spec.triggerKey, triggerKey, name);
    assert.equal(spec.alert, "maintenance", name);
  }
});

const snake = (key) => key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);

test("every mapped trigger has a Flow card in its driver", () => {
  for (const [driver, map] of Object.entries(EVENT_MAPS)) {
    const flow = require(path.join(root, "drivers", driver, "driver.flow.compose.json"));
    const cards = new Set(flow.triggers.map((card) => card.id));
    for (const spec of Object.values(map)) {
      if (spec.triggerKey) assert.ok(cards.has(`${driver}_${snake(spec.triggerKey)}`), `${driver} ${spec.triggerKey}`);
    }
  }
});

test("every alerting event has a text in every language", () => {
  for (const file of fs.readdirSync(path.join(root, "locales"))) {
    const { alert } = require(path.join(root, "locales", file));
    for (const map of Object.values(EVENT_MAPS)) {
      for (const [name, spec] of Object.entries(map)) {
        if (spec.alert) assert.ok(alert[name.split(".").pop()], `${file}: ${name}`);
      }
    }
  }
});
