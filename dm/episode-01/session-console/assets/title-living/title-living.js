// タイトル「光苔の星空の下、岩棚の野営」の生きた絵。
// 座標はすべて原画（1672 × 941）のピクセル。外枠に合わせて全体を拡縮する。
// 部品の位置と回転軸は parts.json（title-work/build_parts.sh が書き出す）。
// 動きの層（LIVING_SCENES_DRAFT.md「T」）
//   ①呼吸：光苔のまたたき、魔石の脈動、焚き火と照り返し、鍋の湯気、地図のかすかな揺れ
//   ②生活：BGMの拍に乗る3人（少女＝肩で左右に軽く／ドワーフ＝前後にどっしり、小節の頭でうなずく／エルフ＝耳がぴくっと跳ねる）
//   ③しぐさ：ときどき風が吹く（地図がはためき、炎と湯気がなびき、尾が流れる）。ケンクが首をかしげる。少女が足を止めて眺める
//   ④事件：BGMの静かな区間（ループの継ぎ目の前後）に、遠くを竜が羽ばたいて横切る。ケンクが先に気配に気づき、見上げて目で追う
const W = 1672, H = 941, TAU = Math.PI * 2;

// メインテーマ（The Cobblestone Waltz, Seamless Loop）：150.997秒 = 408拍 = 136小節（3/4）
const MUSIC = { track: "main_theme", loop: 150.997, beat: 150.997 / 408, offset: 0.03 };
const DRAGON = { at: 140, duration: 22 };   // 140秒〜ループをまたいで11秒まで（曲の静かな区間）
const GUST = { min: 22, max: 48, len: 4.5 }; // 風が吹く間隔と長さ（秒）
const FIRE = { x: 433, y: 718 };
const STEAM = { x: 433, y: 640 };
const CHANNEL = "ruosuen-e01-projector";

// 格子点だけをハッシュし、間を補間する連続ノイズ（毎フレームの乱数で震えさせない）。
function noise(seed, t) {
  const i = Math.floor(t), f = t - i;
  const h = n => {
    const a = Math.imul(n ^ seed, 0x45d9f3b);
    return (Math.imul(a ^ (a >>> 16), 0x45d9f3b) >>> 0) / 0xffffffff * 2 - 1;
  };
  return h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f);
}
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = v => v * v * (3 - 2 * v);
// 0→1→0 の山形（立ち上がり a 秒、保持、戻り b 秒）
function pulse(t, start, a, hold, b) {
  const u = t - start;
  if (u < 0 || u > a + hold + b) return 0;
  if (u < a) return ease(u / a);
  if (u < a + hold) return 1;
  return ease(1 - (u - a - hold) / b);
}

export async function mountTitleLiving(host, base = "/assets/title-living") {
  const stage = document.createElement("div");
  stage.className = "tl-stage";
  stage.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;overflow:hidden;`;
  host.appendChild(stage);

  const img = (src, css = "", parent = stage) => {
    const el = new Image();
    el.src = `${base}/${src}`;
    el.decoding = "async";
    el.draggable = false;
    el.style.cssText = `position:absolute;pointer-events:none;${css}`;
    parent.appendChild(el);
    return el;
  };

  let parts = {};
  try { parts = await (await fetch(`${base}/parts.json`)).json(); } catch { /* 部品なしでも背景は出す */ }

  img("plate.webp", `left:0;top:0;width:${W}px;height:${H}px;`);
  const mana = img("mana_glow.webp", `left:0;top:0;width:${W}px;height:${H}px;mix-blend-mode:screen;opacity:0;`);

  // 竜：胴体と2枚の翼（400 × 197 の原寸を縮小して遠くに置く）
  const dragon = document.createElement("div");
  dragon.style.cssText = "position:absolute;left:0;top:0;width:400px;height:197px;transform-origin:200px 98px;opacity:0;filter:blur(0.9px);will-change:transform,opacity;";
  stage.appendChild(dragon);
  const wingFar = img("dragon_FW.webp", "left:0;top:0;width:400px;height:197px;transform-origin:145px 127px;", dragon);
  img("dragon_Body.webp", "left:0;top:0;width:400px;height:197px;", dragon);
  const wingNear = img("dragon_NW.webp", "left:0;top:0;width:400px;height:197px;transform-origin:210px 117px;", dragon);

  // 人物の部品（描く順＝奥から手前）
  const layer = {};
  for (const name of ["map", "kenku", "ear", "dwarf", "girl", "tail", "legA", "legB"]) {
    const p = parts[name];
    if (!p) continue;
    layer[name] = img(`${name}.webp`, `left:${p.x}px;top:${p.y}px;transform-origin:${p.ox}px ${p.oy}px;will-change:transform;`);
  }

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;`;
  stage.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  // 「はじめから」で焚き火が消えるときの層：火元を暗く、野営を冷たく、最後に暗転。
  const shade = (css) => { const d = document.createElement("div"); d.style.cssText = `position:absolute;pointer-events:none;opacity:0;${css}`; stage.appendChild(d); return d; };
  const emberShade = shade(`left:${FIRE.x - 90}px;top:${FIRE.y - 110}px;width:180px;height:180px;mix-blend-mode:multiply;background:radial-gradient(circle at 50% 61%, #1c2236 0%, #2a3350 38%, rgba(60,72,110,0) 70%);`);
  const coolShade = shade(`left:${FIRE.x - 380}px;top:${FIRE.y - 330}px;width:760px;height:620px;mix-blend-mode:multiply;background:radial-gradient(circle at 50% 55%, #46587e 0%, #6a7ca3 45%, rgba(255,255,255,0) 72%);`);
  const blackout = shade(`left:0;top:0;width:${W}px;height:${H}px;background:#000;`);
  let douseAt = null, douseDone = null;

  let moss = [];
  try {
    const txt = await (await fetch(`${base}/moss_pts.txt`)).text();
    moss = txt.trim().split("\n").map((l, i) => {
      const [x, y, a] = l.split(",").map(Number);
      return { x, y, r: 1.4 + Math.min(3, Math.sqrt(a)) * 0.9, seed: i * 7919 + 13, rate: 0.08 + (i * 0.6180339 % 1) * 0.22 };
    }).filter(p => p.y < 300);
  } catch { /* 苔の点がなくても他の層は動かす */ }

  function fit() {
    const r = host.getBoundingClientRect();
    const s = Math.max(r.width / W, r.height / H);
    stage.style.transform = `translate(${(r.width - W * s) / 2}px,${(r.height - H * s) / 2}px) scale(${s})`;
  }
  const ro = new ResizeObserver(fit); ro.observe(host); fit();

  // BGMの再生位置（DM画面が1秒ごとに送る）。届かなければページの時計で動く。
  let clock = null;
  const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL) : null;
  const onMsg = ev => {
    const d = ev.data;
    if (d?.type === "bgm-clock" && d.payload?.track === MUSIC.track) clock = { t: d.payload.t, wall: d.payload.wall };
  };
  bc?.addEventListener("message", onMsg);
  const t0 = performance.now();
  let forceDragonAt = null;
  function musicTime(t) {
    if (clock && Date.now() - clock.wall < 4000) return (clock.t + (Date.now() - clock.wall) / 1000) % MUSIC.loop;
    return t % MUSIC.loop;
  }

  // ③しぐさの予定（30〜90秒おき。重ならないよう、それぞれ別の種で）
  const plan = {
    rest: { next: 40, start: -99, len: 7 },     // 少女が足を止めて眺める
    tilt: { next: 18, start: -99, dir: 1 },     // ケンクが首をかしげる
    gust: { next: 12, start: -99 },             // 風が吹く
  };
  const schedule = (k, t, min, max, seed) => {
    const s = plan[k];
    if (t < s.next) return;
    s.start = t;
    s.next = t + min + (max - min) * (0.5 + 0.5 * noise(seed, t));
    if (k === "tilt") s.dir = noise(seed + 1, t) > 0 ? 1 : -1;
  };

  let raf = 0, alive = true, legAmp = 1;
  function frame(now) {
    if (!alive) return;
    const t = (now - t0) / 1000;
    const mt = musicTime(t);
    const beats = (mt - MUSIC.offset) / MUSIC.beat;
    const bars = beats / 3;
    ctx.clearRect(0, 0, W, H);

    // ── 風：ときどき洞窟の奥から吹き抜ける。いくつもの部品が同じ風に反応する（因果でつなぐ）。
    schedule("gust", t, GUST.min, GUST.max, 81);
    const gu = (t - plan.gust.start) / GUST.len;
    let wind = gu > 0 && gu < 1 ? Math.sin(Math.PI * gu) ** 1.5 * (0.75 + 0.25 * noise(83, t * 2.3)) : 0;
    // 消火：0〜0.5秒で強い風が来て、0.4〜1.3秒で火が消え、1.3〜2.1秒で暗転する。
    const du = douseAt === null ? -1 : t - douseAt;
    const out = du < 0 ? 0 : ease(clamp01((du - 0.4) / 0.9));
    if (du >= 0) {
      wind = Math.max(wind, ease(clamp01(du / 0.5)) * (1 - 0.4 * out) * (0.85 + 0.15 * noise(85, t * 4)));
      emberShade.style.opacity = (0.92 * out).toFixed(3);
      coolShade.style.opacity = (0.75 * out).toFixed(3);
      blackout.style.opacity = ease(clamp01((du - 1.3) / 0.8)).toFixed(3);
      if (du > 2.15 && douseDone) { const done = douseDone; douseDone = null; done(); }
    }

    // ── 焚き火：揺らぎは2つの周波数の連続ノイズ。照り返しも同じ値で動かす。
    const flick = (0.5 + 0.32 * noise(11, t * 3.1) + 0.18 * noise(29, t * 7.3)) * (1 - out);
    ctx.globalCompositeOperation = "lighter";
    const fx = FIRE.x - 14 * wind;                // 風で炎が左へなびく（風は右の大空洞から吹く）
    let g = ctx.createRadialGradient(fx, FIRE.y, 4, fx, FIRE.y, 260 + 20 * wind);
    g.addColorStop(0, `rgba(255,150,60,${0.20 + 0.14 * flick})`);
    g.addColorStop(0.35, `rgba(220,110,40,${0.07 + 0.06 * flick})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(FIRE.x - 270, FIRE.y - 270, 540, 540);
    g = ctx.createRadialGradient(fx, FIRE.y + 4, 2, fx, FIRE.y, 46);
    g.addColorStop(0, `rgba(255,220,140,${(0.25 + 0.3 * flick + 0.12 * wind) * (1 - out)})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(FIRE.x - 50, FIRE.y - 50, 100, 100);

    // ── 光苔：一粒ずつ違う速さで明滅。ときどき天井の一角がゆっくり明るくなる。
    const swellX = W * (0.5 + 0.45 * noise(5, t / 23)), swell = Math.max(0, noise(9, t / 17));
    for (const p of moss) {
      const n = noise(p.seed, t * p.rate * 4);
      const near = Math.exp(-((p.x - swellX) ** 2) / (2 * 260 ** 2)) * swell;
      const a = Math.max(0, n * 0.32 + near * 0.3);
      if (a < 0.03) continue;
      g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
      g.addColorStop(0, `rgba(140,235,220,${a})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(p.x - p.r * 2.6, p.y - p.r * 2.6, p.r * 5.2, p.r * 5.2);
    }

    // ── 鍋の湯気：蓋の隙間から立ち、広がりながら消える。
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 9; i++) {
      const ph = (t / 5.5 + i / 9) % 1;
      const x = STEAM.x + 3 + 10 * noise(100 + i, t * 0.5 + i) + ph * 14 * noise(7, t * 0.2) - ph * 70 * wind;
      const y = STEAM.y - ph * 95;
      const r = 5 + ph * 20;
      const a = 0.16 * Math.sin(Math.PI * ph) * (0.8 + 0.2 * flick);
      g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(225,228,235,${a})`);
      g.addColorStop(1, "rgba(225,228,235,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // ── 消えた焚き火から細い煙が立ち、風に流される。
    if (out > 0) {
      for (let i = 0; i < 7; i++) {
        const ph = clamp01((du - 0.5 - i * 0.12) / 1.6);
        if (ph <= 0 || ph >= 1) continue;
        const x = FIRE.x - ph * 120 * Math.max(wind, 0.4) + 8 * noise(120 + i, t);
        const y = FIRE.y - 10 - ph * 110;
        const r = 8 + ph * 30;
        g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(150,156,172,${0.32 * Math.sin(Math.PI * ph)})`);
        g.addColorStop(1, "rgba(150,156,172,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }

    // ── 魔石：約5秒周期でゆっくり脈打つ。
    mana.style.opacity = (0.25 + 0.45 * (0.5 + 0.5 * Math.sin(TAU * t / 5.2)) * (0.85 + 0.15 * noise(3, t))).toFixed(3);

    // ── 竜（④）。曲の静かな区間に、右から左へ。数回羽ばたいて滑空、を繰り返す。
    let ft = ((mt - DRAGON.at + MUSIC.loop) % MUSIC.loop) / DRAGON.duration;
    if (forceDragonAt !== null) ft = (t - forceDragonAt) / DRAGON.duration;
    if (forceDragonAt !== null && ft >= 1) forceDragonAt = null;
    const flying = ft > 0 && ft < 1;
    if (flying) {
      const tt = ft * DRAGON.duration;
      const cyc = tt % 4.6;                       // 3回羽ばたき（0.95秒×3）＋ 滑空1.75秒
      const flapping = cyc < 2.85;
      const ph = flapping ? (cyc % 0.95) / 0.95 : 0;
      const stroke = flapping ? 0.5 - 0.5 * Math.cos(TAU * ph) : 0;   // 0＝広げた滑空、1＝打ち下ろし
      const glideSag = flapping ? 0 : Math.sin(Math.PI * (cyc - 2.85) / 1.75);
      // 手前の翼は肩の線を軸に上下へ反転（打ち下ろしで体の下へ）。奥の翼は少し伸び縮みするだけ。
      wingNear.style.transform = `rotate(${(stroke * 6 - glideSag * 3).toFixed(2)}deg) scaleY(${(1 - 1.6 * stroke - 0.06 * glideSag).toFixed(3)})`;
      wingFar.style.transform = `rotate(${(-stroke * 5 + glideSag * 2).toFixed(2)}deg) scaleY(${(1 + 0.3 * stroke).toFixed(3)})`;
      const lift = flapping ? -5 * Math.sin(TAU * ph) : 4 * glideSag;  // 打ち下ろしで浮き、滑空で沈む
      // 遠くを飛ぶ：小さく、薄く、地平の霞の近くを。右の崖の向こうから現れ、左の岩壁の手前で霞に消える。
      const x = 1520 - ft * 1200;
      const y = 286 + 22 * ft + lift * 0.6 - 10 * Math.sin(Math.PI * ft);   // 少女の角（y≈333）と輪郭が接しない高さ
      const s = 0.19 + 0.02 * ft;
      const pitch = flapping ? -2 * Math.sin(TAU * ph) : 2 * glideSag;
      dragon.style.opacity = (0.55 * Math.min(1, ft * 7, (1 - ft) * 5)).toFixed(3);
      dragon.style.transform = `translate(${x - 200}px,${y - 98}px) scale(${s.toFixed(3)}) rotate(${(pitch - 3).toFixed(2)}deg)`;
    } else dragon.style.opacity = "0";
    // 竜が通る間は、みんな拍を取るのをやめて見入る（同時に大きく動くのは1つまで）
    const hush = flying ? ease(clamp01(ft / 0.12)) * ease(clamp01((1 - ft) / 0.15)) : 0;

    // ── 少女：肩でワルツの拍を取る。1小節ごとに左右へ傾き、各拍で小さく弾む（1拍目が強い）。
    schedule("rest", t, 30, 90, 41);
    const resting = t - plan.rest.start < plan.rest.len;
    legAmp += ((resting ? 0.15 : 1) - legAmp) * 0.02;
    if (layer.girl) {
      const sway = Math.sin(Math.PI * bars);                       // 2小節で左右1往復
      const bf = beats - Math.floor(beats);
      const accent = Math.floor(beats) % 3 === 0 ? 1 : 0.45;
      const bounce = accent * Math.exp(-bf * 7);
      const k = (resting ? 0.5 : 1) * (1 - 0.85 * hush);
      layer.girl.style.transform = `skewX(${(-1.6 * sway * k).toFixed(3)}deg) scaleY(${(1 - 0.007 * bounce * k).toFixed(4)})`;
    }
    // 足は2小節で1往復（拍に乗る）。左右でずらす。尾はゆっくり。
    const legPh = TAU * bars / 2;
    const a1 = -4 + legAmp * 6.5 * Math.sin(legPh);
    const a2 = -4 + legAmp * 6.5 * Math.sin(legPh + 2.3);
    if (layer.legA) layer.legA.style.transform = `rotate(${a1.toFixed(2)}deg)`;
    if (layer.legB) layer.legB.style.transform = `rotate(${a2.toFixed(2)}deg)`;
    if (layer.tail) layer.tail.style.transform = `rotate(${(3.2 * Math.sin(TAU * bars / 3) + 1.2 * noise(51, t * 0.6) + 7 * wind + 2.5 * wind * Math.sin(TAU * t * 1.7)).toFixed(2)}deg)`;

    // ── ケンク：鳥らしく首をかくっとかしげる。竜が来たら見上げて目で追う。
    if (layer.kenku) {
      schedule("tilt", t, 20, 45, 61);
      const tilt = pulse(t, plan.tilt.start, 0.12, 1.3, 0.25) * 8 * plan.tilt.dir
                 + pulse(t, plan.tilt.start + 1.7, 0.1, 0.6, 0.2) * -5 * plan.tilt.dir;
      // 竜が現れる1.5秒前に、先に気配に気づいて顔を上げる（予兆）
      const u = forceDragonAt !== null ? t - forceDragonAt : ((mt - DRAGON.at + MUSIC.loop) % MUSIC.loop);
      const uu = u > MUSIC.loop - 2 ? u - MUSIC.loop : u;
      const look = ease(clamp01((uu + 1.5) / 0.35)) * ease(clamp01((DRAGON.duration * 0.92 - uu) / 1.5));
      const follow = flying ? (ft - 0.5) * 10 : 0;                // 右上から左上へ目で追う
      layer.kenku.style.transform = `rotate(${(tilt * (1 - look) + look * (-15 + follow)).toFixed(2)}deg)`;
    }

    // ── 地図：いつもはかすかに揺れ、風が吹くとはためく（手で持った下辺が軸）。
    if (layer.map) {
      const flap = wind * (16 + 9 * Math.sin(TAU * t * 4.1) + 5 * Math.sin(TAU * t * 6.7));
      const idle = 1.5 * noise(91, t * 0.7);
      layer.map.style.transform = `perspective(420px) rotateX(${(idle + flap).toFixed(2)}deg) skewX(${(-4 * wind + 0.6 * noise(93, t)).toFixed(2)}deg)`;
    }

    // ── ドワーフ：鼻歌まじりに拍を取る。2小節かけて焚き火の方へ前後に揺れ、小節の頭で小さくうなずく。
    if (layer.dwarf) {
      const bf = beats - Math.floor(beats);
      const head = Math.floor(beats) % 3 === 0 ? Math.exp(-bf * 6) : 0;
      const rock = 0.9 * Math.sin(Math.PI * bars) * (1 - 0.85 * hush);
      layer.dwarf.style.transform = `rotate(${(rock + 0.7 * head * (1 - hush)).toFixed(3)}deg) scaleY(${(1 - 0.004 * head).toFixed(4)})`;
    }

    // ── エルフ：同じ拍で耳がぴくっと跳ねる（1拍目が大きく、2・3拍目は小さく）。
    if (layer.ear) {
      const bf = beats - Math.floor(beats);
      const k = (Math.floor(beats) % 3 === 0 ? 1 : 0.35) * (1 - hush);
      layer.ear.style.transform = `rotate(${(-9 * k * Math.exp(-bf * 9) * Math.sin(Math.min(1, bf * 12) * Math.PI / 2)).toFixed(2)}deg)`;
    }

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    stage,
    // 試写用：竜をすぐ飛ばす
    flyNow() { forceDragonAt = (performance.now() - t0) / 1000; },
    gustNow() { plan.gust.start = (performance.now() - t0) / 1000; },
    // 「はじめから」：風で焚き火が消えて暗転する。暗転しきったら解決する。
    extinguish() {
      if (douseAt !== null) return Promise.resolve();
      douseAt = (performance.now() - t0) / 1000;
      return new Promise(res => { douseDone = res; });
    },
    // タイトルへ戻ったとき：火を戻す
    relight() {
      douseAt = null; douseDone = null;
      for (const d of [emberShade, coolShade, blackout]) d.style.opacity = "0";
    },
    destroy() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      bc?.removeEventListener("message", onMsg); bc?.close(); stage.remove();
    },
  };
}
