"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const lib = (name) => require(path.resolve(__dirname, "..", ".homeybuild", "lib", name));
const { ALIASED_ROWS } = lib("feature-aliases.js");
const { planCapabilitySync, featureForCapability } = lib("capability-sync.js");

const rows = Object.fromEntries(Object.entries(ALIASED_ROWS).map(([name, row]) => [name, row.capability]));
const declared = new Set(Object.values(rows));

const added = (features) => planCapabilitySync(rows, new Set(features), declared, new Set()).add.sort();

// Issue #59: Bosch WGB256A4CH.
test("i-Dos is picked up and written under either spelling", () => {
  for (const spelling of [(n) => `IDos${n}Active`, (n) => `IDos${n}.Active`]) {
    const features = [1, 2].map((n) => `LaundryCare.Washer.Option.${spelling(n)}`);
    assert.deepEqual(added(features), ["homeconnect_idos1_active", "homeconnect_idos2_active"]);
    assert.equal(featureForCapability(rows, "homeconnect_idos2_active", new Set(features)), features[1]);
  }
});

test("an oven without Cavity.001 gets its meat probe state", () => {
  assert.deepEqual(added(["Cooking.Oven.Status.MeatprobePlugged"]), ["homeconnect_meat_probe_plugged"]);
});

test("a washer dryer gets its drying target and SpeedPerfect", () => {
  const features = ["LaundryCare.WasherDryer.Option.DryingTarget", "LaundryCare.Common.Option.SpeedPerfect"];
  assert.deepEqual(added(features), ["homeconnect_drying_target", "homeconnect_speed_perfect"]);
  assert.equal(featureForCapability(rows, "homeconnect_drying_target", new Set(features)), features[0]);
});
