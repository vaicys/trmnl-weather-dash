#!/usr/bin/env node
/**
 * Builds dist/preview.html by injecting src/ modules into scripts/preview-template.html.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = resolve(ROOT, "src");

const MODULE_PATHS = [
  "config.js",
  "ui/icons.js",
  "ui/styles.js",
  "ui/template.js",
  "services/meteoswiss.js",
  "services/transit.js",
  "fixtures/scenarios.js",
  "ui/render.js",
];

function stripEsmSyntax(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+["'][^"']+["'];\s*$/gm, "")
    .replace(/\bexport\s+(async\s+function|const|function|let|var)\b/g, "$1")
    .trim();
}

const bundle = MODULE_PATHS.map((rel) =>
  stripEsmSyntax(readFileSync(resolve(SRC, rel), "utf8"))
).join("\n\n");

const template = readFileSync(resolve(ROOT, "scripts/preview-template.html"), "utf8");
const html = template.replace("/* __INLINED_MODULES__ */", () => bundle);

const distDir = resolve(ROOT, "dist");
mkdirSync(distDir, { recursive: true });

const previewOut = resolve(distDir, "preview.html");
writeFileSync(previewOut, html, "utf8");
console.log(`Wrote ${previewOut} (${html.length.toLocaleString()} bytes)`);

const iconsBundle = stripEsmSyntax(readFileSync(resolve(SRC, "ui/icons.js"), "utf8"));
const iconsTpl = readFileSync(resolve(ROOT, "scripts/icons-template.html"), "utf8");
const iconsHtml = iconsTpl.replace("/* __INLINED_ICONS__ */", () => iconsBundle);
const iconsOut = resolve(distDir, "icons.html");
writeFileSync(iconsOut, iconsHtml, "utf8");
console.log(`Wrote ${iconsOut} (${iconsHtml.length.toLocaleString()} bytes)`);
