// Measure the application's digital output, not the room or the speaker's electronics.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
  try {
    const page = await browser.newPage();
    await page.goto(base + '/assets/opening-se.js');
    const result = await page.evaluate(async () => {
      const {AmbienceEngine} = await import('/assets/ambience.js');
      const {playOpeningWindSE} = await import('/assets/opening-se.js');
      const rate = 48000;
      async function render(setup, seconds = 3) {
        const ctx = new OfflineAudioContext(1, Math.round(rate * seconds), rate);
        // With hardware, attach() follows unlock; emulate that state before rendering.
        Object.defineProperty(ctx, 'state', {get: () => 'running'});
        setup(ctx);
        return (await ctx.startRendering()).getChannelData(0);
      }
      async function bandRms(samples, lowHz, highHz) {
        const ctx = new OfflineAudioContext(1, samples.length, rate);
        const buf = ctx.createBuffer(1, samples.length, rate);
        buf.getChannelData(0).set(samples);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = lowHz;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = highHz;
        src.connect(hp).connect(lp).connect(ctx.destination);
        src.start(0);
        const out = (await ctx.startRendering()).getChannelData(0);
        return Math.sqrt(out.reduce((s, x) => s + x * x, 0) / out.length);
      }
      function rms(data, start=0, end=3) {
        const window = data.subarray(Math.round(start*rate), Math.round(end*rate));
        return Math.sqrt(window.reduce((sum,sample) => sum + sample*sample, 0) / window.length);
      }
      function peak(data) {
        let m = 0;
        for (let i = 0; i < data.length; i++) {
          const a = Math.abs(data[i]);
          if (a > m) m = a;
        }
        return m;
      }
      const idle = {};
      for (const id of ['E01-ST-001','E01-ST-002','E01-ST-003','E01-ST-008','lake']) {
        const samples = await render(ctx => {
          const room = new AmbienceEngine();room.attach(ctx);
          room.update({presetId:id,enabled:true,volume:0.35,muted:false,ducked:false});
          // The first occasional cue occurs after this three-second window.
          clearTimeout(room.timer);
        });
        idle[id] = rms(samples, 1.5, 3);
      }
      // Verify manual important SE (horn/growl/whale) play via independent sfxBus when ambience is OFF & ducked,
      // carry clear 250-1500Hz presence for small tabletop speakers, stay below safe peak ceiling, and end silently.
      const sfx = {};
      for (const [presetId, key, durSec] of [
        ['E01-ST-023', 'horn', 6.0],
        ['E01-ST-009v', 'growl', 3.5],
        ['lake', 'whale', 6.5]
      ]) {
        const samples = await render(ctx => {
          const room = new AmbienceEngine();
          room.attach(ctx);
          room.update({presetId, enabled: false, volume: 0.35, muted: false, ducked: true, blackout: false});
          room.playManual(presetId);
        }, durSec);
        sfx[key] = {
          rms: rms(samples, 0, durSec - 0.5),
          mid250_1500: await bandRms(samples.subarray(0, Math.round((durSec - 0.5) * rate)), 250, 1500),
          peak: peak(samples),
          tail: rms(samples, durSec - 0.25, durSec)
        };
      }
      const sfxMuted = await render(ctx => {
        const room = new AmbienceEngine();
        room.attach(ctx);
        room.update({presetId: 'E01-ST-009v', enabled: true, volume: 0.35, muted: true, ducked: false, blackout: false});
        room.playManual('E01-ST-009v');
      }, 2.0);
      const sfxBlackout = await render(ctx => {
        const room = new AmbienceEngine();
        room.attach(ctx);
        room.update({presetId: 'E01-ST-009v', enabled: true, volume: 0.35, muted: false, ducked: false, blackout: true});
        room.playManual('E01-ST-009v');
      }, 2.0);
      const wind = await render(ctx => playOpeningWindSE(ctx));
      const off = await render(ctx => playOpeningWindSE(ctx,ctx.destination,0));
      return {idle, sfx, sfxMuted: rms(sfxMuted, 0, 2), sfxBlackout: rms(sfxBlackout, 0, 2), wind:rms(wind,.18,2.1), tail:rms(wind,2.1,3), off:rms(off)};
    });
    for (const [scene, value] of Object.entries(result.idle)) assert.equal(value, 0, scene);
    for (const [key, m] of Object.entries(result.sfx)) {
      assert.ok(m.rms > 0.005, `${key} must sound on sfxBus when ambience OFF & ducked`);
      assert.ok(m.mid250_1500 > 0.003, `${key} must have audible 250-1500Hz presence: ${m.mid250_1500}`);
      assert.ok(m.peak < 0.85, `${key} peak exceeds safe ceiling: ${m.peak}`);
      assert.equal(m.tail, 0, `${key} must return to exact silence`);
    }
    assert.equal(result.sfxMuted, 0, 'sfxBus must be silent when muted');
    assert.equal(result.sfxBlackout, 0, 'sfxBus must be silent during blackout');
    assert.ok(result.wind > 0.001, 'the opening wind must actually produce a signal');
    assert.equal(result.tail, 0, 'the wind must finish');
    assert.equal(result.off, 0, 'volume zero must be silent');
    console.log('PASS ambient floor / sfx 250-1500Hz / wind at 48 kHz:', JSON.stringify(result));
    await require('./foley.browser.cjs')(browser, base);
  } finally { await browser.close(); }
})().catch(error => { console.error(error);process.exitCode=1; });
