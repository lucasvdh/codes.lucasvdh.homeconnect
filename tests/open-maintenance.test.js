"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { OpenMaintenance } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "open-maintenance.js"),
);

const SALT = "Dishcare.Dishwasher.Event.SaltLack";

test("maintenance that clears later was carried out, once", () => {
  const open = new OpenMaintenance();
  open.raise(SALT, 0);
  assert.equal(open.clear(SALT, 60_000), true);
  assert.equal(open.clear(SALT, 61_000), false);
});

test("an event that clears right after it was raised was only acknowledged", () => {
  const open = new OpenMaintenance();
  open.raise(SALT, 0);
  assert.equal(open.clear(SALT, 500), false);
  assert.equal(open.has(SALT), false);
});

test("an event that was never raised is not resolved", () => {
  assert.equal(new OpenMaintenance().clear(SALT, 60_000), false);
});

test("open maintenance survives a restart", () => {
  const before = new OpenMaintenance();
  before.raise(SALT, 0);
  const after = new OpenMaintenance(JSON.parse(JSON.stringify(before.toStore())));
  assert.equal(after.clear(SALT, 3_600_000), true);
  assert.deepEqual(after.toStore(), {});
});
