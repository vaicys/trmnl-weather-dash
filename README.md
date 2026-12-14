# TRMNL Weather Dashboard

Weather dashboard, powered by live **MeteoSwiss** weather data and **SBB/ZVV** transit schedule.

## Endpoints & Query Parameters

- `/` — Live weather only
- `/?transit=1` — Add custom local transit schedule
- `&format=html|fragment|json` — Output format (default: `html`)

## Local Development

```bash
# Run local server (Node 18+): live at http://127.0.0.1:8787/, preview at /preview
node scripts/dev-server.js

# Rebuild standalone preview.html after editing src/
node scripts/build.js
```
