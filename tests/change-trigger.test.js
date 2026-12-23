"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { ChangeTracker, changeToken } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "change-trigger.js"),
);

test("a change reported twice fires once", () => {
  const changes = new ChangeTracker();
  assert.equal(changes.isNew("light", true), true);
  assert.equal(changes.isNew("light", true), false);
  assert.equal(changes.isNew("light", false), true);
  assert.equal(changes.isNew("other", false), true);
});

test("a boolean token stays a boolean, anything else is text", () => {
  assert.equal(changeToken(true), true);
  assert.equal(changeToken(false), false);
  assert.equal(changeToken("FanStage02"), "FanStage02");
});
