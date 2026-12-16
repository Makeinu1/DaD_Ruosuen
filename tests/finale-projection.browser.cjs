// Run against session-console/serve.py with Chromium + Playwright.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";
const storage = "ruosuen_e01_dm_presenter_v32";

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  try {
    for (const useStorage of [false, true]) {
      const context = await browser.newContext({viewport:{width:1024,height:576}, reducedMotion:"reduce"});
      if (useStorage) await context.addInitScript(() => { window.BroadcastChannel = undefined; });
      const dm = await context.newPage();
      dm.setDefaultTimeout(6500);
      const errors = [];
      context.on("page", p => p.on("pageerror", e => errors.push(e.message)));
      const click = id => dm.locator(id).first().click();
      const blank = (pl) => pl.locator('#stage[data-mode="blackout"]').waitFor({ state:"attached" });
      const seen = (pl,id) => pl.locator('.img-layer.visible[src*="ST-'+id+'-"]').waitFor();
      const presented = async (pl) => {
        const mark=pl.locator('#finMark');
        await mark.waitFor();
        assert.equal(await mark.textContent(),"Fin.");
        assert.equal(await pl.locator('.img-layer.visible').getAttribute("src"),"/assets/title-living/plate.webp");
        assert.equal(await pl.locator('#webappFrame.visible, #towerStudyFrame:not([hidden]), #portraitLayer img').count(),0);
      };
      const state = () => dm.evaluate(key => JSON.parse(localStorage.getItem(key)),storage);
      const open = async () => {
        let button = "#btnLaunchProj";
        if (!await dm.locator(button).isVisible()) { await click("#btnSetup"); button = "#btnOpenProjector"; }
        const [pl] = await Promise.all([dm.waitForEvent("popup"),click(button)]);
        pl.setDefaultTimeout(6500);
        await dm.bringToFront();
        return pl;
      };
      await dm.goto(base+"/dm.html");
      let pl=await open();
      const audio = [];
      const listen = r => { if (r.url().includes("/media/bgm/") || r.url().includes("/media/voice/")) audio.push(r.url()); };
      context.on("request",listen);
      assert.equal(await dm.locator('#btnFinale').count(),0);
      await click('[data-jump-chap="epilogue"]');
      await seen(pl,"017");
      assert.equal(await dm.locator('#btnFinale').count(),0);
      await click('[data-beat-select="1"]');
      assert.equal(await dm.locator('#btnFinale').textContent(),"Fin.を映す");
      await click('[data-settle-key="settleRoute"][data-settle-val="20"]');
      const before = await state();
      await click('#btnFinale');
      await presented(pl);
      assert.deepEqual(await state(),before);
      await pl.close();
      pl = await open();
      await presented(pl);
      await click('#btnFinale');
      await seen(pl,"017");
      assert.equal(await pl.locator('#finMark:visible').count(),0);
      await click('#btnFinale');
      await presented(pl);
      await dm.keyboard.press("b");
      await blank(pl);
      assert.equal(await pl.locator('#finMark:visible').count(),0);
      await dm.keyboard.press("b");
      await seen(pl,"017");
      assert.equal(await pl.locator('#finMark:visible').count(),0);
      await click('#btnFinale');
      await presented(pl);
      await click('[data-beat-select="0"]');
      await seen(pl,"017");
      assert.equal(await pl.locator('#finMark:visible').count(),0);
      await click('[data-jump-chap="whale"]');
      await click('[data-beat-select="1"]');
      await click('[data-whale-link="D"]');
      await click('[data-jump-chap="return"]');
      await click('[data-beat-select="2"]');
      // On the actual no-visit route, Fin must not show the workshop.
      await click('[data-finish]');
      await blank(pl);
      assert.match(await dm.locator('#workspace').innerText(),/Fin. 後、希望者のみ/);
      assert.equal(await dm.locator('[data-movie], #btnVlcBlack').count(),0);
      let skipped = await state();
      assert.ok(skipped.skippedVisit && !skipped.witness);
      await click('#btnFinale');
      await presented(pl);
      assert.deepEqual(await state(),skipped);
      await click('#btnBlackout');
      await blank(pl);
      assert.equal(await pl.locator('#finMark:visible').count(),0);
      await click('#btnFinale');
      await presented(pl);
      await dm.reload();
      await dm.locator('#btnFinale').waitFor();
      await blank(pl);
      assert.equal(await pl.locator('#finMark:visible, .img-layer.visible[src*="ST-017-"]').count(),0);
      assert.equal((await state()).settleRoute,20);
      assert.equal((await state()).whaleLink,"D");
      assert.deepEqual(audio,[]);
      assert.deepEqual(errors,[]);
      console.log("PASS: explicit Fin, visible picture, reconnect, blackout, no visit/D, reload, no autosound ("+(useStorage?"storage":"BroadcastChannel")+")");
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode=1; });
