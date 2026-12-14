// The destination (023) loads normally underneath this disposable foreground.
// No scene changes or sounds are scheduled on the projector.
export const DESCENT_MS = 4400;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const W = 540, H = 304;
export const onLift = image => image.classList.contains('visible') && image.naturalWidth > 0 &&
  image.src.endsWith('/E01-ST-003-r01.webp');

// Pixel coordinates on the 003 A2 plate. The cage, passengers and handrail
// stay still; only the shaft behind them travels upwards.
function beam(ctx, y, close = false) {
  const height = close ? 52 : 14;
  ctx.save();
  ctx.translate(0, Math.round(y));
  ctx.fillStyle = "#131e2b";
  ctx.fillRect(0, 0, W, height);
  ctx.fillStyle = "#465566";
  ctx.fillRect(0, 0, W, 2);
  ctx.fillStyle = "#293746";
  ctx.fillRect(0, 4, W, height - 7);
  for (let x = 10; x < W; x += 54) {
    ctx.fillStyle = "#182430";
    ctx.fillRect(x, 1, 8, height - 2);
    ctx.fillStyle = "#72808a";
    ctx.fillRect(x + 2, 3, 3, 2);
    ctx.fillRect(x + 2, height - 5, 3, 2);
  }
  if (!close) {
    ctx.translate(176, 7);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    glow.addColorStop(0, "#ffab58af");
    glow.addColorStop(1, "#ee883500");
    ctx.fillStyle = glow;
    ctx.fillRect(-32, -32, 64, 64);
    ctx.fillStyle = "#e59747";
    ctx.fillRect(-6, -9, 12, 18);
    ctx.fillStyle = "#fff2bc";
    ctx.fillRect(-4, -7, 8, 14);
  }
  ctx.restore();
}

export function homeDescent(frame) {
  let raf, overlay, lastStart = 0;
  function stop() {
    cancelAnimationFrame(raf);
    overlay?.remove();
    overlay = null;
  }
  function update(payload, source) {
    const start = reducedMotion.matches ? null : payload.descentAt;
    // BroadcastChannel and storage may both deliver the same cut.
    if (start && start === lastStart) return;
    stop();
    if (!start || !payload.motion || payload.mediaId !== "E01-ST-023" ||
        !onLift(source) || document.hidden || Date.now() - start > 500) return;
    lastStart = start;
    overlay = document.createElement("canvas");
    overlay.id = "homeDescent";
    overlay.className = "living-canvas";
    overlay.width = W * 2;
    overlay.height = H * 2;
    const ctx = overlay.getContext("2d");
    if (!ctx) return;
    frame.append(overlay);
    ctx.scale(2, 2);
    const shaft = new Path2D("M40 0H42V78H70V0H496V81H526V142H481L460 161L446 248H424V237H409V248H297V237H283V248H172V237H158V248H140L113 211L89 180V141H40Z");
    function draw() {
      const ms = Date.now() - start;
      // The final beat holds the clear view, not an opaque transition layer.
      if (reducedMotion.matches || ms < 0 || ms >= 3500) return stop();
      const edge = Math.min(H, Math.round(H - (ms - 3020) * (H + 52) / 480));
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, Math.max(0, edge));
      ctx.clip();
      ctx.drawImage(source, 0, 0, W, H);
      const t = ms / 1000;
      ctx.fillStyle = `rgba(7,18,33,${Math.min(.42, t * .14)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.clip(shaft);
      const travel = 82 * t + 86 * t * t;
      beam(ctx, 264 - travel);
      // The opposite rail sits farther back in the shaft, in the blue haze.
      ctx.save();
      ctx.globalAlpha = .58;
      ctx.transform(1, -.035, 0, .68, 0, 10);
      beam(ctx, (612 - travel) / .68);
      ctx.restore();
      beam(ctx, 960 - travel);
      ctx.restore();
      if (edge < H) beam(ctx, edge, true);
      raf = requestAnimationFrame(draw);
    }
    draw();
  }
  return { update, stop };
}
