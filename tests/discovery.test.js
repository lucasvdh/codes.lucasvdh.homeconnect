"use strict";

const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { zipSync, strToU8 } = require("fflate");

const { discoverAppliances } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "home-connect-discovery.js"),
);
const { FEATURE_MAPPING, DEVICE_DESCRIPTION } = require("./fixtures/iddf");

const b64url = (s) => Buffer.from(s).toString("base64url");
const TOKEN = { accessToken: `${b64url("{}")}.${b64url('{"sub":"acc-1"}')}.sig`, expiresAt: 0 };
const EU = "https://eu.services.home-connect.com";
const NA = "https://na.services.home-connect.com";
const IDDF_ZIP = zipSync({
  "X_FeatureMapping.xml": strToU8(FEATURE_MAPPING),
  "X_DeviceDescription.xml": strToU8(DEVICE_DESCRIPTION),
});

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

// routes: URL -> JSON body, a Uint8Array, or a status number.
function serve(routes) {
  const requests = [];
  globalThis.fetch = async (url, init = {}) => {
    requests.push({ url, auth: init.headers?.Authorization });
    const route = routes[url];
    if (route === undefined || typeof route === "number") {
      const status = route ?? 404;
      return { ok: false, status, statusText: "Nope", json: async () => ({}), text: async () => "" };
    }
    return {
      ok: true,
      status: 200,
      json: async () => route,
      arrayBuffer: async () => route.buffer.slice(route.byteOffset, route.byteOffset + route.byteLength),
    };
  };
  return requests;
}

const account = (base) => `${base}/api/account/v2/accounts/acc-1/paired-appliances`;
const encryption = (base, haId) => `${base}/api/appliance/v2/appliances/${haId}/encryption-information`;
const iddf = (base, haId) => `${base}/api/iddf/v1/iddf/${haId}`;

test("TLS and AES appliances get their keys, host and feature map", async () => {
  const requests = serve({
    [account(EU)]: {
      appliances: [
        { haId: "111111111111", haType: "Dishwasher", brand: "BOSCH" },
        { haId: "222222222222", haType: "Washer", brand: "SIEMENS" },
      ],
    },
    [encryption(EU, "111111111111")]: { tls: { key: "tls-key" } },
    [encryption(EU, "222222222222")]: { aes: { key: "aes-key", iv: "aes-iv" } },
    [iddf(EU, "111111111111")]: IDDF_ZIP,
    [iddf(EU, "222222222222")]: IDDF_ZIP,
  });

  const [tls, aes] = await discoverAppliances(TOKEN);

  assert.equal(tls.host, "BOSCH-Dishwasher-111111111111");
  assert.equal(tls.key, "tls-key");
  assert.equal("iv" in tls, false);
  assert.equal(tls.name, "dishwasher");
  assert.equal(tls.description.model, "SMV6ZCX49E");
  assert.equal(tls.features["512"].name, "BSH.Common.Status.DoorState");

  assert.equal(aes.host, "222222222222");
  assert.equal(aes.key, "aes-key");
  assert.equal(aes.iv, "aes-iv");

  assert.ok(requests.every((r) => r.auth === `Bearer ${TOKEN.accessToken}`));
});

test("an account in the NA region is found after the EU one fails", async () => {
  const requests = serve({
    [account(EU)]: 404,
    [account(NA)]: { appliances: [{ haId: "333333333333", haType: "Oven", brand: "BOSCH" }] },
    [encryption(NA, "333333333333")]: { tls: { key: "k" } },
    [iddf(NA, "333333333333")]: IDDF_ZIP,
  });
  const [oven] = await discoverAppliances(TOKEN);
  assert.equal(oven.haId, "333333333333");
  assert.ok(requests.slice(1).every((r) => r.url.startsWith(NA)));
});

test("progress is reported per step", async () => {
  serve({
    [account(EU)]: { appliances: [{ haId: "1", haType: "Hood", brand: "NEFF" }] },
    [encryption(EU, "1")]: { tls: { key: "k" } },
    [iddf(EU, "1")]: IDDF_ZIP,
  });
  const messages = [];
  await discoverAppliances(TOKEN, (m) => messages.push(m));
  assert.deepEqual(messages, [
    "Looking up your Home Connect account…",
    "Fetching keys for NEFF Hood…",
    "Fetching feature map for NEFF Hood…",
  ]);
});

test("discovery explains why it found nothing", async () => {
  serve({});
  await assert.rejects(discoverAppliances(TOKEN), /either the EU or US region/);

  serve({ [account(EU)]: { appliances: [] } });
  await assert.rejects(discoverAppliances(TOKEN), /No appliances are paired/);

  serve({ [account(EU)]: {} });
  await assert.rejects(discoverAppliances(TOKEN), /No appliances are paired/);
});

test("an appliance without keys or feature map stops discovery with its haId", async () => {
  const one = { [account(EU)]: { appliances: [{ haId: "444444444444", haType: "Dryer", brand: "BOSCH" }] } };

  serve({ ...one, [encryption(EU, "444444444444")]: {} });
  await assert.rejects(discoverAppliances(TOKEN), /444444444444: no encryption information/);

  serve({ ...one, [encryption(EU, "444444444444")]: 500 });
  await assert.rejects(discoverAppliances(TOKEN), /encryption-information failed: 500/);

  serve({ ...one, [encryption(EU, "444444444444")]: { tls: { key: "k" } }, [iddf(EU, "444444444444")]: 403 });
  await assert.rejects(discoverAppliances(TOKEN), /444444444444: IDDF download failed \(403/);
});
