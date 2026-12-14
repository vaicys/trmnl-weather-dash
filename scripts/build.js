#!/usr/bin/env node
/**
 * Bundles src/icons.js, src/meteoswiss.js, src/transit.js, src/mock-data.js, and src/render.js
 * into a single self-contained preview.html (opens directly in any browser, including file://).
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = resolve(ROOT, "src");

function stripEsmSyntax(code) {
  return code
    .replace(/^\s*import\s+.*?;\s*$/gm, "")
    .replace(/\bexport\s+(async\s+function|const|function|let|var)\b/g, "$1")
    .trim();
}

const iconsJs = stripEsmSyntax(readFileSync(resolve(SRC, "icons.js"), "utf8"));
const meteoJs = stripEsmSyntax(readFileSync(resolve(SRC, "meteoswiss.js"), "utf8"));
const transitJs = stripEsmSyntax(readFileSync(resolve(SRC, "transit.js"), "utf8"));
const mockJs = stripEsmSyntax(readFileSync(resolve(SRC, "mock-data.js"), "utf8"));
const renderJs = stripEsmSyntax(readFileSync(resolve(SRC, "render.js"), "utf8"));

const html = `<!DOCTYPE html>
<html lang="lt">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TRMNL Weather — Manegg</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: #e9e9e7;
      color: #111;
      font-family: "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 20px 16px 36px;
      gap: 18px;
    }

    .toolbar {
      width: 100%;
      max-width: 960px;
      background: #fff;
      border: 1px solid #d4d4d0;
      border-radius: 10px;
      padding: 12px 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 18px;
      font-size: 13px;
    }

    .toolbar-group {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .toolbar-label {
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #555;
      margin-right: 2px;
    }

    .btn {
      appearance: none;
      border: 1px solid #bbb;
      background: #fff;
      color: #111;
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .btn:hover { background: #f3f3f1; }

    .btn.active {
      background: #111;
      color: #fff;
      border-color: #111;
    }

    .bezel {
      background: #1c1c1c;
      padding: 18px;
      border-radius: 14px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.18);
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .bezel-meta {
      width: 100%;
      display: flex;
      justify-content: space-between;
      color: #aaa;
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      padding: 0 2px;
    }

    .device-frame {
      width: 800px;
      height: 480px;
      background: #fff;
      overflow: hidden;
      border: 1px solid #000;
    }

    .device-frame--x {
      width: 936px;
      height: 702px;
    }

    .device-frame--eink {
      filter: grayscale(100%) contrast(1000%);
    }

    .device-frame iframe {
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-group" id="scenario-buttons">
      <span class="toolbar-label">Source</span>
      <button class="btn" data-scenario="live" type="button">Live (Manegg)</button>
    </div>

    <div class="toolbar-group" id="transit-buttons">
      <span class="toolbar-label">Transit</span>
      <button class="btn" data-transit="off" type="button">Off</button>
      <button class="btn" data-transit="normal" type="button">Normal</button>
      <button class="btn" data-transit="delayed" type="button">Delayed</button>
      <button class="btn" data-transit="disrupted" type="button">Disrupted</button>
    </div>

    <div class="toolbar-group">
      <span class="toolbar-label">Device</span>
      <button class="btn active" id="btn-dev-og" type="button">TRMNL OG (800×480)</button>
      <button class="btn" id="btn-dev-x" type="button">TRMNL X (4:3)</button>
    </div>

    <div class="toolbar-group">
      <button class="btn" id="btn-eink" type="button">1-Bit E-Ink Sim</button>
      <button class="btn" id="btn-raw" type="button">Open Raw HTML ↗</button>
    </div>
  </div>

  <div class="bezel">
    <div class="device-frame" id="device-frame">
      <iframe id="dashboard-iframe" title="TRMNL Weather Dashboard"></iframe>
    </div>
    <div class="bezel-meta">
      <span id="meta-url">?scenario=heavy-rain-windy&amp;transit=1</span>
      <span id="meta-size">TRMNL OG · 800 × 480 px</span>
    </div>
  </div>

  <script>
    // ---- Inlined modules from src/ ----
    ${iconsJs}

    ${meteoJs}

    ${transitJs}

    ${mockJs}

    ${renderJs}

    // ---- Controller ----
    const params = new URLSearchParams(window.location.search);
    const isHttp = window.location.protocol.startsWith("http");
    const transitOff = params.get("transit") === "0" || params.get("transit") === "false";
    const transitParam = params.get("transitState");
    const requestedScenario = params.get("scenario");
    const state = {
      scenario:
        requestedScenario === "live" || (!requestedScenario && isHttp)
          ? "live"
          : (MOCK_SCENARIOS[requestedScenario] ? requestedScenario : "heavy-rain-windy"),
      transit: transitOff
        ? "off"
        : (MOCK_TRANSIT_STATES[transitParam] ? transitParam : "disrupted"),
      device: params.get("device") === "x" ? "x" : "og",
      einkSim: false,
    };

    const scenarioContainer = document.getElementById("scenario-buttons");
    const iframe = document.getElementById("dashboard-iframe");
    const frame = document.getElementById("device-frame");
    const metaUrl = document.getElementById("meta-url");
    const metaSize = document.getElementById("meta-size");
    const btnDevOg = document.getElementById("btn-dev-og");
    const btnDevX = document.getElementById("btn-dev-x");
    const btnEink = document.getElementById("btn-eink");
    const btnRaw = document.getElementById("btn-raw");

    let lastRenderedHtml = "";

    document.querySelector('[data-scenario="live"]').addEventListener("click", () => {
      state.scenario = "live";
      render();
    });

    Object.entries(MOCK_SCENARIOS).forEach(([key, sc]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.dataset.scenario = key;
      b.textContent = sc.label;
      b.addEventListener("click", () => {
        state.scenario = key;
        render();
      });
      scenarioContainer.appendChild(b);
    });

    document.querySelectorAll("[data-transit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.transit = btn.dataset.transit;
        render();
      });
    });
    btnDevOg.addEventListener("click", () => { state.device = "og"; render(); });
    btnDevX.addEventListener("click", () => { state.device = "x"; render(); });
    btnEink.addEventListener("click", () => { state.einkSim = !state.einkSim; render(); });
    btnRaw.addEventListener("click", () => {
      const blob = new Blob([lastRenderedHtml], { type: "text/html;charset=utf-8" });
      window.open(URL.createObjectURL(blob), "_blank", "noopener");
    });

    async function render() {
      const showTransit = state.transit !== "off";

      document.querySelectorAll("[data-scenario]").forEach((el) => {
        el.classList.toggle("active", el.dataset.scenario === state.scenario);
      });
      document.querySelectorAll("[data-transit]").forEach((el) => {
        el.classList.toggle("active", el.dataset.transit === state.transit);
      });
      btnDevOg.classList.toggle("active", state.device === "og");
      btnDevX.classList.toggle("active", state.device === "x");
      btnEink.classList.toggle("active", state.einkSim);
      frame.classList.toggle("device-frame--x", state.device === "x");
      frame.classList.toggle("device-frame--eink", state.einkSim);

      metaSize.textContent =
        state.device === "x"
          ? "TRMNL X · 4:3 (1872 × 1404 scaled 50%)"
          : "TRMNL OG · 800 × 480 px";

      if (state.scenario === "live") {
        metaUrl.textContent = \`?transit=\${showTransit ? "1" : "0"} (live)\`;
        try {
          const res = await fetch(\`/?transit=\${showTransit ? "1" : "0"}\`);
          if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
          lastRenderedHtml = await res.text();
          iframe.srcdoc = lastRenderedHtml;
        } catch (err) {
          iframe.srcdoc = \`<body style="font-family:sans-serif;padding:32px"><h3>Live mode requires local dev server</h3><p>Run <code>node scripts/dev-server.js</code> and open <code>http://127.0.0.1:8787/preview</code>.</p><pre>\${err.message}</pre></body>\`;
        }
        return;
      }

      const data = {
        ...MOCK_SCENARIOS[state.scenario],
        transit: showTransit ? MOCK_TRANSIT_STATES[state.transit] : null,
      };
      lastRenderedHtml = renderDashboardDocument(data, { showTransit });
      iframe.srcdoc = lastRenderedHtml;

      const q = \`?mock=\${state.scenario}&transit=\${showTransit ? "1" : "0"}\` +
        (showTransit ? \`&transitState=\${state.transit}\` : "");
      metaUrl.textContent = q;
    }

    render();
  </script>
</body>
</html>
`;

const outPath = resolve(ROOT, "preview.html");
writeFileSync(outPath, html, "utf8");
console.log(`Wrote ${outPath} (${html.length.toLocaleString()} bytes)`);
