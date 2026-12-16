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
