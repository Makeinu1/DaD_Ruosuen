const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const br = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    for (const [w, h, fallback] of [[1024, 600, false], [854, 480, true]]) {
      const ctx = await br.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
      if (fallback) await ctx.addInitScript(() => { window.BroadcastChannel = undefined; });
      const errors = [];
      ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
      const dm = await ctx.newPage();
      const click = s => dm.locator(s).first().click();
      const stage = '#stage';
      const frame = id => pl.locator('.img-layer.visible[src*="ST-' + id + '-"]').waitFor();
      await dm.goto(base + '/dm.html');
      const [pl] = await Promise.all([dm.waitForEvent('popup'), click('#btnLaunchProj')]);
      await pl.setViewportSize({ width: 854, height: 480 });
      await click('[data-jump-chap="cave"]');
      await frame('007v');
      const key = 'ruosuen_e01_dm_presenter_v32', sent = 'ruosuen_e01_projector_state_v1';
      const snapshot = () => dm.evaluate(([k, s]) => [localStorage.getItem(k), localStorage.getItem(s)], [key, sent]);
      const before = await snapshot();
      await click('#btnNext');
      await dm.locator('#destination[open]').waitFor();
      await frame('007v');
      assert.deepEqual(await snapshot(), before);
      assert.equal(await dm.locator('#cancelRoute').evaluate(el => el === document.activeElement), true);
      await dm.keyboard.press('Escape');
      await dm.locator('#destination').waitFor({ state: 'hidden' });
      assert.deepEqual(await snapshot(), before);
      await dm.waitForTimeout(410);
      await click('#btnNext');
      await dm.locator('#destination[open]').waitFor();
      await dm.keyboard.press('b');
      await pl.locator(stage + '[data-mode="blackout"]').waitFor({ state: 'attached' });
      await dm.keyboard.press('b');
      await frame('007v');
      await dm.waitForTimeout(410);
      await click('#btnNext');
      await click('#confirmCaveExit');
      await frame('010');
      assert.equal(await dm.evaluate(k => JSON.parse(localStorage.getItem(k)).wolfResult, key), '');
      await click('#btnPrev');
      await frame('007v');
      await click('[data-shot="012v"]');
      await frame('012v');
      await dm.waitForTimeout(410);
      await click('#btnNext');
      await frame('010');
      assert.equal(await dm.locator('#destination[open]').count(), 0);
      assert.deepEqual(errors, []);
      console.log('PASS cave exit ' + w + 'x' + h + ' ' + (fallback ? 'Storage' : 'Broadcast') + ': cancel and blackout never reveal 010; opt-in or explicit 012v advances; no forced wolf result');
      await ctx.close();
    }
  } finally {
    await br.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
