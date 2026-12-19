// Run against session-console/serve.py with Chromium + Playwright.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ["--enable-unsafe-swiftshader", "--mute-audio"]
  });
  const errors = [], failures = [];
  async function check(name, test) {
    const context = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: "reduce" });
    context.on("page", p => p.on("pageerror", e => errors.push(e.message)));
    try {
      const dm = await context.newPage();
      dm.setDefaultTimeout(6000);
      const click = s => dm.locator(s).first().click();
      const jump = id => click(`[data-jump-chap="${id}"]`);
      await dm.goto(base + "/dm.html");
      const [pl] = await Promise.all([context.waitForEvent("page"), click("#btnLaunchProj")]);
      await dm.bringToFront();
      await dm.waitForFunction(() => document.querySelector("#projConnBadge").textContent === "接続中");
      await click("#btnLaunchAudio");
      const projected = id => pl.locator(`.img-layer.visible[src*="ST-${id}-"]`).waitFor({ timeout: 6000 });
      await jump("cave");
      await projected("007v");
      await click('[data-cave-tab="combat"]');
      await click('[data-dmg="5"]');
      const damage = dm.locator("#wolfDmgInput");
      const query = dm.locator("#qaSearch");
      const script = dm.locator(".beat-script-details").first();
      const hp = () => dm.locator(".hp-txt").innerText();
      const safe = async () => {
        assert.match(await dm.locator("#workspace .stamp-thumb img").getAttribute("src"), /ST-007v-/);
        await projected("007v");
      };
      await test({dm, pl, click, jump, damage, query, script, hp, safe, projected, context});
      console.log("PASS",name);
    } catch(e) {
      failures.push(name);
      console.error("FAIL",name,e);
    } finally {
      await context.close();
    }
  }
  try {
    await check("C03: Q&A editing retains damage draft and independent DM details",async({dm,click,damage,query,script,hp,safe})=>{
      await script.locator("summary").click();
      await damage.pressSequentially("17");
      await click("#qaSearch");
      assert.equal(await damage.inputValue(),"17");
      await query.fill("鯨");
      assert.equal(await damage.inputValue(),"17");
      assert.equal(await script.evaluate(el=>el.open),true);
      assert.match(await hp(),/HP 47 \/ 52/);
      assert.equal(await query.evaluate(el=>el===document.activeElement),true);
      await query.press("ArrowRight");
      await query.press("Space");
      await safe();
      await dm.keyboard.press("Escape");
      assert.equal(await query.inputValue(),"");
      assert.equal(await damage.inputValue(),"17");
      const left = await damage.elementHandle();
      for (const tab of ["flavor", "npc", "qa"]) {
        await click(`[data-right-tab="${tab}"]`);
        assert.equal(await damage.inputValue(),"17",tab+" discarded unsent damage");
        assert.equal(await left.evaluate(el=>el.isConnected),true);
        assert.equal(await script.evaluate(el=>el.open),true);
        assert.match(await hp(),/HP 47 \/ 52/);
        await safe();
      }
      await query.fill("鏡");
      assert.equal(await dm.locator(".qa-item").count(),2);
    });

    await check("C03: focused summary uses native Space; arrows do not change DM/PL scene",async({dm,click,hp,safe,projected})=>{
      const summary=dm.locator(".qa-list summary").first();
      await summary.click();
      assert.equal(await summary.evaluate(el=>el.parentElement.open),true);
      await summary.press("ArrowRight");
      await safe();
      await summary.press("ArrowLeft");
      await safe();
      await summary.press("Space");
      assert.equal(await summary.evaluate(el=>el.parentElement.open),false);
      assert.match(await hp(),/HP 47 \/ 52/);

      await dm.locator("#btnNext").press("Enter");
      await dm.locator("#destination[open]").waitFor();
      await safe();
      await dm.locator("#confirmCaveExit").press("Enter");
      await projected("010");
      await dm.locator("#btnPrev").press("Enter");
      await projected("007v");
    });

    await check("D05: Chromium CDP IME commits Japanese search text exactly once",async({context,dm,query,damage,safe})=>{
      const cd = await context.newCDPSession(dm);
      const before = await dm.locator(".ref-head").innerText();
      await damage.pressSequentially("17");
      await query.click();
      for (const text of ["か","かが","かがみ","鏡"]) {
        await cd.send("Input.imeSetComposition",{text,selectionStart:text.length,selectionEnd:text.length});
        assert.equal(await query.inputValue(),text);
      }
      assert.equal(await dm.locator(".ref-head").innerText(),before);
      // CDP imeSetComposition/insertText exercises Chromium events, not an OS candidate window.
      await cd.send("Input.insertText",{text:"鏡"});
      assert.equal(await query.inputValue(),"鏡");
      assert.notEqual(await dm.locator(".ref-head").innerText(),before);
      assert.equal(await damage.inputValue(),"17");
      assert.equal(await query.evaluate(el=>el===document.activeElement),true);
      await safe();
    });

    await check("D05: approved questions and exact synonyms stay on the DM screen",async({dm,pl,query,damage,click,hp,safe})=>{
      await damage.pressSequentially("17");
      const results = dm.locator(".qa-item");
      const before = await pl.evaluate(() => localStorage.ruosuen_e01_projector_state_v1);
      for (const [text, answer] of [
        ["地図を買わないと地下へ行けない？", /道案内メモ.*加入は任意/],
        ["地図 なしで　行ける?", /口頭案内/],
        ["花を 鏡で照らしたい？", /自然の月光/],
        ["花が無い", /わざわざ行ってくれたんだな/],
        ["花　が ない?", /わざわざ行ってくれたんだな/],
        ["ラウルには会わない", /工房.*買付/],
        ["面会なし？", /買付/],
        ["タッカーって信用していいの？", /信頼できると断言せず.*買付に応じるかは自由/],
        ["狼を治療したら？", /安全に近づく方法.*友情や成功を約束しない/],
        ["鯨に魔法をかけたい", /呪文ごとに対象・射程・視界.*結果を戻さない/]
      ]) {
        await query.fill(text);
        assert.equal(await results.count(), 1, text);
        await results.locator(".ref-conditions > summary").click();
        assert.match(await results.locator(".qa-a").innerText(), answer, text);
        assert.ok(await results.evaluate(el => el.open), text);
      }
      for (const text of ["あいさつ","狼は治療しません","印刷機に魔法をかけたい","花が無いと契約違反？","ラウルに会わないわけではない"]) {
        await query.fill(text);
        assert.equal(await results.count(), 0, text);
        assert.match(await dm.locator(".qa-list").innerText(), /該当なし/);
      }
      await query.fill("鏡");
      assert.equal(await results.count(), 2);
      // #159 settled the reflected moonlight ruling. Ordinary light still cannot open a bud.
      const moon = results.filter({hasText:/自然の月光.*十分.*開花/});
      assert.equal(await moon.count(), 1);
      assert.match(await moon.textContent(), /通常の光呪文では開花しない/);
      assert.doesNotMatch(await moon.textContent(), /未(?:決|確定)/);
      assert.equal(await results.filter({hasText:/鏡.*5GP/}).count(), 1);
      await query.fill("薬");
      assert.equal(await results.count(), 3);
      assert.equal(await dm.locator(".qa-item[open]").count(), 0);
      for (const row of await results.all()) {
        await row.locator(":scope > summary").click();
        assert.equal(await dm.locator(".qa-item[open]").count(), 1);
        assert.ok(await row.locator(".ref-point").isVisible());
        assert.ok(await row.locator(".ref-spoken").isVisible());
      }
      await click('[data-qa-tag="scene"]');
      assert.equal(await query.inputValue(), "");
      assert.match(await results.first().innerText(), /狼に気づかれる/);
      assert.equal(await damage.inputValue(), "17");
      assert.match(await hp(), /HP 47 \/ 52/);
      assert.equal(await pl.evaluate(() => localStorage.ruosuen_e01_projector_state_v1), before);
      await safe();
    });

    await check("C03 control: navigation keys do not commit damage; Enter commits once",async({dm,click,damage,hp,safe})=>{
      await damage.pressSequentially("17");
      await damage.press("ArrowRight");
      await damage.press("ArrowLeft");
      await damage.press("Space");
      assert.equal(await damage.inputValue(),"17");
      assert.match(await hp(),/HP 47 \/ 52/);
      await safe();
      await damage.press("Enter");
      assert.match(await hp(),/HP 30 \/ 52/);
      assert.equal(await damage.inputValue(),"");
      await safe();
      await click("#btnWolfUndo");
      assert.match(await hp(),/HP 47 \/ 52/);
    });

    assert.deepEqual(errors,[]);
    assert.deepEqual(failures,[]);
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
