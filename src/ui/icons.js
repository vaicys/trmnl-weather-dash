/**
 * Minimal 1-bit monochrome Swiss line-illustration SVG icons.
 */

const svg = (body, cls = "", box = "0 0 64 64") =>
  `<svg${cls ? ` class="${cls}"` : ""} viewBox="${box}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

const CLOUD = (y = 35, sw = 3.2) =>
  `<path d="M17 ${y}H48C53 ${y} 57 ${y - 4} 57 ${y - 9}C57 ${y - 13.7} 53.4 ${y - 17.6} 48.8 ${y - 18}C47.4 ${y - 24.8} 41.4 ${y - 30} 34.2 ${y - 30}C27.3 ${y - 30} 21.6 ${y - 25.3} 20 ${y - 18.8}C14.4 ${y - 18.3} 10 ${y - 13.8} 10 ${y - 8.2}C10 ${y - 3.6} 13.1 ${y} 17 ${y}Z" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round"/>`;

const FLAKE = (cx, cy, r) => {
  const dx = +(r * 0.866).toFixed(1);
  const dy = +(r * 0.5).toFixed(1);
  return `<line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}"/>` +
    `<line x1="${cx - dx}" y1="${cy - dy}" x2="${cx + dx}" y2="${cy + dy}"/>` +
    `<line x1="${cx + dx}" y1="${cy - dy}" x2="${cx - dx}" y2="${cy + dy}"/>`;
};

const WEATHER_BODIES = {
  sunny: `<circle cx="32" cy="32" r="12" stroke="currentColor" stroke-width="3.2"/>
    <g stroke="currentColor" stroke-width="3.2" stroke-linecap="round">
      <line x1="32" y1="6" x2="32" y2="14"/><line x1="32" y1="50" x2="32" y2="58"/>
      <line x1="6" y1="32" x2="14" y2="32"/><line x1="50" y1="32" x2="58" y2="32"/>
      <line x1="13.6" y1="13.6" x2="19.3" y2="19.3"/><line x1="44.7" y1="44.7" x2="50.4" y2="50.4"/>
      <line x1="50.4" y1="13.6" x2="44.7" y2="19.3"/><line x1="19.3" y1="44.7" x2="13.6" y2="50.4"/>
    </g>`,

  "partly-cloudy": `<circle cx="23" cy="24" r="8" stroke="currentColor" stroke-width="3"/>
    <g stroke="currentColor" stroke-width="3" stroke-linecap="round">
      <line x1="23" y1="8" x2="23" y2="12"/><line x1="7" y1="24" x2="11" y2="24"/>
      <line x1="11.7" y1="12.7" x2="14.5" y2="15.5"/><line x1="34.3" y1="12.7" x2="31.5" y2="15.5"/>
      <line x1="11.7" y1="35.3" x2="14.5" y2="32.5"/>
    </g>
    <path d="M22 49H48.5C53.2 49 57 45.2 57 40.5C57 36.1 53.6 32.4 49.3 32.1C48.1 25.8 42.6 21 36 21C29.7 21 24.4 25.4 23 31.3C18.5 31.8 15 35.6 15 40.2C15 45.1 18.1 49 22 49Z" fill="var(--paper,#fff)" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>`,

  "clear-night": `<path d="M44.5 39.5A17 17 0 0 1 24.5 19.5A17 17 0 1 0 44.5 39.5Z" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <g fill="currentColor">
      <circle cx="44" cy="18" r="2"/><circle cx="51" cy="26" r="1.6"/><circle cx="38" cy="11" r="1.5"/>
    </g>`,

  "partly-cloudy-night": `<path d="M28.5 27.5A10.5 10.5 0 0 1 16.5 15.5A10.5 10.5 0 1 0 28.5 27.5Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <path d="M22 49H48.5C53.2 49 57 45.2 57 40.5C57 36.1 53.6 32.4 49.3 32.1C48.1 25.8 42.6 21 36 21C29.7 21 24.4 25.4 23 31.3C18.5 31.8 15 35.6 15 40.2C15 45.1 18.1 49 22 49Z" fill="var(--paper,#fff)" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>`,

  cloudy: `<path d="M36 22C37.5 16.8 42.3 13 48 13C53.5 13 58 17.5 58 23C58 26.8 55.9 30 52.8 31.7" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M17 48H46C51.5 48 56 43.5 56 38C56 32.8 52 28.5 46.9 28.1C45.4 20.6 38.8 15 31 15C23.5 15 17.2 20.2 15.5 27.2C9.6 27.7 5 32.6 5 38.6C5 43.8 10.9 48 17 48Z" fill="var(--paper,#fff)" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>`,

  fog: `${CLOUD(34)}<g stroke="currentColor" stroke-width="3.2" stroke-linecap="round">
      <line x1="10" y1="42" x2="54" y2="42"/><line x1="16" y1="50" x2="48" y2="50"/><line x1="12" y1="58" x2="42" y2="58"/>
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

  thunderstorm: `${CLOUD(33, 3.4)}<path d="M35 36L25 49H33L29 61L42 46H34L35 36Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <g stroke="currentColor" stroke-width="3.2" stroke-linecap="round">
      <line x1="17" y1="39" x2="12" y2="52"/><line x1="49" y1="39" x2="44" y2="52"/>
    </g>`,

  snow: `${CLOUD(35)}<g stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
      ${FLAKE(20, 48, 6)}${FLAKE(36, 52, 6)}${FLAKE(48, 45, 4)}
    </g>`,

  sleet: `${CLOUD(35)}<g stroke="currentColor" stroke-width="3" stroke-linecap="round">
      <line x1="20" y1="42" x2="16" y2="54"/><line x1="46" y1="42" x2="42" y2="54"/>
    </g>
    <g stroke="currentColor" stroke-width="2.5" stroke-linecap="round">${FLAKE(33, 50, 6)}</g>`,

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
