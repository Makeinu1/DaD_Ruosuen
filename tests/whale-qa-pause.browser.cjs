// With the local console running: node tests/whale-qa-pause.browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const context = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: 'reduce' });
    context.setDefaultTimeout(12000);
    const errors = [];
    context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const dm = await context.newPage();
    await dm.goto(base + '/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'), dm.click('#btnLaunchProj')]);
    await pl.setViewportSize({ width: 854, height: 480 });
    await dm.click('[data-jump-chap=whale]');
    const lake = pl.locator('.img-layer.visible[src*="ST-010-"]');
    await lake.waitFor();
    const saved = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
    const go = dm.locator('#btnTimerGo'), input = dm.locator('#qaSearch');
    const waitTick = t => dm.waitForFunction(t => document.getElementById('whaleTimerReadout').innerText !== t + 's', t);
    const start = await saved();
    await go.click();
    await input.click();
    await waitTick(20); // focus alone is not a question
    const cdp = await context.newCDPSession(dm);
    const compose = text => cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
    await compose('く');
    const stopped = await saved();
    assert.ok(stopped.timerSec > 0 && stopped.timerSec < 20);
    assert.match(await go.innerText(), /再開/);
    assert.equal((await saved()).qaQuery, start.qaQuery);
    await compose('くじら');
    await dm.waitForTimeout(1250);
    assert.equal((await saved()).timerSec, stopped.timerSec);
    assert.equal((await saved()).qaQuery, start.qaQuery);
    assert.equal(await dm.evaluate(() => document.activeElement.id), 'qaSearch');
    await cdp.send('Input.insertText', { text: '鯨' });
    await cdp.detach();
    assert.equal((await saved()).qaQuery, '鯨');
    await input.press('Escape');
    assert.equal(await input.inputValue(), '');
    await dm.waitForTimeout(1250);
    assert.equal((await saved()).timerSec, stopped.timerSec);
    await go.click();
    await waitTick(stopped.timerSec);
    await input.fill('薬');
    const plain = await saved();
    assert.ok(plain.timerSec < stopped.timerSec && plain.timerSec > 0);
    assert.equal(plain.qaQuery, '薬');
    await dm.click('#btnClearSearch');
    await dm.waitForTimeout(1250);
    assert.equal((await saved()).timerSec, plain.timerSec);
    await go.click();
    await dm.waitForFunction(() => document.getElementById('whaleTimerReadout').textContent === '0s', null, { timeout: 35000 });
    const end = await saved();
    assert.equal(end.cueIndex, start.cueIndex);
    assert.equal(end.beatIndex, start.beatIndex);
    assert.equal(end.whaleLink, start.whaleLink);
    assert.equal(end.timerSec, 0);
    assert.ok(await lake.isVisible());
    assert.deepEqual(errors, []);
    console.log('PASS: focus, composing, commit, Escape, resume, plain, clear, no forced outcome at 0s; ST-010');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
