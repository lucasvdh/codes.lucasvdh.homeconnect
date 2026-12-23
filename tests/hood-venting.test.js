"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { ventingAttempts, VENTING_LEVEL, INTENSIVE_LEVEL } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "hood-venting.js"),
);

const BOOST = "Cooking.Common.Option.Hood.Boost";
const HOOD = {
  [VENTING_LEVEL]: { name: VENTING_LEVEL, values: { 0: "FanOff", 1: "FanStage01", 2: "FanStage02" } },
  [INTENSIVE_LEVEL]: { name: INTENSIVE_LEVEL, values: { 0: "IntensiveStageOff", 1: "IntensiveStage1" } },
};
const attempts = (chosen, features) => ventingAttempts(chosen, (name) => features[name]);

test("regression #56: a fan stage is sent with the other speed options off", () => {
  assert.deepEqual(attempts({ [VENTING_LEVEL]: "FanStage02" }, HOOD)[0], {
    [INTENSIVE_LEVEL]: "IntensiveStageOff",
    [VENTING_LEVEL]: "FanStage02",
  });
});

test("an intensive stage replaces the fan stage and ends boost", () => {
  const withBoost = { ...HOOD, [BOOST]: { name: BOOST } };
  assert.deepEqual(attempts({ [INTENSIVE_LEVEL]: "IntensiveStage1" }, withBoost)[0], {
    [BOOST]: false,
    [INTENSIVE_LEVEL]: "IntensiveStage1",
    [VENTING_LEVEL]: "FanOff",
  });
});

test("the chosen option alone is the second attempt", () => {
  const chosen = { [VENTING_LEVEL]: "FanStage01" };
  assert.deepEqual(attempts(chosen, HOOD)[1], chosen);
});

test("a hood with only fan stages gets one attempt", () => {
  const chosen = { [VENTING_LEVEL]: "FanStage01" };
  assert.deepEqual(attempts(chosen, { [VENTING_LEVEL]: HOOD[VENTING_LEVEL] }), [chosen]);
});
