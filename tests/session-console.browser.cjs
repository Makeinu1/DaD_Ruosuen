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
  await projector.waitForSelector('#livingCanvas:visible');
  await projector.waitForFunction(() => document.querySelector('#stillPlane').getAnimations()[0]?.startTime != null);
  const animationStart = () => projector.locator('#stillPlane').evaluate(el => el.getAnimations()[0]?.startTime);
  const start = await animationStart();
  await dm.evaluate(() => {
    const channel = new BroadcastChannel('ruosuen-e01-projector');
    channel.postMessage({type: 'set-state', payload: JSON.parse(localStorage.getItem('ruosuen_e01_projector_state_v1'))});
    channel.close();
  });
  await projector.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await animationStart(), start);

  await projector.evaluate(() => {
    const gl = document.querySelector('#livingCanvas').getContext('webgl2');
    if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL error before context loss');
    window.restorePaintingContext = gl.getExtension('WEBGL_lose_context');
    window.restorePaintingContext.loseContext();
  });
  await projector.waitForSelector('#livingFallback:visible');
  await projector.evaluate(() => window.restorePaintingContext.restoreContext());
  await projector.waitForSelector('#livingCanvas:visible');
  assert.equal(await projector.locator('#livingFallback').isVisible(), false);
  assert.equal(await projector.evaluate(() => document.querySelector('#livingCanvas').getContext('webgl2').getError()), 0);
}

async function checkLake(dm) {
  // Both lake narration and emergency blackout project black. Only narration has sound.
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
    console.log('PASS: blackout during image load, duplicate state, WebGL loss/recovery, lake/whale and VLC');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
