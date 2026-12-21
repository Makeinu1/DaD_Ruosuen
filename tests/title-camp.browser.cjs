// Run against serve.py. WEBKIT=1 for the second rendering engine.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";
(async () => {
  const b = process.env.WEBKIT
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
        args: ["--mute-audio"],
      });
  try {
    const p = await b.newPage({ viewport: { width: 1672, height: 941 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.setDefaultTimeout(11000);
    await p.goto(base + "/opening-stage.html?cue=0&clean=1");
    await p.waitForFunction(
      () => window.__titleLiving && document.querySelectorAll("canvas[data-camper]").length === 4,
    );
    await p.evaluate(() => window.__titleLiving.flyNow());
    const results = await p.evaluate(async () => {
      const c = document.querySelector("[data-camper=rolan]"),
        ctx = c.getContext("2d");
      const read = (x, y, w, h) => ctx.getImageData(x, y, w, h).data;
      // Local 512px cel coordinates. Compare the supporting surfaces, not the swinging boots.
      const hand = read(145, 283, 60, 38),
        seat = read(220, 284, 77, 40);
      let ticks = 0,
        drift = 0,
        rock = 0,
        leg = 0,
        base = read(370, 402, 100, 96),
        prev = "",
        seq = [];
      const until = performance.now() + 7850;
      do {
        await new Promise((r) => setTimeout(r, 45));
        const changed = (data, ref) => data.some((v, i) => v !== ref[i]);
        if (changed(read(145, 283, 60, 38), hand) || changed(read(220, 284, 77, 40), seat)) drift++;
        // The rock on the empty plate must be visible through the far shin.
        if (read(328, 346, 10, 21).some((v, i) => i % 4 === 3 && v > 1)) rock++;
        if (changed(read(370, 402, 100, 96), base)) leg++;
        ticks++;
        if (prev !== c.dataset.cel) {
          prev = c.dataset.cel;
          seq.push(prev);
        }
      } while (performance.now() < until);
      return { ticks, drift, rock, leg, seq };
    });
    console.log(results);
    assert.equal(results.drift, 0);
    assert.equal(results.rock, 0);
    assert(results.leg > 0);
    assert(results.seq.length > 1);
    assert.equal(results.seq.at(-1), "1");
    await p.locator("#btnStartGame").click();
    await p.waitForFunction(() => document.querySelector("#regionalOverlay.on"));
    await p.keyboard.press("r");
    await p.waitForFunction(
      () =>
        document.querySelector("#titleLiving.on") &&
        document.querySelector(".tl-stage").lastChild.style.opacity === "0",
    );
    await p.route("**/cels-priest.webp", (r) => r.abort());
    await p.reload();
    await p.waitForFunction(
      () =>
        window.__titleLiving &&
        document.querySelector('#titleLiving img[src$="camp-4pc-v01.webp"]')?.naturalWidth === 1672,
    );
    assert.equal(await p.locator("[data-camper]").count(), 0);
    assert.deepEqual(errors, []);
    console.log("PASS seat, palm, rock, leg, return, fade, reset and missing asset fallback");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
