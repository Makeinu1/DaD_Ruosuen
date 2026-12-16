const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const base = "http://127.0.0.1:8790";
const username = "dm";
const password = "test_only_0123456789abcdef0123456789";
const auth = "Basic " + Buffer.from(username + ":" + password).toString("base64");
(async () => {
  const protectedPaths = ["/", "/dm.html", "/projector.html", "/api/assets", "/data/episode01-data.json", "/media/voice/ver4/OP-01", "/k2d/index.html", "/paint.js"];
  for (const path of protectedPaths) {
    assert.equal((await fetch(base + path)).status, 401, path);
    const r = await fetch(base + path, {headers: {Authorization: auth}});
    assert.equal(r.status, 200, path);
    assert.equal(r.headers.get("cache-control"), "private, no-store");
  }
  const index = await (await fetch(base + "/api/assets", {headers: {Authorization: auth}})).json();
  assert.equal(Object.keys(index.bgm).length, 6);
  assert.equal(index.ver4.filter(c => c.src).length, 18);
  for (const path of [...Object.values(index.bgm), ...index.ver4.map(c => c.src).filter(Boolean)]) {
    const r = await fetch(base + path, {headers: {Authorization: auth, Range: "bytes=0-31"}});
    assert.equal(r.status, 206, path);
    assert.match(r.headers.get("content-type"), /audio\/mpeg/);
    assert.equal((await r.arrayBuffer()).byteLength, 32);
  }
  const browser = await chromium.launch({headless:true});
  try {
    const context = await browser.newContext({httpCredentials:{username,password}});
    const errors = [];
    const dm = await context.newPage(), projector = await context.newPage();
    for (const page of [dm,projector]) {
      page.on("pageerror", err => errors.push(err.message));
      const path = page === dm ? "/dm.html" : "/projector.html";
      assert.equal((await page.goto(base + path)).status(), 200);
      await page.waitForLoadState("networkidle");
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
  console.log("Local worker authentication, manifest, audio ranges and two-page load passed.");
})().catch(err=>{console.error(err); process.exitCode=1});
