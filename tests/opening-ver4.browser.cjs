// Run with serve.py, Node and Playwright. Real-time media, no clock or DOM substitution.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";
const score = fs.readFileSync(__dirname + "/../dm/episode-01/session-console/FULL_SESSION_DIRECTION_BLUEPRINT.md", "utf8");
const order = "01 02 03 04 05 06 T1 T2 B1 T3 B2 T4 B3 T5 B4 T6 T7 B5 T8".split(" ").map(k => "OP-" + k);
const short = process.env.INTERRUPTS === "1";

(async () => {
  const rows = (await (await fetch(base + "/api/assets")).json()).ver4;
  assert.deepEqual(rows.map(c => c.id), order);
  const narration = score.split("### 3.2 ")[1].split("### 3.3 ")[0].split(/\r?\n\r?\n/)
    .map(part => [...part.matchAll(/^> (.+)$/gm)].map(m => m[1].trim()).join("")).filter(Boolean);
  assert.deepEqual(rows.slice(0,6).map(c => c.text), narration);
  for (const row of rows.slice(6)) {
    if (row.id === "OP-T3") { assert.equal(row.src, null); continue; }
    assert(score.includes("| " + row.id + " | " + row.speaker + " | " + row.text + " |"));
    assert.equal(row.actor, row.id.startsWith("OP-B") ? "bell" : "tucker");
  }
  for (const forbidden of ["OP-T3", "previews", "master", "01", "ver4_b1_bell.mp3"]) {
    assert.equal((await fetch(base + "/media/voice/ver4/" + forbidden)).status,404);
  }

  const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args:["--disable-webgl"]});
  try {
    const c = await browser.newContext({viewport:short ? {width:390,height:844} : {width:1280,height:720},
      reducedMotion:short ? "reduce" : "no-preference"});
    const errors = [], requests = [];
    await c.route("**/*", r => r.request().url().startsWith(base + "/") ? r.continue() : r.abort());
    c.on("page", p => p.on("pageerror", e => errors.push(e.message)));
    c.on("request", r => {
      if (r.url().startsWith(base + "/media/voice/")) requests.push(r.frame().url());
      else if (r.url().startsWith("http") && !r.url().startsWith(base)) errors.push(r.url());
    });
    if (process.env.STORAGE_ONLY) await c.addInitScript(() => { window.BroadcastChannel = undefined; });
    const dm = await c.newPage();
    dm.setDefaultTimeout(10000);
    dm.on("console", m => { if(m.text().startsWith("voice:")) console.log(m.text()); });
    await dm.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      window.played = [];
      HTMLMediaElement.prototype.play = function() {
        if (this.src.includes("/media/voice/")) {
          window.speech = this;
          if (!this.watched) {
            this.watched = true;
            for (const event of ["playing","pause","ended","error"]) {
              this.addEventListener(event, () => console.log("voice:", this.src.split("/").at(-1), event,
                this.currentTime.toFixed(3), performance.now().toFixed(0)));
            }
            this.addEventListener("playing", () => played.push(this.src.split("/").at(-1)), {once:true});
          }
        }
        return play.call(this);
      };
    });
    await dm.goto(base + "/dm.html");
    const click = x => dm.locator(x).first().click();
    const next = async () => { await dm.waitForTimeout(430); await click("#btnNext"); };
    const [p] = await Promise.all([dm.waitForEvent("popup"),click("#btnLaunchProj")]);
    await p.setViewportSize({width:854,height:480});
    await dm.waitForFunction(() => document.querySelector("#projConnBadge").textContent === "接続中");
    const at = (id, mode) => dm.waitForFunction(([id, mode]) => {
      const panel = document.getElementById("v4Controls");
      return panel && !panel.hidden && panel.dataset.id === "OP-" + id && panel.dataset.mode === mode;
    }, [id, mode], {timeout:30000, polling:25}).catch(async e => {
      console.error("Waiting for",id,mode,await dm.locator("#workspace").innerText(),errors);
      throw e;
    });
    const lines = () => dm.evaluate(() => window.played);
    const op = p.frameLocator("#webappFrame");
    const offlineEffects = await dm.evaluate(async () => {
      const { AmbienceEngine } = await import("/assets/ambience.js");
      const { playOpeningWindSE } = await import("/assets/opening-se.js");
      const render = async setup => {
        const ctx = new OfflineAudioContext(1, 3 * 48000, 48000);
        await setup(ctx);
        return (await ctx.startRendering()).getChannelData(0);
      };
      const quiet = await render(ctx => {
        // Exercise the active preset bus without waiting for a scheduled one-shot.
        Object.defineProperty(ctx, "state", { get: () => "running" });
        const room = new AmbienceEngine();
        room.attach(ctx);
        room.update({ presetId:"E01-ST-002", enabled:true, volume:.35, muted:false, ducked:false });
        // The scheduled sporadic sounds are not part of a background floor measurement.
        clearTimeout(room.timer);
      });
      const air = await render(ctx => playOpeningWindSE(ctx));
      const disabled = await render(ctx => playOpeningWindSE(ctx,ctx.destination,0));
      return { quiet:quiet.every(x=>x===0), off:disabled.every(x=>x===0),
        begins:air.findIndex(x=>x!==0)/48000,
        audible:air.some(x=>Math.abs(x)>.001),
        ends:air.subarray(2.10*48000).every(x=>Math.abs(x)<1e-10) };
    });
    assert.deepEqual({quiet:offlineEffects.quiet,off:offlineEffects.off,audible:offlineEffects.audible,ends:offlineEffects.ends},
      {quiet:true,off:true,audible:true,ends:true});
    assert.ok(offlineEffects.begins>=.18 && offlineEffects.begins<.20, "finite opening wind attack");
    // The same overlay stays on for all four PCs. Wait for this turn’s own cue
    // before observing the exchange, not a late PC transition sound.
    const waitForPC = n => op.locator("#partyOverlay.on #pcSpotlight.show #pcSpotRole")
      .filter({hasText:"PC " + n}).waitFor();
    const watchInn = () => op.locator("#innTucker").evaluate(canvas => {
      // Observe the existing stage without changing any of its presentation state.
      const counts = window.innEvents = {paper:0, door:0, sounds:0};
      new MutationObserver(records => {
        for (const m of records) {
          if (m.type === "childList") {
            for (const added of m.addedNodes) if (added.matches?.(".taken-slip")) counts.paper++;
          } else if (m.target === canvas && canvas.dataset.pose === "5" && m.oldValue !== "5") counts.door++;
        }
      }).observe(canvas.parentNode,{childList:true,subtree:true,attributeOldValue:true,attributeFilter:["data-pose"]});
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function(...args) { counts.sounds++; return start.apply(this,args); };
      return performance.timeOrigin;
    });
    const checkInn = async (origin, motion) => {
      const actual = await op.locator("#innTucker").evaluate(() => ({origin:performance.timeOrigin,...window.innEvents}));
      assert.deepEqual(actual,{origin, paper:1, door:motion ? 1 : 0, sounds:0});
      console.log("PASS: one inn frame, one notice removed, door poses:",actual.door,"projector oscillators:",actual.sounds);
    };
    const guided = process.env.GUIDED_PLAYBACK === "1";
    await click("#btnLaunchAudio"); await click(guided ? "#btnGuidedStart" : "#btnLaunchStart");
    await op.locator("#titleOverlay.on .title-common").filter({hasText:/^Ruosuen$/}).waitFor();
    // A missing atlas falls back to a usable still. Catch that silent regression in rehearsal.
    await op.locator('#titleLiving.on canvas[data-camper][data-cel]').nth(3).waitFor();
    const cast = await op.locator('#titleLiving canvas[data-camper]').evaluateAll(actors =>
      actors.map(c => c.dataset.camper).sort());
    assert.deepEqual(cast, ["farseek", "oliver", "priest", "rolan"]);
    if (!short) {
      if (!guided) await click("#btnApplySuggestedBgm");
      await dm.waitForFunction(() => document.querySelector("#bgmSelect").value === "waltz");
    }
    await next();
    await at("01","ready");
    await op.locator("#regionalOverlay.on").waitFor();
    if (short) {
      await p.reload();
      await op.locator("#regionalOverlay.on").waitFor({timeout:6000});
    }
    assert.deepEqual(await lines(),[]);
    if (short) await dm.route("**/media/voice/ver4/OP-02", r => r.abort());
    if (short) {
      await click("#v4Play"); await at("01","playing");
      assert(await dm.evaluate(() => document.body.scrollWidth <= innerWidth));
      await dm.waitForTimeout(600); await click("#v4Play"); await at("01","paused");
      const t = await dm.evaluate(() => speech.currentTime);
      await dm.waitForTimeout(500);
      assert.equal(await dm.evaluate(() => speech.currentTime),t);
      await click("#v4Play"); await at("01","playing"); await dm.waitForTimeout(300);
      assert(await dm.evaluate(t => speech.currentTime > t,t));
      await click("#btnDuck"); await click("#btnMute"); await at("01","paused"); await click("#btnMute");
      assert.equal(await dm.locator("#bgmStatusBadge").innerText(),"小声");
      await click("#v4Play"); await at("01","playing"); await click("#btnBlackout");
      await click("#btnBlackout"); await at("01","paused");
      await click("#v4Play"); await at("01","playing");
      const extra = await c.newPage();
      await extra.goto(base + "/projector.html");
      await extra.locator("#webappFrame.visible").waitFor();
      await extra.close({runBeforeUnload:true}); await dm.waitForTimeout(450);
      assert.equal(await dm.evaluate(() => speech.paused),false);
      await p.reload(); await at("01","paused");
      await op.locator("#regionalOverlay.on").waitFor({timeout:6000});
      await p.goto(base + "/field-guide.html");
      await dm.waitForFunction(() => document.querySelector("#projConnBadge").textContent === "未接続");
      await dm.locator("#projectionDisconnected:not([hidden])").waitFor();
      await dm.locator("#btnReconnectProjector").waitFor();
      await p.goto(base + "/projector.html");
      await op.locator("#regionalOverlay.on").waitFor({timeout:6000});
      await dm.waitForFunction(() => document.getElementById("projectionDisconnected")?.hidden === true);
      assert(await dm.evaluate(() => speech.paused));
      // Independent voice volume slider + localStorage persistence + replay current line
      await dm.locator("#v4Volume").fill("0.75");
      await dm.locator("#v4Volume").dispatchEvent("input");
      assert.equal(await dm.evaluate(() => localStorage.getItem("ruosuen_e01_voice_volume")), "0.75");
      assert.equal(await dm.locator("#voiceVolume").inputValue(), "0.75");
      await click("#v4Replay"); await at("01","playing");
      assert.ok(await dm.evaluate(() => speech.currentTime < 2.0), "replay restarts current line");
      await at("01","ended"); await next(); await at("02","failed"); await click("#v4Live");
      await at("02","live");
      await p.locator('.img-layer.visible[src*="ST-030-"]').waitFor();
      assert.match(await dm.locator("#v4Speaker").innerText(), /魔石と冒険/);
      assert.match(await dm.locator("#v4Script").innerText(), /地下へ向かう冒険者たち/);
      await next(); await at("03","live");
      await p.locator('.img-layer.visible[src*="ST-027-"]').waitFor();
      // Left arrow / Prev steps back 1 cut inside Ver.4 (OP-03 -> OP-02) instead of jumping to Cue 0
      await click("#btnPrev"); await at("02","live");
      // Return to audio from live mode (OP-03 has valid audio)
      await next(); await at("03","live");
      await click("#v4ReturnAudio"); await at("03","playing");
      await click("#v4Play"); await at("03","paused");
      await dm.reload();
      await dm.locator("#workspace .scene-head.blackout").waitFor();
      await click("#btnBlackout");
      await at("01","ready"); assert.deepEqual(await lines(),[]);
      await click("#v4Live");
      for (let n = 0; n < 9; n++) await next();
      await waitForPC(4);
      const origin = await watchInn();
      await next(); await at("T1","playing"); await click("#v4Hold");
      await at("B1","paused"); assert(await dm.evaluate(() => speech.paused));
      await click("#v4Play"); await at("B1","playing"); await click("#v4Live");
      await at("B1","live"); await op.locator("#prologueCaption.on").waitFor({state:"detached"}); await next(); await at("T3","live");
      await checkInn(origin,false);
      await click('[data-jump-chap="town"]'); await dm.waitForTimeout(2000);
      assert.deepEqual(await lines(),["OP-T1","OP-T2","OP-B1"]);
      assert(await dm.evaluate(() => speech.paused));
      // Preflight check inside ⚙ popover + DATA.meta single source
      await click("#btnSetup");
      await click("#btnPreflight");
      await dm.locator('#preflightResult[data-status="ok"]').waitFor();
      assert.equal(await dm.locator("#consoleVerBadge").innerText(), "v3.4-rc1");
      assert.equal(await dm.locator("#helpDuckPct").innerText(), "28%");
      console.log("PASS: narrow, stop/resume, mute, blackout, reconnect toast, voice slider, replay, 1-cut prev, return-to-audio, preflight, failed media, live, reload, break wait and exit");
    } else {
      // OP-01: zoom into Ruosuen completes BEFORE narration starts, then captions appear in bottom band.
      const zoomStart = Date.now();
      await click("#v4Play");
      await at("01","gap");
      assert.match(await dm.locator("#v4State").innerText(), /都市へズーム中/);
      await op.locator("#regionalView.zoom").waitFor();
      assert.deepEqual(await lines(), []);
      assert.equal(await p.locator("#projCaption.on").count(), 0);
      await at("01","playing");
      assert.ok(Date.now() - zoomStart >= 4300, "narration must wait until city zoom finishes");
      const zoomScale = await op.locator("#regionalView").evaluate(el => {
        const m = getComputedStyle(el).transform.match(/matrix\(([^,]+)/);
        return m ? Number(m[1]) : 1;
      });
      assert.ok(zoomScale >= 2.2, "city zoom scale must be >= 2.2, got " + zoomScale);
      for (let n = 1; n <= 6; n++) {
        if (n > 1) {
          await next();
          await at("0" + n,"playing");
        }
        if (n >= 2 && n <= 4) {
          await p.locator('.img-layer.visible[src*="ST-'+ ["030","027","029"][n-2] +'-"]').waitFor();
        }
        const caption = p.locator("#projCaption.on.op-band");
        if (n === 1) {
          await caption.filter({hasText:/^大地を深く裂く、巨大な谷。$/}).waitFor();
          const box = await caption.boundingBox();
          assert.ok(box.y > 350, "caption must sit in bottom band, got y=" + box.y);
          assert.ok(Math.abs(box.width - 854) <= 2, "bottom band must match viewport width, got width=" + box.width);
          assert.ok(box.y + box.height >= 478 && box.y + box.height <= 492, "bottom band must anchor to bottom edge, got bottom=" + (box.y + box.height));
          await caption.filter({hasText:/^その両岸に築かれた街。$/}).waitFor();
          assert.ok(await dm.evaluate(() => speech.currentTime >= 4.9));
        }
        if (n === 2) {
          await p.waitForFunction(() => Number(document.querySelector("#opCrystalGlow").style.opacity) > .35);
          assert.ok(await dm.evaluate(() => speech.currentTime >= 5 && speech.currentTime < 7.8));
          assert.match(await caption.innerText(), /魔石や品々/);
        }
        if (n === 5) {
          await p.locator('#stage[data-mode="blackout"]').waitFor({state:"attached"});
          assert.equal(await p.locator("#projTitleCard.on").count(),0);
        }
        if (n === 6) {
          const card = p.locator("#projTitleCard.on");
          assert.equal(await card.count(),0);
          await card.filter({hasText:/^モグラの寝床$/}).waitFor();
          assert.ok(await dm.evaluate(() => speech.currentTime >= 1.25 && speech.currentTime < 2.78));
          await op.locator("#innLiving").waitFor({state:"attached"});
          await op.locator('#innGuests[data-actor="dragonborn"]:not([hidden])').waitFor();
          assert.equal(await card.count(),0);
          assert.equal(await op.locator("#partyOverlay.on").count(),0);
        }
        await at("0" + n,"ended");
        assert.equal(await dm.locator("#bgmSelect").inputValue(),"theme");
        console.log("cut",n,await dm.evaluate(() => speech.currentTime));
      }
      for (let n = 2; n <= 5; n++) {
        await next();
        await waitForPC(n - 1);
        assert.equal((await lines()).length,6);
      }
      const origin = await watchInn();
      await next();
      for (const item of rows.slice(6)) {
        await at(item.id.slice(3),item.src ? "playing" : "gap");
        if (item.src) {
          await op.locator("#capLine").filter({hasText:item.text}).waitFor({timeout:1500});
          assert.equal(await op.locator("#capSpeaker").innerText(), item.speaker);
        } else assert(await dm.evaluate(() => speech.paused));
        assert.equal(await dm.locator("#bgmStatusBadge").innerText(),"声を優先");
        if (item.id === "OP-B2") assert.equal(await dm.locator("#bgmSelect").inputValue(),"plaza");
        console.log(item.id, await dm.evaluate(() => speech.duration));
      }
      await at("T8","ended"); await dm.waitForTimeout(1000);
      await checkInn(origin,true);
      assert.deepEqual(await lines(),order.filter(x => x !== "OP-T3"));
      assert((await dm.locator("#v4State").innerText()).includes("返答"));
      await next(); await p.locator('.img-layer.visible[src*="ST-002-"]').waitFor();
      if (guided) {
        assert.match(await dm.locator(".playback-script").innerText(), /花便りの依頼/);
        assert.equal(await dm.locator("#bgmSelect").inputValue(), "plaza");
        // This performance deliberately disables WebGL. The first live
        // conversation must still display both faces without loading a rig.
        await p.waitForFunction(() => ["bell","tucker"].every(id => {
          const img = document.querySelector('#portraitLayer img[data-id="' + id + '"].on-stage');
          return img?.naturalWidth && +getComputedStyle(img).opacity === 1;
        }));
        assert.equal(await p.locator("#portraitLayer .live-actor").count(), 0);
        await next();
        assert.match(await dm.locator(".playback-script").innerText(), /花とは別の仕事/);
      }
      console.log("PASS: 6 independent cuts, 4 PC turns, 1 continuous 12-line exchange + T3, stop at T8");
    }
    assert(requests.length && requests.every(url => url.endsWith("/dm.html")));
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
