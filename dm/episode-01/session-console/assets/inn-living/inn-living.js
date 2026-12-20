// 宿「モグラの寝床」の生きた絵（オープニングのキュー2〜10）— HDピクセル版 002 統合
// 正本アセット: dm/episode-01/stills/hd-pixel-b/002.webp および 002/ 配下（/hd-pixel/ 経由で配信）
//   - 暖炉: 実コマ4状態（4.5fps不規則ゆらぎ）＋薪崩れの火の粉・照り返し
//   - 前景3名: 5コマ×4fps（ドラゴンボーン・エルフ女性・髭の男性を1人ずつ＋静寂）
//   - タッカー＆掲示板紙票: 公式タッカー5ポーズ（T0/T1/T2/T3/T5）＋実輪郭紙票マスク6枚連動
//   - 光影・環境: 手前天井ランタン1基のみの火のゆらめき＋2層冬雲窓光＋湯気・エアモート・火の粉
//   - キュー7: 耳を傾け(T5)→冬の冷気＆青い光の楔→ヒットストップ→ADV立ち絵へ切り替え

const W = 1672, H = 941;

const FIRE_SEQ = [
  "W_low", "M", "W_mid", "W_peak", "W_mid", "W_peak",
  "M", "W_mid", "W_low", "M", "W_peak", "W_mid",
];

const BOXES = {
  dragonborn: [920, 430, 225, 245],
  elf_woman: [520, 430, 126, 205],
  bearded_man: [646, 430, 169, 220],
  hearth_fire: [1295, 415, 170, 100],
};

// 6枚の実輪郭紙票マスク（外す順）
const SLIPS = [
  { id: 4, key: "slip_erase_4", x: 363, y: 342, w: 41, h: 66 },
  { id: 3, key: "slip_erase_3", x: 392, y: 330, w: 64, h: 110 },
  { id: 6, key: "slip_erase_6", x: 332, y: 372, w: 48, h: 81 },
  { id: 8, key: "slip_erase_8", x: 371, y: 403, w: 85, h: 83 },
  { id: 5, key: "slip_erase_5", x: 280, y: 349, w: 60, h: 76 },
  { id: 2, key: "slip_erase_2", x: 298, y: 311, w: 54, h: 53 },
];

// キューの初めに掲示板に残っている紙票の数（6枚ベース、キュー6の終わりに0）
const SLIPS_AT_CUE = { 2: 6, 3: 5, 4: 4, 5: 2, 6: 1 };

const L2_SEQ = [
  { actor: "dragonborn", gap: 4.5 },
  { actor: "elf_woman", gap: 3.8 },
  { actor: "bearded_man", gap: 5.2 },
];

const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = v => v * v * (3 - 2 * v);

function loadImg(url) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error(`Failed to load ${url}`));
    im.src = url;
  });
}

export async function mountInnLiving(host, base = "/hd-pixel") {
  const stage = document.createElement("div");
  stage.className = "inn-stage";
  stage.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;overflow:hidden;transition:filter 0.6s ease;`;
  host.appendChild(stage);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;`;
  stage.appendChild(canvas);
  const ctx = canvas.getContext("2d", { alpha: false });
  function makeRadialSprite(size, stops) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const half = size / 2;
    const grad = g.createRadialGradient(half, half, 0, half, half, half);
    for (const [off, col] of stops) grad.addColorStop(off, col);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  const tuckerShadowSprite = makeRadialSprite(128, [[0, "rgba(22, 13, 8, 0.46)"], [1, "rgba(22, 13, 8, 0)"]]);
  const lanternHaloSprite = makeRadialSprite(256, [[0, "rgba(255, 206, 118, 1)"], [0.45, "rgba(255, 174, 76, 0.42)"], [1, "rgba(255, 150, 50, 0)"]]);
  const lanternFlameSprite = makeRadialSprite(64, [[0, "rgba(255, 248, 212, 1)"], [0.45, "rgba(255, 198, 86, 0.69)"], [1, "rgba(255, 140, 36, 0)"]]);
  const hearthGlowSprite = makeRadialSprite(256, [[0, "rgba(255, 162, 68, 1)"], [1, "rgba(255, 130, 40, 0)"]]);
  const steamPuffSprite = makeRadialSprite(64, [[0, "rgba(248, 236, 216, 1)"], [1, "rgba(248, 236, 216, 0)"]]);
  const cachedShaftGrad = ctx.createLinearGradient(535, 320, 770, 680);
  cachedShaftGrad.addColorStop(0, "rgba(195, 215, 235, 1)");
  cachedShaftGrad.addColorStop(1, "rgba(195, 215, 235, 0)");
  const cachedWedgeGrad = ctx.createLinearGradient(0, 722, 0, H);
  cachedWedgeGrad.addColorStop(0, "rgba(140, 185, 255, 1)");
  cachedWedgeGrad.addColorStop(1, "rgba(100, 140, 225, 0.24)");


  function fit() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const s = Math.max(r.width / W, r.height / H);
    stage.style.transform = `translate(${(r.width - W * s) / 2}px,${(r.height - H * s) / 2}px) scale(${s})`;
  }
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  fit();

  const assetUrls = {
    M: `${base}/002.webp`,
    wind_hearth_fire_W_low: `${base}/002/wind_hearth_fire_W_low.webp`,
    wind_hearth_fire_M: `${base}/002/wind_hearth_fire_M.webp`,
    wind_hearth_fire_W_mid: `${base}/002/wind_hearth_fire_W_mid.webp`,
    wind_hearth_fire_W_peak: `${base}/002/wind_hearth_fire_W_peak.webp`,
    tuckerT0: `${base}/002/official_tuckerT0.webp`,
    tuckerT1: `${base}/002/official_tuckerT1.webp`,
    tuckerT2: `${base}/002/official_tuckerT2.webp`,
    tuckerT3: `${base}/002/official_tuckerT3.webp`,
    tuckerT5: `${base}/002/official_tuckerT5.webp`,
    ...Object.fromEntries(SLIPS.map(s => [s.key, `${base}/002/${s.key}.webp`])),
    ...Object.fromEntries(
      ["dragonborn", "elf_woman", "bearded_man"].flatMap(a =>
        [1, 2, 3, 4, 5].map(f => [`${a}_f${f}`, `${base}/002/${a}_f${f}.webp`])
      )
    ),
  };

  const imgs = Object.fromEntries(
    await Promise.all(Object.entries(assetUrls).map(async ([k, url]) => [k, await loadImg(url)]))
  );

  // 決定論的パーティクル
  const steamPuffs = Array.from({ length: 24 }, (_, i) => ({
    src: i < 10 ? 0 : i < 18 ? 1 : 2,
    phase: (i * 0.6180339) % 1,
    speed: 0.16 + ((i * 19) % 10) * 0.008,
    drift: (((i * 37) % 100) / 100 - 0.5) * 14,
  }));
  const motes = Array.from({ length: 24 }, (_, i) => ({
    x: 520 + ((i * 53) % 260),
    y: 310 + ((i * 71) % 340),
    r: 1 + ((i * 13) % 14) * 0.1,
    vx: 3.5 + ((i * 17) % 10) * 0.5,
    vy: 1.8 + ((i * 23) % 10) * 0.45,
    ph: i * 0.73,
  }));
  const embers = Array.from({ length: 14 }, (_, i) => ({
    phase: (i * 0.4142135) % 1,
    x: 1325 + ((i * 29) % 105),
    drift: (((i * 41) % 100) / 100 - 0.5) * 18,
  }));
  const logSparks = [];

  // 状態
  const t0 = performance.now();
  let clockT = 0, lastNow = t0, freezeUntil = 0;
  let cue = 2;
  let slipsRemoved = 0;
  let tuckerPose = "tuckerT0";
  let tuckerEv = null;
  let nextAutoTake = 16;
  let logFlareAt = -99;
  let door = null;
  let onCut = null;
  let cueTimers = [];

  let l2Idx = 0, l2Active = null, l2NextT = 2.0;

  function clearCueTimers() {
    for (const id of cueTimers) clearTimeout(id);
    cueTimers = [];
  }

  function setSlipsRemaining(n) {
    slipsRemoved = Math.max(0, Math.min(SLIPS.length, SLIPS.length - n));
  }

  function triggerTake(t) {
    const floor = SLIPS_AT_CUE[cue + 1] ?? 0;
    const remaining = SLIPS.length - slipsRemoved;
    if (remaining <= Math.max(1, floor)) return false;
    tuckerEv = { startT: t, slipDone: false };
    return true;
  }

  function triggerLog(t) {
    logFlareAt = t;
    for (let i = 0; i < 10; i++) {
      logSparks.push({
        born: t + i * 0.03,
        x: 1350 + ((i * 17) % 70),
        vx: (((i * 29) % 100) / 100 - 0.5) * 32,
        vy: -(75 + ((i * 31) % 60)),
        life: 0.55 + ((i * 13) % 40) * 0.01,
      });
    }
  }

  const DOOR_T = { ear: 0.15, open: 0.7, hit: 0.95, cut: 1.3, close: 3.2 };
  function runDoor(t) {
    if (door === null) return { draft: 0, wedge: 0 };
    const u = t - door;
    if (u >= DOOR_T.ear && tuckerPose === "tuckerT3") tuckerPose = "tuckerT5";
    if (u >= DOOR_T.hit && u < DOOR_T.hit + 0.025 && freezeUntil < t) freezeUntil = t + 0.3;
    if (u >= DOOR_T.cut && onCut) {
      const fn = onCut;
      onCut = null;
      tuckerPose = null;
      fn();
    }
    const draft = u < DOOR_T.open ? 0
      : u < DOOR_T.close ? ease(clamp01((u - DOOR_T.open) / 0.25))
      : ease(clamp01(1 - (u - DOOR_T.close) / 2.0));
    const wedge = u < DOOR_T.open ? 0
      : u < DOOR_T.close ? ease(clamp01((u - DOOR_T.open) / 0.3))
      : ease(clamp01(1 - (u - DOOR_T.close) / 0.45));
    return { draft, wedge };
  }

  let raf = 0, alive = true;
  const isSafari = /AppleWebKit/i.test(navigator.userAgent) && /Safari/i.test(navigator.userAgent) && !/(Chrome|Chromium|Edg|Firefox|OPR)/i.test(navigator.userAgent);
  const minFrameMs = 1000 / 30;
  let lastPaint = 0;
  function frame(now) {
    if (document.hidden) { raf = requestAnimationFrame(frame); return; }
    if (lastPaint && (now - lastPaint) < minFrameMs) { raf = requestAnimationFrame(frame); return; }
    lastPaint = now;
    if (!alive) return;
    const real = (now - t0) / 1000;
    const dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    if (real >= freezeUntil) clockT += dt;
    const t = clockT;

    const { draft, wedge } = runDoor(t);

    // 自動紙票外し（キュー2〜5）
    if (cue >= 2 && cue <= 5 && door === null && !tuckerEv && t >= nextAutoTake) {
      triggerTake(t);
      nextAutoTake = t + 22;
    }
    if (tuckerEv && door === null && cue <= 6) {
      const u = t - tuckerEv.startT;
      if (u > 0.45 && !tuckerEv.slipDone) {
        tuckerEv.slipDone = true;
        slipsRemoved = Math.min(SLIPS.length, slipsRemoved + 1);
      }
      if (u < 0.45) tuckerPose = "tuckerT0";
      else if (u < 3.4) tuckerPose = slipsRemoved >= SLIPS.length ? "tuckerT3" : "tuckerT1";
      else {
        tuckerPose = slipsRemoved >= SLIPS.length ? "tuckerT3" : "tuckerT0";
        tuckerEv = null;
      }
    }

    // 1. ベース承認マスター
    ctx.drawImage(imgs.M, 0, 0, W, H);

    // 2. 暖炉の実コマ4状態（4.5fps不規則ゆらぎ）
    const fireIdx = Math.floor(t * 4.5) % FIRE_SEQ.length;
    const [fx, fy, fw, fh] = BOXES.hearth_fire;
    ctx.drawImage(imgs[`wind_hearth_fire_${FIRE_SEQ[fireIdx]}`], fx, fy, fw, fh);

    // 3. 外された紙票の実輪郭マスク
    for (let i = 0; i < Math.min(slipsRemoved, SLIPS.length); i++) {
      const s = SLIPS[i];
      ctx.drawImage(imgs[s.key], s.x, s.y, s.w, s.h);
    }

    // 4. Layer 2 前景3名（5コマ×4fps、扉開放中は一時停止）
    const doorQuiet = door !== null && t - door < 5.0;
    if (!doorQuiet) {
      if (!l2Active && t >= l2NextT) {
        const item = L2_SEQ[l2Idx % L2_SEQ.length];
        l2Idx++;
        l2Active = { actor: item.actor, startT: t, gap: item.gap };
      }
      if (l2Active) {
        const fi = Math.floor((t - l2Active.startT) * 4) + 1;
        if (fi <= 5) {
          const [ax, ay, aw, ah] = BOXES[l2Active.actor];
          ctx.drawImage(imgs[`${l2Active.actor}_f${fi}`], ax, ay, aw, ah);
        } else {
          l2NextT = t + (l2Active.gap || 4.2);
          l2Active = null;
        }
      }
    }

    // 5. 正本タッカー（T0〜T5）
    if (tuckerPose && imgs[tuckerPose]) {
      const tx = 366, ty = 352, tw = 156, th = 395;
      ctx.drawImage(tuckerShadowSprite, tx + tw * 0.52 - 62, ty + th - 6 - 30, 124, 60);
      ctx.drawImage(imgs[tuckerPose], tx, ty, tw, th);
    }

    // 6. 光影（2層冬雲窓光＋手前天井ランタン1基の火のゆらめき＋暖炉照り返し＋扉冷気）
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    const cloud1 = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 23.0));
    const cloud2 = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 37.0) + 2.1);
    const sunStrength = 0.35 + 0.65 * (0.6 * cloud1 + 0.4 * cloud2);
    ctx.globalAlpha = 0.12 * sunStrength;
    ctx.fillStyle = cachedShaftGrad;
    ctx.beginPath();
    ctx.moveTo(525, 315);
    ctx.lineTo(605, 325);
    ctx.lineTo(805, 675);
    ctx.lineTo(640, 690);
    ctx.closePath();
    ctx.fill();

    // 手前天井ランタン1基のみ炎ゆらぎ
    const L = { cx: 956, cy: 138, gx: 924, gy: 92, gw: 72, gh: 78, flameR: 13, haloR: 235, haloA: 0.19 };
    const qT = Math.floor(t * 12) / 12;
    const f1 = Math.sin(qT * 5.7);
    const f2 = Math.sin(qT * 11.3);
    const f3 = Math.cos(qT * 3.1);
    const flick = clamp01((0.76 + 0.24 * (0.5 * f1 + 0.3 * f2 + 0.2 * f3)) * (1 - 0.3 * draft));
    const swayX = Math.round((0.6 * f1 + 0.4 * f2) * (L.flameR * 0.18) - 4 * draft);
    const stretchY = 1.0 + (0.14 * f2 + 0.1 * f3);

    ctx.globalAlpha = L.haloA * flick;
    ctx.drawImage(lanternHaloSprite, L.cx + swayX * 0.5 - L.haloR, L.cy - L.haloR, L.haloR * 2, L.haloR * 2);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.beginPath();
    ctx.rect(L.gx, L.gy, L.gw, L.gh);
    ctx.clip();
    const lfx = Math.round(L.cx + swayX);
    const lfy = Math.round(L.cy - L.flameR * 0.15 * (stretchY - 1.0));
    const rx = Math.max(2, Math.round(L.flameR * (0.68 + 0.12 * f1)));
    const ry = Math.max(3, Math.round(L.flameR * 1.18 * stretchY));
    ctx.globalAlpha = 0.52 * flick;
    ctx.drawImage(lanternFlameSprite, lfx - rx * 1.3, lfy - ry * 1.25, rx * 2.6, ry * 2.5);
    ctx.globalAlpha = 1;
    const pxStep = 2;
    const cxP = Math.round(lfx / pxStep) * pxStep;
    const cyP = Math.round((lfy - ry * 0.2) / pxStep) * pxStep;
    ctx.fillStyle = `rgba(255, 250, 224, ${(0.48 * flick).toFixed(3)})`;
    ctx.fillRect(cxP - pxStep, cyP - pxStep * 2, pxStep * 2, pxStep * 3);
    ctx.fillStyle = `rgba(255, 224, 132, ${(0.38 * flick).toFixed(3)})`;
    ctx.fillRect(cxP - pxStep * 2, cyP - pxStep, pxStep * 4, pxStep * 3);
    ctx.restore();

    const flare = t >= logFlareAt ? Math.exp(-(t - logFlareAt) * 2.2) : 0;
    const firePulse = (0.68 + 0.32 * Math.sin(t * 9.5) * Math.cos(t * 4.3)) * (1 - 0.4 * draft) + 0.55 * flare;
    ctx.globalAlpha = Math.min(0.45, 0.22 * firePulse);
    ctx.drawImage(hearthGlowSprite, 1380 - 16 * draft - 360, 470 - 360, 720, 720);
    ctx.globalAlpha = 1;

    // 冬の青い光の楔（キュー7 ベル乱入時）
    if (wedge > 0.002) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(1478, 722);
      ctx.lineTo(1598, 722);
      ctx.lineTo(1520, H);
      ctx.lineTo(1000, H);
      ctx.closePath();
      ctx.globalAlpha = 0.34 * wedge;
      ctx.fillStyle = cachedWedgeGrad;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 7. 環境パーティクル（湯気・窓エアモート・炉内火の粉・薪崩れ火の粉）
    ctx.save();
    const steamOrigins = [
      { x: 1475, y: 668, scale: 1.0 },
      { x: 1555, y: 716, scale: 0.85 },
      { x: 1432, y: 452, scale: 0.75 },
    ];
    for (const p of steamPuffs) {
      const u = (p.phase + t * p.speed) % 1;
      const o = steamOrigins[p.src];
      const sx = o.x + Math.sin(u * 5 + p.phase * 10) * 6 + p.drift * u - u * 45 * draft;
      const sy = o.y - u * 62 * o.scale;
      const alpha = Math.sin(u * Math.PI) * 0.18 * (1 - 0.4 * draft);
      const rad = (7 + u * 16) * o.scale;
      ctx.globalAlpha = alpha;
      ctx.drawImage(steamPuffSprite, sx - rad, sy - rad, rad * 2, rad * 2);
    }
    ctx.globalAlpha = 1;
    for (const m of motes) {
      const mx = 525 + ((m.x - 525 + t * m.vx) % 260);
      const my = 315 + ((m.y - 315 + t * m.vy + Math.sin(t + m.ph) * 8 + 340) % 340);
      const a = 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.1 + m.ph));
      ctx.fillStyle = `rgba(255, 238, 204, ${a.toFixed(3)})`;
      ctx.fillRect(Math.round(mx), Math.round(my), Math.ceil(m.r), Math.ceil(m.r));
    }
    for (const e of embers) {
      const u = (e.phase + t * 0.65) % 1;
      const ex = e.x + Math.sin(u * 6 + e.phase * 12) * 8 + e.drift * u;
      const ey = 498 - u * 54;
      const a = Math.sin(u * Math.PI) * 0.85;
      ctx.fillStyle = `rgba(255, 212, 110, ${a.toFixed(3)})`;
      ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
    }
    for (let i = logSparks.length - 1; i >= 0; i--) {
      const s = logSparks[i], a = t - s.born;
      if (a < 0) continue;
      if (a > s.life) { logSparks.splice(i, 1); continue; }
      const sx = s.x + s.vx * a;
      const sy = 485 + s.vy * a + 42 * a * a;
      const k = 1 - a / s.life;
      ctx.fillStyle = `rgba(255, 216, 128, ${(0.9 * k).toFixed(3)})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
    }
    ctx.restore();

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  function applyCue(c, { instant = false } = {}) {
    clearCueTimers();
    const prev = cue;
    cue = c;
    tuckerEv = null;
    if (c < 7) { door = null; onCut = null; }
    if (c >= 2 && c <= 5) {
      const n = SLIPS_AT_CUE[c];
      if (instant || (SLIPS.length - slipsRemoved) > n || c < prev) setSlipsRemaining(n);
      tuckerPose = "tuckerT0";
    } else if (c === 6) {
      if (instant) {
        setSlipsRemaining(0);
        tuckerPose = "tuckerT3";
      } else {
        setSlipsRemaining(1);
        tuckerPose = "tuckerT0";
        cueTimers.push(setTimeout(() => { if (cue !== 6) return; setSlipsRemaining(0); tuckerPose = "tuckerT1"; }, 700));
        cueTimers.push(setTimeout(() => { if (cue !== 6) return; tuckerPose = "tuckerT3"; }, 2600));
      }
    } else if (c >= 7) {
      setSlipsRemaining(0);
      if (c > 7 || instant) tuckerPose = null;
    }
  }

  return {
    stage,
    applyCue,
    doorBurst(cut) {
      clearCueTimers();
      cue = 7;
      setSlipsRemaining(0);
      if (tuckerPose !== "tuckerT3" && tuckerPose !== "tuckerT5") tuckerPose = "tuckerT3";
      door = clockT;
      onCut = cut || null;
    },
    setFocus(on) {
      if (!isSafari) { stage.style.filter = on ? "blur(2.4px) brightness(0.8) saturate(0.9)" : ""; return; }
      let veil = stage.querySelector(".safari-bokeh-veil");
      if (on) {
        if (!veil) {
          veil = document.createElement("canvas");
          veil.className = "safari-bokeh-veil";
          veil.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .45s ease;z-index:8;";
          stage.appendChild(veil);
        }
        // Snapshot at 1/4 resolution once for smooth GPU-bilinear bokeh without per-frame CSS blur readback
        veil.width = Math.max(1, Math.round(canvas.width / 4));
        veil.height = Math.max(1, Math.round(canvas.height / 4));
        const vg = veil.getContext("2d");
        vg.imageSmoothingEnabled = true;
        vg.imageSmoothingQuality = "high";
        vg.drawImage(canvas, 0, 0, veil.width, veil.height);
        vg.fillStyle = "rgba(10, 8, 6, 0.26)";
        vg.fillRect(0, 0, veil.width, veil.height);
        requestAnimationFrame(() => { veil.style.opacity = "0.74"; });
      } else if (veil) {
        veil.style.opacity = "0";
      }
    },
    logNow() { triggerLog(clockT); },
    dozeNow() { l2Active = { actor: "bearded_man", startT: clockT, gap: 4.2 }; },
    takeNow() {
      if (slipsRemoved >= SLIPS.length) slipsRemoved = 0;
      tuckerEv = { startT: clockT, slipDone: false };
    },
    mobNow() {
      const item = L2_SEQ[l2Idx % L2_SEQ.length];
      l2Idx++;
      l2Active = { actor: item.actor, startT: clockT, gap: item.gap };
    },
    destroy() {
      alive = false;
      clearCueTimers();
      cancelAnimationFrame(raf);
      ro.disconnect();
      stage.remove();
    },
  };
}
