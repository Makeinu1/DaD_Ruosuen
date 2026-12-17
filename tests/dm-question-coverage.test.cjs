const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const data = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '../dm/episode-01/session-console/data/episode01-data.json'),
  'utf8',
));

// Mirrors buildQaResults() in dm/episode-01/session-console/assets/dm.js.
const phrase = text => text.toLowerCase().replace(/\s+/g, '').replace(/[?？]+$/, '');
const pool = data.scenes.flatMap(s => s.qa.map(item => ({
  sceneId: s.id,
  sceneShort: s.short,
  q: item.q,
  a: item.a,
  aliases: Array.isArray(item.aliases) ? item.aliases.map(phrase).filter(Boolean) : [],
})));

function search(query) {
  const q = query.trim().toLowerCase();
  const key = phrase(q);
  return pool.filter(i => i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q)
    || (key && (phrase(i.q) === key || i.aliases.includes(key))));
}

test('all 109 Q&As and 484 aliases resolve uniquely to their exact approved text', () => {
  let answers = 0;
  let variants = 0;
  for (const item of pool) {
    answers++;
    for (const query of [item.q, ...item.aliases]) {
      const hits = search(query);
      assert.equal(hits.length, 1, `expected 1 hit for "${query}", got ${hits.length}`);
      assert.equal(hits[0].a, item.a, query);
    }
    variants += item.aliases.length;
  }
  assert.deepEqual([answers, variants], [109, 484]);
});

test('natural questions, multi-hit keywords, whale rulings, and negative exclusions behave as expected', () => {
  for (const [query, pattern] of [
    ['地図を買わないと地下へ行けない？', /道案内メモ.*加入は任意/],
    ['地図 なしで　行ける?', /口頭案内/],
    ['花を 鏡で照らしたい？', /自然の月光/],
    ['鏡はいくら？', /鏡.*5GP/],
    ['花が無い', /わざわざ行ってくれたんだな/],
    ['ラウルには会わない', /工房.*買付/],
    ['タッカーって信用していいの？', /信頼できると断言せず.*買付に応じるかは自由/],
    ['狼を治療したら？', /安全に近づく方法.*友情や成功を約束しない/],
    ['鯨に魔法をかけたい', /呪文ごとに対象・射程・視界.*結果を戻さない/],
    ['抱腹絶倒は効く？', /空中に静止/],
    ["Tasha's Hideous Laughter", /空中に静止/],
    ['Tasha’s Hideous Laughter', /空中に静止/],
    ['鯨を拘束すると落ちる？', /ホバー中なら落下しない/],
  ]) {
    const hits = search(query);
    assert.equal(hits.length, 1, query);
    assert.match(hits[0].a, pattern, query);
  }
  for (const unsupported of [
    'あいさつ',
    '狼は治療しません',
    '印刷機に魔法をかけたい',
    '花が無いと契約違反？',
    'ラウルに会わないわけではない',
    '拘束しなくても落ちる？',
  ]) {
    assert.equal(search(unsupported).length, 0, unsupported);
  }
  assert.equal(search('鏡').length, 2);
  assert.equal(search('薬').length, 3);
});

test('wolfDefaults gemGp is 200 GP and outcomes distinguish noncombat removal from combat spit', async () => {
  assert.equal(data.wolfDefaults.gemGp, 200);
  const { fresh, outcomes } = await import('../dm/episode-01/session-console/assets/session.js');
  const html = outcomes(fresh());
  assert.match(html, /data-result="異物除去"[^>]*>異物除去（非戦闘）/);
  assert.match(html, /data-result="吐き出し"[^>]*>吐き出し（戦闘・HP1）/);
});
