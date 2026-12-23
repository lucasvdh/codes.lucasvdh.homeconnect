"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const {
  hasProgramPicker,
  isProgram,
  offeredPrograms,
  pickerPrograms,
  pickerValues,
  prettify,
  programChoices,
  programFeatures,
  programToShow,
  updateFavorites,
} = require(path.resolve(__dirname, "..", ".homeybuild", "lib", "program-list.js"));

// Program names and execution attributes of real appliances.
const APPLIANCES = require("./fixtures/programs.json");

const OVEN = "Cooking.Oven.Program.";

function featuresOf(appliance) {
  return Object.fromEntries(
    APPLIANCES[appliance].map(([name, execution], uid) => [
      uid,
      execution ? { name, execution } : { name },
    ]),
  );
}

const programsOf = (appliance) => programFeatures(featuresOf(appliance));

test("look-alike features are not programs", () => {
  assert.equal(isProgram("BSH.Common.Status.Program.All.Count.Started"), false);
  assert.equal(isProgram("Cooking.Hob.Status.Favorite.Suggestion.Program.PanBoost"), false);
  assert.equal(isProgram("BSH.Common.Setting.Favorite.001.Program"), false);
  assert.equal(isProgram("BSH.Common.Program.Favorite.001"), true);
  assert.equal(isProgram("Dishcare.Dishwasher.Program.Eco50"), true);
});

test("segments become readable names", () => {
  const names = {
    Eco50: "Eco 50",
    Intensiv70: "Intensiv 70",
    "90Watt": "90 Watt",
    "3DHotAir": "3D Hot Air",
    WhiteBreadInALoafTin: "White Bread In A Loaf Tin",
    PotatoGratinRawIngredients4CmDeep: "Potato Gratin Raw Ingredients 4 Cm Deep",
    Super1530: "Super 1530",
  };
  for (const [segment, name] of Object.entries(names)) assert.equal(prettify(segment), name);
});

test("a large oven gets a short picker without recipes, follow-ups and empty favorites", () => {
  const programs = programsOf("oven");
  const picker = pickerPrograms(programs, {});
  assert.equal(programs.length, 451);
  assert.equal(picker.length, 29);
  assert.ok(picker.includes(`${OVEN}HeatingMode.HotAir`));
  assert.ok(picker.includes(`${OVEN}Cleaning.Pyrolysis`));
  assert.ok(!picker.some((n) => /\.(Dish|SubsequentMode|Favorite)\./.test(n)));
  assert.ok(!picker.includes(`${OVEN}Cleaning.Flushing`));
});

test("Flow cards still offer the recipes a user can run", () => {
  const programs = programsOf("oven");
  const offered = offeredPrograms(programs, {}, "start");
  const dropped = programs.map((p) => p.name).filter((name) => !offered.includes(name));
  // 30 empty favorites, 2 that the appliance marks as not executable, 1 select-only.
  assert.equal(dropped.length, 33);
  assert.ok(dropped.includes(`${OVEN}Cleaning.Pyrolysis`));
  assert.ok(offeredPrograms(programs, {}, "select").includes(`${OVEN}Cleaning.Pyrolysis`));
});

test("saved favorites are offered, shortcuts and empty slots are not", () => {
  const favorites = {
    "001": { functionality: "Program", name: "Sunday roast" },
    "002": { functionality: "Off", name: "old name" },
    "003": { functionality: "Program", name: "" },
    "004": { name: "Bread" },
    "005": { functionality: "HoodOnOff", name: "Hood" },
  };
  const offered = offeredPrograms(programsOf("oven"), favorites, "any");
  assert.deepEqual(
    offered.filter((n) => n.includes("Favorite")),
    ["001", "003", "004"].map((slot) => `BSH.Common.Program.Favorite.${slot}`),
  );

  const choices = programChoices(pickerPrograms(programsOf("oven"), favorites), favorites);
  assert.deepEqual(
    choices.slice(0, 3).map((c) => c.title.nl),
    ["Sunday roast", "Favoriet 3", "Bread"],
  );
});

test("a washer that declares everything not executable keeps its programs", () => {
  const programs = programsOf("washer");
  const picker = pickerPrograms(programs, {});
  assert.equal(picker.length, programs.length - 1);
  assert.ok(picker.includes("LaundryCare.Washer.Program.Cotton.Cotton.Cotton"));
});

test("start-only programs can't be selected", () => {
  assert.equal(pickerPrograms(programsOf("hood"), {}).length, 0);
  assert.equal(offeredPrograms(programsOf("hood"), {}, "start").length, 4);
});

test("which appliances get a picker", () => {
  for (const appliance of ["oven", "steamOven", "warmingDrawer", "dishwasher", "washer"]) {
    assert.equal(hasProgramPicker(featuresOf(appliance)), true, appliance);
  }
  assert.equal(hasProgramPicker(featuresOf("hood")), false);
  const unselectable = Object.values(featuresOf("dishwasher")).filter(
    (f) => f.name !== "BSH.Common.Root.SelectedProgram",
  );
  assert.equal(hasProgramPicker({ ...unselectable }), false);
});

test("a warming drawer keeps its dishes", () => {
  assert.equal(pickerPrograms(programsOf("warmingDrawer"), {}).length, 21);
});

test("only names that occur twice carry their category", () => {
  const values = pickerValues(
    programChoices(
      [`${OVEN}HeatingMode.KeepWarm`, `${OVEN}Dish.KeepWarm`, `${OVEN}HeatingMode.HotAir`],
      {},
    ),
  );
  assert.deepEqual(
    values.map((v) => v.title.de),
    ["Hot Air", "Keep Warm (Gericht)", "Keep Warm (Heizart)"],
  );
});

test("the category tells equally named recipes apart", () => {
  const [choice] = programChoices([`${OVEN}Dish.Automatic.Conv.Steam.UnstuffedDuck`], {});
  assert.equal(choice.title.en, "Unstuffed Duck");
  assert.equal(choice.category.en, "Dish · Automatic · Conventional · Steam");
  const [washer] = programChoices(["LaundryCare.Washer.Program.Cotton.Cotton.Cotton"], {});
  assert.equal(washer.category.en, "");
});

test("favorite settings are collected from the reported values", () => {
  const first = updateFavorites(
    {},
    {
      "BSH.Common.Setting.Favorite.001.Functionality": "Program",
      "BSH.Common.Setting.Favorite.001.Name": "Roast",
      "BSH.Common.Setting.Favorite.001.Program": "",
    },
  );
  assert.deepEqual(first, { "001": { functionality: "Program", name: "Roast" } });
  assert.equal(updateFavorites(first, { "BSH.Common.Setting.Favorite.001.Name": "Roast" }), first);
});

test("a favorite that isn't offered shows as its base program", () => {
  const favorite = "BSH.Common.Program.Favorite.001";
  const eco = "Dishcare.Dishwasher.Program.Eco50";
  assert.equal(programToShow(favorite, eco, [eco]), eco);
  assert.equal(programToShow(favorite, eco, [favorite, eco]), favorite);
  assert.equal(programToShow(favorite, null, [eco]), favorite);
  assert.equal(programToShow(eco, favorite, []), eco);
  assert.equal(programToShow(null, eco, [eco]), null);
});
