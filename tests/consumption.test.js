"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { CONSUMPTION_COUNTERS, nextConsumptionValue } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "consumption.js"),
);

const energy = CONSUMPTION_COUNTERS["BSH.Common.Status.Program.All.Energy.Consumed"];
const water = CONSUMPTION_COUNTERS["BSH.Common.Status.Program.All.Water.Consumed"];
const lastEnergy = CONSUMPTION_COUNTERS["BSH.Common.Status.Program.Last.Energy.Consumed"];
const lastWater = CONSUMPTION_COUNTERS["BSH.Common.Status.Program.Last.Water.Consumed"];

// Readings reported for a Bosch WGH24400IT in chris-mc1/homeconnect_local_hass#505.
test("Wh and mL become kWh, m3 and litres", () => {
  assert.equal(nextConsumptionValue(energy, 9146.0, null), 9.146);
  assert.equal(nextConsumptionValue(water, 572000, null), 0.572);
  assert.equal(nextConsumptionValue(lastEnergy, 522.0, null), 0.522);
  assert.equal(nextConsumptionValue(lastWater, 36000, null), 36);
});

test("a counter that briefly reports 0, null or less never lowers the meter", () => {
  for (const raw of [0, null, undefined, NaN, -1, "9200", 9000]) {
    assert.equal(nextConsumptionValue(energy, raw, 9.146), null, String(raw));
  }
  assert.equal(nextConsumptionValue(energy, 9668, 9.146), 9.668);
});

test("nothing is created from an empty counter", () => {
  for (const counter of Object.values(CONSUMPTION_COUNTERS)) {
    assert.equal(nextConsumptionValue(counter, 0, null), null);
    assert.equal(nextConsumptionValue(counter, null, null), null);
  }
});

test("an unchanged reading is not written again", () => {
  assert.equal(nextConsumptionValue(energy, 9146, 9.146), null);
});

test("the last program may use less than the one before, or nothing", () => {
  assert.equal(nextConsumptionValue(lastEnergy, 180, 0.522), 0.18);
  assert.equal(nextConsumptionValue(lastWater, 0, 36), 0);
});
