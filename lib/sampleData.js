// Sample scan request + result used by the "Try demo" button and by the
// fallback path when Gemini is unavailable (no key, quota, timeout). Keeping
// this as real-shaped data — not a stub — means the demo always shows the
// full UI working end to end with no key and no login.

export const SAMPLE_SCAN_INPUT = {
  contentType: "SMS / WhatsApp message",
  claimedSender: "SBI Bank Alert",
  content:
    "Dear Customer, your SBI account will be BLOCKED within 24 hours due to KYC expiry. " +
    "Update immediately via http://sbi-kyc-verify.in/update or your account access will be suspended. " +
    "Do not ignore this message.",
};

export const SAMPLE_SCAN_RESULT = {
  verdict: "High risk — treat with caution",
  redFlags: [
    {
      flag: "Urgency and fear pressure",
      quote: "will be BLOCKED within 24 hours",
      why: "Scams manufacture a tight deadline so you act before thinking it through or checking with the bank directly.",
    },
    {
      flag: "Look-alike link, not the bank's real domain",
      quote: "http://sbi-kyc-verify.in/update",
      why: "Real banks don't send KYC links on domains like this. It mimics the bank's name but isn't sbi.co.in.",
    },
    {
      flag: "Unsolicited request to 'update' sensitive details",
      quote: "Update immediately via",
      why: "Banks do not ask you to re-verify your KYC or account details through a link texted to you.",
    },
    {
      flag: "Generic greeting",
      quote: "Dear Customer",
      why: "Your bank already knows your name. Generic greetings are common in mass-sent scam blasts.",
    },
  ],
  actionSteps: [
    "Do not click the link in this message.",
    "Do not enter any account number, card number, OTP, or password on any page it leads to.",
    "If you're worried about your account, open your bank's official app or call the number printed on your card — never a number from this message.",
    "Report this to the National Cyber Crime Helpline (1930) or at cybercrime.gov.in.",
    "Delete the message once reported, and warn anyone else who may have received the same text.",
  ],
};
