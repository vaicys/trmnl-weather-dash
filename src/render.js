/**
 * Pure HTML + CSS + inline SVG renderer for the TRMNL Local Weather Dashboard.
 * Scales proportionally via CSS container queries from TRMNL OG (800x480) to TRMNL X (1872x1404).
 */

import { weatherIcon, uiIcon } from "./icons.js";

const LT_WEEKDAYS = [
  "Sekmadienis", "Pirmadienis", "Antradienis", "Trečiadienis",
  "Ketvirtadienis", "Penktadienis", "Šeštadienis",
];

const LT_MONTHS = [
  "sausio", "vasario", "kovo", "balandžio", "gegužės", "birželio",
  "liepos", "rugpjūčio", "rugsėjo", "spalio", "lapkričio", "gruodžio",
];

const WIND_MIN_KMH = 25;
const GUST_MIN_KMH = 40;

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
  const cur = Math.round(currentTempC);
  const high = Math.round(remainingDay.highC);
  const low = Math.round(remainingDay.lowC);
  if (high > cur) return { direction: "up", tempC: high };
  if (low < cur) return { direction: "down", tempC: low };
  return null;
}

export function computeWindAlert(current) {
  const wind = Math.round(current.windKmh ?? 0);
  const gust = Math.round(current.gustKmh ?? 0);
  return wind >= WIND_MIN_KMH || gust >= GUST_MIN_KMH
    ? { isWindy: true, speedKmh: Math.max(wind, gust) }
    : { isWindy: false, speedKmh: 0 };
}

function buildSortedDepartures(transit, updatedTime) {
  const toMin = (t) => {
    const [h, m] = String(t).split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const nowMin = toMin(updatedTime);

  const rows = [
    [transit.s4, "solid"],
    [transit.bus70, "outline"],
  ].flatMap(([lineData, badgeStyle]) =>
    (lineData?.departures || []).slice(0, 6).map((dep) => ({
      line: lineData.line,
      badgeStyle,
      time: dep.time,
      ts: typeof dep.ts === "number" ? dep.ts : null,
      delayMin: dep.delayMin || 0,
      cancelled: Boolean(dep.cancelled),
      min: toMin(dep.time),
    }))
  );

  // Prefer exact epoch timestamps (live data); fall back to now-relative minutes (mock data)
  const allHaveTs = rows.every((r) => r.ts !== null);
  const key = (r) => {
    if (allHaveTs) return r.ts;
    return r.min < nowMin - 60 ? r.min + 1440 : r.min;
  };
  return rows.sort((a, b) => key(a) - key(b)).slice(0, 6);
}

function renderTransit(transit, updatedTime) {
  const rows = buildSortedDepartures(transit, updatedTime);
  const alert = transit.s4?.disruption || transit.bus70?.disruption
    ? uiIcon("alert", "ic ic-alert")
    : "";

  const items = rows.map((r) => {
    const time = r.cancelled ? `<s>${r.time}</s>` : r.time;
    const tag = r.cancelled
      ? `<span class="dep-x" aria-label="Cancelled">×</span>`
      : r.delayMin > 0
        ? `<span class="dep-delay">+${r.delayMin}'</span>`
        : "";
    return `<li class="dep"><span class="badge badge-${r.badgeStyle}">${r.line}</span><span class="dep-time">${time}</span>${tag}</li>`;
  }).join("");

  return `<aside class="transit" aria-label="Manegg departures">
    <div class="transit-hdr"><span>Manegg</span>${alert}</div>
    <ul class="deps">${items}</ul>
  </aside>`;
}

export const DASHBOARD_CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  .mw-screen {
    --ink: #000;
    --paper: #fff;
    --u: min(1cqw, 1.6666cqh);
    --bw: max(2px, calc(var(--u) * .26));
    container-type: size;
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    background: var(--paper);
    color: var(--ink);
    font-family: "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif;
    font-variant-numeric: tabular-nums;
    -webkit-font-smoothing: none;
    overflow: hidden;
  }

  .dash {
    width: 100%;
    height: 100%;
    padding: calc(var(--u) * 3.2) calc(var(--u) * 4.8);
    display: flex;
    flex-direction: column;
  }

  .ic { display: block; flex-shrink: 0; }

  /* Header */
  .hdr {
    padding-bottom: calc(var(--u) * 1.8);
    border-bottom: var(--bw) solid var(--ink);
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: calc(var(--u) * 2);
  }
  .hdr h1 { font-size: calc(var(--u) * 4.3); font-weight: 700; letter-spacing: -.025em; line-height: 1.05; }
  .updated { font-size: calc(var(--u) * 2); font-weight: 500; letter-spacing: .01em; line-height: 1; white-space: nowrap; }

  /* Main body */
  .body {
    --s: 1.15;
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 1fr;
    padding-top: calc(var(--u) * 2.4);
  }
  .body.has-transit { --s: 1; grid-template-columns: 2fr 1fr; gap: calc(var(--u) * 3.2); }

  /* Weather pane */
  .weather {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: calc(var(--u) * 4.6);
    min-width: 0;
  }
  .hero { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 3.2 * var(--s)); }
  .ic-hero { width: calc(var(--u) * 17 * var(--s)); height: calc(var(--u) * 17 * var(--s)); }
  .temp-row { display: flex; align-items: baseline; gap: calc(var(--u) * 1.8 * var(--s)); white-space: nowrap; }
  .temp { font-size: calc(var(--u) * 15.1 * var(--s)); font-weight: 800; letter-spacing: -.045em; line-height: .88; }
  .ext {
    display: inline-flex;
    align-items: center;
    gap: calc(var(--u) * .4);
    font-size: calc(var(--u) * 8.4 * var(--s));
    font-weight: 700;
    letter-spacing: -.03em;
    line-height: .9;
  }
  .ic-ext { width: calc(var(--u) * 5.2 * var(--s)); height: calc(var(--u) * 5.2 * var(--s)); }

  /* Bottom weather section */
  .bottom { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 5.8 * var(--s)); }
  .changes { list-style: none; display: flex; flex-direction: column; gap: calc(var(--u) * 2); }
  .changes li { display: flex; align-items: center; gap: calc(var(--u) * 2.25); font-size: calc(var(--u) * 4.25); font-weight: 700; letter-spacing: -.02em; line-height: 1; }
  .changes time { min-width: calc(var(--u) * 11.8); }
  .ic-chg { width: calc(var(--u) * 6); height: calc(var(--u) * 6); }

  .wind {
    display: inline-flex;
    align-items: center;
    gap: calc(var(--u) * 1.4);
    padding: calc(var(--u) * 1.05) calc(var(--u) * 2);
    border: max(2px, calc(var(--u) * .32)) solid var(--ink);
    border-radius: calc(var(--u) * 1.5);
    font-size: calc(var(--u) * 3.6);
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
  }
  .ic-wind { width: calc(var(--u) * 4.4); height: calc(var(--u) * 4.4); }

  /* Optional right 1/3 transit column */
  .transit {
    border-left: var(--bw) solid var(--ink);
    padding: calc(var(--u) * .6) 0 calc(var(--u) * .6) calc(var(--u) * 3.4);
    display: flex;
    flex-direction: column;
    gap: calc(var(--u) * 2.4);
    min-width: 0;
  }
  .transit-hdr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: calc(var(--u) * 1.4);
    padding-bottom: calc(var(--u) * 1.3);
    border-bottom: max(1.5px, calc(var(--u) * .2)) solid var(--ink);
    font-size: calc(var(--u) * 3.3);
    font-weight: 700;
    letter-spacing: -.02em;
    line-height: 1.05;
  }
  .ic-alert { width: calc(var(--u) * 3.5); height: calc(var(--u) * 3.5); }

  .deps {
    list-style: none;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: calc(var(--u) * 1.4);
  }
  .dep { display: flex; align-items: center; gap: calc(var(--u) * 1.6); white-space: nowrap; }
  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: calc(var(--u) * 5.6);
    padding: calc(var(--u) * .5) calc(var(--u) * 1);
    border: var(--bw) solid var(--ink);
    border-radius: calc(var(--u) * .8);
    font-size: calc(var(--u) * 2.6);
    font-weight: 800;
    line-height: 1;
    flex-shrink: 0;
  }
  .badge-solid { background: var(--ink); color: var(--paper); }
  .badge-outline { background: var(--paper); color: var(--ink); }
  .dep-time { font-size: calc(var(--u) * 3.75); font-weight: 700; letter-spacing: -.02em; line-height: 1; }
  .dep-time s { text-decoration-thickness: max(2px, calc(var(--u) * .3)); }
  .dep-delay, .dep-x {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: max(2px, calc(var(--u) * .24)) solid var(--ink);
    border-radius: calc(var(--u) * .55);
    font-size: calc(var(--u) * 2.5);
    font-weight: 800;
    line-height: 1;
  }
  .dep-delay { padding: calc(var(--u) * .28) calc(var(--u) * .7); }
  .dep-x { width: calc(var(--u) * 3.1); height: calc(var(--u) * 3.1); }
`;

export function renderDashboardFragment(data, options = {}) {
  const showTransit = Boolean(options.showTransit && data.transit);
  const extreme = computeRemainingExtreme(data.current.tempC, data.remainingDay);
  const wind = computeWindAlert(data.current);
  const transitions = (data.transitions || []).slice(0, 2);

  const extHtml = extreme
    ? `<span class="ext">${uiIcon(extreme.direction === "up" ? "arrow-up" : "arrow-down", "ic ic-ext")}${extreme.tempC}°</span>`
    : "";

  const changesHtml = transitions.length
    ? `<ul class="changes" aria-label="Expected weather changes">${transitions
        .map((t) => `<li><time>${t.time}</time>${weatherIcon(t.condition, "ic ic-chg")}</li>`)
        .join("")}</ul>`
    : "";

  const windHtml = wind.isWindy
    ? `<div class="wind">${uiIcon("windy", "ic ic-wind")}${wind.speedKmh} km/h</div>`
    : "";

  const bottomHtml = changesHtml || windHtml ? `<div class="bottom">${changesHtml}${windHtml}</div>` : "";

  const updatedTime = formatUpdatedTime(data.updatedIso || data.dateIso);

  return `<div class="mw-screen">
  <main class="dash">
    <header class="hdr">
      <h1>${formatLithuanianDate(data.dateIso)}</h1>
      <time class="updated">${updatedTime}</time>
    </header>
    <div class="body${showTransit ? " has-transit" : ""}">
      <section class="weather" aria-label="Weather">
        <div class="hero">
          ${weatherIcon(data.current.condition, "ic ic-hero")}
          <div class="temp-row">
            <span class="temp">${Math.round(data.current.tempC)}°</span>${extHtml}
          </div>
        </div>
        ${bottomHtml}
      </section>
      ${showTransit ? renderTransit(data.transit, updatedTime) : ""}
    </div>
  </main>
</div>`;
}

export function renderDashboardDocument(data, options = {}) {
  return `<!DOCTYPE html>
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
${renderDashboardFragment(data, options)}
</body>
</html>`;
}
