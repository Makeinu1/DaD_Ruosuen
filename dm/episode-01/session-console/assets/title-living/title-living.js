// タイトル「光苔の星空の下、岩棚の野営」の生きた絵。
// 座標はすべて原画（1672 × 941）のピクセル。外枠に合わせて全体を拡縮する。
// 前景は4人の野営。終幕で使う旧 plate.webp は独立して残す。
import { getPerfProfile } from "../perf-profile.js";
const W = 1672, H = 941, TAU = Math.PI * 2;

// メインテーマ（The Cobblestone Waltz, Seamless Loop）：142.8953秒 = 384拍 = 128小節（3/4）
const MUSIC = { track: "waltz", loop: 142.8953, beat: 142.8953 / 384, offset: 0.03 };
const DRAGON = { at: 140, duration: 22 };   // 140秒〜ループをまたいで約19秒まで（曲の静かな区間）
const GUST = { min: 22, max: 48, len: 4.5 }; // 風が吹く間隔と長さ（秒）
const FIRE = { x: 422, y: 712 };
const STEAM = { x: 421, y: 631 };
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
// 原画の動かす範囲だけを 4 px 格子で扱う。各点の変位をセル内で補間し、
// 毎回、元の色を逆引きする。格子の外周と接地点は動かさず、残像や継ぎ目を防ぐ。
function patch(stage, plate, x0, y0, width, height, displacement) {
  const c = document.createElement("canvas");
  c.width = width; c.height = height;
  c.style.cssText = `position:absolute;left:${x0}px;top:${y0}px;pointer-events:none`;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(plate, -x0, -y0);
  const frame = ctx.getImageData(0, 0, width, height);
  const out = frame.data, src = out.slice(), step = 4, stride = width * 4;
  const cols = width / step + 1;
  const dx = new Float32Array(cols * (height / step + 1)), dy = new Float32Array(dx.length);
  stage.appendChild(c);
  return state => {
    // 外周の格子点は変位ゼロ。
    for (let y = step; y < height; y += step) {
      for (let x = step; x < width; x += step) {
        const i = (y * cols + x) / step;
        const [u, v] = displacement(x + x0, y + y0, state);
        dx[i] = u;
        dy[i] = v;
      }
    }
    for (let y = 0; y < height - 1; y++) {
      const f = y % step / step;
      let i = Math.floor(y / step) * cols;
      for (let x = 0; x < width; x += step, i++) {
        const u = (1-f) * dx[i] + f * dx[i+cols], v = (1-f) * dy[i] + f * dy[i+cols];
        const du = ((1-f) * dx[i+1] + f * dx[i+1+cols] - u) / step;
        const dv = ((1-f) * dy[i+1] + f * dy[i+1+cols] - v) / step;
        for (let k = 0; k < step && x+k < width-1; k++) {
          // 補間に使う右端・下端の隣接画素も範囲に収める。
          const px = Math.max(0, Math.min(width-1, x+k-u-k*du));
          const py = Math.max(0, Math.min(height-1, y-v-k*dv));
          const a = Math.min(width-2, Math.floor(px)), b = Math.min(height-2, Math.floor(py));
          const s = px-a, r = py-b;
          const at = b * stride + a * 4, dest = y * stride + (x+k) * 4;
          for (let j = 0; j < 3; j++) {
            const p = at+j, q = p+stride;
            out[dest+j] = (1-r)*((1-s)*src[p] + s*src[p+4]) + r*((1-s)*src[q] + s*src[q+4]);
          }
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}

const bell = (x, y) => ease(clamp01(1 - x*x - y*y));

// 1人6枚。各シートは左上から横3×縦2。位置は原画座標、尺はワルツの拍数。
// 座面・靴底・偽足の接点を合わせ、ポーズの間は前の原画を保持する。
const CAST = [
  {
    id: "priest", x: 366, y: 315, size: 380, offset: [0,0,0,0,0,0],
    cycle: [8.5, 8.93, 10, 14.5, 16.3, 24], delay: 0,
    reaction: [4, 8.8, 10.4], shadows: [[547,661,147,26],[561,675,37,10],[683,655,43,10]],
  },
  {
    id: "rolan", x: 895, y: 341, size: 254, offset: [0,0,0,1,1,0],
    cycle: [3.6, 4.1, 4.7, 5.35, 7.9, 9, 12.75, 13.4, 14.2, 14.75, 16], delay: 1.5,
    order: [1,2,3,4,5,6,1,2,3,2,1],
    reaction: [2.3, 5.4, 7], shadows: [[1024,495,62,10]],
  },
  {
    id: "oliver", x: 21, y: 500, size: 361, offset: [0,5,9,-2,1,-4],
    cycle: [2.8, 3.3, 6.7, 7.1, 8.6, 10, 15.3, 16, 19.8, 20.7, 24], delay: 0,
    order: [1,2,3,4,5,6,1,2,3,2,1],
    reaction: [8.7, 11.3, 12.4], shadows: [[197,786,105,24],[298,837,62,12],[99,832,67,13]],
  },
  {
    id: "farseek", x: 507, y: 616, size: 235, offset: [0,9,7,0,8,8],
    cycle: [3.4, 4.05, 4.48, 4.99, 5.54, 8], delay: 0.85,
    shadows: [[637,794,113,13]],
  },
];

function celIndex(actor, beats, flight) {
  if (actor.reaction) {
    const [start, hold, end] = actor.reaction;
    if (flight >= start && flight < end) {
      if (actor.id === "priest" && flight < start + 0.14) return 1;
      if (actor.id === "oliver") return flight < hold ? 4 : 5;
      if (flight < start + 0.36) return 2;
      return flight < hold ? 3 : 4;
    }
  }
  const period = actor.cycle.at(-1);
  const phase = ((beats + actor.delay) % period + period) % period;
  const step = actor.cycle.findIndex(stop => phase < stop);
  return actor.order ? actor.order[step] - 1 : step;
}

// 魔石とルーペの光は手の位置に追随する。
const GEMS = [[405,156],[405,155],[401,133],[383,86],[382,78],[390,162]];
const LENSES = [[355,180],[362,161],[364,157],[337,156],[324,162],[348,182]];

function mountCel(stage, actor, sheet) {
  const {id, x, y, size, shadows} = actor;
  for (const [cx,cy,rx,ry] of shadows) {
    const shade = document.createElement("div");
    shade.style.cssText = `position:absolute;left:${cx-rx}px;top:${cy-ry}px;width:${rx*2}px;height:${ry*2}px;background:radial-gradient(ellipse,rgba(16,8,22,.62),transparent 72%)`;
    stage.appendChild(shade);
  }
  const canvas = document.createElement("canvas");
  canvas.dataset.camper = id;
  canvas.width = canvas.height = 512;
  canvas.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
  stage.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let last = -1;
  const light = {};
  return (beats, flight) => {
    const i = celIndex(actor, beats, flight);
    if (last !== i) {
      last = i;
      const left = x + actor.offset[i];
      canvas.style.left = left + "px";
      canvas.dataset.cel = String(i+1);
      ctx.clearRect(0,0,512,512);
      ctx.drawImage(sheet, (i%3)*512, Math.floor(i/3)*512, 512,512, 0,0,512,512);
      if (id === "oliver") {
        light.x = left + GEMS[i][0]*size/512;
        light.y = y + GEMS[i][1]*size/512;
        light.lx = left + LENSES[i][0]*size/512;
        light.ly = y + LENSES[i][1]*size/512;
      }
    }
    return light;
  };
}

// 司祭の手前にくる三脚・鍋と、スライムの手前の仮面を背景から一度だけ重ね直す。
function foreground(stage, plate) {
  const canvas = document.createElement("canvas");
  canvas.width = 582; canvas.height = 322;
  canvas.style.cssText = "position:absolute;left:340px;top:490px";
  const ctx = canvas.getContext("2d");
  ctx.translate(-340,-490);
  ctx.clip(new Path2D(
    "M402 498L408 494L419 518L428 494L436 496L426 524L539 751L528 755L422 540L420 539L346 741L340 740L411 527Z " +
    "M416 526H424V622H416Z M390 627Q421 610 457 625L455 636Q483 690 422 686Q362 690 391 635Z " +
    "M731 779Q728 764 757 756L775 722L909 717L920 809H738Q726 799 731 779Z"
  ));
  ctx.drawImage(plate,0,0);
  stage.appendChild(canvas);
}

function mountFlame(stage, plate) {
  // 薪と鍋の間の炎。根元から舌先へ流れる。
  return patch(stage, plate, 380, 680, 84, 60, (x, y, {t, breeze, flick}) => {
      const heat = bell((x-422)/42, (y-705)/25);
      return [heat*(3.6*Math.sin(15*t + y/6 + x/8)-6*breeze),
              heat*(5*Math.sin(13*t+x/5) + 3 - 7*flick)];
    });
}

// 光苔は新しい天井の明るい青い画素から拾う。旧背景の座標は使わない。
function ceiling(plate) {
  const c = document.createElement("canvas");
  c.width = W; c.height = 172;
  const ctx = c.getContext("2d");
  ctx.drawImage(plate, 0, 0);
  const pixels = ctx.getImageData(0, 0, W, c.height).data, points = [];
  for (let y = 0; y < c.height; y += 3) {
    for (let x = 0; x < W; x += 3) {
      const i = (y*W+x)*4;
      if (pixels[i+1] > 155 && pixels[i+2] > 195 && pixels[i] < 166) {
        const radius = (2 + pixels[i+1]/180) * 2.6;
        points.push({x, dx: x-radius, dy: y-radius, size: radius*2, seed:i, rate:0.15 + 0.10*noise(i, 0)});
      }
    }
  }
  return points;
}

function motes(ctx, t, breeze, flick, glow, gem) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // 火の粉。鍋の両脇から巻き上がり、風下へ流れる。
  for (let i = 0; i < 16; i++) {
    const u = (t/(1.6 + 0.12*i) + i*0.618) % 1;
    const x = 422 + (i%2 ? 1 : -1)*(32 + 20*u) + 9*Math.sin(7*u+i) - 53*u*breeze;
    const y = 723 - u*(75 + (i*17)%88);
    const a = Math.sin(Math.PI*u)**2 * (0.61 + 0.38*flick);
    glow(x,y,5,"#ff6513",a*0.56);
    glow(x,y,2.2,"#ffe998",a);
  }
  // 谷を漂う胞子。近くの粒ほど速く、寿命の両端で透明に。
  for (let i = 0; i < 74; i++) {
    const near = (i*0.37)%1;
    const u = (t/(18 - near*9) + i*0.618) % 1;
    const x = 290 + (i*349)%1480 - u*(92 + 125*near) + 15*Math.sin(t*0.55+i) - 22*breeze;
    const y = 252 + (i*137)%630 - u*95 + 11*Math.cos(t*0.79+i);
    const a = (0.25 + 0.17*Math.sin(t+i)) * Math.sin(Math.PI*u)**2;
    glow(x,y,4+4*near,"#29ccff",a*0.5);
    glow(x,y,1+1.9*near,"#abffff",a);
  }
  // 魔石の縁から指先とルーペへ。
  const pulse = (0.5 + 0.5*Math.sin(TAU*t/5.2))**2;
  glow(gem.x,gem.y,35,"#ac52ff",0.14 + 0.38*pulse);
  glow(gem.x,gem.y,9,"#feacff",0.16 + 0.55*pulse);
  glow(gem.lx,gem.ly,5,"#e7beff",0.46*pulse);
  ctx.restore();
}

function gust(elapsed) {
  const u = elapsed / GUST.len;
  return u > 0 && u < 1 ? Math.sin(Math.PI*u)**1.5 * (0.83 + 0.17*noise(83, elapsed*1.4)) : 0;
}

export async function mountTitleLiving(host, base = "/assets/title-living", previewClock = null) {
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
    parent?.appendChild(el);
    return el;
  };

  // 全員をデコードしてから一度に表示。転送不良なら採用静止画で開幕できる。
  const sheets = CAST.map(actor => img("cels-" + actor.id + ".webp", "display:none", null));
  let plate = img("camp-empty.webp", "left:0;top:0;visibility:hidden");
  const actors = {};
  try {
    await Promise.all([plate, ...sheets].map(el => el.decode()));
    if (sheets.some(el => el.naturalWidth !== 1536 || el.naturalHeight !== 1024)) {
      throw new Error("Unexpected cel sheet dimensions");
    }
    CAST.forEach((actor,i) => {
      actors[actor.id] = mountCel(stage, actor, sheets[i]);
      actors[actor.id](0, -1);
    });
    foreground(stage, plate);
    plate.style.visibility = "visible";
  } catch (err) {
    console.warn("[title-living] 静止画に切り替えます", err);
    stage.replaceChildren();
    plate = img("camp-4pc-v01.webp", "left:0;top:0");
    await plate.decode();
  }
  const flame = mountFlame(stage, plate);
  const moss = ceiling(plate);

  // 竜：胴体と2枚の翼（400 × 197 の原寸を縮小して遠くに置く）
  const dragon = document.createElement("div");
  dragon.style.cssText = "position:absolute;left:0;top:0;width:400px;height:197px;transform-origin:200px 98px;opacity:0;filter:blur(0.9px);will-change:transform,opacity;";
  stage.appendChild(dragon);
  const wingFar = img("dragon_FW.webp", "left:0;top:0;width:400px;height:197px;transform-origin:145px 127px;", dragon);
  img("dragon_Body.webp", "left:0;top:0;width:400px;height:197px;", dragon);
  const wingNear = img("dragon_NW.webp", "left:0;top:0;width:400px;height:197px;transform-origin:210px 117px;", dragon);

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  canvas.style.cssText = `position:absolute;mix-blend-mode:screen;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;`;
  stage.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  // 「はじめから」押下後の暗転層（焚き火の温もりを保ったままクリーンに暗転する）。
  const shade = (css) => { const d = document.createElement("div"); d.style.cssText = `position:absolute;pointer-events:none;opacity:0;${css}`; stage.appendChild(d); return d; };
  const blackout = shade(`left:0;top:0;width:${W}px;height:${H}px;background:#000;`);
  let douseAt = null, douseDone = null;

  function makeGlowSprite(size, stops, innerRadius = 0, offsetY = 0) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const half = size / 2;
    const grad = g.createRadialGradient(half, half + offsetY, innerRadius, half, half, half);
    for (const [off, col] of stops) grad.addColorStop(off, col);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  const fireOuterSprite = makeGlowSprite(540, [
    [0, "rgba(255,150,60,1)"],
    [0.35, "rgba(220,110,40,0.42)"],
    [1, "rgba(0,0,0,0)"]
  ], 4);
  const fireCoreSprite = makeGlowSprite(92, [
    [0, "rgba(255,220,140,1)"],
    [1, "rgba(0,0,0,0)"]
  ], 2, 4);
  const smokeSprite = makeGlowSprite(64, [
    [0, "rgba(225,228,235,1)"],
    [1, "rgba(225,228,235,0)"]
  ]);
  const mossDotSprite = makeGlowSprite(48, [
    [0, "rgba(140,235,220,1)"],
    [1, "rgba(0,0,0,0)"]
  ]);

  // 火の粉・胞子・魔石・気泡も色ごとに初回だけ描き、同じ光を使い回す。
  const lights = new Map();
  function glow(x, y, r, color, alpha) {
    if (!lights.has(color)) {
      lights.set(color, makeGlowSprite(72, [[0, color], [1, color + "00"]]));
    }
    ctx.globalAlpha = alpha;
    ctx.drawImage(lights.get(color), x-r, y-r, r*2, r*2);
  }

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
    const preview = previewClock?.();
    if (Number.isFinite(preview)) return preview % MUSIC.loop;
    if (clock && Date.now() - clock.wall < 4000) return (clock.t + (Date.now() - clock.wall) / 1000) % MUSIC.loop;
    return t % MUSIC.loop;
  }

  let nextGust = 12, gustAt = -99;
  let raf = 0, alive = true, last = -Infinity;
  const { livingMinFrameMs } = getPerfProfile();
  // 非表示タブと本編では予約を止め、復帰時に音楽の現在位置から再開する。
  function syncPlayback() {
    cancelAnimationFrame(raf);
    if (!alive || document.hidden || (host.id === "titleLiving" && !host.classList.contains("on"))) return;
    last = -Infinity;
    raf = requestAnimationFrame(frame);
  }
  const visibility = new MutationObserver(syncPlayback);
  visibility.observe(host, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", syncPlayback);

  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (now - last < livingMinFrameMs) return;
    last = now;
    const t = (now - t0) / 1000;
    const mt = musicTime(t);
    const beats = (mt - MUSIC.offset) / MUSIC.beat;
    const flight = forceDragonAt === null ? (mt - DRAGON.at + MUSIC.loop) % MUSIC.loop : t - forceDragonAt;
    ctx.clearRect(0, 0, W, H);

    // ── 風：ときどき洞窟の奥から吹き抜ける。いくつもの部品が同じ風に反応する（因果でつなぐ）。
    if (t >= nextGust) {
      gustAt = t;
      nextGust = t + GUST.min + (GUST.max-GUST.min)*(0.5 + 0.5*noise(81, t));
    }
    const breeze = gust(t-gustAt-0.68);
    // 幕開け遷移：0〜0.25秒でボタン反応とタイトル引きを受け、0.25〜0.85秒でクリーンに黒暗転する。
    const du = douseAt === null ? -1 : t - douseAt;
    if (du >= 0) {
      blackout.style.opacity = ease(clamp01((du - 0.25) / 0.60)).toFixed(3);
      if (du > 0.88 && douseDone) { const done = douseDone; douseDone = null; done(); }
    }

    // ── 焚き火：揺らぎは2つの周波数の連続ノイズ。事前ベイク・スプライトで描画（グラデーション生成0回）。
    const flick = 0.5 + 0.32 * noise(11, t * 3.1) + 0.18 * noise(29, t * 7.3);
    ctx.globalCompositeOperation = "lighter";
    // マフラーに届いた風が焚き火に達するまでの遅れと、4人用の光量を保つ。
    const fx = FIRE.x - 12 * breeze;
    const fireR = 260 + 20 * breeze;
    ctx.globalAlpha = 0.06 + 0.20 * flick;
    ctx.drawImage(fireOuterSprite, fx - fireR, FIRE.y - fireR, fireR * 2, fireR * 2);
    ctx.globalAlpha = 0.08 + 0.32 * flick + 0.12 * breeze;
    ctx.drawImage(fireCoreSprite, fx - 46, FIRE.y - 46, 92, 92);

    // ── 光苔：一粒ずつ独立した位相・速度で明滅（事前ベイク mossDotSprite を直接描画し、グラデーション生成0回・同期感ゼロ）。
    const swellX = W * (0.5 + 0.45 * noise(5, t / 23)), swell = Math.max(0, noise(9, t / 17));
    const invTwoSigmaSq = 1 / (2 * 260 * 260);
    for (let i = 0; i < moss.length; i++) {
      const p = moss[i];
      const n = noise(p.seed, t * p.rate * 4);
      const dx = p.x - swellX;
      const near = swell > 0.005 ? Math.exp(-(dx * dx) * invTwoSigmaSq) * swell : 0;
      const a = n * 0.32 + near * 0.3;
      if (a < 0.03) continue;
      ctx.globalAlpha = a > 1 ? 1 : a;
      ctx.drawImage(mossDotSprite, p.dx, p.dy, p.size, p.size);
    }

    // ── 鍋の湯気：蓋の隙間から立ち、広がりながら消える（スプライト9回）。
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 9; i++) {
      const ph = (t / 5.5 + i / 9) % 1;
      const x = STEAM.x + 3 + 10 * noise(100 + i, t * 0.5 + i) + ph * 14 * noise(7, t * 0.2) - ph * 66 * breeze;
      const y = STEAM.y - ph * 95;
      const r = 5 + ph * 20;
      ctx.globalAlpha = 0.16 * Math.sin(Math.PI * ph) * (0.8 + 0.2 * flick);
      ctx.drawImage(smokeSprite, x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;

    // 風景は連続描画。各人は原画が変わったときだけ再描画する。
    flame({t, breeze, flick});
    actors.priest?.(beats, flight);
    actors.rolan?.(beats, flight);
    actors.farseek?.(beats, flight);
    const gem = actors.oliver?.(beats, flight) || { x:314, y:612, lx:286, ly:610 };
    motes(ctx, t, breeze, flick, glow, gem);

    // ── 竜。曲の静かな区間に、右から左へ。数回羽ばたいて滑空、を繰り返す。
    const ft = flight / DRAGON.duration;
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
      const y = 286 + 22 * ft + lift * 0.6 - 10 * Math.sin(Math.PI * ft);   // 司祭の髪（y≈326）と輪郭が接しない高さ
      const s = 0.19 + 0.02 * ft;
      const pitch = flapping ? -2 * Math.sin(TAU * ph) : 2 * glideSag;
      dragon.style.opacity = (0.55 * Math.min(1, ft * 7, (1 - ft) * 5)).toFixed(3);
      dragon.style.transform = `translate(${x - 200}px,${y - 98}px) scale(${s.toFixed(3)}) rotate(${(pitch - 3).toFixed(2)}deg)`;
    } else dragon.style.opacity = "0";
  }
  syncPlayback();

  return {
    stage,
    // 試写用：竜をすぐ飛ばす
    flyNow() { forceDragonAt = (performance.now() - t0) / 1000; },
    gustNow() { gustAt = (performance.now() - t0) / 1000; nextGust = gustAt + GUST.min; },
    // 「はじめから」：焚き火の温もりを保ったまま約0.85秒でクリーンに暗転する。
    extinguish() {
      if (douseAt !== null) return Promise.resolve();
      douseAt = (performance.now() - t0) / 1000;
      return new Promise(res => { douseDone = res; });
    },
    // タイトルへ戻ったとき：暗転を解除する
    relight() {
      douseAt = null; douseDone = null;
      blackout.style.opacity = "0";
    },
    destroy() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      bc?.removeEventListener("message", onMsg); bc?.close(); stage.remove();
    },
  };
}
