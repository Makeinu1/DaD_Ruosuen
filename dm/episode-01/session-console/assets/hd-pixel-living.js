// HDピクセル版「生きた絵」プロジェクター用レンダラー（E01-ST-002 モグラの寝床 / E01-ST-027 年末市場）
// 正本アセットは dm/episode-01/stills/hd-pixel-b/{002,027}/ から /hd-pixel/ 経由で配信される。
// 緊急暗転・シーン切替時は即座に描画ループを停止し、レースコンディションによる誤表示を防ぐ。

// HDピクセル A2（21枚）一括採用中。A2向けモーション切替は別工程のため、旧hd-pixel-bレイヤーの上書きを停止。
export const HD_PIXEL_MEDIA_IDS = new Set();

const FIRE_SEQ = [
  "W_low", "M", "W_mid", "W_peak", "W_mid", "W_peak",
  "M", "W_mid", "W_low", "M", "W_peak", "W_mid",
];

const BOXES_002 = {
  dragonborn: [920, 430, 225, 245],
  elf_woman: [520, 430, 126, 205],
  bearded_man: [646, 430, 169, 220],
  hearth_fire: [1295, 415, 170, 100],
};

const L2_SEQ_002 = [
  { actor: "dragonborn", gap: 4.5 },
  { actor: "elf_woman", gap: 3.8 },
  { actor: "bearded_man", gap: 5.2 },
];

const BOXES_027 = {
  actors: {
    dwarf: [16, 207, 364, 297],
    goblin: [1136, 270, 328, 495],
    customer: [176, 378, 400, 486],
    groupA: [696, 324, 296, 432],
  },
  wind: {
    center_roof: [400, 0, 848, 202],
    left_awning: [0, 0, 528, 247],
    right_awning: [1056, 0, 544, 346],
  },
};

const FG_SCHEDULE_027 = [
  { actor: "dwarf", start: 1.0, dur: 1.25 },
  { actor: "customer", start: 6.0, dur: 1.25 },
  { actor: "goblin", start: 11.5, dur: 1.25 },
];
const FG_CYCLE_027 = 18.0;
const GRPA_PERIOD_027 = 7.0;
const WIND_SEQ_027 = [-1, 1, 2, 1, -1, 0];

const MANIFEST = {
  "E01-ST-002": {
    w: 1672,
    h: 941,
    urls: {
      M: "/hd-pixel/002.webp",
      wind_hearth_fire_W_low: "/hd-pixel/002/wind_hearth_fire_W_low.webp",
      wind_hearth_fire_M: "/hd-pixel/002/wind_hearth_fire_M.webp",
      wind_hearth_fire_W_mid: "/hd-pixel/002/wind_hearth_fire_W_mid.webp",
      wind_hearth_fire_W_peak: "/hd-pixel/002/wind_hearth_fire_W_peak.webp",
      ...Object.fromEntries(
        ["dragonborn", "elf_woman", "bearded_man"].flatMap(a =>
          [1, 2, 3, 4, 5].map(f => [`${a}_f${f}`, `/hd-pixel/002/${a}_f${f}.webp`])
        )
      ),
    },
  },
  "E01-ST-027": {
    w: 1600,
    h: 900,
    urls: {
      M: "/hd-pixel/027/027_M.webp",
      ...Object.fromEntries(
        ["center_roof", "left_awning", "right_awning"].flatMap(z =>
          ["low", "mid", "peak"].map(s => [`wind_${z}_${s}`, `/hd-pixel/027/027_${z}_W_${s}.webp`])
        )
      ),
      ...Object.fromEntries(
        ["dwarf", "customer", "goblin", "groupA"].flatMap(a =>
          [2, 3, 4, 5].map(f => [`${a}_F${f}`, `/hd-pixel/027/027_${a}_F${f}.webp`])
        )
      ),
    },
  },
};

function createDeterministicParticles002() {
  const steam = Array.from({ length: 24 }, (_, i) => ({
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
  return { steam, motes, embers };
}

function createDeterministicParticles027(W, H) {
  const steam = Array.from({ length: 28 }, (_, i) => ({
    phase: i / 28,
    drift: 26 + (Math.sin(i * 1.9) * 0.5 + 0.5) * 34,
    size: 16 + (i % 5) * 7,
    speed: 0.15 + (i % 4) * 0.028,
    xOff: Math.sin(i * 3.7) * 20,
  }));
  const motes = Array.from({ length: 48 }, (_, i) => ({
    x0: W * (0.24 + (((i * 37) % 100) / 100) * 0.48),
    y0: H * (0.16 + (((i * 53) % 100) / 100) * 0.62),
    r: 1.4 + (i % 3) * 0.85,
    speedX: 8 + (i % 5) * 2.5,
    speedY: -2.4 - (i % 4) * 1.0,
    phase: i * 1.13,
  }));
  return { steam, motes };
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

function sampleWindZone027(t, period, phaseOffset) {
  const u = ((t + phaseOffset) % period) / period;
  const idx = Math.floor(u * WIND_SEQ_027.length) % WIND_SEQ_027.length;
  return {
    frameCode: WIND_SEQ_027[idx],
    gustScalar: Math.sin(u * Math.PI * 2),
  };
}

export function createHdPixelStage(canvas) {
  const ctx = canvas ? canvas.getContext("2d", { alpha: false }) : null;
  const cache = new Map();
  const particles002 = createDeterministicParticles002();
  const particles027 = createDeterministicParticles027(1600, 900);

  let generation = 0;
  let raf = 0;
  let activeMediaId = "";
  let simT = 0;
  let lastTs = 0;
  let l2Idx = 0;
  let l2Active = null;
  let l2NextT = 2.0;

  function loadScene(mediaId) {
    if (cache.has(mediaId)) return cache.get(mediaId);
    const spec = MANIFEST[mediaId];
    const promise = Promise.all(
      Object.entries(spec.urls).map(async ([k, url]) => [k, await loadImage(url)])
    ).then(entries => Object.fromEntries(entries));
    cache.set(mediaId, promise);
    promise.catch(() => cache.delete(mediaId));
    return promise;
  }

  function stop() {
    generation++;
    cancelAnimationFrame(raf);
    raf = 0;
    activeMediaId = "";
    if (canvas) {
      canvas.hidden = true;
      delete canvas.dataset.scene;
    }
  }

  function draw002(imgs, t) {
    const W = 1672, H = 941;
    ctx.drawImage(imgs.M, 0, 0, W, H);

    // 1. Real-frame Hearth Fire (4.5fps irregular flicker)
    const fireIdx = Math.floor(t * 4.5) % FIRE_SEQ.length;
    const [fx, fy, fw, fh] = BOXES_002.hearth_fire;
    ctx.drawImage(imgs[`wind_hearth_fire_${FIRE_SEQ[fireIdx]}`], fx, fy, fw, fh);

    // 2. Layer 2 Foreground Actors (1 actor at a time + 3.8~5.2s stillness)
    if (!l2Active && t >= l2NextT) {
      const item = L2_SEQ_002[l2Idx % L2_SEQ_002.length];
      l2Idx++;
      l2Active = { actor: item.actor, startT: t, gap: item.gap };
    }
    if (l2Active) {
      const frameIdx = Math.floor((t - l2Active.startT) * 4) + 1;
      if (frameIdx <= 5) {
        const [ax, ay, aw, ah] = BOXES_002[l2Active.actor];
        ctx.drawImage(imgs[`${l2Active.actor}_f${frameIdx}`], ax, ay, aw, ah);
      } else {
        l2NextT = t + (l2Active.gap || 4.2);
        l2Active = null;
      }
    }

    // 3. Layer 1 Synced Light & Shadow (2-layer window clouds + foreground lantern flame + hearth bounce)
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    const cloud1 = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 23.0));
    const cloud2 = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 37.0) + 2.1);
    const sunStrength = 0.35 + 0.65 * (0.6 * cloud1 + 0.4 * cloud2);
    const shaftGrad = ctx.createLinearGradient(535, 320, 770, 680);
    shaftGrad.addColorStop(0, `rgba(195, 215, 235, ${(0.12 * sunStrength).toFixed(3)})`);
    shaftGrad.addColorStop(1, "rgba(195, 215, 235, 0)");
    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.moveTo(525, 315);
    ctx.lineTo(605, 325);
    ctx.lineTo(805, 675);
    ctx.lineTo(640, 690);
    ctx.closePath();
    ctx.fill();

    // Closest foreground ceiling lantern flame flicker (frame stays static)
    const L = { cx: 956, cy: 138, gx: 924, gy: 92, gw: 72, gh: 78, flameR: 13, haloR: 235, haloA: 0.19 };
    const qT = Math.floor(t * 12) / 12;
    const f1 = Math.sin(qT * 5.7);
    const f2 = Math.sin(qT * 11.3);
    const f3 = Math.cos(qT * 3.1);
    const flick = 0.76 + 0.24 * (0.5 * f1 + 0.3 * f2 + 0.2 * f3);
    const swayX = Math.round((0.6 * f1 + 0.4 * f2) * (L.flameR * 0.18));
    const stretchY = 1.0 + (0.14 * f2 + 0.1 * f3);

    const hgL = ctx.createRadialGradient(L.cx + swayX, L.cy, L.flameR * 0.5, L.cx, L.cy, L.haloR);
    hgL.addColorStop(0, `rgba(255, 206, 118, ${(L.haloA * flick).toFixed(3)})`);
    hgL.addColorStop(0.45, `rgba(255, 174, 76, ${(L.haloA * 0.42 * flick).toFixed(3)})`);
    hgL.addColorStop(1, "rgba(255, 150, 50, 0)");
    ctx.fillStyle = hgL;
    ctx.fillRect(L.cx - L.haloR, L.cy - L.haloR, L.haloR * 2, L.haloR * 2);

    ctx.save();
    ctx.beginPath();
    ctx.rect(L.gx, L.gy, L.gw, L.gh);
    ctx.clip();
    const lfx = Math.round(L.cx + swayX);
    const lfy = Math.round(L.cy - L.flameR * 0.15 * (stretchY - 1.0));
    const rx = Math.max(2, Math.round(L.flameR * (0.68 + 0.12 * f1)));
    const ry = Math.max(3, Math.round(L.flameR * 1.18 * stretchY));
    const flOut = ctx.createRadialGradient(lfx, lfy, 1, lfx, lfy - ry * 0.15, ry * 1.15);
    flOut.addColorStop(0, `rgba(255, 248, 212, ${(0.52 * flick).toFixed(3)})`);
    flOut.addColorStop(0.45, `rgba(255, 198, 86, ${(0.36 * flick).toFixed(3)})`);
    flOut.addColorStop(1, "rgba(255, 140, 36, 0)");
    ctx.fillStyle = flOut;
    ctx.beginPath();
    ctx.ellipse(lfx, lfy, rx * 1.3, ry * 1.25, swayX * 0.04, 0, Math.PI * 2);
    ctx.fill();
    const pxStep = 2;
    const cxP = Math.round(lfx / pxStep) * pxStep;
    const cyP = Math.round((lfy - ry * 0.2) / pxStep) * pxStep;
    ctx.fillStyle = `rgba(255, 250, 224, ${(0.48 * flick).toFixed(3)})`;
    ctx.fillRect(cxP - pxStep, cyP - pxStep * 2, pxStep * 2, pxStep * 3);
    ctx.fillStyle = `rgba(255, 224, 132, ${(0.38 * flick).toFixed(3)})`;
    ctx.fillRect(cxP - pxStep * 2, cyP - pxStep, pxStep * 4, pxStep * 3);
    ctx.restore();

    const firePulse = 0.68 + 0.32 * Math.sin(t * 9.5) * Math.cos(t * 4.3);
    const hg = ctx.createRadialGradient(1380, 470, 20, 1380, 470, 340);
    hg.addColorStop(0, `rgba(255, 162, 68, ${(0.22 * firePulse).toFixed(3)})`);
    hg.addColorStop(1, "rgba(255, 130, 40, 0)");
    ctx.fillStyle = hg;
    ctx.fillRect(1020, 140, 650, 620);
    ctx.restore();

    // 4. Environment (Steam, window air motes, hearth embers)
    ctx.save();
    const steamOrigins = [
      { x: 1475, y: 668, scale: 1.0 },
      { x: 1555, y: 716, scale: 0.85 },
      { x: 1432, y: 452, scale: 0.75 },
    ];
    for (const p of particles002.steam) {
      const u = (p.phase + t * p.speed) % 1;
      const o = steamOrigins[p.src];
      const sx = o.x + Math.sin(u * 5 + p.phase * 10) * 6 + p.drift * u;
      const sy = o.y - u * 62 * o.scale;
      const alpha = Math.sin(u * Math.PI) * 0.18;
      const rad = (7 + u * 16) * o.scale;
      const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, rad);
      g.addColorStop(0, `rgba(248, 236, 216, ${alpha.toFixed(3)})`);
      g.addColorStop(1, "rgba(248, 236, 216, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const m of particles002.motes) {
      const mx = 525 + ((m.x - 525 + t * m.vx) % 260);
      const my = 315 + ((m.y - 315 + t * m.vy + Math.sin(t + m.ph) * 8 + 340) % 340);
      const a = 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.1 + m.ph));
      ctx.fillStyle = `rgba(255, 238, 204, ${a.toFixed(3)})`;
      ctx.fillRect(Math.round(mx), Math.round(my), Math.ceil(m.r), Math.ceil(m.r));
    }
    for (const e of particles002.embers) {
      const u = (e.phase + t * 0.65) % 1;
      const ex = e.x + Math.sin(u * 6 + e.phase * 12) * 8 + e.drift * u;
      const ey = 498 - u * 54;
      const a = Math.sin(u * Math.PI) * 0.85;
      ctx.fillStyle = `rgba(255, 212, 110, ${a.toFixed(3)})`;
      ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
    }
    ctx.restore();
  }

  function draw027(imgs, t) {
    const W = 1600, H = 900;
    const states = ["low", "mid", "peak"];
    ctx.drawImage(imgs.M, 0, 0, W, H);

    // 1. Real HD Pixel-Art Wind Frames on 3 Independent Asynchronous Zones
    const cSample = sampleWindZone027(t, 2.6, 0.0);
    const centerGust = cSample.gustScalar;
    if (cSample.frameCode >= 0) {
      const [x, y, w, h] = BOXES_027.wind.center_roof;
      ctx.drawImage(imgs[`wind_center_roof_${states[cSample.frameCode]}`], x, y, w, h);
    }
    const lSample = sampleWindZone027(t, 3.1, 0.9);
    if (lSample.frameCode >= 0) {
      const [x, y, w, h] = BOXES_027.wind.left_awning;
      ctx.drawImage(imgs[`wind_left_awning_${states[lSample.frameCode]}`], x, y, w, h);
    }
    const rSample = sampleWindZone027(t, 3.7, 1.8);
    if (rSample.frameCode >= 0) {
      const [x, y, w, h] = BOXES_027.wind.right_awning;
      ctx.drawImage(imgs[`wind_right_awning_${states[rSample.frameCode]}`], x, y, w, h);
    }

    // 2. Layer 3 Group A (7s prime burst) + Layer 2 Foreground 3 actors (18s sequential)
    const gt = (t + 2.5) % GRPA_PERIOD_027;
    if (gt < 1.25) {
      const fi = Math.max(0, Math.min(4, Math.floor(gt / 0.25)));
      if (fi > 0) {
        const [x, y, w, h] = BOXES_027.actors.groupA;
        ctx.drawImage(imgs[`groupA_F${fi + 1}`], x, y, w, h);
      }
    }
    const ct = t % FG_CYCLE_027;
    for (const s of FG_SCHEDULE_027) {
      if (ct >= s.start && ct < s.start + s.dur) {
        const fi = Math.max(0, Math.min(4, Math.floor((ct - s.start) / 0.25)));
        if (fi > 0) {
          const [x, y, w, h] = BOXES_027.actors[s.actor];
          ctx.drawImage(imgs[`${s.actor}_F${fi + 1}`], x, y, w, h);
        }
        break;
      }
    }

    // 3. Copper pot steam + simmer glow
    ctx.save();
    for (const p of particles027.steam) {
      const life = (t * p.speed + p.phase) % 1.0;
      const sx = W * 0.276 + p.xOff + Math.sin(t * 1.4 + p.phase * 6.28) * 12 + life * p.drift * (1.0 + 0.25 * centerGust);
      const sy = H * 0.39 - life * H * 0.175;
      const rad = p.size * (0.65 + life * 1.25);
      const alpha = Math.sin(life * Math.PI) * 0.24;
      const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, rad);
      grad.addColorStop(0, `rgba(238, 241, 246, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(212, 222, 236, ${(alpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(212, 222, 236, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const potGlow = 0.085 + 0.045 * Math.sin(t * 5.3) + 0.025 * Math.sin(t * 11.7);
    const pGrad = ctx.createRadialGradient(W * 0.282, H * 0.445, 8, W * 0.282, H * 0.445, W * 0.095);
    pGrad.addColorStop(0, `rgba(255, 168, 76, ${potGlow.toFixed(3)})`);
    pGrad.addColorStop(0.5, `rgba(255, 132, 48, ${(potGlow * 0.42).toFixed(3)})`);
    pGrad.addColorStop(1, "rgba(255, 110, 30, 0)");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(W * 0.282, H * 0.445, W * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Overhead-Cloth-Synced Cast Shadow Band
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const shadowShift = centerGust * 34;
    const g1 = ctx.createLinearGradient(W * 0.24, H * 0.66 + shadowShift * 0.45, W * 0.76, H * 0.92 + shadowShift * 0.45);
    g1.addColorStop(0, "rgba(24, 34, 58, 0.00)");
    g1.addColorStop(0.35, "rgba(24, 36, 64, 0.25)");
    g1.addColorStop(0.68, "rgba(20, 30, 54, 0.16)");
    g1.addColorStop(1, "rgba(20, 30, 54, 0.00)");
    ctx.fillStyle = g1;
    ctx.fillRect(W * 0.2, H * 0.6, W * 0.62, H * 0.4);

    const bandY = H * 0.68 + shadowShift * 0.75;
    const g2 = ctx.createLinearGradient(W * 0.35, bandY - 45, W * 0.68, bandY + 65);
    g2.addColorStop(0, "rgba(255, 255, 255, 1)");
    g2.addColorStop(0.5, "rgba(178, 194, 224, 1)");
    g2.addColorStop(1, "rgba(255, 255, 255, 1)");
    ctx.fillStyle = g2;
    ctx.fillRect(W * 0.28, H * 0.56, W * 0.44, H * 0.3);
    ctx.restore();

    // 5. 3 Diagonal Winter Sunbeams
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const shafts = [
      { xTop: 0.36, wTop: 0.10, xBot: 0.44, wBot: 0.18, phase: 0.0, alpha: 0.095 },
      { xTop: 0.49, wTop: 0.09, xBot: 0.60, wBot: 0.16, phase: 1.9, alpha: 0.085 },
      { xTop: 0.61, wTop: 0.07, xBot: 0.72, wBot: 0.13, phase: 3.4, alpha: 0.065 },
    ];
    for (const s of shafts) {
      const shift = centerGust * 0.015 + Math.sin(t * 1.7 + s.phase) * 0.008;
      const pulse = s.alpha * (0.76 + 0.3 * Math.sin(t * 1.45 + s.phase));
      const bg = ctx.createLinearGradient(W * (s.xTop + shift), 0, W * (s.xBot + shift * 1.4), H * 0.92);
      bg.addColorStop(0, `rgba(255, 232, 184, ${(pulse * 1.25).toFixed(3)})`);
      bg.addColorStop(0.55, `rgba(255, 218, 152, ${pulse.toFixed(3)})`);
      bg.addColorStop(1, "rgba(255, 200, 128, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(W * (s.xTop + shift), 0);
      ctx.lineTo(W * (s.xTop + s.wTop + shift), 0);
      ctx.lineTo(W * (s.xBot + s.wBot + shift * 1.5), H);
      ctx.lineTo(W * (s.xBot + shift * 1.5), H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 6. Two-Layer Sweeping Winter Cloud Shadows
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const c1 = ((t / 22.0) % 1.0) * (W * 2.0) - W * 0.5;
    const cg1 = ctx.createLinearGradient(c1 - W * 0.36, 0, c1 + W * 0.36, H * 0.65);
    cg1.addColorStop(0, "rgba(255, 255, 255, 1)");
    cg1.addColorStop(0.5, "rgba(150, 168, 202, 1)");
    cg1.addColorStop(1, "rgba(255, 255, 255, 1)");
    ctx.fillStyle = cg1;
    ctx.fillRect(0, 0, W, H);

    const c2 = (((t + 11.0) / 37.0) % 1.0) * (W * 2.2) - W * 0.6;
    const cg2 = ctx.createLinearGradient(c2 - W * 0.28, H * 0.1, c2 + W * 0.28, H * 0.9);
    cg2.addColorStop(0, "rgba(255, 255, 255, 1)");
    cg2.addColorStop(0.5, "rgba(196, 206, 226, 1)");
    cg2.addColorStop(1, "rgba(255, 255, 255, 1)");
    ctx.fillStyle = cg2;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 7. Wind-blown winter air motes
    ctx.save();
    for (const m of particles027.motes) {
      const mx = W * 0.24 + ((m.x0 - W * 0.24 + t * m.speedX) % (W * 0.48));
      const my = H * 0.16 + ((m.y0 - H * 0.16 + t * m.speedY + Math.sin(t * 1.8 + m.phase) * 8 + H * 0.62) % (H * 0.62));
      const tw = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.6 + m.phase));
      ctx.fillStyle = `rgba(255, 240, 204, ${tw.toFixed(3)})`;
      ctx.fillRect(Math.round(mx), Math.round(my), Math.ceil(m.r), Math.ceil(m.r));
    }
    ctx.restore();
  }

  function update(payload) {
    if (!canvas || !ctx) return false;
    const mediaId = payload?.mode === "image" ? payload.mediaId : "";
    const shouldPlay = Boolean(mediaId && HD_PIXEL_MEDIA_IDS.has(mediaId) && payload.motion);
    if (!shouldPlay) {
      stop();
      return false;
    }
    if (activeMediaId === mediaId && raf) return true;

    const token = ++generation;
    cancelAnimationFrame(raf);
    raf = 0;
    activeMediaId = mediaId;
    simT = 0;
    lastTs = performance.now();
    l2Idx = 0;
    l2Active = null;
    l2NextT = 2.0;

    const spec = MANIFEST[mediaId];
    loadScene(mediaId)
      .then(imgs => {
        if (token !== generation) return;
        if (canvas.width !== spec.w || canvas.height !== spec.h) {
          canvas.width = spec.w;
          canvas.height = spec.h;
        }
        canvas.dataset.scene = mediaId;
        lastTs = performance.now();
        const tick = now => {
          if (token !== generation) return;
          const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
          lastTs = now;
          simT += dt;
          if (mediaId === "E01-ST-002") draw002(imgs, simT);
          else if (mediaId === "E01-ST-027") draw027(imgs, simT);
          canvas.hidden = false;
          raf = requestAnimationFrame(tick);
        };
        tick(lastTs);
      })
      .catch(err => {
        if (token === generation) {
          console.warn("[hd-pixel-living] fallback to static master", mediaId, err);
          stop();
        }
      });
    return true;
  }

  return { update, stop };
}
