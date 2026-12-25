import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect, audit } from '../../scripts/audit-studio.mjs';
import { resolve } from 'node:path';

test('detect obsolete English and Japanese storage instructions',()=>{
  const {candidates} = inspect('guide.md','upload to Cloudflare R2\nR2 同期');
  assert.equal(candidates.length,2);
});
test('keep compatibility keys and future migration notes',()=>{
  assert.deepEqual(inspect('guide.md','R2互換 r2_key\nCloudflare R2 は将来の移行候補').candidates,[]);
});
test('missing skill in routing column only',()=>{
  const line = '| **監修** | `path` | `existing`, `typo` |';
  assert.deepEqual(inspect('AGENTS.md',line,new Set(['existing'])).errors,['AGENTS.md:1 missing skill typo']);
});
test('all routed skills have an entry point',()=>{
  const result = audit(resolve(import.meta.dirname,'../..'));
  assert.ok(result.skills.includes('ruosuen-studio-librarian'));
  assert.deepEqual(result.errors,[]);
});
