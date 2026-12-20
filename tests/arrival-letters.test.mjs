import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
const KIT_DIR = path.join(ROOT, "dm/episode-01/print/arrival-letters");
const DATA_JSON_PATH = path.join(KIT_DIR, "letters-data.json");
const DATA_JS_PATH = path.join(KIT_DIR, "letters-data.js");
const README_PATH = path.join(KIT_DIR, "README.md");
const HTML_PATH = path.join(KIT_DIR, "cards-preview.html");

const FORBIDDEN_EP1_SPOILERS = [
  "洞窟",
  "巨狼",
  "はぐれ狼",
  "月の石",
  "月光石",
  "地底湖",
  "空雪花",
  "年渡の鯨",
  "鯨",
  "ラウル",
  "九聖獣",
  "S34",
  "リヴ",
];

const EXTRA_SECRET_GUARD = [
  "モグラ商館の指輪",
  "Ring of Mind Shielding",
  "神核",
  "魂の残響",
  "レイライン",
  "エーテル",
  "花便り",
  "白い花",
  "月光",
];

const UNOCCUPIED_FACTIONS = [
  "王立地図院",
  "伽藍の塔",
  "星路教会",
  "クェンサ",
  "竜骨亭",
];

const PUBLIC_PAGES_FORBIDDEN_PATHS = [
  /^docs\//,
  /^players\//,
  /^adventures\//,
  /^assets\/site\.js$/,
  /^assets\/reader-release\.json$/,
  /^llms\.txt$/,
  /^index\.html$/,
];

const data = JSON.parse(fs.readFileSync(DATA_JSON_PATH, "utf8"));
const readme = fs.readFileSync(README_PATH, "utf8");
const html = fs.readFileSync(HTML_PATH, "utf8");

function resolveGitBin() {
  const macCltGit = "/Library/Developer/CommandLineTools/usr/bin/git";
  return fs.existsSync(macCltGit) ? macCltGit : "git";
}

function collectPlayerFacingEntries() {
  const entries = [];
  for (const slot of data.activeSlots) {
    if (slot.status === "confirmed") {
      entries.push({
        id: `activeSlot:${slot.slotId} (${slot.pcName})`,
        recipient: slot.recipient,
        sender: slot.sender,
        deliveryContext: slot.deliveryContext,
        lines: slot.lines,
      });
    }
  }
  for (const tpl of data.unoccupiedFactionTemplates) {
    entries.push({
      id: `template:${tpl.key} (${tpl.faction})`,
      recipient: tpl.recipient,
      sender: tpl.sender,
      deliveryContext: tpl.deliveryContext,
      lines: tpl.lines,
    });
  }
  return entries;
}

test("structure: 4 active slots (PC #1 & #2 confirmed, PC #3 & #4 awaiting sheets) and 5 unoccupied factions", () => {
  assert.equal(data.activeSlots.length, 4, "Must define exactly 4 PC slots");

  const [pc1, pc2, pc3, pc4] = data.activeSlots;
  assert.equal(pc1.slotId, "pc1");
  assert.equal(pc1.status, "confirmed");
  assert.match(pc1.pcName, /オリバ・グレイロック/);

  assert.equal(pc2.slotId, "pc2");
  assert.equal(pc2.status, "confirmed");
  assert.match(pc2.pcName, /ロラン/);

  for (const pending of [pc3, pc4]) {
    if (pending.status !== "confirmed") {
      assert.equal(pending.status, "awaiting_pc_sheet");
      assert.match(
        pending.statusBadge,
        /【未確定・PC提出後に確定】/,
        `${pending.slotId} must clearly show pending badge`,
      );
      assert.ok(
        data.unoccupiedFactionTemplates.some((t) => t.key === pending.defaultTemplateKey),
        `${pending.slotId} defaultTemplateKey must reference a valid faction template`,
      );
    }
  }

  const factions = data.unoccupiedFactionTemplates.map((t) => t.faction);
  assert.deepEqual(
    factions,
    UNOCCUPIED_FACTIONS,
    "Must cover all 5 unoccupied factions in canonical order",
  );
  for (const tpl of data.unoccupiedFactionTemplates) {
    assert.match(
      tpl.statusBadge,
      /【未確定・PC提出後に確定】/,
      `Template ${tpl.faction} must clearly carry pending badge`,
    );
  }
});

test("canon hooks: Oliver and Rolan letters match PR #277 / #278 canon without spoilers", () => {
  const oliver = data.activeSlots.find((s) => s.slotId === "pc1");
  const oliverText = oliver.lines.join("\n");
  assert.match(oliver.sender, /タッカー/);
  assert.match(oliverText, /摩天楼/);
  assert.match(oliverText, /微かに音が鳴る魔石/);
  assert.match(oliverText, /モグラの寝床/);

  const rolan = data.activeSlots.find((s) => s.slotId === "pc2");
  const rolanText = rolan.lines.join("\n");
  assert.match(rolan.sender, /ベル|川船宿/);
  assert.match(rolanText, /河港/);
  assert.match(rolanText, /モグラの寝床/);
  assert.match(rolanText, /ガルド/);
  assert.match(rolanText, /地下の門/);
});

test("spoiler guard: ZERO forbidden Episode 1 spoilers or Ep2+ secrets in any player-facing letter text", () => {
  assert.deepEqual(
    data.forbiddenSpoilers,
    FORBIDDEN_EP1_SPOILERS,
    "JSON forbiddenSpoilers metadata must stay aligned with test guard",
  );

  const allBlocked = [...FORBIDDEN_EP1_SPOILERS, ...EXTRA_SECRET_GUARD];
  const entries = collectPlayerFacingEntries();
  assert.ok(entries.length >= 7, "Should inspect at least 2 confirmed letters + 5 faction templates");

  for (const entry of entries) {
    const combined = [
      entry.recipient,
      entry.sender,
      entry.deliveryContext,
      ...entry.lines,
    ].join("\n");

    for (const term of allBlocked) {
      assert.ok(
        !combined.includes(term),
        `Forbidden spoiler "${term}" leaked into ${entry.id}:\n${combined}`,
      );
    }
  }

  // Also verify every quoted letter block inside README.md stays spoiler-free and matches JSON lines.
  const quoteBlocks = [...readme.matchAll(/(?:^> .+\n?)+/gm)].map((m) =>
    m[0]
      .split("\n")
      .filter((l) => l.startsWith("> "))
      .map((l) => l.replace(/^> /, "").trimEnd()),
  );
  // Skip the top DM spoiler warning callout and the Go/No-Go fairness note; check all 7 letter blocks.
  const letterBlocks = quoteBlocks.filter(
    (lines) => lines.length >= 3 && !lines[0].includes("SPOILER WARNING") && !lines[0].includes("公平性の鉄則"),
  );
  assert.equal(letterBlocks.length, 7, "README.md must render all 7 letter quote blocks (2 PCs + 5 templates)");
  for (const block of letterBlocks) {
    const joined = block.join("\n");
    for (const term of allBlocked) {
      assert.ok(!joined.includes(term), `Forbidden spoiler "${term}" found in README.md letter block:\n${joined}`);
    }
  }
  for (const entry of entries) {
    const found = letterBlocks.some(
      (block) => block.join("\n") === entry.lines.join("\n"),
    );
    assert.ok(found, `README.md letter text drifted from letters-data.json for ${entry.id}`);
  }
});

test("symmetry guard: 3-4 lines, 110-160 Japanese characters, and balanced length spread across all slots", () => {
  const { minLines, maxLines, minChars, maxChars, maxSpreadChars } = data.symmetryRules;
  assert.equal(minLines, 3);
  assert.equal(maxLines, 4);
  assert.equal(minChars, 110);
  assert.equal(maxChars, 160);

  const entries = collectPlayerFacingEntries();
  const lengths = [];

  for (const entry of entries) {
    assert.ok(
      Array.isArray(entry.lines) && entry.lines.length >= minLines && entry.lines.length <= maxLines,
      `${entry.id} must have ${minLines}-${maxLines} lines (got ${entry.lines?.length})`,
    );
    for (const line of entry.lines) {
      assert.ok(line.trim().length > 0, `${entry.id} contains an empty line`);
      assert.equal(line, line.trim(), `${entry.id} contains leading/trailing whitespace`);
    }
    const charLen = entry.lines.join("").length;
    lengths.push({ id: entry.id, charLen });
    assert.ok(
      charLen >= minChars && charLen <= maxChars,
      `${entry.id} character count ${charLen} is outside ${minChars}-${maxChars}`,
    );
  }

  const counts = lengths.map((x) => x.charLen);
  const spread = Math.max(...counts) - Math.min(...counts);
  assert.ok(
    spread <= maxSpreadChars,
    `Character spread across slots (${spread}) exceeds ${maxSpreadChars}: ${JSON.stringify(lengths)}`,
  );

  // Verify README documented character counts stay aligned with JSON letter lengths.
  const readmeCounts = [...readme.matchAll(/- \*\*文字数\*\*：(\d+)行・(\d+)文字/g)].map((m) => ({
    lines: Number(m[1]),
    chars: Number(m[2]),
  }));
  assert.equal(readmeCounts.length, entries.length, "README.md must list character count for all 7 letters");
  entries.forEach((entry, idx) => {
    assert.equal(readmeCounts[idx].lines, entry.lines.length, `README line count mismatch for ${entry.id}`);
    assert.equal(readmeCounts[idx].chars, entry.lines.join("").length, `README char count mismatch for ${entry.id}`);
  });
});

test("offline bundle & HTML preview: letters-data.js matches JSON and cards-preview.html has print/copy/valid JS", () => {
  const jsText = fs.readFileSync(DATA_JS_PATH, "utf8");
  const expectedPrefix = "// Auto-generated from letters-data.json by sync-data.mjs";
  assert.ok(jsText.startsWith(expectedPrefix), "letters-data.js should be generated by sync-data.mjs");
  const jsonPart = jsText
    .replace(/^\/\/[^\n]*\n/, "")
    .replace(/^window\.RUOSUEN_ARRIVAL_LETTERS\s*=\s*/, "")
    .replace(/;\s*$/, "");
  assert.deepEqual(
    JSON.parse(jsonPart),
    data,
    "letters-data.js is out of sync with letters-data.json (run sync-data.mjs)",
  );

  assert.match(html, /@media print/, "cards-preview.html must include print stylesheet");
  assert.match(html, /letters-data\.json/, "cards-preview.html must load letters-data.json");
  assert.match(html, /letters-data\.js/, "cards-preview.html must include offline fallback letters-data.js");
  assert.match(html, /Discord\/LINE用にコピー/, "cards-preview.html must provide Discord/LINE copy button");

  const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(inlineScripts.length, 1, "Expected 1 inline script block in cards-preview.html");
  assert.doesNotThrow(() => new Function(inlineScripts[0]), "Inline script in cards-preview.html must be valid JS");
});

test("public Pages boundary: ZERO public Pages files modified vs main", () => {
  const git = resolveGitBin();
  const changed = new Set();

  // Check committed diff against main (when main branch exists locally).
  try {
    const out = execFileSync(git, ["diff", "--name-only", "main"], { cwd: ROOT, encoding: "utf8" });
    for (const f of out.split("\n").map((s) => s.trim()).filter(Boolean)) {
      changed.add(f);
    }
  } catch {
    // Shallow clone without main ref: fall through to working-tree status check.
  }

  // Check staged/unstaged/untracked working tree changes too.
  const statusOut = execFileSync(git, ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" });
  for (const line of statusOut.split("\n").filter(Boolean)) {
    const filePath = line.slice(3).trim().replace(/^"|"$/g, "");
    if (filePath) changed.add(filePath);
  }

  const violations = [...changed].filter((f) =>
    PUBLIC_PAGES_FORBIDDEN_PATHS.some((re) => re.test(f)),
  );
  assert.deepEqual(
    violations,
    [],
    `Public Pages files must NEVER be modified by the arrival letters kit: ${violations.join(", ")}`,
  );
});
