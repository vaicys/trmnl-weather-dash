/**
 * Live MeteoSwiss hybrid weather data client for Zürich Manegg (PLZ 8041).
 *
 * Combines:
 *  1. Official SwissMetNet (SMN) 10-minute live station observations (VQHA80.csv)
 *     for freshest real-time precipitation, wind speed, and wind gusts (SMA / REH).
 *  2. MeteoSwiss localized PLZ 8041 forecast (plzDetail) for current icon,
 *     10-min localized precipitation, remaining-day hourly temps, and 3-hourly transitions.
 */

const SMN_CSV_URL = "https://data.geo.admin.ch/ch.meteoschweiz.messwerte-aktuell/VQHA80.csv";
const PLZ_DETAIL_URL = (plz) =>
  `https://app-prod-ws.meteoswiss-app.ch/v1/plzDetail?plz=${String(plz).padEnd(6, "0")}`;

const TZ = "Europe/Zurich";
const DEFAULT_PLZ = "8041";
const DEFAULT_STATIONS = ["SMA", "REH"]; // Zürich/Fluntern, Zürich/Affoltern
const METEO_HEADERS = {
  "user-agent": "trmnl-weather-dash/1.0 (+https://github.com)",
  accept: "application/json, text/plain, */*",
};

/**
 * Formats a Date (or epoch ms) into local Europe/Zurich parts.
 */
export function zurichParts(input) {
  const date = input instanceof Date ? input : new Date(input);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || "00";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = get("hour");
  const minute = get("minute");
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
  const c = code > 100 ? code - 100 : code;
  return METEOSWISS_ICON_MAP[c] || "cloudy";
}

/**
 * Parses MeteoSwiss VQHA80.csv (semicolon-delimited) for the first matching station.
 */
export function parseSmnCsv(csvText, stationCodes = DEFAULT_STATIONS) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return null;

  const headers = lines[0].split(";").map((h) => h.trim());
  const idx = (name) => headers.indexOf(name);
  const iStation = 0;
  const iTemp = idx("tre200s0");
  const iPrecip = idx("rre150z0");
  const iWind = idx("fu3010z0");
  const iGust = idx("fu3010z1");

  const byCode = new Map();
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(";");
    const code = cols[iStation]?.trim();
    if (stationCodes.includes(code)) byCode.set(code, cols);
  }

  const num = (cols, i) => {
    if (i < 0 || !cols[i]) return null;
    const v = parseFloat(cols[i].trim());
    return Number.isFinite(v) ? v : null;
  };

  for (const code of stationCodes) {
    const cols = byCode.get(code);
    if (!cols) continue;
    return {
      station: code,
      tempC: num(cols, iTemp),
      precip10m: num(cols, iPrecip),
      windKmh: num(cols, iWind),
      gustKmh: num(cols, iGust),
    };
  }
  return null;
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
 * Extracts remaining-day high/low temperature (°C) from PLZ hourly graph (with daily fallback).
 */
function extractRemainingDayTemps(plzData, nowMs, todayKey) {
  const graph = plzData?.graph;
  const temps = graph?.temperatureMean1h;
  const start = graph?.start;

  if (Array.isArray(temps) && typeof start === "number") {
    const remaining = [];
    for (let i = 0; i < temps.length; i++) {
      const slotMs = start + i * 3600_000;
      if (slotMs < nowMs) continue;
      if (zurichParts(slotMs).dateKey !== todayKey) break;
      if (typeof temps[i] === "number" && Number.isFinite(temps[i])) {
        remaining.push(temps[i]);
      }
    }
    if (remaining.length > 0) {
      return {
        highC: Math.max(...remaining),
        lowC: Math.min(...remaining),
      };
    }
  }

  const todayForecast = (plzData?.forecast || plzData?.regionForecast || []).find(
    (d) => d.dayDate === todayKey
  );
  if (todayForecast) {
    return {
      highC: todayForecast.temperatureMax,
      lowC: todayForecast.temperatureMin,
    };
  }
  return null;
}

const SUN_EVENT_LEAD_MS = 2 * 3600_000; // Show sunrise/sunset 2 hours prior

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

  if (weatherSlotsNeeded > 0 && Array.isArray(icons) && typeof start === "number") {
    let prev = currentCondition;
    for (let i = 0; i < icons.length; i++) {
      const slotMs = start + i * 3 * 3600_000;
      if (slotMs <= nowMs + 15 * 60_000) continue; // Only future changes (> 15 min ahead)
      const z = zurichParts(slotMs);
      if (z.dateKey !== todayKey) break;

      const cond = mapMeteoSwissIcon(icons[i]);
      if (cond !== prev) {
        weatherEvents.push({ ts: slotMs, time: z.time, condition: cond });
        prev = cond;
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

  // Prefer localized PLZ temperature (matches Manegg elevation ~430m), fall back to SMN
  const tempC = plzData?.currentWeather?.temperature ?? smnData?.tempC ?? 0;
  const windKmh = smnData?.windKmh ?? 0;
  const gustKmh = smnData?.gustKmh ?? 0;

  return {
    dateIso: zNow.isoLocal,
    updatedIso: zNow.isoLocal,
    current: { condition, tempC, windKmh, gustKmh },
    remainingDay: extractRemainingDayTemps(plzData, nowMs, zNow.dateKey),
    transitions: extractTodayTransitions(plzData, condition, nowMs, zNow.dateKey),
  };
}

/**
 * Fetches live MeteoSwiss data (SMN 10-min CSV + PLZ detail JSON in parallel).
 */
export async function fetchMeteoSwiss({ plz = DEFAULT_PLZ, stations = DEFAULT_STATIONS } = {}) {
  const [plzRes, smnRes] = await Promise.allSettled([
    fetch(PLZ_DETAIL_URL(plz), { headers: METEO_HEADERS }),
    fetch(SMN_CSV_URL, { headers: METEO_HEADERS }),
  ]);

  let plzData = null;
  if (plzRes.status === "fulfilled" && plzRes.value.ok) {
    plzData = await plzRes.value.json();
  }

  let smnData = null;
  if (smnRes.status === "fulfilled" && smnRes.value.ok) {
    smnData = parseSmnCsv(await smnRes.value.text(), stations);
  }

  if (!plzData && !smnData) {
    throw new Error("Both MeteoSwiss PLZ and SMN sources failed to respond");
  }

  return normalizeMeteoSwiss(plzData, smnData);
}
