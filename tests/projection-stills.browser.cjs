// With session-console/serve.py running, verify the entire approved projector still set.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
  });
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 480, height: 270 } });
    const sender = await context.newPage(); // Avoid a live DM startup blackout competing with this test sender.
    const projector = await context.newPage();
    const errors = [];
    projector.on('pageerror', error => errors.push(error.message));
    projector.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    const [response] = await Promise.all([sender.goto(base + '/api/assets'), projector.goto(base + '/projector.html')]);
    assert.equal(response.ok(), true);
    const { stills } = await response.json();
    assert.equal(Object.keys(stills).length, 31);
    assert.ok(stills["E01-ST-030-r01.webp"]);
    assert.notEqual(stills["E01-ST-030-r01.webp"], stills["E01-ST-001-r01.webp"]);
    assert.ok(stills['E01-ST-012v-r01.webp']); // The cave-transition exception to the A2 stills.
    assert.ok(stills['E01-ST-tower-flower-sketch-r01.webp']);
    for (const [name, src] of Object.entries(stills)) {
      const mediaId = name.replace(/(?:-(?:moon-right|buds|single|cluster|moon-edge))?-r01\.webp$/, '').replace(/-draft\.webp$/, '');
      await sender.evaluate(payload => {
        const channel = new BroadcastChannel('ruosuen-e01-projector');
        channel.postMessage({ type: 'set-state', payload });
        channel.close();
      }, { mode: 'image', src, mediaId, motion: false, art: {}, portraits: [] });
      await projector.waitForFunction(expected => {
        const visible = document.querySelectorAll('.img-layer.visible');
        return visible.length === 1 && visible[0].naturalWidth > 0 &&
          visible[0].getAttribute('src') === expected &&
          document.querySelector('#stage').dataset.mode === 'image';
      }, src, { timeout: 7000 });
      if (mediaId === "E01-ST-030") {
        const size = await projector.locator(".img-layer.visible").evaluate(img => [img.naturalWidth, img.naturalHeight]);
        assert.deepEqual(size, [1672, 941]);
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS: all 31 approved projector stills load and reveal at 480×270 without movement');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
