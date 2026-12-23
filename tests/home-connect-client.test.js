"use strict";

/**
 * Unit tests for HomeConnectClient, run against the compiled output in
 * .homeybuild (`npm test` compiles first). The real socket module is swapped
 * for a fake so no appliance or network is needed.
 */

const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { EventEmitter } = require("events");

const BUILD = path.resolve(__dirname, "..", ".homeybuild", "lib");

/** Minimal stand-in for a `ws` WebSocket. */
class FakeWs extends EventEmitter {
  constructor() {
    super();
    this.readyState = 1; // OPEN
    this.sent = [];
    this.terminated = false;
    this.pings = 0;
    this.answersPings = true;
  }
  ping() {
    this.pings++;
    if (this.answersPings) this.emit("pong");
  }
  send(text) {
    this.sent.push(JSON.parse(text));
  }
  // Graceful close: like the real thing, frames already in flight can still
  // arrive afterwards. No "close" event until the peer answers.
  close() {
    this.readyState = 2; // CLOSING
  }
  terminate() {
    this.terminated = true;
    this.readyState = 3; // CLOSED
    this.emit("close", 1006, Buffer.from(""));
  }
}

let sockets = [];
let clients = [];
let openDelay = null;

require.cache[require.resolve(path.join(BUILD, "home-connect-socket.js"))] = {
  exports: {
    openConnection: async () => {
      if (openDelay) await openDelay;
      const ws = new FakeWs();
      sockets.push(ws);
      return { ws, codec: null };
    },
  },
};

const { ApplianceRejectedError, HomeConnectClient } = require(
  path.join(BUILD, "home-connect-client.js"),
);

const frame = (msg) => Buffer.from(JSON.stringify(msg));
const initialValues = (data = [{ edMsgID: 100 }]) =>
  frame({ sID: 7, msgID: 1, resource: "/ei/initialValues", version: 2, action: "POST", data });
const servicesResponse = (msgID = 100) =>
  frame({
    sID: 7,
    msgID,
    resource: "/ci/services",
    version: 1,
    action: "RESPONSE",
    data: [
      { service: "ci", version: 3 },
      { service: "ro", version: 1 },
    ],
  });

function newClient({ features = {}, ...options } = {}) {
  const client = new HomeConnectClient({ features }, options);
  clients.push(client);
  const events = { errors: [], closes: 0, connected: 0 };
  client.on("error", (err) => events.errors.push(err));
  client.on("close", () => events.closes++);
  client.on("connected", () => events.connected++);
  return { client, events };
}

afterEach(() => {
  for (const client of clients) client.close();
});

beforeEach(() => {
  clients = [];
  sockets = [];
  openDelay = null;
});

test("handshake: answers initialValues, then requests services and state", async () => {
  const { client, events } = newClient();
  await client.connect();
  const [ws] = sockets;

  ws.emit("message", initialValues());
  assert.equal(ws.sent[0].action, "RESPONSE");
  assert.equal(ws.sent[0].resource, "/ei/initialValues");
  assert.deepEqual(
    { resource: ws.sent[1].resource, sID: ws.sent[1].sID, msgID: ws.sent[1].msgID },
    { resource: "/ci/services", sID: 7, msgID: 100 },
  );

  ws.emit("message", servicesResponse());
  const resources = ws.sent.map((m) => m.resource);
  assert.ok(resources.includes("/ci/authentication"));
  assert.ok(resources.includes("/ro/allMandatoryValues"));
  assert.equal(ws.sent.find((m) => m.resource === "/ci/info").version, 3);
  assert.equal(events.connected, 1);
  assert.equal(client.connected, true);
});

test("regression 1.4.0: a frame arriving after close() does not throw", async () => {
  // A device reconnect (e.g. new mDNS address) closes the client mid-handshake;
  // the /ci/services RESPONSE was already in flight on the closing socket.
  const { client, events } = newClient();
  await client.connect();
  const [ws] = sockets;
  ws.emit("message", initialValues());
  const sentBefore = ws.sent.length;

  client.close();
  assert.doesNotThrow(() => ws.emit("message", servicesResponse()));
  assert.equal(ws.sent.length, sentBefore, "a closed client must not answer");
  assert.equal(events.errors.length, 0);
  assert.equal(events.connected, 0);
});

test("close() while the socket is still opening terminates that socket", async () => {
  let release;
  openDelay = new Promise((resolve) => (release = resolve));
  const { client } = newClient();
  const connecting = client.connect();
  client.close();
  release();
  await connecting;

  assert.equal(sockets.length, 1);
  assert.equal(sockets[0].terminated, true);
  assert.equal(client.connected, false);
});

test("an exception while handling a frame becomes an error event and a close", async () => {
  const { client, events } = newClient();
  await client.connect();
  const [ws] = sockets;

  // initialValues without data makes the handshake code throw.
  assert.doesNotThrow(() => ws.emit("message", initialValues(null)));
  assert.equal(events.errors.length, 1);
  assert.equal(ws.terminated, true);
  assert.equal(events.closes, 1, "close lets the device schedule a reconnect");
  assert.equal(client.connected, false);
});

test("no error listener: a failing frame still does not throw", async () => {
  const client = new HomeConnectClient({ features: {} });
  await client.connect();
  const [ws] = sockets;
  assert.doesNotThrow(() => ws.emit("message", initialValues(null)));
  assert.equal(ws.terminated, true);
});

const HEARTBEAT_MS = 1_000;

async function connectedClient(options) {
  const setup = newClient({ heartbeatMs: HEARTBEAT_MS, ...options });
  await setup.client.connect();
  const [ws] = sockets;
  ws.emit("message", initialValues());
  ws.emit("message", servicesResponse());
  return { ...setup, ws };
}

test("regression: a connection that goes silent without a close is terminated", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const { client, events, ws } = await connectedClient();
  ws.answersPings = false;

  t.mock.timers.tick(HEARTBEAT_MS);
  assert.equal(ws.pings, 1);
  assert.equal(events.closes, 0);

  t.mock.timers.tick(HEARTBEAT_MS);
  assert.equal(ws.terminated, true);
  assert.equal(events.closes, 1, "close lets the device schedule a reconnect");
  assert.equal(client.connected, false);
});

test("an idle appliance that answers pings stays connected", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const { client, events, ws } = await connectedClient();
  for (let i = 0; i < 10; i++) t.mock.timers.tick(HEARTBEAT_MS);
  assert.equal(ws.pings, 10);
  assert.equal(events.closes, 0);
  client.close();
});

test("values count as a sign of life when pings go unanswered", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const { client, events, ws } = await connectedClient();
  ws.answersPings = false;
  for (let i = 0; i < 5; i++) {
    t.mock.timers.tick(HEARTBEAT_MS);
    ws.emit("message", frame({ sID: 7, msgID: 50 + i, resource: "/ro/values", version: 1, action: "NOTIFY", data: [] }));
  }
  assert.equal(events.closes, 0);
  client.close();
});

test("a handshake that never finishes is given up, although pings are answered", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const { client, events } = newClient({ heartbeatMs: HEARTBEAT_MS });
  await client.connect();
  const [ws] = sockets;
  ws.emit("message", initialValues());
  t.mock.timers.tick(HEARTBEAT_MS);
  t.mock.timers.tick(HEARTBEAT_MS);
  assert.equal(ws.terminated, true);
  assert.equal(events.closes, 1);
  assert.match(client.lastError.message, /handshake timed out/);
});

test("close() stops the heartbeat", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const { client, ws } = await connectedClient();
  client.close();
  for (let i = 0; i < 3; i++) t.mock.timers.tick(HEARTBEAT_MS);
  assert.equal(ws.pings, 0);
  assert.equal(ws.terminated, false);
});

test("regression: a repeated description change is reported once", async () => {
  const features = { 256: { name: "BSH.Common.Root.ActiveProgram", access: "readWrite" } };
  const { client, ws } = await connectedClient({ features });
  let changes = 0;
  client.on("description", () => changes++);
  const describe = (msgID, access) =>
    ws.emit("message", frame({ sID: 7, msgID, resource: "/ro/descriptionChange", version: 1, action: "NOTIFY", data: [{ uid: 256, access }] }));

  describe(60, "READ");
  describe(61, "READ");
  describe(62, "READ");
  assert.equal(changes, 1);
  describe(63, "READWRITE");
  assert.equal(changes, 2);
  client.close();
});

test("a refused write is reported with what was written", async () => {
  const { client, ws } = await connectedClient();
  const refused = [];
  client.on("writeRejected", (code, data) => refused.push({ code, data }));
  const answerLastWrite = (extra) => {
    const { msgID } = ws.sent[ws.sent.length - 1];
    ws.emit("message", frame({ sID: 7, msgID, resource: "/ro/values", version: 1, action: "RESPONSE", ...extra }));
  };

  await client.setValue(539, 2);
  answerLastWrite({});
  assert.deepEqual(refused, []);

  await client.setValue(539, 1);
  answerLastWrite({ code: 400 });
  assert.deepEqual(refused, [{ code: 400, data: [{ uid: 539, value: 1 }] }]);
  client.close();
});

test("the selected and base program are kept by uid, a refused select is told apart", async () => {
  const client = new HomeConnectClient({
    features: {
      257: { name: "BSH.Common.Root.SelectedProgram" },
      32773: { name: "BSH.Common.Option.BaseProgram" },
      32828: { name: "BSH.Common.Program.Favorite.001" },
      8196: { name: "Dishcare.Dishwasher.Program.Eco50" },
    },
  });
  await client.connect();
  const ws = sockets.at(-1);
  ws.emit("message", initialValues());
  ws.emit("message", servicesResponse());
  ws.emit(
    "message",
    frame({
      sID: 7,
      msgID: 2,
      resource: "/ro/values",
      version: 1,
      action: "NOTIFY",
      data: [
        { uid: 257, value: 32828 },
        { uid: 32773, value: 8196 },
      ],
    }),
  );
  assert.equal(client.selectedProgramUid, 32828);
  assert.equal(client.baseProgramUid, 8196);

  const refused = client.selectProgram(8196);
  const request = ws.sent.at(-1);
  ws.emit("message", frame({ ...request, action: "RESPONSE", data: [], code: 526 }));
  await assert.rejects(refused, ApplianceRejectedError);
  client.close();
});
