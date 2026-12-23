"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { supportedOptions } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "enum-options.js"),
);

const ALL = ["FanOff", "FanStage01", "FanStage02", "FanStage03", "FanStage04"].map((id) => ({ id, title: id }));
const ids = (feature) => supportedOptions(ALL, feature).map(({ id }) => id);

test("only the stages the hood has are offered", () => {
  assert.deepEqual(ids({ values: { 0: "FanOff", 1: "FanStage01", 2: "FanStage02" } }), [
    "FanOff",
    "FanStage01",
    "FanStage02",
  ]);
});

test("everything is offered when the hood doesn't say", () => {
  assert.equal(ids(undefined).length, ALL.length);
  assert.equal(ids({ values: { 0: "Unknown" } }).length, ALL.length);
});
