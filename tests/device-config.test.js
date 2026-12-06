"use strict";

/** Merging a device's stored config with the app's, incl. the <= 1.4.2 host migration. */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const {
  mergeStoredConfig,
  normalizeDeviceConfig,
  normalizeDeviceConfigs,
  deriveHaId,
  configChanged,
} = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "device-config.js"),
);

const base = (over = {}) => ({
  name: "dishwasher",
  haId: "123456789012",
  host: "BOSCH-Dishwasher-123456789012",
  key: "k1",
  description: { type: "Dishwasher", brand: "BOSCH", model: "SBV6ZCX10E", version: "1", revision: "0" },
  features: { 1: { name: "a" } },
  ...over,
});

test("first init: take the app's config", () => {
  const r = mergeStoredConfig(undefined, base());
  assert.equal(r.changed, true);
  assert.equal(r.config.host, "BOSCH-Dishwasher-123456789012");
});

test("no config anywhere stays empty", () => {
  assert.deepEqual(mergeStoredConfig(undefined, undefined), { config: undefined, changed: false });
});

test("migration: an IP pinned into host moves to address, the name comes back", () => {
  const r = mergeStoredConfig(base({ host: "192.168.1.40" }), base());
  assert.equal(r.changed, true);
  assert.equal(r.config.host, "BOSCH-Dishwasher-123456789012");
  assert.equal(r.config.address, "192.168.1.40");
});

test("an IP the user imported on purpose stays the host", () => {
  const r = mergeStoredConfig(base({ host: "192.168.1.40" }), base({ host: "192.168.1.40" }));
  assert.equal(r.changed, false);
  assert.equal(r.config.host, "192.168.1.40");
});

test("new keys from the app are taken, the learned address is kept", () => {
  const r = mergeStoredConfig(base({ address: "192.168.1.40" }), base({ key: "k2" }));
  assert.equal(r.changed, true);
  assert.equal(r.config.key, "k2");
  assert.equal(r.config.address, "192.168.1.40");
});

test("unchanged config is not rewritten", () => {
  const r = mergeStoredConfig(base({ address: "192.168.1.40" }), base());
  assert.equal(r.changed, false);
  assert.equal(r.config.address, "192.168.1.40");
});

const imported = (over = {}) => {
  const { haId, ...rest } = base(over);
  return rest;
};

test("an imported appliance gets its haId from the trailing serial of the host", () => {
  assert.equal(normalizeDeviceConfig(imported()).haId, "123456789012");
  assert.equal(deriveHaId({ host: "123456789012" }), "123456789012");
  assert.equal(deriveHaId({ host: "BOSCH-Dishwasher-123456789012 " }), "123456789012");
  assert.equal(deriveHaId({ host: "192.168.1.20" }), "192.168.1.20");
  assert.equal(deriveHaId({ host: "x", haId: "given" }), "given");
});

test("an empty iv is left out, a real one is kept", () => {
  assert.equal("iv" in normalizeDeviceConfig(imported({ iv: "" })), false);
  assert.equal(normalizeDeviceConfig(imported({ iv: "abc" })).iv, "abc");
});

test("only the fields the app uses are kept from an imported appliance", () => {
  const cfg = normalizeDeviceConfig(imported({ extra: "ignored" }));
  assert.deepEqual(Object.keys(cfg).sort(), ["description", "features", "haId", "host", "key", "name"]);
});

test("an incomplete appliance names its position and what is missing", () => {
  assert.throws(() => normalizeDeviceConfig(null, 2), /appliance #3: expected an object/);
  assert.throws(() => normalizeDeviceConfig(imported({ key: "" })), /appliance #1: missing or empty "key"/);
  assert.throws(() => normalizeDeviceConfig(imported({ host: 5 })), /missing or empty "host"/);
  assert.throws(() => normalizeDeviceConfig(imported({ description: null })), /missing "description" block/);
  assert.throws(() => normalizeDeviceConfig(imported({ features: undefined })), /missing "features" map/);
});

test("a devices.json must be a non-empty list", () => {
  assert.throws(() => normalizeDeviceConfigs({}), /JSON array/);
  assert.throws(() => normalizeDeviceConfigs([]), /empty/);
  assert.throws(() => normalizeDeviceConfigs([imported(), { name: "b" }]), /appliance #2/);
  assert.equal(normalizeDeviceConfigs([imported(), imported({ name: "b" })]).length, 2);
});

test("configChanged notices new keys, a new description revision or other features", () => {
  assert.equal(configChanged(base(), base()), false);
  assert.equal(configChanged(base(), base({ name: "renamed", host: "10.0.0.2" })), false);
  assert.equal(configChanged(base(), base({ key: "k2" })), true);
  assert.equal(configChanged(base(), base({ iv: "new" })), true);
  assert.equal(configChanged(base(), base({ description: { ...base().description, revision: "1" } })), true);
  assert.equal(configChanged(base(), base({ features: { 1: { name: "a" }, 2: { name: "b" } } })), true);
});
