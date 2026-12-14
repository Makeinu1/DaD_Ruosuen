// A2 has the light baked into the painting. Reuse its warm/cool pixels instead
// of compositing the former cave artwork (which included investigation clues).
const cave = new Set(["E01-ST-007v", "E01-ST-008", "E01-ST-009v"]);
let current, mask;

export function caveLight(image, payload) {
  if (!image || !cave.has(payload.mediaId)) {
    mask?.remove();
    current = mask = null;
    if (image) image.style.filter = "";
    return;
  }
  const { night, cover, floor, torch, mossOff } = payload.art || {};
  const mode = night ? "night" : cover ? "covered" : floor ? "floor" : torch ? "torch" : "lamp";
  const moving = payload.motion;
  const key = [payload.mediaId, mode, moving, !!mossOff].join(":");
  if (key === current) return;
  current = key;
  mask?.remove();
  // The static image alone must still distinguish the lighting states.
  const entrance = payload.mediaId === "E01-ST-007v";
  image.style.filter = {
    night: "grayscale(1)", covered: entrance ? "brightness(.9)" : "brightness(.78) saturate(.55)",
    floor: "brightness(.88)", torch: "saturate(1.15) brightness(1.05)", lamp: ""
  }[mode];

  // One low-resolution alpha mask per change; never resample the displayed plate.
  mask = document.createElement("canvas");
  mask.className = "living-canvas";
  mask.width = 480;
  mask.height = 270;
  const ctx = mask.getContext("2d");
  if (!ctx) return;
  let pixels;
  try {
    ctx.drawImage(image, 0, 0, mask.width, mask.height);
    pixels = ctx.getImageData(0, 0, mask.width, mask.height);
  } catch {
    // Keep the filtered still if the browser cannot sample a local plate.
    return;
  }
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const red = d[i], green = d[i + 1], blue = d[i + 2];
    const warm = Math.min(1, Math.max(0, (red - blue) / 96));
    const moss = mossOff ? 0 : Math.min(1, Math.max(0, (Math.min(green, blue) - red - 18) / 65));
    const x = (i / 4 % mask.width) / mask.width;
    const y = Math.floor(i / 4 / mask.width) / mask.height;
    const near = Math.max(0, 1 - ((x - .51) / .41) ** 2 - ((y - .86) / .23) ** 2);
    if (mode === "night") {
      d[i] = d[i+1] = d[i+2] = 25;
      d[i+3] = 114 * warm;
    } else if (moss) {
      d[i] = 124; d[i+1] = 235; d[i+2] = 225; d[i+3] = 56 * moss;
    } else if (mode === "covered" || (mode === "floor" && !near)) {
      d[i] = 18; d[i+1] = 24; d[i+2] = 36;
      const shade = mode === "floor" ? 104 * Math.min(1, Math.max(0, (.63 - y) * 5)) : 172;
      d[i+3] = (entrance ? 70 : shade) * warm;
    } else {
      d[i] = 255; d[i+1] = 172; d[i+2] = 84;
      d[i+3] = mode === "floor" ? 104 * near ** 2 : mode === "torch" ? 66 * warm + 48 * near : 26 * warm;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  image.after(mask);
  // Modulate only the local light, never the whole image. No timers or per-frame JS.
  if (moving && (mode === "lamp" || mode === "torch") && mask.animate) {
    mask.animate([{ opacity: .68 }, { opacity: 1 }, { opacity: .68 }],
      { duration: mode === "torch" ? 2200 : 5700, easing: "ease-in-out", iterations: Infinity });
  }
}
