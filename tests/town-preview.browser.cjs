// Run against session-console/serve.py. Browsing a painting is not a visit.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: 'reduce' });
    ctx.setDefaultTimeout(8000);
    const errors = [];
    ctx.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    const dm = await ctx.newPage();
    const click = selector => dm.locator(selector).click();
    const state = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
    await dm.goto(base + '/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'), click('#btnLaunchProj')]);
    const still = id => pl.locator(`.img-layer.visible[src*="ST-${id}"]`).waitFor();
    const camera = () => pl.locator('#cameraRig').evaluate(el => el.style.transform);
    const pin = async id => {
      await click(`[data-pin-media="E01-ST-${id}"]`);
      await still(id);
    };
    await click('[data-jump-chap="town"]');
    await still('002');
    await click('[data-beat-cast="0"]');
    const wide = await camera();
    await click('[data-cam-id="board"]');
    await pl.waitForFunction(initial => document.querySelector('#cameraRig').style.transform !== initial, wide);
    const original = await camera();
    await dm.selectOption('#bgmSelect', 'plaza');
    await dm.waitForFunction(() => document.querySelector('#bgmStatusBadge').textContent === '再生');
    const before = await state();
    assert.deepEqual(Object.fromEntries(before.portraits.map(p => [p.id, p.position])), {bell:'right', tucker:'left'});
    await click('.pin-drawer > summary');
    await pin('019');
    await pin('021');
    await click('#btnPrev');
    await still('002');
    assert.equal(await camera(), original);
    assert.deepEqual(await state(), before);

    await click('.pin-drawer > summary');
    for (const id of ['027', '028']) {
      await pin(id);
      assert.deepEqual(await state(), { ...before, pinnedMediaId: 'E01-ST-' + id });
      assert.equal(await dm.inputValue('#bgmSelect'), 'plaza');
      assert.equal(await dm.innerText('#bgmStatusBadge'), '再生');
      assert.doesNotMatch(await pl.locator('body').innerText(), /空雪花|ベル|タッカー|夜目薬/);
    }
    await click('#btnClearPin');
    await still('002');
    assert.equal(await camera(), original);
    assert.deepEqual(await state(), before);

    await click('#btnNext');
    await click('[data-route="market"]');
    await still('027');
    const visit = await state();
    assert.notEqual(visit.cueIndex, before.cueIndex);
    assert.ok(visit.visitedCues.includes('market'));
    assert.equal(visit.pinnedMediaId, null);
    // A zoom selected on the insert itself must not become the main camera.
    await click('[data-jump-chap="road"]');
    await still('005');
    const road = await state();
    await click('.pin-drawer > summary');
    await pin('023');
    // The connection label must never cover a camera control, even when
    // the compact road layout and the insert's return button are present.
    for (const [width,height] of [[1366,768],[1280,720],[1024,600]]) {
      await dm.setViewportSize({width,height});
      const covered = await dm.locator('.scene-head button').evaluateAll(buttons =>
        buttons.filter(button=>{
          const r=button.getBoundingClientRect();
          return r.width && !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).map(el=>el.innerText));
      assert.deepEqual(covered,[], 'covered at '+width);
    }
    await click('[data-cam-id="port"]');
    await pl.waitForFunction(initial => document.querySelector('#cameraRig').style.transform !== initial, wide);
    assert.equal((await state()).activeCamId, road.activeCamId);
    // Emulate a pre-change save during a pinned 023.
    await dm.evaluate(() => {
      const key = 'ruosuen_e01_dm_presenter_v32';
      const saved = JSON.parse(localStorage.getItem(key));
      saved.activeCamId = saved.pinnedCamId;
      delete saved.pinnedCamId;
      localStorage.setItem(key, JSON.stringify(saved));
    });
    await dm.reload();
    await pl.locator('#stage[data-mode="blackout"]').waitFor({state:'attached'});
    await click('#btnBlackout');
    await still('023');
    assert.equal((await state()).pinnedCamId, 'port');
    assert.equal((await state()).activeCamId, 'wide');
    await click('#btnClearPin2');
    await still('005');
    assert.deepEqual(await state(), road);
    assert.deepEqual(errors, []);
    console.log('PASS: town previews preserve the session, cast, framing and music; only explicit travel records a visit');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
