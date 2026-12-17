// The DM should not preload a whole touring company just to stage Bell and Tucker.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const data = require("../dm/episode-01/session-console/data/episode01-data.json");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";
const extras = Object.entries(data.portraits).filter(([, a]) => a.extended).map(([id]) => id);

(async () => {
  const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || process.env.RUOSUEN_CHROMIUM});
  try {
    const ctx = await browser.newContext({viewport: {width:854, height:480}, reducedMotion:"reduce"});
    const dm = await ctx.newPage();
    const errors = [], loaded = [];
    ctx.on("page",p=>p.on("pageerror", err => errors.push(err.message)));
    dm.on("pageerror", err => errors.push(err.message));
    dm.on("request", req => loaded.push(req.url()));
    await dm.goto(base + "/dm.html");
    const [pl] = await Promise.all([dm.waitForEvent("popup"), dm.locator("#btnLaunchProj").click()]);
    await dm.locator('[data-jump-chap="town"]').click();
    const remote = dm.locator(".portrait-remote");
    const dl = remote.locator("details", {hasText:"ほかの人物・発見物"});
    await dl.waitFor();
    assert.equal(await dl.evaluate(el=>el.open), false);
    assert(!loaded.some(url=>url.endsWith("/road_hunter.webp")), "road cast must not preload in the inn");
    await dl.locator("summary").click();
    await dl.locator('[data-action="select"]').first().waitFor(); // Native details toggle event is asynchronous.
    assert(extras.length >= 30);
    for (const id of extras) {
      const btn = remote.locator('button[data-action="select"][data-value="'+id+'"]');
      assert.equal(await btn.count(),1,id);
      const dims = await btn.locator("img").evaluate(async img=>{
        await img.decode(); return [img.naturalWidth,img.naturalHeight];
      });
      assert.deepEqual(dims,[800,1024],id);
    }
    const pick=id=>remote.locator('button[data-action="select"][data-value="'+id+'"]').click();
    await pick("road_druid");
    await remote.locator('[data-action="place"][data-value="right"]').click();
    await pl.waitForFunction(()=>document.querySelector('#portraitLayer img[data-id="road_druid"]')?.naturalWidth===800);
    await remote.locator('button[data-action="exit"]').click();
    await pl.waitForFunction(()=>!document.querySelector('#portraitLayer img[data-id="road_druid"]'));
    assert.deepEqual(errors,[]);
    console.log("PASS: extra cast stays collapsed/lazy; "+extras.length+" RGBA-WebP assets decoded at 800x1024; manual staging and exit work in two windows.");
  } finally { await browser.close(); }
})().catch(err=>{ console.error(err); process.exitCode=1; });
