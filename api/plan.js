// Vercel serverless function: POST /api/plan
// Validates the incoming scan request, calls Gemini, and falls back to a
// clearly-labeled sample result on any failure (missing key, timeout,
// malformed model output) so the user never sees a blank screen or a raw
// error. Mirrors the same handler shape the local dev server uses.
import { applySecurityHeaders } from "../lib/securityHeaders.js";
import { validateScanRequest } from "../lib/validate.js";
import { callGemini } from "../lib/gemini.js";
import { MAX_REQUEST_BODY_BYTES } from "../lib/config.js";
import { SAMPLE_SCAN_RESULT } from "../lib/sampleData.js";

/**
 * Reads and JSON-parses a Vercel/Node request body, enforcing a byte cap so
 * an oversized payload is rejected before it is ever parsed.
 * @param {import('http').IncomingMessage} req
 * @returns {Promise<unknown>}
 */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    let tooLarge = false;
    const chunks = [];
    req.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_REQUEST_BODY_BYTES) {
        // Keep draining the socket instead of destroying it mid-request:
        // an abrupt destroy races the client's own write and surfaces as a
        // connection reset rather than a clean 413 response.
        tooLarge = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (tooLarge) {
        reject(new Error("PAYLOAD_TOO_LARGE"));
        return;
      }
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", reject);
  });
}

/**
 * Vercel serverless function handler for POST /api/plan.
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 */
export default async function handler(req, res) {
  applySecurityHeaders(res);
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.statusCode = 405;
    res.end(JSON.stringify({ error: "Method not allowed. Use POST." }));
    return;
  }

  let payload;
  try {
    payload = await readJsonBody(req);
  } catch (err) {
    res.statusCode = err.message === "PAYLOAD_TOO_LARGE" ? 413 : 400;
    res.end(
      JSON.stringify({
        error:
          err.message === "PAYLOAD_TOO_LARGE"
            ? "Request body too large."
            : "Request body must be valid JSON.",
      })
    );
    return;
  }

  // Demo mode: client asks for the sample result explicitly, no Gemini call.
  if (payload && payload.demo === true) {
    res.statusCode = 200;
    res.end(JSON.stringify({ result: SAMPLE_SCAN_RESULT, source: "demo" }));
    return;
  }

  const validation = validateScanRequest(payload);
  if (!validation.ok) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: validation.error }));
    return;
  }

  try {
    const result = await callGemini(validation.data);
    res.statusCode = 200;
    res.end(JSON.stringify({ result, source: "gemini" }));
  } catch (err) {
    // Any Gemini failure (no key, timeout, bad shape, quota) falls back to
    // the sample result rather than surfacing a raw error to the user.
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        result: SAMPLE_SCAN_RESULT,
        source: "fallback",
        notice: "Live AI analysis is unavailable right now, so here is a sample assessment instead.",
      })
    );
  }
}
