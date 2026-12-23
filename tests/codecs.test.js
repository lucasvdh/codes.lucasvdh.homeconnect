"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const c = require(path.resolve(__dirname, "..", ".homeybuild", "lib", "codecs.js"));

test("formatMinutes shows h:mm like the appliance display", () => {
  assert.equal(c.formatMinutes(0), "0:00");
  assert.equal(c.formatMinutes(5), "0:05");
  assert.equal(c.formatMinutes(83), "1:23");
  assert.equal(c.formatMinutes(600), "10:00");
  assert.equal(c.formatMinutes(59.6), "1:00");
});

test("formatMinutes has nothing to show for missing or invalid values", () => {
  for (const value of [null, undefined, -1, NaN, Infinity, "83"]) {
    assert.equal(c.formatMinutes(value), null, String(value));
  }
});

test("passthrough leaves the value alone", () => {
  const value = { any: "thing" };
  assert.equal(c.passthrough(value), value);
});

test("decodeLastSegment keeps the last part of an enum name", () => {
  assert.equal(c.decodeLastSegment("BSH.Common.EnumType.OperationState.Run"), "Run");
  assert.equal(c.decodeLastSegment("Run"), "Run");
  assert.equal(c.decodeLastSegment(3), 3);
});

test("decodeBool accepts the forms the appliance sends", () => {
  for (const value of [true, "true", 1, "1"]) assert.equal(c.decodeBool(value), true, String(value));
  for (const value of [false, "false", 0, "0", null, undefined]) {
    assert.equal(c.decodeBool(value), false, String(value));
  }
});

test("decodeSecondsToMinutes rounds to whole minutes", () => {
  assert.equal(c.decodeSecondsToMinutes(3600), 60);
  assert.equal(c.decodeSecondsToMinutes("90"), 2);
  assert.equal(c.decodeSecondsToMinutes(29), 0);
  assert.equal(c.decodeSecondsToMinutes(null), null);
  assert.equal(c.decodeSecondsToMinutes("soon"), "soon");
});

test("decodeNumber parses numbers and passes anything else through", () => {
  assert.equal(c.decodeNumber(180), 180);
  assert.equal(c.decodeNumber("37.5"), 37.5);
  assert.equal(c.decodeNumber(undefined), null);
  assert.equal(c.decodeNumber("hot"), "hot");
});

test("decodeEnumToNumber takes the number out of an enum member", () => {
  assert.equal(c.decodeEnumToNumber("LaundryCare.Washer.EnumType.SpinSpeed.RPM1200"), 1200);
  assert.equal(c.decodeEnumToNumber("LaundryCare.Washer.EnumType.Temperature.GC40"), 40);
  assert.equal(c.decodeEnumToNumber(800), 800);
  assert.equal(c.decodeEnumToNumber("60"), 60);
});

test("decodeEnumToNumber gives null for members without a number, not a misleading 0", () => {
  assert.equal(c.decodeEnumToNumber("LaundryCare.Washer.EnumType.SpinSpeed.Off"), null);
  assert.equal(c.decodeEnumToNumber("LaundryCare.Washer.EnumType.Temperature.Cold"), null);
  assert.equal(c.decodeEnumToNumber(NaN), null);
  assert.equal(c.decodeEnumToNumber(null), null);
});

test("regression #9: decodePercent doesn't scale, the appliance already sends 0-100", () => {
  assert.equal(c.decodePercent(42), 42);
  assert.equal(c.decodePercent("100"), 100);
  assert.equal(c.decodePercent(0), 0);
  assert.equal(c.decodePercent(null), null);
});

test("encoders turn Homey values into what the appliance expects", () => {
  assert.equal(c.encodeBool(true), true);
  assert.equal(c.encodeBool("true"), false);
  assert.equal(c.encodeNumber("12"), 12);
  assert.equal(c.encodeMinutesToSeconds(90), 5400);
  assert.equal(c.encodeMinutesToSeconds(1.5), 90);
  assert.equal(c.encodeMinutesToSeconds("x"), "x");
});

const SPIN = {
  name: "LaundryCare.Washer.Option.SpinSpeed",
  values: { 0: "LaundryCare.Washer.EnumType.SpinSpeed.Off", 5: "LaundryCare.Washer.EnumType.SpinSpeed.RPM1200" },
};

test("encodeEnumIndex finds the index by full or short member name", () => {
  assert.equal(c.encodeEnumIndex("RPM1200", SPIN), 5);
  assert.equal(c.encodeEnumIndex("LaundryCare.Washer.EnumType.SpinSpeed.Off", SPIN), 0);
  assert.equal(c.encodeEnumIndex("RPM1400", SPIN), null);
  assert.equal(c.encodeEnumIndex("RPM1200", { name: "x" }), null);
  assert.equal(c.encodeEnumIndex("RPM1200", undefined), null);
});

test("encodeEnumIndex doesn't match on a partial member name", () => {
  assert.equal(c.encodeEnumIndex("1200", SPIN), null);
});

test("encodePowerState picks On, and Standby before Off when switching off", () => {
  const withStandby = { name: "p", values: { 1: "BSH.Common.EnumType.PowerState.Off", 2: "BSH.Common.EnumType.PowerState.On", 3: "BSH.Common.EnumType.PowerState.Standby" } };
  const offOnly = { name: "p", values: { 1: "Off", 2: "On" } };
  assert.equal(c.encodePowerState(true, withStandby), 2);
  assert.equal(c.encodePowerState(false, withStandby), 3);
  assert.equal(c.encodePowerState(false, offOnly), 1);
  assert.equal(c.encodePowerState(true, { name: "p", values: { 1: "Off" } }), null);
  assert.equal(c.encodePowerState(true, undefined), null);
});

test("decodePowerState is only true for On", () => {
  for (const value of ["On", 2, "BSH.Common.EnumType.PowerState.On"]) {
    assert.equal(c.decodePowerState(value), true, String(value));
  }
  for (const value of ["Off", "Standby", 1, 3, "BSH.Common.EnumType.PowerState.Standby"]) {
    assert.equal(c.decodePowerState(value), false, String(value));
  }
});

// Member names from the MicrowavePower enum of a Siemens HN978GMB1.
test("decodeMicrowavePower shows watts, and nothing when the magnetron is off", () => {
  assert.equal(c.decodeMicrowavePower("90Watt"), "90 W");
  assert.equal(c.decodeMicrowavePower("600Watt"), "600 W");
  assert.equal(c.decodeMicrowavePower("Max"), "Max");
  assert.equal(c.decodeMicrowavePower("Off"), null);
  assert.equal(c.decodeMicrowavePower(72), null);
});
