// Run against session-console/serve.py. Playwright is a development dependency.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

async function checkProjector(dm, projector) {
  const chapter = id => dm.locator(`[data-jump-chap="${id}"]`).click();
  // A late image decode must never reveal the lift after an emergency blackout.
  let resumeImage;
  const hold = new Promise(resolve => { resumeImage = resolve; });
  await projector.route('**/E01-ST-003-r01.webp', async route => {
    await hold;
    await route.continue();
  });
  const pending = projector.waitForRequest('**/E01-ST-003-r01.webp');
  await chapter('home');
  await pending;
  await dm.locator('#btnBlackout').click();
  await projector.waitForFunction(() => JSON.parse(localStorage.getItem('ruosuen_e01_projector_state_v1')).mode === 'blackout');
  const loaded = projector.waitForResponse('**/E01-ST-003-r01.webp');
  resumeImage();
  await (await loaded).finished();
  await projector.evaluate(async () => {
    const image = document.querySelector('img[src*="ST-003"]');
    await image.decode();
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
  assert.equal(await projector.locator('.img-layer.visible, .living-canvas:visible').count(), 0);

  await chapter('road');
  await dm.locator('.pin-drawer > summary').click();
  await dm.locator('[data-pin-media="E01-ST-023"]').click();
  const still = projector.locator('.img-layer.visible[src*="ST-023"]');
  await still.waitFor();
  // An approved A2 still is valid with or without an optional graphics renderer.
  await still.evaluate(image => { window.pinnedPainting = image; });
  await dm.evaluate(() => {
    const channel = new BroadcastChannel('ruosuen-e01-projector');
    channel.postMessage({type: 'set-state', payload: JSON.parse(localStorage.getItem('ruosuen_e01_projector_state_v1'))});
    channel.close();
  });
  await projector.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await still.evaluate(image => image === window.pinnedPainting), true);

  // WebGL loss/recovery applies when a GPU layer is present; otherwise require the
  // approved still to remain visible instead of requiring a legacy Canvas.
  const gpu = projector.locator('#livingCanvas');
  const canLose = await gpu.isVisible() && await gpu.evaluate(canvas => {
    const gl = canvas.getContext('webgl2');
    window.restorePaintingContext = gl?.getExtension('WEBGL_lose_context');
    if (!window.restorePaintingContext) return false;
    if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL error before context loss');
    window.restorePaintingContext.loseContext();
    return true;
  });
  if (canLose) {
    await projector.waitForSelector('#livingFallback:visible');
    await projector.evaluate(() => window.restorePaintingContext.restoreContext());
    await gpu.waitFor();
    assert.equal(await projector.locator('#livingFallback').isVisible(), false);
    assert.equal(await gpu.evaluate(canvas => canvas.getContext('webgl2').getError()), 0);
  }
  assert.equal(await still.isVisible(), true);
}

async function checkLake(dm) {
  // The live lake may carry narration sound. Emergency blackout and VLC must not.
  await dm.locator('[data-jump-chap="lake"]').click();
  const shot = dm.getByRole('button', { name: '🐋 鯨の低い遠鳴り' });
  await shot.click();
  await dm.keyboard.press('m');
  assert.equal(await shot.isDisabled(), true);
  await dm.keyboard.press('m');
  await dm.keyboard.press('b');
  assert.equal(await shot.count(), 0);
  await dm.keyboard.press('b');
  assert.equal(await shot.isEnabled(), true);
  await dm.locator('[data-jump-chap="whale"]').click();
  await dm.locator('[data-beat-select="2"]').click();
  await dm.locator('#btnVlcBlack').click();
  assert.equal(await shot.count(), 0);
  assert.equal(await dm.locator('#btnMute').evaluate(el => el.classList.contains('on')), true);
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--enable-unsafe-swiftshader']
  });
  try {
    const context = await browser.newContext({ reducedMotion: 'no-preference' });
    const errors = [];
    context.on('page', page => {
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    });
    const dm = await context.newPage();
    await dm.goto(base + '/dm.html');
    const popup = context.waitForEvent('page');
    await dm.locator('#btnLaunchProj').click();
    const projector = await popup;
    await dm.waitForFunction(() => document.querySelector('#projConnBadge').textContent === '接続中');
    await checkProjector(dm, projector);
    await checkLake(dm);
    assert.deepEqual(errors, []);
    console.log('PASS: blackout during image load, pinned A2 and duplicate state, optional WebGL fallback, lake/whale and VLC');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
