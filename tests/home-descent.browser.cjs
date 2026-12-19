// Run against session-console/serve.py. The projector never receives input.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";
(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args:["--enable-unsafe-swiftshader"]});
  try {
    const context = await browser.newContext({viewport:{width:1440,height:900}, reducedMotion:"no-preference"});
    const errors = [];
    context.on("page", p => p.on("pageerror", e => errors.push(e.message)));
    const dm = await context.newPage();
    await dm.goto(base + "/dm.html");
    const click = selector => dm.locator(selector).first().click({timeout:7000});
    const [view] = await Promise.all([context.waitForEvent("page"), click("#btnLaunchProj")]);
    view.setDefaultTimeout(7000);
    await view.setViewportSize({width:480,height:270});
    await dm.waitForFunction(() => document.querySelector("#projConnBadge").textContent === "接続中");
    await click("#btnLaunchAudio");
    await click(process.env.GUIDED_PLAYBACK === "1" ? "#btnGuidedStart" : "#btnLaunchStart");
    await dm.evaluate(async () => {
      const { AmbienceEngine } = await import("/assets/ambience.js");
      const original = AmbienceEngine.prototype.playLivingCue;
      window.contacts = [];
      AmbienceEngine.prototype.playLivingCue = function(name) {
        window.contacts.push(name);
        if (name === "chain") {
          const bus = this.scene.bus;
          const disconnect = bus.disconnect.bind(bus);
          window.chainDetached = false;
          bus.disconnect = () => { window.chainDetached = true; disconnect(); };
        }
        return original.call(this, name);
      };
    });
    const next = async () => { await dm.waitForTimeout(410); await click("#btnNext"); };
    const active = id => view.waitForSelector('img.visible[src*="E01-ST-'+id+'"]');
    const home = async () => { await click('[data-jump-chap="home"]'); await active("003"); };
    const start = async () => {
      await next();
      await view.waitForSelector("#homeDescent");
      assert.match(await dm.locator("#nextBtnLabel").textContent(), /視界が開ける/);
    };
    const clearLift = async () => {
      await view.waitForSelector("#homeDescent, #homeAperture, #portTraffic", {state:"detached"});
    };
    const ended = async () => {
      await view.waitForSelector("#homeDescent", {state:"detached"});
      await active("023");
      await view.waitForSelector("#homeAperture[data-ready=true]:visible");
    };
    await home();
    await click('[data-art="weight"]');
    assert.match(await dm.locator("#workspace").innerText(), /すぐ脇を上へ/);
    await click('[data-art="fuel"]');
    await start();
    assert.equal(await dm.locator('[data-art="ship"],#btnManualSe').count(),0);
    if (process.env.GUIDED_PLAYBACK === "1") {
      const line = await dm.locator(".playback-script").innerText();
      assert.match(line,/岩壁のつなぎ目/);
      assert.doesNotMatch(line,/扉が閉まり|世界が広がって/);
    }
    // The current shaft loops a rock texture until the DM explicitly reveals 023.
    // Estimate its vertical translation between frames, ignoring the initial dissolve.
    await view.waitForTimeout(700);
    const shifts = await view.evaluate(async () => {
      const ctx = document.querySelector("#homeDescent").getContext("2d");
      const strip = () => ctx.getImageData(352, 80, 1, 400).data;
      const samples = [];
      let prior = strip();
      for (let i = 0; i < 8; i++) {
        await new Promise(requestAnimationFrame);
        const current = strip();
        const error = dy => {
          let sum = 0;
          for (let y = 16; y < 384; y++) sum += Math.abs(current[y*4] - prior[(y+dy)*4]);
          return sum;
        };
        const offsets = Array.from({length:33}, (_,n) => n - 16);
        samples.push(offsets.sort((a,b) => error(a)-error(b))[0]);
        prior = current;
      }
      return samples;
    });
    assert.ok(shifts.filter(y => y > 0).length >= 2, "shaft travels upward: "+shifts);
    await view.waitForTimeout(4400);
    assert.ok(await view.locator("#homeDescent").isVisible());
    await next();
    await ended();
    if (process.env.GUIDED_PLAYBACK === "1") {
      assert.match(await dm.locator(".playback-script").innerText(),/世界が広がって/);
    }
    await dm.waitForFunction(()=>!document.querySelector("#nextBtnLabel").textContent.includes("視界が開ける"));
    await active("023");
    assert.deepEqual(await dm.evaluate(()=>window.contacts),["chain"]);
    await view.reload(); await ended();
    assert.equal(await view.locator("#homeDescent").count(),0);
    assert.deepEqual(await dm.evaluate(()=>window.contacts),["chain"]);
    await click('[data-art="ship"]');
    await next();
    await active("024"); await clearLift();
    await next(); await active("004"); await clearLift();
    // A map discussion may insert the same painting without the lift or its ships.
    await click('[data-jump-chap="road"]');
    await click('.pin-drawer > summary');
    await click('[data-pin-media="E01-ST-023"]');
    await active("023"); await clearLift();
    await home(); await start(); await next(); await ended();
    await next(); await active("024");
    await next(); await active("004"); await clearLift();
    await home(); await start(); await click("#btnPrev"); await active("003"); await clearLift();
    assert.equal(await view.locator("#homeDescent").count(),0);
    await start(); await dm.keyboard.press("b");
    await view.waitForSelector('[data-mode="blackout"]',{state:"attached"});
    await clearLift();
    const sounds = await dm.evaluate(()=>window.contacts.length);
    await dm.keyboard.press("b"); await ended();
    await home(); await start();
    const beforeReload = await dm.evaluate(()=>window.contacts.length);
    assert.equal(beforeReload,sounds+1);
    await view.reload(); await ended();
    assert.equal(await dm.evaluate(()=>window.contacts.length),beforeReload);
    const motion = enabled => dm.locator("#motionEnabled").evaluate((el,on)=>{ if (el.checked!==on) el.click(); },enabled);
    await home(); await start(); await motion(false); await ended();
    await home(); await next(); await ended();
    assert.equal(await dm.evaluate(()=>window.contacts.length),beforeReload+1);
    await motion(true); await home(); await start();
    const afterStart = await dm.evaluate(()=>window.contacts.length);
    await dm.emulateMedia({reducedMotion:"reduce"});
    await ended();
    await dm.waitForFunction(()=>window.chainDetached && document.querySelector("#motionEnabled").disabled &&
      !document.querySelector("#nextBtnLabel").textContent.includes("視界が開ける"));
    await dm.emulateMedia({reducedMotion:"no-preference"});
    await dm.waitForFunction(()=>document.querySelector("#motionEnabled").checked);
    assert.equal(await view.locator("#homeDescent").count(),0);
    assert.equal(await dm.evaluate(()=>window.contacts.length),afterStart);
    await home();
    await view.route("**/E01-ST-023-r01.webp",route=>route.fulfill({status:503,body:"offline"}));
    const failed = view.waitForResponse(r=>r.status()===503 && r.url().includes("E01-ST-023"));
    await next(); await failed;
    await clearLift();
    await active("003");
    await dm.waitForFunction(()=>document.querySelector("#toast.show")?.textContent.includes("再送"));
    assert.doesNotMatch(await dm.locator("#nextBtnLabel").textContent(), /視界が開ける/);
    await view.unroute("**/E01-ST-023-r01.webp");
    await click('#btnRetryImage');
    await ended();
    await home();
    await view.route("**/E01-ST-023-r01.webp",route=>route.fulfill({status:503,body:"offline"}));
    await next();
    await dm.waitForFunction(()=>document.querySelector("#toast.show")?.textContent.includes("再送"));
    await dm.keyboard.press("b");
    await view.waitForSelector('[data-mode="blackout"]',{state:"attached"});
    assert.equal(await view.locator("img.visible").count(),0);
    await view.unroute("**/E01-ST-023-r01.webp");
    await dm.keyboard.press("b"); await ended();
    // The projector can request reduced motion independently of the DM.
    await home(); await start();
    await view.emulateMedia({reducedMotion:"reduce"});
    await ended();
    await dm.waitForFunction(()=>window.chainDetached && !document.querySelector("#nextBtnLabel").textContent.includes("視界が開ける"));
    await view.waitForSelector("#stillPlane[data-camera]",{state:"detached"});
    await home(); await next(); await ended();
    await dm.waitForFunction(()=>!document.querySelector("#nextBtnLabel").textContent.includes("視界が開ける"));
    await view.emulateMedia({reducedMotion:"no-preference"});
    await view.waitForSelector("#livingCanvas:visible, #livingFallback:visible");
    assert.equal(await view.locator("#homeDescent, #stillPlane[data-camera=release]").count(), 0);
    // A saved ON preference must not defeat reduced motion on a fresh launch.
    const prefs = () => dm.evaluate(()=>JSON.parse(localStorage.getItem("ruosuen_e01_dm_presenter_v32")));
    assert.equal((await prefs()).motionEnabled,true);
    await dm.emulateMedia({reducedMotion:"reduce"});
    await dm.reload();
    await dm.waitForFunction(()=>document.querySelector("#motionEnabled").disabled);
    assert.equal((await prefs()).motionEnabled,true);
    await home(); await next(); await ended();
    const output = await dm.evaluate(()=>JSON.parse(localStorage.getItem("ruosuen_e01_projector_state_v1")));
    assert.equal(await view.locator("#portTraffic:visible").count(),0);
    assert.equal(output.motion,false);
    assert.equal(output.descentAt,undefined);
    assert.doesNotMatch(await dm.locator("#nextBtnLabel").textContent(), /視界が開ける/);
    assert.deepEqual(errors,[]);
    console.log("PASS: HOME 003 → 023; shaft shifts:",shifts);
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
