import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import server from "../server/dev.js";
import { validateScanRequest } from "../lib/validate.js";
import { isValidScanShape, buildPrompt } from "../lib/gemini.js";
import { SAMPLE_SCAN_RESULT } from "../lib/sampleData.js";

let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

after(() => {
  server.close();
});

// --- validate.js --------------------------------------------------------

test("validateScanRequest rejects non-object payloads", () => {
  const result = validateScanRequest(null);
  assert.equal(result.ok, false);
});

test("validateScanRequest rejects empty content", () => {
  const result = validateScanRequest({ content: "   " });
  assert.equal(result.ok, false);
  assert.match(result.error, /paste the suspicious/i);
});

test("validateScanRequest defaults an unknown contentType to Other", () => {
  const result = validateScanRequest({ content: "hello", contentType: "Not a real type" });
  assert.equal(result.ok, true);
  assert.equal(result.data.contentType, "Other");
});

test("validateScanRequest clamps oversized content", () => {
  const longText = "a".repeat(5000);
  const result = validateScanRequest({ content: longText });
  assert.equal(result.ok, true);
  assert.equal(result.data.content.length, 4000);
});

test("validateScanRequest trims and caps claimedSender", () => {
  const result = validateScanRequest({ content: "hi", claimedSender: "  Bank  " });
  assert.equal(result.ok, true);
  assert.equal(result.data.claimedSender, "Bank");
});

// --- gemini.js ------------------------------------------------------------

test("buildPrompt embeds the pasted content and claimed sender", () => {
  const prompt = buildPrompt({ content: "click here now", contentType: "Email", claimedSender: "Amazon" });
  assert.match(prompt, /click here now/);
  assert.match(prompt, /Amazon/);
});

test("buildPrompt handles a missing claimed sender", () => {
  const prompt = buildPrompt({ content: "hi", contentType: "Email", claimedSender: "" });
  assert.match(prompt, /No claimed sender was given/);
});

test("isValidScanShape accepts a well-formed result", () => {
  assert.equal(isValidScanShape(SAMPLE_SCAN_RESULT), true);
});

test("isValidScanShape rejects a bad verdict", () => {
  assert.equal(isValidScanShape({ ...SAMPLE_SCAN_RESULT, verdict: "Definitely a scam" }), false);
});

test("isValidScanShape rejects empty redFlags", () => {
  assert.equal(isValidScanShape({ ...SAMPLE_SCAN_RESULT, redFlags: [] }), false);
});

test("isValidScanShape rejects non-object input", () => {
  assert.equal(isValidScanShape(null), false);
  assert.equal(isValidScanShape("string"), false);
});

// --- /api/plan over HTTP ---------------------------------------------------

test("GET /api/plan is rejected with 405", async () => {
  const resp = await fetch(`${baseUrl}/api/plan`, { method: "GET" });
  assert.equal(resp.status, 405);
  assert.equal(resp.headers.get("allow"), "POST");
});

test("POST /api/plan with demo:true returns the sample result with no key needed", async () => {
  const resp = await fetch(`${baseUrl}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ demo: true }),
  });
  assert.equal(resp.status, 200);
  const body = await resp.json();
  assert.equal(body.source, "demo");
  assert.deepEqual(body.result, SAMPLE_SCAN_RESULT);
});

test("POST /api/plan with empty content returns 400", async () => {
  const resp = await fetch(`${baseUrl}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: "" }),
  });
  assert.equal(resp.status, 400);
});

test("POST /api/plan with malformed JSON returns 400", async () => {
  const resp = await fetch(`${baseUrl}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not json",
  });
  assert.equal(resp.status, 400);
});

test("POST /api/plan with no GEMINI_API_KEY falls back to the sample result, never a raw error", async () => {
  const resp = await fetch(`${baseUrl}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: "Dear Customer, your account is blocked, click here now" }),
  });
  assert.equal(resp.status, 200);
  const body = await resp.json();
  assert.equal(body.source, "fallback");
  assert.ok(body.notice);
  assert.deepEqual(body.result, SAMPLE_SCAN_RESULT);
});

test("POST /api/plan response carries security headers", async () => {
  const resp = await fetch(`${baseUrl}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ demo: true }),
  });
  assert.equal(resp.headers.get("x-content-type-options"), "nosniff");
  assert.equal(resp.headers.get("x-frame-options"), "DENY");
  assert.ok(resp.headers.get("content-security-policy"));
});

test("static files are served with security headers", async () => {
  const resp = await fetch(`${baseUrl}/index.html`);
  assert.equal(resp.status, 200);
  assert.equal(resp.headers.get("x-frame-options"), "DENY");
  assert.match(resp.headers.get("content-type"), /text\/html/);
});

test("an oversized request body is rejected with 413", async () => {
  const resp = await fetch(`${baseUrl}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: "a".repeat(20000) }),
  });
  assert.equal(resp.status, 413);
});
