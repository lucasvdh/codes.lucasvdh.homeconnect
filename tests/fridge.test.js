"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { FRIDGE_TYPES, deviceClassFor, doorChanges, setpointRange } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "fridge.js"),
);
const { decodeDoorOpen } = require(path.resolve(__dirname, "..", ".homeybuild", "lib", "codecs.js"));

test("fridges, freezers and combinations pair with the fridge driver", () => {
  for (const type of ["FridgeFreezer", "Refrigerator", "Freezer"]) assert.ok(FRIDGE_TYPES.has(type), type);
  assert.equal(FRIDGE_TYPES.has("WineCooler"), false);
});

test("the device class follows the appliance type", () => {
  assert.equal(deviceClassFor("Refrigerator"), "fridge");
  assert.equal(deviceClassFor("Freezer"), "freezer");
  assert.equal(deviceClassFor("FridgeFreezer"), "fridge_and_freezer");
  assert.equal(deviceClassFor(undefined), "fridge_and_freezer");
});

test("decodeDoorOpen reads Open and Closed, and nothing else", () => {
  assert.equal(decodeDoorOpen("Open"), true);
  assert.equal(decodeDoorOpen("Refrigeration.Common.EnumType.Door.States.Closed"), false);
  assert.equal(decodeDoorOpen("Ajar"), null);
  assert.equal(decodeDoorOpen(null), null);
});

test("a door change is reported per compartment, for both naming generations", () => {
  const doors = new Map([["fridge", false], ["freezer", false]]);
  assert.deepEqual(
    doorChanges(
      {
        "Refrigeration.Common.Status.Door.Refrigerator": "Open",
        "Refrigeration.FridgeFreezer.Status.DoorFreezer": "Closed",
        "BSH.Common.Status.DoorState": "Open",
      },
      doors,
    ),
    [{ compartment: "fridge", open: true }],
  );
  assert.deepEqual(doorChanges({ "Refrigeration.FridgeFreezer.Status.DoorRefrigerator": "Closed" }, doors), [
    { compartment: "fridge", open: false },
  ]);
});

test("a repeated or unknown reading is not a change", () => {
  const doors = new Map([["fridge", true]]);
  assert.deepEqual(doorChanges({ "Refrigeration.Common.Status.Door.Refrigerator": "Open" }, doors), []);
  assert.deepEqual(doorChanges({ "Refrigeration.Common.Status.Door.Refrigerator": "Ajar" }, doors), []);
  assert.equal(doors.get("fridge"), true);
});

test("the first reading after connecting is remembered, not reported", () => {
  const doors = new Map();
  assert.deepEqual(doorChanges({ "Refrigeration.Common.Status.Door.Freezer": "Open" }, doors), []);
  assert.equal(doors.get("freezer"), true);
  assert.deepEqual(doorChanges({ "Refrigeration.Common.Status.Door.Freezer": "Closed" }, doors), [
    { compartment: "freezer", open: false },
  ]);
});

test("the setpoint range comes from the feature description", () => {
  assert.deepEqual(setpointRange({ name: "x", min: "2", max: "8" }), { min: 2, max: 8, step: 1 });
  assert.deepEqual(setpointRange({ name: "x", min: "-24", max: "-16", stepSize: "1" }), { min: -24, max: -16, step: 1 });
  assert.equal(setpointRange({ name: "x", min: "8", max: "2" }), null);
  assert.equal(setpointRange({ name: "x", min: "2" }), null);
  assert.equal(setpointRange({ name: "x", min: "a", max: "8" }), null);
  assert.equal(setpointRange(undefined), null);
});
