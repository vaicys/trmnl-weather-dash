#!/usr/bin/env python3
"""
Zero-dependency local dev server for testing live MeteoSwiss + SBB/ZVV data
in the browser using the exact JS parsers from src/meteoswiss.js & src/transit.js.

Usage:
  python3 scripts/dev_server.py
  Open http://localhost:8787/
"""

from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, parse_qs, quote
import json
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
PORT = 8787
UA = "trmnl-weather-dash/1.0 (+https://github.com)"


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=10) as r:
        return r.read().decode("utf-8", errors="replace")


class DevHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=UTF-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)

        if parsed.path == "/":
            self.path = "/preview.html"
            return super().do_GET()

        if parsed.path == "/api/live":
            qs = parse_qs(parsed.query)
            plz = (qs.get("plz") or ["8041"])[0].ljust(6, "0")
            want_transit = (qs.get("transit") or ["1"])[0] in ("1", "true")
            result = {}
            try:
                result["plz"] = json.loads(
                    fetch_text(f"https://app-prod-ws.meteoswiss-app.ch/v1/plzDetail?plz={plz}")
                )
            except Exception as e:
                result["plzError"] = str(e)
            try:
                result["smnCsv"] = fetch_text(
                    "https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/sma/ogd-smn_sma_t_now.csv"
                )
            except Exception as e:
                result["smnError"] = str(e)

            if want_transit:
                try:
                    result["trainBoard"] = json.loads(
                        fetch_text(
                            "https://transport.opendata.ch/v1/stationboard"
                            f"?station={quote('Zürich Manegg')}&transportations[]=train&limit=24&showCancelled=1"
                        )
                    )
                except Exception as e:
                    result["trainError"] = str(e)
                try:
                    result["busBoard"] = json.loads(
                        fetch_text(
                            "https://transport.opendata.ch/v1/stationboard"
                            f"?station={quote('Zürich, Manegg')}&transportations[]=bus&limit=24&showCancelled=1"
                        )
                    )
                except Exception as e:
                    result["busError"] = str(e)

            return self.send_json(result)

        return super().do_GET()


if __name__ == "__main__":
    server = HTTPServer(("127.0.0.1", PORT), DevHandler)
    print(f"Serving TRMNL Weather Dashboard at http://127.0.0.1:{PORT}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
