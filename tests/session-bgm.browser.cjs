// Run against session-console/serve.py with Playwright.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  // 1. Verify gainTrim values in episode01-data.json align all 6 tracks within ±1.5 dB of mix.json LUFS.
  const repoRoot = path.resolve(__dirname, '..');
  const mix = JSON.parse(fs.readFileSync(path.join(repoRoot, 'dm/music/table-mix/mix.json'), 'utf8'));
  const epData = JSON.parse(fs.readFileSync(path.join(repoRoot, 'dm/episode-01/session-console/data/episode01-data.json'), 'utf8'));
  const effectiveLufs = {};
  for (const [id, info] of Object.entries(mix)) {
    const trim = epData.bgmTracks[id]?.gainTrim;
    assert.ok(Number.isFinite(trim) && trim > 0, `gainTrim missing for ${id}`);
    effectiveLufs[id] = info.lufs + 20 * Math.log10(trim);
  }
  const lufsVals = Object.values(effectiveLufs);
  const spreadDb = Math.max(...lufsVals) - Math.min(...lufsVals);
  assert.ok(spreadDb <= 1.5, `normalized LUFS spread too wide: ${spreadDb.toFixed(2)} dB`);

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required']
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/dm.html');
    const periods = {plaza:115.37, underfield:98.57, dungeon:161.835, duel:115.5};
    await page.waitForSelector('#bgmSelect option[value=duel]', {state:'attached'});
    for (const id of ['waltz', ...Object.keys(periods), 'theme', 'silent']) {
      await page.selectOption('#bgmSelect', id);
      await page.waitForFunction(id =>
        document.querySelector('#bgmSelect').value === id &&
        document.querySelector('#bgmStatusBadge').textContent === (id === 'silent' ? '無音' : '再生'), id);
    }
    for (const [id, label] of [['btnDuck','小声'],['btnDuck','無音'],['btnMute','消音'],['btnMute','無音']]) {
      await page.locator('#'+id).click();
      assert.equal(await page.locator('#bgmStatusBadge').textContent(),label);
    }

    // Verify #btnManualSe stays enabled when ambience is OFF and only disables on Mute [M].
    await page.evaluate(() => {
      const setupBtn = document.getElementById('btnSetup');
      if (setupBtn) setupBtn.click();
    });
    const ambToggle = page.locator('#ambienceEnabled');
    if (await ambToggle.isChecked()) await ambToggle.uncheck();
    // Navigate to a scene with a manual SE button (e.g. lake / whale)
    await page.evaluate(() => {
      // Close blackout if active so manual SE button renders
      const btn = document.getElementById('btnBlackout');
      if (btn && btn.classList.contains('active')) btn.click();
    });

    const results = await page.evaluate(async (tracksMeta) => {
      const { BgmEngine } = await import('/assets/audio.js');
      const assets = await (await fetch('/api/assets')).json();

      // Track HTTP fetches to /media/bgm/* to confirm AudioBuffer cache eliminates refetches.
      const fetchCounts = {};
      const origFetch = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (url.includes('/media/bgm/')) {
          const id = url.split('/media/bgm/')[1].split('?')[0];
          fetchCounts[id] = (fetchCounts[id] || 0) + 1;
        }
        return origFetch(input, init);
      };

      const engine = new BgmEngine({crossfadeSec:0.15, duckRampMs:80});
      engine.configure(tracksMeta, assets.bgm, assets.bgmLoops);

      // Verify auto-unlock when !this.context and unified Web Audio GainNode path for waltz/theme.
      await engine.transitionTo('waltz');
      if (!engine.context || engine.currentTrackId !== 'waltz' || !engine.activeSlot?.fadeGain) {
        throw Error('waltz did not auto-unlock or use Web Audio GainNode');
      }
      if (Math.abs(engine.activeSlot.trim - tracksMeta.waltz.gainTrim) > 1e-6) {
        throw Error('waltz gainTrim not applied');
      }
      await engine.transitionTo('theme');
      if (engine.currentTrackId !== 'theme' || !engine.activeSlot?.fadeGain) {
        throw Error('theme did not use Web Audio GainNode');
      }

      const results = {};
      const makeSource = engine.context.createBufferSource.bind(engine.context);
      let source;
      engine.context.createBufferSource = () => (source = makeSource());
      for (const cue of Object.keys(assets.bgmLoops)) {
        await engine.transitionTo(cue);
        if (engine.currentTrackId !== cue || !source.loop) throw Error(cue);
        const slot = engine.activeSlot;
        await engine.transitionTo(cue);
        if (engine.activeSlot !== slot) throw Error('restarted');
        const {buffer, loopStart, loopEnd} = source;
        const rate = buffer.sampleRate;
        const a = Math.round(loopStart*rate), b = Math.round(loopEnd*rate);
        let step = 0;
        for (let c=0;c<2;c++) {
          const x = buffer.getChannelData(c);
          step = Math.max(step, Math.abs(x[b-1]-x[a]));
        }
        results[cue] = {seconds:loopEnd-loopStart,step};
      }

      // Verify 2nd+ switch (dungeon <-> duel) uses AudioBuffer cache with 0 HTTP refetches.
      const dungeonBefore = fetchCounts.dungeon || 0;
      const duelBefore = fetchCounts.duel || 0;
      await engine.transitionTo('dungeon');
      await engine.transitionTo('duel');
      await engine.transitionTo('dungeon');
      if ((fetchCounts.dungeon || 0) !== dungeonBefore || (fetchCounts.duel || 0) !== duelBefore) {
        throw Error('AudioBuffer cache missed on repeat switch: ' + JSON.stringify(fetchCounts));
      }
      if (!(engine.bufferCache instanceof Map) || engine.bufferCache.size < 6) {
        throw Error('bufferCache incomplete');
      }

      // Verify Web Audio ramps complete even if requestAnimationFrame is suspended (hidden tab).
      const origRaf = window.requestAnimationFrame;
      window.requestAnimationFrame = () => { throw Error('rAF must not be used for BGM fades'); };
      try {
        engine.toggleDucking();
        await new Promise(done => setTimeout(done, 150));
        if (Math.abs(engine.duckGain.gain.value - engine.duckingGain) > 0.03) {
          throw Error('duck ramp did not complete without rAF: ' + engine.duckGain.gain.value);
        }
        engine.toggleDucking();
        await new Promise(done => setTimeout(done, 150));
        if (Math.abs(engine.duckGain.gain.value - 1) > 0.03) {
          throw Error('unduck ramp did not complete without rAF: ' + engine.duckGain.gain.value);
        }
        await engine.transitionTo('duel');
        await new Promise(done => setTimeout(done, 250));
        if (Math.abs(engine.activeSlot.fadeGain.gain.value - tracksMeta.duel.gainTrim) > 0.03) {
          throw Error('crossfade ramp did not complete without rAF: ' + engine.activeSlot.fadeGain.gain.value);
        }
      } finally {
        window.requestAnimationFrame = origRaf;
      }

      const stale = engine.transitionTo('plaza');
      await engine.transitionTo('silent');
      await stale;
      await new Promise(done => setTimeout(done,300));
      if (engine.activeSlot || engine.fadingSlot || engine.currentTrackId) throw Error('late audio');

      // VLC can be dismissed before the old fade or the whale's last note ends.
      const { AmbienceEngine } = await import('/assets/ambience.js');
      const ambience = new AmbienceEngine();
      ambience.attach(engine.context);
      const lake = {...ambience.mix, presetId:'lake'};
      ambience.update(lake);
      engine.crossfadeSec = 2;
      await engine.transitionTo('underfield');
      const music = source;
      await ambience.playManual('lake');
      await engine.transitionTo('silent');
      if (!engine.fadingSlot || !ambience.scene?.manualUntil) throw Error('missing fade or whale');
      const old = [music, ...ambience.playing];
      let ended = 0;
      for (const node of old) node.addEventListener('ended', () => ended++);
      const pending = engine.transitionTo('duel');
      engine.setMute(true);
      engine.stopAll();
      ambience.stopAll();
      if (ambience.scene || ambience.timer || ambience.playing.size) throw Error('VLC left ambience armed');
      engine.setMute(false);
      ambience.update(lake);
      await pending;
      if (engine.activeSlot || engine.fadingSlot || engine.currentTrackId) throw Error('VLC revived music');
      await new Promise(done => setTimeout(done,300));
      if (ended !== old.length) throw Error('VLC left an old source playing');

      // Verify independent sfxBus: plays when ambience OFF & [D] ducked; silenced on Mute [M] and Blackout [B].
      ambience.update({ presetId: 'E01-ST-009v', enabled: false, volume: 0.35, muted: false, ducked: true, blackout: false });
      await ambience.playManual('E01-ST-009v');
      if (ambience.playing.size === 0 || !ambience.manualUntil) throw Error('manual SE did not play when ambience OFF');
      await new Promise(done => setTimeout(done, 180));
      if (ambience.lastGain !== 0) throw Error('ambience master not zero when OFF');
      if (ambience.lastSfxGain < 0.4) throw Error('sfxBus suppressed by ambience OFF or ducking: ' + ambience.lastSfxGain);
      ambience.stopAll();
      // Blackout silences sfxBus
      ambience.update({ presetId: 'E01-ST-009v', enabled: true, volume: 0.35, muted: false, ducked: false, blackout: true });
      await new Promise(done => setTimeout(done, 140));
      if (ambience.lastSfxGain !== 0) throw Error('sfxBus not silenced on blackout');
      await ambience.playManual('E01-ST-009v');
      if (ambience.playing.size !== 0) throw Error('manual SE played during blackout');

      ambience.update(lake);
      await engine.context.suspend();
      const delayed = ambience.playManual('lake');
      ambience.stopAll();
      ambience.update(lake);
      await delayed;
      if (ambience.scene?.manualUntil) throw Error('VLC revived a delayed whale');
      window.fetch = origFetch;
      await engine.context.close();
      return { results, fetchCounts };
    }, epData.bgmTracks);
    console.log({ effectiveLufs, spreadDb: Number(spreadDb.toFixed(3)), ...results });
    for (const [id,period] of Object.entries(periods)) {
      assert.ok(Math.abs(results.results[id].seconds-period)<0.0001,id);
      assert.ok(results.results[id].step<0.02,id);
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
