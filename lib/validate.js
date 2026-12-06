// Input validation and sanitization for POST /api/plan. This is the single
// choke point where untrusted client input is type-checked, length-capped,
// and whitelisted before it is interpolated into the Gemini prompt.
import { MAX_CONTENT_LENGTH, MAX_SENDER_LENGTH, CONTENT_TYPES } from "./config.js";

/**
 * Coerces a value to a trimmed string capped at maxLength. Non-strings
 * become an empty string rather than throwing, so a malformed payload can
 * never crash validation.
 * @param {unknown} value
 * @param {number} maxLength
 * @returns {string}
 */
function clampString(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

/**
 * Validates and normalizes a POST /api/plan payload.
 * @param {unknown} payload
 * @returns {{ok: true, data: object} | {ok: false, error: string}}
 */
export function validateScanRequest(payload) {
  if (typeof payload !== "object" || payload === null) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const content = clampString(payload.content, MAX_CONTENT_LENGTH);
  if (!content) {
    return { ok: false, error: "Paste the suspicious message, email, or link first." };
  }

  const contentType = CONTENT_TYPES.includes(payload.contentType)
    ? payload.contentType
    : "Other";

  const claimedSender = clampString(payload.claimedSender, MAX_SENDER_LENGTH);

  return {
    ok: true,
    data: { content, contentType, claimedSender },
  };
}
