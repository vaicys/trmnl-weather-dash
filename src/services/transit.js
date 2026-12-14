/**
 * Live SBB / ZVV transit client via transport.opendata.ch.
 * Filters to next departures per line starting at >= +8 minutes from now,
 * preserving live delays and cancellations (showCancelled=1).
 */

import { zurichParts } from "./meteoswiss.js";

const BASE_URL = "https://transport.opendata.ch/v1/stationboard";
const MIN_BUFFER_MINUTES = 8;

const TRANSIT_HEADERS = {
  "user-agent": "trmnl-weather-dash/1.0 (+https://github.com)",
  accept: "application/json",
};

const STATIONBOARD_FIELDS = [
  "stationboard/name",
  "stationboard/category",
  "stationboard/number",
  "stationboard/to",
  "stationboard/stop/departure",
  "stationboard/stop/delay",
  "stationboard/stop/cancelled",
];

function stationboardUrl(station, transportations) {
  const params = new URLSearchParams({
    station,
    limit: "24",
    showCancelled: "1",
  });
  transportations.forEach((t) => params.append("transportations[]", t));
  STATIONBOARD_FIELDS.forEach((f) => params.append("fields[]", f));
  return `${BASE_URL}?${params.toString()}`;
}

const TRAIN_BOARD_URL = stationboardUrl("Zürich Manegg", ["train"]);
const BUS_BOARD_URL = stationboardUrl("Zürich, Manegg", ["bus"]);

/**
 * Filters and normalizes stationboard entries for a specific line & direction.
 */
export function parseLineDepartures(boardJson, { lineLabel, matchLine, matchTo }, now = new Date()) {
  const entries = boardJson?.stationboard || [];
  const cutoffMs = now.getTime() + MIN_BUFFER_MINUTES * 60_000;
  const departures = [];
  let disruption = false;

  for (const entry of entries) {
    const name = String(entry.name || "").trim();
    const number = String(entry.number || "").trim();
    const to = String(entry.to || "").trim();

    if (!matchLine(name, number, entry.category)) continue;
    if (!matchTo(to)) continue;

    const depIso = entry.stop?.departure;
    if (!depIso) continue;

    const scheduledMs = Date.parse(depIso);
    const delayMin = Number.isFinite(entry.stop?.delay) ? entry.stop.delay : 0;
    const effectiveMs = scheduledMs + delayMin * 60_000;
    const cancelled = Boolean(entry.stop?.cancelled);

    // Apply >= +8 min walking buffer (use scheduled time for cancelled runs)
    const compareMs = cancelled ? scheduledMs : effectiveMs;
    if (compareMs < cutoffMs) continue;

    if (cancelled || delayMin >= 5) disruption = true;

    // depIso is already in local Europe/Zurich time ("YYYY-MM-DDTHH:MM:SS+0100")
    const time = depIso.length >= 16 && depIso[10] === "T"
      ? depIso.slice(11, 16)
      : zurichParts(scheduledMs).time;

    departures.push({
      time,
      ts: scheduledMs,
      delayMin,
      cancelled,
    });

    if (departures.length >= 6) break;
  }

  return { line: lineLabel, disruption, departures };
}

/**
 * Fetches live departures for configured train and bus lines.
 */
export async function fetchTransit(now = new Date()) {
  const cfCache = { cacheTtl: 30, cacheEverything: true };
  const [trainRes, busRes] = await Promise.allSettled([
    fetch(TRAIN_BOARD_URL, { headers: TRANSIT_HEADERS, cf: cfCache }),
    fetch(BUS_BOARD_URL, { headers: TRANSIT_HEADERS, cf: cfCache }),
  ]);

  const [trainJson, busJson] = await Promise.all([
    trainRes.status === "fulfilled" && trainRes.value.ok ? trainRes.value.json() : null,
    busRes.status === "fulfilled" && busRes.value.ok ? busRes.value.json() : null,
  ]);

  const s4 = parseLineDepartures(
    trainJson,
    {
      lineLabel: "S4",
      matchLine: (name, number, cat) =>
        /^S\s*4$/i.test(name) || (String(cat).toUpperCase() === "S" && number === "4"),
      matchTo: (to) => /Zürich\s+HB/i.test(to),
    },
    now
  );

  const bus70 = parseLineDepartures(
    busJson,
    {
      lineLabel: "70",
      matchLine: (name, number) => /\b70\b/.test(name) || number === "70",
      matchTo: (to) => /Wollishofen|Morgental/i.test(to),
    },
    now
  );

  return { s4, bus70 };
}
