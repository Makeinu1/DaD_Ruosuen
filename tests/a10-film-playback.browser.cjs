// Issue #276: verify HTTP Range A10 streaming, lake preload, 1-click direct playback in projector.html,
// pause/resume, [B] instant stop, automatic return to E01-ST-015 on ended, safe VLC fallback, and manastone SE button.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";

(async () => {
  // 1) Verify serve.py HTTP Range (206 / suffix / 416) and HEAD support directly.
  const assets = await (await fetch(base + "/api/assets")).json();
  const health = await (await fetch(base + "/api/health")).json();
  assert.equal(assets.a10Film?.available, true, "local A10 film should be detected by serve.py");
  assert.equal(assets.a10Film?.url, "/media/film/a10.mp4");
  assert.equal(health.a10Film?.available, true);
  const totalBytes = assets.a10Film.bytes;
  assert.ok(totalBytes > 10_000_000, "A10 MP4 size sanity");

  const headRes = await fetch(base + "/media/film/a10.mp4", { method: "HEAD" });
  assert.equal(headRes.status, 200);
  assert.equal(headRes.headers.get("accept-ranges"), "bytes");
  assert.equal(headRes.headers.get("content-type"), "video/mp4");
  assert.equal(Number(headRes.headers.get("content-length")), totalBytes);

  const partialRes = await fetch(base + "/media/film/a10.mp4", { headers: { Range: "bytes=0-1023" } });
  assert.equal(partialRes.status, 206);
  assert.equal(partialRes.headers.get("content-range"), `bytes 0-1023/${totalBytes}`);
  assert.equal((await partialRes.arrayBuffer()).byteLength, 1024);

  const suffixRes = await fetch(base + "/media/film/a10.mp4", { headers: { Range: "bytes=-512" } });
  assert.equal(suffixRes.status, 206);
  assert.equal(suffixRes.headers.get("content-range"), `bytes ${totalBytes - 512}-${totalBytes - 1}/${totalBytes}`);
  assert.equal((await suffixRes.arrayBuffer()).byteLength, 512);

  const badRangeRes = await fetch(base + "/media/film/a10.mp4", { headers: { Range: `bytes=${totalBytes + 10}-` } });
  assert.equal(badRangeRes.status, 416);
  assert.equal(badRangeRes.headers.get("content-range"), `bytes */${totalBytes}`);
  console.log("PASS serve.py HEAD / 206 Partial Content / suffix / 416 Range Not Satisfiable");

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ["--mute-audio", "--autoplay-policy=no-user-gesture-required"]
  });

  try {
    // 2) Full happy path: lake preload -> whale A -> 1-click A10 direct play -> pause/resume -> [B] stop -> re-play -> ended auto-return to 015
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: "ja-JP", reducedMotion: "reduce" });
    ctx.setDefaultTimeout(12000);
    const errors = [];
    ctx.on("page", p => p.on("pageerror", e => errors.push(e.message)));
    const dm = await ctx.newPage();
    const click = sel => dm.locator(sel).first().click();
    const dmState = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
    const plState = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_projector_state_v1));

    await dm.goto(base + "/dm.html");
    const [pl] = await Promise.all([dm.waitForEvent("popup"), click("#btnLaunchProj")]);
    await click("#btnLaunchAudio");
    await click("#btnGuidedStart");

    // Check manastone SE replay button appears after Relentless Spit and never during rescue.
    await click('[data-jump-chap="cave"]');
    await click('[data-shot="009v"]');
    await click('[data-art="wolf"]');
    await click('[data-cave-tab="combat"]');
    assert.equal(await dm.locator("#btnManastoneSe").count(), 0);
    const dmg = dm.locator("#wolfDmgInput");
    await dmg.fill("85");
    await dmg.press("Enter");
    assert.equal(await dm.locator("#btnManastoneSe").count(), 1);
    await click("#btnManastoneSe");
    await click("#btnWolfUndo");
    assert.equal(await dm.locator("#btnManastoneSe").count(), 0);
    console.log("PASS manastone SE trigger & manual replay button visibility");

    // Enter lake -> verify A10 metadata preload in projector.html
    await click('[data-jump-chap="lake"]');
    await pl.waitForFunction(() => {
      const v = document.getElementById("filmVideo");
      return v && v.getAttribute("src") === "/media/film/a10.mp4" && v.readyState >= 1;
    });
    assert.equal(await pl.evaluate(() => document.getElementById("filmVideo").paused), true, "preload must stay silent & paused");
    console.log("PASS lake arrival preloads A10 metadata/first frame silently");

    // Advance to whale -> choose A -> Beat 3 shows primary #btnPlayA10 and fallback #btnVlcBlack
    await click('[data-jump-chap="whale"]');
    await click('[data-beat-next="1"]');
    await click('[data-whale-link="A"]');
    await click('[data-beat-next="2"]');
    assert.equal(await dm.locator("#btnPlayA10").count(), 1);
    assert.equal(await dm.locator("#btnVlcBlack").count(), 1);

    // 1-click direct screening
    await click("#btnPlayA10");
    await dm.locator("#directFilmCard").waitFor({ state: "visible" });
    await pl.waitForFunction(() => {
      const v = document.getElementById("filmVideo");
      return document.getElementById("stage").dataset.mode === "film" &&
        v.classList.contains("visible") && !v.paused && v.readyState >= 2;
    });
    assert.equal(await dm.locator("#bgmSelect").evaluate(el => el.value), "silent");

    // Pause & resume via DM controls
    await click("#btnFilmPause");
    await pl.waitForFunction(() => document.getElementById("filmVideo").paused === true);
    await dm.locator("#btnFilmPause").filter({ hasText: "再開" }).waitFor();
    await click("#btnFilmPause");
    await pl.waitForFunction(() => document.getElementById("filmVideo").paused === false);
    console.log("PASS 1-click A10 direct playback + pause/resume");

    // [B] emergency blackout immediately stops video and clears mode to blackout
    await dm.keyboard.press("b");
    await pl.waitForFunction(() => {
      const v = document.getElementById("filmVideo");
      return document.getElementById("stage").dataset.mode === "blackout" && v.paused && !v.classList.contains("visible");
    });
    assert.equal(await dm.locator("#directFilmCard").count(), 0);
    assert.equal((await dmState()).screened, "", "aborted screening must not mark screened");
    console.log("PASS [B] emergency stop immediately halts video & blackouts projector");

    // Un-blackout, start A10 again, jump near end, confirm natural 'ended' transitions to E01-ST-015
    await dm.keyboard.press("b");
    await click("#btnPlayA10");
    await pl.waitForFunction(() => !document.getElementById("filmVideo").paused && document.getElementById("stage").dataset.mode === "film");
    await pl.evaluate(() => {
      const v = document.getElementById("filmVideo");
      v.currentTime = Math.max(0, (v.duration || 81.25) - 0.25);
    });
    await dm.waitForFunction(() => {
      const st = JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32);
      const plSt = JSON.parse(localStorage.ruosuen_e01_projector_state_v1);
      return st.screened === "A" && st.scattered === true && plSt.mediaId === "E01-ST-015";
    }, { timeout: 10000 });
    assert.equal((await plState()).mode, "image");
    assert.equal((await plState()).mediaId, "E01-ST-015");
    assert.equal(await pl.evaluate(() => document.getElementById("filmVideo").paused), true);
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log("PASS A10 ended automatically returns smoothly to E01-ST-015");

    // 3) Static / Cloudflare Pages fallback: when /api/assets says a10Film.available = false, VLC UI is shown with no errors.
    const cfCtx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: "ja-JP", reducedMotion: "reduce" });
    cfCtx.setDefaultTimeout(10000);
    const cfErrors = [];
    cfCtx.on("page", p => p.on("pageerror", e => cfErrors.push(e.message)));
    const cfDm = await cfCtx.newPage();
    await cfDm.route("**/api/assets", async route => {
      const res = await route.fetch();
      const body = await res.json();
      body.a10Film = { available: false, url: null, bytes: 0, durationSec: 81.25, file: null };
      await route.fulfill({ status: 200, contentType: "application/json; charset=utf-8", body: JSON.stringify(body) });
    });
    await cfDm.goto(base + "/dm.html");
    const [cfPl] = await Promise.all([cfDm.waitForEvent("popup"), cfDm.locator("#btnLaunchProj").click()]);
    await cfDm.locator("#btnGuidedStart").click();
    await cfDm.locator('[data-jump-chap="whale"]').click();
    await cfDm.locator('[data-beat-next="1"]').click();
    await cfDm.locator('[data-whale-link="A"]').click();
    await cfDm.locator('[data-beat-next="2"]').click();
    assert.equal(await cfDm.locator("#btnPlayA10").count(), 0, "no direct A10 button when film is unavailable");
    assert.equal(await cfDm.locator("#btnVlcBlack").count(), 1, "VLC button must remain available");
    await cfDm.locator("#btnVlcBlack").click();
    await cfPl.waitForFunction(() => document.getElementById("stage").dataset.mode === "blackout");
    assert.deepEqual(cfErrors, []);
    await cfCtx.close();
    console.log("PASS missing A10 / static host degrades cleanly to VLC fallback");

    // 4) Runtime error fallback: when /media/film/a10.mp4 fails (404), direct play auto-switches cleanly to VLC fallback.
    const errCtx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: "ja-JP", reducedMotion: "reduce" });
    errCtx.setDefaultTimeout(10000);
    const errErrors = [];
    errCtx.on("page", p => p.on("pageerror", e => errErrors.push(e.message)));
    await errCtx.route("**/media/film/a10.mp4", route => route.fulfill({ status: 404, body: "missing" }));
    const errDm = await errCtx.newPage();
    await errDm.goto(base + "/dm.html");
    const [errPl] = await Promise.all([errDm.waitForEvent("popup"), errDm.locator("#btnLaunchProj").click()]);
    await errDm.locator("#btnGuidedStart").click();
    await errDm.locator('[data-jump-chap="whale"]').click();
    await errDm.locator('[data-beat-next="1"]').click();
    await errDm.locator('[data-whale-link="A"]').click();
    await errDm.locator('[data-beat-next="2"]').click();
    await errDm.locator("#btnPlayA10").click();
    await errDm.locator("#afterFilmPetals").waitFor({ state: "visible", timeout: 8000 });
    assert.equal((await errDm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32))).projectionHold, true);
    await errPl.waitForFunction(() => document.getElementById("stage").dataset.mode === "blackout");
    assert.deepEqual(errErrors, []);
    await errCtx.close();
    console.log("PASS broken/404 A10 automatically falls back to VLC hold screen");
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
