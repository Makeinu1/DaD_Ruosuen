// Live DM + audience, both without and with BroadcastChannel. No session seeding.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    for (const storage of [false, true]) {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: 'reduce' });
      if (storage) await ctx.addInitScript(() => Object.defineProperty(window, 'BroadcastChannel', { value: undefined, configurable: true }));
      const dm = await ctx.newPage();
      dm.setDefaultTimeout(10000);
      await dm.goto(base + '/dm.html');
      const click = s => dm.locator(s).first().click();
      const pick = (a, b) => click('[data-' + a + '="' + b + '"]');
      const [pl] = await Promise.all([dm.waitForEvent('popup'), click('#btnLaunchProj')]);
      await pl.setViewportSize({ width: 854, height: 480 });
      await pick('jump-chap', 'lake');
      await pick('shot', '013');
      await pick('jump-chap', 'whale');
      const plate = pl.locator('.img-layer.visible[src*="ST-013"]');
      await plate.waitFor();
      const p = () => dm.evaluate(() => localStorage.ruosuen_e01_projector_state_v1);
      const s = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
      const sheet = dm.locator('#whaleSeatNotes');
      assert.equal(await sheet.locator('input').count(), 12);
      assert.equal(await sheet.evaluate(el => el.open), false);
      await click('#whaleSeatNotes summary');
      const field = (id, type) => sheet.locator('fieldset[data-seat="' + id + '"] [data-whale-note="' + type + '"]');
      const before = await s(), projection = await p();
      await field(0, 'intent').fill('紙の比較◆DM専用');
      await field(1, 'effect').fill('集中中 <次のターン>');
      await field(2, 'seen').fill('退避先の水音だけ');
      await field(3, 'intent').fill('花を守る');
      assert.equal(await p(), projection);
      const state = await s();
      assert.deepEqual(state.whaleSeatNotes.map(x => [x.intent, x.effect, x.seen]), [
        ['紙の比較◆DM専用', '', ''],
        ['', '集中中 <次のターン>', ''],
        ['', '', '退避先の水音だけ'],
        ['花を守る', '', ''],
      ]);
      for (const k of ['cueIndex', 'beatIndex', 'witness', 'settleWhale', 'minutes', 'elapsed', 'flower', 'whaleLink']) {
        assert.equal(state[k], before[k], k);
      }
      assert.equal(await pl.locator('#whaleSeatNotes').count(), 0);
      assert.ok(!(await p()).includes('◆DM専用'));

      await click('#btnTimerGo');
      await dm.waitForFunction(() => document.querySelector('#whaleTimerReadout').textContent !== '20s');
      if (storage) {
        await field(1, 'effect').focus();
        await dm.waitForFunction(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32).timerSec === 0, {}, { timeout: 26000 });
        assert.equal((await s()).beatIndex, 0);
        assert.equal(await field(1, 'effect').evaluate(el => document.activeElement === el), true);
      } else {
        await dm.locator('#qaSearch').fill('鯨');
        const paused = (await s()).timerSec;
        await dm.waitForTimeout(1100);
        assert.equal((await s()).timerSec, paused);
        await dm.locator('#qaSearch').press('Escape');
      }
      assert.equal(await p(), projection);
      await dm.reload();
      await sheet.waitFor({ state: 'attached' });
      if (!(await sheet.evaluate(el => el.open))) await click('#whaleSeatNotes summary');
      assert.equal(await field(1, 'effect').inputValue(), '集中中 <次のターン>');
      assert.equal(await field(3, 'intent').inputValue(), '花を守る');
      await click('#btnBlackout');
      await plate.waitFor();
      await pick('beat-next', '1');
      await pick('whale-link', 'D');
      await pick('beat-next', '2');
      assert.equal(await dm.locator('#btnVlcBlack').count(), 0);
      await click('#skipFilm');
      await plate.waitFor();
      const final = await s();
      assert.equal(final.whaleLink, 'D');
      assert.equal(final.witness, before.witness);
      assert.equal(final.settleWhale, before.settleWhale);
      assert.equal(final.whaleSeatNotes[2].seen, '退避先の水音だけ');
      assert.ok(!(await p()).includes('◆DM専用'));
      await ctx.close();
      console.log('PASS whale notes ' + (storage ? 'Storage / live 20s' : 'BroadcastChannel / Q&A pause') + '; unchanged audience, optional D, save and restore');
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
