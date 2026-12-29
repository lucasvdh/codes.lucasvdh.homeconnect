"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { perfectWrite } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "perfect-option.js"),
);

const washer = (capabilities, varioPerfect = null) => ({
  has: (capability) => capabilities.includes(capability),
  varioPerfect,
});

test("a washer with its own switch uses that", () => {
  assert.deepEqual(perfectWrite("SpeedPerfect", true, washer(["homeconnect_speed_perfect", "homeconnect_vario_perfect"])), {
    capability: "homeconnect_speed_perfect",
    value: true,
  });
});

test("a washer with only VarioPerfect gets the option through it", () => {
  assert.deepEqual(perfectWrite("EcoPerfect", true, washer(["homeconnect_vario_perfect"], "Off")), {
    capability: "homeconnect_vario_perfect",
    value: "EcoPerfect",
  });
});

test("switching one option off leaves the other VarioPerfect choice alone", () => {
  assert.deepEqual(perfectWrite("EcoPerfect", false, washer(["homeconnect_vario_perfect"], "EcoPerfect")), {
    capability: "homeconnect_vario_perfect",
    value: "Off",
  });
  assert.equal(perfectWrite("EcoPerfect", false, washer(["homeconnect_vario_perfect"], "SpeedPerfect")), null);
});

test("a washer with neither targets the missing switch, so the user sees an error", () => {
  assert.equal(perfectWrite("EcoPerfect", true, washer([])).capability, "homeconnect_eco_perfect");
});
