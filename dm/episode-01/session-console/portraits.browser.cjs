// Start serve.py first. Run with Node and Playwright installed.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const url = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";
const dmKey = "ruosuen_e01_dm_presenter_v32";

async function exercise(browser, storageOnly) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  ctx.on("page", page => page.on("pageerror", err => errors.push(err.message)));
  ctx.on("request", req => {
    if (/\/assets\/portraits\/(bell|tucker)_/.test(req.url())) errors.push(req.url());
  });
  if (storageOnly) await ctx.addInitScript(() => { window.BroadcastChannel = undefined; });
  const dm = await ctx.newPage();
  await dm.goto(url + "/dm.html");
  const popup = dm.waitForEvent("popup");
  await dm.locator("#btnLaunchProj").click();
  const proj = await popup;
  const remote = dm.locator(".portrait-remote");
  const action = (name, val) => remote.locator(val ? `[data-action="${name}"][data-value="${val}"]` : `[data-action="${name}"]`).click();
  const chapter = id => dm.locator(`[data-jump-chap="${id}"]`).click();
  const actor = (id, pos) => proj.locator(`#portraitLayer [data-id="${id}"][data-position="${pos}"].on-stage`);
  const empty = () => proj.waitForFunction(() => !document.querySelector("#portraitLayer img"));
  const speaker = id => proj.waitForFunction(id => document.querySelector("#portraitLayer .speaker.on-stage")?.dataset.id === id, id);

  try {
    assert.equal(await remote.count(), 0);
    await chapter("town");
    await actor("tucker", "left").waitFor();
    await actor("bell", "right").waitFor();
    await action("clear");
    await empty();
    await proj.locator("#portraitLayer").evaluate(layer => {
      window.maxPortraitCount = layer.childElementCount;
      new MutationObserver(() => {
        window.maxPortraitCount = Math.max(window.maxPortraitCount, layer.childElementCount);
      }).observe(layer, { childList: true });
    });
    const order = () => remote.locator('[data-action="select"]').evaluateAll(els => els.map(el => el.dataset.value));
    assert.deepEqual((await order()).slice(0, 3), ["bell", "tucker", "mob_innkeeper"]);
    await action("place", "left");
    await action("face", "bell_rush");
    await action("select", "tucker");
    // A newly connected display can ask for state between selection and placement.
    if (!storageOnly) {
      await proj.evaluate(() => new Promise(resolve => {
        const channel = new BroadcastChannel("ruosuen-e01-projector");
        channel.onmessage = event => {
          if (event.data.type !== "set-state") return;
          channel.close();
          resolve();
        };
        channel.postMessage({ type: "projector-ready" });
      }));
      assert.equal(await remote.locator('[data-value="tucker"]').getAttribute("aria-pressed"), "true");
    }
    await action("place", "right");
    await speaker("tucker");
    await actor("bell", "left").waitFor();
    await proj.waitForFunction(() => {
      const img = document.querySelector('[data-id="bell"]');
      const style = getComputedStyle(img);
      return img.dataset.face === "bell_rush" && style.filter.includes("brightness(0.65)") &&
        Math.abs(new DOMMatrix(style.transform).a - 0.96) < 0.001;
    });
    assert.equal(await actor("bell", "left").getAttribute("src"), "/assets/k2d-stills/bell_rush.webp");
    assert.equal(await actor("tucker", "right").getAttribute("src"), "/assets/k2d-stills/tucker_normal.webp");
    await action("flip");
    await proj.locator('#portraitLayer [data-id="tucker"][data-flip="true"]').waitFor();
    await action("flip");
    const bg = await proj.locator(".img-layer.visible").getAttribute("src");
    await action("select", "bell");
    await speaker("bell");
    await action("place", "right"); // Swap two already visible figures.
    await actor("tucker", "left").waitFor();
    await actor("bell", "right").waitFor();
    await action("select", "mob_scholar");
    await action("place", "center"); // The listener yields the third, empty position.
    await actor("mob_scholar", "center").waitFor();
    await speaker("mob_scholar");
    assert.equal(await proj.locator("#portraitLayer img").count(), 2);
    assert.equal(await proj.evaluate(() => window.maxPortraitCount), 2);
    assert.equal(await proj.locator(".img-layer.visible").getAttribute("src"), bg);
    const size = await actor("mob_scholar", "center").evaluate(img => parseFloat(getComputedStyle(img).height) / innerHeight);
    assert.ok(Math.abs(size - 0.58) < 0.002);

    await dm.reload();
    await remote.waitFor();
    await proj.reload();
    await proj.waitForFunction(() => document.querySelector("#stage").dataset.mode === "blackout");
    await empty();
    await dm.keyboard.press("b");
    await action("select","bell");
    await action("place","right");
    await action("select","mob_scholar");
    await action("place","center");
    await speaker("mob_scholar");
    assert.ok(await proj.evaluate(() => {
      const shield = document.elementFromPoint(innerWidth / 2, innerHeight * 0.8);
      return shield.id === "inputShield" &&
        ["click", "contextmenu"].every(type => !shield.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }))) &&
        ["b", "f", " ", "ArrowRight"].every(key => !document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
    }));
    await action("exit");
    await speaker("bell");
    await action("clear");
    await empty();
    await action("select", "bell");
    await action("place", "center");
    await dm.keyboard.press("b");
    await empty();
    assert.equal(await proj.locator("#stage").getAttribute("data-mode"), "blackout");
    await dm.keyboard.press("b");
    await proj.waitForFunction(() => document.querySelector("#stage").dataset.mode === "image");
    await empty();
    await action("place", "left");
    await dm.locator("#btnNext").click();
    await dm.locator('[data-route="map_hall"]').click();
    // Changing the location clears the previous manual cast; scene presets
    // (tested separately) may immediately supply the map institute's speaker.
    await proj.waitForFunction(() => !document.querySelector('#portraitLayer [data-id="bell"]'));

    await chapter("epilogue");
    assert.deepEqual((await order()).slice(0, 2), ["raul", "bell"]);
    // Bell is the last auto-placed actor, so choose Raul before changing his face.
    await action("select", "raul");
    await action("face", "raul_smile");
    await action("place", "center");
    assert.equal(await actor("raul", "center").getAttribute("data-face"), "raul_smile");
    await chapter("cave");
    await empty();
    assert.equal(await remote.count(), 0);

    await chapter("lake");
    await action("place", "left");
    await speaker("mob_explorer");
    assert.equal(await proj.locator("#stage").getAttribute("data-mode"), "image");
    await dm.keyboard.press("b");
    await empty();
    await chapter("op");
    assert.equal(await proj.locator("#stage").getAttribute("data-mode"), "blackout");
    await dm.keyboard.press("b");
    await chapter("op");
    assert.equal(await remote.count(), 0);

    // An existing v2.2 session has no portraits field at all.
    await dm.evaluate(key => {
      const state = JSON.parse(localStorage.getItem(key));
      delete state.portraits;
      localStorage.setItem(key, JSON.stringify(state));
    }, dmKey);
    await dm.reload();
    await chapter("town");
    await actor("tucker", "left").waitFor();
    await actor("bell", "right").waitFor();
    await action("clear");
    await empty();
    await action("place", "right");
    await actor("bell", "right").waitFor();
    // A missing expression falls back to the same model, never to the retired painting.
    await proj.route("**/k2d-stills/bell_smile.webp", route => route.abort());
    await action("face", "bell_smile");
    await proj.waitForFunction(() => {
      const el = document.querySelector('#portraitLayer [data-face="bell_smile"]');
      return el?.src.endsWith("/k2d-stills/bell_normal.webp") && el.naturalWidth > 0;
    });
    const cdp = await ctx.newCDPSession(proj);
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await proj.route("**/k2d-stills/bell_*.webp", route => route.abort());
    await action("face", "bell_rush");
    await proj.waitForFunction(() => document.querySelector('#portraitLayer [data-face="bell_rush"]')?.style.visibility === "hidden");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: false });
    await cdp.detach();
    await action("clear");
    await empty();
    assert.deepEqual(errors, []);
    console.log("PASS two windows / " + (storageOnly ? "storage events" : "BroadcastChannel and storage"));
  } finally {
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.RUOSUEN_CHROMIUM || undefined });
  try {
    await exercise(browser, false);
    await exercise(browser, true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
