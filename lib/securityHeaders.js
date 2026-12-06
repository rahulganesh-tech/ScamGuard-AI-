/**
 * Applies the standard security header set to a serverless function
 * response: CSP, HSTS, X-Frame-Options, X-Content-Type-Options,
 * Referrer-Policy, and Permissions-Policy. Static-asset headers for
 * Vercel's own CDN-served files are set separately in vercel.json; this
 * covers API responses from api/plan.js (and the local dev server).
 * @param {import('http').ServerResponse} res
 */
export function applySecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Permissions-Policy",
    "geolocation=(), camera=(), microphone=(), payment=(), usb=()"
  );
  res.setHeader(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
      "img-src 'self' data:; connect-src 'self'; base-uri 'none'; " +
      "frame-ancestors 'none'; form-action 'none'; object-src 'none'"
  );
}
