const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

const ep01 = join(__dirname, '../dm/episode-01');
const source = readFileSync(join(ep01, 'road-encounters.md'), 'utf8');
const { encounters, scenes } = require(join(ep01, 'session-console/data/episode01-data.json'));
const weights = {
  A: { 平穏: 20, 交流: 23, 余白: 29, 発見: 12, 奇妙: 10, 障害: 6 },
  B: { 平穏: 15, 交流: 21, 余白: 30, 発見: 10, 奇妙: 13, 障害: 8, 警戒: 3 },
  C: { 平穏: 14, 交流: 18, 余白: 27, 発見: 11, 奇妙: 17, 障害: 10, 警戒: 3 },
};
const counts = { A: 19, B: 19, C: 17 };
const normalize = line => line.replaceAll('**', '').replaceAll('『', '「').replaceAll('』', '」');
const hunter = (section, range) => section === 'B' && range === '16–20';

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

test('the console maps each of the 300 D100 outcomes to exactly one canonical encounter', () => {
  const expected = sourceTable();
  assert.deepEqual(Object.keys(encounters).sort(), ['A', 'B', 'C']);
  for (const section of ['A', 'B', 'C']) {
    const rows = encounters[section];
    assert.equal(rows.length, counts[section], section + ' count');
    const comparable = ({range, kind, title, read, ruling}) => ({
      range, kind, title, read: normalize(read),
      // The short DM variant omits the farewell and shortens the quoted rumor, not the instructions.
      ruling: hunter(section, range) ? normalize(ruling)
        .replace(/星路教会の噂（「[^」]+」）/, '星路教会の噂')
        .replace(/「[^」]+」と別れる。$/, '') : normalize(ruling),
    });
    assert.deepEqual(rows.map(comparable), expected[section].map(comparable), section + ' Markdown → data');
    for (const {lo, hi, range} of rows) {
      assert.ok(Number.isInteger(lo) && Number.isInteger(hi) && 1 <= lo && lo <= hi && hi <= 100, section + range);
      assert.deepEqual([lo, hi], range.split('–').map(Number), section + range + ' boundaries');
    }
    const distribution = {};
    for (let roll = 1; roll <= 100; roll++) {
      const choices = rows.filter(({lo, hi}) => lo <= roll && roll <= hi);
      assert.equal(choices.length, 1, section + roll + ' overlap or gap');
      const {kind} = choices[0];
      distribution[kind] = (distribution[kind] || 0) + 1;
    }
    assert.deepEqual(distribution, weights[section], section + ' probabilities');
  }
  const road = scenes.find(s => s.id === 'road');
  assert.match(road.branch, /55枠/);
  assert.match(road.spoiler, /帰路.*D100再抽選なし/);
});

// #189: test the approved player choices, not only agreement between two copies.
const approvals = [
  ['B', '16–20', [/5話.*まず1話/, /希望.*追加/, /PC.*話/, /通過.*\+0分/, /立ち話.*\+2分/, /鯨.*同列/, /伝聞|ホラ話/,
    /カタツムリ/, /星路教会/, /大ガメ/, /笑い声/, /小トカゲ/], /2[〜~–-]4/],
  ['B', '53–57', [/7本|七本/, /欠損/, /無判定/, /分からない|不明/, /意味.*場合だけ判定/, /真相.*(?:未確定|確定しない)/], /DC10/],
  ['B', '81–84', [/端.*無判定/, /追加時間なし|\+0分/, /杖/, /不安定.*中央.*急.*場合のみ.*軽業.*DC10/, /失敗.*濡れ.*\+1分/]],
  ['C', '38–43', [/空洞/, /裂け目.*無判定/, /区別.*意味.*場合のみ.*自然.*DC12/, /成功.*根拠/, /失敗.*失わない|失敗.*残/]],
  ['C', '44–49', [/所有者.*な[いし]/, /拾.*無判定|無判定.*拾/, /材質.*任意.*自然.*DC12/, /普通.*水晶/, /魔法・特殊素材ではなく/, /売価0/]],
  ['C', '79–83', [/迂回.*\+2分.*無判定/, /ロープ.*杖.*\+1分.*無判定/, /急.*場合のみ.*軽業.*DC12/,
    /失敗.*1d4打撃.*一行\+1分/, /最大\+1分|重複なし/, /架空.*時間|時間.*作らない/]],
];
const writtenRows = sourceTable();
for (const [section, range, positive, negative] of approvals) {
  test(section + range + ' retains the approved ruling', () => {
    const row = encounters[section].find(row => row.range === range);
    assert.ok(row, section + range);
    for (const entry of [row, writtenRows[section].find(row => row.range === range)]) {
      const ruling = entry.ruling.normalize('NFKC').replace(/\s+/gu, '');
      for (const pattern of positive) assert.match(ruling, pattern);
      if (negative) assert.doesNotMatch(ruling, negative);
    }
  });
}
