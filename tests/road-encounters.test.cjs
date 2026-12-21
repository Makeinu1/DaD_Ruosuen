const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

const ep01 = join(__dirname, '../dm/episode-01');
const source = readFileSync(join(ep01, 'road-encounters.md'), 'utf8');
const { encounters, scenes } = require(join(ep01, 'session-console/data/episode01-data.json'));
const counts = { A: 12, B: 12, C: 12 };
const normalize = line => line.replaceAll('**', '').replaceAll('『', '「').replaceAll('』', '」');

function sourceTable() {
  const table = source.split(/^## 3\. /m)[1]?.split(/^## /m)[0];
  assert.ok(table, 'Missing canonical encounter table in §3');
  const rows = { A: [], B: [], C: [] };
  let section;
  for (const line of table.split('\n')) {
    const heading = line.match(/^### ([ABC])[：:]/);
    if (heading) section = heading[1];
    if (!/^\|\s*\d/.test(line)) continue;
    const row = line.match(/^\|\s*(\d{2,3}–\d{2,3})\s*\|\s*([^|]+?)\s*\|\s*\*\*([^*]+)\*\*：([^|]+?)\s*\|\s*([^|]+?)\s*\|$/);
    assert.ok(row && section, 'Malformed encounter row: ' + line);
    const [, range, kind, title, read, ruling] = row;
    rows[section].push({ range, kind, title, read: normalize(read), ruling: normalize(ruling) });
  }
  return rows;
}

test('the console maps each of the 300 D100 outcomes to exactly one v1.0 encounter', () => {
  const expected = sourceTable();
  assert.deepEqual(Object.keys(encounters).sort(), ['A', 'B', 'C']);
  for (const section of ['A', 'B', 'C']) {
    const rows = encounters[section];
    assert.equal(rows.length, counts[section], section + ' count');
    const comparable = ({range, kind, title, read, ruling}) => ({
      range, kind, title, read: normalize(read), ruling: normalize(ruling),
    });
    assert.deepEqual(rows.map(comparable), expected[section].map(comparable), section + ' Markdown → data');
    for (const {lo, hi, range} of rows) {
      assert.ok(Number.isInteger(lo) && Number.isInteger(hi) && 1 <= lo && lo <= hi && hi <= 100, section + range);
      assert.deepEqual([lo, hi], range.split('–').map(Number), section + range + ' boundaries');
    }
    for (let roll = 1; roll <= 100; roll++) {
      const choices = rows.filter(({lo, hi}) => lo <= roll && roll <= hi);
      assert.equal(choices.length, 1, section + roll + ' overlap or gap');
    }
  }
  const road = scenes.find(s => s.id === 'road');
  assert.match(road.branch, /ランダム36枠＋固定2枠/);
  assert.match(road.spoiler, /帰路.*D100再抽選なし/);
});

test('both fixed story anchors (hunter whale rumor and church devotee blue stone) are present', () => {
  assert.match(source, /固定①｜陽気な珍獣ハンター/);
  assert.match(source, /必ず②鯨の噂を含める/);
  assert.match(source, /固定②｜腰袋を奪われた星路教会の信徒/);
  assert.match(source, /星路の旅守り/);
  const road = scenes.find(s => s.id === 'road');
  assert.ok(road.scripts.some(s => s.speaker.includes('珍獣ハンター')));
  assert.ok(road.scripts.some(s => s.speaker.includes('星路教会の信徒')));
});
