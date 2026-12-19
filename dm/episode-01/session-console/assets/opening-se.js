// Same opening effects for the standalone stage and the single DM voice bus.
// 「はじめから」押下時の手応え：木・革の低い単発クリック（約0.12秒、即時アタック・残響なし）
export function playStartSE(ctx, output = ctx?.destination) {
  if (!ctx) return;
  const now = ctx.currentTime;

  // 低域の胴鳴り（木・革の落ち着いた手応え）
  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  body.type = "triangle";
  body.frequency.setValueAtTime(165, now);
  body.frequency.exponentialRampToValueAtTime(72, now + 0.075);
  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.linearRampToValueAtTime(0.22, now + 0.003);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  body.connect(bodyGain).connect(output);
  body.start(now);
  body.stop(now + 0.12);

  // 極短のクリック成分（高域を抑えた自然なアタック）
  const len = Math.floor(ctx.sampleRate * 0.035);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.16));
  }
  const click = ctx.createBufferSource();
  click.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1100, now);
  filter.Q.setValueAtTime(1.4, now);
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.14, now);
  click.connect(filter).connect(clickGain).connect(output);
  click.start(now);
}

// 遠景への切り替わりに一息だけ。固定長・低中域・残響なし。
export function playOpeningWindSE(ctx, output = ctx?.destination, level = 0.35) {
  if (!ctx || level <= 0) return;
  const now = ctx.currentTime;
  const start = now + 0.18, duration = 1.9;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let drift = 0;
  for (let i = 0; i < data.length; i++) {
    drift = 0.965 * drift + (Math.random() * 2 - 1) * 0.035;
    data[i] = drift * 3;
  }
  const wind = ctx.createBufferSource();
  const body = ctx.createBiquadFilter(), soften = ctx.createBiquadFilter(), envelope = ctx.createGain();
  wind.buffer = buffer;
  body.type = "bandpass";
  body.frequency.setValueAtTime(380, start);
  body.frequency.exponentialRampToValueAtTime(620, start + .68);
  body.frequency.exponentialRampToValueAtTime(240, start + duration);
  body.Q.value = .68;
  soften.type = "lowpass";
  soften.frequency.value = 760;
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(.43 * Math.min(1, level), start + .62);
  envelope.gain.exponentialRampToValueAtTime(.0001, start + duration - .02);
  envelope.gain.linearRampToValueAtTime(0, start + duration);
  wind.connect(body).connect(soften).connect(envelope).connect(output);
  wind.onended = () => [wind, body, soften, envelope].forEach(node => node.disconnect());
  wind.start(start);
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
