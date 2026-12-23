"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { planCapabilitySync, featureForCapability } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "capability-sync.js"),
);

const OVEN_ROWS = {
  "Cooking.Oven.Status.Cavity.001.CurrentTemperature": "measure_temperature",
  "Cooking.Oven.Status.CurrentCavityTemperature": "measure_temperature",
  "Cooking.Oven.Status.Cavity.001.CurrentMeatprobeTemperature": "homeconnect_meat_probe_temp",
  "Cooking.Oven.Status.CurrentMeatprobeTemperature": "homeconnect_meat_probe_temp",
  "Cooking.Oven.Setting.Light.Cavity.001.Power": "onoff.light",
};
const OVEN_DECLARED = new Set(["measure_temperature", "homeconnect_meat_probe_temp", "onoff.light"]);
const CAVITY_OVEN = new Set([
  "Cooking.Oven.Status.Cavity.001.CurrentTemperature",
  "Cooking.Oven.Status.Cavity.001.CurrentMeatprobeTemperature",
]);
// Siemens HS658GXS6, PR #54.
const FLAT_OVEN = new Set([
  "Cooking.Oven.Status.CurrentCavityTemperature",
  "Cooking.Oven.Status.CurrentMeatprobeTemperature",
]);

const plan = (present, current, rows = OVEN_ROWS, declared = OVEN_DECLARED) =>
  planCapabilitySync(rows, present, declared, new Set(current));

test("a present feature adds its capability, a missing one removes it", () => {
  const rows = { "A.Present": "cap_present", "A.Missing": "cap_missing" };
  const declared = new Set(["cap_present", "cap_missing"]);
  assert.deepEqual(plan(new Set(["A.Present"]), ["cap_missing"], rows, declared), {
    add: ["cap_present"],
    remove: ["cap_missing"],
  });
});

test("nothing changes when the capabilities already match the features", () => {
  assert.deepEqual(plan(CAVITY_OVEN, ["measure_temperature", "homeconnect_meat_probe_temp"]), {
    add: [],
    remove: [],
  });
});

test("capabilities the driver doesn't declare are left alone", () => {
  assert.deepEqual(plan(CAVITY_OVEN, ["onoff.light"], OVEN_ROWS, new Set(["measure_temperature"])), {
    add: ["measure_temperature"],
    remove: [],
  });
});

test("an oven without the Cavity.001 segment gets its temperatures", () => {
  assert.deepEqual(plan(FLAT_OVEN, []), {
    add: ["measure_temperature", "homeconnect_meat_probe_temp"],
    remove: [],
  });
});

test("regression: the missing alias doesn't remove a capability the other name provides", () => {
  const current = ["measure_temperature", "homeconnect_meat_probe_temp"];
  assert.deepEqual(plan(CAVITY_OVEN, current), { add: [], remove: [] });
  assert.deepEqual(plan(FLAT_OVEN, current), { add: [], remove: [] });
});

test("regression: the outcome doesn't depend on which alias comes first in the map", () => {
  const reversed = Object.fromEntries(Object.entries(OVEN_ROWS).reverse());
  const sorted = ({ add, remove }) => ({ add: [...add].sort(), remove: [...remove].sort() });
  for (const present of [CAVITY_OVEN, FLAT_OVEN]) {
    for (const current of [[], ["measure_temperature", "homeconnect_meat_probe_temp"]]) {
      assert.deepEqual(sorted(plan(present, current, reversed)), sorted(plan(present, current)));
    }
  }
});

test("a capability is removed only when none of its feature names is present", () => {
  assert.deepEqual(plan(new Set(), ["measure_temperature", "homeconnect_meat_probe_temp"]), {
    add: [],
    remove: ["measure_temperature", "homeconnect_meat_probe_temp"],
  });
});

const SETPOINT_ROWS = {
  "Refrigeration.FridgeFreezer.Setting.SetpointTemperatureRefrigerator": "target_temperature.fridge",
  "Refrigeration.Common.Setting.Refrigerator.SetpointTemperature": "target_temperature.fridge",
  "Refrigeration.Common.Setting.Freezer.SetpointTemperature": "target_temperature.freezer",
};

test("a capability is written through the alias the appliance has", () => {
  const newer = new Set(["Refrigeration.Common.Setting.Refrigerator.SetpointTemperature"]);
  assert.equal(
    featureForCapability(SETPOINT_ROWS, "target_temperature.fridge", newer),
    "Refrigeration.Common.Setting.Refrigerator.SetpointTemperature",
  );
  const older = new Set(["Refrigeration.FridgeFreezer.Setting.SetpointTemperatureRefrigerator"]);
  assert.equal(
    featureForCapability(SETPOINT_ROWS, "target_temperature.fridge", older),
    "Refrigeration.FridgeFreezer.Setting.SetpointTemperatureRefrigerator",
  );
});

test("without a matching feature the first alias is used, and unknown capabilities have none", () => {
  assert.equal(
    featureForCapability(SETPOINT_ROWS, "target_temperature.fridge", new Set()),
    "Refrigeration.FridgeFreezer.Setting.SetpointTemperatureRefrigerator",
  );
  assert.equal(featureForCapability(SETPOINT_ROWS, "onoff", new Set()), undefined);
});
