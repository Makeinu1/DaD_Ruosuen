const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

const ep01 = join(__dirname, '../dm/episode-01');
const source = readFileSync(join(ep01, 'road-encounters.md'), 'utf8');
const { encounters, portraits, scenes } = require(join(ep01, 'session-console/data/episode01-data.json'));
const counts = { A: 6, B: 6, C: 6 };
const combatIds = new Set(['A-3', 'B-1', 'B-5', 'C-2']);
const normalize = text => text.replaceAll('**', '').replaceAll('『', '「').replaceAll('』', '」').trim();

function parseMarkdownCards() {
  const rows = { A: [], B: [], C: [] };
  const cardRegex = /^### ([ABC])-(\d+)（`1d6=\d+` \/ `(\d{2,3}–\d{2,3})`）｜(.+)$/gm;
  const matches = [...source.matchAll(cardRegex)];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const [full, section, num, range, title] = m;
    const start = m.index + full.length;
    const end = i + 1 < matches.length ? matches[i + 1].index : source.indexOf('\n## 6. ', start);
    const block = source.slice(start, end === -1 ? source.length : end);
    const readMatch = block.match(/^- \*\*読み上げ\*\*：「([\s\S]+?)」$/m);
    assert.ok(readMatch, `Missing read script in ${section}-${num}`);
    rows[section].push({
      id: `${section}-${num}`,
      range,
      title: title.trim(),
      read: normalize(readMatch[1]),
      hasNpcOrScene: /^- \*\*(?:NPC・)?現場カルテ\*\*：/m.test(block),
      hasQa: /^- \*\*想定Q&Aトリガー（2手目の返し）\*\*：/m.test(block),
      hasClock: /^- \*\*作中時計\*\*：/m.test(block),
      hasReturn: /^- \*\*帰路の15秒アンサー\*\*：/m.test(block),
    });
  }
  return rows;
}

test('v2.2 maps each of the 300 D100 outcomes to exactly one of 18 elite encounters with full console sync', () => {
  const expected = parseMarkdownCards();
  assert.deepEqual(Object.keys(encounters).sort(), ['A', 'B', 'C']);

  for (const section of ['A', 'B', 'C']) {
    const rows = encounters[section];
    assert.equal(rows.length, counts[section], `${section} count`);
    assert.equal(expected[section].length, counts[section], `${section} markdown count`);

    for (let i = 0; i < counts[section]; i++) {
      const card = expected[section][i];
      const item = rows[i];
      assert.ok(card.hasNpcOrScene, `${card.id} missing NPC/scene karte`);
      assert.ok(card.hasQa, `${card.id} missing 2nd-beat Q&A`);
      assert.ok(card.hasClock, `${card.id} missing clock`);
      assert.ok(card.hasReturn, `${card.id} missing 15s return answer`);

      assert.equal(item.id, card.id, `${card.id} id`);
      assert.equal(item.range, card.range, `${card.id} range`);
      assert.equal(item.title, card.title, `${card.id} title`);
      assert.equal(normalize(item.read), card.read, `${card.id} read script`);
      assert.equal(item.readExtra, undefined, `${card.id} should not duplicate read into readExtra`);
      assert.ok(item.npc && item.npc.length > 15, `${card.id} missing npc summary`);
      assert.ok(item.clock && item.clock.includes('分'), `${card.id} missing clock summary`);
      assert.ok(item.bg && item.bgm, `${card.id} missing bg/bgm cue`);
      assert.doesNotMatch(item.read, /\*\*|`/ , `${card.id} read should not contain raw markdown`);
      assert.doesNotMatch(item.clock, /\*\*|`/ , `${card.id} clock should not contain raw markdown`);
      assert.ok(Array.isArray(item.qa) && item.qa.length >= 2, `${card.id} missing Q&A array`);
      assert.ok(item.ruling && item.ruling.length > 20, `${card.id} ruling`);

      for (const field of ['ask', 'check', 'success', 'failure', 'reward', 'next']) {
        assert.ok(item.resolution?.[field]?.length > 5, `${card.id} missing resolution.${field}`);
      }

      if (combatIds.has(card.id)) {
        assert.ok(Array.isArray(item.combat) && item.combat.length >= 2, `${card.id} missing combat card`);
      }

      const [lo, hi] = item.range.split('–').map(Number);
      assert.equal(item.lo, lo, `${card.id} lo`);
      assert.equal(item.hi, hi, `${card.id} hi`);
      for (const pid of item.portraitIds || []) {
        assert.ok(portraits[pid], `${card.id} unknown portraitId: ${pid}`);
      }
    }

    for (let roll = 1; roll <= 100; roll++) {
      const choices = rows.filter(({ lo, hi }) => lo <= roll && roll <= hi);
      assert.equal(choices.length, 1, `${section} roll ${roll} overlap or gap`);
    }
  }
});

test('v2.2 enforces Sakurai risk-reward rules, time thresholds, and no fixed slots', () => {
  assert.equal(encounters.A[0].title, '陽気な珍獣ハンター');
  assert.equal(encounters.C[0].title, '腰袋を奪われた星路教会の信徒');
  assert.match(source, /固定枠を廃止/);
  assert.match(source, /合計 `\+10分` 以上/);
  assert.match(source, /合計 `\+20分` 以上/);
  assert.match(source, /必ず②鯨の噂を含める/);
  assert.match(source, /星路の旅守り/);
  assert.doesNotMatch(source, /恐怖状態・動揺・精神ダメージ/);
  assert.doesNotMatch(encounters.A[2].read, /赤い染み|泥だらけ|案内を信じるか/);
  assert.doesNotMatch(encounters.A[1].read, /支え木を入れ公正に契約するか/);
  assert.doesNotMatch(encounters.B[0].read, /杭を撃ち抜いて落とすか/);

  const road = scenes.find(s => s.id === 'road');
  assert.match(road.branch, /各6枠・全18枠/);
  assert.match(road.branch, /\+10分/);
  assert.match(road.branch, /\+20分/);
  assert.match(road.spoiler, /帰路.*D100再抽選なし/);
  assert.ok(!road.scripts.some(s => s.speaker.includes('固定①')));
  assert.ok(!road.scripts.some(s => s.speaker.includes('固定②')));
});
