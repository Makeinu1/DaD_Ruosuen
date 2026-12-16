// Start session-console/serve.py. Check actual projector pixels, not just its mode.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  });
  try {
    const pixels = await browser.newPage(); // Separate from both the DM and audience windows.
    for (const forcedColors of ['none', 'active']) {
      const context = await browser.newContext({
        viewport: { width: 1024, height: 600 }, reducedMotion: 'reduce',
        colorScheme: 'light', forcedColors,
      });
      try {
        const dm = await context.newPage();
        dm.setDefaultTimeout(8000);
        const click = s => dm.locator(s).first().click();
        const choose = (key, val) => click(`[data-${key}="${val}"]`);
        const jump = id => choose('jump-chap', id);
        await dm.goto(base + '/dm.html');
        const [pl] = await Promise.all([dm.waitForEvent('popup'), click('#btnLaunchProj')]);
        const mode = id => pl.locator(`#stage[data-mode="${id}"]`).waitFor({ state: 'attached' });
        const still = id => pl.locator(`.img-layer.visible[src*="ST-${id}-"]`).waitFor();
        const black = async label => {
          await mode('blackout');
          const data = (await pl.screenshot({ animations: 'disabled', scale: 'css' })).toString('base64');
          const wrong = await pixels.evaluate(async encoded => {
            const img = new Image();
            img.src = 'data:image/png;base64,' + encoded;
            await img.decode();
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
            for (let i = 0; i < data.length; i += 4) {
              if (data[i] || data[i+1] || data[i+2]) return [...data.subarray(i,i+3)];
            }
            return null;
          }, data);
          assert.equal(wrong, null, forcedColors + '/' + label + ' has non-black RGB ' + wrong);
        };
        await click('#btnLaunchAudio');
        for (const branch of ['C', 'D']) {
          await jump('lake');
          await choose('shot','013');
          await still('013');
          await jump('whale');
          await choose('beat-select', '1');
          await choose('whale-link', branch);
          await choose('beat-select', '2');
          await click('#skipFilm');
          await still('013');
          assert.match(await dm.locator('.beat-card.active').innerText(), /自由行動/);
          await choose('beat-select','1');
          await dm.waitForTimeout(400); // Keep same anti-double-tap interval as the console.
          await click('#btnNext');
          await click('#cancelRoute');
          await still('013');
          await dm.waitForTimeout(400);
          await click('#btnNext');
          await click('#confirmReturn');
          await still('006');
          await choose('beat-select','2');
          await choose('shot','016');
          await still('016');
          await choose('beat-cast','2');
          await pl.locator('#portraitLayer [data-id="bell"][data-position="right"]').waitFor();
          await dm.waitForTimeout(400);
          await click('#btnNext');
          await choose('route','skip');
          assert.match(await dm.locator('#workspace').innerText(), /工房での面会なし/);
          assert.equal(await dm.locator('[data-movie],#btnVlcBlack,#stopFilm').count(),0);
          assert.doesNotMatch(await pl.locator('body').innerText(), /工房|精算|Fin/);
          await black(branch + ' declined workshop');
          await dm.reload();
          await black(branch + ' reload');
        }
        // Contrast is unchanged in still / study modes. Projection controls remain on DM only.
        await jump('town');
        await choose('beat-select','2');
        await choose('jump-cue-id','garland_tower');
        await still('021');
        await dm.getByRole('button', { name: '標本・採集記録を映す' }).click();
        await mode('tower-study');
        const view = pl.frameLocator('#towerStudyFrame');
        await view.getByRole('heading', { name: '採集記録' }).waitFor();
        const contrastIsActive = await view.locator('body').evaluate(el => matchMedia('(forced-colors: active)').matches && getComputedStyle(el).forcedColorAdjust === 'auto');
        assert.equal(contrastIsActive,forcedColors === 'active');
        await click('#btnBlackout');
        await black('emergency curtain from tower study');
        assert.equal(await pl.locator('#towerStudyFrame:visible').count(),0);
        console.log('PASS blackout RGB pixels, C and D without a workshop, reload, normal still and tower: ' + forcedColors);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
