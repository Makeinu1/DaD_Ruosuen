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
      async function render(setup) {
        const ctx = new OfflineAudioContext(1, rate * 3, rate);
        // With hardware, attach() follows unlock; emulate that state before rendering.
        Object.defineProperty(ctx, 'state', {get: () => 'running'});
        setup(ctx);
        return (await ctx.startRendering()).getChannelData(0);
      }
      function rms(data, start=0, end=3) {
        const window = data.subarray(Math.round(start*rate), Math.round(end*rate));
        return Math.sqrt(window.reduce((sum,sample) => sum + sample*sample, 0) / window.length);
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
      const wind = await render(ctx => playOpeningWindSE(ctx));
      const off = await render(ctx => playOpeningWindSE(ctx,ctx.destination,0));
      return {idle, wind:rms(wind,.18,2.1), tail:rms(wind,2.1,3), off:rms(off)};
    });
    for (const [scene, value] of Object.entries(result.idle)) assert.equal(value, 0, scene);
    assert.ok(result.wind > 0.001, 'the opening wind must actually produce a signal');
    assert.equal(result.tail, 0, 'the wind must finish');
    assert.equal(result.off, 0, 'volume zero must be silent');
    console.log('PASS ambient floor / wind at 48 kHz:', JSON.stringify(result));
    await require('./foley.browser.cjs')(browser, base);
  } finally { await browser.close(); }
})().catch(error => { console.error(error);process.exitCode=1; });
