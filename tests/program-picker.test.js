"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { ProgramPicker, PICK_SETTLE_MS } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "program-picker.js"),
);

const HOT_AIR = "Cooking.Oven.Program.HeatingMode.HotAir";
const PIZZA = "Cooking.Oven.Program.HeatingMode.PizzaSetting";
const RECIPE = "Cooking.Oven.Program.Dish.Automatic.Conv.Goulash";
const FAVORITE = "BSH.Common.Program.Favorite.001";
const PROGRAMS = [HOT_AIR, PIZZA, RECIPE, FAVORITE].map((name) => ({ name }));

const ids = (view) => view.values.map((v) => v.id);

test("before the appliance reports, the shown value stays and stays listed", () => {
  const picker = new ProgramPicker();
  const view = picker.view(PROGRAMS, RECIPE, 0);
  assert.equal(view.value, undefined);
  assert.ok(ids(view).includes(RECIPE));
});

test("the picker follows the appliance, also to a program it does not offer", () => {
  const picker = new ProgramPicker();
  picker.reportSelected(HOT_AIR);
  assert.equal(picker.view(PROGRAMS, null, 0).value, HOT_AIR);
  assert.deepEqual(ids(picker.view(PROGRAMS, HOT_AIR, 0)), [HOT_AIR, PIZZA]);
  picker.reportSelected(RECIPE);
  const view = picker.view(PROGRAMS, HOT_AIR, 0);
  assert.equal(view.value, RECIPE);
  assert.ok(ids(view).includes(RECIPE));
});

test("nothing selected or an unknown program empties the picker", () => {
  const picker = new ProgramPicker();
  picker.reportSelected(null);
  assert.equal(picker.view(PROGRAMS, HOT_AIR, 0).value, null);
  picker.reportSelected("Cooking.Oven.Program.HeatingMode.NotDescribed");
  assert.equal(picker.view(PROGRAMS, HOT_AIR, 0).value, null);
});

test("a choice is kept while the appliance still reports the old one", () => {
  const picker = new ProgramPicker();
  picker.reportSelected(HOT_AIR);
  picker.pick(PIZZA, 1_000);
  assert.equal(picker.view(PROGRAMS, PIZZA, 2_000).value, undefined);
  picker.reportSelected(PIZZA);
  assert.equal(picker.view(PROGRAMS, PIZZA, 3_000).value, PIZZA);
  // Confirmed, so a later change on the appliance shows at once.
  picker.reportSelected(HOT_AIR);
  assert.equal(picker.view(PROGRAMS, PIZZA, 4_000).value, HOT_AIR);
});

test("an unconfirmed choice gives way to the appliance", () => {
  const picker = new ProgramPicker();
  picker.reportSelected(HOT_AIR);
  picker.pick(PIZZA, 1_000);
  assert.equal(picker.view(PROGRAMS, PIZZA, 1_000 + PICK_SETTLE_MS).value, HOT_AIR);
});

test("a refused choice is dropped at once", () => {
  const picker = new ProgramPicker();
  picker.reportSelected(HOT_AIR);
  picker.pick(PIZZA, 1_000);
  picker.forgetPick();
  assert.equal(picker.view(PROGRAMS, HOT_AIR, 1_001).value, HOT_AIR);
});

test("a numeric favorite shows its base program until the favorite is known", () => {
  const picker = new ProgramPicker();
  picker.reportSelected(FAVORITE);
  picker.reportBase(HOT_AIR);
  assert.equal(picker.view(PROGRAMS, null, 0).value, HOT_AIR);
  picker.favorites = { "001": { functionality: "Program", name: "Roast" } };
  assert.equal(picker.view(PROGRAMS, HOT_AIR, 0).value, FAVORITE);
});
