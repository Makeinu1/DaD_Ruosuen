const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    // This page reads screenshots; it never modifies either DM or audience DOM.
    const inspector = await browser.newPage();
    for (const [branch, dmSize, projectorSize, forcedColors, storageFallback] of [
      ['A', { width: 1024, height: 600 }, { width: 854, height: 480 }, 'none', false],
      ['B', { width: 854, height: 480 }, { width: 1280, height: 720 }, 'active', true],
    ]) {
      const context = await browser.newContext({ viewport: dmSize, reducedMotion: 'reduce', forcedColors });
      const offsite = [], errors = [];
      try {
        await context.route('**/*', route => {
          if (new URL(route.request().url()).origin === base) return route.continue();
          offsite.push(route.request().url());
          return route.abort();
        });
        // This case exercises the browser's storage compatibility path.
        if (storageFallback) await context.addInitScript("delete globalThis.BroadcastChannel");
        context.on('page', pg => pg.on('pageerror', e => errors.push(e.message)));
        const dm = await context.newPage();
        dm.setDefaultTimeout(10000);
        await dm.goto(base + '/dm.html');
        const click = s => dm.locator(s).first().click();
        const pick = (key, val) => click('[data-' + key + '="' + val + '"]');
        const state = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
        async function open(selector) {
          const [pl] = await Promise.all([dm.waitForEvent('popup'), click(selector)]);
          await pl.setViewportSize(projectorSize);
          pl.setDefaultTimeout(10000);
          await dm.bringToFront();
          return pl;
        }
        let pl = await open('#btnLaunchProj');
        async function still(id) {
          await pl.locator('.img-layer.visible[src*="ST-' + id + '-"]').waitFor();
        }
        async function black() {
          await pl.locator('#stage[data-mode="blackout"]').waitFor({state:'attached'});
          const data = (await pl.screenshot({animations:'disabled', scale:'css'})).toString('base64');
          const noLight = await inspector.evaluate(async b => {
            const img = new Image();
            img.src = 'data:image/png;base64,' + b;
            await img.decode();
            const c = document.createElement('canvas');
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            const ctx = c.getContext('2d');
            ctx.drawImage(img,0,0);
            const {data} = ctx.getImageData(0,0,c.width,c.height);
            for (let i=0;i<data.length;i+=4) if (data[i] || data[i+1] || data[i+2]) return false;
            return true;
          }, data);
          assert.ok(noLight, 'audience frames must be black during the external handoff');
        }
        await pick('jump-chap','lake');
        await still('010');
        await pick('shot','013');
        await still('013');
        await pick('jump-chap','whale');
        await still('013');
        await click('#whaleSeatNotes summary');
        const memo = '#whaleSeatNotes [data-seat="2"] [data-whale-note="seen"]';
        await dm.locator(memo).fill('Q24検証・描写の一部のみ');
        await pick('beat-select','1');
        await pick('whale-link', branch);
        await pick('beat-next','2');
        await click('#btnVlcBlack');
        await black();
        assert.equal((await state()).projectionHold,true);
        await pl.close();
        await dm.reload();
        await dm.locator('#stopFilm').waitFor();
        await click('#btnSetup');
        pl = await open('#btnOpenProjector');
        await black();
        assert.equal((await state()).projectionHold,true);
        assert.equal(await pl.getByText('Q24検証・描写の一部のみ').count(),0);
        await click('#stopFilm');
        await still('013');
        assert.equal((await state()).projectionHold,false);
        assert.equal((await state()).whaleSeatNotes[2].seen, 'Q24検証・描写の一部のみ');
        assert.equal((await state()).witness,false);
        await pick('beat-select','2');
        await click('#btnVlcBlack');
        await black();
        if (branch === 'A') {
          await click('#afterFilm');
          await still('010');
        } else {
          await click('#afterFilmOral');
          await pl.locator('#stage[data-mode="portraits"]').waitFor({state:'attached'});
          assert.equal(await pl.locator('.img-layer.visible').count(),0);
        }
        assert.equal((await state()).witness,false);
        assert.equal((await state()).settleWhale,0);
        assert.deepEqual(offsite,[]);
        assert.deepEqual(errors,[]);
        console.log('PASS Q24 offline projection hold/reconnect/restore', branch, dmSize, projectorSize, forcedColors, storageFallback);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
