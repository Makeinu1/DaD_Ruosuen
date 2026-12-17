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
    const dm = await context.newPage();
    const projector = await context.newPage();
    const errors = [];
    projector.on('pageerror', error => errors.push(error.message));
    projector.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    await Promise.all([dm.goto(base + '/dm.html'), projector.goto(base + '/projector.html')]);
    const response = await dm.request.get(base + '/api/assets');
    assert.equal(response.ok(), true);
    const { stills } = await response.json();
    assert.equal(Object.keys(stills).length, 30);
    assert.ok(stills['E01-ST-012v-r01.webp']); // The cave-transition exception to the A2 stills.
    assert.ok(stills['E01-ST-tower-flower-sketch-r01.webp']);
    for (const [name, src] of Object.entries(stills)) {
      const mediaId = name.replace(/(?:-(?:moon-right|buds|single|cluster|moon-edge))?-r01\.webp$/, '').replace(/-draft\.webp$/, '');
      await dm.evaluate(payload => {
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
    }
    assert.deepEqual(errors, []);
    console.log('PASS: all 30 approved projector stills load and reveal at 480×270 without movement');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
