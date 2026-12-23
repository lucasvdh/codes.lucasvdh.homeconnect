"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const BUILD = path.resolve(__dirname, "..", ".homeybuild", "lib");
const { withStandardEnums } = require(path.join(BUILD, "standard-enums.js"));
const { encodePowerState } = require(path.join(BUILD, "codecs.js"));

const config = (type, values) => ({
  description: { type },
  features: {
    539: { name: "BSH.Common.Setting.PowerState", ...(values ? { values } : {}) },
    552: { name: "BSH.Common.Status.OperationState" },
    1: { name: "Cooking.Hood.Setting.IntervalStage" },
  },
});

test("regression #56: a hood stored without enum names can be switched and shows its state", () => {
  const { features } = withStandardEnums(config("Hood"));
  assert.equal(encodePowerState(true, features[539]), 2);
  assert.equal(encodePowerState(false, features[539]), 1);
  assert.equal(features[552].values["3"], "Run");
});

test("an oven switches to standby", () => {
  assert.equal(encodePowerState(false, withStandardEnums(config("Oven")).features[539]), 3);
});

test("names the appliance gave are kept, and other features stay without", () => {
  const own = { 2: "On", 3: "Standby" };
  const { features } = withStandardEnums(config("Hood", own));
  assert.deepEqual(features[539].values, own);
  assert.equal("values" in features[1], false);
});

test("the stored config itself is not changed", () => {
  const stored = config("Hood");
  withStandardEnums(stored);
  assert.deepEqual(stored, config("Hood"));
});
