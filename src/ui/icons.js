/**
 * Minimal 1-bit monochrome Swiss line-illustration SVG icons.
 */

const svg = (body, cls = "", box = "0 0 64 64") =>
  `<svg${cls ? ` class="${cls}"` : ""} viewBox="${box}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

const CLOUD = (y = 35, sw = 3.2) =>
  `<path d="M17 ${y}H48C53 ${y} 57 ${y - 4} 57 ${y - 9}C57 ${y - 13.7} 53.4 ${y - 17.6} 48.8 ${y - 18}C47.4 ${y - 24.8} 41.4 ${y - 30} 34.2 ${y - 30}C27.3 ${y - 30} 21.6 ${y - 25.3} 20 ${y - 18.8}C14.4 ${y - 18.3} 10 ${y - 13.8} 10 ${y - 8.2}C10 ${y - 3.6} 13.1 ${y} 17 ${y}Z" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round"/>`;

const SUN = (cx, cy, r, rayLen, sw = 3.2) => {
  const inner = r + 5;
  const outer = inner + rayLen;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x1 = +(cx + Math.cos(rad) * inner).toFixed(1);
      const y1 = +(cy + Math.sin(rad) * inner).toFixed(1);
      const x2 = +(cx + Math.cos(rad) * outer).toFixed(1);
      const y2 = +(cy + Math.sin(rad) * outer).toFixed(1);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    })
    .join("");
  return `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="currentColor" stroke-width="${sw}"/>` +
    `<g stroke="currentColor" stroke-width="${sw}" stroke-linecap="round">${rays}</g>`;
};

// Classic geometric crescent moon (scaled from 24x24 Lucide geometry), reused for night icons
const MOON = (tx, ty, scale, sw = 3.2) =>
  `<path transform="translate(${tx} ${ty}) scale(${scale})" d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" stroke="currentColor" stroke-width="${+(sw / scale).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;

const FLAKE = (cx, cy, r) => {
  const dx = +(r * 0.866).toFixed(1);
  const dy = +(r * 0.5).toFixed(1);
  return `<line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}"/>` +
    `<line x1="${cx - dx}" y1="${cy - dy}" x2="${cx + dx}" y2="${cy + dy}"/>` +
    `<line x1="${cx + dx}" y1="${cy - dy}" x2="${cx - dx}" y2="${cy + dy}"/>`;
};

const WEATHER_BODIES = {
  sunny: SUN(32, 32, 12, 8, 3.2),

  "partly-cloudy": `${SUN(23, 24, 7.5, 4.5, 3)}
    <path d="M22 49H48.5C53.2 49 57 45.2 57 40.5C57 36.1 53.6 32.4 49.3 32.1C48.1 25.8 42.6 21 36 21C29.7 21 24.4 25.4 23 31.3C18.5 31.8 15 35.6 15 40.2C15 45.1 18.1 49 22 49Z" fill="var(--paper,#fff)" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>`,

  "clear-night": MOON(8, 8, 2, 3.2),

  "partly-cloudy-night": `${MOON(27, 4, 1.4, 3)}
    <path d="M14 50H41.5C46.2 50 50 46.2 50 41.5C50 37.1 46.6 33.4 42.3 33.1C41.1 26.8 35.6 22 29 22C22.7 22 17.4 26.4 16 32.3C11.5 32.8 8 36.6 8 41.2C8 46.1 11.1 50 14 50Z" fill="var(--paper,#fff)" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>`,

  cloudy: `<path d="M16 46H47C52.5 46 57 41.5 57 36C57 30.8 53 26.5 47.9 26.1C46.4 18.6 39.8 13 32 13C24.5 13 18.2 18.2 16.5 25.2C10.6 25.7 6 30.6 6 36.6C6 41.8 11.9 46 16 46Z" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>`,

  fog: `<path d="M12 37C8.5 34.8 7 31 7 27.2C7 21.8 11.2 17.4 16.5 17C18.3 10.6 24.3 6 31.5 6C38.4 6 44.2 10.3 46.2 16.4C47.1 16.2 48 16.1 49 16.1C54.5 16.1 58.5 20.5 58.5 26C58.5 29.8 57 33 54.5 35.2" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M40.5 19.2C42.8 17.2 45.7 16.1 49 16.1" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>
    <g stroke="currentColor" stroke-width="3.4" stroke-linecap="round">
      <line x1="18" y1="37" x2="46" y2="37"/>
      <line x1="12" y1="45" x2="36" y2="45"/><line x1="43" y1="45" x2="50" y2="45"/>
      <line x1="19" y1="53" x2="25" y2="53"/><line x1="32" y1="53" x2="53" y2="53"/>
    </g>`,

  "light-rain": `${CLOUD(36)}<g fill="currentColor">
      <circle cx="26" cy="46" r="2.3"/><circle cx="38" cy="46" r="2.3"/>
      <circle cx="32" cy="54" r="2.3"/>
    </g>`,

  rain: `${CLOUD(35)}<g stroke="currentColor" stroke-width="3.2" stroke-linecap="round">
      <line x1="27" y1="42" x2="22" y2="55"/><line x1="41" y1="42" x2="36" y2="55"/>
    </g>`,

  "heavy-rain": `${CLOUD(34, 3.4)}<g stroke="currentColor" stroke-width="3.8" stroke-linecap="round">
      <line x1="21" y1="41" x2="15" y2="57"/><line x1="34" y1="41" x2="28" y2="57"/><line x1="47" y1="41" x2="41" y2="57"/>
    </g>`,

  thunderstorm: `${CLOUD(33, 3.4)}<path d="M35.5 36L26.5 48H33.5L29.5 60L40.5 46.5H33.5L35.5 36Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <g stroke="currentColor" stroke-width="3.2" stroke-linecap="round">
      <line x1="19" y1="41" x2="14" y2="54"/><line x1="53" y1="41" x2="48" y2="54"/>
    </g>`,

  snow: `${CLOUD(35)}<g stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
      ${FLAKE(20, 48, 6)}${FLAKE(36, 52, 6)}${FLAKE(48, 45, 4)}
    </g>`,

  sleet: `${CLOUD(35)}<g stroke="currentColor" stroke-width="3" stroke-linecap="round">
      <line x1="20" y1="42" x2="15" y2="55"/><line x1="52" y1="42" x2="47" y2="55"/>
    </g>
    <g stroke="currentColor" stroke-width="2.6" stroke-linecap="round">${FLAKE(33.5, 48.5, 6.5)}</g>`,

  sunrise: `<g stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 23V9M26 15L32 9L38 15"/>
      <path d="M18 46A14 14 0 0 1 46 46"/>
      <line x1="8" y1="46" x2="56" y2="46"/>
      <line x1="12" y1="36" x2="16" y2="38"/><line x1="52" y1="36" x2="48" y2="38"/>
      <line x1="19" y1="27" x2="22" y2="30"/><line x1="45" y1="27" x2="42" y2="30"/>
      <line x1="16" y1="54" x2="48" y2="54"/>
    </g>`,

  sunset: `<g stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 9V23M26 17L32 23L38 17"/>
      <path d="M18 46A14 14 0 0 1 46 46"/>
      <line x1="8" y1="46" x2="56" y2="46"/>
      <line x1="12" y1="36" x2="16" y2="38"/><line x1="52" y1="36" x2="48" y2="38"/>
      <line x1="19" y1="27" x2="22" y2="30"/><line x1="45" y1="27" x2="42" y2="30"/>
      <line x1="16" y1="54" x2="48" y2="54"/>
    </g>`,
};

const UI_BODIES = {
  windy: {
    box: "0 0 48 48",
    body: `<path d="M6 16H32C36 16 39 13.2 39 9.8C39 6.5 36.2 4 33 4C30.3 4 28.1 5.8 27.4 8.2" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M4 25H39C42.5 25 45 27.4 45 30.5C45 33.6 42.5 36 39.2 36C36.6 36 34.5 34.4 33.8 32.1" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M10 34H25C27.8 34 30 36 30 38.5C30 41 27.8 43 25.2 43C23.1 43 21.4 41.8 20.8 40" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/>`,
  },
  "arrow-up": {
    box: "0 0 24 24",
    body: `<path d="M12 19V5M12 5L6 11M12 5L18 11" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  "arrow-down": {
    box: "0 0 24 24",
    body: `<path d="M12 5V19M12 19L6 13M12 19L18 13" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  alert: {
    box: "0 0 24 24",
    body: `<path d="M12 3L21.5 20H2.5L12 3Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
      <line x1="12" y1="9.5" x2="12" y2="14.2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="12" cy="17.2" r="1.2" fill="currentColor"/>`,
  },
};

export const weatherIcon = (name, cls = "") =>
  svg(WEATHER_BODIES[name] || WEATHER_BODIES.cloudy, cls);

export const uiIcon = (name, cls = "") => {
  const icon = UI_BODIES[name];
  return icon ? svg(icon.body, cls, icon.box) : "";
};
