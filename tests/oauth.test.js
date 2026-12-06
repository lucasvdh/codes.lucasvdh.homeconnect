"use strict";

const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const path = require("path");

const {
  createPkce,
  buildAuthorizeUrl,
  parseRedirectUrl,
  jwtSubject,
  exchangeCode,
  refreshAccessToken,
  REDIRECT_URI,
} = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "home-connect-oauth.js"),
);

const REDIRECT = "hcauth://auth/prod?code=abc123&state=xyz789&grant_type=authorization_code";
const b64url = (s) => Buffer.from(s).toString("base64url");
const jwt = (payload) => `${b64url('{"alg":"none"}')}.${b64url(JSON.stringify(payload))}.sig`;

test("the PKCE challenge is the S256 hash of the verifier", () => {
  const pkce = createPkce();
  const expected = crypto.createHash("sha256").update(pkce.verifier).digest("base64url");
  assert.equal(pkce.challenge, expected);
  for (const value of Object.values(pkce)) assert.match(value, /^[A-Za-z0-9_-]+$/);
  assert.notEqual(createPkce().state, pkce.state);
});

test("the authorize URL carries the PKCE values and the hcauth redirect", () => {
  const pkce = createPkce();
  const url = new URL(buildAuthorizeUrl(pkce, "client-1"));
  assert.equal(url.searchParams.get("client_id"), "client-1");
  assert.equal(url.searchParams.get("code_challenge"), pkce.challenge);
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("state"), pkce.state);
  assert.equal(url.searchParams.get("redirect_uri"), REDIRECT_URI);
});

test("parseRedirectUrl reads code and state from the redirect", () => {
  assert.deepEqual(parseRedirectUrl(REDIRECT), { code: "abc123", state: "xyz789" });
});

test("parseRedirectUrl copes with what people paste (#21)", () => {
  const pasted = {
    "surrounding whitespace": `  ${REDIRECT}\n`,
    "surrounding text": `Failed to launch '${REDIRECT}' because the scheme does not have a registered handler.`,
    "URL-encoded": encodeURIComponent(REDIRECT),
    "URL-encoded twice": encodeURIComponent(encodeURIComponent(REDIRECT)),
    "HTML-escaped ampersands": REDIRECT.replace(/&/g, "&amp;"),
    "upper-case scheme": REDIRECT.replace("hcauth", "HCAUTH"),
  };
  for (const [label, text] of Object.entries(pasted)) {
    assert.deepEqual(parseRedirectUrl(text), { code: "abc123", state: "xyz789" }, label);
  }
});

test("parseRedirectUrl explains what is wrong with the pasted text", () => {
  assert.throws(() => parseRedirectUrl("   "), /Paste the hcauth/);
  assert.throws(
    () => parseRedirectUrl("https://api.home-connect.com/security/oauth/authorize?client_id=x"),
    /login page/,
  );
  assert.throws(() => parseRedirectUrl("hcauth://auth/prod"), /no '\?code=/);
  assert.throws(() => parseRedirectUrl("hcauth://auth/prod?state=xyz"), /No 'code' parameter/);
  assert.throws(() => parseRedirectUrl("hcauth://auth/prod?code=abc"), /No 'state' parameter/);
  assert.throws(
    () => parseRedirectUrl("hcauth://auth/prod?error=access_denied&error_description=Cancelled"),
    /Authorization failed: access_denied Cancelled/,
  );
});

test("jwtSubject reads the sub claim", () => {
  assert.equal(jwtSubject(jwt({ sub: "account-42", exp: 1 })), "account-42");
});

test("jwtSubject decodes base64url payloads", () => {
  const sub = "??>>~~";
  assert.match(jwt({ sub }).split(".")[1], /[-_]/);
  assert.equal(jwtSubject(jwt({ sub })), sub);
});

test("jwtSubject refuses tokens without a subject", () => {
  assert.throws(() => jwtSubject("not-a-jwt"), /not a JWT/);
  assert.throws(() => jwtSubject(jwt({ exp: 1 })), /no 'sub' claim/);
});

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function tokenEndpoint(response) {
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url, form: Object.fromEntries(init.body) });
    return response;
  };
  return sent;
}

const tokenResponse = (json) => ({ ok: true, json: async () => json });

test("exchangeCode sends the code with the PKCE verifier and returns the tokens", async () => {
  const sent = tokenEndpoint(tokenResponse({ access_token: "a", refresh_token: "r", expires_in: 60 }));
  const before = Date.now();
  const tokens = await exchangeCode("abc123", "verifier", "client-1");
  assert.equal(sent[0].url, "https://api.home-connect.com/security/oauth/token");
  assert.deepEqual(sent[0].form, {
    grant_type: "authorization_code",
    client_id: "client-1",
    code: "abc123",
    code_verifier: "verifier",
    redirect_uri: REDIRECT_URI,
  });
  assert.equal(tokens.accessToken, "a");
  assert.equal(tokens.refreshToken, "r");
  assert.ok(tokens.expiresAt >= before + 60_000 && tokens.expiresAt <= Date.now() + 60_000);
});

test("refreshAccessToken sends the refresh token", async () => {
  const sent = tokenEndpoint(tokenResponse({ access_token: "b", expires_in: 1 }));
  const tokens = await refreshAccessToken("r", "client-1");
  assert.deepEqual(sent[0].form, { grant_type: "refresh_token", client_id: "client-1", refresh_token: "r" });
  assert.equal(tokens.refreshToken, undefined);
});

test("a refused token request reports the status and the server's answer", async () => {
  tokenEndpoint({ ok: false, status: 400, text: async () => '{"error":"invalid_grant"}' });
  await assert.rejects(refreshAccessToken("old", "client-1"), /token request failed: 400 .*invalid_grant/);
});
