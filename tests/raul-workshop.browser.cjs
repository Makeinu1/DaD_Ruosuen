// DM selectors, live projector and real requests; never seed the adventure save or write the DOM.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    for (const [width, height, reduced] of [[854,480,false], [1280,720,false], [1920,1080,true]]) {
      const ctx = await browser.newContext({ viewport: {width:1366,height:768}, reducedMotion: reduced ? "reduce" : "no-preference" });
      const errors = [];
      ctx.on("page", p => p.on("pageerror", e => errors.push(e.message)));
      const dm = await ctx.newPage();
      dm.setDefaultTimeout(10000);
      await dm.goto(base + "/dm.html");
      const click = s => dm.locator(s).first().click();
      const pick = (a,b) => click('[data-' + a + '="' + b + '"]');
      const [pl] = await Promise.all([dm.waitForEvent("popup"), click("#btnLaunchProj")]);
      await pl.setViewportSize({width,height});
      const still = n => pl.locator('.img-layer.visible[src*="ST-'+n+'-"]').waitFor();
      const people = pl.locator("#portraitLayer img.on-stage");
      const raul = pl.locator('#portraitLayer img[data-id="raul"]');
      const bell = pl.locator('#portraitLayer img[data-id="bell"]');
      const waitCast = (extra, id) => pl.locator('#portraitLayer img.on-stage[data-id="' + id + '"]' + extra).waitFor({state:"attached"});
      const bellNormal = () => waitCast('[src$="/k2d-stills/bell_normal.webp"]', "bell");
      const raulNormal = () => waitCast('[src$="/workshop/raul-seated-normal.webp"]', "raul");

      await pick("jump-chap","return");
      await pick("beat-select","2");
      await pick("shot","016");
      await still("016");
      assert.equal(await people.count(),0);
      await pick("beat-cast","2");
      await bellNormal();

      let release;
      const holding = new Promise(done => { release=done; });
      const room = "**/E01-ST-017-r01.webp";
      await pl.route(room, async r=>{ await holding; await r.continue(); });
      await click("#btnNext");
      await pick("route","workshop");
      await pl.locator('#stage[data-workshop="pending"]').waitFor({state:"attached"});
      await pick("beat-cast","0");
      assert.ok(await raul.evaluate(el=>getComputedStyle(el).visibility === "hidden"));
      await still("016");
      release();
      await still("017");
      await pl.unroute(room);
      await raulNormal();
      assert.equal(await people.count(),1);
      assert.equal(await raul.getAttribute("data-face"),"raul_normal");
      await pick("work-cast","bell-toggle");
      await bellNormal();
      const state = () => dm.evaluate(()=>JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
      const old = await state();
      await pick("work-cast","raul-face");
      await waitCast('[src$="/workshop/raul-seated-smile.webp"]', "raul");
      await pick("work","story");
      await still("017");
      await waitCast('[src$="/workshop/raul-seated-smile.webp"]', "raul");
      await bellNormal();
      assert.equal((await state()).witness, old.witness);
      assert.equal((await state()).flower, old.flower);

      // Existing detailed cast controls must update the workshop shortcuts too.
      await click('.portrait-cast [data-value="raul"]');
      await click('.portrait-faces [data-value="raul_normal"]');
      await raulNormal();
      assert.equal(await dm.locator('[data-work-cast="raul-face"]').textContent(),"微笑にする");
      await pl.route("**/raul-seated-smile.webp", r=>r.fulfill({status:404,body:"missing candidate asset"}));
      await pick("work-cast","raul-face");
      await waitCast('[src$="/portraits/raul_smile.webp"]', "raul");
      assert.equal(await raul.getAttribute("data-workshop-art"), null);
      assert.ok(await raul.evaluate(el=>getComputedStyle(el).clipPath.startsWith("polygon")));
      await pl.unroute("**/raul-seated-smile.webp");
      await pick("work-cast","raul-hide");
      await raul.waitFor({state:"detached"});
      await bellNormal();
      await pick("work-cast","bell-toggle");
      await bell.waitFor({state:"detached"});
      assert.equal(await people.count(),0);
      await pick("beat-next","1");
      await click("#btnFinale");
      await pl.locator("#finMark").waitFor();
      assert.deepEqual(errors,[]);
      await ctx.close();
      console.log("PASS workshop",width,height,reduced ? "reduced" : "usual","safe load, faces, failure fallback and explicit controls");
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
