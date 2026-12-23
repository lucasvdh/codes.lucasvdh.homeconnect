"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { isRunningOnly, stateFirst } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "running-values.js"),
);

test("the state is applied before the progress that came with it", () => {
  const values = {
    "BSH.Common.Option.ProgramProgress": 1,
    "BSH.Common.Status.OperationState": "Run",
    "BSH.Common.Option.RemainingProgramTime": 60,
    "BSH.Common.Setting.PowerState": "On",
  };
  assert.deepEqual(stateFirst(values).map(([name]) => name), [
    "BSH.Common.Status.OperationState",
    "BSH.Common.Setting.PowerState",
    "BSH.Common.Option.ProgramProgress",
    "BSH.Common.Option.RemainingProgramTime",
  ]);
});

test("progress and phase only count while a program runs", () => {
  assert.equal(isRunningOnly("BSH.Common.Option.ProgramProgress"), true);
  assert.equal(isRunningOnly("Dishcare.Dishwasher.Status.ProgramPhase"), true);
  assert.equal(isRunningOnly("BSH.Common.Status.DoorState"), false);
});
