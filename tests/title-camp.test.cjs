const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const source = path.join(__dirname, "../dm/episode-01/session-console/assets/title-living/title-living.js");
const load = () => import(pathToFileURL(source).href);
const loop = 142.8953;

test("camp actors have holds between complete gestures, including the music wrap", async () => {
  const { campDirector } = await load();
  for (const fps of [24, 30, 60]) {
    const direct = campDirector();
    const seen = new Set();
    let last = null,
      settled = 0,
      longest = 0;
    for (let i = 0; i <= Math.ceil(fps * (loop + 12)); i++) {
      const t = i / fps;
      const { id, cel, angle } = direct(t, (t + loop - 140) % loop);
      assert.ok(Number.isInteger(cel) && cel >= 1 && cel <= 6);
      assert.ok(Math.abs(angle) <= 0.15);
      if (id) seen.add(id);
      if (id && id !== last) {
        assert.equal(last, null);
        assert.ok(t - settled > 0.5, "the next gesture needs a rest");
      }
      if (!id && last) settled = t;
      if (!id) longest = Math.max(longest, t - settled);
      if (id !== "rolan") assert.equal(angle, 0);
      last = id;
    }
    assert.deepEqual([...seen].sort(), ["farseek", "oliver", "priest", "rolan"]);
    assert.ok(longest > 5);
  }
});

test("manual flight or a clock correction cannot splice two unrelated poses", async () => {
  const { campDirector } = await load();
  const direct = campDirector();
  direct(0, 25.98);
  assert.equal(direct(0.03, 26.01).cel, 2);
  assert.equal(direct(0.54, 0).cel, 3);
  assert.equal(direct(2.4, 1.86).cel, 2);
  assert.equal(direct(3, 2.46).id, null);
  assert.equal(direct(3.1, 9.2).id, null);
  assert.equal(direct(3.2, 3.55).id, null);
  assert.equal(direct(3.3, 3.65).id, "rolan");
  assert.equal(direct(6.4, 6.75).id, null);
  assert.equal(direct(6.65, 7).id, null);
});

test("a slow paint retains the cue, but seeking or resuming much later skips it", async () => {
  const { campDirector } = await load();
  for (const [elapsed, advance, expected] of [
    [1.37, 1.37, "rolan"],
    [0.03, 1.37, null],
    [3, 3, null],
  ]) {
    const direct = campDirector();
    direct(0, 2.4);
    assert.equal(direct(elapsed, 2.4 + advance).id, expected);
  }
});

test("Grom leads with his eyes and settles back through both intermediate poses", async () => {
  const { campDirector } = await load();
  for (const fps of [24, 30, 60]) {
    const direct = campDirector();
    const poses = [];
    for (let i = 7 * fps; i <= 12 * fps; i++) {
      const pose = direct(i / fps, i / fps);
      const cel = pose.id === "priest" ? pose.cel : 1;
      if (poses.at(-1) !== cel) poses.push(cel);
    }
    assert.deepEqual(poses, [1, 2, 3, 4, 5, 6, 4, 3, 2, 1]);
  }
});
