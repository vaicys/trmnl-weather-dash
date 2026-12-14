#!/usr/bin/env node
/**
 * Zero-dependency local Node.js dev server.
 * Runs the exact Cloudflare Worker (src/worker.js) at `/` and serves preview.html at `/preview`.
 *
 * Usage:
 *   node scripts/dev-server.js
 *   Open http://127.0.0.1:8787/          (live dashboard HTML)
 *   Open http://127.0.0.1:8787/?transit=1
 *   Open http://127.0.0.1:8787/preview   (interactive device & scenario preview)
 */

import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { handleRequest } from "../src/handler.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 8787);

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);

  if (url.pathname === "/preview" || url.pathname === "/preview.html") {
    const html = readFileSync(resolve(ROOT, "dist/preview.html"), "utf8");
    res.writeHead(200, { "content-type": "text/html; charset=UTF-8", "cache-control": "no-store" });
    res.end(html);
    return;
  }

  try {
    const webReq = new Request(url.toString(), { method: req.method });
    const webRes = await handleRequest(webReq, {}, { waitUntil: () => {} });
    res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
    res.end(await webRes.text());
  } catch (err) {
    res.writeHead(500, { "content-type": "text/plain; charset=UTF-8" });
    res.end(err?.stack || String(err));
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Live dashboard:  http://127.0.0.1:${PORT}/?transit=1`);
  console.log(`Device preview:  http://127.0.0.1:${PORT}/preview`);
});
