// Run alongside session-console/serve.py. Real controls, disposable browser data.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({
    executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args:['--mute-audio']
  });
  try {
    const context = await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',locale:'ja-JP'});
    context.setDefaultTimeout(10000);
    const errors = [];
    context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const dm = await context.newPage();
    const state = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
    const plState = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_projector_state_v1));
    const click = s => dm.locator(s).first().click();
    const jump = chapter => click('[data-jump-chap="'+chapter+'"]');
    const next = async () => { await dm.waitForTimeout(380); await click('#btnNext'); };
    const script = dm.locator('.playback-script');
    const expectText = async re => assert.match(await script.innerText(),re);
    const music = id => dm.waitForFunction(id => document.querySelector('#bgmSelect').value === id,id);
    const still = async id => assert.equal((await plState()).mediaId,'E01-ST-'+id);
    await dm.goto(base+'/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'),click('#btnLaunchProj')]);
    await click('#btnGuidedStart');
    await music('waltz');
    await jump('town');
    await music('plaza');
    await expectText(/花便りに添えられる/);
    await click('.playback-option summary');
    await expectText(/私、ベルといいます/);
    await click('[data-right-tab=npc]');
    await expectText(/私、ベルといいます/);
    await click('[data-right-tab=qa]');
    await click('#liveScriptTrigger');
    const [read] = await Promise.all([dm.waitForEvent('popup'),click('#liveScriptWindow')]);
    await next();
    await expectText(/俺からも依頼を上乗せよう/);
    assert.match(await read.locator('main').innerText(),/四十枚/);
    assert.equal((await state()).beatIndex,1);
    await click('#btnPrev');
    await expectText(/花便りに添えられる/);
    await next(); await next();
    await expectText(/地下に潜ったことはあるかい/);
    await next(); await click('[data-route=garland_tower]');
    await expectText(/金貨五枚/);
    assert.doesNotMatch(await read.locator('main').innerText(),/花びらは/);
    await next();
    assert.equal((await plState()).mode,'tower-study');
    assert.equal((await state()).signed,false);
    await expectText(/標本の花びら/);
    await click('#agreeReport');
    assert.equal((await state()).signed,true);
    await expectText(/代表の方/);
    await next(); await click('[data-route=west_plaza_day]');
    await still('029'); await expectText(/会員証/);
    await next(); await still('003');
    await next(); await still('023'); await music('underfield');
    await next(); await still('024'); await expectText(/乗り換え/);
    await next(); await still('004');
    await next(); await still('005');
    console.log('PASS guided script, back, private reader, tower agreement, travel and automatic score');

    const roll = dm.locator('#roadRollInp');
    const before = await plState();
    await roll.fill('９');
    await dm.locator('#qaSearch').focus();
    await click('[data-right-tab=npc]');
    assert.equal(await roll.inputValue(),'９');
    await dm.keyboard.press('/');
    assert.equal(await dm.evaluate(()=>document.activeElement.id),'qaSearch');
    assert.equal(await roll.inputValue(),'９');
    assert.deepEqual(await plState(),before);
    assert.deepEqual((await state()).rolls,{});
    for (const bad of ['101','0','1.2','-1','1a','1000']) {
      await roll.fill(bad); await roll.press('Enter');
      assert.deepEqual((await state()).rolls,{});
    }
    await roll.fill('９２'); await roll.press('Enter');
    assert.equal((await state()).rolls.A,'92');
    assert.match(await read.locator('main').innerText(),/釣り人/);
    await click('.road-response summary');
    assert.match(await dm.locator('.road-response[open]').innerText(),/木の枠/);
    assert.doesNotMatch(JSON.stringify(await plState()),/木の枠|DC10|作中|手先の早業/);
    const draft = await plState();
    await roll.fill('10'); await next();
    assert.equal((await state()).roadSec,'A');
    assert.equal(await dm.evaluate(()=>document.activeElement.id),'roadRollInp');
    await roll.press('Escape');
    assert.deepEqual(await plState(),draft);
    assert.equal(await roll.inputValue(),'92');
    await next(); await still('006');
    await roll.fill('16'); await roll.press('Enter');
    assert.equal(await dm.locator('.road-response').count(),5);
    assert.equal(await dm.locator('.road-response[open]').count(),0);
    await click('.road-response summary');
    assert.match(await dm.locator('.road-response[open]').innerText(),/カタツムリ/);
    assert.doesNotMatch(await dm.locator('.d100-result').innerText(),/泳ぐ、でっかい鯨/);
    assert.doesNotMatch(JSON.stringify(await plState()),/カタツムリ|教会の噂/);
    await roll.fill('58'); await click('#confirmRoll');
    assert.match(await read.locator('main').innerText(),/交差/);
    await roll.fill('98'); await roll.press('Enter');
    assert.equal(await dm.locator('.road-response').count(),4);
    await click('.road-response:nth-of-type(2) summary');
    assert.match(await dm.locator('.road-response[open]').innerText(),/鉄くず/);
    await next(); assert.equal((await state()).roadSec,'C');
    await roll.fill('79'); await roll.press('Enter');
    assert.match(await dm.locator('.d100-decisions').innerText(),/複数失敗でも最大/);
    await next(); await still('007v'); await music('dungeon');
    await next(); await still('008');
    await click('[data-art=bone]'); await expectText(/骨に/);
    await next(); await still('009v');
    assert.doesNotMatch(await script.innerText(),/巨狼は腹/);
    assert.deepEqual((await plState()).portraits||[],[]);
    await next(); assert.equal((await plState()).portraits[0].id,'great_wolf');
    await click('[data-cave-tab=combat]'); await music('duel');
    const damage=dm.locator('#wolfDmgInput');
    await damage.fill('5.7'); await damage.press('Enter');
    assert.equal((await state()).wolfHp,52);
    await damage.fill('51'); await damage.press('Enter');
    assert.equal((await state()).wolfHp,1);
    assert.equal((await state()).wolfResult,'');
    assert.match(await dm.locator('#wolfWounded').innerText(),/喉を鳴らします/);
    assert.equal((await state()).gem,false);
    await click('#btnWolfUndo');
    await click('[data-cave-tab=avoid]'); await music('dungeon');
    await next(); await still('012v');
    console.log('PASS committed D100, no draft on blur or invalid input, cave and combat');

    await next(); await still('010');
    for (const id of ['011a','011b','010b','011','012','012b','013','011c']) { await next(); await still(id); }
    await next(); await still('011c'); await expectText(/黒い影/); await music('silent');
    assert.equal((await state()).whaleSoundPlayed,true);
    await click('#btnPrev'); await expectText(/五輪/);
    await next(); await expectText(/黒い影/);
    assert.equal((await state()).flower,'unknown');
    assert.equal((await state()).witness,false);
    await next(); assert.ok(await dm.locator('#btnNext').isDisabled());
    const timer = dm.locator('#btnTimerGo');
    for (const [width,height] of [[1366,768],[1024,600],[854,480]]) {
      await dm.setViewportSize({width,height});
      const box = await timer.boundingBox();
      assert.ok(box.y>0 && box.y+box.height<(await dm.locator('#btnNext').boundingBox()).y);
    }
    await dm.setViewportSize({width:1366,height:768});
    await timer.click();
    await dm.locator('#qaSearch').fill('質問');
    assert.match(await timer.innerText(),/再開/);
    await dm.locator('#qaSearch').press('Escape');
    await click('[data-beat-next="1"]');
    await expectText(/とっさの一手を拾う/);
    assert.equal(await dm.locator('[data-whale-link].active').count(),0);
    assert.ok(await dm.locator('[data-beat-next="2"]').isDisabled());
    assert.ok(await dm.locator('[data-beat-select="2"]').isDisabled());
    assert.doesNotMatch(await script.innerText(),/岸の上を通り過ぎ/);
    // Free play can jump directly to the screening controls. Its default A
    // is not an actual choice if the DM then turns scripted playback back on.
    await click('.playback-switch');
    await click('[data-beat-select="2"]');
    assert.equal(await dm.locator('#btnVlcBlack').count(),1);
    await click('.playback-switch');
    assert.equal((await state()).beatIndex,1);
    assert.equal(await dm.locator('#btnVlcBlack,[data-whale-link].active').count(),0);
    assert.ok(await dm.locator('#btnNext').isDisabled());
    await expectText(/とっさの一手を拾う/);
    await click('.playback-option:has-text("飛び乗る") summary');
    await expectText(/手を離すと落ちる/);
    await click('[data-whale-link=B]');
    await expectText(/皆さんのいる場所を少し離れます/);
    await click('[data-beat-next="2"]'); await click('#skipFilm');
    await next(); await click('#confirmReturn'); await still('006');
    await next(); await still('004'); await expectText(/出発点だったゲート/);
    await next(); await still('024'); await expectText(/リフトの扉/);
    assert.equal(await dm.locator('#roadRollInp').count(),0);
    await next(); assert.equal((await plState()).mode,'blackout');
    await dm.waitForFunction(()=>JSON.parse(localStorage.ruosuen_e01_projector_state_v1).mediaId === 'E01-ST-016');
    assert.deepEqual((await plState()).portraits,[]);
    await music('theme');
    assert.deepEqual((await plState()).portraits.map(x=>x.id),['bell']);
    await expectText(/お帰りなさい/);
    assert.doesNotMatch(await script.innerText(),/採れたんですね/);
    await next(); await click('[data-route=workshop]');
    assert.equal(await dm.locator('[data-work=receive]').count(),0);
    await next(); assert.equal((await state()).workshopStep,'door');
    await dm.keyboard.press('Space');
    assert.equal((await state()).flower,'unknown');
    await click('[data-flower=kept]'); await next();
    await expectText(/話を聞かせてくれて/);
    await click('[data-beat-next="1"]');
    assert.deepEqual(await dm.locator('[data-settle-key=settleBell]').allTextContents(),['0 GP']);
    assert.deepEqual(await dm.locator('[data-settle-key=settleWhale]').allTextContents(),['0 GP']);
    await click('#btnBlackout');
    assert.equal((await plState()).mode,'blackout');
    assert.equal(await read.locator('.lsr-part').count(),0);
    assert.doesNotMatch(await pl.locator('body').innerText(),/契約|手先の早業|精算額|空雪花の依頼/);
    console.log('PASS lake, pause before countdown, no invented delivery or witness, blackout');

    await click('#btnBlackout');
    await jump('town');
    for (const [width,height] of [[1920,1080],[1366,768],[1024,600],[854,480],[390,844]]) {
      await dm.setViewportSize({width,height});
      assert.equal(await dm.evaluate(()=>document.body.scrollWidth>innerWidth+1),false);
      const line = dm.locator('.playback-line p').nth(2);
      assert.ok(await line.evaluate(el => parseFloat(getComputedStyle(el).fontSize)>=17));
      assert.ok(await dm.locator('#btnNext').isVisible());
      assert.ok(await dm.locator('#btnBlackout').isVisible());
    }
    assert.deepEqual(errors,[]);
    console.log('PASS five viewport sizes');

    // One representative roll per encounter. Check the clipped reading pane
    // itself, since Playwright visibility also includes off-screen elements.
    await dm.setViewportSize({width:1024,height:600});
    await jump('road');
    const clipped = await dm.evaluate(async () => {
      await document.fonts.ready;
      const {encounters} = await (await fetch('/data/episode01-data.json')).json();
      const find = sel => document.querySelector(sel);
      const rect = sel => find(sel).getBoundingClientRect();
      const issues = [];
      for (const [section,rows] of Object.entries(encounters)) {
        find('[data-rsec="'+section+'"]').click();
        for (const {lo,title} of rows) {
          const input = find('#roadRollInp');
          input.value = String(lo);
          input.dispatchEvent(new Event('input',{bubbles:true}));
          find('#confirmRoll').click();
          const pane = rect('.stage-primary > .scroll-pane');
          const bottom = Math.min(pane.bottom, rect('#btnNext').top);
          const fits = sel => rect(sel).top >= pane.top-1 && rect(sel).bottom <= bottom+1;
          if (!find('.d100-result-title').innerText.includes(title) ||
              parseFloat(getComputedStyle(find('.d100-result-read')).fontSize)<18 ||
              !['.d100-head','.d100-result-read','.d100-decisions'].every(fits)) issues.push(section+lo);
        }
      }
      return issues;
    });
    assert.deepEqual(clipped,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS 55 guided cards fit at 1024x600 with 18px readings');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
