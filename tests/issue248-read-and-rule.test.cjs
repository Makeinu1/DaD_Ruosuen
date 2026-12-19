// Semantic contract for the DM's offline playback manuscript and the three canonical road tables.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'dm/episode-01/session-console/assets/live-script-cues.js'), 'utf8');
const load = import('data:text/javascript;base64,' + Buffer.from(script).toString('base64'));
const {encounters} = require('../dm/episode-01/session-console/data/episode01-data.json');
const at = (chapter, cueId, image) => ({chapter, cueId, mediaId:image && 'E01-ST-'+image});
const flags = {blackout:false,manualBlackout:false,pinnedMediaId:null,projectionHold:false,skippedVisit:false,art:{}};

test('author manuscript and compiled offline program agree', () => {
  cp.execFileSync('python3', [path.join(root, 'scripts/build-issue248-cues.py'), '--check']);
});

test('all 300 D100 values carry an opening, a choice, adjudication, reward, continuation, and explicit cast policy', () => {
  const ids = new Set(), reads = new Set();
  let acted = 0, examined=0;
  for (const [s,rows] of Object.entries(encounters)) {
    for (const r of rows) {
      assert.ok(Array.isArray(r.cast) && Array.isArray(r.portraitIds));
      if (r.cast.length) acted++;
      assert.ok(r.portraitIds.length <= 2);
      for (const x of r.portraitIds) {assert.match(x,/^(road|mob)_[a-z_]+$/);ids.add(x);}
      reads.add(r.readExtra[0]);
      if (r.combat) assert.ok(s!=='A' && r.lo===98 && r.combat.length>=4);
    }
    for (let n=1;n<=100;n++) {
      const r=rows.find(r=>r.lo<=n && n<=r.hi);
      assert.ok(r.readExtra[0].length>=18);
      for(const k of ['ask','check','success','failure','reward','next']) assert.ok(r.resolution[k]?.trim(),s+n+' '+k);
      for(const dc of (r.ruling.match(/DC\s*\d+/g)||[])) assert.ok(r.resolution.check.includes(dc),s+n+' '+dc);
      examined++;
    }
  }
  assert.equal(examined,300); assert.equal(reads.size,55); assert.equal(acted,34); assert.equal(ids.size,27);
  assert.deepEqual(encounters.B.at(-1).cast,['荷運び']); assert.deepEqual(encounters.C.at(-1).portraitIds,[]);
  assert.match(encounters.B.at(-1).combat.join(''),/AC14.*HP33/s); assert.match(encounters.C.at(-1).combat.join(''),/取り外|外せる/);
});

test('all authored scenes resolve only for their intended shot, branch, and speaker',async()=>{
  const {getLiveScriptCue:read}=await load;
  let seen=new Set();
  function check(id,cur,state={}) {
    const c=read({...flags,...state},cur);
    assert.equal(c?.id || null, id, JSON.stringify([cur,state]));
    if(c){ seen.add(id);assert.ok(c.pause && c.paragraphs.every(p=>p.speaker && p.text));}
    return c;
  }
  for(const [key,image,ids] of [['inn','002',['inn-002','inn-buy','inn-leave']],['map_hall','019',['map-look','map-join']],['garland_tower','021',['tower-visit','tower-report']],['church','028',['church']]]) {
    ids.forEach((id,beatIndex)=>check(id,at('town',key,image),{beatIndex}));
    check(null,at('town',key,image),{picture:'E01-ST-016'});
  }
  const map=check('map-join',at('town','map_hall','019'),{beatIndex:1});
  assert.ok(map.paragraphs.find(p=>p.speaker==='ニルス' && p.tag.includes('自分から')));
  const tower=check('tower-visit',at('town','garland_tower','021'));
  assert.match(tower.paragraphs[0].text,/五枚/);assert.match(tower.paragraphs[1].tag,/閲覧に合意/);
  check('tower-sketch',at('town','garland_tower','021'),{picture:'E01-ST-tower-flower-sketch'});
  for(const [image,id] of [['029','west-day'],['003','home-descent'],['023','home-023'],['024','home-024'],['004','home-004']])check(id,at('home',null,image));
  for(const [sec,img] of [['A','005'],['B','006'],['C','006']])check('road-'+sec,at('road',null,img),{roadSec:sec});
  for(const [image,id] of [['007v','cave-entry'],['008','cave-passage'],['009v','wolf-seen'],['012v','cave-exit']])check(id,at('cave',null,'007v'),{picture:'E01-ST-'+image,caveTab:'avoid',art:{}});
  check('wolf-combat',at('cave',null,'007v'),{picture:'E01-ST-009v',caveTab:'combat'});
  for(const [clues,id] of [[1,'cave-008-bone'],[2,'cave-008-trace'],[3,'cave-008-alcove']])check(id,at('cave',null,'007v'),{picture:'E01-ST-008',caveTab:'avoid',art:{clues}});
  for(const image of ['010','011a','011b','011','010b','011c','012','012b','013'])check('lake-'+image,at('lake',null,'010'),{picture:'E01-ST-'+image});
  check('lake-shadow',{...at('lake',null,'010'),beats:[{title:'W　水面の異変'}]});
  check('whale-approach',at('whale',null,'010'));
  check('whale-resolve',at('whale',null,'010'),{guided:true,beatIndex:1,whaleLink:'A'});
  for(const whaleLink of 'ABCD')check('whale-'+whaleLink,at('whale',null,'010'),{guided:true,beatIndex:1,whaleLink,whaleSelected:true});
  for(const whaleLink of 'ABCD')check('whale-'+whaleLink,at('whale',null,'010'),{beatIndex:1,whaleLink});
  check('return-still',at('return','return',null),{picture:'E01-ST-010'});
  check('return-road',at('return','return',null),{picture:'E01-ST-006',beatIndex:1});
  check('return-016',at('return','return',null),{picture:'E01-ST-016',beatIndex:2});
  for(const workshopStep of ['door','receive','write','gift'])check('workshop-'+workshopStep,at('epilogue','workshop','017'),{workshopStep});
  check('workshop-017-story',at('epilogue','workshop','017'),{workshopStep:'story'});
  check('workshop-settle',at('epilogue','workshop','017'),{beatIndex:1});
  check(null,at('epilogue','workshop','017'),{workshopStep:'receive',flower:'none'});
  const inn=at('town','inn','002');
  for(const key of ['blackout','manualBlackout','projectionHold','pinnedMediaId','skippedVisit'])check(null,inn,{[key]:true});
  assert.ok(seen.size>=48);
});

test('the detached reader shares all 55 openings, including both spoken outcomes of each fixed DC', async () => {
  const {getLiveScriptCue:read, encounterOutcome, encounterReply} = await load;
  const ids = new Set(), checks = [], replies = [], brief = [];
  for (const [roadSec,rows] of Object.entries(encounters)) {
    const road = at('road',null,roadSec==='A'?'005':'006');
    const state = {...flags,roadSec,guided:true};
    for (const encounter of rows) {
      const cue = read(state,road,{encounter});
      assert.equal(cue.paragraphs[0].text,encounter.readExtra[0]);
      assert.equal(cue.paragraphs[1].text,encounter.resolution.ask);
      ids.add(cue.id);
      for (const k of ['blackout','manualBlackout','pinnedMediaId','projectionHold'])
        assert.equal(read({...state,[k]:true},road,{encounter}),null);
      const outcome = encounterOutcome(roadSec,encounter);
      const reply = encounterReply(roadSec,encounter);
      const id = roadSec+encounter.lo;
      if (!/DC\s*\d+/u.test(encounter.resolution.check)) {
        assert.equal(outcome,undefined);
        if (encounter.ruling.startsWith('一文で進む。')) {
          brief.push(id);
          assert.equal(reply,undefined);
          assert.equal(cue.more,null);
        } else {
          replies.push(id);
          assert.equal(reply?.label,encounter.title,id);
          assert.equal(cue.more.label,reply.title);
          assert.deepEqual(cue.more.paragraphs,reply.paragraphs);
          if (id==='B16') assert.equal(new Set(reply.paragraphs.map(p=>p.tag)).size,5);
        }
        continue;
      }
      assert.equal(reply,undefined);
      checks.push(id);
      assert.deepEqual(outcome.paragraphs.map(p=>p.tag),id==='B98' ? ['成功','失敗','回収','見送り'] : ['成功','失敗']);
      for (const line of outcome.paragraphs) assert.ok(cue.more.paragraphs.includes(line));
      if (id==='B98') {
        assert.doesNotMatch(outcome.paragraphs.slice(0,2).map(p=>p.text).join(''),/松明|袋を/);
        assert.match(outcome.paragraphs[2].text,/松明/);
      }
    }
  }
  assert.equal(ids.size,55);
  assert.equal(replies.length,42);
  assert.deepEqual(brief,['A1','B1','C1']);
  assert.deepEqual(checks,['A92','B38','B58','B63','B81','B98','C38','C44','C56','C79']);
});

test('guided playback waits for the actual reveal, return and flower choices', async () => {
  const {getLiveScriptCue:read} = await load;
  const guided = {...flags,guided:true};
  const tower = at('town','garland_tower','021');
  const before = read(guided,tower);
  assert.equal(before.paragraphs.length,1);
  assert.doesNotMatch(JSON.stringify(before),/花びら/);
  const study = read(guided,tower,{study:true});
  assert.match(study.paragraphs[0].text,/花びら/);
  assert.equal(study.paragraphs[0].tag,'');
  const cave = at('cave',null,'009v');
  assert.equal(read(guided,cave).id,'wolf-hall');
  assert.equal(read({...guided,art:{wolf:true}},cave).id,'wolf-seen');
  assert.equal(read({...guided,wolfResult:'討伐'},cave),null);
  const back = at('return','return',null);
  assert.equal(read({...guided,returnOrigin:'away'},back).id,'return-away');
  assert.equal(read({...guided,picture:'E01-ST-011c'},back).id,'return-away');
  const shop = at('epilogue','workshop','017');
  for (const flower of ['unknown','none','kept','partial','paper','few','all']) {
    const step = workshopStep=>read({...guided,workshopStep,flower},shop)?.id;
    assert.equal(step('receive'),flower==='partial'?'workshop-partial':['paper','few','all'].includes(flower)?'workshop-receive':undefined);
    assert.equal(step('empty'),({none:'workshop-none',kept:'workshop-empty'})[flower]);
  }
});
