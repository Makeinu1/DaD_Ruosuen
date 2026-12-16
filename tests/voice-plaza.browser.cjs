// Run against serve.py. Observe actual HTMLMediaElement events; never fake playback.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const key = 'ruosuen_e01_dm_presenter_v32';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ['--disable-webgl'] });
  try {
    const c = await browser.newContext({viewport:{width:1280,height:720}});
    const errors = [];
    c.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const d = await c.newPage();
    d.setDefaultTimeout(9000);
    await d.addInitScript(() => {
      window.lines = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.src.includes('/media/voice/')) {
          window.lastVoice = this;
          if (!this.measured) this.addEventListener('playing', () => lines.push(this.src.split('/').pop()));
          this.measured = true;
        }
        return play.call(this);
      };
    });
    await d.goto(base + '/dm.html');
    const pop = d.waitForEvent('popup');
    await d.click('#btnLaunchProj');
    const p = await pop;
    const op = p.frameLocator('#webappFrame');
    const shot = async name => {
      if (!process.env.SAMPLE_DIR) return;
      await p.waitForTimeout(900);
      await p.screenshot({path:process.env.SAMPLE_DIR+'/'+name+'.png'});
    };
    const click = id => d.locator(id).first().click();
    const next = async () => { await d.waitForTimeout(500); await click('#btnNext'); };
    const line = n => d.waitForFunction(n => window.lines.at(-1) === n && !lastVoice.paused, n);
    const stopped = () => d.waitForFunction(() => !window.lastVoice || lastVoice.paused);
    const state = () => d.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    const still = id => p.locator('.img-layer.visible[src*="ST-'+id+'-"]').waitFor({timeout:7000});
    const chapter = id => click('[data-jump-chap="'+id+'"]');
    await d.waitForFunction(() => document.querySelector('#projConnBadge').textContent === '接続中');
    await click('#btnLaunchAudio'); await d.waitForTimeout(500); await click('#btnLaunchStart');
    await next(); await op.locator('#regionalOverlay.on').waitFor();
    await click('#legacyOp');
    assert.match(await d.locator('#workspace').innerText(), /レウナ/);
    assert.deepEqual(await d.evaluate(() => lines), []);
    await click('#playLine'); await line('01');
    await next(); await stopped();
    for(let i=2;i<=5;i++) { assert.equal(await d.locator('#playLine').count(),0); await next(); }
    await click('#playLine'); await line('06');
    await click('#playLine'); await stopped();
    await next(); await click('#playLine'); await line('07');
    await op.locator('#advBell.on').waitFor({timeout:1500});
    await click('#btnBlackout'); await stopped(); await click('#btnBlackout');
    await next(); await click('#playLine'); await line('08');
    await next(); await click('#playLine'); await line('09');
    await next(); await click('#playLine'); await line('10');
    await shot('10'); await line('10b');
    assert.match(await op.locator('#capLine').innerText(), /よかったら/);
    await shot('10b'); await stopped();
    assert.match(await op.locator('#capLine').innerText(), /よかったら/);
    assert.deepEqual(await d.evaluate(() => lines),['01','06','07','08','09','10','10b']);
    await click('#playLine'); await line('10'); await next(); await stopped();
    await still('002'); await p.locator('#stillPlane .taken-slip').waitFor();
    const day = async () => { await next(); await click('[data-route="west_plaza_day"]'); await still('029'); };
    await day(); await shot('029');
    await next(); await still('003'); await next(); await still('023');
    for(const via of ['market','map_hall','garland_tower']) {
      await chapter('town'); await next(); await click('[data-route="'+via+'"]');
      await day();
    }
    assert.equal(await d.evaluate(() => lines.length),8,'no delayed Bell after leaving');
    await chapter('return'); await click('[data-shot="006"]');
    assert.equal(await d.locator('[data-beat-cast="2"]').count(),0);
    await click('[data-shot="016"]'); await still('016'); await shot('016');
    await click('[data-beat-cast="2"]');
    await p.locator('[data-id=bell][data-position=right][src*="k2d-stills/bell_normal"]').waitFor();
    await shot('bell');
    const s = await state();
    const old = {...s, cueIndex:s.cueIndex-1, picture:'E01-ST-001', portraits:[], trail:[{cueIndex:s.cueIndex-1,picture:'E01-ST-001'}]};
    delete old.plazaTimeline;
    await d.evaluate(([k,v]) => localStorage.setItem(k,JSON.stringify(v)),[key,old]);
    for(let n=0;n<2;n++) {
      await d.reload();
      await d.waitForFunction(k => JSON.parse(localStorage.getItem(k)).plazaTimeline,key);
      const a=await state();
      for(const v of [a,a.trail[0]]) {assert.equal(v.cueIndex,s.cueIndex);assert.equal(v.picture,'E01-ST-016');}
      assert.deepEqual(await d.evaluate(() => lines),[]);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: 7 manual lines, stop, no auto-play, 029 via 4 routes, 016 with 2D Bell, legacy saves + history');
  } finally {await browser.close();}
})().catch(e => { console.error(e);process.exitCode=1; });
