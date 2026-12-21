const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const data = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '../dm/episode-01/session-console/data/episode01-data.json'),
  'utf8',
));

const pool = data.scenes.flatMap(s => s.qa);
let search;
test.before(async () => {
  const { findQuestions } = await import('../dm/episode-01/session-console/assets/session.js');
  search = query => findQuestions(pool, query);
});

test('all 114 Q&As and 504 aliases resolve uniquely to their exact approved text', () => {
  let answers = 0;
  let variants = 0;
  for (const item of pool) {
    answers++;
    for (const query of [item.q, ...item.aliases || []]) {
      const hits = search(query);
      assert.equal(hits.length, 1, `expected 1 hit for "${query}", got ${hits.length}`);
      assert.equal(hits[0].a, item.a, query);
    }
    variants += item.aliases?.length || 0;
  }
  assert.deepEqual([answers, variants], [114, 504]);
});

test('natural questions, multi-hit keywords, whale rulings, and negative exclusions behave as expected', () => {
  for (const [query, pattern] of [
    ['地図を買わないと地下へ行けない？', /道案内メモ.*加入は任意/],
    ['地図 なしで　行ける?', /口頭案内/],
    ['花を 鏡で照らしたい？', /自然の月光/],
    ['最終便に遅れた', /ベルとタッカーが迎え/],
    ['２２時を過ぎたら地上に戻れない？', /その夜のうち/],
    ['最終便を逃したら', /ベルとタッカーが迎え.*その夜/],
    ['塔の報告は翌日でもいい', /翌朝でも正直に報告すれば履行/],
    ['救援はいつ来る', /初のPC死亡か全員戦闘不能.*ロールなし/],
    ['蘇生を拒んだら', /拒否は遺体を街へ搬送/],
    ['花は摘まずに見たい', /一段落.*DMが水面の異変/],
    ['PvP', /確定前に卓外.*強制しない/],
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
    ['なぜ地上では咲かない', /地上屋外.*高マナ.*地下の培養室.*月光/],
    ['R3の上りに行きたい', /作業じまい.*最終便は22時/],
    ['S33に入りたい', /急な下り.*未踏の暗がり/],
    ['洞窟の岩棚から先を見渡せる？', /北西\+2\.5m岩棚.*落下ダメージ0.*半遮蔽.*岩柱1〜3/],
    ['教会や摩天楼で話を聞いてみたい', /摩天楼.*星路教会.*九聖獣はDM裏メモ限定.*竜骨亭/],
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
  assert.equal(search('薬').length, 4);
});

test('wolfDefaults gemGp is 0 (priceless / non-sellable) and outcomes distinguish noncombat removal from combat spit', async () => {
  assert.equal(data.wolfDefaults.gemGp, 0);
  const { fresh, outcomes } = await import('../dm/episode-01/session-console/assets/session.js');
  const html = outcomes(fresh());
  assert.match(html, /data-result="異物除去"[^>]*>異物除去（非戦闘）/);
  assert.match(html, /data-result="吐き出し"[^>]*>吐き出し（戦闘・HP1）/);
});
