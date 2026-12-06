# PROMPTS.md — Key Prompts Log

This file logs the key prompts used to build ScamGuard AI, as required by the hackathon's documentation guidelines. No API keys or secrets appear below.

---

## 1. Scaffold prompt

> Build ScamGuard AI for the "AI Scam Shield: Detect, Explain & Prevent Digital Scams" challenge, reusing the same proven architecture as prior rounds: zero-dependency Node.js, Gemini called only server-side, one-click demo mode that needs no key or login, graceful fallback on any AI failure, responsive clean UI with clear empty/loading/error states, no console errors. Deploy target is Vercel instead of Cloud Run, so adapt the architecture to Vercel serverless functions (`api/*.js`) with `public/` served as static assets, rather than a long-running HTTP server.

## 2. Core-feature prompt (Gemini integration)

> Design the Gemini prompt for scam-content analysis. It must return strict JSON only: a cautious verdict (never claiming certainty), 2–6 red flags each grounded in a real quoted phrase from the pasted content with a plain-language reason, and 4–6 concrete action steps including India's official reporting channel (cybercrime.gov.in / 1930 helpline). Explicitly forbid the model from explaining how to craft a more convincing scam or bypass detection — output must be protective guidance only.

## 3. Twist prompt (Scam Signal Score)

> Add one original twist, same principle as prior rounds (Celebration AI's Budget Rebalancer, Saans AI's Daily Exposure Budget): a deterministic, rule-based, client-side-only numeric score — not AI-generated — so it's auditable rather than a model guess. Base it on known public scam-pattern categories (urgency language, OTP/PIN requests, suspicious links, too-good-to-be-true offers, threats of suspension, generic greetings, excessive caps/punctuation), each worth fixed points, capped at 100, with every category's match/no-match and point value visible to the user.

## 4. Hardening prompt

> Add the full security header set (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy) to every API response, and add the Vercel-specific equivalent for static assets via `vercel.json` since Vercel's CDN serves `public/` directly rather than through our own code. Cap the request body size and reject oversized payloads before parsing. Make sure any Gemini failure — missing key, timeout, quota, malformed JSON — always falls back to a labeled sample result, never a blank screen or raw error.

## 5. Verification prompt

> Before writing any accessibility claim into the README or CSS, compute the actual WCAG contrast ratios with a script implementing the relative-luminance formula — do not eyeball colors. Then run the full automated test suite, and a headless Playwright pass over the live UI covering: initial empty state, the demo flow end to end, a manual scan exercising the no-API-key fallback path, and the empty-submit error state — confirming zero console errors at every step before considering the build done.

## 6. Mid-build correction

> (User supplied the real GitHub repo URL mid-build: `https://github.com/rahulganesh-tech/ScamGuard-AI-.git`) — triggered an immediate rebrand from the placeholder project name "Raksha AI" to "ScamGuard AI" across `package.json` and all subsequently written files, including preserving the repo's exact name and trailing hyphen.

---

## Reminder for submission

Before finishing, prepare all three submission links:
1. Public GitHub repo — `https://github.com/rahulganesh-tech/ScamGuard-AI-`
2. Live deployed app (Vercel) — add once deployed
3. LinkedIn post about the project
