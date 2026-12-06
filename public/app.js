// ScamGuard AI — client-side app logic.
// Renders empty/loading/error/result states, drives the "Try demo" flow,
// and computes the deterministic, rule-based Scam Signal Score entirely in
// the browser (the "twist" feature) — kept separate from the Gemini call so
// the one numeric claim on screen is auditable, not an AI guess.

(function () {
  "use strict";

  const form = document.getElementById("scan-form");
  const contentEl = document.getElementById("content");
  const contentTypeEl = document.getElementById("contentType");
  const claimedSenderEl = document.getElementById("claimedSender");
  const charCountEl = document.getElementById("char-count");
  const scanBtn = document.getElementById("scan-btn");
  const demoBtn = document.getElementById("demo-btn");
  const clearBtn = document.getElementById("clear-btn");

  const loadingState = document.getElementById("loading-state");
  const errorState = document.getElementById("error-state");
  const errorMessage = document.getElementById("error-message");
  const emptyState = document.getElementById("empty-state");
  const resultSection = document.getElementById("result-section");
  const sourceNotice = document.getElementById("source-notice");

  const verdictBadge = document.getElementById("verdict-badge");
  const redFlagsList = document.getElementById("red-flags-list");
  const actionStepsList = document.getElementById("action-steps-list");
  const scoreRing = document.getElementById("score-ring");
  const scoreValue = document.getElementById("score-value");
  const scoreLabel = document.getElementById("score-label");
  const scoreBreakdown = document.getElementById("score-breakdown");

  const MAX_CONTENT_LENGTH = 4000;

  // ---------------------------------------------------------------------
  // Deterministic, client-side Scam Signal Score ("the twist").
  // Every category below is a known, publicly documented scam-messaging
  // pattern. Matching is plain regex against the pasted text — no model
  // call, no randomness, no network request — so re-running it on the same
  // input always gives the same score and the same visible breakdown.
  // ---------------------------------------------------------------------
  const SIGNAL_RULES = [
    {
      category: "Urgency / deadline pressure",
      points: 20,
      pattern: /\b(urgent|immediately|right away|act now|within\s+\d+\s*(hours?|hrs?|minutes?|mins?|days?)|expir(e|es|ing|ed)|last chance|final notice)\b/i,
    },
    {
      category: "Requests OTP, PIN, password, or card details",
      points: 25,
      pattern: /\b(otp|one[\s-]?time password|pin\b|cvv|card number|net\s?banking password|password|upi pin)\b/i,
    },
    {
      category: "Threat of account suspension / legal action",
      points: 15,
      pattern: /\b(block(ed)?|suspend(ed)?|deactivat(e|ed)|freeze|frozen|legal action|penalty|fine\b|arrest)\b/i,
    },
    {
      category: "Too-good-to-be-true offer or prize",
      points: 15,
      pattern: /\b(congratulations|you('|’)ve won|lottery|lucky draw|cashback|free gift|claim your prize|guaranteed)\b/i,
    },
    {
      category: "Suspicious or shortened link",
      points: 20,
      pattern: /\b(https?:\/\/)?(bit\.ly|tinyurl|t\.co|is\.gd|[a-z0-9-]+\.(xyz|top|click|loan|win))\b|http:\/\//i,
    },
    {
      category: "Generic greeting, not addressed to you by name",
      points: 10,
      pattern: /\b(dear customer|dear user|dear sir\/madam|valued customer|dear account holder)\b/i,
    },
    {
      category: "Excessive capitalization or exclamation marks",
      points: 10,
      pattern: /([A-Z]{4,}.*){2,}|!{2,}/,
    },
  ];

  const MAX_SCORE = 100;

  /**
   * Computes a deterministic 0-100 Scam Signal Score for the given text by
   * summing points for every known pattern category that matches, capped
   * at MAX_SCORE. Returns the full breakdown so every point is explainable.
   * @param {string} text
   * @returns {{score: number, label: string, breakdown: {category: string, points: number, matched: boolean}[]}}
   */
  function computeScamSignalScore(text) {
    const breakdown = SIGNAL_RULES.map((rule) => ({
      category: rule.category,
      points: rule.points,
      matched: rule.pattern.test(text),
    }));

    const rawScore = breakdown.reduce((sum, r) => (r.matched ? sum + r.points : sum), 0);
    const score = Math.min(rawScore, MAX_SCORE);

    let label = "Low signal";
    if (score >= 60) label = "High signal";
    else if (score >= 30) label = "Some signal";

    return { score, label, breakdown };
  }

  function scoreBand(score) {
    if (score >= 60) return "high-risk";
    if (score >= 30) return "some-risk";
    return "safe";
  }

  function verdictBand(verdict) {
    if (verdict === "High risk — treat with caution") return "high-risk";
    if (verdict === "Some risk signs") return "some-risk";
    return "safe";
  }

  // ---------------------------------------------------------------------
  // State management
  // ---------------------------------------------------------------------
  function showState(name) {
    loadingState.hidden = name !== "loading";
    errorState.hidden = name !== "error";
    emptyState.hidden = name !== "empty";
    resultSection.hidden = name !== "result";
  }

  function setBusy(isBusy) {
    scanBtn.disabled = isBusy;
    demoBtn.disabled = isBusy;
    scanBtn.querySelector(".btn-label").textContent = isBusy ? "Scanning…" : "Scan for risk";
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function renderResult(payload, scanText) {
    const { result, source, notice } = payload;

    if (source === "fallback" && notice) {
      sourceNotice.hidden = false;
      sourceNotice.textContent = notice;
    } else if (source === "demo") {
      sourceNotice.hidden = false;
      sourceNotice.textContent = "Showing a sample assessment (demo mode) — no AI call was made.";
    } else {
      sourceNotice.hidden = true;
    }

    const band = verdictBand(result.verdict);
    verdictBadge.textContent = result.verdict;
    verdictBadge.className = `verdict-badge ${band}`;

    redFlagsList.innerHTML = "";
    result.redFlags.forEach((flag) => {
      const li = document.createElement("li");
      const quoteHtml = flag.quote
        ? `<span class="flag-quote">"${escapeHtml(flag.quote)}"</span>`
        : "";
      li.innerHTML = `
        <span class="flag-name">${escapeHtml(flag.flag)}</span>
        ${quoteHtml}
        <span class="flag-why">${escapeHtml(flag.why)}</span>
      `;
      redFlagsList.appendChild(li);
    });

    actionStepsList.innerHTML = "";
    result.actionSteps.forEach((step) => {
      const li = document.createElement("li");
      li.textContent = step;
      actionStepsList.appendChild(li);
    });

    const signal = computeScamSignalScore(scanText);
    const signalBand = scoreBand(signal.score);
    scoreRing.className = `score-ring ${signalBand}`;
    scoreValue.textContent = String(signal.score);
    scoreLabel.textContent = signal.label;

    scoreBreakdown.innerHTML = "";
    signal.breakdown.forEach((item) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${item.matched ? "✓" : "—"} ${escapeHtml(item.category)}</span><span class="pts">${item.matched ? "+" + item.points : "0"}</span>`;
      if (!item.matched) li.style.opacity = "0.55";
      scoreBreakdown.appendChild(li);
    });

    showState("result");
  }

  async function runScan(payload, scanText) {
    showState("loading");
    setBusy(true);
    try {
      const resp = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await resp.json().catch(() => null);

      if (!resp.ok) {
        errorMessage.textContent = (data && data.error) || "Something went wrong. Please try again.";
        showState("error");
        return;
      }

      renderResult(data, scanText);
    } catch (err) {
      errorMessage.textContent = "Couldn't reach the server. Check your connection and try again.";
      showState("error");
    } finally {
      setBusy(false);
    }
  }

  // ---------------------------------------------------------------------
  // Event wiring
  // ---------------------------------------------------------------------
  contentEl.addEventListener("input", () => {
    charCountEl.textContent = `${contentEl.value.length} / ${MAX_CONTENT_LENGTH}`;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const content = contentEl.value.trim();
    if (!content) {
      errorMessage.textContent = "Paste the suspicious message, email, or link first.";
      showState("error");
      return;
    }
    const payload = {
      content,
      contentType: contentTypeEl.value,
      claimedSender: claimedSenderEl.value.trim(),
    };
    runScan(payload, content);
  });

  demoBtn.addEventListener("click", async () => {
    const DEMO_CONTENT =
      "Dear Customer, your SBI account will be BLOCKED within 24 hours due to KYC expiry. " +
      "Update immediately via http://sbi-kyc-verify.in/update or your account access will be suspended. " +
      "Do not ignore this message.";
    contentEl.value = DEMO_CONTENT;
    contentTypeEl.value = "SMS / WhatsApp message";
    claimedSenderEl.value = "SBI Bank Alert";
    charCountEl.textContent = `${DEMO_CONTENT.length} / ${MAX_CONTENT_LENGTH}`;
    await runScan({ demo: true }, DEMO_CONTENT);
  });

  clearBtn.addEventListener("click", () => {
    form.reset();
    charCountEl.textContent = `0 / ${MAX_CONTENT_LENGTH}`;
    sourceNotice.hidden = true;
    showState("empty");
  });

  showState("empty");
})();
