const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

const ep01 = join(__dirname, '../dm/episode-01');
const source = readFileSync(join(ep01, 'road-encounters.md'), 'utf8');
const dmJs = readFileSync(join(ep01, 'session-console/assets/dm.js'), 'utf8');
const { encounters, portraits, scenes } = require(join(ep01, 'session-console/data/episode01-data.json'));
const counts = { A: 6, B: 6, C: 6 };
const combatIds = new Set(['A-3', 'B-1', 'B-5', 'C-2']);
const normalize = text => text.replaceAll('**', '').replaceAll('*', '').replaceAll('`', '').replaceAll('『', '「').replaceAll('』', '」').trim();

function parseMarkdownCards() {
  const rows = { A: [], B: [], C: [] };
  const cardRegex = /^### ([ABC])-(\d+)（`1d6=(\d+)` \/ `(\d{2,3}–\d{2,3})`）｜(.+)$/gm;
  const matches = [...source.matchAll(cardRegex)];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const [full, section, num, d6, range, title] = m;
    const start = m.index + full.length;
    const end = i + 1 < matches.length ? matches[i + 1].index : source.indexOf('\n## 5. ', start);
    const block = source.slice(start, end === -1 ? source.length : end);
    const readMatch = block.match(/^- \*\*読み上げ\*\*：「([\s\S]+?)」$/m);
    assert.ok(readMatch, `Missing read script in ${section}-${num}`);
    rows[section].push({
      id: `${section}-${num}`,
      d6: Number(d6),
      range,
      title: title.trim(),
      read: normalize(readMatch[1]),
      hasNote: /^- \*\*ひとこと\*\*：/m.test(block),
      hasReturn: /^- \*\*帰路15秒\*\*：/m.test(block),
    });
  }
  return rows;
}

test('v3.0 maps each of the 300 D100 outcomes to exactly one of 18 lightweight encounters with full console sync', () => {
  const expected = parseMarkdownCards();
  assert.deepEqual(Object.keys(encounters).sort(), ['A', 'B', 'C']);

  for (const section of ['A', 'B', 'C']) {
    const rows = encounters[section];
    assert.equal(rows.length, counts[section], `${section} count`);
    assert.equal(expected[section].length, counts[section], `${section} markdown count`);

    for (let i = 0; i < counts[section]; i++) {
      const card = expected[section][i];
      const item = rows[i];
      assert.ok(card.hasNote, `${card.id} missing ひとこと`);
      assert.ok(card.hasReturn, `${card.id} missing 帰路15秒`);

      assert.equal(item.id, card.id, `${card.id} id`);
      assert.equal(item.d6, card.d6, `${card.id} d6`);
      assert.equal(item.range, card.range, `${card.id} range`);
      assert.equal(item.title, card.title, `${card.id} title`);
      assert.equal(normalize(item.read), card.read, `${card.id} read script`);
      assert.equal(item.readExtra, undefined, `${card.id} should not duplicate read into readExtra`);
      assert.equal(item.clock, undefined, `${card.id} should not carry time-tracking clock`);
      assert.ok(item.npc && item.npc.length > 5, `${card.id} missing npc note`);
      assert.ok(item.bg && item.bgm, `${card.id} missing bg/bgm cue`);
      assert.doesNotMatch(item.read, /\*\*|`/ , `${card.id} read should not contain raw markdown`);
      assert.ok(item.ruling && item.ruling.length > 15, `${card.id} ruling`);

      for (const field of ['ask', 'check', 'success', 'failure', 'reward', 'next']) {
        assert.ok(item.resolution?.[field]?.length > 3, `${card.id} missing resolution.${field}`);
      }
      assert.match(item.resolution.next, /^帰路15秒：/, `${card.id} missing 帰路15秒 in resolution.next`);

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

test('v3.0 enforces lightweight DM rules: no fixed slots, no time bookkeeping, 1d6 UI buttons, no 3-option spoiler menus', () => {
  assert.equal(encounters.A[0].title, '陽気な珍獣ハンター・バルト');
  assert.equal(encounters.C[0].title, '腰袋を奪われた星路教会の信徒・ミア');
  assert.match(source, /固定枠なし・時間管理なし/);
  assert.doesNotMatch(source, /\+10分|\+20分|作中時計：/);
  assert.doesNotMatch(dmJs, /\+10分|\+20分/);
  assert.match(dmJs, /data-d6=/);
  assert.doesNotMatch(encounters.A[2].read, /赤い染み|泥だらけ|案内を信じるか/);
  assert.doesNotMatch(encounters.A[1].read, /支え木を入れ公正に契約するか/);
  assert.doesNotMatch(encounters.B[0].read, /杭を撃ち抜いて落とすか/);

  const road = scenes.find(s => s.id === 'road');
  assert.match(road.branch, /各6枠・全18枠/);
  assert.match(road.branch, /時間管理・作中時計の加算なし/);
  assert.match(road.spoiler, /帰路.*D100再抽選なし/);
  assert.ok(!road.scripts.some(s => s.speaker.includes('固定①')));
  assert.ok(!road.scripts.some(s => s.speaker.includes('固定②')));
});
