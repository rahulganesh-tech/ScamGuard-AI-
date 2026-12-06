// Builds the scam-assessment prompt and calls the Gemini API server-side.
// The API key never leaves this module.
import {
  GEMINI_API_KEY,
  GEMINI_MODEL,
  GEMINI_TIMEOUT_MS,
  GEMINI_TEMPERATURE,
  GEMINI_ERROR_SNIPPET_LENGTH,
} from "./config.js";

/**
 * Builds the production prompt sent to Gemini for a validated scan request.
 * @param {{content: string, contentType: string, claimedSender: string}} data
 * @returns {string}
 */
export function buildPrompt({ content, contentType, claimedSender }) {
  const senderLine = claimedSender
    ? `The sender claims to be: "${claimedSender}".`
    : "No claimed sender was given.";

  return `You are a careful, defensive digital-safety assistant helping an everyday user assess a message they received, so they can make a safer decision. You are NOT a legal authority and must never claim certainty that something is or isn't a scam — only assess risk and explain your reasoning.

Content type: ${contentType}
${senderLine}

The user pasted this content exactly as received:
"""
${content}
"""

Generate a complete assessment as STRICT JSON with exactly this shape (no markdown, no commentary, JSON only):

{
  "verdict": "<one of: 'Likely safe', 'Some risk signs', 'High risk — treat with caution'>",
  "redFlags": [
    { "flag": "<short name of the risk pattern found>", "quote": "<a short exact phrase quoted from the pasted content that shows this pattern, or empty string if none quotes well>", "why": "<plain-language reason this pattern increases risk>" }
  ],
  "actionSteps": [
    "<a concrete, specific next action the user should take right now>"
  ]
}

Rules:
1. "verdict" must be one of the exact three strings above — never claim certainty ("this IS a scam"); always frame as risk assessment.
2. "redFlags" must have 2-6 entries when any risk signs exist, grounded in the actual pasted content (quote real phrases when possible) — never invent a flag that isn't actually present in the text. If the content genuinely shows no risk signs, return a single entry explaining why it looks low-risk instead.
3. "actionSteps" must have 4-6 entries, concrete and specific to this content (e.g. "Do not click the link in this message", "Call your bank directly using the number on your card, not any number in this message", "Report this to the National Cyber Crime Helpline (1930) or cybercrime.gov.in", "Do not share any OTP, PIN, or password with anyone who contacts you first").
4. Never explain HOW to craft a more convincing scam, never suggest ways to bypass detection, and never provide technical exploit details — only user-facing protective guidance.
5. Plain language only — no unexplained jargon, no fabricated statistics.
6. Return ONLY the JSON object. No markdown fences, no explanation, no leading or trailing text.`;
}

/**
 * Checks that a parsed Gemini response has the required shape: a valid
 * verdict string and non-empty redFlags/actionSteps arrays. Anything that
 * fails this is treated as a failure and routed to the fallback result,
 * never rendered as-is.
 * @param {unknown} result
 * @returns {boolean}
 */
export function isValidScanShape(result) {
  if (typeof result !== "object" || result === null) return false;
  const validVerdicts = ["Likely safe", "Some risk signs", "High risk — treat with caution"];
  if (!validVerdicts.includes(result.verdict)) return false;
  return (
    Array.isArray(result.redFlags) &&
    result.redFlags.length > 0 &&
    Array.isArray(result.actionSteps) &&
    result.actionSteps.length > 0
  );
}

/**
 * Strips a leading/trailing markdown code fence from a model response, if
 * present, so JSON.parse never trips on ```json ... ``` wrapping.
 * @param {string} text
 * @returns {string}
 */
function stripMarkdownFence(text) {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
}

/**
 * Calls the Gemini API with a bounded timeout and returns a validated scan
 * result. Any failure (missing key, network error, timeout, invalid shape)
 * throws, so the caller can fall back to the sample result — this function
 * never returns a partially-formed or unvalidated result.
 * @param {{content: string, contentType: string, claimedSender: string}} data
 * @returns {Promise<object>}
 */
export async function callGemini(data) {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY not configured");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(data) }] }],
        generationConfig: { temperature: GEMINI_TEMPERATURE, responseMimeType: "application/json" },
      }),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(`Gemini API error ${resp.status}: ${text.slice(0, GEMINI_ERROR_SNIPPET_LENGTH)}`);
    }

    const json = await resp.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error("Gemini response missing text content");

    const parsed = JSON.parse(stripMarkdownFence(rawText));
    if (!isValidScanShape(parsed)) throw new Error("Gemini response failed shape validation");

    return parsed;
  } finally {
    clearTimeout(timeout);
  }
}
