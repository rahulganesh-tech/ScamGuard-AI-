/**
 * Shared configuration constants for Raksha AI. Centralized here so every
 * limit, timeout, and tunable value has one name and one source of truth —
 * no magic numbers scattered across the codebase.
 */
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
export const GEMINI_MODEL = "gemini-2.0-flash";
export const GEMINI_TIMEOUT_MS = 15000;
export const GEMINI_TEMPERATURE = 0.7;
export const GEMINI_ERROR_SNIPPET_LENGTH = 200; // chars of an error body to log, never more

export const MAX_REQUEST_BODY_BYTES = 12 * 1024; // 12KB — a pasted message/email is small text, never more
export const MAX_CONTENT_LENGTH = 4000; // pasted message/email text
export const MAX_SENDER_LENGTH = 200;

export const DEV_SERVER_PORT = 8080;

// Whitelisted content types a user can flag the pasted content as.
export const CONTENT_TYPES = [
  "SMS / WhatsApp message",
  "Email",
  "Website or link",
  "Social media message",
  "Phone call (transcribed)",
  "Other",
];

export const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

export const STATIC_CACHE_CONTROL = "public, max-age=300";
