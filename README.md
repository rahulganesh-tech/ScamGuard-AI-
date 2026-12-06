# ScamGuard AI

**AI Scam Shield: Detect, Explain & Prevent Digital Scams**
Built for **PromptWars × Sphoorthy Engineering College** (Hack2Skill × Google Developer Community)

Live demo: **[ADD YOUR VERCEL URL HERE AFTER DEPLOY]**

---

## 1. Problem Statement & Target User

> *"Build an AI-powered solution that can identify and assess digital scams such as phishing messages, fraudulent websites, fake offers, suspicious emails, and social-engineering attempts. The solution should explain why content appears risky and help users make safer decisions through clear, actionable guidance."*

**Target user:** an everyday smartphone user in India — someone who receives SMS, WhatsApp, or email messages claiming to be from a bank, delivery service, or government body, and has seconds to decide whether to trust it, click a link, or share an OTP.

**Core pain:** most people can't explain *why* a message feels suspicious, and by the time they're unsure, the scam has already created urgency pressure. There's no quick, login-free way to paste a message and get a plain-language second opinion before acting.

## 2. Solution Overview

ScamGuard AI is a single-page, no-login web app. The user pastes a suspicious message (or email, or link), picks its type, and optionally names who it claims to be from. Within seconds they get:

1. A cautious **risk verdict** (never "this IS a scam" — always framed as risk assessment).
2. **Red flags** grounded in the actual text they pasted, each with a quoted phrase and a plain-language reason.
3. Concrete **action steps** — what to do right now, including India's official cybercrime reporting channel.
4. A **Scam Signal Score** (0–100) — a second, independent check computed entirely in the browser from known public scam-pattern categories, with every point explained.

A **"Try demo"** button runs the entire flow with sample data and a sample result — no API key, no login, works even if the AI backend is down.

## 3. Features Mapped to the Problem Statement

| Problem statement asks for... | ScamGuard AI feature |
|---|---|
| Identify and assess digital scams (phishing, fraud, fake offers, social engineering) | Gemini-powered content analysis across SMS/WhatsApp, email, website/link, social media, and transcribed calls |
| Explain why content appears risky | Red-flags list quoting the actual pasted text, each with a plain-language reason |
| Help users make safer decisions through clear, actionable guidance | Action-steps list with concrete next moves, including the National Cyber Crime Helpline (1930) and cybercrime.gov.in |
| (Original twist, still on-topic) | Deterministic, client-side **Scam Signal Score** — an auditable, non-AI second opinion using public scam-pattern rules, shown with a full point-by-point breakdown |

Every feature maps directly to the challenge brief. No unrelated extras were added.

## 4. Tech Stack

- **Frontend:** Plain HTML, CSS, and vanilla JavaScript (no framework, no build step) — one page, fast to load, nothing to compile.
- **Backend:** A single Vercel serverless function (`api/plan.js`), Node.js, **zero npm dependencies** — only Node's built-in `http`/`fetch`.
- **AI:** Google **Gemini API** (`gemini-2.0-flash`), called **only from the serverless function**, never from browser code.
- **Hosting:** **Vercel** — `public/` is served as static assets by Vercel's CDN; `api/plan.js` runs as a Node serverless function; `vercel.json` adds security headers to every response since Vercel's CDN serves static files directly rather than through our own code.
- **Testing:** Node's built-in test runner (`node --test`) — 19 tests, no test framework dependency.

## 5. How Google Antigravity Was Used (Prompting Workflow)

This project was built through an iterative, prompt-driven workflow:

1. **Scaffold prompt** — described the problem statement, target user, and the proven architecture pattern (zero-dependency Node, server-side-only Gemini calls, graceful fallback) to generate the initial file structure adapted for Vercel's serverless model instead of a long-running server.
2. **Core-feature prompt** — generated `lib/gemini.js`'s prompt-engineering: a strict-JSON contract (verdict / redFlags / actionSteps) with explicit safety rules (never claim certainty, never explain how to build a more convincing scam, always ground flags in the actual pasted text).
3. **Twist prompt** — asked for a feature that is clearly original but still on-topic: the deterministic, rule-based Scam Signal Score, specified to run client-side with zero AI involvement so its one numeric claim is fully auditable.
4. **Hardening prompt** — asked for security headers, input validation/caps, a request body size limit, and a guaranteed fallback path so the UI never shows a blank screen or a raw error.
5. **Verification prompt** — ran the full test suite, a headless Playwright pass over every UI state (empty, loading, demo, manual scan, error), and a scripted WCAG contrast check before any contrast claim was written into this document.

Full prompt log: see `PROMPTS.md`.

## 6. Project Structure

```
scamguard-ai/
├── api/
│   └── plan.js            # Vercel serverless function: POST /api/plan
├── lib/
│   ├── config.js           # Shared constants (limits, timeouts, MIME types)
│   ├── securityHeaders.js  # CSP/HSTS/etc. for API responses
│   ├── validate.js         # Input validation for the scan request
│   ├── gemini.js           # Prompt building + Gemini call + shape validation
│   └── sampleData.js       # Demo input + fallback result (no key needed)
├── public/
│   ├── index.html           # Single page (served by Vercel's CDN)
│   ├── styles.css           # WCAG AA-checked palette
│   └── app.js                # UI state machine + client-side Scam Signal Score
├── server/
│   └── dev.js                # Local-only dev server (reuses lib/ + api/plan.js)
├── test/
│   └── plan.test.js          # 19 tests: validation, API, headers, fallback
├── vercel.json                # Security headers for static assets
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── PROMPTS.md
```

## 7. Setup Steps

### Local development
```bash
npm install          # no dependencies to install — present for completeness
cp .env.example .env # optionally add your own GEMINI_API_KEY
npm run dev           # starts the local dev server at http://localhost:8080
npm test               # runs the 19-test suite
```

Without a `GEMINI_API_KEY`, the app still works end-to-end — every scan falls back to the sample result with a clear on-screen notice, and the demo button always works regardless.

### Deploying to Vercel
1. Push this repo to GitHub: `https://github.com/rahulganesh-tech/ScamGuard-AI-.git`
2. In Vercel, **Import Project** from that GitHub repo.
3. Vercel auto-detects `public/` as static output and `api/plan.js` as a serverless function — no build configuration needed.
4. In **Project Settings → Environment Variables**, add `GEMINI_API_KEY` with your own key. Never commit it.
5. Deploy. Copy the live URL into this README's demo link above.

## 8. Live Demo Link

**[ADD YOUR VERCEL URL HERE AFTER DEPLOY]**

---

## Security

- Gemini is called **only** from `api/plan.js` (server-side); the API key never reaches the browser.
- Full security header set on every response: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Request body size is capped (12KB) and rejected with `413` before parsing.
- All user input is type-checked, trimmed, and length-capped (`lib/validate.js`) before it is ever interpolated into a prompt.
- Any Gemini failure (missing key, timeout, quota, malformed response) is caught and routed to a labeled fallback result — never a blank screen or a raw error message.

## Testing

19/19 tests passing (`npm test`), covering:
- Input validation (empty content, oversized content, unknown content types, sender trimming)
- Gemini prompt construction and response shape validation
- The `/api/plan` HTTP contract: method restriction, demo mode, empty/malformed/oversized bodies, the no-key fallback path, and security headers on both API and static responses

A full headless-browser pass (Playwright) was also run manually over the live UI: empty state → demo flow → manual scan (fallback path) → empty-submit error state, confirming **zero console errors** at every step.

## Accessibility (WCAG 2.1 AA)

Every text/background color pair in `public/styles.css` was verified **numerically** with a script implementing the WCAG relative-luminance contrast formula — not eyeballed — before being written into the CSS. All text pairs meet the 4.5:1 AA minimum; the input/card border color meets the 3:1 non-text UI-component minimum. The computed ratios are recorded as a comment at the top of `styles.css` for the evaluator to check directly.

The page also includes: a skip-to-content link, `aria-live` status region, `role="alert"` on the error state, labeled form fields, and a `prefers-reduced-motion` fallback for the loading spinner.

## Hackathon Scored Signals Scorecard

| Signal | How this project addresses it |
|---|---|
| **Technical Implementation** | Zero-dependency Node serverless function, strict-JSON Gemini contract with shape validation, clean separation of concerns across `lib/` |
| **Innovation & Creativity** | The Scam Signal Score — a deterministic, auditable, client-side second opinion that complements rather than duplicates the AI verdict |
| **Practical Impact** | Solves one specific decision a real user faces in under 5 seconds, with India-specific reporting guidance (1930 / cybercrime.gov.in) |
| **Completeness & Compliance** | Working demo with no key/login, graceful fallback on every failure path, full docs, 19 passing tests, numerically-verified accessibility |
| Security | Server-only API key, full security header set, input caps, CSP |
| Efficiency | No framework, no build step, no dependencies — minimal cold-start and payload size on Vercel |
| Testing | 19 automated tests + manual Playwright QA across every UI state |
| Accessibility | WCAG AA contrast verified by script, semantic landmarks, `aria-live`, reduced-motion support |
| Problem Statement Alignment | Every feature traces directly back to the brief (see section 3) |

## Safety Guardrails

- The AI is explicitly instructed to **never** provide instructions for crafting more convincing scams or bypassing detection — only protective, user-facing guidance.
- The AI is instructed to **never claim certainty** ("this IS a scam") — only to assess and explain risk, since a false negative or false positive both carry real cost.
- Red flags must be grounded in the actual pasted content; the model is instructed not to invent patterns that aren't present in the text.

## Conclusion

ScamGuard AI focuses on one decision, for one user, solved end to end: *"Is this message safe to act on?"* — answered in seconds, explained in plain language, backed by both an AI reading and an independent, auditable rule-based score, with no account required to get there.
