// Run against session-console/serve.py. Optional AUDIT_DIR for two 480px samples.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args:["--enable-unsafe-swiftshader"]});
  try {
    const context = await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"no-preference"});
    const errors = [];
    context.on("page", p => p.on("pageerror", e => errors.push(e.message)));
    context.setDefaultTimeout(9000);
    const dm = await context.newPage();
    await dm.goto((process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765")+"/dm.html");
    const click = selector => dm.locator(selector).first().click();
    const [view] = await Promise.all([context.waitForEvent("page"), click("#btnLaunchProj")]);
    await view.setViewportSize({width:480,height:270});
    await dm.waitForFunction(()=>document.querySelector("#projConnBadge").textContent==="接続中");
    await click("#btnLaunchAudio");
    const absent = () => view.waitForSelector("#portTraffic",{state:"detached"});
    const visible = () => view.waitForSelector("#portTraffic:visible");
    const chapter = name => click('[data-jump-chap="'+name+'"]');
    await chapter("home");
    await view.waitForSelector('img.visible[src*="ST-003"]');
    await dm.waitForTimeout(410);
    await click("#btnNext");
    await view.waitForSelector("#homeDescent");
    assert.equal(await view.locator("#portTraffic:visible").count(),0);
    await view.waitForSelector("#homeDescent",{state:"detached"});
    await visible();
    await view.waitForSelector("#homeAperture");
    const sample = async name => {
      if (process.env.AUDIT_DIR) await view.screenshot({path:process.env.AUDIT_DIR+"/ships-"+name+".png"});
      return view.locator("#portTraffic").evaluate(c => {
        const pixels = c.getContext("2d").getImageData(0,0,c.width,c.height).data;
        const ships = Array.from({length:3},()=>({n:0,x:0,peak:0}));
        for (let i=3;i<pixels.length;i+=4) {
          if (!pixels[i]) continue;
          const y = Math.floor(i/4/c.width);
          const x = Math.floor(i/4)%c.width;
          const lane = y>=50 && y<=130 ? 0 : y>=245 && y<=342 ? 1 :
            (x>=457 && x<611 && y>=156 && y<224) ? 2 : -1;
          if (lane<0) throw Error("Outside traffic lanes: "+x+","+y);
          const ship=ships[lane];
          ship.n++; ship.x+=x; ship.peak=Math.max(ship.peak,pixels[i]);
        }
        return ships.map(s=>({...s,x:s.x/s.n}));
      });
    };
    await view.waitForTimeout(1250);
    const [far,near,empty] = await sample("first");
    await view.waitForTimeout(2500);
    const [far2,near2,ferry] = await sample("second");
    console.log("023 canvas first and second",far,near,far2,near2);
    assert.ok(near.n>far.n && far.n>400 && far.peak<near.peak);
    assert.ok(far2.x>far.x+10 && near.x-near2.x>far2.x-far.x);
    assert.equal(empty.n,0);
    assert.ok(ferry.n>150 && ferry.n<far2.n && ferry.peak<far2.peak);
    await view.waitForTimeout(2200);
    const [,,passing] = await sample("passing");
    assert.ok(ferry.x-passing.x>10 && ferry.x-passing.x<near.x-near2.x);
    const layer = await view.locator("#portTraffic").elementHandle();
    await click('[data-art="ship"]');
    assert.ok(await layer.evaluate(c => c.isConnected), "a horn should not restart traffic");
    await view.waitForTimeout(10500);
    assert.equal((await sample("gone"))[2].n,0);
    await view.reload(); await visible();
    await view.waitForTimeout(3400);
    assert.equal((await sample("reconnected"))[2].n,0);
    assert.equal(await view.locator("#homeDescent").count(),0);
    await view.emulateMedia({reducedMotion:"reduce"}); await absent();
    await view.emulateMedia({reducedMotion:"no-preference"}); await visible();
    await click("#btnSetup");
    await dm.locator("#motionEnabled").uncheck(); await absent();
    await dm.locator("#motionEnabled").check(); await visible();
    await click("#btnSetup");
    await click("#btnBlackout"); await absent();
    await click("#btnBlackout"); await visible();
    await click('[data-shot="024"]'); await absent();
    await click('[data-shot="023"]'); await visible();
    await chapter("home");
    await view.waitForSelector('img.visible[src*="ST-003"]');
    await dm.waitForTimeout(410);
    await click("#btnNext");
    await view.waitForSelector("#homeDescent");
    await dm.waitForTimeout(410);
    await click("#btnNext");
    await view.waitForSelector("#portTraffic:visible",{timeout:2900});
    await view.waitForTimeout(3400);
    assert.ok((await sample("shortened"))[2].n>150);
    await chapter("cave"); await absent();
    await chapter("lake"); await absent();
    assert.deepEqual(errors,[]);
    console.log("PASS: two regular ships, one delayed pass, entrance, reconnect, reduced motion, OFF and scene isolation");
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
