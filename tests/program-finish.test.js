"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { ProgramFinishTracker, isFinishEvent } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "program-finish.js"),
);

function running() {
  const tracker = new ProgramFinishTracker();
  tracker.onState("Ready");
  tracker.onState("Run");
  return tracker;
}

test("regression: a dryer is finished when drying ends, not after the wrinkle guard (#71)", () => {
  const tracker = running();
  assert.equal(tracker.onFinishEvent(), true);
  assert.equal(tracker.isFinished(), true);
  assert.equal(tracker.onState("Run"), false);
  assert.equal(tracker.onState("Finished"), false);
  assert.equal(tracker.isFinished(), true);
});

test("without an event the state Finished counts", () => {
  assert.equal(running().onState("Finished"), true);
});

test("the shared and the dryer's own event count once per run", () => {
  const tracker = running();
  assert.equal(tracker.onFinishEvent(), true);
  assert.equal(tracker.onFinishEvent(), false);
});

test("an event after the state Finished is not news", () => {
  const tracker = running();
  tracker.onState("Finished");
  assert.equal(tracker.onFinishEvent(), false);
});

test("the next run counts again, also when the wrinkle guard was cut short", () => {
  const tracker = running();
  tracker.onFinishEvent();
  tracker.onState("Inactive");
  assert.equal(tracker.isFinished(), false);
  tracker.onState("Run");
  assert.equal(tracker.isFinished(), false);
  assert.equal(tracker.onFinishEvent(), true);
});

test("a pause does not start a new run", () => {
  const tracker = running();
  tracker.onFinishEvent();
  tracker.onState("Pause");
  tracker.onState("Run");
  assert.equal(tracker.onState("Finished"), false);
});

test("a finish event on an idle appliance is ignored", () => {
  const tracker = new ProgramFinishTracker();
  assert.equal(tracker.hasState(), false);
  assert.equal(tracker.onFinishEvent(), false);
  tracker.onState("Inactive");
  assert.equal(tracker.hasState(), true);
  assert.equal(tracker.onFinishEvent(), false);
});

test("an aborted program is not finished", () => {
  const tracker = running();
  assert.equal(tracker.onState("Aborting"), false);
  assert.equal(tracker.isFinished(), false);
});

test("only the end of a program or of drying is a finish event", () => {
  assert.equal(isFinishEvent("BSH.Common.Event.ProgramFinished"), true);
  assert.equal(isFinishEvent("LaundryCare.Dryer.Event.DryingProcessFinished"), true);
  assert.equal(isFinishEvent("LaundryCare.Dryer.Event.CoolDownPhaseRunning"), false);
});
