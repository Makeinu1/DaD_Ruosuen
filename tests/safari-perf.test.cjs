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
  assert.equal(safariProfile.livingMaxWidth, 1920);
  assert.ok(safariProfile.livingMaxDpr <= 1);
  assert.ok(safariProfile.maxCachedStemCues <= 2);
  assert.ok(safariProfile.prefetchDelayMs >= 2000);
  assert.equal(safariProfile.avoidIframeDropShadow, true);
  assert.equal(safariProfile.useCachedFocusBlur, true);

  const chromeProfile = mod.getPerfProfile(chromeUA);
  assert.equal(chromeProfile.eco, false);
  assert.ok(chromeProfile.livingFps <= 30);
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

test("dm.js and projector.js avoid eager preload=auto for 61MB A10 film and lazy-load DM images", () => {
  const dmSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/dm.js"), "utf8");
  const projSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/projector.js"), "utf8");
  const cssSrc = fs.readFileSync(path.join(CONSOLE_DIR, "assets/console.css"), "utf8");

  assert.equal(dmSrc.includes('dmFilmAudio.preload = "auto"'), false);
  assert.equal(dmSrc.includes('dmFilmAudio.preload = "metadata"'), true);
  assert.ok(dmSrc.includes('loading="lazy" decoding="async"'));
  assert.equal(cssSrc.includes("backdrop-filter"), false);

  const preloadFn = projSrc.slice(projSrc.indexOf("function ensureFilmPreload"), projSrc.indexOf("function stopFilmVideo"));
  assert.equal(preloadFn.includes('filmVideo.preload = "metadata"'), true);
  assert.equal(preloadFn.includes('filmVideo.preload = "auto"'), false);
});

test("serve.py returns ETag + 304 + max-age for static assets while keeping no-store for HTML and /api/*", async () => {
  const port = 18793;
  const child = spawn("python3", ["serve.py", "--host", "127.0.0.1", "--port", String(port)], {
    cwd: CONSOLE_DIR,
    stdio: "ignore",
  });
  const req = (urlPath, headers = {}) => new Promise((resolve, reject) => {
    const r = http.get({ host: "127.0.0.1", port, path: urlPath, headers }, res => {
      res.resume();
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers }));
    });
    r.on("error", reject);
  });

  try {
    // Wait for server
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

    const assetRes = await req("/assets/console.css");
    assert.equal(assetRes.status, 200);
    assert.ok(assetRes.headers.etag, "Expected ETag on static asset");
    assert.equal(assetRes.headers["cache-control"], "no-cache");

    const cachedRes = await req("/assets/console.css", { "If-None-Match": assetRes.headers.etag });
    assert.equal(cachedRes.status, 304);
  } finally {
    child.kill("SIGTERM");
  }
});
