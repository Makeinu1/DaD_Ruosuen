// Run against session-console/serve.py. Playwright is a development dependency.
// Optional: set RUOSUEN_LAKE_SCREENSHOTS=<dir> to save full-window 1280x720 QA stills.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const shotDir = process.env.RUOSUEN_LAKE_SCREENSHOTS || '';

async function waitFrames(page, count = 4) {
  await page.evaluate(n => new Promise(resolve => {
    let i = 0;
    const step = () => (++i >= n ? resolve() : requestAnimationFrame(step));
    requestAnimationFrame(step);
  }), count);
}

// Measure region stats from a full-window screenshot PNG using an offscreen page canvas.
async function analyzeRegion(helperPage, pngBuffer, rect) {
  const b64 = pngBuffer.toString('base64');
  return helperPage.evaluate(async ({ b64, rect }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const x0 = Math.round(rect.x * c.width);
    const y0 = Math.round(rect.y * c.height);
    const w = Math.max(1, Math.round(rect.w * c.width));
    const h = Math.max(1, Math.round(rect.h * c.height));
    const { data } = ctx.getImageData(x0, y0, w, h);
    let sumL = 0, sumR = 0, sumG = 0, sumB = 0, brightCount = 0;
    const pixels = w * h;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sumL += l; sumR += r; sumG += g; sumB += b;
      if (l > 225) brightCount++;
    }
    return {
      width: c.width,
      height: c.height,
      meanL: sumL / pixels,
      meanR: sumR / pixels,
      meanG: sumG / pixels,
      meanB: sumB / pixels,
      brightFrac: brightCount / pixels,
    };
  }, { b64, rect });
}

async function diffRegion(helperPage, pngA, pngB, rect) {
  return helperPage.evaluate(async ({ a, b, rect }) => {
    async function load(src) {
      const img = new Image();
      img.src = 'data:image/png;base64,' + src;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      return { c, ctx };
    }
    const A = await load(a), B = await load(b);
    const x0 = Math.round(rect.x * A.c.width);
    const y0 = Math.round(rect.y * A.c.height);
    const w = Math.max(1, Math.round(rect.w * A.c.width));
    const h = Math.max(1, Math.round(rect.h * A.c.height));
    const dA = A.ctx.getImageData(x0, y0, w, h).data;
    const dB = B.ctx.getImageData(x0, y0, w, h).data;
    let sumDiff = 0, changed = 0, maxDiff = 0;
    const n = w * h;
    for (let i = 0; i < dA.length; i += 4) {
      const d = Math.max(
        Math.abs(dA[i] - dB[i]),
        Math.abs(dA[i + 1] - dB[i + 1]),
        Math.abs(dA[i + 2] - dB[i + 2])
      );
      sumDiff += d;
      if (d > maxDiff) maxDiff = d;
      if (d > 4) changed++;
    }
    return { meanDiff: sumDiff / n, changedFrac: changed / n, maxDiff };
  }, { a: pngA.toString('base64'), b: pngB.toString('base64'), rect });
}

async function saveShot(page, name) {
  if (!shotDir) return null;
  fs.mkdirSync(shotDir, { recursive: true });
  const fp = path.join(shotDir, name);
  const buf = await page.screenshot({ path: fp, scale: 'css' });
  return buf;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--enable-unsafe-swiftshader']
  });
  try {
    const helper = await browser.newPage();

    // =========================================================================
    // 1. Main WebGL2 Living Lake Suite (ripples, bloom, anomaly, A10 hook, 015 afterglow, blackout, context loss)
    // =========================================================================
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      reducedMotion: 'no-preference'
    });
    context.setDefaultTimeout(12000);
    const errors = [];
    context.on('page', page => {
      page.on('pageerror', err => errors.push('pageerror: ' + err.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
    });

    const dm = await context.newPage();
    await dm.goto(base + '/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'), dm.click('#btnLaunchProj')]);
    await pl.setViewportSize({ width: 1280, height: 720 });
    await dm.waitForFunction(() => document.querySelector('#projConnBadge').textContent === '接続中');

    const lakeState = () => pl.evaluate(() => window.RuosuenLivingLake.getState());
    const stillVisible = id => pl.locator(`.img-layer.visible[src*="ST-${id}-"]`).waitFor();
    const glError = () => pl.locator('#livingCanvas').evaluate(c => {
      const gl = c.getContext('webgl2');
      return gl ? gl.getError() : -1;
    });

    // --- 1A. Water ripples & moonlight caustics on 010 / 010b / 012 / 013 ---
    await dm.click('[data-jump-chap="lake"]');
    await stillVisible('010');
    await waitFrames(pl, 8);

    const st010 = await lakeState();
    assert.equal(st010.active, true, '010 living lake active');
    assert.equal(st010.isLake, true, '010 recognized as lake');
    assert.equal(st010.renderer, 'webgl2', '010 uses WebGL2 renderer');
    assert.equal(st010.rafActive, true, '010 RAF active');
    assert.equal(await pl.locator('#livingCanvas').isVisible(), true);
    assert.equal(await pl.locator('#livingFallback').isVisible(), false);
    assert.equal(await glError(), 0, '010 zero WebGL2 errors');

    // Frame pacing / RAF stability check
    const framesBefore = st010.frameCount;
    await pl.waitForTimeout(450);
    const st010Later = await lakeState();
    assert.ok(st010Later.frameCount >= framesBefore + 6,
      `RAF should advance smoothly (${framesBefore} -> ${st010Later.frameCount})`);

    // Water-only animation check on 010: water moves across time, upper rocks remain untouched.
    const shot010A = await pl.screenshot({ scale: 'css' });
    await pl.waitForTimeout(750);
    const shot010B = await saveShot(pl, '01-living-lake-010-ripples.png') || await pl.screenshot({ scale: 'css' });
    const waterMotion010 = await diffRegion(helper, shot010A, shot010B, { x: 0.35, y: 0.72, w: 0.35, h: 0.20 });
    const upperRockDiff010 = await diffRegion(helper, shot010A, shot010B, { x: 0.04, y: 0.12, w: 0.28, h: 0.25 });
    assert.ok(waterMotion010.maxDiff >= 4 && waterMotion010.changedFrac > 0.005,
      `010 water should animate subtly (maxDiff=${waterMotion010.maxDiff}, frac=${waterMotion010.changedFrac})`);
    assert.equal(upperRockDiff010.maxDiff, 0,
      `010 cavern cliffs outside water must remain untouched (maxDiff=${upperRockDiff010.maxDiff})`);

    // 010b (moonlight shifted right)
    await dm.click('[data-shot="010b"]');
    await stillVisible('010b');
    await waitFrames(pl, 6);
    const st010b = await lakeState();
    assert.equal(st010b.mediaId, 'E01-ST-010b');
    assert.equal(st010b.renderer, 'webgl2');
    assert.equal(await glError(), 0);

    // --- 1B. 012 -> 012b -> 013 localized silver glow & real-time organic bloom ---
    await dm.click('[data-shot="012"]');
    await stillVisible('012');
    await pl.waitForTimeout(520);
    // Wait for E01-ST-013-change-mask.png to finish loading
    await pl.waitForFunction(() => window.RuosuenLivingLake.getState().hasBloomMask === true);
    const shot012 = await pl.screenshot({ scale: 'css' });
    const room012 = await analyzeRegion(helper, shot012, { x: 0.05, y: 0.25, w: 0.30, h: 0.35 });

    // 012b: localized silver moonlight edge touching bud
    await dm.click('[data-shot="012b"]');
    await stillVisible('012b');
    await waitFrames(pl, 6);
    const st012b = await lakeState();
    assert.equal(st012b.mediaId, 'E01-ST-012b');
    assert.equal(st012b.renderer, 'webgl2');
    assert.equal(await glError(), 0);

    // Return to 012 (wait for 012b -> 012 opacity settle), then click 013 (1 click on existing control!)
    await dm.click('[data-shot="012"]');
    await stillVisible('012');
    await pl.waitForTimeout(520);
    await dm.click('[data-shot="013"]');
    await stillVisible('013');
    await waitFrames(pl, 3);

    const stBloomStart = await lakeState();
    assert.equal(stBloomStart.mediaId, 'E01-ST-013');
    assert.equal(stBloomStart.bloomActive, true, '012 -> 013 triggers real-time organic bloom automatically');
    assert.equal(stBloomStart.hasBloomMask, true, 'E01-ST-013-change-mask.png loaded');

    // Pin deterministic mid-bloom frame (progress = 0.48) to inspect localized silver light + unfurling petals
    await pl.evaluate(() => window.RuosuenLivingLake._setClockOffsetForTest({ bloomProgress: 0.48 }));
    await waitFrames(pl, 3);
    const shotBloomMid = await saveShot(pl, '02-moonstone-bloom-012-013.png') || await pl.screenshot({ scale: 'css' });

    const roomBloomMid = await analyzeRegion(helper, shotBloomMid, { x: 0.05, y: 0.25, w: 0.30, h: 0.35 });
    const budDiffMid = await diffRegion(helper, shot012, shotBloomMid, { x: 0.48, y: 0.32, w: 0.22, h: 0.32 });
    const roomDiffMid = await diffRegion(helper, shot012, shotBloomMid, { x: 0.05, y: 0.32, w: 0.28, h: 0.30 });

    assert.ok(Math.abs(roomBloomMid.meanL - room012.meanL) < 2.0,
      `Whole room must NOT brighten during bloom (012=${room012.meanL.toFixed(1)}, mid=${roomBloomMid.meanL.toFixed(1)})`);
    assert.ok(roomDiffMid.meanDiff < 1.5,
      `Left rock area outside bud must remain untouched during bloom (meanDiff=${roomDiffMid.meanDiff.toFixed(2)})`);
    assert.ok(budDiffMid.maxDiff > 25 && budDiffMid.changedFrac > 0.08,
      `Bud area should organically open with localized silver glow (maxDiff=${budDiffMid.maxDiff}, frac=${budDiffMid.changedFrac.toFixed(3)})`);

    // Finish bloom cleanly
    await pl.evaluate(() => window.RuosuenLivingLake._setClockOffsetForTest({ bloomProgress: 1.0 }));
    await waitFrames(pl, 3);
    assert.equal((await lakeState()).bloomActive, false, 'Bloom settles cleanly to approved 013');
    assert.equal(await glError(), 0);

    // --- 1C. 20s Anomaly: 24m submerged dark giant shadow + concentric ripples (NO white glow / NO snow!) ---
    // First test lake beat 4 ("水面の異変")
    await dm.click('[data-shot="010"]');
    await stillVisible('010');
    await pl.waitForTimeout(520);
    const calmWaterCenter = await analyzeRegion(helper, shot010B, { x: 0.32, y: 0.77, w: 0.28, h: 0.13 });

    await dm.locator('[data-beat-select="4"]').first().click();
    await pl.waitForFunction(() => window.RuosuenLivingLake.getState().anomalyMode === 1);
    assert.equal((await lakeState()).anomalyMode, 1, 'Lake beat 4 activates early water anomaly ripples');

    // Now jump to whale chapter & start existing 20s countdown (#btnTimerGo)
    await dm.click('[data-jump-chap="whale"]');
    await stillVisible('010');
    await pl.waitForFunction(() => window.RuosuenLivingLake.getState().anomalyMode === 2);
    await dm.click('#btnTimerGo');
    await waitFrames(pl, 4);
    // Advance anomaly glide to mid-approach (0.62) so the 24m submerged dark shadow sits squarely across mid-lake
    await pl.evaluate(() => window.RuosuenLivingLake._setClockOffsetForTest({ anomalyProgress: 0.62 }));
    await waitFrames(pl, 4);
    const stAnom = await lakeState();
    assert.equal(stAnom.anomalyMode, 2);
    assert.ok(stAnom.anomalyProgress >= 0.55);

    const shotAnomaly = await saveShot(pl, '03-anomaly-24m-shadow-ripples.png') || await pl.screenshot({ scale: 'css' });
    // Audit VISUAL_BIBLE §6.4: shadow DARKENS water beneath surface; ZERO white luminescence / NO premature flower-snow!
    const anomWaterShadow = await analyzeRegion(helper, shotAnomaly, { x: 0.32, y: 0.77, w: 0.28, h: 0.13 });
    const anomUpperAir = await diffRegion(helper, shot010B, shotAnomaly, { x: 0.04, y: 0.12, w: 0.38, h: 0.35 });
    assert.ok(anomWaterShadow.meanL < calmWaterCenter.meanL - 4.0,
      `24m submerged shadow must darken water (calm=${calmWaterCenter.meanL.toFixed(1)}, anomaly=${anomWaterShadow.meanL.toFixed(1)})`);
    assert.ok(anomWaterShadow.brightFrac <= calmWaterCenter.brightFrac + 0.005,
      `VISUAL_BIBLE §6.4: anomaly must NOT add white luminescence (calmBright=${calmWaterCenter.brightFrac}, anomBright=${anomWaterShadow.brightFrac})`);
    assert.equal(anomUpperAir.maxDiff, 0,
      `VISUAL_BIBLE §6.4: ZERO premature flower-snow in the air above water (maxDiff=${anomUpperAir.maxDiff}, frac=${anomUpperAir.changedFrac})`);

    // Stop timer cleanly
    await dm.click('#btnTimerGo');

    // --- 1D. Seamless A10 Handoff Video Hook & Graceful Missing-Video Fallback ---
    const handoffRes = await pl.evaluate(() => {
      const vid = document.getElementById('filmVideo');
      return { exists: Boolean(vid), controls: Boolean(vid?.controls) };
    });
    assert.equal(handoffRes.exists, true);
    assert.equal(handoffRes.controls, false, 'A10 handoff video must NEVER show OS chrome/controls');

    // Missing local video must gracefully preserve the living lake with zero black flash
    await pl.evaluate(() => window.RuosuenLivingLake.playHandoffVideo('/media/missing-a10-test.mp4'));
    await pl.waitForFunction(() => window.RuosuenLivingLake.getState().videoHandoffPhase === 'idle');
    assert.equal((await lakeState()).active, true, 'Living lake survives missing A10 video cleanly');
    assert.equal((await lakeState()).rafActive, true, 'RAF resumes cleanly on missing A10 video');

    // Handoff dissolve lifecycle pauses RAF while playing and resumes on cancel
    await pl.evaluate(() => {
      window.RuosuenLivingLake.beginHandoff(200);
      window.RuosuenLivingLake.completeHandoff();
    });
    assert.equal((await lakeState()).rafActive, false, 'RAF pauses cleanly while A10 video is playing');
    await pl.evaluate(() => window.RuosuenLivingLake.cancelHandoff());
    await waitFrames(pl, 3);
    assert.equal((await lakeState()).rafActive, true, 'RAF resumes cleanly when handoff cancels');

    // --- 1E. Post-A10 Flower-Snow Afterglow (C11 -> 015, FL-01 v0.9!) ---
    await dm.click('[data-beat-select="1"]');
    await dm.click('[data-whale-link="A"]');
    await dm.click('[data-beat-select="2"]');
    await dm.click('#btnVlcBlack');
    await pl.locator('#stage[data-mode="blackout"]').waitFor({ state: 'attached' });
    assert.equal((await lakeState()).rafActive, false, 'RAF stops cleanly during VLC blackout');

    // Return to 015 ("湖畔へ 散布を確認・花びらが見える") -> triggers FL-01 v0.9 afterglow automatically!
    await dm.click('#afterFilmPetals');
    await stillVisible('015');
    await waitFrames(pl, 5);
    const st015 = await lakeState();
    assert.equal(st015.mediaId, 'E01-ST-015');
    assert.equal(st015.renderer, 'webgl2');
    assert.equal(st015.afterglowActive, true, 'Returning to 015 activates FL-01 v0.9 flower-snow afterglow');

    // Pin mid-afterglow frame (3.4s: units both mid-air AND landing with water ripples!)
    await pl.evaluate(() => window.RuosuenLivingLake._setClockOffsetForTest({ afterglowElapsed: 3.4 }));
    await waitFrames(pl, 4);
    const shot015Afterglow = await saveShot(pl, '04-afterglow-015-fl01-v09.png') || await pl.screenshot({ scale: 'css' });

    // Advance past 10.5s -> afterglow must decay cleanly into quiet stillness
    await pl.evaluate(() => window.RuosuenLivingLake._setClockOffsetForTest({ afterglowElapsed: 10.5 }));
    await waitFrames(pl, 4);
    assert.equal((await lakeState()).afterglowActive, false, '015 afterglow decays cleanly into stillness after 6-10s');
    const shot015Still = await pl.screenshot({ scale: 'css' });

    // Compare mid-afterglow vs settled stillness: petals/ripples clearly rendered mid-afterglow, frame stayed calm/dark
    const afterglowDiff = await diffRegion(helper, shot015Afterglow, shot015Still, { x: 0.15, y: 0.25, w: 0.70, h: 0.50 });
    const afterglowStats = await analyzeRegion(helper, shot015Afterglow, { x: 0.15, y: 0.25, w: 0.70, h: 0.50 });
    assert.ok(afterglowDiff.maxDiff > 35 && afterglowDiff.changedFrac > 0.002,
      `015 afterglow must render visible FL-01 v0.9 units and ripples (maxDiff=${afterglowDiff.maxDiff}, frac=${afterglowDiff.changedFrac.toFixed(4)})`);
    assert.ok(afterglowStats.brightFrac < 0.01,
      `FL-01 v0.9: petals are NON-luminous; only tiny seed cores faintly glow (brightFrac=${afterglowStats.brightFrac.toFixed(4)})`);
    assert.equal(await glError(), 0);

    // --- 1F. [B] Blackout instant safe fallback ---
    await dm.keyboard.press('b');
    await pl.locator('#stage[data-mode="blackout"]').waitFor({ state: 'attached' });
    assert.equal((await lakeState()).rafActive, false, '[B] blackout cancels RAF immediately');
    assert.equal(await pl.locator('#livingCanvas').isVisible(), false);
    const blackShot = await pl.screenshot({ scale: 'css' });
    const blackStats = await analyzeRegion(helper, blackShot, { x: 0, y: 0, w: 1, h: 1 });
    assert.equal(blackStats.meanL, 0, '[B] blackout frame must be pure black RGB(0,0,0)');

    // Restore from [B] blackout
    await dm.keyboard.press('b');
    await stillVisible('015');
    await waitFrames(pl, 4);
    assert.equal((await lakeState()).active, true);
    assert.equal((await lakeState()).rafActive, true);

    // --- 1G. WebGL2 context loss on lake -> instant untouched 2D still fallback, then recovery ---
    await dm.click('[data-shot="010"]');
    await stillVisible('010');
    await waitFrames(pl, 4);
    const lost = await pl.locator('#livingCanvas').evaluate(c => {
      const gl = c.getContext('webgl2');
      window.__lakeLoseExt = gl?.getExtension('WEBGL_lose_context');
      if (!window.__lakeLoseExt) return false;
      window.__lakeLoseExt.loseContext();
      return true;
    });
    assert.equal(lost, true, 'WEBGL_lose_context available');
    await pl.waitForFunction(() => window.RuosuenLivingLake.getState().renderer === 'none');
    assert.equal(await pl.locator('#livingCanvas').isVisible(), false, 'Lake WebGL2 loss hides GPU canvas');
    assert.equal(await pl.locator('#livingFallback').isVisible(), false, 'Lake falls back to untouched 2D still (no blurry 2D overlay)');
    assert.equal(await pl.locator('.img-layer.visible[src*="ST-010-"]').isVisible(), true, 'Approved 2D still stays visible');
    assert.equal((await lakeState()).rafActive, false, 'RAF stops cleanly on WebGL2 context loss');

    await pl.evaluate(() => window.__lakeLoseExt.restoreContext());
    await pl.waitForFunction(() => window.RuosuenLivingLake.getState().renderer === 'webgl2');
    assert.equal(await pl.locator('#livingCanvas').isVisible(), true, 'Lake WebGL2 recovers cleanly on restoreContext');
    assert.equal(await glError(), 0);

    // Clear expected 404 console error from our missing-video resilience probe
    const realErrors = errors.filter(e => !e.includes('404'));
    assert.deepEqual(realErrors, [], 'Zero runtime errors in main WebGL2 lake session');
    await context.close();

    // =========================================================================
    // 2. WebGL2 Unavailable Fallback (untouched 2D stills, zero errors)
    // =========================================================================
    const noGlCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' });
    noGlCtx.setDefaultTimeout(10000);
    await noGlCtx.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl2') return null;
        return orig.call(this, type, ...args);
      };
    });
    const noGlErrors = [];
    noGlCtx.on('page', p => {
      p.on('pageerror', e => noGlErrors.push(e.message));
      p.on('console', m => { if (m.type() === 'error') noGlErrors.push(m.text()); });
    });
    const dm2 = await noGlCtx.newPage();
    await dm2.goto(base + '/dm.html');
    const [pl2] = await Promise.all([dm2.waitForEvent('popup'), dm2.click('#btnLaunchProj')]);
    await dm2.waitForFunction(() => document.querySelector('#projConnBadge').textContent === '接続中');
    await dm2.click('[data-jump-chap="lake"]');
    await pl2.locator('.img-layer.visible[src*="ST-010-"]').waitFor();
    await waitFrames(pl2, 4);
    const stNoGl = await pl2.evaluate(() => window.RuosuenLivingLake.getState());
    assert.equal(stNoGl.renderer, 'none');
    assert.equal(stNoGl.rafActive, false);
    assert.equal(await pl2.locator('#livingCanvas').isVisible(), false);
    assert.equal(await pl2.locator('#livingFallback').isVisible(), false);
    assert.deepEqual(noGlErrors, [], 'Zero errors when WebGL2 unavailable');
    await noGlCtx.close();

    // =========================================================================
    // 3. prefers-reduced-motion: reduce Fallback (untouched 2D stills, zero RAF)
    // =========================================================================
    const rmCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    rmCtx.setDefaultTimeout(10000);
    const rmErrors = [];
    rmCtx.on('page', p => {
      p.on('pageerror', e => rmErrors.push(e.message));
      p.on('console', m => { if (m.type() === 'error') rmErrors.push(m.text()); });
    });
    const dm3 = await rmCtx.newPage();
    await dm3.goto(base + '/dm.html');
    const [pl3] = await Promise.all([dm3.waitForEvent('popup'), dm3.click('#btnLaunchProj')]);
    await dm3.waitForFunction(() => document.querySelector('#projConnBadge').textContent === '接続中');
    await dm3.click('[data-jump-chap="lake"]');
    await pl3.locator('.img-layer.visible[src*="ST-010-"]').waitFor();
    await dm3.click('[data-shot="013"]');
    await pl3.locator('.img-layer.visible[src*="ST-013-"]').waitFor();
    await waitFrames(pl3, 4);
    const stRm = await pl3.evaluate(() => window.RuosuenLivingLake.getState());
    assert.equal(stRm.active, false);
    assert.equal(stRm.rafActive, false);
    assert.equal(await pl3.locator('#livingCanvas').isVisible(), false);
    assert.deepEqual(rmErrors, [], 'Zero errors under prefers-reduced-motion: reduce');
    await rmCtx.close();

    console.log('PASS: living lake WebGL2 (010/010b/012/012b/013/015 ripples, localized bloom, 24m dark shadow, A10 handoff, FL-01 v0.9 afterglow, blackout/no-WebGL2/reduced-motion fallbacks)');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
