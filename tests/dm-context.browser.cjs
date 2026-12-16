// Run against session-console/serve.py. Only the DM window sends actions.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const [width, height, storage] of [[1024,600,false], [854,480,true]]) {
      const ctx = await browser.newContext({viewport:{width,height},reducedMotion:"reduce"});
      ctx.setDefaultTimeout(8000);
      if (storage) await ctx.addInitScript(() => { window.BroadcastChannel = undefined; });
      const errors = [];
      ctx.on("page", p => p.on("pageerror", error => errors.push(error.message)));
      const dm = await ctx.newPage();
      await dm.goto(base + "/dm.html");
      const click = s => dm.locator(s).first().click();
      const jump = chapter => click('[data-jump-chap="' + chapter + '"]');
      const [pl] = await Promise.all([dm.waitForEvent("popup"),click("#btnLaunchProj")]);
      await pl.setViewportSize({width:854,height:480});
      const visible = id => pl.locator('.img-layer.visible[src*="ST-' + id + '-"]').waitFor();
      const black = () => pl.locator('#stage[data-mode="blackout"]').waitFor({state:"attached"});
      const state = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
      const output = () => pl.evaluate(() => JSON.parse(localStorage.ruosuen_e01_projector_state_v1));
      const text = (id, pattern) => dm.waitForFunction(([id, pattern]) =>
        new RegExp(pattern).test(document.getElementById(id).textContent), [id, pattern]);

      await text("liveProjection","^黒画面$");
      await jump("cave"); await visible("007v");
      await click('[data-cave-tab="combat"]'); await click('[data-dmg="5"]');
      await dm.fill("#wolfDmgInput","17");
      const before = await state(), projected = await output();
      const primaryScroll = await dm.locator(".stage-primary>.scroll-pane").evaluate(el => el.scrollTop);
      await text("livePlace","洞窟");
      await click("#btnReferenceDesk");
      await text("referencePlace","洞窟");
      await dm.fill("#referenceQuery","地図を買わないと地下へ行けない？");
      await text("referencePlace","全場面の検索");
      assert.match(await dm.locator("#referenceResults").innerText(),/地図を買わない/);
      await dm.selectOption("#referenceScene","intro");
      await text("referencePlace","導入");
      await dm.locator("#referenceResults .qa-item").first().waitFor();
      assert.match(await dm.locator("#referenceResults").innerText(),/地図を買わない/);
      await dm.locator("#referenceQuery").press("ArrowRight");
      assert.deepEqual(await state(),before);
      assert.deepEqual(await output(),projected);
      await dm.keyboard.press("Escape");
      await dm.locator("#referenceDesk").waitFor({state:"hidden"});
      assert.equal(await dm.locator("#wolfDmgInput").inputValue(),"17");
      assert.equal(await dm.evaluate(() => document.activeElement.id),"wolfDmgInput");
      assert.equal(await dm.locator(".stage-primary>.scroll-pane").evaluate(el => el.scrollTop),primaryScroll);
      await text("referencePlace","^今の場面$");
      await dm.locator("#wolfDmgInput").press("Enter");
      assert.equal((await state()).wolfHp,30);
      await click("#btnWolfUndo"); assert.equal((await state()).wolfHp,47);

      await jump("town"); await visible("002");
      await click(".pin-drawer>summary"); await click('[data-pin-media="E01-ST-027"]');
      await visible("027"); await text("liveProjection","^差し込み：市場$");
      await text("livePlace","モグラの寝床");
      await click("#btnPrev"); await visible("002");
      await text("liveProjection","モグラの寝床");

      // A question while choosing the route must not dismiss or execute it.
      await click("#btnNext");
      const route = dm.locator("#destination");
      await route.waitFor();
      const townState = await state(), townOutput = await output();
      await click("#destination [data-route-reference]");
      await dm.locator("#referenceDesk").waitFor();
      assert.equal(await dm.locator("#btnReturnToStage").innerText(), "選択に戻る");
      await dm.fill("#referenceQuery","地図を買わないと地下へ行けない？");
      await dm.locator("#referenceResults .qa-item").first().waitFor();
      await dm.keyboard.press("Enter"); // Search cannot take the selected route.
      assert.ok(await route.isVisible());
      assert.deepEqual(await state(),townState);
      assert.deepEqual(await output(),townOutput);
      await dm.keyboard.press("Escape");
      assert.equal(await dm.evaluate(() => document.activeElement.hasAttribute("data-route-reference")),true);
      const towerChoice = route.locator('[data-route="garland_tower"]');
      await towerChoice.focus();
      await dm.keyboard.press("r");
      await dm.locator("#referenceDesk").waitFor();
      await click("#btnReturnToStage");
      assert.equal(await dm.evaluate(() => document.activeElement.dataset.route),"garland_tower");
      await click('[data-route="garland_tower"]');
      await visible("021");

      await jump("lake"); await visible("010");
      await pl.route("**/E01-ST-013-*.webp", route => route.abort());
      await click('[data-shot="013"]');
      await text("liveProjection","^読込失敗：黒画面$"); await black();
      await pl.unroute("**/E01-ST-013-*.webp");
      await click("#btnRetryImage"); await visible("013");
      await dm.waitForFunction(() => !document.getElementById("liveProjection").textContent.includes("未確認") &&
        document.getElementById("projectionError").hidden);

      await jump("whale"); await visible("013");
      await click("#btnTimerGo"); await text("btnReferenceDesk","質問で停止");
      await dm.waitForFunction(() => document.getElementById("whaleTimerReadout").textContent !== "20s");
      await click("#btnReferenceDesk");
      const remaining = (await state()).timerSec;
      assert.ok(remaining > 0 && remaining < 20);
      await click("#btnReferenceBlackout"); await black();
      await text("liveProjection","^黒画面$");
      await click("#btnReturnToStage");
      await dm.waitForTimeout(1150);
      assert.equal((await state()).timerSec,remaining);
      await click("#btnBlackout");
      await jump("epilogue"); await visible("017");
      await click("#btnReferenceDesk");
      await text("referencePlace","終幕");
      await dm.locator("#referenceResults .qa-item").first().waitFor();
      assert.match(await dm.locator("#referenceResults").innerText(),/ラウル/);
      await click("#btnReturnToStage");
      await visible("017");

      // The same pause is available before committing a return from the lake.
      await jump("lake"); await visible("010");
      await click('[data-shot="013"]'); await visible("013");
      await jump("return"); await visible("013");
      await click('[data-beat-select="1"]');
      await click("#btnNext");
      const lakeState = await state(), lakeOutput = await output();
      await click("#destination [data-route-reference]");
      await dm.locator("#referenceDesk").waitFor();
      await dm.selectOption("#referenceScene","intro");
      await dm.keyboard.press("Escape");
      assert.ok(await route.isVisible());
      assert.deepEqual(await state(),lakeState);
      assert.deepEqual(await output(),lakeOutput);
      await dm.locator("#confirmReturn").click();
      await visible("006");

      // No-visit D has a saved blackout while its explicit one-shot Fin image is visible.
      await jump("whale");
      await click('[data-beat-select="1"]');
      await click('[data-whale-link="D"]');
      await jump("return");
      await click('[data-beat-select="2"]');
      await click('[data-finish="skip"]');
      await black();
      assert.ok((await state()).skippedVisit && (await state()).blackout);
      assert.equal(await dm.locator("[data-movie], #btnVlcBlack").count(),0);
      await click("#btnFinale");
      await pl.locator("#finMark").waitFor();
      await text("liveProjection","^終幕画面$");
      const noVisit = await state();
      await click("#btnReferenceDesk");
      assert.equal(await dm.locator("#btnReferenceBlackout").isEnabled(),true,
        "While Fin is actually showing, saved no-visit blackout must not block emergency stop");
      if (storage) await click("#btnReferenceBlackout");
      else {
        await dm.locator("#btnReferenceBlackout").focus();
        await dm.keyboard.press("b");
      }
      await black();
      await text("liveProjection","^黒画面$");
      assert.ok(await dm.locator("#btnReferenceBlackout").isDisabled());
      assert.equal(await pl.locator('#finMark:visible, .img-layer.visible').count(),0);
      await dm.locator("#btnReturnToStage").focus();
      await dm.keyboard.press("b");
      await black(); // A second B inside read-only reference cannot unblank the projector.
      await click("#btnReturnToStage");
      assert.deepEqual(await state(),noVisit);
      assert.equal(await pl.locator('#finMark:visible, .img-layer.visible[src*="ST-017-"]').count(),0);
      assert.equal(await dm.evaluate(() => document.documentElement.scrollWidth),width);
      assert.deepEqual(errors,[]);
      console.log("PASS: " + width + "×" + height, storage ? "Storage" : "BroadcastChannel",
        "cross-scene reference, exact interruption return, visibly connected shot, error+retry, pause and blackout");
      await ctx.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
