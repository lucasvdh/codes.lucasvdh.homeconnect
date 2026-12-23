"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { withCommonEvents } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "common-events.js"),
);

test("regression: a finished or aborted program is not reported as a problem", () => {
  const events = withCommonEvents({});
  assert.deepEqual(events["BSH.Common.Event.ProgramFinished"], { ignore: true });
  assert.deepEqual(events["BSH.Common.Event.ProgramAborted"], { ignore: true });
});

test("a driver's own mapping wins over the shared one", () => {
  const own = { triggerKey: "programFinishedEvent" };
  assert.equal(withCommonEvents({ "BSH.Common.Event.ProgramFinished": own })["BSH.Common.Event.ProgramFinished"], own);
});

test("the driver's events are kept and real problems stay unmapped", () => {
  const events = withCommonEvents({ "Dishcare.Dishwasher.Event.SaltLack": { triggerKey: "saltLack" } });
  assert.equal(events["Dishcare.Dishwasher.Event.SaltLack"].triggerKey, "saltLack");
  assert.equal(events["BSH.Common.Event.AquaStopOccured"], undefined);
});
