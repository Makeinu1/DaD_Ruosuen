// Source contract for the reference text. Not an assertion about audio or timing.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const root = join(__dirname,'../dm/episode-01/session-console');
const data = require(join(root,'data/episode01-data.json'));
const source = readFileSync(join(root,'FULL_SESSION_DIRECTION_BLUEPRINT.md'),'utf8');
const all = data.scenes.flatMap(s=>s.scripts);
const refs = all.flatMap(block=>block.lines).join('\n');

test('Ver.4 uses all thirteen reference beats in order; no old interruption or recording cue', () => {
  const rows = source.split('\n').filter(l=>/^\| OP-[BT]\d+ \|/.test(l)).map(l=>l.split('|').map(t=>t.trim()));
  assert.equal(rows.length,13);
  const [opening,exchange] = data.scenes[0].scripts;
  for (const part of [opening,exchange]) assert.match(part.speaker,/参照.*未収録/);
  const spoken = exchange.lines.filter(l=>!l.startsWith('【DM】') || l.includes('タッカーは無言'));
  assert.equal(spoken.length,13);
  rows.forEach(([,code,actor,line],i)=>{
    if(code==='OP-T3') assert.match(spoken[i],/^【DM】タッカーは無言/);
    else assert.equal(spoken[i],actor+'「'+line+'」',code);
  });
  assert.doesNotMatch(refs,/今年の仕事も、これでおしまいかな|誰も関わらなければ|まだ一件あるんです/);
});
test('all eleven sections have a reading reference and preserve author conditions', () => {
  for (const name of ['01','02','03','04','05','06','07','08','09-A','09-B','09-C'])
    assert.ok(all.some(s=>s.speaker.startsWith(name+'｜')),name);
  for (const line of ['また君のおせっかいかい？','ポートはもう閉まっていますよ。地下探索でしたら、下のゲートへどうぞ。',
    '巨狼は大きく咳き込み、苦しそうに喉を鳴らします。','ゴトン、と硬いものが岩床に落ちます。',
    '光が蕾に触れると、うつむいていた茎がゆっくり起き上がります。','今から20秒です。各自、何をするか決めてください！',
    'ぱらぱらと、冷たい水滴が降ってきます。','……さて、皆さんはどうしますか？','心配で、ずっと待っていたんです。',
    '昔、一緒に潜っていた連中にね。','よいお年を。']) {
    assert.ok(source.includes(line),line);
    assert.ok(refs.includes(line),line);
  }
  assert.doesNotMatch(refs,/来年も、よい冒険を。|港は寄り道できるよ/);
  assert.match(refs,/実際に散布があり、見えるなら/);
  assert.match(refs,/贈らなければ次の受け取りは読まない/);
  assert.equal(data.wolfDefaults.gemGp,200);
});
const normalizeAlias = key => key.toLowerCase().replace(/\s+/g,'').replace(/[?？]+$/,'');
test('each answer lists every normalized alias only once', () => {
  for (const {q, aliases = []} of data.scenes.flatMap(s=>s.qa)) {
    const keys = aliases.map(normalizeAlias);
    assert.equal(new Set(keys).size,keys.length,q);
  }
});

test('alternate phrasings are compact, nonempty and unambiguous across scenes', () => {
  const rows = data.scenes.flatMap(s=>s.qa);
  for (const item of rows) for (const key of item.aliases || []) {
    assert.ok(key && key===normalizeAlias(key),key);
    const matches = rows.filter(r=>r.q.toLowerCase().includes(key) || r.a.toLowerCase().includes(key) ||
      r.aliases?.includes(key));
    assert.deepEqual(matches.map(r=>r.q),[item.q],key);
  }
});
