// Run against the local session console. Inputs stand in for physical D100 rolls.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { encounters } = require('../dm/episode-01/session-console/data/episode01-data.json');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    context.setDefaultTimeout(8000);
    const errors = [];
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    const dm = await context.newPage();
    await dm.goto(base + '/dm.html');
    const [screen] = await Promise.all([dm.waitForEvent('popup'), dm.locator('#btnLaunchProj').click()]);
    await dm.locator('[data-jump-chap="road"]').click();
    await screen.locator('.img-layer.visible[src*="ST-005-"]').waitFor();
    const input = dm.getByRole('textbox', { name: 'D100の出目' });
    const result = dm.locator('.d100-result');
    for (const section of ['A', 'B', 'C']) {
      await dm.locator('[data-rsec="' + section + '"]').click();
      assert.equal(await input.inputValue(), '');
      assert.equal(await result.count(), 0);
      for (let roll = 1; roll <= 100; roll++) {
        const {range, title, read, readExtra, resolution, ruling} = encounters[section].find(({lo, hi}) => lo <= roll && roll <= hi);
        await input.fill(String(roll));
        // Read the same render produced by the DM's input; don't feed the renderer or localStorage.
        assert.equal(await result.locator('.d100-result-title').textContent(), section + ' ' + range + '：' + title);
        assert.equal(await result.locator('.d100-result-read').textContent(), readExtra?.length ? readExtra[0] : read, section + roll);
        assert.equal(await result.locator('.d100-result-rule').textContent(), '裁定：' + ruling, section + roll);
      }
      const combatRoll = section === 'A' ? '34' : section === 'B' ? '1' : '18';
      await input.fill(combatRoll);
      const rare = result.locator('details').filter({hasText:'戦闘に進んだら'}).or(result.locator('.alert-banner'));
      assert.match(await rare.textContent(), section === 'A' ? /Bandit/ : section === 'B' ? /Rust Monster|ラスト・モンスター/ : /Stirge|スタージ/);
      await input.fill('100');
    }
    // Verify the one-roll guard separately from the exhaustive manual input cases.
    const choose = section => dm.locator('[data-rsec="' + section + '"]').click();
    const fallback = dm.locator('#btnRollRand');
    await choose('B');
    await input.fill('');
    assert.equal(await fallback.isEnabled(), true);
    await fallback.click();
    const rolled = Number(await input.inputValue());
    assert.ok(Number.isInteger(rolled) && rolled >= 1 && rolled <= 100);
    assert.equal(await fallback.isDisabled(), true);
    const corrected = rolled === 53 ? '54' : '53';
    await input.fill(corrected);
    assert.equal(await input.inputValue(), corrected);
    assert.match(await result.locator('.d100-result-title').textContent(), /傷ついた採集人/);
    assert.equal(await fallback.isDisabled(), true);
    for (const [section, value] of [['A', '100'], ['C', '100'], ['B', corrected]]) {
      await choose(section);
      assert.equal(await input.inputValue(), value);
    }
    assert.equal(await screen.locator('.img-layer.visible[src*="ST-005-"]').count(), 1);
    assert.doesNotMatch(await screen.locator('body').textContent(), /傷ついた採集人|D100の出目/);
    assert.deepEqual(errors, []);
    console.log('PASS: physical D100 input selects the correct title, scene and ruling for all 300 A/B/C outcomes; fallback locked, manual correction retained');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
