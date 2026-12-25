#!/usr/bin/env node
/**
 * DaD_Ruosuen episode.json automated QA & 1-screen full-review HTML generator.
 * Usage:
 *   node scripts/audit-episode.mjs <episode.json> [--template] [--render-review <out.html>]
 */
import { auditRoute } from './exploration.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const VALID_MODES = new Set(['sequence', 'roleplay', 'exploration', 'combat']);
export const VALID_STRETCH = new Set(['required', 'expandable', 'cuttable']);

// Difficult-to-read kanji for live voice reading (must be paraphrased or followed by （...）)
export const DIFFICULT_KANJI = [
  '背負子', '鬱蒼', '仄か', '佇む', '蠢く', '澱む', '褪せる', '軋む',
  '抉る', '咆哮', '刹那', '畏怖', '燐光', '嘶く', '翳る', '綻ぶ',
  '滲む', '聳える', '迸る', '俯く', '嘲る', '躊躇う', '躊躇', '呟く',
  '蹲る', '頷く', '眩い', '凄惨', '瘴気', '蠢動',
];

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function loadKnownAssetIds(repoRoot, episodePath) {
  const ids = new Set();
  const candidates = [
    path.join(repoRoot, 'campaign', 'media-manifest.json'),
    path.join(path.dirname(path.resolve(episodePath)), 'media-manifest.json'),
  ];
  for (const c of candidates) {
    if (!fs.existsSync(c)) continue;
    const parsed = JSON.parse(fs.readFileSync(c, 'utf8'));
    for (const a of parsed.assets || []) {
      if (a && typeof a.id === 'string') ids.add(a.id);
    }
  }
  return ids;
}

export function findUnrubiedKanji(text) {
  const hits = [];
  for (const term of DIFFICULT_KANJI) {
    let idx = text.indexOf(term);
    while (idx !== -1) {
      const after = text.slice(idx + term.length);
      if (!/^[（(][^）)]+[）)]/.test(after)) {
        hits.push(term);
      }
      idx = text.indexOf(term, idx + term.length);
    }
  }
  return [...new Set(hits)];
}

export function auditEpisode(ep, { knownAssetIds = new Set(), isTemplate = false } = {}) {
  const errors = [];
  const warnings = [];

  for (const key of ['episode_id', 'title', 'target_duration_minutes', 'scenes', 'encounters']) {
    if (ep?.[key] === undefined || ep[key] === null) errors.push(`missing required field: ${key}`);
  }
  if (typeof ep?.target_duration_minutes !== 'number' || ep.target_duration_minutes <= 0) {
    errors.push('target_duration_minutes must be a positive number');
  }
  if (!Array.isArray(ep?.scenes) || ep.scenes.length === 0) {
    errors.push('scenes must be a non-empty array');
    return { errors, warnings, stats: { requiredMinutes: 0, expandableMinutes: 0, cuttableMinutes: 0, totalMinutes: 0 } };
  }

  let requiredMinutes = 0;
  let expandableMinutes = 0;
  let cuttableMinutes = 0;
  let hasReflectionBeat = false;
  const sceneIds = new Set();

  for (let i = 0; i < ep.scenes.length; i++) {
    const s = ep.scenes[i];
    const loc = `scenes[${i}] (${s?.id || 'no-id'})`;
    if (!s?.id || typeof s.id !== 'string') errors.push(`${loc}: missing id`);
    else if (sceneIds.has(s.id)) errors.push(`${loc}: duplicate scene id`);
    else sceneIds.add(s.id);

    if (!s?.title || typeof s.title !== 'string') errors.push(`${loc}: missing title`);
    if (!VALID_MODES.has(s?.mode)) errors.push(`${loc}: invalid mode "${s?.mode}"`);
    if (!VALID_STRETCH.has(s?.stretch_tag)) errors.push(`${loc}: missing/invalid stretch_tag "${s?.stretch_tag}"`);
    if (typeof s?.estimated_minutes !== 'number' || s.estimated_minutes <= 0) {
      errors.push(`${loc}: estimated_minutes must be > 0`);
    } else {
      if (s.stretch_tag === 'required') requiredMinutes += s.estimated_minutes;
      else if (s.stretch_tag === 'expandable') expandableMinutes += s.estimated_minutes;
      else if (s.stretch_tag === 'cuttable') cuttableMinutes += s.estimated_minutes;
    }

    if (s?.reflection_beat === true) hasReflectionBeat = true;

    // Read-aloud difficult kanji check
    for (let j = 0; j < (s?.read_aloud || []).length; j++) {
      const line = String(s.read_aloud[j]);
      const hits = findUnrubiedKanji(line);
      if (hits.length) {
        errors.push(`${loc}.read_aloud[${j}]: unrubied difficult kanji (${hits.join(', ')}) — paraphrase or add （ふりがな）`);
      }
    }

    // Asset ID resolution check
    const checkAsset = (id, label) => {
      if (!id) return;
      if (isTemplate && String(id).startsWith('example:')) return;
      if (knownAssetIds.size > 0 && !knownAssetIds.has(id)) {
        errors.push(`${loc}.${label}: unknown asset id "${id}" (not in media-manifest.json)`);
      }
    };
    checkAsset(s?.still_id, 'still_id');
    checkAsset(s?.bgm_id, 'bgm_id');
    for (let p = 0; p < (s?.portraits || []).length; p++) {
      checkAsset(s.portraits[p]?.id, `portraits[${p}].id`);
    }
  }

  if (!hasReflectionBeat) {
    errors.push('missing post-climax PC reflection scene (require at least one scene with reflection_beat: true)');
  }

  // Encounter completeness
  if (!Array.isArray(ep?.encounters)) {
    errors.push('encounters must be an array');
  } else {
    for (let i = 0; i < ep.encounters.length; i++) {
      const enc = ep.encounters[i];
      const loc = `encounters[${i}] (${enc?.id || 'no-id'})`;
      if (!enc?.id) errors.push(`${loc}: missing id`);
      if (!enc?.title) errors.push(`${loc}: missing title`);
      if (enc?.combat_possible === true) {
        if (!Array.isArray(enc.enemies) || enc.enemies.length === 0) {
          errors.push(`${loc}: combat_possible encounter missing enemies[]`);
        }
        if (!enc.initial_layout || typeof enc.initial_layout !== 'string' || !enc.initial_layout.trim()) {
          errors.push(`${loc}: combat_possible encounter missing initial_layout`);
        }
        if (!enc.avoidance_condition || typeof enc.avoidance_condition !== 'string' || !enc.avoidance_condition.trim()) {
          errors.push(`${loc}: combat_possible encounter missing avoidance_condition`);
        }
        if (typeof enc.estimated_minutes !== 'number' || enc.estimated_minutes <= 0) {
          errors.push(`${loc}: combat_possible encounter missing estimated_minutes > 0`);
        }
      }
    }
  }

  const totalMinutes = requiredMinutes + expandableMinutes + cuttableMinutes;
  if (ep.schema_version === "1.1" || ep.route) {
    errors.push(...auditRoute(ep));
    if (totalMinutes < ep.target_duration_minutes) warnings.push("planned time below target");
  }
  if (typeof ep?.target_duration_minutes === 'number' && requiredMinutes > ep.target_duration_minutes + 30) {
    warnings.push(`requiredMinutes (${requiredMinutes}m) exceeds target_duration_minutes (${ep.target_duration_minutes}m) by >30m`);
  }

  return {
    errors,
    warnings,
    stats: { requiredMinutes, expandableMinutes, cuttableMinutes, totalMinutes },
  };
}

export function renderFullReviewHtml(ep, auditResult) {
  const badgeColor = {
    required: '#2563eb',
    expandable: '#059669',
    cuttable: '#d97706',
  };
  const stretchLabel = {
    required: '必須',
    expandable: '伸ばせる',
    cuttable: 'カット可',
  };

  const sceneHtml = (ep.scenes || []).map((s) => {
    const readAloud = (s.read_aloud || []).map((l) => `<p class="line">${escapeHtml(l)}</p>`).join('') || '<p class="muted">（読み上げなし）</p>';
    const notes = (s.dm_notes || []).map((n) => `<li>${escapeHtml(n)}</li>`).join('');
    const portraits = (s.portraits || []).map((p) => `<code>${escapeHtml(p.id)}</code> (${escapeHtml(p.position || '-')})${p.note ? ' — ' + escapeHtml(p.note) : ''}`).join('<br>') || 'なし';
    const hooks = (s.pc_hooks || []).map((h) => `<li><strong>${escapeHtml(h.pc)}</strong>：${escapeHtml(h.trigger)} → ${escapeHtml(h.clue)}</li>`).join('');
    const qas = (s.qa_hooks || []).map((q) => `<li><strong>${escapeHtml(q.heading)}</strong> — ${escapeHtml(q.summary)}<br>「${escapeHtml(q.reply)}」</li>`).join('');
    return `
    <section class="card">
      <div class="card-head">
        <div>
          <span class="meta">${escapeHtml(s.chapter)} / ${escapeHtml(s.id)} / ${escapeHtml(s.mode)}</span>
          <h2>${escapeHtml(s.title)}${s.reflection_beat ? ' <span class="tag reflect">余韻ビート</span>' : ''}</h2>
        </div>
        <div class="badges">
          <span class="tag" style="background:${badgeColor[s.stretch_tag] || '#475569'}">${stretchLabel[s.stretch_tag] || s.stretch_tag}</span>
          <span class="tag dark">${escapeHtml(s.estimated_minutes)} 分</span>
        </div>
      </div>
      <div class="grid">
        <div><strong>静止画</strong>：<code>${escapeHtml(s.still_id || 'なし')}</code></div>
        <div><strong>BGM</strong>：<code>${escapeHtml(s.bgm_id || 'なし')}</code></div>
        <div><strong>立ち絵</strong>：${portraits}</div>
      </div>
      <h3>読み上げ台本</h3>
      <div class="read-aloud">${readAloud}</div>
      ${notes ? `<h3>DMメモ</h3><ul>${notes}</ul>` : ''}
      ${hooks ? `<h3>4PCフック</h3><ul>${hooks}</ul>` : ''}
      ${qas ? `<h3>想定Q&amp;A</h3><ul>${qas}</ul>` : ''}
      ${s.safety_valve ? `<p class="safety"><strong>安全弁：</strong>${escapeHtml(s.safety_valve)}</p>` : ''}
    </section>`;
  }).join('\n');

  const encHtml = (ep.encounters || []).map((e) => {
    const enemies = (e.enemies || []).map((m) => `<li><strong>${escapeHtml(m.name)}</strong> ×${escapeHtml(m.count)}（CR ${escapeHtml(m.cr)} / AC ${escapeHtml(m.ac)} / HP ${escapeHtml(m.hp)}）— ${escapeHtml(m.special || '')}</li>`).join('');
    return `
    <section class="card">
      <div class="card-head">
        <div>
          <span class="meta">${escapeHtml(e.id)} / 区間 ${escapeHtml(e.section || '-')}</span>
          <h2>${escapeHtml(e.title)}</h2>
        </div>
        <div class="badges">
          <span class="tag" style="background:${e.combat_possible ? '#dc2626' : '#475569'}">${e.combat_possible ? '戦闘可' : '非戦闘'}</span>
          <span class="tag dark">${escapeHtml(e.estimated_minutes || '-')} 分</span>
        </div>
      </div>
      ${enemies ? `<h3>敵データ</h3><ul>${enemies}</ul>` : ''}
      ${e.initial_layout ? `<p><strong>初期配置：</strong>${escapeHtml(e.initial_layout)}</p>` : ''}
      ${e.avoidance_condition ? `<p><strong>回避条件：</strong>${escapeHtml(e.avoidance_condition)}</p>` : ''}
    </section>`;
  }).join('\n');

  const st = auditResult.stats;
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>${escapeHtml(ep.title)} — 1画面全編レビュー</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background:#0f172a; color:#e2e8f0; margin:0; padding:24px; line-height:1.6; }
  main { max-width:960px; margin:0 auto; }
  h1 { margin:0 0 8px; }
  .summary { display:flex; flex-wrap:wrap; gap:12px; background:#1e293b; padding:14px 18px; border-radius:10px; margin:16px 0 24px; }
  .card { background:#1e293b; border:1px solid #334155; border-radius:10px; padding:16px 20px; margin-bottom:16px; }
  .card-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; border-bottom:1px solid #334155; padding-bottom:10px; margin-bottom:12px; }
  .card-head h2 { margin:4px 0 0; font-size:1.15rem; }
  .meta { font-size:0.8rem; color:#94a3b8; }
  .badges { display:flex; gap:6px; flex-shrink:0; }
  .tag { display:inline-block; padding:2px 8px; border-radius:999px; font-size:0.78rem; color:#fff; }
  .tag.dark { background:#334155; }
  .tag.reflect { background:#7c3aed; margin-left:6px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:8px; font-size:0.9rem; background:#0f172a; padding:10px 12px; border-radius:8px; }
  .read-aloud { background:#0b1220; border-left:3px solid #38bdf8; padding:10px 14px; border-radius:4px; }
  .line { margin:4px 0; }
  .safety { background:#172554; padding:8px 12px; border-radius:6px; font-size:0.9rem; }
  .muted { color:#94a3b8; }
  .err { background:#7f1d1d; padding:10px 14px; border-radius:8px; margin-bottom:16px; }
  .ok { background:#064e3b; padding:10px 14px; border-radius:8px; margin-bottom:16px; }
  code { background:#0f172a; padding:1px 5px; border-radius:4px; font-size:0.85em; }
  h3 { font-size:0.92rem; color:#93c5fd; margin:14px 0 6px; }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(ep.title)} <span class="meta">(${escapeHtml(ep.episode_id)})</span></h1>
  <div class="summary">
    <span><strong>目標時間：</strong>${escapeHtml(ep.target_duration_minutes)}分</span>
    <span><strong>必須：</strong>${st.requiredMinutes}分</span>
    <span><strong>カット可：</strong>${st.cuttableMinutes}分</span>
    <span><strong>伸ばせる：</strong>${st.expandableMinutes}分</span>
    <span><strong>合計：</strong>${st.totalMinutes}分</span>
    <span><strong>監査：</strong>${auditResult.errors.length} errors / ${auditResult.warnings.length} warnings</span>
  </div>
  ${auditResult.errors.length
    ? `<div class="err"><strong>エラー：</strong><ul>${auditResult.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul></div>`
    : `<div class="ok">自動監査合格（0 errors）</div>`}
  ${ep.rewards_and_prices ? `<section class="card"><h3>報酬相場・FAQ</h3><p><strong>報酬：</strong>${escapeHtml(ep.rewards_and_prices.quest_reward_summary)}</p><p><strong>なぜ街で買えないか：</strong>${escapeHtml(ep.rewards_and_prices.why_not_in_town_faq)}</p></section>` : ''}
  <h2>シーン一覧</h2>
  ${sceneHtml}
  <h2>遭遇・戦闘一覧</h2>
  ${encHtml || '<p class="muted">遭遇定義なし</p>'}
</main>
</body>
</html>
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const epFile = args.find((a) => !a.startsWith('--'));
  if (!epFile) {
    console.error('Usage: node scripts/audit-episode.mjs <episode.json> [--template] [--render-review <out.html>]');
    process.exit(1);
  }
  const isTemplate = args.includes('--template');
  const renderIdx = args.indexOf('--render-review');
  const renderOut = renderIdx >= 0 ? args[renderIdx + 1] : null;
  const repoRoot = path.resolve(import.meta.dirname, '..');
  const ep = JSON.parse(fs.readFileSync(epFile, 'utf8'));
  const knownAssetIds = loadKnownAssetIds(repoRoot, epFile);
  const result = auditEpisode(ep, { knownAssetIds, isTemplate });
  for (const e of result.errors) console.error('EPISODE ERROR:', e);
  for (const w of result.warnings) console.warn('EPISODE WARN:', w);
  if (renderOut) {
    const absOut = path.resolve(renderOut);
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, renderFullReviewHtml(ep, result), 'utf8');
    console.log(`Review HTML written: ${absOut}`);
  }
  console.log(
    `Episode audit: ${ep.episode_id} | req=${result.stats.requiredMinutes}m ext=${result.stats.expandableMinutes}m cut=${result.stats.cuttableMinutes}m | ${result.errors.length} errors, ${result.warnings.length} warnings`
  );
  if (result.errors.length) process.exitCode = 1;
}
