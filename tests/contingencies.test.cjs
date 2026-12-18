// The eight cases in dm/episode-01/contingencies/README.md (#159).
const test = require('node:test');
const assert = require('node:assert/strict');
const { scenes } = require('../dm/episode-01/session-console/data/episode01-data.json');
const qa = scenes.flatMap(scene => scene.qa);
const base = '../dm/episode-01/session-console/assets/';
let rescue, session, read;
test.before(async () => {
  rescue = await import(base+'rescue.js');
  session = await import(base+'session.js');
  read = (await import(base+'live-script-cues.js')).getLiveScriptCue;
});
const battle = seats => ({
  ...session.fresh(), art:{wolf:true,torch:true}, picture:'E01-ST-009v', activeCamId:'wide',
  wolfHp:32, wolfMaxHp:52, wolfRound:5, wolfAc:13, caveTab:'combat', guided:true,
  portraits:[{id:'great_wolf'}], rescue:{...rescue.freshRescue(), seats}
});
const answer = q => {
  const found = session.findQuestions(qa,q);
  assert.equal(found.length,1,q);
  return found[0].a;
};
const cue = (s,chapter='cave') => read(s,{chapter, cueId:chapter==='epilogue'?'workshop':chapter});

test('SIM-01/02 • exactly the eligible 4-seat states can offer intervention', () => {
  for (let i=0;i<81;i++) {
    const seats = Array.from({length:4},(_,k)=>['ok','down','dead'][Math.floor(i/3**k)%3]);
    const s = battle(seats);
    const eligible = seats.includes('dead') || !seats.includes('ok');
    assert.equal(rescue.canOffer(s),eligible,seats.join(','));
    assert.equal(rescue.seatPanel(s).includes('data-rescue="start"'),eligible);
    for (const wolfResult of ['回避','撤退','吐き出し','異物除去','討伐','即死','救援離脱']) {
      assert.equal(rescue.start({...s,wolfResult}),false);
    }
    for (const blocked of [{caveTab:'avoid'}, {blackout:true}, {pinnedMediaId:'town-map'},
        {projectionHold:true},{wolfHp:0},{wolfRelentlessUsed:true}]) {
      assert.equal(rescue.start({...s,...blocked}),false);
    }
    const keep = structuredClone(s);
    assert.equal(rescue.start(s),eligible);
    if (eligible) {
      assert.equal(rescue.start(s),false);
      assert.equal(cue(s).id,'rescue-entry');
      assert.equal(s.wolfHp,32);
      assert.equal(s.gem,false);
      assert.equal(rescue.undo(s),true);
    }
    assert.deepEqual(s,keep);
  }
});

test('SIM-01 • full incapacitation is not death. Action log bounds healing and reverses exactly one action', () => {
  const s=battle(Array(4).fill('down')), r=s.rescue;
  rescue.start(s); rescue.next(r);
  assert.equal(cue(s).id,'rescue-care');
  assert.equal(rescue.next(r),false);
  assert.equal(rescue.treat(r,0,'recent'),false);
  for(const seat of [0,1]) assert.equal(rescue.treat(r,seat,'word'),true);
  assert.equal(rescue.treat(r,2,'word'),false);
  assert.equal(rescue.treat(r,2,'kit'),true);
  assert.equal(rescue.status(r).seats[2],'stable');
  assert.ok(rescue.treat(r,3,'help'));
  for (let seat=0;seat<4;seat++) assert.ok(rescue.treat(r,seat,'potion'));
  assert.equal(rescue.treat(r,1,'potion'),false);
  assert.equal(rescue.status(r).revive,1);
  assert.ok(rescue.undo(s));
  assert.equal(rescue.status(r).potion,1);
  assert.equal(rescue.status(r).word,0);
  assert.ok(rescue.next(r));
  assert.equal(rescue.finish(s),false);
  assert.ok(rescue.choose(r,'continue'));
  assert.equal(cue(s).id,'rescue-continue');
  assert.equal(rescue.finish(s),'continue');
  assert.equal(rescue.finish(s),false);
  assert.equal(rescue.start(s),false);
  assert.deepEqual(s.portraits,[]);
  assert.equal(cue(s),null);
});

test('SIM-02 • only one recent, consenting death. No auto-revival for multiple deaths, elapsed time, refusal or other impediments', () => {
  for (const kind of ['recent','late','declined','transfer']) {
    const s=battle(['dead','down','ok','ok']), r=s.rescue;
    rescue.start(s); rescue.next(r);
    assert.ok(!rescue.treat(r,0,'word'));
    assert.ok(rescue.treat(r,0,kind));
    assert.equal(rescue.status(r).seats[0],kind==='recent'?'raised':'transport');
    assert.equal(rescue.status(r).revive,Number(kind!=='recent'));
    assert.ok(!rescue.treat(r,0,'recent'));
    assert.ok(!rescue.next(r));
    if(kind==='recent') {
      assert.ok(rescue.treat(r,1,'died'));
      assert.deepEqual(rescue.available(r,1),['transfer']);
      rescue.undo(s);
    }
    assert.ok(rescue.treat(r,1,'kit'));
    assert.ok(rescue.next(r));
    assert.equal(cue(s).id,'rescue-choice');
    assert.ok(rescue.choose(r,'return'));
    assert.equal(cue(s).id,'rescue-return');
    assert.equal(rescue.finish(s),'return');
    assert.equal(rescue.canOffer(JSON.parse(JSON.stringify(s))),false);
    assert.equal(session.totals(s).gross,0);
  }
  const s=battle(['dead','dead','ok','ok']),r=s.rescue;
  rescue.start(s); rescue.next(r);
  for (const seat of [0,1]) {
    assert.deepEqual(rescue.available(r,seat),['transfer']);
    assert.equal(rescue.treat(r,seat,'recent'),false);
    assert.ok(rescue.treat(r,seat,'transfer'));
  }
  assert.equal(rescue.status(r).revive,1);
});

test('SIM-01/02 • stabilization alone and transport do not make a party mobile', () => {
  for (const [before,action] of [['down','kit'],['dead','transfer']]) {
    const s = battle(Array(4).fill(before)), r = s.rescue;
    rescue.start(s); rescue.next(r);
    for (let i=0;i<4;i++) assert.ok(rescue.treat(r,i,action));
    assert.equal(rescue.status(r).mobile,false);
    assert.match(rescue.prompt(r)[0],/搬送/);
    assert.ok(rescue.next(r));
    assert.equal(cue(s).id,'rescue-transport');
    assert.ok(!rescue.choose(r,'continue'));
    assert.doesNotMatch(rescue.panel(s),/探索を続ける/);
    assert.ok(rescue.undo(s));
    assert.equal(r.phase,'care');
    assert.equal(r.log.length,4);
    if (before==='down') {
      assert.ok(rescue.treat(r,0,'potion'));
      assert.ok(rescue.next(r));
      assert.equal(r.phase,'choice');
      assert.ok(rescue.choose(r,'return'));
    } else {
      assert.ok(rescue.next(r));
      assert.equal(rescue.finish(s),'transport');
    }
  }
});

test('SIM-03 • retreat, non-combat and combat resolutions have distinct readings, no free gem', () => {
  const s=battle(['down','ok','ok','ok']);
  for(const [result,id] of Object.entries({撤退:'withdraw',異物除去:'treated',回避:'passed',吐き出し:'spit',討伐:'fallen',即死:'fallen'})){
    const out = {...s,wolfResult:result};
    assert.equal(cue(out).id,'wolf-'+id);
    assert.equal(rescue.canOffer(out),false);
    assert.equal(session.totals({...out,settleGem:200}).sum,0);
  }
  assert.equal(cue({...s,wolfHp:26}).id,'wolf-wounded');
  assert.equal(cue({...s,wolfHp:27}).id,'wolf-combat');
});

test('SIM-04 • bloom exceptions, actual delivery and the separate optional paper card', () => {
  assert.match(answer('花を鏡で照らしたい'),/自然の月光.*通常の光呪文では開花しない/);
  assert.match(answer('株ごと移したい'),/健全な蕾や株.*傷む/);
  for(const [flower,price] of Object.entries({none:0,kept:0,partial:5,paper:10,few:10,all:10})){
    const s={...session.fresh(),flower,guided:true,beatIndex:2,picture:'E01-ST-016'};
    assert.deepEqual(session.bellAmounts(s),price?[0,price]:[0]);
    assert.equal(session.totals({...s,settleBell:10}).sum,price===10?10:0);
    assert.equal(cue(s,'return').id,'bell-'+(price===10?'delivered':flower));
    const shop={...s,picture:'E01-ST-017',beatIndex:0,workshopStep:session.nextWork(s)[0]};
    assert.equal(cue(shop,'epilogue').id,'workshop-'+({none:'none',kept:'empty',partial:'partial'}[flower]||'receive'));
    assert.equal(cue({...shop,skippedVisit:true},'epilogue'),null);
  }
});

test('SIM-05 • clocks never summon the whale or force a night pick-up', () => {
  const lake={chapter:'lake'}, home={chapter:'return'};
  for(const elapsed of [0,1300,1320,1321,1450]) {
    const s={...session.fresh(),picture:'E01-ST-010',guided:true,minutes:0,elapsed};
    assert.equal(session.playbackStep(s,lake),null);
    assert.equal(session.playbackStep({...s,beatIndex:4},lake).action,'whale');
    const lift={...s,picture:'E01-ST-024',beatIndex:1};
    assert.equal(session.playbackStep(lift,home).action,elapsed>1320?'checkLift':'shot');
    assert.equal(cue(lift,'return').id,'return-lift');
    assert.equal(cue({...lift,latePickup:true},'return').id,'return-late');
    assert.equal(cue({...lift,latePickup:true,beatIndex:2,picture:'E01-ST-016'},'return').id,'return-late-exit');
    assert.equal(session.atReturnLake(lift,home),false);
  }
});

test('SIM-06/07 • movie, eyewitness, actual facts, consent to sell, and separate contracts', () => {
  for(const whaleLink of 'ABCD') {
    const s={...session.fresh(),whaleLink,returnOrigin:'whale',screened:whaleLink,
      signed:true,flower:'kept',settleBell:10,settleRoute:10,settleColony:20,settleWhale:100,settleGem:200};
    assert.equal(session.returnShotAllowed(s,'015'),'AB'.includes(whaleLink));
    assert.equal(session.totals(s).sum,30);
    assert.equal(session.totals({...s,witness:true}).sum,130);
    assert.equal(session.totals({...s,gem:true,goods:5,paid:10}).sum,215);
  }
  assert.match(answer('ラウルに花を渡さない'),/発覚した時だけ/);
});
test('SIM-08 • resolve disagreement at the table before a roll or split', () => {
  assert.match(answer('パーティー分割'),/関係者全員の合意.*意思を強制しない.*同意があり進行できる時/);
});
