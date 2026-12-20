// Opening and ordinary inn share the approved A2 painting, down to the empty pin.
import { createLivingBackground } from "../living-bg.js";
import { setNotice } from "../inn-notice.js";

const poses = [0, 1, 3, 5];
async function actor(n) {
  const im = new Image();
  im.src = "/hd-pixel/002/official_tuckerT" + n + ".webp";
  await im.decode();
  // Match the cooler haze and softer shadows of A2; never import the old room.
  const sprite = document.createElement("canvas");
  sprite.width = 182;
  sprite.height = 460;
  const g = sprite.getContext("2d");
  g.filter = "saturate(.74) contrast(.88) brightness(1.08)";
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgba(120,90,120,.14)";
  g.fillRect(0, 0, 182, 460);
  return [n, sprite];
}

const ease = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t));

// Origin at the actor's top-left. Shoulder stays fixed while the elbow drops
// and the tip of the glove follows the centre tack at (309,361).
function reach(g, sprite, image, t, reading) {
  const up = ease(t / .55), pull = ease((t - .73) / .68);
  const x = 13 + 12 * (1 - up) + 19 * pull;
  const y = 20 + 42 * (1 - up) + 92 * pull;
  const elbowY = 106 + (y - 20) * .78;
  g.save();
  g.clip(new Path2D("M53 0H182V460H0V154H56Z"));
  g.drawImage(sprite, 0, 0);
  g.restore();
  if (pull > .58) {
    // The elbow folds in and the grip turns over as the sheet clears the pin.
    g.save();
    g.translate(x - 32, y - 112);
    g.transform(1, (112 - y) / 32, 0, 1, 0, -(112-y));
    g.clip(new Path2D("M31 152L50 171L56 106L76 112L69 179L54 192L32 180Z"));
    g.drawImage(reading, 0, 0);
    g.restore();
  } else {
    g.save();
    g.transform(1, -(elbowY - 106) / 33, 0, 1, 0, (elbowY - 106) * 58 / 33);
    g.clip(new Path2D("M16 99H64V142L14 121Z"));
    g.drawImage(sprite, 0, 0);
    g.restore();
  }
  if (pull > 0) {
    // The upper edge bends towards the viewer as the hand takes its weight.
    g.save();
    g.translate(x, y);
    g.rotate(-.12 * pull);
    g.scale(1 - pull * .43, 1 - pull * .41);
    g.translate(-13, -20 - pull * 45);
    g.scale(1 / .86, 1 / .86);
    g.translate(-298, -344);
    g.clip(new Path2D("M284 354L332 362L334 420L285 418Z"));
    g.drawImage(image, 0, 0);
    g.restore();
  }
  g.save();
  g.translate(x, y);
  if (pull > .58) {
    g.clip(new Path2D("M-12 0L10 2L16 32L21 35V70H-10Z"));
    g.drawImage(reading, 20, 110, 33, 71, -12, -2, 33, 71);
    g.restore();
    return;
  }
  g.transform(1, 0, (13 - x) / 86, 1, 0, 0);
  g.scale(1, (elbowY - y) / 86);
  g.drawImage(sprite, 0, 55, 40, 63, -13, 35, 40, 63);
  g.restore();
  g.drawImage(sprite, 0, 0, 37, 73, x-13, y-20, 37, 73);
}

export async function mountInnLiving(host) {
  const image = new Image();
  image.src = "/media/stills/E01-ST-002-r01.webp";
  image.style.cssText = "display:block;width:100%;height:100%";
  const sprites = {};
  const models = Promise.allSettled(poses.map(actor)).then(results => {
    for (const result of results) if (result.status === "fulfilled") {
      const [n, sprite] = result.value;
      sprites[n] = sprite;
    }
  });
  await image.decode();
  const stage = document.createElement("div");
  stage.style.cssText = "position:absolute;inset:0;transition:filter .5s";
  stage.append(image);
  host.append(stage);
  function layer() {
    const c = document.createElement("canvas");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    stage.append(c);
    return c;
  }
  const gpuLayer = layer();
  const fbLayer = layer();
  gpuLayer.style.zIndex = 1;
  fbLayer.style.zIndex = 1;
  gpuLayer.style.transition = "opacity .45s ease";
  fbLayer.style.transition = "opacity .45s ease";
  const motion = createLivingBackground(host, stage, gpuLayer, fbLayer, true);
  const canvas = layer();
  canvas.id = "innTucker";
  canvas.width = 1672;
  canvas.height = 941;
  canvas.style.zIndex = 2;
  canvas.style.transition = "opacity .45s ease";
  const g = canvas.getContext("2d");
  let cue = 0, closed = window.frameElement?.dataset.closed === "true";
  let timer, raf, cut, last, started;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const moving = () => !reduced.matches && window.frameElement?.dataset.innMotion !== "false";
  function paint(pose, seconds) {
    if (last === pose && pose !== "reach") return;
    last = pose;
    canvas.dataset.pose = String(pose);
    g.clearRect(160, 260, 360, 540);
    const model = sprites[pose === "reach" ? 0 : pose];
    if (!model) return;
    g.save();
    g.fillStyle = "rgba(49,28,30,.38)";
    g.beginPath(); g.ellipse(352, 732, 86, 11, -.12, 0, Math.PI * 2); g.fill();
    g.translate(298, 344);
    g.scale(.86, .86);
    if (pose === "reach") reach(g, model, image, seconds, sprites[1]);
    else g.drawImage(model, 0, 0);
    g.restore();
  }
  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function settle() {
    stop();
    setNotice(stage, closed ? image : null);
    paint(cue < 2 || cue >= 7 ? null : closed ? 3 : "reach", 0);
    if (cut) { const done = cut; cut = null; done(); }
  }
  function sync() {
    motion("E01-ST-002", moving() && cue >= 2, image);
    if (!moving()) settle();
  }
  reduced.addEventListener("change", sync);
  if (window.frameElement) new MutationObserver(sync).observe(window.frameElement, { attributes: true, attributeFilter: ["data-inn-motion"] });
  models.then(() => { last = undefined; if (!raf && !cut) settle(); });
  return {
    applyCue(c, {instant = false} = {}) {
      if (cue === c && raf) return;
      stop(); cut = null; raf = 0;
      const take = c === 6 && !closed && !instant && moving() && sprites[0] && sprites[1];
      cue = c;
      closed ||= c >= 6;
      sync();
      if (take) {
        started = performance.now();
        const step = now => {
          const t = (now - started) / 1000;
          if (t > .73) setNotice(stage, image);
          if (t < 1.41) paint("reach", t);
          else if (t < 2.6) paint(1);
          else { raf = 0; settle(); return; }
          raf = requestAnimationFrame(step);
        };
        step(started);
      } else settle();
    },
    doorBurst(done) {
      cut = done;
      if (!moving()) { settle(); return; }
      paint(3);
      timer = setTimeout(() => {
        paint(5);
        timer = setTimeout(settle, 1150);
      }, 150);
    },
    setFocus(on) {
      const isSafari = /AppleWebKit/i.test(navigator.userAgent) && /Safari/i.test(navigator.userAgent) && !/(Chrome|Chromium|Edg|Firefox|OPR)/i.test(navigator.userAgent);
      if (!isSafari) { stage.style.filter = on ? "blur(2.4px) brightness(0.8) saturate(0.9)" : ""; return; }
      let veil = stage.querySelector(".safari-bokeh-veil");
      if (on) {
        const slip = stage.querySelector(".taken-slip");
        const slipState = slip ? "taken" : "open";
        if (!veil) {
          veil = document.createElement("canvas");
          veil.className = "safari-bokeh-veil";
          // Sit above the static base painting (image) and below live WebGL2/guest layers (z-index:1)
          // so hearth/lantern/window motion stays alive at 30fps without CSS blur GPU readback.
          veil.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .45s ease;z-index:0;";
          image.insertAdjacentElement("afterend", veil);
        }
        if (veil.dataset.slipState !== slipState) {
          veil.dataset.slipState = slipState;
          const natW = image.naturalWidth || 1672;
          const natH = image.naturalHeight || 941;
          // Two-step downsample produces a smooth optical-like bokeh and bakes .taken-slip if notice was removed
          const mid = document.createElement("canvas");
          mid.width = Math.max(1, Math.round(natW / 2));
          mid.height = Math.max(1, Math.round(natH / 2));
          const mg = mid.getContext("2d");
          mg.imageSmoothingEnabled = true;
          mg.imageSmoothingQuality = "high";
          try { mg.drawImage(image, 0, 0, mid.width, mid.height); } catch (_) {}
          if (slip) {
            try { mg.drawImage(slip, (280 / 1672) * mid.width, (353 / 941) * mid.height, (57 / 1672) * mid.width, (72 / 941) * mid.height); } catch (_) {}
          }
          veil.width = Math.max(1, Math.round(natW / 5));
          veil.height = Math.max(1, Math.round(natH / 5));
          const vg = veil.getContext("2d");
          vg.imageSmoothingEnabled = true;
          vg.imageSmoothingQuality = "high";
          vg.drawImage(mid, 0, 0, veil.width, veil.height);
          vg.fillStyle = "rgba(10, 8, 6, 0.24)";
          vg.fillRect(0, 0, veil.width, veil.height);
        }
        gpuLayer.style.opacity = "0.72";
        fbLayer.style.opacity = "0.72";
        canvas.style.opacity = "0.84";
        requestAnimationFrame(() => { veil.style.opacity = "1"; });
      } else {
        gpuLayer.style.opacity = "1";
        fbLayer.style.opacity = "1";
        canvas.style.opacity = "1";
        if (veil) veil.style.opacity = "0";
      }
    }
  };
}
