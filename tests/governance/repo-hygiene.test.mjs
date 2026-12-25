import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkRepoHygiene, checkSkillsRouting, validateManifest } from '../../scripts/verify-repo-hygiene.mjs';
import { auditEpisode, findUnrubiedKanji, renderFullReviewHtml } from '../../scripts/audit-episode.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

test('current repository passes hygiene guard', () => {
  const res = checkRepoHygiene(REPO_ROOT);
  assert.deepEqual(res.errors, []);
  assert.ok(res.manifestsChecked >= 2);
});

test('hygiene guard rejects forbidden binaries, notes reverse-dep, and site spoiler link', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ruosuen-hyg-'));
  try {
    fs.mkdirSync(path.join(tmp, 'site'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'world'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'bad.mp4'), 'x');
    fs.writeFileSync(path.join(tmp, 'world', 'a.md'), '[idea](../notes/x.md)');
    fs.writeFileSync(path.join(tmp, 'site', 'index.html'), '<a href="../campaign/DECISIONS.md">x</a>');
    const res = checkRepoHygiene(tmp);
    assert.ok(res.errors.some((e) => e.includes('forbidden binary')));
    assert.ok(res.errors.some((e) => e.includes('reverse dependency')));
    assert.ok(res.errors.some((e) => e.includes('spoiler leak')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('manifest validator detects duplicate keys and invalid sha256', () => {
  const bad = {
    schema_version: '1.0',
    assets: [
      { id: 'a', r2_key: 'k', sha256: 'bad', bytes: 10, upload_status: 'pending_r2_upload' },
      { id: 'b', r2_key: 'k', sha256: '0'.repeat(64), bytes: 0, upload_status: 'nope' },
    ],
  };
  const errs = validateManifest(bad, 'test.json');
  assert.ok(errs.some((e) => e.includes('invalid sha256')));
  assert.ok(errs.some((e) => e.includes('duplicate r2_key')));
  assert.ok(errs.some((e) => e.includes('positive integer')));
  assert.ok(errs.some((e) => e.includes('invalid upload_status')));
});

test('difficult kanji checker blocks unrubied terms and allows furigana', () => {
  assert.deepEqual(findUnrubiedKanji('背負子を担ぐ'), ['背負子']);
  assert.deepEqual(findUnrubiedKanji('背負子（しょいこ）を担ぐ'), []);
  assert.deepEqual(findUnrubiedKanji('仄か(ほのか)な光と鬱蒼とした森'), ['鬱蒼']);
});

test('episode template passes audit and renders 1-screen HTML review', () => {
  const ep = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'episodes/_template/episode.json'), 'utf8'));
  const res = auditEpisode(ep, { isTemplate: true });
  assert.deepEqual(res.errors, []);
  const html = renderFullReviewHtml(ep, res);
  assert.ok(html.includes('1画面全編レビュー'));
  assert.ok(html.includes('自動監査合格'));
});

test('episode audit catches missing stretch tag, incomplete combat, and missing reflection beat', () => {
  const badEp = {
    episode_id: 'bad',
    title: 'Bad Ep',
    target_duration_minutes: 120,
    scenes: [
      {
        id: 's1',
        chapter: '導入',
        title: 'Bad',
        mode: 'roleplay',
        estimated_minutes: 10,
        still_id: 'missing:still',
        bgm_id: 'bgm:plaza',
        read_aloud: ['背負子をおろした。'],
      },
    ],
    encounters: [{ id: 'e1', title: 'Bad fight', combat_possible: true }],
  };
  const res = auditEpisode(badEp, { knownAssetIds: new Set(['bgm:plaza']) });
  assert.ok(res.errors.some((e) => e.includes('stretch_tag')));
  assert.ok(res.errors.some((e) => e.includes('unrubied difficult kanji')));
  assert.ok(res.errors.some((e) => e.includes('unknown asset id "missing:still"')));
  assert.ok(res.errors.some((e) => e.includes('missing enemies[]')));
  assert.ok(res.errors.some((e) => e.includes('missing initial_layout')));
  assert.ok(res.errors.some((e) => e.includes('missing avoidance_condition')));
  assert.ok(res.errors.some((e) => e.includes('reflection_beat')));
});

test('skill routing guard validates current repo and catches missing/mismatched skills', () => {
  const current = checkSkillsRouting(REPO_ROOT);
  assert.deepEqual(current.errors, []);
  assert.ok(current.skills.includes('ruosuen-librarian'));

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ruosuen-skill-'));
  try {
    fs.mkdirSync(path.join(tmp, '.agents/skills/good-skill'), { recursive: true });
    fs.mkdirSync(path.join(tmp, '.agents/skills/bad-skill'), { recursive: true });
    fs.writeFileSync(path.join(tmp, '.agents/skills/good-skill/SKILL.md'), '---\nname: good-skill\n---\n');
    fs.writeFileSync(path.join(tmp, '.agents/skills/bad-skill/SKILL.md'), '---\nname: wrong-name\n---\n');
    fs.writeFileSync(
      path.join(tmp, 'AGENTS.md'),
      '| 作業内容 | 最初に読むファイル | 使うスキル（`.agents/skills/`） |\n|---|---|---|\n| **Test** | `a.md` | `good-skill`, `ghost-skill` |\n'
    );
    const res = checkSkillsRouting(tmp);
    assert.ok(res.errors.some((e) => e.includes('bad-skill') && e.includes('does not match')));
    assert.ok(res.errors.some((e) => e.includes('missing skill "ghost-skill"')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
