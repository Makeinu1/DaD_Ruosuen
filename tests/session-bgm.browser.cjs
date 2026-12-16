// Run against session-console/serve.py with Playwright.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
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
    const results = await page.evaluate(async () => {
      const { BgmEngine } = await import('/assets/audio.js');
      const assets = await (await fetch('/api/assets')).json();
      const engine = new BgmEngine({crossfadeSec:0.15});
      engine.configure({}, assets.bgm, assets.bgmLoops);
      engine.unlock();
      await engine.context.resume();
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

      await engine.context.suspend();
      const delayed = ambience.playManual('lake');
      ambience.stopAll();
      ambience.update(lake);
      await delayed;
      if (ambience.scene?.manualUntil) throw Error('VLC revived a delayed whale');
      await engine.context.close();
      return results;
    });
    console.log(results);
    for (const [id,period] of Object.entries(periods)) {
      assert.ok(Math.abs(results[id].seconds-period)<0.0001,id);
      assert.ok(results[id].step<0.02,id);
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
