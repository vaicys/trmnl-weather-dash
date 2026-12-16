/**
 * Live MeteoSwiss hybrid weather data client for TRMNL Weather Dash.
 *
 * Combines:
 *  1. Official SwissMetNet (SMN) 10-minute live station observations (VQHA80.csv)
 *     for freshest real-time precipitation, wind speed, and wind gusts (SMA / REH).
 *  2. MeteoSwiss localized PLZ 8041 forecast (plzDetail) for current icon,
 *     10-min localized precipitation, remaining-day hourly temps, and 3-hourly transitions.
 */

import { CONFIG } from "../config.js";

const SMN_STATION_URL = (station) => {
  const s = String(station).toLowerCase();
  return `https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/${s}/ogd-smn_${s}_t_now.csv`;
};
const PLZ_DETAIL_URL = (plz) =>
  `https://app-prod-ws.meteoswiss-app.ch/v1/plzDetail?plz=${String(plz).padEnd(6, "0")}`;

const METEO_HEADERS = {
  "user-agent": "trmnl-weather-dash/1.0 (+https://github.com)",
  accept: "application/json, text/plain, */*",
};

const ZURICH_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: CONFIG.timezone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * Formats a Date (or epoch ms) into local Europe/Zurich parts.
 */
export function zurichParts(input) {
  const date = input instanceof Date ? input : new Date(input);
  let year = "0000", month = "00", day = "00", hour = "00", minute = "00";
  for (const p of ZURICH_FMT.formatToParts(date)) {
    if (p.type === "year") year = p.value;
    else if (p.type === "month") month = p.value;
    else if (p.type === "day") day = p.value;
    else if (p.type === "hour") hour = p.value;
    else if (p.type === "minute") minute = p.value;
  }
  return {
    dateKey: `${year}-${month}-${day}`,
    time: `${hour}:${minute}`,
    isoLocal: `${year}-${month}-${day}T${hour}:${minute}:00`,
  };
}

/**
 * Exhaustive official MeteoSwiss symbol map (1–42 day; 101–142 night = code - 100).
 */
const METEOSWISS_ICON_MAP = {
  1: "sunny",
  2: "partly-cloudy",
  3: "partly-cloudy",
  4: "cloudy",
  5: "cloudy",
  6: "light-rain",     // sunny intervals, isolated showers
  7: "sleet",          // sunny intervals, isolated sleet
  8: "snow",           // sunny intervals, snow showers
  9: "light-rain",     // overcast, some rain showers
  10: "sleet",         // overcast, some sleet
  11: "snow",          // overcast, some snow showers
  12: "thunderstorm",  // sunny intervals, chance of thunderstorms
  13: "thunderstorm",  // sunny intervals, possible thunderstorms
  14: "light-rain",    // very cloudy, light rain
  15: "sleet",         // very cloudy, light sleet
  16: "snow",          // very cloudy, light snow showers
  17: "rain",          // very cloudy, intermittent rain
  18: "sleet",         // very cloudy, intermittent sleet
  19: "snow",          // very cloudy, intermittent snow
  20: "heavy-rain",    // very overcast, constant rain
  21: "sleet",         // very overcast, frequent sleet
  22: "snow",          // very overcast, heavy snow
  23: "thunderstorm",  // very overcast, slight chance of storms
  24: "thunderstorm",  // very overcast, storms
  25: "thunderstorm",  // very cloudy, very stormy
  26: "partly-cloudy", // high clouds
  27: "fog",           // stratus
  28: "fog",           // fog
  29: "light-rain",    // sunny intervals, scattered showers
  30: "snow",          // sunny intervals, scattered snow showers
  31: "sleet",         // sunny intervals, scattered sleet
  32: "thunderstorm",  // sunny intervals, thundery showers
  33: "rain",          // short sunny intervals, frequent rain
  34: "snow",          // short sunny intervals, frequent snowfalls
  35: "cloudy",        // overcast and dry
  36: "thunderstorm",  // partly sunny, slightly stormy
  37: "snow",          // partly sunny, stormy snow showers
  38: "thunderstorm",  // overcast, thundery showers
  39: "sleet",         // overcast, thundery snow/rain showers
  40: "thunderstorm",  // very cloudy, slightly stormy
  41: "thunderstorm",  // overcast, slightly stormy
  42: "snow",          // very cloudy, thundery snow showers
};

export function mapMeteoSwissIcon(code) {
  if (typeof code !== "number" || !Number.isFinite(code)) return "cloudy";
  const isNight = code > 100;
  const c = isNight ? code - 100 : code;
  const base = METEOSWISS_ICON_MAP[c] || "cloudy";
  if (isNight && base === "sunny") return "clear-night";
  if (isNight && base === "partly-cloudy") return "partly-cloudy-night";
  return base;
}

/**
 * Parses a per-station MeteoSwiss OGD-SMN 10-min CSV (ogd-smn_<station>_t_now.csv)
 * in O(1): reads only the header row and the last non-empty measurement row.
 */
export function parseSmnCsv(csvText) {
  const trimmed = csvText.trimEnd();
  const firstNl = trimmed.indexOf("\n");
  if (firstNl <= 0) return null;

  const lastNl = trimmed.lastIndexOf("\n");
  if (lastNl < firstNl) return null;

  const headers = trimmed.slice(0, firstNl).trim().split(";");
  const cols = trimmed.slice(lastNl + 1).trim().split(";");
  const num = (name) => {
    const i = headers.indexOf(name);
    if (i < 0 || !cols[i]) return null;
    const v = parseFloat(cols[i]);
    return Number.isFinite(v) ? v : null;
  };

  return {
    station: cols[0] || CONFIG.weather.station.toUpperCase(),
    tempC: num("tre200s0"),
    precip10m: num("rre150z0"),
    windKmh: num("fu3010z0"),
    gustKmh: num("fu3010z1"),
  };
}

/**
 * Sets current rain state from actual measured 10-min SMN rain gauge (rre150z0 in mm/10min),
 * not prognosis:
 *   >= 1.0 mm/10min (≥ 6.0 mm/h) → heavy-rain
 *   >= 0.4 mm/10min (≥ 2.4 mm/h) → rain
 *   >= 0.1 mm/10min (≥ 0.6 mm/h) → light-rain
 *    = 0.0 mm/10min              → demote prognosis-only rain back to cloudy
 */
function applyLiveRainOverride(condition, precip10m) {
  if (typeof precip10m !== "number" || !Number.isFinite(precip10m)) {
    return condition;
  }
  if (condition === "thunderstorm" || condition === "snow" || condition === "sleet") {
    return condition;
  }
  if (precip10m >= 1.0) return "heavy-rain";
  if (precip10m >= 0.4) return "rain";
  if (precip10m >= 0.1) return "light-rain";
  if (condition === "light-rain" || condition === "rain" || condition === "heavy-rain") {
    return "cloudy";
  }
  return condition;
}

/**
 * Computes the next temperature target (maximum or minimum) over the next 24h
 * regardless of day/night boundaries:
 *  - Shows upcoming maximum until reached (within < 2°C), then switches to upcoming minimum
 *    until reached, and vice versa.
 *  - Returns null if no target differs from currentTempC by at least 2°C.
 */
export function extractNextTempTarget(plzData, currentTempC, nowMs) {
  const minDelta = CONFIG.weather.tempTargetMinDeltaC;
  const horizonH = CONFIG.weather.tempTargetHorizonHours;
  const cur = Math.round(currentTempC);

  const graph = plzData?.graph;
  const temps = graph?.temperatureMean1h;
  const start = graph?.start;

  if (Array.isArray(temps) && typeof start === "number") {
    const firstIdx = Math.max(0, Math.ceil((nowMs - start) / 3600_000));
    const endIdx = Math.min(temps.length, firstIdx + horizonH);

    let maxVal = -Infinity, maxIdx = -1;
    let minVal = Infinity, minIdx = -1;

    for (let i = firstIdx; i < endIdx; i++) {
      const v = temps[i];
      if (typeof v !== "number" || !Number.isFinite(v)) continue;
      if (v > maxVal) { maxVal = v; maxIdx = i; }
      if (v < minVal) { minVal = v; minIdx = i; }
    }

    if (maxIdx >= 0 && minIdx >= 0) {
      const maxR = Math.round(maxVal);
      const minR = Math.round(minVal);
      const maxCand = maxR - cur >= minDelta ? { direction: "up", tempC: maxR } : null;
      const minCand = cur - minR >= minDelta ? { direction: "down", tempC: minR } : null;

      // Pick whichever turning point occurs first in time; once reached (< 2°C away), fall through to the other
      return maxIdx <= minIdx ? (maxCand || minCand) : (minCand || maxCand);
    }
  }

  return null;
}

const SUN_EVENT_LEAD_MS = CONFIG.weather.sunEventLeadHours * 3600_000;

/**
 * Extracts precise upcoming sunrise/sunset events for the zipcode within the next 2 hours.
 */
function extractUpcomingSunEvents(plzData, nowMs) {
  const graph = plzData?.graph;
  const events = [];

  for (const [key, condition] of [
    ["sunrise", "sunrise"],
    ["sunset", "sunset"],
  ]) {
    const list = graph?.[key];
    if (!Array.isArray(list)) continue;
    for (const ms of list) {
      if (typeof ms !== "number" || !Number.isFinite(ms)) continue;
      if (ms > nowMs && ms <= nowMs + SUN_EVENT_LEAD_MS) {
        const roundedMs = Math.round(ms / 60_000) * 60_000;
        events.push({ ts: ms, time: zurichParts(roundedMs).time, condition });
      }
    }
  }

  return events.sort((a, b) => a.ts - b.ts);
}

/**
 * Extracts up to 2 next major events for the rest of today.
 * Sunrise/sunset within 2 hours always takes priority over weather transitions,
 * and the final list (max 2) is sorted chronologically.
 */
function extractTodayTransitions(plzData, currentCondition, nowMs, todayKey) {
  const sunEvents = extractUpcomingSunEvents(plzData, nowMs).slice(0, 2);
  const weatherSlotsNeeded = Math.max(0, 2 - sunEvents.length);

  const weatherEvents = [];
  const graph = plzData?.graph;
  const icons = graph?.weatherIcon3hV2 || graph?.weatherIcon3h;
  const start = graph?.start;

  const weatherKind = (c) => (c === "clear-night" ? "sunny" : c === "partly-cloudy-night" ? "partly-cloudy" : c);

  if (weatherSlotsNeeded > 0 && Array.isArray(icons) && typeof start === "number") {
    const endMs = typeof graph.startLowResolution === "number" ? graph.startLowResolution : start + 24 * 3600_000;
    const firstIdx = Math.max(0, Math.floor((nowMs + 15 * 60_000 - start) / (3 * 3600_000)) + 1);
    let prev = weatherKind(currentCondition);
    for (let i = firstIdx; i < icons.length; i++) {
      const slotMs = start + i * 3 * 3600_000;
      if (slotMs >= endMs) break;

      const cond = mapMeteoSwissIcon(icons[i]);
      const kind = weatherKind(cond);
      if (kind !== prev) {
        weatherEvents.push({ ts: slotMs, time: zurichParts(slotMs).time, condition: cond });
        prev = kind;
        if (weatherEvents.length >= weatherSlotsNeeded) break;
      }
    }
  }

  return [...sunEvents, ...weatherEvents]
    .sort((a, b) => a.ts - b.ts)
    .slice(0, 2)
    .map(({ time, condition }) => ({ time, condition }));
}

/**
 * Normalizes raw MeteoSwiss SMN + PLZ payloads into the dashboard's weather contract.
 */
export function normalizeMeteoSwiss(plzData, smnData, now = new Date()) {
  const nowMs = now.getTime();
  const zNow = zurichParts(nowMs);

  // Use ONLY physical SMN 10-min rain gauge (rre150z0 in mm/10min) for live rain status.
  const liveMeasuredPrecip10m = smnData?.precip10m ?? null;
  const rawIcon = plzData?.currentWeather?.iconV2 ?? plzData?.currentWeather?.icon;
  const baseCondition = mapMeteoSwissIcon(rawIcon);
  const condition = applyLiveRainOverride(baseCondition, liveMeasuredPrecip10m);

  // Prefer localized PLZ temperature (matches local elevation), fall back to SMN
  const tempC = plzData?.currentWeather?.temperature ?? smnData?.tempC ?? 0;
  const windKmh = smnData?.windKmh ?? 0;
  const gustKmh = smnData?.gustKmh ?? 0;

  return {
    dateIso: zNow.isoLocal,
    updatedIso: zNow.isoLocal,
    current: { condition, tempC, windKmh, gustKmh },
    tempTarget: extractNextTempTarget(plzData, tempC, nowMs),
    transitions: extractTodayTransitions(plzData, condition, nowMs, zNow.dateKey),
  };
}

/**
 * Fetches live MeteoSwiss data (per-station OGD-SMN 10-min CSV + PLZ detail JSON in parallel).
 */
export async function fetchMeteoSwiss({
  plz = CONFIG.weather.plz,
  station = CONFIG.weather.station,
} = {}) {
  const cfCache = { cacheTtl: CONFIG.weather.cacheTtlSeconds, cacheEverything: true };
  const [plzRes, smnRes] = await Promise.allSettled([
    fetch(PLZ_DETAIL_URL(plz), {
      headers: METEO_HEADERS,
      cf: cfCache,
      signal: AbortSignal.timeout(CONFIG.fetchTimeoutMs),
    }),
    fetch(SMN_STATION_URL(station), {
      headers: METEO_HEADERS,
      cf: cfCache,
      signal: AbortSignal.timeout(CONFIG.fetchTimeoutMs),
    }),
  ]);

  const [plzData, smnText] = await Promise.all([
    plzRes.status === "fulfilled" && plzRes.value.ok ? plzRes.value.json() : null,
    smnRes.status === "fulfilled" && smnRes.value.ok ? smnRes.value.text() : null,
  ]);
  const smnData = smnText ? parseSmnCsv(smnText) : null;

  if (!plzData && !smnData) {
    throw new Error("Both MeteoSwiss PLZ and SMN sources failed to respond");
  }

  return normalizeMeteoSwiss(plzData, smnData);
}
