# TRMNL Weather Dashboard (Manegg)

Minimalist 1-bit e-ink weather dashboard for **TRMNL OG** (scales to TRMNL X), powered by live **MeteoSwiss** (PLZ `8041` + SwissMetNet `SMA`/`REH`) and optional **SBB/ZVV** Manegg departures (`S4` → Zürich HB, Bus `70` → Wollishofen).

Deployed as a Cloudflare Pages Function (`functions/index.js` → `src/worker.js`).

## Endpoints & Query Parameters

- `/` — Live weather only
- `/?transit=1` — Live weather + next 6 Manegg departures (≥ +8 min)
- `&plz=8041` — Override Swiss postal code
- `&format=html|fragment|json` — Output format (default: `html`)
- `&mock=<scenario>` — Render a mock scenario (`sunny-steady`, `light-rain-clearing`, `heavy-rain-windy`, `busy-day`, `thunderstorm`, `cold-front`)

## Local Development

```bash
# Run local server (Node 18+): live at http://127.0.0.1:8787/, preview at /preview
node scripts/dev-server.js

# Rebuild standalone preview.html after editing src/
node scripts/build.js
```
