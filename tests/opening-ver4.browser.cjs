// DM preview via the real field-guide link. No advancing clocks, writing app state or patching the DOM.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { chromium } = require("playwright");
const base = process.env.RUOSUEN_CONSOLE_URL || "http://127.0.0.1:8765";
const script = readFileSync(join(__dirname,"../dm/episode-01/session-console/FULL_SESSION_DIRECTION_BLUEPRINT.md"),"utf8");
const expected = [...script.matchAll(/^\| (OP-[BT]\d+) \| (ベル|タッカー) \| (.*?) \|/gm)]
  .map(([,id,name,text]) => [id, name, text === "（無言）" ? "" : text]);
assert.equal(expected.length,13);
const capture = async (p,file) => {
  if (process.env.SAMPLE_DIR) await p.screenshot({path:join(process.env.SAMPLE_DIR,file+".jpg"),quality:82,fullPage:true});
};
async function observed(p) {
  return p.evaluate(() => new Promise((resolve,reject) => {
    const seen = new Map(), poses = new Set(), moods = new Set(), voices = new Set();
    const start = performance.now();
    function observe() {
      const $ = id => document.getElementById(id);
      const {cue,mode} = $("stage").dataset;
      if (mode === "running" || mode === "waiting") {
        if (!seen.has(cue)) seen.set(cue, [cue,"",""]);
        if (!$("caption").hidden) seen.set(cue, [cue, $("speaker").textContent, $("line").textContent]);
        if (cue === "OP-T3" && !$("caption").hidden) return reject(Error("silent T3 has a caption"));
        poses.add($("innTucker").dataset.pose);
        if (document.querySelector(".taken-slip")) poses.add("slip");
        for (const role of ["bell","tucker"]) {
          const actor = $(role);
          if (+getComputedStyle(actor).opacity <= 0) continue;
          const state = actor.querySelector("iframe")?.contentWindow.__state();
          if (state && $("style").value === "play") {
            moods.add(role + ":" + actor.dataset.face);
            if (state.life.kw.a > .025 && actor.dataset.speaking === "true") voices.add(role);
          }
        }
        if (mode === "waiting") return resolve({seen:[...seen.values()], poses:[...poses], moods:[...moods],
          voices:[...voices], seconds:$("position").textContent, wall:Math.round(performance.now()-start)/1000});
      }
      if (performance.now() - start > 180000) return reject(Error("trial did not finish"));
      requestAnimationFrame(observe);
    }
    observe();
  }));
}
(async () => {
  const b = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || process.env.RUOSUEN_CHROMIUM,
    args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
  try {
    const ctx = await b.newContext({viewport:{width:960,height:720}});
    const errors = [], unexpected = [];
    ctx.on("page",p=>p.on("pageerror", e=>errors.push(e.message)));
    ctx.on("request",r=>{if (!r.url().startsWith(base+"/") || /\.(mp3|ogg|m4a|wav)|\/media\/(voice|bgm)|\/op-sprites\/|\/portraits\//.test(r.url())) unexpected.push(r.url());});
    const guide = await ctx.newPage();
    await guide.goto(base+"/field-guide.html");
    const popup = ctx.waitForEvent("page");
    await guide.locator('a[href="opening-ver4.html"]').click();
    const p = await popup;
    const mode = value => p.locator('#stage[data-mode="'+value+'"]').waitFor({timeout:25000});
    await mode("ready");
    assert.match(await p.innerText("#renderer"),/Keshin2D/);
    assert.equal(await p.locator("iframe").count(),2);
    await p.locator("#innGuests:not([hidden])").waitFor({timeout:25000});

    const resting = () => p.waitForFunction(()=>Array.from(document.querySelectorAll("iframe")).every(f=>{
      const {expr,life} = f.contentWindow.__state();
      return ["通常","にこ"].includes(expr) && life.kw.a < .005;
    }));
    const trail = observed(p);
    await p.click("#toggle");
    if (process.env.RUOSUEN_UNINTERRUPTED !== "1") {
      await p.locator('#stage[data-cue="OP-B2"],#stage[data-cue="OP-T4"]').waitFor({timeout:60000});
      await p.click("#toggle");
      await mode("paused");
      const mark = await p.textContent("#position");
      await p.waitForTimeout(600);
      await resting();
      assert.equal(await p.textContent("#position"), mark);
      await p.click("#live");
      await mode("live");
      assert.ok(await p.locator("#caption").isHidden());
      await resting();
      await capture(p,"live");
      assert.equal(await p.textContent("#position"), mark);
      await p.click("#toggle");
      await mode("running");
    }
    const result = await trail;
    console.log(JSON.stringify(result));
    assert.deepEqual(result.seen, expected.map(([id,name,text]) => [id,text?name:"",text]));
    assert.deepEqual(result.voices.sort(), ["bell","tucker"]);
    for (const pose of ["reach","slip","1","3","5","null"]) assert.ok(result.poses.includes(pose),pose);
    assert.ok(result.moods.includes("bell:心配") && result.moods.includes("tucker:考える"));
    await resting();
    await capture(p,"waiting");
    assert.equal(await p.getAttribute("#stage","data-mode"), "waiting");
    assert.equal(await p.innerText("#line"), expected.at(-1)[2]);
    await p.click("#toggle");
    await mode("running");
    await p.keyboard.press("Escape");
    await mode("live");
    await p.reload();
    await mode("ready");
    assert.equal(await p.getAttribute("#stage","data-cue"),"");
    await p.close();
    const still = await ctx.newPage();
    await still.emulateMedia({reducedMotion:"reduce"});
    await still.setViewportSize({width:390,height:844});
    await still.goto(base+"/opening-ver4.html");
    await still.locator("#toggle").click();
    await still.locator('#stage[data-cue="OP-B2"] #caption:not([hidden])').waitFor({timeout:30000});
    assert.equal(await still.locator("iframe").count(),0);
    assert.equal(await still.locator(".actor img[src*='k2d-stills/']").count(),2);
    assert.ok(await still.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await capture(still,"reduced");
    await still.close();
    // One missing model must leave both actors on official stills, without a half-loaded WebGL scene.
    const failed = await ctx.newPage();
    await failed.route("**/models/ruosuen_bell/model.json",route=>route.abort());
    await failed.goto(base+"/opening-ver4.html");
    await failed.locator('#stage[data-mode="ready"]').waitFor({timeout:8000});
    assert.match(await failed.innerText("#renderer"),/モデル未読込・公式2D静止画/);
    assert.equal(await failed.locator("iframe").count(),0);
    await failed.click("#toggle");
    await failed.locator('#stage[data-mode="running"]').waitFor();
    await failed.check("#still");
    await failed.locator('#stage[data-mode="paused"]').waitFor();
    assert.deepEqual(unexpected,[]);
    assert.deepEqual(errors,[]);
    console.log("PASS:", process.env.RUOSUEN_UNINTERRUPTED === "1" ? "uninterrupted" : "pause → live → resume", "field guide → 13 rows; 2 live rigs; turn, waiting, reload, reduced motion; no audio or retired portraits");
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
