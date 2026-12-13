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
 * Maps official MeteoSwiss icon codes (1–42 day, 101–142 night) to our canonical icon set.
 */
export function mapMeteoSwissIcon(code) {
  if (typeof code !== "number" || !Number.isFinite(code)) return "cloudy";
  const c = code > 100 ? code - 100 : code;

  if (c === 1) return "sunny";
  if (c === 2 || c === 3 || c === 26) return "partly-cloudy";
  if (c === 4 || c === 5 || c === 35) return "cloudy";
  if (c === 27 || c === 28) return "fog";
  if (c === 6 || c === 9 || c === 14 || c === 17 || c === 29 || c === 32 || c === 33) return "drizzle";
  if (c === 20 || c === 23) return "heavy-rain";
  if (c === 7 || c === 10 || c === 15 || c === 18 || c === 21 || c === 24 || c === 31) return "sleet";
  if (c === 8 || c === 11 || c === 16 || c === 19 || c === 22 || c === 25 || c === 30 || c === 34) return "snow";
  if (c === 12 || c === 13 || (c >= 36 && c <= 42)) return "thunderstorm";
  return "cloudy";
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
 * Refines the current weather condition using real-time 10-min precipitation (mm / 10min).
 */
function applyLiveRainOverride(condition, precip10m) {
  if (typeof precip10m !== "number" || !Number.isFinite(precip10m) || precip10m < 0.1) {
    return condition;
  }
  // Keep snow/sleet/thunderstorm intact; promote dry or light rain when real rain is measured
  if (condition === "thunderstorm" || condition === "snow" || condition === "sleet") {
    return condition;
  }
  if (precip10m >= 0.8) return "heavy-rain";
  return condition === "heavy-rain" ? "heavy-rain" : "drizzle";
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

/**
 * Extracts up to 2 next major weather-state transitions for the rest of today.
 */
function extractTodayTransitions(plzData, currentCondition, nowMs, todayKey) {
  const graph = plzData?.graph;
  const icons = graph?.weatherIcon3hV2 || graph?.weatherIcon3h;
  const start = graph?.start;
  if (!Array.isArray(icons) || typeof start !== "number") return [];

  const transitions = [];
  let prev = currentCondition;

  for (let i = 0; i < icons.length; i++) {
    const slotMs = start + i * 3 * 3600_000;
    if (slotMs <= nowMs + 15 * 60_000) continue; // Only future changes (> 15 min ahead)
    const z = zurichParts(slotMs);
    if (z.dateKey !== todayKey) break;

    const cond = mapMeteoSwissIcon(icons[i]);
    if (cond !== prev) {
      transitions.push({ time: z.time, condition: cond });
      prev = cond;
      if (transitions.length >= 2) break;
    }
  }

  return transitions;
}

/**
 * Normalizes raw MeteoSwiss SMN + PLZ payloads into the dashboard's weather contract.
 */
export function normalizeMeteoSwiss(plzData, smnData, now = new Date()) {
  const nowMs = now.getTime();
  const zNow = zurichParts(nowMs);

  // Current 10-min localized precipitation from PLZ graph (if available)
  let plzPrecip10m = null;
  const p10 = plzData?.graph?.precipitation10m;
  if (Array.isArray(p10) && typeof plzData?.graph?.start === "number") {
    const slot = Math.floor((nowMs - plzData.graph.start) / 600_000);
    if (slot >= 0 && slot < p10.length && typeof p10[slot] === "number") {
      plzPrecip10m = p10[slot];
    }
  }

  const livePrecip10m = Math.max(smnData?.precip10m ?? 0, plzPrecip10m ?? 0);
  const rawIcon = plzData?.currentWeather?.iconV2 ?? plzData?.currentWeather?.icon;
  const baseCondition = mapMeteoSwissIcon(rawIcon);
  const condition = applyLiveRainOverride(baseCondition, livePrecip10m);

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
