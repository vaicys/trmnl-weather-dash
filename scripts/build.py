#!/usr/bin/env python3
"""
Bundles src/icons.js, src/meteoswiss.js, src/transit.js, src/mock-data.js, and src/render.js
into a single, self-contained preview.html that opens directly in any browser (including file://)
with zero external dependencies or local server required.
"""

from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"


def strip_esm_syntax(code: str) -> str:
    # Remove import statements and export keywords so modules can be inlined cleanly
    code = re.sub(r'^\s*import\s+.*?;\s*$', '', code, flags=re.MULTILINE)
    code = re.sub(r'\bexport\s+(async\s+function|const|function|let|var)\b', r'\1', code)
    return code.strip()


def build():
    icons_js = strip_esm_syntax((SRC / "icons.js").read_text(encoding="utf-8"))
    meteo_js = strip_esm_syntax((SRC / "meteoswiss.js").read_text(encoding="utf-8"))
    transit_js = strip_esm_syntax((SRC / "transit.js").read_text(encoding="utf-8"))
    mock_js = strip_esm_syntax((SRC / "mock-data.js").read_text(encoding="utf-8"))
    render_js = strip_esm_syntax((SRC / "render.js").read_text(encoding="utf-8"))

    html = f"""<!DOCTYPE html>
<html lang="lt">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TRMNL Weather — Manegg</title>
  <style>
    * {{ box-sizing: border-box; }}
    body {{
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
    }}

    .toolbar {{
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
    }}

    .toolbar-group {{
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }}

    .toolbar-label {{
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #555;
      margin-right: 2px;
    }}

    .btn {{
      appearance: none;
      border: 1px solid #bbb;
      background: #fff;
      color: #111;
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }}

    .btn:hover {{
      background: #f3f3f1;
    }}

    .btn.active {{
      background: #111;
      color: #fff;
      border-color: #111;
    }}

    .bezel {{
      background: #1c1c1c;
      padding: 18px;
      border-radius: 14px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.18);
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }}

    .bezel-meta {{
      width: 100%;
      display: flex;
      justify-content: space-between;
      color: #aaa;
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      padding: 0 2px;
    }}

    .device-frame {{
      width: 800px;
      height: 480px;
      background: #fff;
      overflow: hidden;
      border: 1px solid #000;
    }}

    .device-frame--x {{
      /* Exact 4:3 aspect ratio of TRMNL X (1872x1404), scaled 0.5x for desktop viewing */
      width: 936px;
      height: 702px;
    }}

    .device-frame--eink {{
      filter: grayscale(100%) contrast(1000%);
    }}

    .device-frame iframe {{
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
    }}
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
    {icons_js}

    {meteo_js}

    {transit_js}

    {mock_js}

    {render_js}

    // ---- Controller ----
    const params = new URLSearchParams(window.location.search);
    const isHttp = window.location.protocol.startsWith("http");
    const transitOff = params.get("transit") === "0" || params.get("transit") === "false";
    const transitParam = params.get("transitState");
    const requestedScenario = params.get("scenario");
    const state = {{
      scenario:
        requestedScenario === "live" || (!requestedScenario && isHttp)
          ? "live"
          : (MOCK_SCENARIOS[requestedScenario] ? requestedScenario : "heavy-rain-windy"),
      transit: transitOff
        ? "off"
        : (MOCK_TRANSIT_STATES[transitParam] ? transitParam : "disrupted"),
      device: params.get("device") === "x" ? "x" : "og",
      einkSim: false,
    }};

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

    document.querySelector('[data-scenario="live"]').addEventListener("click", () => {{
      state.scenario = "live";
      render();
    }});

    Object.entries(MOCK_SCENARIOS).forEach(([key, sc]) => {{
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.dataset.scenario = key;
      b.textContent = sc.label;
      b.addEventListener("click", () => {{
        state.scenario = key;
        render();
      }});
      scenarioContainer.appendChild(b);
    }});

    document.querySelectorAll("[data-transit]").forEach((btn) => {{
      btn.addEventListener("click", () => {{
        state.transit = btn.dataset.transit;
        render();
      }});
    }});
    btnDevOg.addEventListener("click", () => {{ state.device = "og"; render(); }});
    btnDevX.addEventListener("click", () => {{ state.device = "x"; render(); }});
    btnEink.addEventListener("click", () => {{ state.einkSim = !state.einkSim; render(); }});
    btnRaw.addEventListener("click", () => {{
      const blob = new Blob([lastRenderedHtml], {{ type: "text/html;charset=utf-8" }});
      window.open(URL.createObjectURL(blob), "_blank", "noopener");
    }});

    async function loadLiveData(showTransit) {{
      const res = await fetch(`/api/live?plz=8041&transit=${{showTransit ? "1" : "0"}}`);
      if (!res.ok) throw new Error(`HTTP ${{res.status}}`);
      const raw = await res.json();
      const smn = raw.smnCsv ? parseSmnCsv(raw.smnCsv) : null;
      const weather = normalizeMeteoSwiss(raw.plz, smn, new Date());
      let transit = null;
      if (showTransit) {{
        const now = new Date();
        transit = {{
          s4: parseLineDepartures(raw.trainBoard, {{
            lineLabel: "S4",
            matchLine: (name, number, cat) => /^S\\s*4$/i.test(name) || (String(cat).toUpperCase() === "S" && number === "4"),
            matchTo: (to) => /Zürich\\s+HB/i.test(to),
          }}, now),
          bus70: parseLineDepartures(raw.busBoard, {{
            lineLabel: "70",
            matchLine: (name, number) => /\\b70\\b/.test(name) || number === "70",
            matchTo: (to) => /Wollishofen|Morgental/i.test(to),
          }}, now),
        }};
      }}
      return {{ ...weather, transit }};
    }}

    async function render() {{
      const showTransit = state.transit !== "off";

      document.querySelectorAll("[data-scenario]").forEach((el) => {{
        el.classList.toggle("active", el.dataset.scenario === state.scenario);
      }});
      document.querySelectorAll("[data-transit]").forEach((el) => {{
        el.classList.toggle("active", el.dataset.transit === state.transit);
      }});
      btnDevOg.classList.toggle("active", state.device === "og");
      btnDevX.classList.toggle("active", state.device === "x");
      btnEink.classList.toggle("active", state.einkSim);
      frame.classList.toggle("device-frame--x", state.device === "x");
      frame.classList.toggle("device-frame--eink", state.einkSim);

      metaSize.textContent =
        state.device === "x"
          ? "TRMNL X · 4:3 (1872 × 1404 scaled 50%)"
          : "TRMNL OG · 800 × 480 px";

      if (state.scenario === "live") {{
        metaUrl.textContent = `?transit=${{showTransit ? "1" : "0"}} (live)`;
        try {{
          const liveData = await loadLiveData(showTransit);
          lastRenderedHtml = renderDashboardDocument(liveData, {{ showTransit }});
          iframe.srcdoc = lastRenderedHtml;
        }} catch (err) {{
          iframe.srcdoc = `<body style="font-family:sans-serif;padding:32px"><h3>Live mode requires local dev server</h3><p>Run <code>python3 scripts/dev_server.py</code> and open <code>http://127.0.0.1:8787/</code> (or deploy to Cloudflare Workers).</p><pre>${{err.message}}</pre></body>`;
        }}
        return;
      }}

      const data = {{
        ...MOCK_SCENARIOS[state.scenario],
        transit: showTransit ? MOCK_TRANSIT_STATES[state.transit] : null,
      }};
      lastRenderedHtml = renderDashboardDocument(data, {{ showTransit }});
      iframe.srcdoc = lastRenderedHtml;

      const q = `?mock=${{state.scenario}}&transit=${{showTransit ? "1" : "0"}}` +
        (showTransit ? `&transitState=${{state.transit}}` : "");
      metaUrl.textContent = q;
    }}

    render();
  </script>
</body>
</html>
"""
    out_path = ROOT / "preview.html"
    out_path.write_text(html, encoding="utf-8")
    print(f"Wrote {out_path} ({len(html):,} bytes)")


if __name__ == "__main__":
    build()
