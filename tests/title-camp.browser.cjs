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
    // During the same cel, breathing continues without nudging a planted point.
    const idle = await p.evaluate(async () => {
      const samples = ["oliver", "farseek", "priest"].map((id) => {
        const el = document.querySelector("[data-camper=" + id + "]");
        const ctx = el.getContext("2d");
        const slime = id === "farseek";
        const fixed = () => {
          if (id === "priest") return ctx.getImageData(120, 185, 340, 320).data;
          return slime ? ctx.getImageData(13, 344, 445, 59).data : ctx.getImageData(31, 389, 447, 95).data;
        };
        const upper = document.querySelector("[data-breath=" + id + "]");
        const top = () => {
          const css = getComputedStyle(upper);
          const [ox,oy] = css.transformOrigin.split(" ").map(parseFloat);
          const transform = new DOMMatrix(css.transform);
          const pt = transform.transformPoint(new DOMPoint(258 - ox, (slime ? 112 : 17) - oy));
          return oy + pt.y;
        };
        const saved = fixed(),
          cel = el.dataset.cel;
        const values = [], poses = new Set();
        return () => {
          if (id === "priest" || el.dataset.cel === cel) {
            poses.add(el.dataset.cel);
            if (id === "priest") {
              // Chrome can round RGB on translucent edges by one step on repeated reads.
              const moved = fixed().some((v, i) => {
                if (v === saved[i]) return false;
                const alpha = saved[i - (i % 4) + 3];
                return i % 4 === 3 || alpha === 255 || Math.abs(v - saved[i]) > 1;
              });
              if (moved) throw Error("ledger or boots moved");
            } else if (fixed().some((v, i) => i % 4 === 3 && (v >= 128) !== (saved[i] >= 128))) {
              throw Error(id + " contact changed");
            }
            values.push(top());
          }
          return { id, poses: [...poses], min: Math.min(...values), max: Math.max(...values) };
        };
      });
      const end = performance.now() + 5450;
      let result;
      do {
        await new Promise((r) => setTimeout(r, 120));
        result = samples.map((s) => s());
      } while (performance.now() < end);
      return result;
    });
    console.log(idle);
    for (const { id, poses, min, max } of idle) {
      if (id === "priest") {
        assert.ok(poses.includes("5") && poses.includes("1"), "Grom smiles and returns to the ledger");
        assert.ok(max - min <= 2.81);
      }
      assert.ok(min >= 0 && max - min > (id === "farseek" ? 7 : 1) && max - min <= (id === "farseek" ? 17 : 7), id + " breath range");
    }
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
