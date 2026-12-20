#!/usr/bin/env node
/**
 * letters-data.json -> letters-data.js 同期スクリプト（依存なし）
 * cards-preview.html を HTTP サーバーなしでローカル直開き（file://）しても
 * 常に最新の JSON 内容を描画できるようにする。
 */
import fs from "node:fs";
import path from "node:path";

const dir = import.meta.dirname;
const jsonPath = path.join(dir, "letters-data.json");
const jsPath = path.join(dir, "letters-data.js");

const raw = fs.readFileSync(jsonPath, "utf8");
const parsed = JSON.parse(raw);
const formatted = JSON.stringify(parsed, null, 2);

const output = `// Auto-generated from letters-data.json by sync-data.mjs — do not edit by hand.\nwindow.RUOSUEN_ARRIVAL_LETTERS = ${formatted};\n`;

if (process.argv.includes("--check")) {
  const existing = fs.existsSync(jsPath) ? fs.readFileSync(jsPath, "utf8") : "";
  if (existing !== output) {
    console.error("letters-data.js is out of sync with letters-data.json. Run: node dm/episode-01/print/arrival-letters/sync-data.mjs");
    process.exit(1);
  }
  console.log("OK: letters-data.js matches letters-data.json");
} else {
  fs.writeFileSync(jsPath, output, "utf8");
  console.log("Synced letters-data.js from letters-data.json");
}
