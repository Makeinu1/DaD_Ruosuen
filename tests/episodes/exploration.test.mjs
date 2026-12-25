import test from 'node:test';
import assert from 'node:assert/strict';
import { auditEpisode } from '../../scripts/audit-episode.mjs';
import { replay } from '../../apps/dm-console/rehearse.mjs';
import demo from '../../apps/dm-console/demo.json' with { type: 'json' };

test('full exploration, voluntary early retreat, revisit, and player boundary', () => {
  assert.deepEqual(auditEpisode(demo).errors, []);
  for (const via of ['rift', 'stairs']) {
    assert.deepEqual(replay(demo, [via, 'bell', 'shore']), {
      lines: demo.scenes.find((s) => s.id === 'shore').read_aloud,
    });
    assert.deepEqual(replay(demo, [via, 'dock']).lines, demo.scenes[0].revisit);
  }
  assert.deepEqual(replay(demo, ['retreat']), {
    lines: demo.scenes.find((s) => s.id === 'retreat').read_aloud,
  });
  assert.deepEqual(replay(demo, ['stairs', 'retreat']), {
    lines: demo.scenes.find((s) => s.id === 'retreat').read_aloud,
  });
  assert.ok(replay(demo, [], true).scene.safety_valve);
  assert.throws(() => replay(demo, ['shore']), /invalid move/);
});

test('data-driven party_pcs supports custom parties and solo playtests', () => {
  const missingCustom = structuredClone(demo);
  missingCustom.party_pcs = ['オリバ', '未知のゲスト'];
  assert.match(auditEpisode(missingCustom).errors.join('\n'), /missing PC hook 未知のゲスト/);

  const solo = structuredClone(demo);
  solo.party_pcs = [];
  solo.scenes.forEach((s) => { s.pc_hooks = []; });
  assert.deepEqual(auditEpisode(solo).errors, []);
});

for (const [pattern, change] of [
  [/missing read_aloud/, (ep) => { ep.scenes[0].read_aloud = []; }],
  [/missing PC hook/, (ep) => { ep.scenes[1].pc_hooks = []; }],
  [/early reflection/, (ep) => { ep.scenes[0].reflection_beat = true; }],
  [/unknown exit/, (ep) => { ep.scenes[0].exits.push('gone'); }],
  [/trapped/, (ep) => { ep.scenes[1].exits = ['rift']; }],
  [/unreachable/, (ep) => { ep.scenes[0].exits = ['rift', 'retreat']; }],
  [/cuttable stop required/, (ep) => {
    ep.scenes[0].exits = ['rift'];
    ep.scenes[2].stretch_tag = 'cuttable';
  }],
  [/ending must be terminal/, (ep) => { ep.scenes[4].exits = ['dock']; }],
  [/at least one ending must have reflection_beat/, (ep) => {
    ep.scenes[4].reflection_beat = false;
    ep.scenes[5].reflection_beat = false;
  }],
  [/route\.endings must be a non-empty array/, (ep) => { ep.route.endings = []; }],
]) test(String(pattern), () => {
  const ep = structuredClone(demo);
  change(ep);
  assert.match(auditEpisode(ep).errors.join('\n'), pattern);
});
