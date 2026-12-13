# TRMNL Local Weather Dashboard — Design & Requirements

## 1. Overview
A minimalist, Swiss-style local weather dashboard for the **TRMNL OG** e-ink device (with scalable support for **TRMNL X**), showing live weather conditions, active rain intensity, wind alerts, upcoming weather transitions, prominent Lithuanian date/weekday, and optional SBB/ZVV transit departures from **Zürich Manegg**.

- **Iteration 1 Goal:** Lock down visual design, typography, custom 1-bit SVG iconography, layout proportions, and edge cases using **mock data** across representative scenarios.
- **Iteration 2 Goal:** Wire live **MeteoSwiss** + **SBB/ZVV** data sources and deploy to **Cloudflare Workers** via GitHub.

---

## 2. Target Hardware, Scaling & Deployment

### Display & Scalability
- **Primary Target:** TRMNL OG — **800 × 480 px** landscape, 1-bit monochrome e-ink.
- **Future Scaling:** Designed with responsive CSS (`vw`/`vh` / flex / grid) and crisp **inline SVG** icons so it scales cleanly to higher-resolution screens such as **TRMNL X (1872 × 1404 px)** without pixelation.

### Hosting & TRMNL Integration
- **Backend / Renderer:** **Cloudflare Workers**, deployed automatically from GitHub.
- **Zero-friction TRMNL setup:** Minimal one-time TRMNL Private Plugin setup (polling/markup shell) so all HTML, CSS, SVG, and data logic live in GitHub and deploy directly via Cloudflare Workers—no manual Liquid template re-pasting on updates.
- **Request Configuration:** Optional features controlled via **GET query parameters**:
  - `?transit=1` (or `0` / omitted) — toggles the optional SBB/ZVV section.
  - (Iteration 1 preview: `?scenario=<name>` — switches mock weather/transit states.)

---

## 3. Visual Aesthetic
- **Style:** **Ultra-minimal Swiss typography** — high contrast, generous whitespace, strict grid alignment, readable from across the room.
- **Icon-First UI:** Minimal text labels. Weather states, rain intensity, wind warnings, temperature direction, and transit disruptions rely on bold, unmistakable 1-bit iconography rather than prose.

---

## 4. Functional Requirements

### 4.1 Date & Time
- **Prominent Header:** Today's weekday and date in Lithuanian, without year:
  - Format: **`Sekmadienis, gruodžio 13`**
  - Weekdays: *Pirmadienis, Antradienis, Trečiadienis, Ketvirtadienis, Penktadienis, Šeštadienis, Sekmadienis*
  - Months (genitive): *sausio, vasario, kovo, balandžio, gegužės, birželio, liepos, rugpjūčio, rugsėjo, spalio, lapkričio, gruodžio*
- **Time Format:** 24-hour (`HH:MM`).

### 4.2 Primary Weather Hero
- **Current Weather Icon:** Large, high-contrast custom SVG icon.
- **Current Temperature:** Dominant typographic readout in `°C` (e.g., `7°`).
- **Smart Remaining-Day Extreme Temperature:**
  - If the remaining hours of today will be **warmer** than current temp → show upcoming **high** (e.g., `↑ 14°`).
  - If the remaining hours of today will only be **colder** than current temp (e.g., evening or incoming cold front) → show upcoming **low** (e.g., `↓ 3°`).
  - If current temperature is already within ~1°C of the remaining day's extreme and flat → omit or show whichever extreme differs most.
- **Active Rain Emphasis (No Text):**
  - When currently raining, communicate it purely through unmistakable, high-contrast visual iconography—**no text labels** ("Lietus", etc.).
  - Distinct rain intensity icons:
    - **Drizzle / Light Rain** (distinct light-rain icon treatment)
    - **Moderate / Heavy Rain** (bold, high-contrast heavy-rain icon / inverted visual emphasis so it jumps out from across the room)
- **High Wind / Gusts Indicator:**
  - Displayed only when walking comfort threshold is exceeded:
    - **Sustained wind ≥ 25 km/h** OR **wind gusts ≥ 40 km/h**.
  - Renders an extra **windy icon + speed in km/h** (showing gusts if gusts triggered it, otherwise sustained wind, e.g., `🌬 45 km/h`).

### 4.3 Expected Weather Changes (Rest of Today)
- **Window:** Remaining hours of **today** (from now until `23:59`).
- **Format:** Ultra-compact **time + new weather state icon only** (e.g., `11:00 ☁`, `15:00 ☀`, `19:00 🌧`).
- **Count:** Show up to **2** next major weather-state transitions for the day.
- **Empty State:** If weather remains the same for the rest of the day, **display nothing** in the transitions area (letting the hero breathe).

### 4.4 Optional Transit Section — SBB / ZVV (`?transit=1`)
- **Lines Covered (from Manegg):**
  1. **S4** → Zürich HB (train)
  2. **70** → Wollishofen (bus)
- **Departure Filtering:** Up to **6 next departures** (chronologically sorted across `S4` and `70`), starting at **≥ +8 minutes from current time** (walking buffer to Manegg station).
- **Compact Format:** Minimal text, no destination clutter:
  - Normal: `S4 17:42`
  - Delayed: `S4 17:42 +3'`
  - Cancelled / Disrupted: clear disruption/cancellation indicator (e.g., `×` / strikethrough / alert badge for cancelled trains or active line disruptions).
- **Layout Adaptation:** When `?transit=0` (or omitted), the transit strip is omitted and the weather layout utilizes the full canvas cleanly.

---

## 5. Layout Wireframe (800 × 480 Concept)

```text
+-------------------------------------------------------------------+
|  Sekmadienis, gruodžio 13                                  17:30  |
|  ───────────────────────────────────────────────────────────────  |
|                                               │  MANEGG        ⚠  |
|   [ LINE WEATHER SVG ]    8°  ↓ 3°            │  ───────────────  |
|                                               │  [S4] ~~17:42~~ × |
|   19:00  [drizzle]        [🌬 48 km/h]        │  [70] 17:48  +4'  |
|   21:00  [cloudy]                             │  [S4] 18:02  +7'  |
|                                               │  [70] 18:03       |
|                                               │                   |
+-------------------------------------------------------------------+
         ← Left 2/3 Weather (full width if ?transit=0) →  ← 1/3 →
```

---

## 6. Data Sources (Iteration 2)
- **Weather (Hybrid MeteoSwiss):**
  - **Live current observations (10-min freshness, especially precipitation & wind/gusts):** Nearest SwissMetNet (SMN) station(s) (e.g., `SMA` Zürich/Fluntern, `REH` Zürich/Affoltern) and/or MeteoSwiss real-time precipitation data for **Zürich Manegg (`PLZ 8041`)**.
  - **Hourly forecast & transitions:** MeteoSwiss localized `PLZ 8041` forecast (weather symbols, hourly temperature curve for remaining-day high/low, and transition detection).
- **Transit (Optional):** Swiss public transport open API (`transport.opendata.ch` / Open Transport Data Switzerland) queried for **Zürich Manegg** departures (`S4` toward Zürich HB, `Bus 70` toward Wollishofen) with real-time delay & cancellation flags.

---

## 7. Iteration 1: Mock Data & Design Verification Plan
Build a lightweight local preview (HTML/CSS/SVG + mock data switcher, structured to drop straight into a Cloudflare Worker):
1. **Canvas Emulator:** Exact `800 × 480` TRMNL OG frame (with 1-bit monochrome preview toggle) + scalable preview for TRMNL X proportions.
2. **Mock Scenarios:**
   - `sunny-steady` — Sunny all day, no transitions, calm wind, upcoming high (`↑ 18°`).
   - `drizzle-clearing` — Light rain/drizzle right now, transitions to cloudy (`11:00`) and sunny (`15:00`).
   - `heavy-rain-windy` — Heavy rain right now (strong visual emphasis) + windy icon (`48 km/h`) + evening temp drop (`↓ 4°`).
   - `busy-day` — 4 transitions throughout the day.
   - `cold-front` — Morning/midday temperature dropping (`↓ 1°`), snow/sleet transition.
3. **Transit Toggles (`?transit=1` / `?transit=0`):**
   - Hidden (`transit=0`)
   - Normal departures (`+8 min` buffer)
   - Delays & cancellation/disruption state
