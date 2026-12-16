// 演出設計図 §3.4。仮尺は「所作先行 / 台詞 / 余韻」ms。T3だけ無言。
// 役の配列 = 行内の時点(0..1), 表情, 視線X/Y, 一歩(身を引く− / 寄る＋)。
// 左にタッカー、右にベル。視線は画面右・下が正。台詞本文はテストで正本と照合。
const rows = [
  ["T1", "さて。今年もこれで仕事納め、と。", [120, 2480, 160]],
  ["T2", "たまには、明るいうちから一杯やるのも悪くない。", [180, 3650, 320]],
  ["B1", "待ってくださーい！！", [1300, 1450, 210],
    [[0,"気づく",.76,-.24,-.32], [.84,"見る",.58,.05,0]],
    [[0,"急ぐ",-.21,-.62,.78], [.68,"急ぐ",-.64,.14,.14]]],
  ["T3", "", [0, 0, 1060],
    [[0,"見る",.49,.25,0], [.5,"気づく",.66,-.05,.13]],
    [[0,"急ぐ",-.62,.21,.14], [.62,"頼む",-.57,-.09,.34]]],
  ["B2", "タッカー！ あと一件、お願いします！", [70, 2650, 170],
    [[0,"見る",.61,-.04,0], [.58,"和む",.56,.13,-.15]],
    [[0,"急ぐ",-.67,-.18,.63], [.34,"頼む",-.59,.06,.36], [.74,"頼む",-.56,.26,.78], [.91,"待つ",-.66,-.08,.36]]],
  ["T4", "おや、ベル。来年の仕事なら受け付けるよ。", [110, 3280, 0],
    [[0,"和む",.59,-.03,-.1], [.36,"冗談",.32,-.16,-.38], [.77,"和む",.66,.02,-.15]],
    [[0,"待つ",-.63,.02,.29], [.46,"気づく",-.45,-.12,-.19], [.88,"急ぐ",-.67,.09,.19]]],
  ["B3", "今年の仕事です！", [0, 1300, 110],
    [[0,"気づく",.7,-.12,-.45], [.54,"和む",.63,.09,-.14]],
    [[0,"急ぐ",-.68,-.15,.88], [.62,"頼む",-.61,-.04,.34]]],
  ["T5", "そいつは残念。たった今、仕事納めをしたところでね。", [210, 4260, 160],
    [[0,"和む",.52,.13,-.17], [.35,"冗談",-.38,.17,-.36], [.72,"見る",.59,-.03,0]],
    [[0,"待つ",-.6,.06,.25], [.49,"心配",-.35,.28,-.13], [.91,"頼む",-.55,-.04,.12]]],
  ["B4", "そこをなんとか！ どうしても、今年中に届けたいものがあるんです！", [30, 4840, 390],
    [[0,"見る",.54,.02,-.06], [.41,"聞く",.63,.42,.21], [.555,"待つ",.63,.1,.21], [.85,"考える",.36,.26,.08]],
    [[0,"頼む",-.64,-.09,.47], [.32,"切実",-.31,.55,.12], [.54,"頼む",-.65,-.06,.52], [.89,"待つ",-.62,-.03,.44]]],
  ["T6", "まったく……。こんな年の瀬に、今から地下に潜ってくれる物好きなんて……", [250, 5790, 620],
    [[0,"考える",.33,.32,-.04], [.24,"見る",-.68,-.12,-.18], [.6,"見る",.31,-.12,0], [.88,"気づく",.02,.08,.2]],
    [[0,"心配",-.61,.07,.23], [.32,"心配",-.18,.24,.02], [.78,"待つ",-.56,.02,.1]]],
  ["T7", "……おや？ 今日は運がいいじゃないか、ベル。", [160, 3630, 130],
    [[0,"気づく",.02,.09,.21], [.31,"和む",.01,.02,.36], [.8,"和む",.32,.04,.33]],
    [[0,"待つ",-.62,-.1,.06], [.47,"気づく",-.45,-.17,.31]]],
  ["B5", "えっ？", [80, 650, 380],
    [[0,"和む",.24,.08,.31], [.38,"見る",.01,.08,.46]],
    [[0,"気づく",-.64,-.16,.15], [.68,"気づく",-.04,.08,.4]]],
  ["T8", "やあ、ご一行。今年最後の仕事に、興味はないかい？", [240, 4260, 0],
    [[0,"和む",.02,.03,.66], [.31,"見る",-.12,.08,1], [.76,"和む",.03,.03,.91]],
    [[0,"気づく",-.06,.07,.44], [.28,"和む",-.04,.07,.83], [.73,"待つ",-.05,.03,.87]]]
];

export const score = rows.map(([id, text, [lead, speech, tail], tucker, bell]) => {
  const actor = text ? id.startsWith("B") ? "bell" : "tucker" : null;
  return { id: "OP-" + id, text, actor, lead, speech, tail, tucker, bell,
    take: actor ? "ver4_" + id.toLowerCase() + "_" + actor : null };
});

// 直前案と異なるのは2行。B4でベルが視線を落とし、タッカーが一度うなずく。B5ではタッカーが
// 卓を見るのを待ってから、ベルも「えっ？」の語尾で同じ相手を見る。
export function poseAt(row, role, ratio, earlier = false) {
  const beat = row[role].findLast(b => b[0] <= ratio);
  if (earlier) {
    if (row.id === "OP-B4" && beat[1] === "聞く") return [.41,"待つ",.63,.1,.21];
    if (row.id === "OP-B4" && beat[1] === "切実") return [.32,"心配",-.44,.19,.33];
    if (row.id === "OP-B5" && role === "bell" && ratio >= .39) return [.39, ...row.bell[1].slice(1)];
  }
  return beat;
}

// 本番用の音源を取得しない。将来、受領・試聴済みの12本を事前読込した時の接続口。
// HTMLMediaElement の実尺を使う。再生の失敗・中断で次の行や旧テイクに逃げない。
export function withTakes(clips) {
  return score.map(row => {
    if (!row.take) return row;
    const clip = clips.get(row.id);
    if (!clip || !Number.isFinite(clip.duration) || clip.duration <= 0 ||
        !clip.currentSrc.endsWith("/" + row.take + ".mp3")) throw Error(row.id + " の受領素材を確認してください");
    return { ...row, clip, speech: clip.duration * 1000 };
  });
}

// 秒数の独立した時計。停止時は音を止め、復帰時は同じ位置から。自動復帰しない。
export function rehearsal(rows, render) {
  let index = 0, elapsed = 0, mode = "ready", last = 0, raf = 0, playing = null, generation = 0;
  const length = r => r.lead + r.speech + r.tail;
  const total = rows.reduce((n,r) => n + length(r),0);
  function display() {
    const row = rows[index];
    render({ mode, row, index, elapsed, duration:length(row), total,
      position:rows.slice(0,index).reduce((n,r) => n + length(r),elapsed) });
  }
  function silence() {
    if (playing) { generation++; playing.pause(); playing = null; }
  }
  function hold(next) {
    cancelAnimationFrame(raf);
    silence(); mode = next; display();
  }
  function tick(now) {
    if (mode !== "running") return;
    const row = rows[index];
    const dt = Math.max(0, Math.min(500, now - last));
    last = now;
    if (row.clip && elapsed >= row.lead && elapsed < row.lead + row.speech) {
      const clip = row.clip;
      if (!playing) {
        playing = clip;
        const request = ++generation;
        try {
          clip.currentTime = (elapsed - row.lead)/1000;
          clip.play().catch(() => { if (generation === request) hold("error"); });
        } catch { return hold("error"); }
      }
      if (clip.error || (clip.paused && !clip.ended)) return hold("error");
      elapsed = row.lead + (clip.ended ? row.speech : Math.min(clip.currentTime * 1000, row.speech - .01));
    } else {
      elapsed += dt;
      if (row.clip && elapsed - dt < row.lead) elapsed = Math.min(elapsed, row.lead);
    }
    if (elapsed >= length(row)) {
      silence();
      if (index === rows.length - 1) { elapsed = length(row); return hold("waiting"); }
      index++; elapsed = 0;
    }
    display();
    raf = requestAnimationFrame(tick);
  }
  return {
    start() {
      if (mode === "running" || mode === "error") return;
      if (mode === "waiting") { index = 0; elapsed = 0; }
      mode = "running"; last = performance.now(); display(); raf = requestAnimationFrame(tick);
    },
    pause() { if (mode === "running") hold("paused"); },
    live() { if (mode === "running" || mode === "paused") hold("live"); },
    display
  };
}
