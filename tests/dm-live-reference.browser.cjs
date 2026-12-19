// Run against the DM AND projector entry points. A CDP composition test is not an OS IME/venue test.
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const source=require('../dm/episode-01/session-console/data/episode01-data.json');

async function checkSmallReference(dm) {
  const questions = source.scenes.flatMap(s => s.qa.map(q => q.q));
  const clipped = await dm.locator('#qaSearch').evaluate(async (input, questions) => {
    await document.fonts.ready;
    const pane = document.querySelector('.qa-list');
    input.focus();
    return questions.filter(q => {
      input.value = q;
      input.dispatchEvent(new InputEvent('input', {bubbles:true}));
      const card = pane.querySelector('.qa-item[open]');
      const spoken = card?.querySelector('.ref-spoken');
      const bounds = pane.getBoundingClientRect();
      return !spoken || !card.querySelector('summary').innerText.includes(q) ||
        !card.querySelector('.ref-point') || document.activeElement !== input ||
        card.getBoundingClientRect().top < bounds.top-1 ||
        spoken.getBoundingClientRect().bottom > bounds.bottom+1 ||
        parseFloat(getComputedStyle(spoken).fontSize) < 17;
    });
  }, questions);
  assert.deepEqual(clipped, [], 'missing or clipped spoken answers');
  await dm.click('[data-qa-tag=all]');
  for (const tab of ['qa','flavor','npc']) {
    await dm.click('[data-right-tab="'+tab+'"]');
    const pane = dm.locator('.ref-contents .scroll-pane');
    const last = await pane.evaluate(el => {
      const bottom = el.getBoundingClientRect().bottom;
      return [...el.querySelectorAll('.ref-hook > summary')].filter(s => s.getBoundingClientRect().bottom <= bottom).length-1;
    });
    assert.ok(last>0);
    const summary = pane.locator('.ref-hook > summary').nth(last);
    if (tab === 'npc') await summary.press('Space');
    else await summary.click();
    await dm.waitForFunction(() => {
      const card = document.querySelector('.ref-contents .ref-hook[open]');
      const spoken = card?.querySelector('.ref-spoken');
      if (!spoken) return false;
      const bounds = card.closest('.scroll-pane').getBoundingClientRect();
      return card.getBoundingClientRect().top >= bounds.top-1 &&
        spoken.getBoundingClientRect().bottom <= bounds.bottom+1;
    });
    assert.ok(await summary.evaluate(el=>el===document.activeElement));
  }
  await dm.click('[data-right-tab=qa]');
  await dm.click('[data-qa-tag=scene]');
  console.log('PASS',questions.length,'spoken answers and last visible Q&A, topic and NPC at 1024x600');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args:['--mute-audio']});
  try {
    for(const [width,height] of [[854,480],[1024,600],[1366,768],[1920,1080]]) {
      const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',locale:'ja-JP'});
      const errors=[]; context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
      context.setDefaultTimeout(8000);
      const dm=await context.newPage(); await dm.goto(base+'/dm.html');
      const [pl]=await Promise.all([dm.waitForEvent('popup'),dm.click('#btnLaunchProj')]);
      await dm.click('[data-jump-chap=town]'); await dm.locator('#qaSearch').waitFor();
      const state=()=>pl.evaluate(()=>localStorage.ruosuen_e01_projector_state_v1);
      await pl.waitForFunction(()=>!!JSON.parse(localStorage.ruosuen_e01_projector_state_v1||'null'));
      const before=await state();
      if (width===1024) await checkSmallReference(dm);
      assert.equal(await dm.locator('[data-living-moment]').count(),0);
      assert.equal(await dm.locator('.qa-list > details[open]').count(),0);
      const q=dm.locator('.qa-list > details').first(); await q.locator(':scope > summary').click();
      for(const s of ['.ref-point','.ref-spoken']) assert.ok(await q.locator(s).isVisible());
      assert.ok(await q.locator(':scope > summary').evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=16));
      await dm.click('[data-right-tab=flavor]'); const f=dm.locator('.flavor-item').first();
      assert.equal(await dm.locator('.flavor-item').count(), source.livingWorld.flavorSnippets.length);
      await f.locator('summary').click(); await f.locator('input').check(); assert.match(await dm.locator('#flavorUsedCount').innerText(), /1件/);
      await dm.click('[data-right-tab=npc]'); const n=dm.locator('.ref-collection .ref-hook').first();
      assert.equal(await dm.locator('.ref-collection .ref-hook').count(), source.livingWorld.npcMatrix.length);
      await n.locator(':scope > summary').click(); assert.ok(await n.locator('.ref-spoken').isVisible()); assert.ok(await n.locator('.ref-withhold').isVisible());
      assert.equal(await state(),before);
      await dm.click('#liveScriptTrigger'); await dm.locator('#liveScriptBody .lsr-part').first().waitFor();
      const [reader]=await Promise.all([dm.waitForEvent('popup'),dm.click('#liveScriptWindow')]);
      await reader.locator('main .lsr-part').first().waitFor();
      assert.match(await reader.title(), /DM専用/); assert.equal(await reader.evaluate(()=>opener),null);
      const prior=await reader.locator('h1').innerText();
      assert.equal(await reader.locator('#btnNext, #projector, audio, video').count(),0);
      const first=reader.locator('.lsr-part p').first(); await reader.getByRole('button',{name:'文字を大きく'}).click();
      assert.ok(await first.evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=28));
      assert.equal(await state(),before);
      await dm.click('#btnBlackout'); await reader.getByText('台本は待機中').waitFor(); assert.equal(await reader.locator('.lsr-part').count(),0);
      await dm.click('#btnBlackout'); await reader.waitForFunction(t=>document.querySelector('h1').textContent===t,prior);
      await Promise.all([reader.waitForEvent('close'), reader.keyboard.down('Escape').catch(e=>{if(!reader.isClosed()) throw e;})]); await dm.waitForFunction(()=>!document.querySelector('#liveScriptReader')||document.querySelector('#liveScriptReader').hidden);
      await dm.evaluate(()=>{window.open=()=>null}); await dm.click('#liveScriptTrigger'); await dm.click('#liveScriptWindow');
      assert.ok(await dm.getByText('別窓を開けません。ここでそのまま台本を読めます。').isVisible());
      await dm.click('#liveScriptClose'); await dm.click('[data-jump-chap=road]'); await dm.locator('#roadRollInp').fill('16');
      const card=dm.locator('article.d100-result'); assert.ok(await card.locator('.d100-result-read').isVisible());
      if(source.encounters.A[0].resolution) {
        assert.equal(await card.locator('dt').count(),6);
        assert.deepEqual(await card.locator('dt').allTextContents(),['PCに聞く','判定','成功','失敗','報酬','次へ']);
      }
      assert.doesNotMatch(await pl.locator('body').innerText(),/DM用：条件・裁定の全文|まだ伏せる|裁定の全文/);
      assert.equal(await dm.evaluate(()=>document.body.scrollWidth>innerWidth+1),false);
      assert.deepEqual(errors,[]); console.log('PASS',width+'x'+height,'single-open / Q&A, flavor, NPC / private script window / popup blocked / blackout / road card / PL isolation');
      await context.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
