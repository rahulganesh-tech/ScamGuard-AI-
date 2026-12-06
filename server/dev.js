// Local-only dev server. Vercel itself serves public/ and api/plan.js
// directly in production — this file exists purely so `npm run dev` and
// the test suite have something to run locally, reusing the exact same
// lib/ handler logic (validation, Gemini call, security headers) that
// api/plan.js uses in production. Nothing here is deployed.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applySecurityHeaders } from "../lib/securityHeaders.js";
import { DEV_SERVER_PORT, MIME_TYPES, STATIC_CACHE_CONTROL } from "../lib/config.js";
import planHandler from "../api/plan.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "..", "public");

/**
 * Serves a file from public/ with the right MIME type, or 404s. Guards
 * against path traversal by resolving against PUBLIC_DIR and checking the
 * resolved path still lives inside it.
 * @param {import('http').ServerResponse} res
 * @param {string} urlPath
 */
function serveStatic(res, urlPath) {
  const safePath = urlPath === "/" ? "/index.html" : urlPath;
  const resolved = path.join(PUBLIC_DIR, safePath);

  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }

  fs.readFile(resolved, (err, data) => {
    if (err) {
      res.statusCode = 404;
      res.end("Not found");
      return;
    }
    const ext = path.extname(resolved);
    res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
    res.setHeader("Cache-Control", STATIC_CACHE_CONTROL);
    res.statusCode = 200;
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = req.url.split("?")[0];

  if (urlPath === "/api/plan") {
    await planHandler(req, res);
    return;
  }

  applySecurityHeaders(res);
  serveStatic(res, urlPath);
});

// Only auto-listen on the fixed dev port when this file is run directly
// (`npm run dev`) — not when the test suite imports `server` to drive its
// own ephemeral port, which would otherwise collide on DEV_SERVER_PORT.
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  server.listen(DEV_SERVER_PORT, () => {
    console.log(`ScamGuard AI dev server running at http://localhost:${DEV_SERVER_PORT}`);
  });
}

export default server;
