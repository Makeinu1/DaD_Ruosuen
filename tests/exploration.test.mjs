import test from 'node:test';
import assert from 'node:assert/strict';
import { auditEpisode } from '../scripts/audit-episode.mjs';
import { replay } from '../apps/dm-console/rehearse.mjs';
import demo from '../apps/dm-console/demo.json' with {type:'json'};

test('two paths, revisit and player boundary', () => {
  assert.deepEqual(auditEpisode(demo).errors,[]);
  for (const via of ['rift','stairs']) {
    assert.deepEqual(replay(demo,[via,'bell','shore']),{lines:demo.scenes.at(-1).read_aloud});
    assert.deepEqual(replay(demo,[via,'dock']).lines,demo.scenes[0].revisit);
  }
  assert.ok(replay(demo,[],true).scene.safety_valve);
  assert.throws(()=>replay(demo,['shore']),/invalid move/);
});
for (const [pattern,change] of [
  [/missing read_aloud/, s=>s[0].read_aloud=[]],
  [/missing PC hook/, s=>s[1].pc_hooks=[]],
  [/early reflection/, s=>s[0].reflection_beat=true],
  [/unknown exit/, s=>s[0].exits.push('gone')],
  [/trapped/, s=>s[1].exits=['rift']],
  [/unreachable/, s=>s[0].exits=['rift']],
  [/cuttable stop required/, s=>s[2].stretch_tag='cuttable'],
  [/bypass climax/, s=>s[1].exits.push('shore')]
]) test(String(pattern),()=>{
  const ep = structuredClone(demo);
  change(ep.scenes);
  assert.match(auditEpisode(ep).errors.join('\n'),pattern);
});
