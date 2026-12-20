// Regression tests for Issue #279 (L2: Starpath pilgrim C15-26, Z2 backup,
// Oliver's two-stage whispers, localized moonlight bloom, whale cue, quiet closure).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const ep01 = path.join(root, 'dm/episode-01');
const readText = rel => fs.readFileSync(path.join(ep01, rel), 'utf8');

const data = JSON.parse(readText('session-console/data/episode01-data.json'));
const cuesSrc = readText('session-console/assets/live-script-cues.js');
const loadCues = import('data:text/javascript;base64,' + Buffer.from(cuesSrc).toString('base64'));
const dmJs = readText('session-console/assets/dm.js');

const roadMd = readText('road-encounters.md');
const caveMd = readText('cave-dungeon-v01.md');
const lakeMd = readText('lake-exploration-v01.md');
const returnMd = readText('return-journey-v01.md');
const rewardsMd = readText('e01-03-rewards-economy-v01.md');
const playbackMd = readText('session-playback.md');

const FORBIDDEN_SPOILERS = /月の石|月光石|九聖獣/;

test('C15-26 is the Starpath Church pilgrim with dried meat, inherited old blue stone, and free disposition', async () => {
  const c15 = data.encounters.C.find(r => r.range === '15–26');
  assert.ok(c15, 'C15-26 exists');
  assert.equal(c15.title, '腰袋を奪われた星路教会の信徒');
  assert.equal(c15.kind, '交流');
  assert.deepEqual(c15.portraitIds, ['road_pouch_victim']);
  assert.match(c15.read, /星路教会の信徒/);
  assert.match(c15.read, /干し肉/);
  assert.match(c15.read, /古い青い石/);
  assert.match(c15.ruling, /星路の導き/);
  assert.match(c15.ruling, /返却義務/);
  assert.match(c15.ruling, /星路教会へ報告・返還すれば温かく迎えられる/);
  assert.match(roadMd, /\*\*腰袋を奪われた星路教会の信徒\*\*/);

  const { encounterReply } = await loadCues;
  const reply = encounterReply('C', c15);
  assert.equal(reply.label, c15.title);
  const spoken = reply.paragraphs.map(p => p.text).join('\n');
  assert.match(spoken, /干し肉と、亡くなった先輩から譲り受けた古い青い石/);
  assert.match(spoken, /星路の導き/);
  assert.doesNotMatch(spoken, FORBIDDEN_SPOILERS);
});

test('Z2 missed-encounter backup includes the torn Starpath Church cord ornament and small clasp', async () => {
  assert.match(caveMd, /Z2 南の伏線窪み.*ちぎれた星路教会の組み紐飾り（小さな留め具）/);
  assert.match(dmJs, /3:\s*"南の窪みに、引き裂かれた革袋と干し肉の破片、ちぎれた星路教会の組み紐飾り/);
  const { getLiveScriptCue } = await loadCues;
  const alcove = getLiveScriptCue(
    { blackout: false, manualBlackout: false, pinnedMediaId: null, projectionHold: false, skippedVisit: false, picture: 'E01-ST-008', caveTab: 'avoid', art: { clues: 3 } },
    { chapter: 'cave', mediaId: 'E01-ST-007v' }
  );
  assert.equal(alcove.id, 'cave-008-alcove');
  const spoken = alcove.paragraphs.map(p => p.text).join('\n');
  assert.match(spoken, /ちぎれた星路教会の組み紐飾りと小さな留め具/);
  assert.doesNotMatch(spoken, FORBIDDEN_SPOILERS);
});

test('cave retrieval preserves wolf combat stats 100% unchanged and avoids any missable softlock for Oliver', async () => {
  assert.deepEqual(data.wolfDefaults, { maxHp: 52, baseAc: 13, fleeAc: 16, gemGp: 200 });
  assert.match(caveMd, /戦闘ギミック一切なし/);
  assert.match(caveMd, /AC13（魔石吐き出し後はAC16）.*HP52.*移動60ft/);
  assert.match(caveMd, /DC10・鑑定士として有利/);
  assert.match(caveMd, /判定に失敗しても.*不自然なほど輪郭が整って/);
  assert.match(caveMd, /まったく光らない暗い青い石/);
  assert.match(caveMd, /松明・ランタン・\*Light\* 呪文.*光らない/);

  const { getLiveScriptCue } = await loadCues;
  const base = { blackout: false, manualBlackout: false, pinnedMediaId: null, projectionHold: false, skippedVisit: false, picture: 'E01-ST-009v', caveTab: 'combat', art: { wolf: true } };
  const spit = getLiveScriptCue({ ...base, wolfResult: '吐き出し' }, { chapter: 'cave', mediaId: 'E01-ST-009v' });
  const treated = getLiveScriptCue({ ...base, wolfResult: '異物除去' }, { chapter: 'cave', mediaId: 'E01-ST-009v' });
  for (const cue of [spit, treated]) {
    const spoken = cue.paragraphs.map(p => p.text).join('\n');
    assert.match(spoken, /胃液と粘液/);
    assert.match(spoken, /オリバだけ/);
    assert.match(spoken, /暗い青い石/);
    assert.doesNotMatch(spoken, FORBIDDEN_SPOILERS);
  }
});

test('underground lake cues cover two-stage one-way whispers, localized silver-white glow, fallback safety net, and whale palm tremble', async () => {
  assert.match(lakeMd, /「光を、光あれ」/);
  assert.match(lakeMd, /「光だ、あぁ暖かい光だ」/);
  assert.match(lakeMd, /双方向会話不可/);
  assert.match(lakeMd, /湖全体や広間を照らすことは決してなく、人為的な台座も置かない/);
  assert.match(lakeMd, /石を持っていない一行.*自然開花.*鏡・盾/);
  assert.match(lakeMd, /音もなく震え出す.*水面に輪が広がる.*20秒即応.*A10（81\.25秒・無修正）/);

  const { getLiveScriptCue } = await loadCues;
  const lakeFlags = { blackout: false, manualBlackout: false, pinnedMediaId: null, projectionHold: false, skippedVisit: false, art: {} };
  const lake010 = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-010' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const lake010b = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-010b' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const lake012 = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-012' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const lake013 = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-013' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const shadow = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-011c' }, { chapter: 'lake', mediaId: 'E01-ST-010', beats: [{ title: 'W　水面の異変' }] });

  for (const cue of [lake010, lake010b]) {
    const text = cue.paragraphs.map(p => p.text).join('\n');
    assert.match(text, /光を、光あれ/);
    assert.match(text, /光だ、あぁ暖かい光だ/);
    assert.match(text, /手元だけに静かで淡い銀白色の光/);
  }
  assert.match(lake012.paragraphs.map(p => p.text).join('\n'), /淡い銀白色の光/);
  assert.match(lake013.paragraphs[0].tag, /青い石の光・鏡や盾の反射・蕾の移動/);
  assert.match(lake013.paragraphs[1].tag, /待機・観察で自然に開花した場合/);
  const shadowText = shadow.paragraphs.map(p => p.text).join('\n');
  assert.match(shadowText, /オリバの手のひらで青い石が音もなく震え出します/);
  assert.match(shadowText, /水面に輪が広がります/);
  assert.match(shadow.pause, /A10（81\.25秒・無修正）/);
});

test('return and aftermath deliver quiet closure in the city and keep disposition free', async () => {
  assert.match(returnMd, /震えも淡い銀白色の光も完全に消えている/);
  assert.match(returnMd, /もう二度と囁きは聞こえない/);
  assert.match(returnMd, /200 GP で売却する.*記念品や第2話以降の加工素材.*星路教会へ報告・返還/);
  assert.match(rewardsMd, /200GP.*記念品や第2話以降の加工素材.*星路教会へ報告・返還/);

  const { getLiveScriptCue } = await loadCues;
  const base = { blackout: false, manualBlackout: false, pinnedMediaId: null, projectionHold: false, skippedVisit: false, art: {} };
  const nightReturn = getLiveScriptCue({ ...base, picture: 'E01-ST-016', beatIndex: 2 }, { chapter: 'return', cueId: 'return', mediaId: null });
  const dayReturn = getLiveScriptCue({ ...base, picture: 'E01-ST-029', beatIndex: 2 }, { chapter: 'return', cueId: 'return', mediaId: null });
  const lateReturn = getLiveScriptCue({ ...base, picture: 'E01-ST-016', beatIndex: 2, latePickup: true }, { chapter: 'return', cueId: 'return', mediaId: null });
  for (const cue of [nightReturn, dayReturn, lateReturn]) {
    const text = cue.paragraphs.map(p => p.text).join('\n');
    assert.match(text, /震えも光もすっと消えています/);
    assert.match(text, /もう二度と囁きは返ってきません/);
    assert.doesNotMatch(text, FORBIDDEN_SPOILERS);
  }
});

test('ZERO player-facing read-aloud lines expose DM-only internal terms (月の石 / 月光石 / 九聖獣)', () => {
  // Check every spoken line (> speaker | text) in session-playback.md
  for (const line of playbackMd.split('\n')) {
    if (!line.startsWith('> ')) continue;
    const [, spokenText] = line.slice(2).split(' | ');
    assert.doesNotMatch(spokenText, FORBIDDEN_SPOILERS, 'Spoken line leaked DM term: ' + line);
  }
  // Check every encounter read/readExtra in episode01-data.json
  for (const [sec, rows] of Object.entries(data.encounters)) {
    for (const row of rows) {
      assert.doesNotMatch(row.read, FORBIDDEN_SPOILERS, `${sec}${row.range} read`);
      for (const extra of row.readExtra || []) {
        assert.doesNotMatch(extra, FORBIDDEN_SPOILERS, `${sec}${row.range} readExtra`);
      }
    }
  }
  // Check projector clueCaptions in dm.js
  const captionBlock = dmJs.match(/const clueCaptions = \{[\s\S]*?\};/)?.[0] || '';
  assert.ok(captionBlock, 'clueCaptions block found in dm.js');
  assert.doesNotMatch(captionBlock, FORBIDDEN_SPOILERS);
});
