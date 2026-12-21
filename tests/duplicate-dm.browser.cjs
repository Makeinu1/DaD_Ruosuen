// Start session-console/serve.py on loopback; run with Chromium and Playwright.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const stateKey = 'ruosuen_e01_dm_presenter_v32';
const projectionKey = 'ruosuen_e01_projector_state_v1';

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    ignoreDefaultArgs: ['--disable-back-forward-cache'],
  });
  try {
    for (const storageOnly of [false, true]) {
      const context = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: 'reduce' });
      try {
        if (storageOnly) await context.addInitScript(() => { window.BroadcastChannel = undefined; });
        const open = async (name = 'dm') => {
          const page = await context.newPage();
          await page.goto(base + '/' + name + '.html');
          return page;
        };
        const all = (page,key=stateKey) => page.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
        const hp = page => page.locator('.hp-txt').innerText();
        const ready = page => page.locator('#cockpitShell:not([inert])').waitFor();
        const cave = page => page.locator('.img-layer.visible[src*="ST-007v-"]').waitFor();
        const dark = page => page.locator('#stage[data-mode="blackout"]').waitFor({ state: 'attached' });
        const blocked = async page => {
          const notice = page.locator('#dmTabNotice');
          await notice.waitFor({ timeout: 5500 });
          assert.match(await notice.innerText(), /別のDM画面/);
          assert.equal(await page.locator('#cockpitShell').isVisible(), false);
          assert.equal(await page.locator('#btnBlackout').isVisible(), false);
        };

        const dm = await open();
        assert.equal(await dm.evaluate(() => Boolean(navigator.locks?.request)),true,'Run on loopback');
        await ready(dm);
        const [projector] = await Promise.all([dm.waitForEvent('popup'), dm.locator('#btnLaunchProj').click()]);
        await dm.locator('#btnLaunchAudio').click();
        await dm.locator('[data-jump-chap="cave"]').click();
        await dm.locator('[data-cave-tab="combat"]').first().click();
        await dm.locator('[data-dmg="5"]').click();
        await dm.locator('.journal > summary').click();
        await dm.locator('#fiction').fill('20:49');
        assert.match(await hp(dm), /HP 80 \/ 85/);
        await cave(projector);
        const saved = await all(dm);
        assert.equal(saved.minutes, 20 * 60 + 49);
        const visible = await all(projector, projectionKey);

        const other = await open();
        await blocked(other);
        await other.keyboard.press('b');
        await other.keyboard.press('ArrowRight');
        assert.deepEqual(await all(other), saved);
        assert.deepEqual(await all(projector,projectionKey), visible);
        await cave(projector);
        await dm.locator('[data-dmg="10"]').click();
        assert.match(await hp(dm), /HP 70 \/ 85/);
        assert.equal((await all(other)).wolfHistory.length,2);
        const secondProjector = await open('projector'); // More than one audience window is still allowed.
        await cave(secondProjector);

        await dm.reload();
        await ready(dm);
        await dark(projector);
        assert.match(await hp(dm), /HP 70 \/ 85/);
        assert.equal((await all(dm)).minutes,saved.minutes);
        await dm.locator('#btnBlackout').click();
        await cave(projector);
        await cave(secondProjector);
        // Navigating away releases writer ownership; a previously blocked page needs a deliberate retry.
        await dm.goto(base + '/field-guide.html');
        await blocked(other);
        await other.getByRole('link', { name: 'この画面を再読み込み' }).click();
        await ready(other);
        await dark(projector);
        assert.match(await hp(other), /HP 70 \/ 85/);
        assert.equal((await all(other)).wolfHistory.length,2);
        await other.locator('#btnBlackout').click();
        await cave(projector);
        const newer = await all(other);
        await dm.goBack();
        await blocked(dm);
        assert.deepEqual(await all(other),newer);
        await cave(projector);

        await other.close();
        await blocked(dm);
        await dm.getByRole('link', { name: 'この画面を再読み込み' }).click();
        await ready(dm);
        await dark(projector);
        assert.match(await hp(dm), /HP 70 \/ 85/);
        assert.equal((await all(dm)).wolfHistory.length,2);
        console.log('PASS single DM lock, duplicate no-write/no-projection, reload, navigation/close handoff, two projectors: ' + (storageOnly ? 'Storage' : 'BroadcastChannel'));
      } finally {
        await context.close();
      }
    }
    const fallback = await browser.newContext();
    try {
      await fallback.addInitScript(() => { Object.defineProperty(navigator, 'locks', { value: undefined }); });
      const dm = await fallback.newPage();
      await dm.goto(base + '/dm.html');
      assert.match(await dm.locator('#dmTabNotice').innerText(), /二重起動.*確認できません/);
      const [pl] = await Promise.all([dm.waitForEvent('popup'), dm.locator('#btnLaunchProj').click()]);
      await dm.locator('[data-jump-chap="cave"]').click();
      await pl.locator('.img-layer.visible[src*="ST-007v-"]').waitFor();
      console.log('PASS unsupported lock API still permits a single DM plus projector with warning');
    } finally {
      await fallback.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
