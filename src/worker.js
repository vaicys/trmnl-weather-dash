/**
 * Cloudflare Worker entry point — live MeteoSwiss + optional Manegg SBB/ZVV dashboard.
 *
 * GET query parameters:
 *   - ?transit=1         Include live Manegg departures (S4 → Zürich HB, 70 → Wollishofen, >= +8m)
 *   - ?plz=8041          Override Swiss postal code (default: 8041 Zürich Manegg)
 *   - ?format=html|json|fragment   Output format (default: html)
 *   - ?mock=<scenario>   Optional mock scenario override for design testing
 */

import { fetchMeteoSwiss } from "./meteoswiss.js";
import { fetchManeggTransit } from "./transit.js";
import { MOCK_SCENARIOS, MOCK_TRANSIT_STATES } from "./mock-data.js";
import { DASHBOARD_CSS, renderDashboardFragment } from "./render.js";

function respond(data, { showTransit, format, cacheSeconds }) {
  const cacheControl = cacheSeconds > 0 ? `public, max-age=${cacheSeconds}` : "no-store";
  const inner = renderDashboardFragment(data, { showTransit });

  if (format === "json") {
    return new Response(JSON.stringify({ ...data, showTransit, html: `<style>${DASHBOARD_CSS}</style>${inner}` }), {
      headers: {
        "content-type": "application/json; charset=UTF-8",
        "cache-control": cacheControl,
      },
    });
  }

  const body =
    format === "fragment"
      ? `<style>${DASHBOARD_CSS}</style>${inner}`
      : `<!DOCTYPE html>
<html lang="lt">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TRMNL Weather — Manegg</title>
  <style>
    html, body { width: 100%; height: 100%; margin: 0; background: #fff; }
    ${DASHBOARD_CSS}
  </style>
</head>
<body>
${inner}
</body>
</html>`;

  return new Response(body, {
    headers: {
      "content-type": "text/html; charset=UTF-8",
      "cache-control": cacheControl,
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const showTransit = url.searchParams.get("transit") === "1" || url.searchParams.get("transit") === "true";
    const format = url.searchParams.get("format") || "html";
    const mockKey = url.searchParams.get("mock");

    // Optional mock mode for design/regression checks
    if (mockKey && MOCK_SCENARIOS[mockKey]) {
      const transitState = url.searchParams.get("transitState");
      const base = MOCK_SCENARIOS[mockKey];
      const data = {
        ...base,
        transit: (transitState && MOCK_TRANSIT_STATES[transitState]) || base.transit,
      };
      return respond(data, { showTransit, format, cacheSeconds: 0 });
    }

    // Short edge cache (60s with live transit, 180s for weather-only), keyed by canonical URL
    const cacheSeconds = showTransit ? 60 : 180;
    const cache = typeof caches !== "undefined" ? caches.default : null;
    const cacheKey = cache ? new Request(url.toString(), { method: "GET" }) : null;
    if (cache && cacheKey) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    }

    const plz = url.searchParams.get("plz") || "8041";

    try {
      const [weather, transit] = await Promise.all([
        fetchMeteoSwiss({ plz }),
        showTransit ? fetchManeggTransit() : Promise.resolve(null),
      ]);

      const data = { ...weather, transit };
      const response = respond(data, { showTransit, format, cacheSeconds });

      if (cache && cacheKey && ctx?.waitUntil) {
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
      return response;
    } catch (err) {
      return new Response(`Weather service error: ${err?.message || "unknown error"}`, {
        status: 502,
        headers: { "content-type": "text/plain; charset=UTF-8", "cache-control": "no-store" },
      });
    }
  },
};
