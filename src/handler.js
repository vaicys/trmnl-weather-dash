/**
 * Core HTTP request handler — TRMNL Weather Dash.
 *
 * GET query parameters:
 *   - ?transit=1         Include live transit departures (>= +8m)
 *   - ?plz=8041          Override Swiss postal code
 *   - ?format=html|json|fragment   Output format (default: html)
 *   - ?mock=<scenario>   Optional mock scenario override for design testing
 */

import { CONFIG } from "./config.js";
import { fetchMeteoSwiss } from "./services/meteoswiss.js";
import { fetchTransit } from "./services/transit.js";
import {
  renderDashboardDocument,
  renderStyledFragment,
} from "./ui/render.js";

function respond(data, { showTransit, format, cacheSeconds }) {
  const cacheControl = cacheSeconds > 0 ? `public, max-age=${cacheSeconds}` : "no-store";

  if (format === "json") {
    const html = renderStyledFragment(data, { showTransit });
    return new Response(JSON.stringify({ ...data, showTransit, html }), {
      headers: {
        "content-type": "application/json; charset=UTF-8",
        "cache-control": cacheControl,
      },
    });
  }

  const body =
    format === "fragment"
      ? renderStyledFragment(data, { showTransit })
      : renderDashboardDocument(data, { showTransit });

  return new Response(body, {
    headers: {
      "content-type": "text/html; charset=UTF-8",
      "cache-control": cacheControl,
    },
  });
}

export async function handleRequest(request, env, ctx) {
    const url = new URL(request.url);
    const showTransit = url.searchParams.get("transit") === "1" || url.searchParams.get("transit") === "true";
    const format = url.searchParams.get("format") || "html";
    const mockKey = url.searchParams.get("mock");

    // Optional mock mode for design/regression checks (lazy-loaded)
    if (mockKey) {
      const { MOCK_SCENARIOS, MOCK_TRANSIT_STATES } = await import("./fixtures/scenarios.js");
      if (MOCK_SCENARIOS[mockKey]) {
        const transitState = url.searchParams.get("transitState");
        const base = MOCK_SCENARIOS[mockKey];
        const data = {
          ...base,
          transit: (transitState && MOCK_TRANSIT_STATES[transitState]) || base.transit,
        };
        return respond(data, { showTransit, format, cacheSeconds: 0 });
      }
    }

    // Short edge cache (60s with live transit, 180s for weather-only), keyed by canonical URL
    const cacheSeconds = showTransit ? 60 : 180;
    const cache = typeof caches !== "undefined" ? caches.default : null;
    const cacheKey = cache ? new Request(url.toString(), { method: "GET" }) : null;
    if (cache && cacheKey) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    }

    const plz = url.searchParams.get("plz") || CONFIG.weather.plz;

    try {
      const [weather, transit] = await Promise.all([
        fetchMeteoSwiss({ plz }),
        showTransit ? fetchTransit() : Promise.resolve(null),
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
}
