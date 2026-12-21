// #159 • run against serve.py or the unpacked, offline rehearsal package.
// Only disposable browser contexts; no player names, saves or network services.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({
    executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args:['--mute-audio']
  });
  const errors = [];
  try {
    async function table(width=1366, height=768) {
      const ctx = await browser.newContext({viewport:{width,height},locale:'ja-JP',reducedMotion:'reduce'});
      ctx.setDefaultTimeout(9500);
      ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
      const dm=await ctx.newPage();
      const state=()=>dm.evaluate(()=>JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
      const image=()=>dm.evaluate(()=>JSON.parse(localStorage.ruosuen_e01_projector_state_v1));
      const at=q=>dm.locator(q).first();
      const click=q=>at(q).click();
      const pick=(key,value)=>click('[data-'+key+'="'+value+'"]');
      const jump=ch=>pick('jump-chap',ch);
      const condition=(seat,x)=>at('[data-condition="'+seat+'"]').selectOption(x);
      const treat=(seat,x)=>at('[data-care="'+seat+'"]').selectOption(x);
      const next=async()=>{await dm.waitForTimeout(370); await click('#btnNext');};
      const spoken=async pattern=>assert.match(await at('.playback-script').innerText(),pattern);
      const cast=async expected=>{
        await pl.waitForFunction(expected=>{
          const actors=[...document.querySelectorAll('#portraitLayer img.on-stage')].filter(i=>i.complete && i.naturalWidth && getComputedStyle(i).visibility!=='hidden');
          return expected.length===actors.length && expected.every(id=>actors.some(i=>i.dataset.id===id));
        },expected);
        const payload=await image();
        assert.deepEqual((payload.portraits||[]).map(p=>p.id).sort(),expected.slice().sort());
        assert.doesNotMatch(JSON.stringify(payload),/rescue|治療|席|word|potion|revive|screened|witness|reported|signed|DM専用|戦闘不能|クェンサ|死亡|蘇生|同意|HP0/);
        assert.doesNotMatch(await pl.locator('body').innerText(),/手当て|費用請求|取り消す|リヴの救援|DM専用|報酬|死亡|蘇生|クェンサ/);
      };
      const fight=async()=>{
        await jump('cave'); await pick('shot','009v'); await pick('art','wolf');
        await pick('cave-tab','combat'); await cast(['great_wolf']);
        await click('.rescue-seats summary');
      };
      await dm.goto(base+'/dm.html');
      const [pl]=await Promise.all([dm.waitForEvent('popup'),click('#btnLaunchProj')]);
      await click('#btnGuidedStart');
      return {ctx,dm,pl,state,image,at,click,pick,jump,condition,treat,next,spoken,cast,fight};
    }

    {
      const {ctx,dm,pl,state,image,at,click,pick,jump,condition,treat,next,spoken,cast,fight}=await table();
      await jump('town');
      assert.equal(await dm.locator('[data-value="liv"]').count(),0);
      await fight();
      await click('[data-dmg="10"]');
      for (let i=0;i<3;i++) {
        await condition(i,'down');
        assert.equal(await dm.locator('[data-rescue]').count(),0);
      }
      await condition(3,'down');
      assert.ok(await at('[data-rescue=start]').isVisible());
      await cast(['great_wolf']);
      assert.ok(await at('#btnNext').isDisabled());
      await pick('rescue','start'); await spoken(/下がって/); await cast(['liv']);
      assert.deepEqual(await pl.locator('[data-id="liv"]').first().evaluate(i=>[i.naturalWidth,i.naturalHeight]),[800,1024]);
      assert.equal((await state()).wolfHp,75);
      assert.equal((await state()).gem,false);
      assert.equal(await dm.locator('#btnWolfUndo,#btnManualSe,[data-art=wolf],[data-shot]').count(),0);
      await jump('lake'); await spoken(/もう戻らない/);
      await click('#btnPrev'); await cast(['great_wolf']);
      assert.equal((await state()).wolfHp,75);
      await pick('rescue','start'); await cast(['liv']);
      await click('#liveScriptTrigger');
      const [reader]=await Promise.all([dm.waitForEvent('popup'),click('#liveScriptWindow')]);
      await next(); await spoken(/立てる/);
      assert.match(await reader.locator('main').innerText(),/立てる/);
      assert.ok(await at('#btnNext').isDisabled());
      await treat(0,'word'); await treat(1,'word');
      assert.equal(await dm.locator('[data-care] option[value=word]').count(),0);
      await treat(2,'potion'); await treat(3,'kit');
      assert.equal((await state()).rescue.log.length,4);
      await pick('rescue','undo');
      assert.equal((await state()).rescue.log.length,3);
      await treat(3,'potion');
      await click('#btnBlackout'); assert.equal((await image()).mode,'blackout');
      await click('#btnBlackout'); await cast(['liv']);
      assert.equal((await state()).rescue.log.length,4);
      await next(); await spoken(/街に戻るなら/);
      assert.ok(await at('#btnNext').isDisabled());
      await dm.keyboard.press('Space');
      assert.equal((await state()).rescue.phase,'choice');
      await pick('rescue','continue'); await spoken(/狼を追って/);
      await next(); await cast([]);
      assert.equal((await image()).mediaId,'E01-ST-012v');
      assert.equal((await state()).rescue.phase,'done');
      assert.equal(await dm.locator('[data-rescue=start]').count(),0);
      await click('#btnPrev'); await cast(['liv']); await spoken(/狼を追って/);
      assert.equal((await state()).rescue.log.length,4);
      await next(); await next();
      assert.equal((await image()).mediaId,'E01-ST-010');
      await jump('cave'); await pick('shot','009v'); await cast([]);
      assert.equal(await dm.locator('[data-art="wolf"],[data-condition],[data-rescue=start]').count(),0);
      await ctx.close();
      console.log('PASS SIM-01 • four down, rescue, care, undo, blackout, farewell, no replay or leak');
    }
    {
      const {ctx,dm,pl,state,image,at,click,pick,condition,treat,next,spoken,cast,fight}=await table(1024,600);
      await fight(); await condition(1,'dead'); await pick('rescue','start'); await next();
      await treat(1,'recent');
      assert.equal(await dm.locator('option[value=recent]').count(),0);
      let resume;
      const held=new Promise(resolve=>{resume=resolve;});
      await dm.route('**/api/assets',async route=>{ await held; await route.continue(); });
      await dm.reload();
      // The audience sees black even before a slow asset catalog is available.
      await pl.locator('#stage[data-mode="blackout"]').waitFor({state:'attached'});
      assert.equal((await image()).mode,'blackout');
      resume();
      await at('.scene-head.blackout').waitFor();
      await click('#btnBlackout'); await cast(['liv']);
      assert.deepEqual((await state()).rescue.log,[{seat:1,kind:'recent'}]);
      await pick('rescue','undo'); await treat(1,'declined');
      assert.match(await at('.rescue-panel').innerText(),/蘇生辞退・搬送/);
      await next(); await pick('rescue','return'); await spoken(/誰が誰を支え/); await next(); await cast([]);
      assert.equal((await state()).returnOrigin,'away');
      assert.equal((await image()).mediaId,'E01-ST-006');
      assert.equal(await dm.locator('#roadRollInp,[data-shot="015"]').count(),0);
      assert.ok(!(await state()).visitedCues.includes('lake'));
      await click('#btnPrev'); await cast(['liv']); await spoken(/持って帰る/);
      assert.deepEqual((await state()).rescue.log,[{seat:1,kind:'declined'}]);
      await ctx.close();
      console.log('PASS SIM-02 • one death, consent, reload, refusal, escort, Back');
    }
    {
      const {ctx,dm,state,image,click,pick,condition,treat,next,spoken,cast,fight}=await table();
      await fight();
      for (let i=0;i<4;i++) await condition(i,'dead');
      await pick('rescue','start'); await next();
      for (let i=0;i<4;i++) await treat(i,'transfer');
      await next(); await spoken(/運ぶ段取り/);
      assert.equal(await dm.locator('[data-rescue=continue]').count(),0);
      await next(); await cast([]);
      assert.equal((await image()).mode,'blackout');
      assert.ok((await state()).skippedVisit);
      await click('#btnPrev'); await cast(['liv']); await spoken(/運ぶ段取り/);
      assert.equal((await state()).rescue.log.length,4);
      await click('#btnPrev');
      assert.equal((await state()).rescue.phase,'care');
      await ctx.close();
      console.log('PASS SIM-02 • transport for all, no PC reply, Back preserves confirmed treatment');
    }
    {
      const {ctx,dm,state,at,click,pick,condition,treat,next,cast,fight}=await table(854,480);
      await fight();
      await condition(0,'down'); await pick('result','撤退');
      assert.equal(await dm.locator('[data-rescue=start]').count(),0);
      await cast([]);
      await click('#retryWolf');
      await pick('shot','009v'); await pick('art','wolf'); await pick('cave-tab','combat');
      await condition(1,'dead'); await condition(2,'dead');
      await pick('rescue','start'); await next();
      assert.equal(await dm.locator('[data-care] option[value=recent]').count(),0);
      await treat(1,'transfer'); await treat(2,'transfer'); await treat(0,'kit');
      assert.ok(await at('#btnNext').isEnabled());
      assert.equal((await state()).rescue.log.length,3);
      await ctx.close();
      console.log('PASS SIM-02/03 • retreat, retry, two deaths on small screen, no forced revival');
    }
    {
      const {ctx,dm,pl,state,image,at,click,pick,jump,next,cast,spoken}=await table(1366,768);
      await jump('lake');
      await click('.journal > summary'); await click('[data-flag="signed"]');
      await at('#fiction').fill('22:15'); await at('#fiction').press('Tab');
      await pick('mins',15); await click('.journal > summary');
      assert.equal((await state()).minutes+(await state()).elapsed,1350);
      assert.equal((await state()).beatIndex,0);
      await click('#lakeWithoutHarvest'); await spoken(/影が横切る/);
      assert.equal((await image()).mediaId,'E01-ST-010');
      assert.equal((await state()).flower,'unknown');
      await next(); assert.equal((await state()).timerSec,20);
      await pick('beat-next',1); await pick('whale-link','C'); await pick('beat-next',2);
      assert.equal(await dm.locator('#btnVlcBlack').count(),0);
      await click('#skipFilm'); assert.equal(await dm.locator('[data-shot="015"]').count(),0);
      await next(); await click('#confirmReturn'); await next(); await next();
      assert.equal((await image()).mediaId,'E01-ST-024');
      assert.match(await at('#nextBtnLabel').innerText(),/最終便/);
      await next(); await cast([]); assert.equal((await state()).latePickup,false);
      await click('#latePickup'); await cast(['bell','tucker']); await spoken(/今夜のうち/);
      await click('#btnPrev'); await cast([]); assert.equal((await state()).latePickup,false);
      await click('#latePickup'); await next();
      await dm.waitForFunction(()=>JSON.parse(localStorage.ruosuen_e01_projector_state_v1).mediaId === 'E01-ST-016');
      await cast(['bell','tucker']); await spoken(/地上です/);
      await pick('flower','none'); await spoken(/ラウルさんのところ/);
      assert.doesNotMatch(await at('.playback-script').innerText(),/採れたんですね|その傷/);
      await pick('flower','kept'); await spoken(/仕方ない/);
      await pick('flower','partial'); await spoken(/採ってきて/);
      await next(); await pick('route','skip');
      assert.equal((await image()).mode,'blackout');
      assert.equal((await state()).whaleLink,'D');
      assert.equal((await state()).reported,false);
      assert.equal(await dm.locator('#btnVlcBlack,[data-movie]').count(),0);
      assert.deepEqual(await dm.locator('[data-settle-key=settleBell]').allTextContents(),['0 GP','5 GP']);
      assert.match(await at('.settle-total').innerText(),/精算額 0 GP/);
      await click('[data-settle-key="settleBell"][data-settle-val="5"]');
      await click('[data-settle-key="settleRoute"][data-settle-val="10"]');
      await click('[data-flag=reported]');
      assert.match(await at('.settle-total').innerText(),/精算額 15 GP/);
      await pick('flower','kept');
      assert.match(await at('.settle-total').innerText(),/精算額 10 GP/);
      assert.equal((await state()).settleBell,0);
      assert.equal((await state()).reported,true);
      assert.equal((await state()).witness,false);
      assert.equal((await state()).scattered,false);
      assert.doesNotMatch(await pl.locator('body').innerText(),/GP|渡さない|精算|報告/);
      await ctx.close();
      console.log('PASS SIM-04/05/07 • no harvest, late pickup, partial payment, no visit, tower and sales independent');
    }
    {
      const {ctx,dm,state,image,at,click,pick,jump,next,cast}=await table();
      await jump('lake'); await pick('shot','013'); await jump('whale');
      await pick('beat-select',1); await pick('whale-link','B'); await pick('beat-next',2);
      await click('#btnVlcBlack'); await click('#stopFilm');
      assert.equal((await state()).screened,'');
      await click('#btnVlcBlack'); await click('#afterFilmPetals');
      assert.equal((await state()).screened,'B'); assert.equal((await state()).scattered,true);
      assert.equal((await state()).witness,false);
      assert.equal((await image()).mediaId,'E01-ST-015');
      await click('.journal > summary'); await click('[data-flag=scattered]');
      assert.equal((await state()).scattered,false);
      assert.equal((await image()).mediaId,undefined);
      assert.equal((await state()).witness,false);
      assert.equal((await state()).screened,'B');
      await click('#btnPrev'); assert.equal(await dm.locator('#btnVlcBlack').count(),0);
      await click('#skipFilm'); await next(); await click('#confirmReturn'); await next(); await next();
      await next(); await click('#btnBlackout');
      await dm.waitForTimeout(3400);
      assert.equal((await image()).mode,'blackout');
      await click('#btnBlackout'); await cast([]);
      await click('#btnPrev'); await pick('shot','029'); await cast([]);
      assert.equal((await image()).mediaId,'E01-ST-029');
      await at('#qaSearch').fill('PvP');
      assert.match(await at('.qa-item[open]').innerText(),/卓外|強制しない/);
      await at('#qaSearch').fill('最終便に遅れた');
      assert.equal(await dm.locator('.qa-item').count(),1);
      assert.match(await at('.qa-item[open]').innerText(),/タッカー/);
      await ctx.close();
      console.log('PASS SIM-06/08 • movie completion, no inferred witness, no delayed entrance after blackout, daytime return and PvP');
    }
  } finally { await browser.close(); }
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exitCode=1;});
