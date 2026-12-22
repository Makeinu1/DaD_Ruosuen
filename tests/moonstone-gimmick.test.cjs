// Regression tests for Issue #308 (4PC chemistry: Starpath pilgrim Mia C-1, Z2 backup,
// priceless non-sellable blue stone, Oliver × Harukami two-channel whispers,
// water-mirror full moon via existing 010 panorama, whale cue, quiet closure).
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

const FORBIDDEN_SPOILERS = /月の石|月光石|九聖獣|かぐや姫/;

test('C-1 is the Starpath Church pilgrim Mia with dried meat, old pilgrim-site blue stone, white star cord, and free disposition', async () => {
  const c1 = data.encounters.C.find(r => r.id === 'C-1');
  assert.ok(c1, 'C-1 exists');
  assert.equal(c1.title, '腰袋を奪われた星路教会の信徒・ミア');
  assert.equal(c1.kind, '差し出し');
  assert.deepEqual(c1.portraitIds, ['road_pouch_victim']);
  assert.match(c1.read, /星路教会の巡礼外套/);
  assert.match(c1.read, /干し肉/);
  assert.match(c1.read, /青い石/);
  assert.match(c1.ruling, /白い星形の結び紐/);
  assert.match(c1.ruling, /星路教会へ届けて/);
  assert.match(c1.ruling, /星路の旅守り/);
  assert.match(roadMd, /腰袋を奪われた星路教会の信徒・ミア/);

  const { encounterReply } = await loadCues;
  const reply = encounterReply('C', { lo: 15 });
  assert.ok(reply, 'reply-C15 exists');
  const spoken = reply.paragraphs.map(p => p.text).join('\n');
  assert.match(spoken, /いつか還るべき場所がある石/);
  assert.match(spoken, /星路教会へ届けて/);
  assert.doesNotMatch(spoken, FORBIDDEN_SPOILERS);
});

test('Z2 missed-encounter backup includes the white star cord and parchment scrap for Harukami', async () => {
  assert.match(caveMd, /白い星形の結び紐/);
  assert.match(dmJs, /3:\s*"南の窪みに、引き裂かれた革袋と干し肉の破片、ちぎれた星路教会の組み紐飾り/);
  const { getLiveScriptCue } = await loadCues;
  const alcove = getLiveScriptCue(
    { blackout: false, manualBlackout: false, pinnedMediaId: null, projectionHold: false, skippedVisit: false, picture: 'E01-ST-008', caveTab: 'avoid', art: { clues: 3 } },
    { chapter: 'cave', mediaId: 'E01-ST-007v' }
  );
  assert.equal(alcove.id, 'cave-008-alcove');
  const spoken = alcove.paragraphs.map(p => p.text).join('\n');
  assert.match(spoken, /白い星形の結び紐/);
  assert.match(spoken, /羊皮紙の切れ端/);
  assert.doesNotMatch(spoken, FORBIDDEN_SPOILERS);
});

test('cave retrieval preserves wolf combat stats (HP85/AC14) and marks the blue stone priceless (gemGp=0)', async () => {
  assert.deepEqual(data.wolfDefaults, { maxHp: 85, baseAc: 14, fleeAc: 16, gemGp: 0 });
  assert.match(caveMd, /戦闘ギミック一切なし/);
  assert.match(caveMd, /AC14（魔石吐き出し後はAC16）.*HP85.*移動60ft/);
  assert.match(caveMd, /値がつけられない/);

  const { getLiveScriptCue } = await loadCues;
  const base = { blackout: false, manualBlackout: false, pinnedMediaId: null, projectionHold: false, skippedVisit: false, picture: 'E01-ST-009v', caveTab: 'combat', art: { wolf: true } };
  const spit = getLiveScriptCue({ ...base, wolfResult: '吐き出し' }, { chapter: 'cave', mediaId: 'E01-ST-009v' });
  const treated = getLiveScriptCue({ ...base, wolfResult: '異物除去' }, { chapter: 'cave', mediaId: 'E01-ST-009v' });
  const spitSpoken = spit.paragraphs.map(p => p.text).join('\n');
  assert.match(spitSpoken, /オリバ/);
  assert.match(spitSpoken, /値が、つけられない/);
  assert.match(spitSpoken, /遥か見/);
  assert.doesNotMatch(spitSpoken, FORBIDDEN_SPOILERS);
  const treatedSpoken = treated.paragraphs.map(p => p.text).join('\n');
  assert.match(treatedSpoken, /オリバ/);
  assert.match(treatedSpoken, /深い藍色の石/);
  assert.match(treated.pause, /wolf-spit/);
  assert.doesNotMatch(treatedSpoken, FORBIDDEN_SPOILERS);
});

test('underground lake cues cover Oliver & Harukami two-channel resonance, water-mirror full moon, and throw/safety-valve paths', async () => {
  assert.match(lakeMd, /水鏡の満月/);
  assert.match(lakeMd, /遥か見/);
  assert.match(lakeMd, /A10（81\.25秒・無修正）/);

  const { getLiveScriptCue } = await loadCues;
  const lakeFlags = { blackout: false, manualBlackout: false, pinnedMediaId: null, projectionHold: false, skippedVisit: false, art: {} };
  const lake010 = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-010' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const lake011b = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-011b' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const lake010b = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-010b' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const lake012 = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-012' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const lake013 = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-013' }, { chapter: 'lake', mediaId: 'E01-ST-010' });
  const shadow = getLiveScriptCue({ ...lakeFlags, picture: 'E01-ST-010' }, { chapter: 'lake', mediaId: 'E01-ST-010', beats: [{ title: 'W　水面の異変' }] });

  const lake010Text = lake010.paragraphs.map(p => p.text).join('\n');
  assert.doesNotMatch(lake010Text, /銀白/);
  const lake011bText = lake011b.paragraphs.map(p => p.text).join('\n');
  assert.match(lake011bText, /銀白/);
  assert.match(lake011bText, /遥か見/);
  const lake010bText = lake010b.paragraphs.map(p => p.text).join('\n');
  assert.match(lake010bText, /銀白/);
  assert.match(lake012.paragraphs.map(p => p.text).join('\n'), /淡い銀白色の光/);
  assert.match(lake013.paragraphs[0].tag, /青い石の光・鏡や盾の反射・蕾の移動/);
  assert.match(lake013.paragraphs[1].tag, /待機・観察で自然に開花した場合/);
  const shadowText = shadow.paragraphs.map(p => p.text).join('\n');
  assert.match(shadowText, /満月/);
  assert.match(shadowText, /オリバ/);
  assert.match(shadowText, /遥か見/);
  assert.match(shadowText, /グロム/);
  assert.match(shadowText, /黒い影/);
  assert.match(shadow.pause, /水面に落ちる音.*安全弁.*まだ20秒を始めない/);
});

test('return and aftermath deliver night full moon / warm palm / quiet closure and non-sellable 0 GP handling', async () => {
  assert.match(returnMd, /売却対象外（0 GP扱い）/);
  assert.match(rewardsMd, /値がつけられない/);
  assert.match(rewardsMd, /0 ?GP/);

  const { getLiveScriptCue } = await loadCues;
  const base = { blackout: false, manualBlackout: false, pinnedMediaId: null, projectionHold: false, skippedVisit: false, art: {} };
  const nightReturn = getLiveScriptCue({ ...base, picture: 'E01-ST-016', beatIndex: 2 }, { chapter: 'return', cueId: 'return', mediaId: null });
  const dayReturn = getLiveScriptCue({ ...base, picture: 'E01-ST-029', beatIndex: 2 }, { chapter: 'return', cueId: 'return', mediaId: null });
  const lateReturn = getLiveScriptCue({ ...base, picture: 'E01-ST-016', beatIndex: 2, latePickup: true }, { chapter: 'return', cueId: 'return', mediaId: null });
  for (const cue of [nightReturn, dayReturn, lateReturn]) {
    const text = cue.paragraphs.map(p => p.text).join('\n');
    assert.match(text, /震えも光もすっと消えています|手のひらだけが、まだ少し温かい/);
    assert.doesNotMatch(text, FORBIDDEN_SPOILERS);
  }
});

test('ZERO player-facing read-aloud lines expose DM-only internal terms (月の石 / 月光石 / 九聖獣 / かぐや姫)', () => {
  for (const line of playbackMd.split('\n')) {
    if (!line.startsWith('> ')) continue;
    const [, spokenText] = line.slice(2).split(' | ');
    assert.doesNotMatch(spokenText, FORBIDDEN_SPOILERS, 'Spoken line leaked DM term: ' + line);
  }
  for (const [sec, rows] of Object.entries(data.encounters)) {
    for (const row of rows) {
      assert.doesNotMatch(row.read, FORBIDDEN_SPOILERS, `${sec}${row.range} read`);
      for (const extra of row.readExtra || []) {
        assert.doesNotMatch(extra, FORBIDDEN_SPOILERS, `${sec}${row.range} readExtra`);
      }
    }
  }
  const captionBlock = dmJs.match(/const clueCaptions = \{[\s\S]*?\};/)?.[0] || '';
  assert.ok(captionBlock, 'clueCaptions block found in dm.js');
  assert.doesNotMatch(captionBlock, FORBIDDEN_SPOILERS);
});
