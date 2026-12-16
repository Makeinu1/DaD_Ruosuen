import {test} from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const secret = "test_only_0123456789abcdef0123456789";
const base = "https://dm.example.invalid";
function env(password = secret) {
  return {DM_ACCESS_PASSWORD: password, ASSETS: {fetch: async req => {
    const path = new URL(req.url).pathname;
    assert.equal(req.headers.get("Authorization"), null);
    if (path === "/missing") return new Response("not found", {status:404});
    return new Response("0123456789", {headers: {"Content-Length":"10"}});
  }}};
}
const authorized = {Authorization: "Basic " + btoa("dm:" + secret)};
test("fail closed for all routes", async () => {
  for (const path of ["/", "/dm.html", "/projector.html", "/api/assets", "/data/episode01-data.json", "/media/voice/ver4/OP-01"]) {
    const r = await worker.fetch(new Request(base+path), env());
    assert.equal(r.status, 401);
    assert.equal(r.headers.get("Cache-Control"), "private, no-store");
    assert.equal((await worker.fetch(new Request(base+path,{headers:authorized}), env(""))).status,503);
    assert.equal((await worker.fetch(new Request(base+path,{headers:{Authorization:"Basic "+btoa("dm:wrong")}}), env())).status,401);
  }
});
test("authorized assets and JSON MIME", async () => {
  for (const path of ["/", "/dm.html", "/api/assets", "/api/version"]) {
    const r = await worker.fetch(new Request(base+path,{headers:authorized}), env());
    assert.equal(r.status,200);
    if (path.startsWith("/api/")) assert.match(r.headers.get("Content-Type"), /application\/json/);
  }
  assert.equal((await worker.fetch(new Request(base+"/missing",{headers:authorized}),env())).status,404);
});
test("audio MIME and byte range", async () => {
  for (const [range,expected] of [["bytes=2-4","234"],["bytes=-3","789"],["bytes=7-","789"]]) {
    const r = await worker.fetch(new Request(base+"/media/voice/ver4/OP-01",{headers:{...authorized,Range:range}}),env());
    assert.equal(r.status,206);
    assert.equal(r.headers.get("Content-Type"),"audio/mpeg");
    assert.equal(await r.text(),expected);
  }
  const bad = await worker.fetch(new Request(base+"/media/bgm/theme",{headers:{...authorized,Range:"bytes=20-30"}}),env());
  assert.equal(bad.status,416);
});
