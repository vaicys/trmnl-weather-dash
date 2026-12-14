/**
 * Pure HTML templates for the TRMNL dashboard.
 */

export function transitTemplate({ header, alertIcon, rows }) {
  const items = rows
    .map((r) => {
      const time = r.cancelled ? `<s>${r.time}</s>` : r.time;
      const tag = r.cancelled
        ? `<span class="dep-x" aria-label="Cancelled">×</span>`
        : r.delayMin > 0
          ? `<span class="dep-delay">+${r.delayMin}'</span>`
          : "";
      return `<li class="dep"><span class="badge badge-${r.badgeStyle}">${r.line}</span><span class="dep-time">${time}</span>${tag}</li>`;
    })
    .join("");

  return `<aside class="transit" aria-label="Transit departures">
    <div class="transit-hdr"><span>${header}</span>${alertIcon}</div>
    <ul class="deps">${items}</ul>
  </aside>`;
}

export function dashboardFragmentTemplate({
  dateLabel,
  updatedTime,
  showTransit,
  heroIcon,
  tempC,
  extremeHtml,
  bottomHtml,
  transitHtml,
}) {
  return `<div class="mw-screen">
  <main class="dash">
    <header class="hdr">
      <h1>${dateLabel}</h1>
      <time class="updated">${updatedTime}</time>
    </header>
    <div class="body${showTransit ? " has-transit" : ""}">
      <section class="weather" aria-label="Weather">
        <div class="hero">
          ${heroIcon}
          <div class="temp-row">
            <span class="temp">${tempC}°</span>${extremeHtml}
          </div>
        </div>
        ${bottomHtml}
      </section>
      ${transitHtml}
    </div>
  </main>
</div>`;
}

export function dashboardDocumentTemplate({ css, innerHtml }) {
  return `<!DOCTYPE html>
<html lang="lt">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TRMNL Weather Dash</title>
  <style>
    html, body { width: 100%; height: 100%; margin: 0; background: #fff; }
    ${css}
  </style>
</head>
<body>
${innerHtml}
</body>
</html>`;
}
