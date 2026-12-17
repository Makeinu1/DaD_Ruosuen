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
    // The first painted frame, not one sampled after the lift is moving.
    await view.evaluate(() => {
      const still = document.querySelector('img.visible[src*="ST-003"]');
      const probe = document.createElement("canvas");
      probe.width = 1080; probe.height = 608;
      const original = probe.getContext("2d");
      original.drawImage(still,0,0,1080,608);
      window.entry = new Promise(resolve => {
        const observer = new MutationObserver(() => {
          const layer = document.querySelector("#homeDescent");
          if (!layer) return;
          observer.disconnect();
          const error = (x,y,w,h) => {
            const source = original.getImageData(x,y,w,h).data;
            const first = layer.getContext("2d").getImageData(x,y,w,h).data;
            return first.reduce((n,v,i)=>n+Math.abs(v-source[i]),0)/(w*h*3);
          };
          resolve([error(855,140,125,82),error(337,516,30,36)]);
        });
        observer.observe(document.querySelector("#stillFrame"),{childList:true});
      });
    });
    await dm.click("#btnNext");
    await view.waitForSelector("#homeDescent");
    const entry = await view.evaluate(()=>window.entry);
    assert.ok(entry.every(delta=>delta<5),"003 rock and under-rail view must not jump: "+entry);
    console.log("entry rock and rail MAE", entry);
    const frames = view.evaluate(async () => {
      const cage = document.querySelector("#homeAperture");
      const rim = cage.getContext("2d");
      const wall = document.querySelector("#homeDescent");
      const rock = wall.getContext("2d");
      const fixed = [[180,615],[800,780],[1500,585],[166,170],[1578,170],[291,930],[39,137],
        [1490,806],[1517,816],[1655,831],[1560,928]];
      const gaps = [[780,300],[429,840],[702,850],[1081,870],[1340,826]];
      const pixels = points => points.map(([x,y]) => [...rim.getImageData(x,y,1,1).data]);
      const before = pixels(fixed);
      // Cables, winding and the tooth crests travel up while the shaft stays still.
      const tracks = [[105,186],[1653,171],[1562,735],[1618,735]];
      const sample = ([x,y]) => rim.getImageData(x,y,1,170).data;
      let prior = tracks.map(sample);
      const rise = tracks.map(()=>0);
      let anchor, travel;
      let fixedPlate = true, bottomFirst = false;
      const start = performance.now();
      while (wall.isConnected && performance.now() - start < 15000) {
        await new Promise(requestAnimationFrame);
        const curr = tracks.map(sample);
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
        // Compare the same 120 pixels immediately above the opaque lower edge.
        // A vertical wipe over stationary rock moves alpha, but not the texture.
        if (wall.isConnected && !rock.getImageData(471,550,1,1).data[3]) {
          const line = rock.getImageData(471,0,1,550).data;
          let y = 549;
          while (y >= 0 && line[4*y+3] < 240) y--;
          // After the shaft reaches its stable lighting, compare like with like.
          if (y > 150 && y < 400 && (!anchor || anchor.y-y > 110)) {
            const strip = line.slice(4*(y-144),4*(y-24));
            if (!anchor) anchor = {y, strip};
            else if (!travel) {
              const err = strip.reduce((sum,v,i)=>sum+Math.abs(v-anchor.strip[i]),0);
              travel = {from:anchor.y, to:y, error:err/strip.length};
            }
          }
        }
        if (JSON.stringify(before)!==JSON.stringify(pixels(fixed))) fixedPlate=false;
        if (!rock.getImageData(471,550,1,1).data[3] && rock.getImageData(471,94,1,1).data[3]) bottomFirst=true;
      }
      return {travel,fixedPlate,bottomFirst,rise,before,gaps:pixels(gaps)};
    });
    // Sample the steady loop as well as the actual reveal on the DM's signal.
    await view.waitForTimeout(3200);
    assert.equal(await view.locator("#homeDescent").count(),1);
    await dm.click("#btnNext");
    const result = await frames;
    console.log("rock edge and texture", result.travel);
    assert.ok(result.travel?.error < 1, "rock texture travels with the edge");
    assert.ok(result.fixedPlate && result.before.every(p=>p[3]===255),"cage and riders stay opaque and fixed");
    assert.ok(result.gaps.every(p=>p[3]===0),"the same vista continues below the rail");
    assert.ok(result.bottomFirst,"rock clears from below, not an all-screen cut");
    assert.ok(result.rise.every(v=>v>35),"both cables, winding and teeth travel upward: "+result.rise);
    await view.waitForSelector('#homeAperture[data-ready="true"]');
    assert.equal(await view.locator('#stillPlane[data-camera="release"]').count(),0);
    const checkParked = async () => {
      await view.waitForSelector('#homeDescent',{state:"detached"});
      await view.waitForSelector('#homeAperture[data-ready="true"]');
      const parked = await view.evaluate(async () => {
        const source = new Image();
        source.src = "/media/stills/E01-ST-003-r01.webp";
        await source.decode();
        const ref = document.createElement("canvas");
        ref.width = 148; ref.height = 261;
        const ctx = ref.getContext("2d");
        ctx.drawImage(source,-1524,-680);
        const base = ctx.getImageData(0,0,148,261).data;
        const actual = document.querySelector("#homeAperture").getContext("2d").getImageData(1524,680,148,261).data;
        return base.every((v,i)=>actual[i]===v);
      });
      assert.ok(parked,"the drum parks on the unaltered A2 pixels");
    };
    await checkParked();
    for (const skip of [true,false]) {
      await dm.click('[data-jump-chap="home"]');
      await view.waitForSelector('img.visible[src*="ST-003"]');
      await dm.waitForTimeout(420);
      await dm.click("#btnNext");
      await view.waitForSelector("#homeDescent");
      await dm.waitForTimeout(500);
      if (skip) await dm.click("#btnNext");
      else await view.emulateMedia({reducedMotion:"reduce"});
      await checkParked();
    }
    assert.deepEqual(errors,[]);
    console.log("PASS: HOME stationary 003 foreground, clear rail gaps, upward movement (px)", result.rise);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
