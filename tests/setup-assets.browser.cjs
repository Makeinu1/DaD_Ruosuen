// Run against session-console/serve.py with Chromium + Playwright.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ["--enable-unsafe-swiftshader", "--mute-audio"]
  });
  try {
    const dm = await browser.newPage({ viewport: { width: 1024, height: 600 }, reducedMotion: "reduce" });
    dm.setDefaultTimeout(6000);
    const errors = [];
    dm.on("pageerror", e => errors.push(e.message));
    const cases = [
      [null, null],
      ["E01-ST-030-r01.webp", /魔石と冒険/],
      ["E01-ST-029-r01.webp", /西の広場・昼/],
      ["E01-ST-016-r01.webp", /西の広場・夜/],
      ["E01-ST-012v-r01.webp", /湖への通路/],
    ];
    for (const [file, name] of cases) {
      if (file) await dm.route("**/api/assets", async route => {
        const response = await route.fetch();
        const assets = await response.json();
        assert.ok(assets.stills[file], file); // Simulate exactly one missing runtime entry.
        delete assets.stills[file];
        await route.fulfill({ response, json: assets });
      });
      await dm.goto(base + "/dm.html");
      await dm.locator("#chapterTrack .chap-pill.current").waitFor(); // Wait for async session initialization before using setup.
      await dm.locator("#btnSetup").click();
      await dm.locator("#btnPending").click();
      const status = dm.locator("#pendingBody .pend-item").first();
      assert.equal(await status.locator(".pend-title").innerText(), `投影 ${file ? 30 : 31} / 31　音楽 6 / 6`, file || "complete");
      assert.equal(await status.locator(".pill").innerText(), file ? "要確認" : "読込可");
      if (file) assert.match(await status.locator(".pend-desc").innerText(), name, file);
      await dm.unrouteAll({ behavior: "wait" });
    }
    assert.deepEqual(errors, []);
    console.log("PASS: setup counts all 31 stills and names missing 030, 029, 016 or 012v individually");
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
