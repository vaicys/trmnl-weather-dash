/**
 * Dashboard view-model formatting and rendering logic.
 */

import { CONFIG } from "../config.js";
import { weatherIcon, uiIcon } from "./icons.js";
import { DASHBOARD_CSS } from "./styles.js";
import {
  dashboardDocumentTemplate,
  dashboardFragmentTemplate,
  transitTemplate,
} from "./template.js";

const LT_WEEKDAYS = [
  "Sekmadienis", "Pirmadienis", "Antradienis", "Trečiadienis",
  "Ketvirtadienis", "Penktadienis", "Šeštadienis",
];

const LT_MONTHS = [
  "sausio", "vasario", "kovo", "balandžio", "gegužės", "birželio",
  "liepos", "rugpjūčio", "rugsėjo", "spalio", "lapkričio", "gruodžio",
];

export function formatUpdatedTime(dateIso) {
  const m = /T(\d{2}:\d{2})/.exec(dateIso);
  if (m) return m[1];
  const d = new Date(dateIso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function formatLithuanianDate(dateIso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateIso);
  const [y, mo, day] = m
    ? [+m[1], +m[2] - 1, +m[3]]
    : ((d) => [d.getFullYear(), d.getMonth(), d.getDate()])(new Date(dateIso));
  const wd = LT_WEEKDAYS[new Date(Date.UTC(y, mo, day)).getUTCDay()];
  return `${wd}, ${LT_MONTHS[mo]} ${day}`;
}

export function computeRemainingExtreme(currentTempC, remainingDay) {
  if (!remainingDay) return null;
  const minDelta = CONFIG.weather.tempTargetMinDeltaC;
  const cur = Math.round(currentTempC);
  const high = Math.round(remainingDay.highC);
  const low = Math.round(remainingDay.lowC);
  if (high - cur >= minDelta) return { direction: "up", tempC: high };
  if (cur - low >= minDelta) return { direction: "down", tempC: low };
  return null;
}

export function computeWindAlert(current) {
  const wind = Math.round(current.windKmh ?? 0);
  const gust = Math.round(current.gustKmh ?? 0);
  return wind >= CONFIG.weather.windThresholdKmh || gust >= CONFIG.weather.gustThresholdKmh
    ? { isWindy: true, speedKmh: Math.max(wind, gust) }
    : { isWindy: false, speedKmh: 0 };
}

function buildSortedDepartures(transit, updatedTime) {
  const toMin = (t) => {
    const [h, m] = String(t).split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const nowMin = toMin(updatedTime);

  const max = CONFIG.transit.maxDepartures;
  const rows = [
    [transit.s4, "solid"],
    [transit.bus70, "outline"],
  ].flatMap(([lineData, badgeStyle]) =>
    (lineData?.departures || []).slice(0, max).map((dep) => ({
      line: lineData.line,
      badgeStyle,
      time: dep.time,
      ts: typeof dep.ts === "number" ? dep.ts : null,
      delayMin: dep.delayMin || 0,
      cancelled: Boolean(dep.cancelled),
      min: toMin(dep.time),
    }))
  );

  const allHaveTs = rows.every((r) => r.ts !== null);
  const key = (r) => (allHaveTs ? r.ts : r.min < nowMin - 60 ? r.min + 1440 : r.min);
  return rows.sort((a, b) => key(a) - key(b)).slice(0, max);
}

export function renderDashboardFragment(data, options = {}) {
  const showTransit = Boolean(options.showTransit && data.transit);
  const extreme =
    data.tempTarget !== undefined
      ? data.tempTarget
      : computeRemainingExtreme(data.current.tempC, data.remainingDay);
  const wind = computeWindAlert(data.current);
  const transitions = (data.transitions || []).slice(0, 2);
  const updatedTime = formatUpdatedTime(data.updatedIso || data.dateIso);

  const extremeHtml = extreme
    ? `<span class="ext">${uiIcon(extreme.direction === "up" ? "arrow-up" : "arrow-down", "ic ic-ext")}${extreme.tempC}°</span>`
    : "";

  const changesHtml = transitions.length
    ? `<ul class="changes" aria-label="Expected weather changes">${transitions
        .map((t) => `<li>${weatherIcon(t.condition, "ic ic-chg")}<time>${t.time}</time></li>`)
        .join("")}</ul>`
    : "";

  const windHtml = wind.isWindy
    ? `<div class="wind">${uiIcon("windy", "ic ic-wind")}${wind.speedKmh} km/h</div>`
    : "";

  const bottomHtml = changesHtml || windHtml ? `<div class="bottom">${changesHtml}${windHtml}</div>` : "";

  const transitHtml = showTransit
    ? transitTemplate({
        header: CONFIG.transit.header,
        alertIcon: data.transit.s4?.disruption || data.transit.bus70?.disruption ? uiIcon("alert", "ic ic-alert") : "",
        rows: buildSortedDepartures(data.transit, updatedTime),
      })
    : "";

  return dashboardFragmentTemplate({
    dateLabel: formatLithuanianDate(data.dateIso),
    updatedTime,
    showTransit,
    heroIcon: weatherIcon(data.current.condition, "ic ic-hero"),
    tempC: Math.round(data.current.tempC),
    extremeHtml,
    bottomHtml,
    transitHtml,
  });
}

export function renderStyledFragment(data, options = {}) {
  return `<style>${DASHBOARD_CSS}</style>${renderDashboardFragment(data, options)}`;
}

export function renderDashboardDocument(data, options = {}) {
  return dashboardDocumentTemplate({
    css: DASHBOARD_CSS,
    innerHtml: renderDashboardFragment(data, options),
  });
}
