// 接続境界だけをテスト。音は生成・再生しない。実音声の校正やブラウザ試演の代わりにはしない。
import test from "node:test";
import assert from "node:assert/strict";
import { score, rehearsal, withTakes, poseAt } from "../dm/episode-01/session-console/assets/ver4-score.js";

function fixtures() {
  return new Map(score.filter(r => r.take).map(r => [r.id, {
    currentSrc:"/received/" + r.take + ".mp3", duration:2, currentTime:0, paused:true, ended:false,
    play() { this.paused=false; return Promise.resolve(); },
    pause() { this.paused=true; }
  }]));
}

test("Ver.4 の13行・12本を固定し、T3にボイスを割り当てない", () => {
  const clips = fixtures();
  assert.equal(clips.size,12);
  assert.equal(score.length,13);
  assert.deepEqual(score.filter(r=>!r.actor).map(r=>r.id),["OP-T3"]);
  assert.equal(score.filter(r=>r.actor === "bell").length,5);
  assert.equal(score.filter(r=>r.actor === "tucker").length,7);
  const incoming = withTakes(clips);
  assert.ok(incoming.filter(r=>r.actor).every(r=>r.speech === 2000));
  assert.equal(incoming[3].clip, undefined);
  assert.equal(incoming[5].tail + incoming[6].lead, 0);
  clips.get("OP-B1").currentSrc = "/media/voice/07";
  assert.throws(()=>withTakes(clips),/OP-B1/);
  assert.throws(()=>withTakes(new Map()),/OP-T1/);
});

test("役ごとの節目が有効で、二人が場にいる全行に演技がある", () => {
  for (const row of score.slice(2)) for (const role of ["bell","tucker"]) {
    assert.equal(row[role][0][0],0);
    for (const [i,[at,mood,x,y,lean]] of row[role].entries()) {
      assert.ok(mood && at<1 && Math.max(Math.abs(x),Math.abs(y),Math.abs(lean))<=1);
      if (i) assert.ok(row[role][i-1][0]<at);
    }
  }
});

test("無音試演のベル：本気の一拍と、相手を見てから卓を向く順番", () => {
  const b4 = score.find(r => r.id === "OP-B4");
  const b5 = score.find(r => r.id === "OP-B5");
  assert.equal(poseAt(b4,"bell",.38)[1],"切実");
  assert.equal(poseAt(b4,"bell",.38,true)[1],"心配");
  assert.equal(poseAt(b4,"bell",.54)[1],"頼む");
  assert.equal(poseAt(b4,"tucker",.38)[1],"見る");
  assert.equal(poseAt(b4,"tucker",.47)[1],"聞く");
  assert.equal(poseAt(b4,"tucker",.47,true)[1],"待つ");
  assert.equal(poseAt(b4,"tucker",.58)[1],"待つ");
  assert.ok(Math.abs(poseAt(b5,"tucker",.5)[2]) < .1);
  assert.ok(poseAt(b5,"bell",.5)[2] < -.5);
  assert.ok(Math.abs(poseAt(b5,"bell",.5,true)[2]) < .1);
  assert.ok(Math.abs(poseAt(b5,"bell",.7)[2]) < .1);
});

test("仮の再生器：開始・停止・同時点からの復帰・終端・拒否", async t => {
  let next, state;
  globalThis.requestAnimationFrame = fn => { next=fn; return 1; };
  globalThis.cancelAnimationFrame = () => { next=null; };
  t.after(() => { delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame; });
  const clips = fixtures(), rows = withTakes(clips), clip = rows[0].clip;
  const player = rehearsal(rows, s=>{state=s;});
  let now=performance.now();
  const frame = () => next(now+=500);
  player.start(); frame(); frame();
  assert.equal(clip.paused,false);
  clip.currentTime=.81; frame(); player.live();
  assert.equal(clip.paused,true);
  assert.equal(state.mode,"live");
  assert.equal(next,null);
  clip.currentTime=0;
  player.start(); frame();
  assert.equal(clip.currentTime,.81);
  player.pause(); assert.equal(clip.paused,true);
  player.start(); frame();
  clip.ended=true; frame(); frame();
  assert.equal(state.row.id,"OP-T2");
  assert.equal(clip.paused,true);
  rows[1].clip.play = () => Promise.reject(Error("再生不可"));
  frame(); frame(); await Promise.resolve();
  assert.equal(state.mode,"error");
  assert.equal(next,null);
  assert.equal(state.row.id,"OP-T2");
});
