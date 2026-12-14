import { portRotorShip } from "/paint.js";

// C-01 (UG-P04-C01-r01): forward sails, teal reinforcement, split swallow tail.
// A small distant profile, not a second copy of the B-01 plate.
function swallow() {
  const sprite = document.createElement("canvas");
  sprite.width = 200;
  sprite.height = 94;
  const ctx = sprite.getContext("2d");
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#243c51";
  function shape(path, color) {
    const p = new Path2D(path);
    ctx.fillStyle = color;
    ctx.fill(p);
    ctx.stroke(p);
  }
  shape("M92 43 Q127 -1 197 4 Q153 11 137 36 L115 34 L108 44Z", "#d4cdbd");
  shape("M94 42 L123 20 L115 34 L108 44Z", "#397280");
  shape("M43 33 Q28 12 5 13 L24 32 L5 45 Q30 44 43 33Z", "#ccac77");
  shape("M45 34 L9 15 L25 32 L9 43Z", "#275769");
  shape("M34 32 Q95 47 154 47 Q185 46 198 65 L169 58 L154 76 L80 61 L43 44Z", "#364956");
  shape("M43 38 L155 52 L178 53 L149 66 L81 56Z", "#bd915b");
  shape("M70 46 Q160 41 193 91 Q148 74 122 79 L104 65Z", "#d8d1c0");
  shape("M84 47 L124 49 L107 64Z", "#23586a");
  ctx.stroke(new Path2D("M147 11 L137 36 M155 77 L139 53 M122 79 L117 51 M50 34 L49 24 L76 32 L86 43"));
  return sprite;
}

// A-base (UG-P04-A-base-r02). The clear gap between envelope and open deck
// keeps the tiny profile distinct from both the wing sail and the rotor ship.
function airship() {
  const sprite = document.createElement("canvas");
  sprite.width = 120;
  sprite.height = 60;
  const ctx = sprite.getContext("2d");
  ctx.fillStyle = "#263e56";
  ctx.fill(new Path2D("M2 17Q20 -4 78 5L98 0 93 9 108 15 106 21 95 22 100 33 79 28Q10 36 2 17 M7 36L24 42 98 39 93 51 27 57Z"));
  ctx.strokeStyle = "#23384e";
  ctx.lineWidth = 4;
  ctx.stroke(new Path2D("M25 22L31 45M85 20L83 44M108 16L113 3M110 17L115 32M108 17H120"));
  ctx.fillStyle = "#c9c5b3";
  ctx.fill(new Path2D("M7 16Q29 -3 82 9L102 16Q51 11 7 16"));
  ctx.fillStyle = "#af9e83";
  ctx.fill(new Path2D("M15 19L91 19Q32 35 15 19"));
  return sprite;
}

let rotor;
export function portTraffic(plane) {
  let layer, frame, fromLift = false;
  const wings = swallow(), ferry = airship();
  function stop() {
    cancelAnimationFrame(frame);
    layer?.remove();
    layer = null;
    fromLift = false;
  }
  function update(payload, image) {
    if (!payload.homeFrame || !payload.motion || payload.mediaId !== "E01-ST-023") return stop();
    // A skip can replace the payload before the vista decodes. Keep the original arrival.
    if (payload.descentAt) fromLift = true;
    if (image.getAttribute("src") !== payload.src || !image.classList.contains("visible")) return;
    if (layer) return; // Repeat delivery, a camera change or a manual horn is not a new arrival.
    const canvas = document.createElement("canvas");
    canvas.id = "portTraffic";
    canvas.className = "living-canvas";
    canvas.width = 836;
    canvas.height = 470;
    canvas.hidden = true;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    layer = canvas;
    plane.append(canvas);
    let ship;
    rotor ??= portRotorShip().catch(() => null);
    rotor.then(sprite => { ship = sprite; });
    // Leave the first glimpse clear. Normal cuts and reconnects don't replay the lift.
    let start;
    let tick = -1;
    function draw(now) {
      frame = requestAnimationFrame(draw);
      if (start === undefined) {
        if (document.getElementById("homeDescent")) return;
        start = now + 700;
      }
      const n = Math.floor((now - start) * 16 / 1000);
      if (n < 0 || n === tick) return;
      tick = n;
      const t = n / 16;
      canvas.hidden = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // In the 1672x941 painting, keep above the rail and below/above the jetty.
      const far = t % 52;
      ctx.globalAlpha = .70 * Math.min(1, far / 2, (52 - far) / 3);
      ctx.drawImage(wings, Math.round(175 + 8.6 * far), Math.round(89 - .53 * far + 2 * Math.sin(t / 3)), 78, 37);
      // A single, late pass in the haze. No new cue, no replay on a projector reconnect.
      const crossing = t - 2.1;
      if (fromLift && crossing > 0 && crossing < 14) {
        ctx.globalAlpha = .59 * Math.min(1, crossing / 1.1, (14 - crossing) / 3);
        ctx.drawImage(ferry, Math.round(555 - 7 * crossing), Math.round(156 + 2.8 * crossing), 56, 28);
      }
      const near = t % 18;
      if (ship) {
        ctx.globalAlpha = .97 * Math.min(1, near / 1.4, (18 - near) / 2);
        ctx.drawImage(ship, Math.round(595 - 16 * near), Math.round(271 + .33 * near + 2 * Math.sin(t / 2)), 142, 62);
      }
    }
    frame = requestAnimationFrame(draw);
  }
  return { update, stop };
}
