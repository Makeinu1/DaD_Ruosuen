// Run against session-console/serve.py with Playwright.
// Verifies Issue #281 (L5-b): 4-stem phase lock & loop sync, [D] melody carving,
// Giant Wolf HP<=50% bar-quantized S4 tension fade-in, 《不屈の吐き出し》 60ms break + sfxBus SE,
// and seamless stereo fallback when stems are unavailable.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const repoRoot = path.resolve(__dirname, '..');
const mixDir = path.join(repoRoot, 'dm/music/table-mix');

function sha256(fp) {
  return crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex');
}

(async () => {
  // 1. Verify all 6 approved stereo masters are untouched and all 12 stems match manifest & QA ceilings.
  const mix = JSON.parse(fs.readFileSync(path.join(mixDir, 'mix.json'), 'utf8'));
  const stemsManifest = JSON.parse(fs.readFileSync(path.join(mixDir, 'stems-manifest.json'), 'utf8'));
  const epData = JSON.parse(fs.readFileSync(path.join(repoRoot, 'dm/episode-01/session-console/data/episode01-data.json'), 'utf8'));

  for (const [id, info] of Object.entries(mix)) {
    const mp3 = path.join(mixDir, `${id}.mp3`);
    assert.equal(sha256(mp3), info.sha256, `Approved stereo master modified: ${id}.mp3`);
  }

  const stemTracks = ['plaza', 'underfield', 'duel'];
  assert.deepEqual(Object.keys(stemsManifest.tracks).sort(), [...stemTracks].sort());
  for (const id of stemTracks) {
    const t = stemsManifest.tracks[id];
    assert.equal(t.sourceMasterSha256, mix[id].sha256, `${id} master hash mismatch`);
    assert.equal(t.loopStartFrame, mix[id].loopStartFrame, `${id} loopStartFrame mismatch`);
    assert.equal(t.loopEndFrame, mix[id].loopEndFrame, `${id} loopEndFrame mismatch`);
    assert.ok(t.bpm > 0 && t.beatsPerBar > 0 && t.barDurationSec > 0, `${id} invalid bar metadata`);
    assert.ok(Math.abs(t.qa.sum3Lufs - mix[id].lufs) <= 0.25, `${id} sum3 LUFS drift: ${t.qa.sum3Lufs} vs ${mix[id].lufs}`);
    assert.ok(t.qa.sum3TruePeak <= -1.5, `${id} sum3 True Peak > -1.5 dBTP`);
    assert.ok(t.qa.sum4TruePeak <= -1.5, `${id} sum4 True Peak > -1.5 dBTP`);
    assert.ok(t.qa.speechBandCarveDb <= -10.0, `${id} speech band carve too weak: ${t.qa.speechBandCarveDb}`);
    for (const sname of ['s1_pad', 's2_pulse', 's3_melody', 's4_tension']) {
      const s = t.stems[sname];
      const fp = path.join(mixDir, s.file);
      assert.equal(fs.statSync(fp).size, s.bytes, `${id}/${sname} byte mismatch`);
      assert.equal(sha256(fp), s.sha256, `${id}/${sname} sha256 mismatch`);
      assert.ok(s.truePeak <= -1.5, `${id}/${sname} peak > -1.5 dBTP`);
    }
  }
  assert.ok(stemsManifest.tracks.duel.qa.s4LowTensionDeltaDb >= 2.0, 'duel S4 must add palpable low tension');
  assert.ok(stemsManifest.tracks.duel.qa.sum4TensionDeltaLu >= 1.0, 'duel S4 must raise integrated loudness >= 1 LU');

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required']
  });
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(base + '/dm.html');
    await page.waitForSelector('#bgmSelect option[value=duel]', { state: 'attached' });

    // 2. Unit/engine verification in real Chromium AudioContext: phase lock, loop sync,
    //    cache hits, [D] melody carving, bar-quantized S4 tension, 60ms break, and stereo fallback.
    const engineReport = await page.evaluate(async (tracksMeta) => {
      const { BgmEngine, STEM_IDS, MELODY_CARVE_CONFIG } = await import('/assets/audio.js');
      const { AmbienceEngine } = await import('/assets/ambience.js');
      const assets = await (await fetch('/api/assets')).json();

      if (!assets.bgmStems || Object.keys(assets.bgmStems).length !== 3) {
        throw new Error('Missing bgmStems from /api/assets');
      }

      const stemFetches = {};
      const origFetch = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (url.includes('/media/bgm-stems/')) {
          const key = url.split('/media/bgm-stems/')[1].split('?')[0];
          stemFetches[key] = (stemFetches[key] || 0) + 1;
        }
        return origFetch(input, init);
      };

      const engine = new BgmEngine({ crossfadeSec: 0.15, duckRampMs: 120 });
      engine.configure(tracksMeta, assets.bgm, assets.bgmLoops, assets.bgmStems);
      engine.unlock();

      // Instrument BufferSourceNode.start to verify simultaneous phase-locked start timestamps
      const origCreateBS = engine.context.createBufferSource.bind(engine.context);
      let batchStarts = [];
      engine.context.createBufferSource = () => {
        const node = origCreateBS();
        const origStart = node.start.bind(node);
        node.start = (when, ...rest) => {
          batchStarts.push({ node, when });
          return origStart(when, ...rest);
        };
        return node;
      };

      const phaseReport = {};
      for (const cue of ['plaza', 'underfield', 'duel']) {
        batchStarts = [];
        await engine.transitionTo(cue);
        if (engine.currentTrackId !== cue || !engine.activeSlot?.isStemSlot) {
          throw new Error(`${cue} did not start in 4-stem mode`);
        }
        if (batchStarts.length !== 4) {
          throw new Error(`${cue} expected 4 BufferSourceNodes, got ${batchStarts.length}`);
        }
        const startTimes = new Set(batchStarts.map(x => x.when));
        if (startTimes.size !== 1) {
          throw new Error(`${cue} stems did not start simultaneously: ${JSON.stringify([...startTimes])}`);
        }
        const lengths = new Set(batchStarts.map(x => x.node.buffer.length));
        if (lengths.size !== 1) {
          throw new Error(`${cue} decoded stem lengths diverged: ${JSON.stringify([...lengths])}`);
        }
        const loopStarts = new Set(batchStarts.map(x => x.node.loopStart));
        const loopEnds = new Set(batchStarts.map(x => x.node.loopEnd));
        if (loopStarts.size !== 1 || loopEnds.size !== 1 || !batchStarts.every(x => x.node.loop)) {
          throw new Error(`${cue} loop sync mismatch`);
        }
        const b1 = engine.activeSlot.sources.s1_pad.buffer;
        const b2 = engine.activeSlot.sources.s2_pulse.buffer;
        const b3 = engine.activeSlot.sources.s3_melody.buffer;
        const rate = b1.sampleRate;
        const a = Math.round(engine.activeSlot.loopStart * rate);
        const b = Math.round(engine.activeSlot.loopEnd * rate);
        let sum3Step = 0;
        for (let ch = 0; ch < 2; ch++) {
          const x1 = b1.getChannelData(ch), x2 = b2.getChannelData(ch), x3 = b3.getChannelData(ch);
          sum3Step = Math.max(sum3Step, Math.abs((x1[b - 1] + x2[b - 1] + x3[b - 1]) - (x1[a] + x2[a] + x3[a])));
        }
        phaseReport[cue] = {
          frames: [...lengths][0],
          loopSec: +(engine.activeSlot.loopEnd - engine.activeSlot.loopStart).toFixed(4),
          sum3Step: +sum3Step.toFixed(5),
          barDurationSec: engine.activeSlot.barDurationSec
        };
      }

      // Verify zero HTTP refetches on repeat transitions (cache hit across all 4 stems)
      const beforeCacheCheck = { ...stemFetches };
      await engine.transitionTo('plaza');
      await engine.transitionTo('duel');
      if (JSON.stringify(stemFetches) !== JSON.stringify(beforeCacheCheck)) {
        throw new Error('Stem bufferCache missed on repeat switch');
      }

      // Verify [D] Melody Carving without rAF (S3 carved ~0.05 while S1+S2 remain warm ~0.56-0.62)
      const origRaf = window.requestAnimationFrame;
      window.requestAnimationFrame = () => { throw new Error('rAF must not be used for stem ramps'); };
      let carvedSnapshot, restoredSnapshot, tensionSched, afterBreakGain, stereoMode;
      try {
        await engine.transitionTo('plaza');
        engine.toggleDucking();
        await new Promise(r => setTimeout(r, 220));
        carvedSnapshot = engine.getStemState().stemGains;

        engine.toggleDucking();
        await new Promise(r => setTimeout(r, 220));
        restoredSnapshot = engine.getStemState().stemGains;

        // Verify duel S4 starts at 0, then bar-quantized S4 fade-in schedules at getNextBarTime()
        await engine.transitionTo('duel');
        const initialS4 = engine.getStemState().stemGains.s4_tension;
        if (Math.abs(initialS4) > 0.001) {
          throw new Error('duel S4 must start muted at 0, got ' + initialS4);
        }
        const beforeReq = engine.context.currentTime;
        tensionSched = engine.setTension(1, { trackId: 'duel', quantize: true, fadeSec: 0.35 });
        if (!tensionSched || !tensionSched.quantized) {
          throw new Error('duel S4 tension was not bar-quantized');
        }
        const waitDelta = tensionSched.scheduledAt - beforeReq;
        if (!(waitDelta > 0.01 && waitDelta <= 1.55)) {
          throw new Error('duel S4 bar schedule out of bounds: ' + waitDelta);
        }

        // Verify 60ms all-stem break drops breakGain to 0 cleanly
        engine.triggerBreak({ dropSec: 0.06 });
        await new Promise(r => setTimeout(r, 120));
        afterBreakGain = engine.getStemState().breakGain;

        engine.clearBreak({ restoreSec: 0.1 });
        await new Promise(r => setTimeout(r, 160));
        const restoredBreak = engine.getStemState().breakGain;
        if (restoredBreak < 0.95) {
          throw new Error('clearBreak did not restore breakGain: ' + restoredBreak);
        }

        // Verify waltz/theme/dungeon remain in stereo mode
        await engine.transitionTo('dungeon');
        stereoMode = engine.getStemState().mode;
      } finally {
        window.requestAnimationFrame = origRaf;
      }

      // Offline 48kHz audit of manastone SE on independent sfxBus
      const rate = 48000;
      async function renderSfx(mixOverrides, durSec = 3.0) {
        const off = new OfflineAudioContext(1, Math.round(rate * durSec), rate);
        Object.defineProperty(off, 'state', { get: () => 'running' });
        const room = new AmbienceEngine();
        room.attach(off);
        room.update({ presetId: 'E01-ST-009v', enabled: false, volume: 0.35, muted: false, ducked: true, blackout: false, ...mixOverrides });
        room.playEffect('manastone');
        return (await off.startRendering()).getChannelData(0);
      }
      function calcRms(buf, s0, s1) {
        const sl = buf.subarray(Math.round(s0 * rate), Math.round(s1 * rate));
        let sum = 0;
        for (let i = 0; i < sl.length; i++) sum += sl[i] * sl[i];
        return Math.sqrt(sum / sl.length);
      }
      async function bandRms(samples, lo, hi) {
        const off = new OfflineAudioContext(1, samples.length, rate);
        const b = off.createBuffer(1, samples.length, rate);
        b.getChannelData(0).set(samples);
        const src = off.createBufferSource(); src.buffer = b;
        const hp = off.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = lo;
        const lp = off.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = hi;
        src.connect(hp).connect(lp).connect(off.destination);
        src.start(0);
        const out = (await off.startRendering()).getChannelData(0);
        return calcRms(out, 0, samples.length / rate);
      }
      const roll = await renderSfx({});
      let rollPeak = 0;
      for (let i = 0; i < roll.length; i++) rollPeak = Math.max(rollPeak, Math.abs(roll[i]));
      const rollMuted = await renderSfx({ muted: true }, 1.5);
      const rollBlackout = await renderSfx({ blackout: true }, 1.5);
      const sfxAudit = {
        rms: +calcRms(roll, 0, 2.3).toFixed(5),
        mid250_1500: +(await bandRms(roll.subarray(0, Math.round(2.3 * rate)), 250, 1500)).toFixed(5),
        peak: +rollPeak.toFixed(4),
        tail: +calcRms(roll, 2.6, 3.0).toFixed(6),
        mutedRms: +calcRms(rollMuted, 0, 1.5).toFixed(6),
        blackoutRms: +calcRms(rollBlackout, 0, 1.5).toFixed(6)
      };

      window.fetch = origFetch;
      await engine.context.close();
      return {
        phaseReport,
        carvedSnapshot,
        restoredSnapshot,
        expectedCarve: MELODY_CARVE_CONFIG,
        tensionSched,
        afterBreakGain,
        stereoMode,
        sfxAudit
      };
    }, epData.bgmTracks);

    console.log('Engine 4-stem report:', JSON.stringify(engineReport));

    for (const [id, expectedSec] of Object.entries({ plaza: 115.37, underfield: 98.57, duel: 115.5 })) {
      assert.ok(Math.abs(engineReport.phaseReport[id].loopSec - expectedSec) < 0.001, `${id} loopSec`);
      assert.ok(engineReport.phaseReport[id].sum3Step < 0.02, `${id} sum3Step`);
    }
    assert.ok(engineReport.carvedSnapshot.s3_melody <= 0.08, 'S3 melody must carve down <= 0.08');
    assert.ok(engineReport.carvedSnapshot.s1_pad >= 0.55 && engineReport.carvedSnapshot.s1_pad <= 0.68, 'S1 pad must stay warm');
    assert.ok(engineReport.carvedSnapshot.s2_pulse >= 0.50 && engineReport.carvedSnapshot.s2_pulse <= 0.65, 'S2 pulse must stay warm');
    assert.ok(engineReport.restoredSnapshot.s3_melody >= 0.96, 'S3 melody must restore to 1.0');
    assert.ok(engineReport.afterBreakGain <= 0.02, '60ms break must drop breakGain to ~0');
    assert.equal(engineReport.stereoMode, 'stereo', 'dungeon must play in stereo mode');
    assert.ok(engineReport.sfxAudit.rms > 0.005, 'manastone must be audible on sfxBus');
    assert.ok(engineReport.sfxAudit.mid250_1500 > 0.003, 'manastone must have 250-1500Hz presence');
    assert.ok(engineReport.sfxAudit.peak < 0.85, 'manastone peak must stay safe');
    assert.equal(engineReport.sfxAudit.tail, 0, 'manastone must end in exact digital silence');
    assert.equal(engineReport.sfxAudit.mutedRms, 0, 'manastone must mute with [M]');
    assert.equal(engineReport.sfxAudit.blackoutRms, 0, 'manastone must silence on [B]');

    // 3. End-to-end live DM console verification: ZERO extra mixer UI, real wolf HP<=50% S4 fade-in,
    //    heal reset, 《不屈の吐き出し》 instant break + sfxBus SE, and Undo restoration.
    await page.locator('#btnLaunchAudio').click();
    await page.locator('[data-jump-chap="cave"]').click();
    await page.locator('[data-cave-tab="combat"]').first().click();

    // Confirm ZERO extra mixer controls inside #bgmStrip (only select + badge + btnDuck + btnMute)
    const bgmStripControls = await page.locator('#bgmStrip button, #bgmStrip input').count();
    assert.equal(bgmStripControls, 2, 'Zero extra DM mixer buttons allowed in #bgmStrip');

    await page.selectOption('#bgmSelect', 'duel');
    await page.waitForFunction(() =>
      document.querySelector('#bgmSelect').value === 'duel' &&
      document.querySelector('#bgmStatusBadge').textContent === '再生'
    );

    const duelInit = await page.evaluate(() => window.__ruosuenAudio.bgm.getStemState());
    assert.equal(duelInit.mode, '4stem');
    assert.equal(duelInit.tension, 0);
    assert.equal(duelInit.broken, false);

    // Toggle [D] on live DM console and verify melody carving on live duel
    await page.locator('#btnDuck').click();
    await page.waitForTimeout(420);
    const liveCarved = await page.evaluate(() => window.__ruosuenAudio.bgm.getStemState().stemGains);
    assert.ok(liveCarved.s3_melody <= 0.08 && liveCarved.s1_pad >= 0.55, 'Live [D] must carve S3 while keeping S1 warm');
    await page.locator('#btnDuck').click();
    await page.waitForTimeout(420);

    // Deal 26 damage (HP 52 -> 26, exactly 50%) -> triggers bar-quantized S4 fade-in!
    await page.locator('#wolfDmgInput').fill('26');
    await page.locator('#btnWolfApplyDmg').click();
    const bloodiedState = await page.evaluate(() => window.__ruosuenAudio.bgm.getStemState());
    assert.equal(bloodiedState.tension, 1, 'Wolf HP<=50% must arm S4 tension=1');
    assert.equal(bloodiedState.lastTensionSchedule?.quantized, true, 'Wolf HP<=50% S4 fade-in must be bar-quantized');

    // Heal back to >50% (HP 26 -> 31) -> S4 fades back out cleanly
    await page.locator('[data-dmg="-5"]').click();
    await page.waitForTimeout(950);
    const healedState = await page.evaluate(() => window.__ruosuenAudio.bgm.getStemState());
    assert.equal(healedState.tension, 0, 'Healing wolf >50% must clear S4 tension');
    assert.ok(healedState.stemGains.s4_tension <= 0.05, 'S4 gain must fade back to 0 when HP > 50%');

    // Trigger 《不屈の吐き出し》 via lethal damage (31 dmg -> HP 1, AC 16)
    // Verify instant 60ms all-stem break + manastone fired on sfxBus!
    await page.locator('#wolfDmgInput').fill('31');
    await page.locator('#btnWolfApplyDmg').click();
    const spitImmediate = await page.evaluate(() => ({
      broken: window.__ruosuenAudio.bgm.broken,
      sfxActiveCount: window.__ruosuenAudio.ambience.playing.size
    }));
    assert.equal(spitImmediate.broken, true, 'Spit-out must activate all-stem break');
    assert.ok(spitImmediate.sfxActiveCount > 0, 'Spit-out must fire manastone SE on sfxBus');
    await page.waitForTimeout(120);
    const spitSettled = await page.evaluate(() => window.__ruosuenAudio.bgm.getStemState());
    assert.ok(spitSettled.breakGain <= 0.02, 'All-stem break must reach ~0 within 120ms');

    // Undo spit-out -> break clears and music restores cleanly
    await page.locator('#btnWolfUndo').click();
    await page.waitForTimeout(550);
    const undoneState = await page.evaluate(() => window.__ruosuenAudio.bgm.getStemState());
    assert.equal(undoneState.broken, false, 'Undo must clear break state');
    assert.ok(undoneState.breakGain >= 0.95, 'Undo must restore breakGain');

    // 4. Safe Fallback verification: intercept a stem with 404 and confirm seamless stereo fallback!
    const fbPage = await context.newPage();
    const fbErrors = [];
    fbPage.on('pageerror', e => fbErrors.push(e.message));
    await fbPage.route('**/media/bgm-stems/plaza/s3_melody.mp3', route => route.fulfill({ status: 404, body: 'missing' }));
    await fbPage.goto(base + '/dm.html');
    const fallbackResult = await fbPage.evaluate(async (tracksMeta) => {
      const { BgmEngine } = await import('/assets/audio.js');
      const assets = await (await fetch('/api/assets')).json();
      const eng = new BgmEngine({ crossfadeSec: 0.15 });
      eng.configure(tracksMeta, assets.bgm, assets.bgmLoops, assets.bgmStems);
      eng.unlock();
      await eng.transitionTo('plaza');
      const state = eng.getStemState();
      await eng.context.close();
      return state;
    }, epData.bgmTracks);
    assert.equal(fallbackResult.trackId, 'plaza', 'Fallback must still play plaza');
    assert.equal(fallbackResult.mode, 'stereo', 'Missing stem must seamlessly fall back to stereo');
    assert.deepEqual(fbErrors, [], 'Fallback must not throw page errors');

    assert.deepEqual(errors, [], 'DM page must have zero page/console errors');
    console.log('PASS: 4-stem phase lock, [D] melody carving, wolf HP<=50% bar-quantized S4, spit-out 60ms break + sfxBus SE, and stereo fallback');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
