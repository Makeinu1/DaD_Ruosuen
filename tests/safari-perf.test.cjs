const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { spawn } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const CONSOLE_DIR = path.join(ROOT, "dm/episode-01/session-console");

test("perf-profile.js detects Safari vs Chrome accurately and caps budgets", async () => {
  const mod = await import(`file://${path.join(CONSOLE_DIR, "assets/perf-profile.js")}`);
  const safariUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
  const chromeUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  assert.equal(mod.detectSafari(safariUA), true);
  assert.equal(mod.detectSafari(chromeUA), false);

  const safariProfile = mod.getPerfProfile(safariUA);
  assert.equal(safariProfile.eco, true);
  assert.equal(safariProfile.livingFps, 30);
  assert.ok(safariProfile.livingMinFrameMs > 30 && safariProfile.livingMinFrameMs < 33, "30fps cap must include 60Hz jitter margin");
  assert.equal(safariProfile.livingMaxWidth, 1920);
  assert.ok(safariProfile.livingMaxDpr <= 1);
  assert.ok(safariProfile.maxCachedStemCues <= 2);
  assert.ok(safariProfile.prefetchDelayMs >= 2000);
  assert.equal(safariProfile.avoidIframeDropShadow, true);
  assert.equal(safariProfile.useCachedFocusBlur, true);

  const chromeProfile = mod.getPerfProfile(chromeUA);
  assert.equal(chromeProfile.eco, false);
  assert.equal(chromeProfile.livingFps, 60);
  assert.equal(chromeProfile.livingMinFrameMs, 0);
  assert.ok(chromeProfile.maxCachedStemCues <= 2);
});

test("audio.js enforces LRU eviction on stereo and 4-stem PCM caches", async () => {
  const { BgmEngine } = await import(`file://${path.join(CONSOLE_DIR, "assets/audio.js")}`);
  const engine = new BgmEngine();
  engine.currentTrackId = "plaza";
  engine._perf = { maxCachedStemCues: 2, maxCachedStereoCues: 2 };

  const fakeBuf = { duration: 120 };
  for (const cue of ["plaza", "underfield", "duel"]) {
    for (const s of ["s1_pad", "s2_pulse", "s3_melody", "s4_tension"]) {
      engine.stemBufferCache.set(`${cue}:${s}`, fakeBuf);
      engine._stemBufferUrls.set(`${cue}:${s}`, `/media/bgm-stems/${cue}/${s}.mp3`);
    }
    engine._touchStemLru(cue);
  }
  // Max 2 cues * 4 stems = 8 buffers (active "plaza" + newest "duel"; "underfield" evicted)
  assert.equal(engine.stemBufferCache.size, 8);
  assert.equal(engine.stemBufferCache.has("plaza:s1_pad"), true);
  assert.equal(engine.stemBufferCache.has("duel:s1_pad"), true);
  assert.equal(engine.stemBufferCache.has("underfield:s1_pad"), false);

  for (const cue of ["theme", "waltz", "dungeon"]) {
    engine.bufferCache.set(cue, fakeBuf);
    engine._bufferUrls.set(cue, `/media/bgm/${cue}.mp3`);
    engine._touchStereoLru(cue);
  }
  assert.equal(engine.bufferCache.size, 2);
  assert.equal(engine.bufferCache.has("theme"), false);
  assert.equal(engine.bufferCache.has("waltz"), true);
  assert.equal(engine.bufferCache.has("dungeon"), true);
});

test("evicted stems reuse compressed bytes, cancelled prefetch never publishes a partial PCM set", async () => {
  const { BgmEngine, STEM_IDS } = await import(`file://${path.join(CONSOLE_DIR, "assets/audio.js")}`);
  const engine = new BgmEngine();
  const tracks = Object.fromEntries(["a", "b", "c"].map(cue => [cue, {
    stems: Object.fromEntries(STEM_IDS.map(id => [id, `/${cue}/${id}`]))
  }]));
  engine.configure({}, {}, {}, tracks);
  const orig = global.fetch;
  let requests = 0;
  global.fetch = async () => {
    requests++;
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(32) };
  };
  try {
    const stop = new AbortController();
    engine.context = { decodeAudioData: async bytes => {
      assert.equal(bytes.byteLength, 32);
      structuredClone(bytes, { transfer: [bytes] });
      if (!stop.signal.aborted) stop.abort();
      return { duration: 60 };
    }};
    await assert.rejects(engine._loadAllStems("a", stop.signal, { sequential: true }), { name: "AbortError" });
    assert.equal(engine.stemBufferCache.size, 0);
    for (const cue of ["a","b","c","a"]) {
      await engine._loadAllStems(cue);
      assert.ok(engine.stemBufferCache.size <= 8);
    }
    assert.equal(requests, 12);
    assert.equal(engine.stemBufferCache.size, 8);
    engine.configure({}, {}, {}, {});
    assert.equal(engine._stemBytes.size, 0);
  } finally {
    global.fetch = orig;
  }
});

test("dm.js, projector.js, and CSS enforce zero-downgrade Safari optimizations", () => {
  const dmSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/dm.js"), "utf8");
  const projSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/projector.js"), "utf8");
  const cssSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/console.css"), "utf8");
  const cfBuildSrc = fs.readFileSync(path.join(ROOT, "scripts/build-cf-pages-console.py"), "utf8");

  assert.equal(dmSrc.includes('dmFilmAudio.preload = "auto"'), false);
  assert.equal(dmSrc.includes('dmFilmAudio.preload = "metadata"'), true);
  assert.ok(dmSrc.includes('loading="lazy" decoding="async"'));
  assert.ok(dmSrc.includes('width=1280,height=720,noopener'));
  assert.ok(dmSrc.includes('if (!force && pop && pop.hidden) return;'));
  assert.ok(dmSrc.includes('function getThumbUrl('));
  assert.equal(cssSrc.includes("backdrop-filter"), false);
  assert.ok(cssSrc.includes("content-visibility: auto"));
  assert.ok(cfBuildSrc.includes("Cache-Control: public, max-age=86400"));
  assert.ok(cfBuildSrc.includes("/assets/*\n  Cache-Control: no-cache"));

  const preloadFn = projSrc.slice(projSrc.indexOf("function ensureFilmPreload"), projSrc.indexOf("function stopFilmVideo"));
  assert.equal(preloadFn.includes('mode = "metadata"'), true);
  assert.equal(preloadFn.includes('filmVideo.preload = nextMode'), true);
  assert.ok(dmSrc.includes('cue.chapter === "whale" ? "auto" : "metadata"'));
});

test("living canvas render loops avoid per-frame createRadialGradient allocations", () => {
  const titleSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/title-living/title-living.js"), "utf8");
  const innSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/inn-living/inn-living.js"), "utf8");
  const homeSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/home-descent.js"), "utf8");

  const titleFrame = titleSrc.slice(titleSrc.indexOf("function frame("));
  assert.equal(titleFrame.includes("createRadialGradient"), false, "title-living frame() must not allocate radial gradients per frame");
  assert.ok(titleFrame.includes("ctx.drawImage(mossDotSprite,"), "title-living frame() must draw independent moss dots with pre-baked mossDotSprite");

  assert.ok(titleSrc.includes('img("camp-4pc-v01.webp"'));
  assert.ok(titleSrc.includes("ceiling(plate)"));
  assert.equal(titleSrc.includes("moss_pts.txt"), false);
  assert.equal(titleSrc.match(/createRadialGradient\(/g)?.length, 1, "only the sprite factory builds gradients");
  assert.ok(titleFrame.includes("now - last < livingMinFrameMs"));

  const innA2Src = fs.readFileSync(path.join(CONSOLE_DIR, "assets/inn-living/inn-a2.js"), "utf8");
  assert.ok(innA2Src.includes('z-index:1;'), "inn-a2 Safari bokeh veil must sit above .taken-slip (auto) and below WebGL2 layers (z-index:2)");
  assert.ok(innA2Src.includes('gpuLayer.style.zIndex = 2;'), "inn-a2 WebGL2 layer must sit above Safari bokeh veil");
  assert.ok(innA2Src.includes('image.insertAdjacentElement("afterend", veil)'), "inn-a2 Safari bokeh veil must layer right above static base image");
  assert.ok(innA2Src.includes('stage.querySelector(".taken-slip")'), "inn-a2 Safari bokeh veil must preserve removed notice (.taken-slip)");
  assert.ok(innA2Src.includes('getPerfProfile().useCachedFocusBlur'), "inn-a2 focus blur must honor perf-profile mode");

  const openingSrc = fs.readFileSync(path.join(CONSOLE_DIR, "opening-stage.html"), "utf8");
  assert.ok(openingSrc.includes("isolation: isolate;"), "opening-stage Safari ADV containers must isolate stacking context for ::before shadow");

  const innFrame = innSrc.slice(innSrc.indexOf("function frame("));
  assert.equal(innFrame.includes("createRadialGradient"), false, "inn-living frame() must not allocate radial gradients per frame");

  const homeBeam = homeSrc.slice(homeSrc.indexOf("function beam("), homeSrc.indexOf("function opening("));
  assert.equal(homeBeam.includes("createRadialGradient"), false, "home-descent beam() must use pre-baked glow sprite");
});

test("serve.py exposes 31+ lightweight DM thumbnails in /api/assets while keeping no-store locally", async () => {
  const port = 18793;
  const child = spawn("python3", ["serve.py", "--host", "127.0.0.1", "--port", String(port)], {
    cwd: CONSOLE_DIR,
    stdio: "ignore",
  });
  const req = (urlPath, headers = {}) => new Promise((resolve, reject) => {
    const r = http.get({ host: "127.0.0.1", port, path: urlPath, headers }, res => {
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") }));
    });
    r.on("error", reject);
  });

  try {
    let ready = false;
    for (let i = 0; i < 30; i++) {
      try {
        const res = await req("/api/health");
        if (res.status === 200) { ready = true; break; }
      } catch (_) {}
      await new Promise(r => setTimeout(r, 100));
    }
    assert.equal(ready, true, "serve.py failed to start");

    const htmlRes = await req("/dm.html");
    assert.equal(htmlRes.status, 200);
    assert.equal(htmlRes.headers["cache-control"], "no-store");

    const apiRes = await req("/api/assets");
    assert.equal(apiRes.status, 200);
    assert.equal(apiRes.headers["cache-control"], "no-store");
    const assets = JSON.parse(apiRes.body);
    assert.equal(Object.keys(assets.thumbs || {}).length, 31);
    assert.ok(assets.townMapThumbUrl);
    assert.ok(assets.regionalThumbUrl);

    const thumbUrl = Object.values(assets.thumbs)[0];
    const thumbRes = await req(thumbUrl);
    assert.equal(thumbRes.status, 200);
    assert.equal(thumbRes.headers["cache-control"], "no-cache");
    assert.ok(thumbRes.headers["etag"], "static assets must emit ETag");

    const thumb304 = await req(thumbUrl, { "If-None-Match": thumbRes.headers["etag"] });
    assert.equal(thumb304.status, 304);
    assert.equal(thumb304.headers["cache-control"], "no-cache");
  } finally {
    child.kill("SIGTERM");
  }
});
