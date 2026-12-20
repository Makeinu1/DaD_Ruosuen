// Run by ambient-silence.browser.cjs with the same server and browser.
const assert = require("node:assert/strict");

async function checkRenderer(page, base) {
  await page.goto(base + "/assets/foley.js");
  return page.evaluate(async () => {
    const { FOLEY, decodeFoley } = await import("/assets/foley.js");
    const { AmbienceEngine, playSound } = await import("/assets/ambience.js");
    const expect = (ok, message) => { if (!ok) throw new Error(message); };
    const fetchClip = file => fetch("/assets/foley/" + file);
    const index = await (await fetchClip("sources.json")).json();
    const audio = await (await fetchClip("contacts.flac")).arrayBuffer();
    const samples = nodes => [...nodes].filter(node => node.buffer && !node.loop).length;
    const bad = structuredClone(index);
    bad.clips.reverse();
    const wrong = await decodeFoley(new OfflineAudioContext(1, 1, 48000), bad, audio.slice())
      .then(() => false, () => true);
    expect(wrong, "wrong clip order accepted");
    let pickSample;
    for (const rate of [44100, 96000, 48000]) {
      pickSample = await decodeFoley(new OfflineAudioContext(1, 1, rate), index, audio.slice());
      for (const group of new Set(index.clips.map(c => c.group))) {
        const clips = index.clips.filter(c => c.group === group);
        let last;
        for (let i = 0; i < 8; i++) {
          const clip = pickSample(group);
          expect(clip.sampleRate === rate && clip.getChannelData(0).some(v => v), group);
          expect(clips.some(({ trimMs: [a,b] }) =>
            Math.abs(clip.length - (b - a) * rate / 1000) <= 1), "trim " + group);
          if (clips.length > 1) expect(last !== clip, "immediate repeat " + group);
          last = clip;
        }
      }
    }

    const ctx = new OfflineAudioContext(1, 48000, 48000);
    let state = "running";
    Object.defineProperty(ctx, "state", { get: () => state });
    let done;
    const prepared = new Promise(resolve => { done = resolve; });
    const room = new AmbienceEngine(s => { if (s !== "loading") done(s); });
    room.attach(ctx);
    const mix = { ...room.mix, presetId: "E01-ST-002", foley: true };
    room.update(mix);
    await room.playLivingCue("chain");
    const early = room.playing.size;
    expect(early && !samples(room.playing), "must synthesize immediately while loading");
    expect(await prepared === "ready", "could not load");
    expect(room.playing.size === early && !samples(room.playing), "loading replayed a previous cue");
    await room.playLivingCue("gravelSteps");
    expect(samples(room.playing) === 3, "three contacts expected");
    room.update({ ...mix, ducked: true });
    expect(room.lastGain === .35 * .28, "ducking");
    room.stopAll();
    expect(!room.scene && !room.timer && !room.playing.size, "scheduled voices remained");
    room.update(mix);
    state = "suspended";
    let resume;
    ctx.resume = () => new Promise(resolve => { resume = resolve; });
    const stale = room.playLivingCue("page");
    room.update({ ...mix, muted: true });
    state = "running";
    room.update(mix);
    resume();
    await stale;
    expect(!room.playing.size, "old cue resumed after mute");
    for (const silence of [{ volume: 0 }, { enabled: false }, { muted: true }, { presetId: null }]) {
      room.update({ ...mix, ...silence });
      await room.playLivingCue("cloth");
      expect(!room.playing.size && !room.scene && !room.timer, "inaudible cue remained armed");
    }
    room.stopAll();
    expect(!(await ctx.startRendering()).getChannelData(0).some(v => v), "stop left a tail");

    const levels = {};
    for (const [id, recipe] of Object.entries(FOLEY)) {
      const out = new OfflineAudioContext(2, Math.round(6.5 * 48000), 48000);
      const playing = new Set();
      const end = playSound({ ctx: out, buffer: room.buffer, playing, mix, pickSample }, out.destination, id);
      expect(samples(playing) === (recipe.steps ? 3 : recipe.layers.length), "sample count " + id);
      const result = await out.startRendering();
      let peak = 0;
      for (let c = 0; c < 2; c++) {
        const data = result.getChannelData(c);
        expect(!data.subarray(-4800).some(v => v), "tail " + id);
        for (const v of data) peak = Math.max(peak, Math.abs(v));
      }
      expect(end > 0 && end < 6.3 && peak > .002 && peak < .6, "level " + id);
      levels[id] = peak;
    }
    return levels;
  });
}

async function checkSettings(page, base) {
  let requests = 0;
  await page.route("**/assets/foley/contacts.flac", async route => {
    requests++;
    if (requests === 1) return route.fulfill({ status: 404 });
    if (requests === 2) {
      const data = await (await route.fetch()).body();
      data[data.length - 1] ^= 1;
      return route.fulfill({ body: data, contentType: "audio/flac" });
    }
    return route.continue();
  });
  await page.goto(base + "/dm.html");
  await page.click("#btnLaunchAudio");
  await page.click("#btnGuidedStart");
  await page.click("[data-jump-chap=town]");
  await page.click("#btnSetup");
  const toggle = page.locator("#foleyEnabled");
  const status = text => page.locator("#foleyStatus").filter({ hasText: text }).waitFor();
  for (let i = 0; i < 2; i++) {
    await status("合成音で再生");
    await toggle.uncheck();
    await status("合成音のみ");
    await toggle.check();
  }
  await status("足音");
  await page.uncheck("#ambienceEnabled");
  assert.ok(await toggle.isDisabled());
  await page.check("#ambienceEnabled");
  await status("足音");
  await toggle.uncheck();
  await page.reload();
  await page.click("#btnSetup");
  assert.equal(await toggle.isChecked(), false);
  await page.click("#btnReady");
  await status("合成音のみ");
  assert.equal(requests, 3, "disabled samples still fetched");
}

async function checkPreview(page, base, ids) {
  const { search, preview } = await import("../scripts/foley.mjs");
  assert.deepEqual(search("").map(c => c.id).sort(), ids.sort());
  for (const [prompt, expected] of [
    ["石畳を歩く", "hallSteps"], ["砂利の足音", "gravelSteps"], ["木の床がきしむ", "floorboard"],
    ["ジョッキを置く", "mug"], ["紙をめくる音", "page"], ["紙を折る", "fold"],
    ["折り目をつける", "crease"], ["布ずれ", "cloth"], ["昇降機の鎖", "chain"],
    ["鉄の扉を閉める", "grate"], ["滑車が回る", "pulley"], ["lantern", "lantern"],
    ["鯨の遠鳴り", "whale"], ["巨狼の唸り", "growl"], ["魔石が転がる", "manastone"]
  ]) assert.equal(search(prompt)[0].id, expected, prompt);
  assert.deepEqual(search("雨と雷"), []);
  const url = base + "/sfx-test.html";
  const requests = [];
  page.on("request", request => requests.push(request.url()));
  await page.context().setOffline(true);
  await page.route(url, route => route.fulfill({ contentType: "text/html; charset=utf-8", body: preview() }));
  await page.goto(url);
  await page.fill("#query", "砂利の足音");
  await page.click("#compare");
  assert.equal(await page.innerText("#key"), "gravelSteps");
  await page.waitForSelector("#a.current");
  await page.waitForSelector("#b.current");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".current").count(), 0);
  await page.click("#change");
  await page.click("#b");
  await page.waitForSelector("#b.current");
  await page.fill("#query", "雷");
  assert.ok(await page.isVisible("#reset"));
  assert.equal(await page.locator(".current").count(), 0);
  await page.click("#reset");
  await page.setViewportSize({ width: 360, height: 740 });
  await page.selectOption("#choice", "chain");
  assert.equal(await page.innerText("#key"), "chain");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(requests, [url]);
}

module.exports = async function checkFoley(browser, base) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 600 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(8000);
  const levels = await checkRenderer(page, base);
  await checkSettings(page, base);
  await page.close();
  const preview = await browser.newPage();
  preview.setDefaultTimeout(8000);
  preview.on("pageerror", error => errors.push(error.message));
  await checkPreview(preview, base, Object.keys(levels));
  await preview.close();
  assert.deepEqual(errors, []);
  console.log("PASS CC0 effects: 44.1/48/96 kHz, no replay, fallback, mix, offline A/B", Object.keys(levels));
};
