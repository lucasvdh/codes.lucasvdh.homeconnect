"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const a = require(path.resolve(__dirname, "..", ".homeybuild", "lib", "ambient-light.js"));
const { encodeEnumIndex } = require(path.resolve(__dirname, "..", ".homeybuild", "lib", "codecs.js"));

// Enum of a Siemens LC91KWW60 (chris-mc1/homeconnect_local_hass#477).
const colorFeature = {
  name: a.AMBIENT_COLOR,
  values: Object.fromEntries([
    ["1", "CustomColor"],
    ...Array.from({ length: 9 }, (_, i) => [String(33 + i), `Color${32 + i}`]),
  ]),
};

// Records writes; a colour setting turns writable one poll after what unlocks it.
function hood({ on }) {
  const writes = [];
  const writable = new Set(on ? [a.AMBIENT_COLOR] : []);
  let pending = [];
  return {
    writes,
    isOn: () => on,
    isWritable: (feature) => writable.has(feature),
    write: async (feature, value) => {
      assert.ok(feature === a.AMBIENT_ENABLED || writable.has(feature), `${feature} unavailable`);
      writes.push([feature, value]);
      if (feature === a.AMBIENT_ENABLED) pending.push(a.AMBIENT_COLOR);
      if (value === "CustomColor") pending.push(a.AMBIENT_CUSTOM_COLOR);
    },
    sleep: async () => {
      pending.forEach((feature) => writable.add(feature));
      pending = [];
    },
  };
}

test("a preset turns the light on first and waits for the colour setting", async () => {
  const light = hood({ on: false });
  await a.setAmbientColor(light, { preset: "Color36" });
  assert.deepEqual(light.writes, [
    [a.AMBIENT_ENABLED, true],
    [a.AMBIENT_COLOR, "Color36"],
  ]);
});

test("an own colour switches to custom and then writes lowercase #rrggbb", async () => {
  const light = hood({ on: true });
  await a.setAmbientColor(light, { hex: "#0064FF" });
  assert.deepEqual(light.writes, [
    [a.AMBIENT_COLOR, "CustomColor"],
    [a.AMBIENT_CUSTOM_COLOR, "#0064ff"],
  ]);
});

test("anything that isn't #rrggbb is refused before the light is touched", async () => {
  const light = hood({ on: false });
  await assert.rejects(a.setAmbientColor(light, { hex: "blue" }));
  assert.deepEqual(light.writes, []);
});

test("a setting that stays unavailable is reported by the write, not waited on forever", async () => {
  const light = { ...hood({ on: true }), isWritable: () => false, sleep: async () => {} };
  light.write = async () => {
    throw new Error("not available");
  };
  await assert.rejects(a.setAmbientColor(light, { preset: "Color32" }), /not available/);
});

test("presets are named after the appliance's members, one higher than the raw value", () => {
  assert.equal(encodeEnumIndex("Color32", colorFeature), 33);
  assert.equal(encodeEnumIndex("CustomColor", colorFeature), 1);
  assert.equal(a.decodeAmbientColor("BSH.Common.EnumType.AmbientLightColor.Color40"), "Color40");
  assert.equal(a.decodeAmbientColor("Color41"), null);
});
