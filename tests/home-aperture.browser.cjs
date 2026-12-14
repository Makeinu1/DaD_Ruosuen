// Run against session-console/serve.py. Validate the actual projector, not a copy of the mask.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";
(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args:["--enable-unsafe-swiftshader"]});
  try {
    const context = await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"no-preference"});
    const errors = [];
    context.on("page", p => p.on("pageerror", e => errors.push(e.message)));
    const dm = await context.newPage();
    await dm.goto(base + "/dm.html");
    const [view] = await Promise.all([context.waitForEvent("page"), dm.click("#btnLaunchProj")]);
    view.setDefaultTimeout(8000);
    await dm.waitForFunction(()=>document.querySelector("#projConnBadge").textContent==="接続中");
    await dm.click("#btnLaunchAudio");
    await dm.click('[data-jump-chap="home"]');
    await view.waitForSelector('img.visible[src*="ST-003"]');
    await dm.click("#btnNext");
    await view.waitForSelector("#homeDescent");
    const result = await view.evaluate(async () => {
      const cage = document.querySelector("#homeAperture");
      const rim = cage.getContext("2d");
      const wall = document.querySelector("#homeDescent");
      const rock = wall.getContext("2d");
      const fixed = [[180,615],[800,780],[1500,585],[166,170],[1578,170],[291,930],[39,137]];
      const gaps = [[780,300],[429,840],[702,850],[1081,870],[1340,826]];
      const pixels = points => points.map(([x,y]) => [...rim.getImageData(x,y,1,1).data]);
      const before = pixels(fixed);
      const ropes = [[105,186],[1653,171]];
      const sample = ([x,y]) => rim.getImageData(x,y,1,170).data;
      let prior = ropes.map(sample);
      const rise = [0,0];
      let fixedPlate = true, bottomFirst = false;
      while (wall.isConnected) {
        await new Promise(requestAnimationFrame);
        const curr = ropes.map(sample);
        for (const [n,line] of curr.entries()) {
          // Correlate the red channel of the original twists; upward is positive.
          let best = Infinity, delta = 0;
          for (let d=-9; d<=9; d++) {
            let e=0;
            for(let i=10;i<160;i++) e+=Math.abs(line[4*i]-prior[n][4*(i+d)]);
            if(e<best){best=e;delta=d;}
          }
          rise[n]+=delta;
        }
        prior = curr;
        if (JSON.stringify(before)!==JSON.stringify(pixels(fixed))) fixedPlate=false;
        if (!rock.getImageData(471,550,1,1).data[3] && rock.getImageData(471,94,1,1).data[3]) bottomFirst=true;
      }
      return {fixedPlate,bottomFirst,rise,before,gaps:pixels(gaps)};
    });
    assert.ok(result.fixedPlate && result.before.every(p=>p[3]===255),"cage and riders stay opaque and fixed");
    assert.ok(result.gaps.every(p=>p[3]===0),"the same vista continues below the rail");
    assert.ok(result.bottomFirst,"rock clears from below, not an all-screen cut");
    assert.ok(result.rise.every(v=>v>35),"both rope textures travel upward: "+result.rise);
    await view.waitForSelector('#homeAperture[data-ready="true"]');
    assert.equal(await view.locator('#stillPlane[data-camera="release"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log("PASS: HOME stationary 003 foreground, clear rail gaps, upward movement (px)", result.rise);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
