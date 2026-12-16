// Same opening effects for the standalone stage and the single DM voice bus.
export function playStartSE(ctx, output = ctx?.destination) {
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 783.99, 1046.5].forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = i === 2 ? "triangle" : "sine";
    osc.frequency.setValueAtTime(f, now + i * 0.045);
    gain.gain.setValueAtTime(0.0001, now + i * 0.045);
    gain.gain.linearRampToValueAtTime(0.18 / (i + 1), now + i * 0.045 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.72);
    osc.connect(gain).connect(output);
    osc.start(now + i * 0.045);
    osc.stop(now + i * 0.045 + 0.75);
  });
}

// キュー7 の予兆：外の石畳を駆けてくる軽い足音（4歩、だんだん近く）
export function playFootstepsSE(ctx, output = ctx?.destination) {
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.16, 0.31, 0.45].forEach((d, i) => {
    const len = Math.floor(ctx.sampleRate * 0.07);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let j = 0; j < len; j++) data[j] = (Math.random() * 2 - 1) * Math.exp(-j / (len * 0.18));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.setValueAtTime(520 + i * 90, now + d);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.10 + i * 0.05, now + d);
    src.connect(f).connect(g).connect(output);
    src.start(now + d);
  });
}

// 扉が開く：重い板の低い音と、扉の鈴（真鍮の小さな鐘。2つの倍音がゆっくり減る）
export function playDoorBellSE(ctx, output = ctx?.destination) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const o = ctx.createOscillator();
  const go = ctx.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(110, now);
  o.frequency.exponentialRampToValueAtTime(70, now + 0.22);
  go.gain.setValueAtTime(0.16, now);
  go.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  o.connect(go).connect(output);
  o.start(now); o.stop(now + 0.32);
  [[1318.5, 0.11, 1.4], [2637, 0.045, 0.8], [3520, 0.02, 0.5]].forEach(([f, a, dur]) => {
    [0.02, 0.2].forEach((d, k) => {
      const b = ctx.createOscillator();
      const gb = ctx.createGain();
      b.type = "sine";
      b.frequency.setValueAtTime(f * (k ? 1.003 : 1), now + d);
      gb.gain.setValueAtTime(0.0001, now + d);
      gb.gain.linearRampToValueAtTime(a * (k ? 0.55 : 1), now + d + 0.006);
      gb.gain.exponentialRampToValueAtTime(0.0001, now + d + dur);
      b.connect(gb).connect(output);
      b.start(now + d); b.stop(now + d + dur + 0.05);
    });
  });
}
