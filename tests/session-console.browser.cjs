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
  assert.equal(await projector.locator('#stage').getAttribute('data-mode'), 'blackout');
  assert.match(await dm.locator('#toast').textContent(), /投影復帰/);
  await dm.keyboard.press('b');
  await projector.locator('.img-layer.visible[src*="ST-003"]').waitFor();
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

async function checkRecovery(browser, storageOnly) {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  ctx.setDefaultTimeout(8000);
  if (storageOnly) await ctx.addInitScript(() => { window.BroadcastChannel = undefined; });
  const errors = [];
  ctx.on('page', page => page.on('pageerror', e => errors.push(e.message)));
  const dm = await ctx.newPage();
  await dm.goto(base + '/dm.html');
  const [view] = await Promise.all([dm.waitForEvent('popup'), dm.click('#btnLaunchProj')]);
  const state = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
  const still = id => view.locator(`.img-layer.visible[src*="ST-${id}"]`).waitFor();
  const black = async () => {
    await view.locator('#stage[data-mode="blackout"]').waitFor({state: 'attached'});
    assert.equal(await view.locator('.img-layer.visible, .visible#webappFrame, #portraitLayer img').count(), 0);
  };
  await dm.waitForFunction(() => document.querySelector('#projConnBadge').textContent === '接続中');
  await dm.click('#btnLaunchAudio');
  await dm.waitForFunction(() => performance.now() > 350); // launch debounce
  await dm.click('#btnLaunchStart');
  await view.locator('#webappFrame.visible').waitFor();
  await dm.keyboard.press('b');
  await black();
  await dm.waitForTimeout(400); // exercise the title guard, not the advance debounce
  await dm.keyboard.press('Space');
  assert.equal(await dm.locator('#btnNext').isDisabled(), true);
  await black();
  await dm.keyboard.press('b');
  await dm.click('[data-jump-chap="lake"]');
  await still('010');

  // Only the PL window fails. The DM preview and connection are both healthy.
  let attempts = 0;
  await view.route('**/E01-ST-013-*.webp', route => ++attempts === 1 ? route.abort() : route.continue());
  const shot = '[data-shot="013"]';
  await dm.click(shot);
  const warning = dm.locator('#projectionError');
  await warning.waitFor();
  assert.match(await warning.innerText(), /013.*読み込めません/);
  assert.equal(await dm.locator('#projConnBadge').textContent(), '接続中');
  assert.equal(await view.locator('.img-layer.visible, #portraitLayer img').count(), 0);
  const requestId = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_projector_state_v1).imageRequest);
  const failed = await requestId();
  const before = await state();
  await dm.click(storageOnly ? '#btnRetryImage' : shot);
  await still('013');
  await warning.waitFor({state: 'hidden'});
  assert.equal(attempts, 2);
  assert.ok(await requestId() > failed);
  assert.deepEqual(await state(), before);

  await dm.selectOption('#bgmSelect', 'waltz');
  await dm.waitForFunction(() => document.querySelector('#bgmStatusBadge').textContent === '再生');
  await dm.click('#btnSetup');
  await dm.focus('#bgmVolume');
  await dm.keyboard.down('b');
  await dm.keyboard.down('b'); // key repeat in a setup input must not release blackout
  await dm.keyboard.up('b');
  await black();
  await dm.click('#btnSetup');
  for (const chapter of ['town', 'whale']) {
    await dm.click(`[data-jump-chap="${chapter}"]`);
    assert.match(await dm.locator('#toast').innerText(), /投影復帰/);
    assert.equal((await state()).cueIndex, before.cueIndex);
    assert.equal(await dm.locator('#bgmStatusBadge').textContent(), '無音');
    await black();
  }
  await view.reload();
  await black();
  await dm.click('#btnBlackout');
  await still('013');
  assert.equal(await dm.locator('#bgmSelect').inputValue(), 'silent');
  assert.deepEqual(errors, []);
  console.log('PASS: PL 013 failure + retry, title and chapter blackout, sound, reconnect / ' +
    (storageOnly ? 'storage events' : 'BroadcastChannel'));
  await ctx.close();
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
    await checkRecovery(browser, false);
    await checkRecovery(browser, true);
    assert.deepEqual(errors, []);
    console.log('PASS: blackout during image load, pinned A2 and duplicate state, optional WebGL fallback, lake/whale and VLC');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
