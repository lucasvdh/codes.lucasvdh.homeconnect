"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const path = require("path");

const { AesHmacCodec, b64urlDecode } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "aes-hmac-codec.js"),
);

const PSK = crypto.randomBytes(32);
const IV = crypto.randomBytes(16);
const TO_APPLIANCE = 0x45;
const FROM_APPLIANCE = 0x43;

// The appliance's side of the protocol, written from the frame description, not from the codec.
function appliance(psk = PSK, iv = IV) {
  const hmac = (key, msg) => crypto.createHmac("sha256", key).update(msg).digest();
  const encKey = hmac(psk, Buffer.from("ENC"));
  const macKey = hmac(psk, Buffer.from("MAC"));
  const mac = (dir, prev, enc) => hmac(macKey, Buffer.concat([iv, Buffer.from([dir]), prev, enc])).subarray(0, 16);
  let txIv = iv, rxIv = iv, txMac = Buffer.alloc(16), rxMac = Buffer.alloc(16);
  return {
    send(text, padLen, lastByte) {
      const plain = Buffer.from(text);
      padLen ??= 16 - (plain.length % 16) || 16;
      if (padLen === 1) padLen += 16;
      const pad = Buffer.concat([Buffer.alloc(padLen - 1), Buffer.from([lastByte ?? padLen])]);
      const cipher = crypto.createCipheriv("aes-256-cbc", encKey, txIv).setAutoPadding(false);
      const enc = Buffer.concat([cipher.update(Buffer.concat([plain, pad])), cipher.final()]);
      txIv = enc.subarray(-16);
      txMac = mac(FROM_APPLIANCE, txMac, enc);
      return Buffer.concat([enc, txMac]);
    },
    receive(frame) {
      const enc = frame.subarray(0, -16);
      const expected = mac(TO_APPLIANCE, rxMac, enc);
      assert.deepEqual(frame.subarray(-16), expected, "HMAC of the frame sent to the appliance");
      rxMac = expected;
      const decipher = crypto.createDecipheriv("aes-256-cbc", encKey, rxIv).setAutoPadding(false);
      const plain = Buffer.concat([decipher.update(enc), decipher.final()]);
      rxIv = enc.subarray(-16);
      const padLen = plain[plain.length - 1];
      assert.equal(plain[plain.length - padLen], 0x00, "first pad byte");
      return plain.subarray(0, plain.length - padLen).toString();
    },
  };
}

const MESSAGES = ["", "{}", "x".repeat(15), "x".repeat(16), "x".repeat(31), '{"sID":1,"msgID":2,"resource":"/ro/values"}'];

test("frames sent to the appliance decrypt on its side, chained over several messages", () => {
  const codec = new AesHmacCodec(PSK, IV);
  const peer = appliance();
  for (const message of MESSAGES) {
    const frame = codec.encrypt(message);
    assert.equal(frame.length % 16, 0);
    assert.equal(peer.receive(frame), message);
  }
});

test("a message one byte short of a block gets a whole extra block of padding", () => {
  const frame = new AesHmacCodec(PSK, IV).encrypt("x".repeat(15));
  assert.equal(frame.length, 32 + 16);
});

test("frames from the appliance decrypt, chained over several messages", () => {
  const codec = new AesHmacCodec(PSK, IV);
  const peer = appliance();
  for (const message of MESSAGES) {
    assert.equal(codec.decrypt(peer.send(message)), message);
  }
});

test("a tampered frame is refused", () => {
  const frame = appliance().send('{"value":1}');
  frame[0] ^= 0x01;
  assert.throws(() => new AesHmacCodec(PSK, IV).decrypt(frame), /HMAC mismatch/);
});

test("a frame out of order is refused, because the HMAC chains", () => {
  const peer = appliance();
  peer.send("first");
  assert.throws(() => new AesHmacCodec(PSK, IV).decrypt(peer.send("second")), /HMAC mismatch/);
});

test("a frame under another key is refused", () => {
  const frame = appliance(crypto.randomBytes(32)).send("hello");
  assert.throws(() => new AesHmacCodec(PSK, IV).decrypt(frame), /HMAC mismatch/);
});

test("frames of an impossible length are refused", () => {
  const codec = new AesHmacCodec(PSK, IV);
  assert.throws(() => codec.decrypt(Buffer.alloc(16)), /bad frame length 16/);
  assert.throws(() => codec.decrypt(Buffer.alloc(40)), /bad frame length 40/);
});

test("a pad length of 0 or beyond the plaintext is refused", () => {
  for (const lastByte of [0, 17]) {
    const frame = appliance().send("", 16, lastByte);
    assert.throws(() => new AesHmacCodec(PSK, IV).decrypt(frame), /bad padding/, String(lastByte));
  }
});

test("b64urlDecode reads unpadded base64url keys", () => {
  const key = crypto.randomBytes(32);
  assert.deepEqual(b64urlDecode(key.toString("base64url")), key);
  assert.deepEqual(b64urlDecode("-_8"), Buffer.from([0xfb, 0xff]));
});
