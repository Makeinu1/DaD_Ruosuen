import { getPerfProfile } from "./perf-profile.js";
import { innGuests } from "./inn-guests.js";
// Coordinates follow the r01 paintings on a 1000 × 562.5 drawing surface.
// Only local patches are shaded. The native-resolution painting remains visible underneath.
const WIDTH = 1000;
const HEIGHT = 562.5;
const TAU = Math.PI * 2;
const wave = Math.sin;
const LIGHT = 0, AIR = 1, RAY = 2, INK = 3, HEAT = 4, WATER = 5;
const LAKE_WATER = 6, LAKE_BLOOM = 7, LAKE_RIPPLE = 8, LAKE_PETAL = 9;
const amber = "#e3ac69", daylight = "#d9dcd3", air = "#a4b6bd";
const lamp = "#ccdfe2", moss = "#83afa4", dust = "#baa98d";
const moonSilver = "#dce6ef";

const BLOOM_DURATION_SEC = 3.6;
const AFTERGLOW_DURATION_SEC = 8.6;
const AFTERGLOW_SETTLE_TAIL_SEC = 1.4;
const LAKE_BLOOM_MASK_URL = "/media/lake-mask/013.png";

// One seeded, continuous field drives light, air, particles and refraction.
// Hash only lattice points. Interpolate in time, never choose randomness per frame.
function noise(seed, t) {
  const i = Math.floor(t), f = t - i;
  const hash = n => {
    const a = Math.imul(n ^ seed, 0x45d9f3b);
    return (Math.imul(a ^ (a >>> 16), 0x45d9f3b) >>> 0) / 0xffffffff * 2 - 1;
  };
  return hash(i) + (hash(i + 1) - hash(i)) * f * f * (3 - 2 * f);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function wash(p, color, x, y, rx, ry, opacity, angle = 0, kind = LIGHT) {
  p.stamp(kind, color, x, y, rx, ry, opacity, angle);
}

// Fade each speck into and out of its local path, including at the loop boundary.
function drift(ctx, t, { x, y, width, height, dx, dy, count, period, color, alpha, size = 1 }) {
  for (let i = 0; i < count; i++) {
    const depth = ctx.depth(x + width * ((i * 0.61803 + 0.31) % 1), y + height * ((i * 0.41421 + 0.23) % 1));
    const phase = (t * (1.15 - 0.45 * depth) / (period + i * 1.7) + i * 0.38197) % 1;
    const px = x + width * ((i * 0.61803 + 0.31) % 1) + dx * phase + (1.6 + ctx.wind * 2.2) * wave(phase * TAU);
    const py = y + height * ((i * 0.41421 + 0.23) % 1) + dy * phase;
    wash(ctx, color, px, py, size, size * 0.8, alpha * wave(Math.PI * phase), 0, INK);
  }
}

const paintings = {
  "E01-ST-001"(ctx, t) {
    wash(ctx, daylight, 560, 270, 245, 70, 0.048 + 0.024 * ctx.wind, -0.42, RAY);
    wash(ctx, air, 474, 131, 13, 23, 0.74, 0, HEAT);
    for (let i = 0; i < 3; i++) {
      const p = (t / 11 + i / 3) % 1;
      wash(ctx, daylight, 469 + 18 * p, 153 - 42 * p, 3 + 7 * p, 7 + 6 * p, 0.10 * wave(Math.PI * p), 0, AIR);
    }
    const flight = ((t + 4) % 83) / 17;
    if (flight < 1) {
      const x = 540 + 236 * flight, y = 87 - 13 * wave(flight * Math.PI);
      const wing = 0.7 + 1.2 * wave(t * 4.8);
      const alpha = 0.46 * wave(Math.PI * flight);
      wash(ctx, "#495663", x - 1.6, y - wing / 2, 2.1, 0.58, alpha, wing / 3, INK);
      wash(ctx, "#495663", x + 1.6, y - wing / 2, 2.1, 0.58, alpha, -wing / 3, INK);
    }
  },
  "E01-ST-002"(ctx, t) {
    const flame = ctx.light;
    wash(ctx, air, 827, 259, 24, 26, 0.80, 0, HEAT);
    wash(ctx, amber, 827, 278, 69, 45, 0.09 + 0.17 * flame);
    wash(ctx, amber, 798, 316, 83, 21, 0.048 + 0.09 * flame);
    wash(ctx, amber, 572, 77, 28, 36, 0.05 + 0.055 * ctx.light);
    wash(ctx, amber, 455, 178, 15, 18, 0.04 + 0.045 * flame);
    drift(ctx, t, { x: 470, y: 126, width: 160, height: 110, dx: 8, dy: -21, count: 6, period: 21, color: dust, alpha: 0.35 });
    drift(ctx, t, { x: 820, y: 282, width: 13, height: 4, dx: 3, dy: -13, count: 2, period: 4.4, color: amber, alpha: 0.44 });
  },
  "E01-ST-019"(ctx, t) {
    wash(ctx, daylight, 763, 142, 184, 24, 0.082 + 0.018 * ctx.wind, -1.00, RAY);
    // Dust stays inside the same diagonal window shaft for its whole path.
    for (let i = 0; i < 7; i++) {
      const p = (t / (33 + i) + i * 0.38197) % 1;
      const along = (p - 0.5) * 280;
      wash(ctx, daylight, 763 - along * 0.54 + 6 * wave(i + ctx.wind),
        142 + along * 0.84, 1.1, 0.78, 0.32 * wave(Math.PI * p), 0, INK);
    }
    wash(ctx, amber, 57, 394, 31, 42, 0.052 + 0.028 * ctx.light);
  },
  "E01-ST-021"(ctx, t) {
    drift(ctx, t, { x: 668, y: 146, width: 95, height: 188, dx: 5, dy: -42, count: 5, period: 32, color: dust, alpha: 0.27 });
    drift(ctx, t, { x: 688, y: 125, width: 55, height: 135, dx: -5, dy: 29, count: 3, period: 39, color: dust, alpha: 0.24 });
    wash(ctx, amber, 213, 374, 34, 36, 0.046 + 0.032 * ctx.light);
  },
  "E01-ST-003"(ctx, t) {
    wash(ctx, daylight, 510, 156 + 5 * wave(t / 7), 202, 39, 0.067 + 0.014 * ctx.wind, -1.32, RAY);
    for (let i = 0; i < 2; i++) {
      const p = (t / 22 + i / 2) % 1;
      wash(ctx, air, 502 + 8 * wave(TAU * p), 92 + 246 * p, 109, 25, 0.052 * wave(Math.PI * p), -0.16, AIR);
    }
    wash(ctx, amber, 213, 107, 19, 26, 0.037);
    wash(ctx, amber, 748, 119, 18, 26, 0.037);
  },
  "E01-ST-023"(ctx, t) {
    wash(ctx, daylight, 568 + 4 * wave(t / 16), 131, 250, 56, 0.047 + 0.011 * ctx.wind, -0.96, RAY);
    wash(ctx, air, 646 + 12 * wave(t / 23), 294, 185, 57, 0.048, 0, AIR);
    const p = (t / 79 + 0.14) % 1;
    wash(ctx, amber, 593 + 162 * p, 303 - 11 * p, 2.5, 1.5, 0.64 * wave(Math.PI * p), 0, INK);
  },
  "E01-ST-004"(ctx, t) {
    wash(ctx, lamp, 149, 252, 21, 25, 0.068 + 0.022 * wave(t / 3.4));
    wash(ctx, lamp, 702, 292, 16, 22, 0.058 + 0.018 * wave(t / 4.2));
    wash(ctx, moss, 450, 351, 31, 5, 0.050 + 0.025 * wave(t / 8));
    wash(ctx, moss, 641, 376, 38, 6, 0.046 + 0.02 * wave(t / 9.7));
    wash(ctx, air, 351 + 19 * wave(t / 13), 317, 60, 8, 0.026, 0, AIR);
  },
  "E01-ST-005"(ctx, t) {
    wash(ctx, lamp, 835, 229, 23, 25, 0.064 + 0.024 * wave(t / 4));
    wash(ctx, moss, 819, 399, 36, 6, 0.042 + 0.022 * wave(t / 8.6));
    drift(ctx, t, { x: 447, y: 244, width: 235, height: 97, dx: 35, dy: 4, count: 5, period: 32, color: dust, alpha: 0.27 });
  },
  "E01-ST-006"(ctx, t) {
    // R65: less than half R3's light variation and speed; keep the side passage dark.
    wash(ctx, daylight, 623, 234, 14, 18, 0.026 + 0.009 * wave(t / 10));
    wash(ctx, air, 420 + 9 * wave(t / 31), 451, 85, 9, 0.021 + 0.006 * ctx.wind, 0, AIR);
  }
};

// Tier 3 Living Lake (L5-a, Issue #280): exact measured regions on the 1000 × 562.5 plane.
// Water-only animation leaves approved A2 rock/foliage/cavern brushwork and darkness intact.
const lakeRegions = {
  "E01-ST-010": {
    profile: 1,
    waterQuad: [460, 464, 480, 92],
    yHorizon: 388, yBottom: 540,
    moonCol: [536, 42, 96, 1.0],
    beam: [590, 206, 26, 198, -0.27, 0.026],
    shadowStart: [235, 444], shadowEnd: [560, 474],
    shadowScale: [195, 26],
    calmDrop: [586, 462, 34, 8],
    tempo: 0.88
  },
  "E01-ST-010b": {
    profile: 1,
    waterQuad: [460, 464, 480, 92],
    yHorizon: 388, yBottom: 540,
    moonCol: [772, 42, 92, 1.0],
    beam: [714, 214, 24, 196, 0.34, 0.024],
    shadowStart: [245, 444], shadowEnd: [610, 476],
    shadowScale: [195, 26],
    calmDrop: [730, 468, 34, 8],
    tempo: 0.88
  },
  "E01-ST-012": {
    profile: 2,
    waterQuad: [555, 232, 465, 134],
    yHorizon: 112, yBottom: 354,
    moonCol: [885, 36, 68, 0.72],
    budQuad: [656, 278, 205, 118],
    shadowStart: [370, 152], shadowEnd: [760, 192],
    shadowScale: [148, 22],
    tempo: 0.82
  },
  "E01-ST-012b": {
    profile: 2,
    waterQuad: [555, 232, 465, 134],
    yHorizon: 112, yBottom: 354,
    moonCol: [885, 36, 68, 0.65],
    budQuad: [656, 278, 205, 118],
    moonEdge: true,
    shadowStart: [370, 152], shadowEnd: [760, 192],
    shadowScale: [148, 22],
    tempo: 0.82
  },
  "E01-ST-013": {
    profile: 2,
    waterQuad: [555, 232, 465, 134],
    yHorizon: 112, yBottom: 354,
    moonCol: [885, 36, 68, 0.74],
    budQuad: [656, 278, 205, 118],
    bloomable: true,
    shadowStart: [370, 152], shadowEnd: [760, 192],
    shadowScale: [148, 22],
    tempo: 0.82
  },
  "E01-ST-015": {
    profile: 3,
    waterQuad: [500, 312, 510, 182],
    yHorizon: 144, yBottom: 478,
    moonCol: [338, 44, 96, 0.86],
    shadowScale: [180, 34],
    calmDrop: [418, 336, 36, 11],
    afterglow: true,
    tempo: 0.74
  }
};

// Deterministic FL-01 v0.9 dispersal choreography for 015 afterglow (6-10s serene descent).
// Each unit lands strictly inside 015's open water (y: 215..428), triggering a small ripple.
const AFTERGLOW_UNITS = [
  { x0: 332, y0: 158, yLand: 292, tStart: 0.0, dur: 2.3, sway: 15, freq: 1.5, scale: 1.02, seed: 11 },
  { x0: 478, y0: 148, yLand: 344, tStart: 0.0, dur: 3.1, sway: 19, freq: 1.3, scale: 1.10, seed: 23 },
  { x0: 236, y0: 162, yLand: 326, tStart: 0.0, dur: 3.6, sway: 14, freq: 1.4, scale: 0.96, seed: 37 },
  { x0: 615, y0: 152, yLand: 308, tStart: 0.1, dur: 2.9, sway: 18, freq: 1.6, scale: 0.94, seed: 41 },
  { x0: 374, y0: 120, yLand: 386, tStart: 0.2, dur: 4.5, sway: 22, freq: 1.2, scale: 1.18, seed: 53 },
  { x0: 742, y0: 144, yLand: 356, tStart: 0.4, dur: 3.9, sway: 17, freq: 1.35, scale: 1.00, seed: 67 },
  { x0: 164, y0: 136, yLand: 312, tStart: 0.5, dur: 4.1, sway: 13, freq: 1.55, scale: 0.88, seed: 79 },
  { x0: 536, y0: 108, yLand: 418, tStart: 0.7, dur: 4.9, sway: 24, freq: 1.15, scale: 1.22, seed: 83 },
  { x0: 294, y0: 96,  yLand: 368, tStart: 1.0, dur: 4.6, sway: 18, freq: 1.25, scale: 1.12, seed: 97 },
  { x0: 674, y0: 112, yLand: 392, tStart: 1.2, dur: 4.8, sway: 20, freq: 1.3, scale: 1.08, seed: 109 },
  { x0: 422, y0: 84,  yLand: 348, tStart: 1.5, dur: 4.7, sway: 21, freq: 1.22, scale: 1.06, seed: 127 },
  { x0: 828, y0: 126, yLand: 334, tStart: 1.7, dur: 4.3, sway: 15, freq: 1.45, scale: 0.92, seed: 139 },
  { x0: 212, y0: 92,  yLand: 378, tStart: 2.0, dur: 4.8, sway: 16, freq: 1.32, scale: 1.04, seed: 151 },
  { x0: 576, y0: 76,  yLand: 362, tStart: 2.3, dur: 4.9, sway: 19, freq: 1.18, scale: 1.06, seed: 163 },
  { x0: 356, y0: 70,  yLand: 412, tStart: 2.7, dur: 5.1, sway: 22, freq: 1.12, scale: 1.20, seed: 179 },
  { x0: 492, y0: 82,  yLand: 396, tStart: 3.1, dur: 4.8, sway: 18, freq: 1.28, scale: 1.14, seed: 193 }
];

export function isLakeMedia(mediaId) {
  return Boolean(lakeRegions[mediaId]);
}

function painterFor(mediaId) {
  const region = lakeRegions[mediaId];
  if (!region) return paintings[mediaId];
  return (ctx, t) => {
    // 1. Subtle moonlight shaft breath on 010 / 010b (strictly restrained, never lights the cavern).
    if (region.beam) {
      const [bx, by, brx, bry, ang, baseOp] = region.beam;
      const handoffDim = 1 - 0.65 * ctx.lake.videoHandoff;
      wash(ctx, daylight, bx, by, brx, bry, (baseOp + 0.005 * ctx.wind) * handoffDim, ang, RAY);
    }

    // 2. Water-only living surface (perspective ripples, moonlight caustics, and 20s submerged dark shadow).
    const [wx, wy, wrx, wry] = region.waterQuad;
    ctx.stamp(LAKE_WATER, moonSilver, wx, wy, wrx, wry, 1.0, 0);

    // 3. Rare calm water-drop ripple on 010/010b/015 when anomaly is inactive.
    if (region.calmDrop && !ctx.lake.anomalyMode) {
      const [dx, dy, maxRx, maxRy] = region.calmDrop;
      const cycle = 22.0;
      const age = (t + (region.profile === 3 ? 6.0 : 12.5)) % cycle;
      if (age < 3.4) {
        const p = age / 3.4;
        const driftX = dx + 18 * wave(Math.floor(t / cycle) * 1.7);
        const driftY = dy + 6 * Math.cos(Math.floor(t / cycle) * 2.3);
        ctx.stampRaw(LAKE_RIPPLE, [p, 0.35, 0.0, (1 - p) * 0.42], driftX, driftY,
          maxRx * (0.22 + 0.78 * p), maxRy * (0.22 + 0.78 * p), 0);
      }
    }

    // 4. Localized moonstone silver edge slip (012+moon / 012b) OR real-time organic bloom (012/012b -> 013).
    if (region.budQuad) {
      const [bx, by, brx, bry] = region.budQuad;
      if (ctx.lake.bloomActive) {
        // Full-frame transition gently settles 012b exposure while bud mask organically unfurls 012 -> 013.
        if (ctx.lake.bloomCrossfadeBg) {
          ctx.stampRaw(LAKE_BLOOM, [ctx.lake.bloomProgress, 1.0, 1.0, 1.0], WIDTH * 0.5, HEIGHT * 0.5, WIDTH * 0.5, HEIGHT * 0.5, 0);
        } else {
          ctx.stampRaw(LAKE_BLOOM, [ctx.lake.bloomProgress, 1.0, 0.0, 1.0], bx, by, brx, bry, 0);
        }
      } else if (region.moonEdge || ctx.lake.moonCue) {
        const pulse = 0.78 + 0.22 * wave(t * 0.85);
        const strength = (region.moonEdge ? 0.19 : 0.12) * pulse;
        ctx.stampRaw(LAKE_BLOOM, [-1.0, 0.0, 0.0, strength], bx, by, brx, bry, 0);
      }
    }

    // 5. Post-A10 Flower-Snow Afterglow (015): strictly FL-01 v0.9!
    // ONLY the tiny basal fruit/seed core faintly glows pale golden-white; petals are NON-luminous matte paper-white.
    if (region.afterglow && ctx.lake.afterglowActive) {
      const elapsed = ctx.lake.afterglowElapsed;
      const globalFade = 1 - smoothstep(AFTERGLOW_DURATION_SEC - 1.2, AFTERGLOW_DURATION_SEC + AFTERGLOW_SETTLE_TAIL_SEC, elapsed);
      if (globalFade > 0.004) {
        for (let i = 0; i < AFTERGLOW_UNITS.length; i++) {
          const u = AFTERGLOW_UNITS[i];
          const localT = elapsed - u.tStart;
          if (localT < 0) continue;
          const landT = u.dur;
          const airP = clamp(localT / landT, 0, 1);
          const settleAge = Math.max(0, localT - landT);
          const swayPhase = localT * u.freq + u.seed;
          const x = u.x0 + u.sway * wave(swayPhase) + 6 * wave(swayPhase * 0.43 + 1.1) * airP;
          const y = u.y0 + (u.yLand - u.y0) * (airP * (1.0 - 0.12 * (1 - airP)));

          // Expanding water ripple when the dispersal unit touches the water surface.
          if (settleAge > 0 && settleAge < 2.45) {
            const rp = settleAge / 2.45;
            const depthFactor = clamp((u.yLand - region.yHorizon) / (region.yBottom - region.yHorizon), 0.15, 1.0);
            const rRx = (32 + 28 * depthFactor) * (0.16 + 0.84 * rp);
            const rRy = rRx * (0.25 + 0.07 * depthFactor);
            ctx.stampRaw(LAKE_RIPPLE, [rp, 0.72, 0.0, (1 - rp) * 0.82 * globalFade], x, u.yLand, rRx, rRy, 0);
          }

          // Dispersal unit fades gracefully after resting briefly on the water.
          if (settleAge < 1.9) {
            const fadeIn = smoothstep(0, 0.45, localT);
            const settleFade = 1 - smoothstep(0.15, 1.85, settleAge);
            const alpha = fadeIn * settleFade * globalFade;
            if (alpha > 0.01) {
              const moonLit = Math.exp(-Math.pow((x - region.moonCol[0]) / 135, 2));
              // Flutter tilt slows as the unit settles flat onto the water.
              const tilt = settleAge > 0
                ? 0.92
                : 0.46 + 0.54 * Math.abs(Math.cos(swayPhase * 1.15));
              // FL-01 v0.9: faint pale golden-white glow on tiny seed core ONLY, dimming out as it lands.
              const seedGlow = (1 - smoothstep(0.0, 0.85, settleAge)) * (1 - smoothstep(AFTERGLOW_DURATION_SEC - 1.8, AFTERGLOW_DURATION_SEC, elapsed)) * 0.92;
              // Natural leaf-like glide orientation: gently tilted/fluttering horizontally rather than vertical darts.
              const glideSide = (i % 2 === 0 ? 1 : -1);
              const angle = settleAge > 0
                ? glideSide * (1.28 + 0.14 * wave(u.seed))
                : glideSide * (0.95 + 0.34 * Math.cos(swayPhase)) + 0.16 * wave(swayPhase * 1.9);
              const depthScale = 0.72 + 0.42 * clamp((y - region.yHorizon) / (region.yBottom - region.yHorizon), 0, 1);
              const rx = 11.0 * u.scale * depthScale;
              const ry = 13.8 * u.scale * depthScale * (settleAge > 0 ? 0.56 : 1.0);
              ctx.stampRaw(LAKE_PETAL, [moonLit, tilt, seedGlow, alpha], x, y, rx, ry, angle);
            }
          }
        }
      }
    }
  };
}

// Each instance is one feathered rectangle in painting coordinates. The GPU samples
// the original WebP only inside these bounds; lettering, brushwork and black bars
// outside the effects are rendered directly by the underlying <img>.
const vertexSource = `#version 300 es
layout(location=0) in vec4 bounds;
layout(location=1) in vec4 tint;
layout(location=2) in vec3 style;
out vec2 uv;
out vec2 local;
flat out vec4 pigment;
flat out int kind;
void main() {
  local = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec2 d = bounds.zw * local;
  uv = (bounds.xy + mat2(style.x, style.y, -style.y, style.x) * d) / vec2(1000.0, 562.5);
  gl_Position = vec4(uv * vec2(2.0,-2.0) + vec2(-1.0,1.0),0.0,1.0);
  pigment = tint;
  kind = int(style.z);
}`;

const fragmentSource = `#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
in vec2 local;
flat in vec4 pigment;
flat in int kind;
uniform sampler2D albedo;
uniform sampler2D albedoPrev;
uniform sampler2D bloomMaskTex;
uniform vec2 texel, horizon;
uniform vec3 cause; // elapsed seconds, wind, local light intensity
uniform vec4 uLakeMeta;   // profileId, hasBloomMask, bloomProgress, videoHandoff
uniform vec4 uMoonCol;    // moonX, widthTop, widthBot, intensity
uniform vec4 uAnomaly;    // mode (0/1/2), progress (0..1), shadowX, shadowY
uniform vec4 uWaterSpan;  // yHorizon, yBottom, shadowScaleX, shadowScaleY
out vec4 frag;

// Pixel-measured shoreline & rock-exclusion mask for each lake painting (1000 x 562.5).
float lakeWaterMask(vec2 u, float profile) {
  vec2 p = u * vec2(1000.0, 562.5);
  if (profile < 1.5) {
    // Profile 1: 010 / 010b wide lake
    float top = smoothstep(385.0, 395.0, p.y);
    float yBot = mix(515.0, 526.0, smoothstep(220.0, 440.0, p.x));
    yBot = mix(yBot, 535.0, smoothstep(440.0, 620.0, p.x));
    yBot = mix(yBot, 488.0, smoothstep(640.0, 835.0, p.x));
    float bot = 1.0 - smoothstep(yBot - 11.0, yBot + 4.0, p.y);
    float coveT = clamp((p.y - 388.0) / 100.0, 0.0, 1.0);
    float xR = 812.0 + 74.0 * sin(coveT * 3.14159) - 118.0 * smoothstep(452.0, 524.0, p.y);
    float rightEdge = 1.0 - smoothstep(xR - 18.0, xR + 6.0, p.x);
    return top * bot * rightEdge;
  } else if (profile < 2.5) {
    // Profile 2: 012 / 012b / 013 shoreline & bud comparison pair
    float top = smoothstep(109.0, 119.0, p.y);
    float leftEdge = smoothstep(96.0, 134.0, p.x);
    float yBot = mix(148.0, 173.0, smoothstep(220.0, 425.0, p.x));
    yBot = mix(yBot, 222.0, smoothstep(425.0, 568.0, p.x));
    yBot = mix(yBot, 314.0, smoothstep(568.0, 828.0, p.x));
    yBot = mix(yBot, 353.0, smoothstep(828.0, 995.0, p.x));
    float bot = 1.0 - smoothstep(yBot - 11.0, yBot + 4.0, p.y);
    // Exclude main bud/flower (484..681, 183..356), mid/right buds, and mossy islet rock (878, 246).
    float exMain  = smoothstep(0.90, 1.14, length((p - vec2(585.0, 274.0)) / vec2(110.0, 98.0)));
    float exMid   = smoothstep(0.86, 1.15, length((p - vec2(718.0, 285.0)) / vec2(30.0, 26.0)));
    float exRight = smoothstep(0.86, 1.15, length((p - vec2(808.0, 338.0)) / vec2(44.0, 48.0)));
    float exIslet = smoothstep(0.88, 1.14, length((p - vec2(878.0, 246.0)) / vec2(80.0, 27.0)));
    return top * leftEdge * bot * exMain * exMid * exRight * exIslet;
  } else {
    // Profile 3: 015 post-whale quiet lake
    float top = smoothstep(141.0, 151.0, p.y);
    float xMin = mix(88.0, 0.0, smoothstep(142.0, 206.0, p.y));
    float leftEdge = smoothstep(xMin - 6.0, xMin + 14.0, p.x);
    float yBot = mix(390.0, 444.0, smoothstep(105.0, 240.0, p.x));
    yBot = mix(yBot, 456.0, smoothstep(240.0, 530.0, p.x));
    yBot = mix(yBot, 474.0, smoothstep(530.0, 735.0, p.x));
    yBot = mix(yBot, 424.0, smoothstep(735.0, 835.0, p.x));
    yBot = mix(yBot, 410.0, smoothstep(835.0, 995.0, p.x));
    float bot = 1.0 - smoothstep(yBot - 12.0, yBot + 4.0, p.y);
    return top * leftEdge * bot;
  }
}

// Massive 24m submerged cetacean silhouette in foreshortened lake-plane coordinates.
// One continuous, softly diffused underwater mass (VISUAL_BIBLE §6.4: ZERO white luminescence, ZERO snow).
float submergedGiantField(vec2 p, vec2 center, vec2 scale, float t) {
  vec2 q = (p - center) / max(scale, vec2(1.0));
  // Slow majestic swim undulation along the trailing half of the 24m body.
  float tailT = clamp((0.35 - q.x) / 1.35, 0.0, 1.0);
  float spineY = 0.11 * sin(t * 0.52 - q.x * 2.0) * tailT * tailT;
  float dy = q.y - spineY;

  // Continuous sleek silhouette along u in [0..1] (0 = tail fluke tips, 1 = broad nose).
  float u = clamp((q.x + 1.05) / 2.0, 0.0, 1.0);
  float noseCap = sqrt(max(0.0, 1.0 - pow(clamp((u - 0.72) / 0.28, 0.0, 1.0), 2.0)));
  float taper = smoothstep(0.04, 0.74, u);
  float hullHalfH = 0.68 * mix(0.10, 1.0, pow(taper, 0.74)) * noseCap * smoothstep(0.0, 0.07, u);

  // Swept crescent flukes fused seamlessly into the tail stock (no disconnected blobs).
  float flukeSweepU = u + abs(dy) * 0.09;
  float flukeHalfH = 0.50 * exp(-pow((flukeSweepU - 0.11) / 0.065, 2.0)) * smoothstep(0.02, 0.11, u);

  // Long softly swept pectoral shadows emerging smoothly from the forward flanks.
  float pecSweepU = u + abs(dy) * 0.13;
  float pecBoost = 0.28 * exp(-pow((pecSweepU - 0.69) / 0.085, 2.0)) * smoothstep(0.28, 0.75, abs(dy));

  float halfH = max(hullHalfH + pecBoost, flukeHalfH);
  float endFade = smoothstep(-1.08, -0.94, q.x) * (1.0 - smoothstep(0.84, 0.99, q.x));
  // Soft underwater turbidity falloff so edges melt naturally beneath the dark surface.
  float body = (1.0 - smoothstep(halfH * 0.30, halfH * 1.18 + 0.16, abs(dy))) * endFade;
  return clamp(body, 0.0, 1.0);
}

float sampleBudMask(vec2 u) {
  if (uLakeMeta.y > 0.5) {
    // 5-tap softened sample of E01-ST-013-change-mask.png to keep organic feathered edges.
    vec2 o = texel * 2.4;
    float m = texture(bloomMaskTex, u).r * 0.40
            + texture(bloomMaskTex, u + vec2(o.x, 0.0)).r * 0.15
            + texture(bloomMaskTex, u - vec2(o.x, 0.0)).r * 0.15
            + texture(bloomMaskTex, u + vec2(0.0, o.y)).r * 0.15
            + texture(bloomMaskTex, u - vec2(0.0, o.y)).r * 0.15;
    return clamp(m, 0.0, 1.0);
  }
  vec2 p = u * vec2(1000.0, 562.5);
  float m1 = 1.0 - smoothstep(0.70, 1.05, length((p - vec2(585.0, 273.0)) / vec2(104.0, 90.0)));
  float m2 = 1.0 - smoothstep(0.65, 1.05, length((p - vec2(718.0, 284.0)) / vec2(26.0, 20.0)));
  float m3 = 1.0 - smoothstep(0.65, 1.05, length((p - vec2(808.0, 338.0)) / vec2(36.0, 44.0)));
  return clamp(max(m1, max(m2, m3)), 0.0, 1.0);
}

void main() {
  // Lake-specific shaders (kinds 6..9) use exact analytic masks instead of generic oval feather.
  if (kind == 6) {
    float mask = lakeWaterMask(uv, uLakeMeta.x);
    if (mask <= 0.002) discard;
    vec2 p = uv * vec2(1000.0, 562.5);
    float depthT = clamp((p.y - uWaterSpan.x) / max(1.0, uWaterSpan.y - uWaterSpan.x), 0.0, 1.0);
    float zPersp = 1.0 / (0.16 + 0.84 * depthT);
    float t = cause.x * 0.56;

    // 3-octave foreshortened water wave field (vast scale, never miniature).
    float p1 = p.x * 0.032 + zPersp * 2.15 - t * 1.15;
    float p2 = p.x * 0.056 - zPersp * 3.05 - t * 0.82 + 1.4;
    float p3 = p.x * 0.019 + zPersp * 4.35 + t * 0.62;
    float waveH = 0.50 * sin(p1) + 0.32 * sin(p2) + 0.18 * cos(p3);
    float slopeX = 0.42 * cos(p1) + 0.30 * cos(p2);
    float slopeY = 0.58 * cos(p1) - 0.36 * cos(p2) - 0.22 * sin(p3);

    vec2 disp = vec2(slopeX * 1.35, slopeY * 2.25) * mix(0.32, 1.0, depthT);

    // 20s Anomaly: organic expanding concentric ripples + massive submerged dark silhouette.
    float anomalyRippleLight = 0.0;
    float shadowDarken = 0.0;
    if (uAnomaly.x > 0.5) {
      float anomScale = uAnomaly.x > 1.5 ? 1.0 : 0.46;
      float organicBreak = 0.62 + 0.38 * sin(p.x * 0.042 + p.y * 0.11 - t * 0.7);
      vec2 epic = uAnomaly.zw + vec2(uWaterSpan.z * 0.28, -2.0);
      vec2 rel = (p - epic) / max(vec2(uWaterSpan.z * 1.05, uWaterSpan.w * 1.25), vec2(1.0));
      float r = length(rel);
      float ringWave = sin(r * 16.0 - cause.x * 2.25);
      float ringEnv = smoothstep(0.10, 0.38, r) * exp(-r * 0.85) * anomScale;
      vec2 radDir = rel / max(r, 0.001);
      disp += radDir * vec2(1.5, 3.0) * ringWave * ringEnv * mix(0.45, 1.0, depthT);
      // Thin, organically broken cool-slate surface swell crest + faint trough (NO bullseye, NO white glow!).
      float sharpCrest = pow(max(0.0, ringWave), 2.2);
      anomalyRippleLight = sharpCrest * ringEnv * organicBreak * 0.145;

      // Subtle trailing concentric wake swell behind the submerged spine.
      vec2 wakeRel = (p - (uAnomaly.zw - vec2(uWaterSpan.z * 0.42, 1.0))) / max(vec2(uWaterSpan.z * 0.92, uWaterSpan.w * 1.15), vec2(1.0));
      float wr = length(wakeRel);
      float wakeWave = sin(wr * 13.5 - cause.x * 1.85 + 1.6);
      float wakeEnv = smoothstep(0.14, 0.42, wr) * exp(-wr * 1.05) * anomScale * 0.72;
      disp += (wakeRel / max(wr, 0.001)) * vec2(1.1, 2.2) * wakeWave * wakeEnv;
      anomalyRippleLight += pow(max(0.0, wakeWave), 2.3) * wakeEnv * organicBreak * 0.095;

      // Submerged 24m dark silhouette underneath the translucent water (VISUAL_BIBLE §6.4!).
      vec2 bodyScale = uWaterSpan.zw * mix(0.92, 1.24, clamp(uAnomaly.y, 0.0, 1.0));
      float bodyField = submergedGiantField(p + disp * 2.1, uAnomaly.zw, bodyScale, cause.x);
      // Soft underwater turbidity attenuation keeps the silhouette unmistakably deep beneath the surface.
      shadowDarken = smoothstep(0.04, 0.92, bodyField) * mix(0.32, 0.58, clamp(uAnomaly.y, 0.0, 1.0)) * anomScale;
    }

    vec2 sampleUv = clamp(uv + disp * texel * mask, vec2(0.001), vec2(0.999));
    vec3 col = texture(albedo, sampleUv).rgb;

    // Apply submerged dark silhouette BEFORE surface moonlight reflections so water reads as translucent.
    if (shadowDarken > 0.001) {
      vec3 abyssal = vec3(0.018, 0.042, 0.082);
      col = mix(col, col * 0.26 + abyssal * 0.42, shadowDarken);
    }

    // Soft moonlight caustics & specular shimmer strictly inside the existing moonlight column.
    float moonHalfW = mix(uMoonCol.y, uMoonCol.z, depthT);
    float inMoon = exp(-pow((p.x - uMoonCol.x) / max(12.0, moonHalfW), 2.0));
    float glintField = sin(p.x * 0.044 + zPersp * 3.7 - t * 1.32) * cos(p.x * 0.023 - zPersp * 2.5 + t * 0.88);
    float spec = smoothstep(0.42, 0.92, glintField) * inMoon * mix(0.55, 1.0, depthT);
    float caustic = smoothstep(0.32, 0.90, 0.5 + 0.5 * waveH) * inMoon * (1.0 - 0.65 * shadowDarken);
    vec3 moonTint = vec3(0.82, 0.88, 0.93);
    vec3 causticTint = vec3(0.58, 0.70, 0.80);
    col += (moonTint * spec * 0.13 + causticTint * caustic * 0.042) * uMoonCol.w;

    // Subtle cool-slate anomaly ripple catchlight (attenuated over dark core, never glowing white).
    if (anomalyRippleLight > 0.001) {
      col += vec3(0.52, 0.64, 0.75) * anomalyRippleLight * mix(0.55, 1.25, inMoon) * (1.0 - 0.45 * shadowDarken);
    }

    // Seamless A10 C1 video handoff color-match (deepens gently toward C1 midnight slate).
    if (uLakeMeta.w > 0.001) {
      col = mix(col, col * vec3(0.74, 0.81, 0.90), clamp(uLakeMeta.w, 0.0, 1.0) * 0.58);
    }

    frag = vec4(col, mask);
    return;
  }

  if (kind == 7) {
    vec2 p = uv * vec2(1000.0, 562.5);
    float modeProgress = pigment.r;
    if (modeProgress < 0.0) {
      // Localized pale silver-white moonlight edge slipping onto the closed bud rim ONLY (012b / 012+moon).
      vec2 rel = p - vec2(552.0, 272.0);
      // Diagonal band aligned with 012b's top-left moonlight shaft (-0.64 rad).
      float along = rel.x * 0.78 - rel.y * 0.62;
      float across = rel.x * 0.62 + rel.y * 0.78;
      float edgeEnv = exp(-pow((along + 14.0) / 36.0, 2.0)) * exp(-pow(across / 62.0, 2.0));
      float budZone = 1.0 - smoothstep(0.55, 1.15, length((p - vec2(576.0, 274.0)) / vec2(96.0, 84.0)));
      float band = edgeEnv * budZone;
      if (band <= 0.004) discard;
      vec3 base = texture(albedo, uv).rgb;
      vec3 silver = vec3(0.84, 0.90, 0.96);
      vec3 lit = base + (1.0 - base) * silver * (0.45 + 0.55 * dot(base, vec3(0.2126, 0.7152, 0.0722)));
      frag = vec4(lit, clamp(band * pigment.a * 1.45, 0.0, 0.34));
      return;
    }

    // Real-time organic bloom (012 / 012b -> 013) driven by E01-ST-013-change-mask.png.
    float progress = clamp(modeProgress, 0.0, 1.0);
    float bMask = sampleBudMask(uv);
    float crossfadeBg = pigment.b > 0.5 ? (1.0 - smoothstep(0.0, 0.36, progress)) : 0.0;
    if (bMask <= 0.003 && crossfadeBg <= 0.003) discard;

    // Main bud (585, 273) unfurls first; secondary right buds follow in a gentle organic stagger.
    vec2 dMain = (p - vec2(585.3, 273.1)) / vec2(104.0, 92.0);
    float rMain = length(dMain);
    float ang = atan(dMain.y, dMain.x);
    // 5-petal star wave matches FL-01 v0.9 double-star geometry.
    float starMod = 0.08 * cos(5.0 * ang - 0.55);
    float rMid = length((p - vec2(717.7, 284.3)) / vec2(26.0, 22.0));
    float rRight = length((p - vec2(807.6, 337.7)) / vec2(38.0, 44.0));
    float isSecondary = smoothstep(665.0, 705.0, p.x);
    float localDelay = mix(0.0, 0.22, isSecondary);
    float localR = mix(rMain + starMod, min(rMid, rRight), isSecondary);
    float unfurlFront = smoothstep(0.18 + localDelay, 0.88 + localDelay * 0.45, progress) * 1.28;
    float reveal = smoothstep(localR - 0.22, localR + 0.08, unfurlFront);

    // Subtle organic outward petal opening stretch as the bud unfolds.
    float stretchAmt = sin(reveal * 3.14159) * 2.6 * bMask;
    vec2 dirOut = normalize(dMain + vec2(0.0001));
    vec2 uvNext = clamp(uv - dirOut * texel * stretchAmt, vec2(0.001), vec2(0.999));

    vec3 prevCol = texture(albedoPrev, uv).rgb;
    vec3 nextCol = texture(albedo, uvNext).rgb;
    float blendT = mix(1.0 - crossfadeBg, reveal, smoothstep(0.0, 0.15, bMask));
    vec3 col = mix(prevCol, nextCol, blendT);

    // Restrained localized pale silver-white light band slipping across the bud ONLY (never lights the room!).
    float sweepX = mix(512.0, 628.0, smoothstep(0.0, 0.58, progress));
    float silverEnv = exp(-pow((p.x - sweepX) / 44.0, 2.0)) * exp(-pow((p.y - 272.0) / 68.0, 2.0));
    float silverPulse = sin(smoothstep(0.0, 0.90, progress) * 3.14159);
    float silverAmt = silverEnv * silverPulse * (0.12 + 0.88 * bMask) * 0.25;
    col = col + (1.0 - col) * vec3(0.85, 0.91, 0.97) * silverAmt;

    // Keep bud region solid while bloom runs; fade cleanly out at progress == 1.0.
    float outAlpha = clamp(max(bMask * (1.0 - smoothstep(0.97, 1.0, progress)), max(crossfadeBg, silverAmt * 1.5)), 0.0, 1.0);
    if (outAlpha <= 0.002) discard;
    frag = vec4(col, outAlpha);
    return;
  }

  if (kind == 8) {
    // Perspective-foreshortened expanding double-ring water ripple (015 landings & calm drops).
    float wMask = lakeWaterMask(uv, uLakeMeta.x);
    if (wMask <= 0.005) discard;
    float r = length(local);
    if (r > 1.0) discard;
    float ring1 = exp(-pow((r - 0.78) / 0.085, 2.0));
    float ring2 = exp(-pow((r - 0.48) / 0.075, 2.0)) * 0.58;
    float ring = (ring1 + ring2) * pigment.a * wMask;
    if (ring <= 0.004) discard;
    vec2 rad = local / max(r, 0.001);
    vec3 refr = texture(albedo, clamp(uv + rad * texel * (ring1 - ring2) * 2.6 * pigment.g, vec2(0.001), vec2(0.999))).rgb;
    vec3 rimCol = mix(refr, refr + vec3(0.46, 0.55, 0.64), clamp(ring * 0.68, 0.0, 0.56));
    frag = vec4(rimCol, clamp(ring * 0.88, 0.0, 0.85));
    return;
  }

  if (kind == 9) {
    // FL-01 v0.9 Dispersal Unit (散布体):
    // Pointed inner petal (NON-LUMINOUS matte paper-white/cool tint) + tiny basal seed core (ONLY core faintly glows pale golden-white).
    float moonLit = pigment.r;
    float tilt = max(0.36, pigment.g);
    float seedGlow = pigment.b;
    float unitAlpha = pigment.a;

    float px = local.x / tilt;
    // Flip py so heavier basal seed core leads slightly downward/forward (+0.52 in screen-down Y) while pointed petal trails gently above (-0.84).
    float py = -local.y;

    // Pointed lance-shaped inner petal (py in -0.46 .. +0.84).
    float u = clamp((py + 0.46) / 1.30, 0.0, 1.0);
    float halfW = 0.36 * sin(pow(u, 0.72) * 3.14159) * (1.0 - 0.24 * u);
    float cx = px - 0.06 * sin(u * 3.14159);
    float petal = (1.0 - smoothstep(halfW - 0.06, halfW + 0.03, abs(cx)))
                * smoothstep(-0.48, -0.40, py) * (1.0 - smoothstep(0.80, 0.86, py));

    // Matte paper-white / cool-shaded petal body (strictly NON-luminous, zero bloom halo).
    vec3 matteLight = vec3(0.79, 0.83, 0.88);
    vec3 matteCool  = vec3(0.50, 0.58, 0.67);
    float ribShade = clamp(0.56 - cx * 1.15 + 0.14 * u, 0.0, 1.0);
    vec3 petalCol = mix(matteCool, matteLight, ribShade) * mix(0.66, 0.94, moonLit);

    // Tiny ovoid seed/fruit core at the petal base (0, -0.52): ONLY this tiny core faintly glows pale golden-white.
    float dSeed = length((vec2(px, py) - vec2(0.0, -0.52)) / vec2(0.14, 0.17));
    float seedBody = 1.0 - smoothstep(0.62, 1.12, dSeed);
    float seedHalo = exp(-dSeed * dSeed * 0.68) * 0.48 * seedGlow;

    vec3 seedBaseCol = vec3(0.56, 0.52, 0.44);
    vec3 seedLitCol  = vec3(1.00, 0.95, 0.79);
    vec3 haloCol     = vec3(0.95, 0.87, 0.64);
    vec3 seedCol = mix(seedBaseCol, seedLitCol, clamp(seedGlow, 0.0, 1.0));

    float solidA = max(petal * 0.90, seedBody * 0.98);
    vec3 finalCol = mix(petalCol, seedCol, clamp(seedBody / max(solidA, 0.001), 0.0, 1.0));
    // Add the tight pale golden-white micro-halo strictly around the tiny seed core (never across the petal).
    float outAlpha = clamp(max(solidA, seedHalo), 0.0, 1.0) * unitAlpha;
    if (outAlpha <= 0.006) discard;
    finalCol = mix(haloCol, finalCol, clamp(solidA / max(max(solidA, seedHalo), 0.001), 0.0, 1.0));
    finalCol += haloCol * seedHalo * 0.35 * (1.0 - smoothstep(0.0, 1.5, dSeed));
    frag = vec4(clamp(finalCol, 0.0, 1.0), outAlpha);
    return;
  }

  // Existing non-lake Living Painting shaders (kinds 0..5) — completely unchanged!
  float feather = 1.0 - smoothstep(0.0, 1.0, dot(local, local));
  if (feather <= 0.0) discard;
  float depth = clamp(1.0 - 1.55 * abs(uv.y - horizon.y) - 0.78 * abs(uv.x - horizon.x), 0.0, 1.0);
  float flow = cause.x * mix(0.38, 0.13, depth) + cause.y;
  vec3 color = pigment.rgb;
  float coverage = pigment.a * feather;
  if (kind == 0) {
    vec3 base = texture(albedo, uv).rgb;
    float luminance = dot(base, vec3(0.2126,0.7152,0.0722));
    float affinity = clamp(0.73 + (base.r-base.b)*(color.r-color.b)*1.9, 0.45, 1.0);
    vec3 bounce = color * (0.16*luminance + 0.84*base) * affinity;
    color = base + (1.0-base)*bounce;
  } else if (kind == 1 || kind == 2) {
    float band = kind == 2 ? local.y*8.0 + uv.x*17.0 : uv.y*37.0 + uv.x*11.0;
    coverage *= (0.68 + 0.21*sin(band-flow) + 0.11*sin(band*1.67-flow*0.6)) * mix(0.56,1.0,depth);
  } else if (kind >= 4) {
    float phase = uv.y*108.0 + flow*2.0;
    vec2 offset = vec2(sin(phase + cause.y), cos(phase*0.73 + uv.x*27.0));
    if (kind == 5) offset *= vec2(0.34,0.64);
    else offset *= vec2(0.48 + 0.52*cause.z,0.34);
    color = texture(albedo, uv + offset * texel * feather).rgb;
  }
  frag = vec4(color, coverage);
}`;

const rgbCache = new Map();
function rgb(color) {
  if (!rgbCache.has(color)) {
    rgbCache.set(color, [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255));
  }
  return rgbCache.get(color);
}

function webglRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false });
  if (!gl || gl.isContextLost()) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("Living Painting shader", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      gl.deleteProgram(program);
      return null;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Living Painting / Canvas 2D", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const loc = name => gl.getUniformLocation(program, name);
  const cause = loc("cause"), horizon = loc("horizon"), texel = loc("texel");
  const uLakeMeta = loc("uLakeMeta"), uMoonCol = loc("uMoonCol"), uAnomaly = loc("uAnomaly"), uWaterSpan = loc("uWaterSpan");

  function makeTexture(unit, uniformName) {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.uniform1i(loc(uniformName), unit);
    return tex;
  }
  const texture = makeTexture(0, "albedo");
  const prevTexture = makeTexture(1, "albedoPrev");
  const maskTexture = makeTexture(2, "bloomMaskTex");
  gl.activeTexture(gl.TEXTURE0);

  const stride = 11;
  const maxInstances = 128;
  const instances = new Float32Array(stride * maxInstances);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, instances.byteLength, gl.DYNAMIC_DRAW);
  for (const [index, size, offset] of [[0, 4, 0], [1, 4, 4], [2, 3, 8]]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(index, 1);
  }
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let count = 0, sourceUrl = "", prevUrl = "", maskLoaded = false;

  return {
    canvas,
    kind: "webgl2",
    load(image) {
      if (gl.isContextLost()) return false;
      if (sourceUrl === image.src) return true;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      if (gl.getError() !== gl.NO_ERROR) return false;
      gl.uniform2f(texel, 1 / image.naturalWidth, 1 / image.naturalHeight);
      sourceUrl = image.src;
      return true;
    },
    loadPrev(image) {
      if (!image || gl.isContextLost()) return false;
      if (prevUrl === image.src) return true;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, prevTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.activeTexture(gl.TEXTURE0);
      if (gl.getError() !== gl.NO_ERROR) return false;
      prevUrl = image.src;
      return true;
    },
    loadMask(image) {
      if (!image || !image.complete || !image.naturalWidth || gl.isContextLost()) return false;
      if (maskLoaded) return true;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, maskTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.activeTexture(gl.TEXTURE0);
      if (gl.getError() !== gl.NO_ERROR) return false;
      maskLoaded = true;
      return true;
    },
    begin(field) {
      count = 0;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(cause, field.time, field.wind, field.light);
      gl.uniform2fv(horizon, field.horizon);
      const lk = field.lake;
      if (lk && lk.profile) {
        gl.uniform4f(uLakeMeta, lk.profile, lk.hasMask ? 1 : 0, lk.bloomProgress, lk.videoHandoff);
        gl.uniform4f(uMoonCol, lk.moonCol[0], lk.moonCol[1], lk.moonCol[2], lk.moonCol[3]);
        gl.uniform4f(uAnomaly, lk.anomalyMode, lk.anomalyProgress, lk.shadowX, lk.shadowY);
        gl.uniform4f(uWaterSpan, lk.yHorizon, lk.yBottom, lk.shadowScale[0], lk.shadowScale[1]);
      } else {
        gl.uniform4f(uLakeMeta, 0, 0, 0, 0);
        gl.uniform4f(uMoonCol, 500, 50, 90, 0);
        gl.uniform4f(uAnomaly, 0, 0, 500, 450);
        gl.uniform4f(uWaterSpan, 388, 540, 180, 26);
      }
    },
    stamp(kind, color, x, y, rx, ry, alpha, angle) {
      if (count >= maxInstances) return;
      const i = count++ * stride;
      instances.set([x, y, rx, ry, ...rgb(color), alpha, Math.cos(angle), Math.sin(angle), kind], i);
    },
    stampRaw(kind, rgba, x, y, rx, ry, angle) {
      if (count >= maxInstances) return;
      const i = count++ * stride;
      instances.set([x, y, rx, ry, rgba[0], rgba[1], rgba[2], rgba[3], Math.cos(angle), Math.sin(angle), kind], i);
    },
    end() {
      if (!count) return;
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instances, 0, count * stride);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }
  };
}

function canvasRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const brushes = new Map();
  function brush(color) {
    if (!brushes.has(color)) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 64;
      const pen = tile.getContext("2d");
      const shade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      shade.addColorStop(0, color);
      shade.addColorStop(1, color + "00");
      pen.fillStyle = shade;
      pen.fillRect(0, 0, 64, 64);
      brushes.set(color, tile);
    }
    return brushes.get(color);
  }
  // Feather a small source sample for material light and local refraction in 2D.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 96;
  const tileCtx = tile.getContext("2d");
  let image, field;
  return {
    canvas,
    kind: "fallback",
    load(img) { image = img; return true; },
    begin(f) {
      field = f;
      ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
    },
    stamp(kind, color, x, y, rx, ry, alpha, angle) {
      let sprite = brush(color);
      if (kind === LIGHT || kind === HEAT || kind === WATER) {
        const shift = kind === LIGHT ? 0 : 0.46 * wave(field.time * 0.48 + field.wind);
        tileCtx.clearRect(0, 0, 96, 96);
        tileCtx.save();
        tileCtx.translate(48, 48);
        tileCtx.scale(48 / rx, 48 / ry);
        tileCtx.rotate(-angle);
        tileCtx.drawImage(image, -x + shift, -y + shift * 0.4, WIDTH, HEIGHT);
        tileCtx.restore();
        if (kind === LIGHT) {
          tileCtx.globalCompositeOperation = "soft-light";
          tileCtx.fillStyle = color;
          tileCtx.fillRect(0, 0, 96, 96);
        }
        tileCtx.globalCompositeOperation = "destination-in";
        tileCtx.drawImage(brush("#ffffff"), 0, 0, 96, 96);
        tileCtx.globalCompositeOperation = "source-over";
        sprite = tile;
      } else if (kind === AIR || kind === RAY) {
        const depth = field.depth(x, y);
        alpha *= (0.62 + 0.26 * depth) * (0.84 + 0.16 * wave(field.time * (0.38 - depth * 0.25) + field.wind));
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, -rx, -ry, rx * 2, ry * 2);
      ctx.restore();
    },
    stampRaw() {},
    end() {}
  };
}

const horizons = {
  "001": [0.67, 0.49], "002": [0.77, 0.50], "019": [0.61, 0.46], "021": [0.79, 0.73],
  "003": [0.51, 0.59], "023": [0.65, 0.52], "004": [0.42, 0.47], "005": [0.48, 0.40],
  "006": [0.30, 0.50],
  "010": [0.54, 0.69], "010b": [0.77, 0.69], "012": [0.70, 0.20], "012b": [0.70, 0.20],
  "013": [0.70, 0.20], "015": [0.34, 0.26]
};

export function createLivingBackground(frame, plane, gpuCanvas, fallbackCanvas, openingInn = false) {
  const guests = innGuests(plane, openingInn);
  let gpu, fallback, renderer, scene = null, raf = 0, started = 0;
  let bloomMaskImg = null;
  let bloomMaskAttempted = false;
  let lastFrameAt = 0, frameCount = 0, emaFps = 0;

  // Dynamic lake runtime state (never persisted to DM localStorage).
  const lakeRuntime = {
    bloomStartedAt: 0,
    bloomActive: false,
    bloomProgress: 0,
    bloomCrossfadeBg: false,
    bloomPrevImage: null,
    bloomPrevId: null,
    anomalyMode: 0,       // 0 none, 1 beat-4 ripple, 2 whale 20s approach
    anomalyTarget: 0,     // 0..1 progress from DM timer
    anomalySmooth: 0,     // smoothed progress for fluid 60fps shadow glide
    anomalyRunning: false,
    anomalyPaused: false,
    anomalyDrift: 0,
    moonCue: false,
    afterglowAt: 0,
    afterglowStartedPerf: 0,
    afterglowActive: false,
    afterglowElapsed: 0,
    videoHandoff: 0,
    videoHandoffPhase: "idle", // "idle" | "dissolving" | "playing"
    videoHandoffStart: 0,
    videoHandoffDuration: 850
  };

  const field = {
    time: 0, wind: 0, light: 0, horizon: [0.5, 0.5],
    lake: {
      profile: 0, hasMask: false, bloomActive: false, bloomProgress: 0, bloomCrossfadeBg: false,
      moonCol: [500, 50, 90, 0], yHorizon: 388, yBottom: 540, shadowScale: [180, 26],
      anomalyMode: 0, anomalyProgress: 0, shadowX: 500, shadowY: 460,
      moonCue: false, afterglowActive: false, afterglowElapsed: 0, videoHandoff: 0
    },
    depth(x, y) {
      return Math.max(0, 1 - 1.55 * Math.abs(y / HEIGHT - this.horizon[1]) - 0.78 * Math.abs(x / WIDTH - this.horizon[0]));
    }
  };

  function ensureBloomMask() {
    if (bloomMaskAttempted) return;
    bloomMaskAttempted = true;
    const img = new Image();
    img.onload = () => {
      bloomMaskImg = img;
      if (gpu && renderer === gpu) gpu.loadMask(img);
    };
    img.onerror = () => { bloomMaskImg = null; };
    img.src = LAKE_BLOOM_MASK_URL;
  }

  function stopRaf() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  const perf = getPerfProfile();
  const minFrameMs = perf.livingMinFrameMs ?? (perf.livingFps >= 60 ? 0 : (1000 / Math.max(12, perf.livingFps || 30)) - 2);
  let lastPaintAt = 0;

  function resize() {
    if (!renderer || !scene) return;
    const gpuCap = Math.min(scene.image.naturalWidth, perf.livingMaxWidth || 1600);
    const maxWidth = renderer === gpu ? gpuCap : WIDTH;
    const dpr = Math.min(devicePixelRatio || 1, perf.livingMaxDpr || 1.5);
    const width = Math.max(1, Math.min(maxWidth, Math.round(frame.clientWidth * dpr)));
    const height = Math.max(1, Math.round(width * scene.image.naturalHeight / scene.image.naturalWidth));
    if (renderer.canvas.width !== width || renderer.canvas.height !== height) {
      renderer.canvas.width = width;
      renderer.canvas.height = height;
    }
  }

  function updateLakeState(now, dt) {
    const region = scene?.lakeRegion;
    if (!region) {
      field.lake.profile = 0;
      return;
    }
    if (bloomMaskImg && gpu && renderer === gpu) gpu.loadMask(bloomMaskImg);
    field.lake.profile = region.profile;
    field.lake.hasMask = Boolean(bloomMaskImg && bloomMaskImg.complete && bloomMaskImg.naturalWidth);
    field.lake.moonCol = region.moonCol;
    field.lake.yHorizon = region.yHorizon;
    field.lake.yBottom = region.yBottom;
    field.lake.shadowScale = region.shadowScale;
    field.lake.moonCue = lakeRuntime.moonCue;

    // 1. Organic 012/012b -> 013 bloom progress.
    if (lakeRuntime.bloomActive && region.bloomable) {
      const p = clamp((now - lakeRuntime.bloomStartedAt) / (BLOOM_DURATION_SEC * 1000), 0, 1);
      lakeRuntime.bloomProgress = p;
      if (p >= 1) lakeRuntime.bloomActive = false;
    }
    field.lake.bloomActive = lakeRuntime.bloomActive && Boolean(region.bloomable);
    field.lake.bloomProgress = lakeRuntime.bloomProgress;
    field.lake.bloomCrossfadeBg = lakeRuntime.bloomCrossfadeBg;

    // 2. 20s Anomaly: submerged 24m dark silhouette glide & concentric ripples.
    field.lake.anomalyMode = lakeRuntime.anomalyMode;
    if (lakeRuntime.anomalyMode > 0) {
      if (lakeRuntime.anomalyRunning && !lakeRuntime.anomalyPaused) {
        lakeRuntime.anomalyDrift = clamp(lakeRuntime.anomalyDrift + dt / 20, 0, 1);
      }
      const target = lakeRuntime.anomalyMode === 2
        ? Math.max(lakeRuntime.anomalyTarget, lakeRuntime.anomalyRunning ? lakeRuntime.anomalyDrift : lakeRuntime.anomalyTarget)
        : lakeRuntime.anomalyTarget;
      // Smooth glide with no jumps; holds steady when paused during Q&A.
      const rate = lakeRuntime.anomalyPaused ? 0.08 : 0.14;
      lakeRuntime.anomalySmooth += (target - lakeRuntime.anomalySmooth) * Math.min(1, dt * 60 * rate + 0.05);
      const prog = clamp(lakeRuntime.anomalySmooth, 0, 1);
      field.lake.anomalyProgress = prog;
      const start = region.shadowStart || [240, 444];
      const end = region.shadowEnd || [560, 474];
      // Slow creeping patrol if in beat 4 or waiting before timer start.
      const idleCreep = lakeRuntime.anomalyPaused ? 0 : 0.035 * wave(now * 0.00032);
      const tPos = clamp(prog + idleCreep, 0, 1);
      field.lake.shadowX = start[0] + (end[0] - start[0]) * tPos;
      field.lake.shadowY = start[1] + (end[1] - start[1]) * tPos + 3.5 * wave(now * 0.00055);
    } else {
      field.lake.anomalyProgress = 0;
    }

    // 3. Post-A10 015 Flower-Snow Afterglow (6-10s decay into stillness).
    if (region.afterglow && lakeRuntime.afterglowActive) {
      const elapsed = Math.max(0, (now - lakeRuntime.afterglowStartedPerf) * 0.001);
      lakeRuntime.afterglowElapsed = elapsed;
      if (elapsed >= AFTERGLOW_DURATION_SEC + AFTERGLOW_SETTLE_TAIL_SEC) {
        lakeRuntime.afterglowActive = false;
      }
    }
    field.lake.afterglowActive = Boolean(region.afterglow && lakeRuntime.afterglowActive);
    field.lake.afterglowElapsed = lakeRuntime.afterglowElapsed;

    // 4. Seamless A10 video dissolve handoff.
    if (lakeRuntime.videoHandoffPhase === "dissolving") {
      lakeRuntime.videoHandoff = clamp((now - lakeRuntime.videoHandoffStart) / Math.max(100, lakeRuntime.videoHandoffDuration), 0, 1);
    } else if (lakeRuntime.videoHandoffPhase === "playing") {
      lakeRuntime.videoHandoff = 1;
    } else {
      lakeRuntime.videoHandoff = 0;
    }
    field.lake.videoHandoff = lakeRuntime.videoHandoff;
  }

  const e01StageEl = typeof document !== "undefined" ? document.getElementById("e01Stage") : null;
  if (e01StageEl && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      if (e01StageEl.hidden && scene && renderer && !raf && !document.hidden && lakeRuntime.videoHandoffPhase !== "playing") {
        lastPaintAt = 0;
        raf = requestAnimationFrame(draw);
      }
    }).observe(e01StageEl, { attributes: true, attributeFilter: ["hidden"] });
  }

  function draw(now) {
    if (!scene || !renderer || document.hidden || lakeRuntime.videoHandoffPhase === "playing") {
      raf = 0;
      return;
    }
    if (e01StageEl && e01StageEl.hidden === false) {
      raf = 0;
      return;
    }
    if (minFrameMs > 0 && lastPaintAt && (now - lastPaintAt) < minFrameMs) {
      raf = requestAnimationFrame(draw);
      return;
    }
    lastPaintAt = now;
    const dt = lastFrameAt ? Math.min(0.1, Math.max(0.001, (now - lastFrameAt) * 0.001)) : 1 / (perf.livingFps || 60);
    lastFrameAt = now;
    frameCount++;
    const instFps = 1 / dt;
    emaFps = emaFps ? emaFps * 0.9 + instFps * 0.1 : instFps;

    const t = Math.max(0, now - started) * 0.001 * scene.tempo;
    field.wind = noise(scene.seed, t * 0.22);
    field.light = 0.5 + 0.16 * field.wind + 0.22 * noise(scene.seed, t * 2.9) + 0.11 * noise(scene.seed, t * 5.1);
    field.time = t + (1 + field.wind) * 0.22 + (scene.seed % 7);
    updateLakeState(now, dt);
    renderer.begin(field);
    scene.paint(field, field.time);
    renderer.end();
    if (scene.id === "E01-ST-002") guests(scene.image, t);
    raf = requestAnimationFrame(draw);
  }

  function selectRenderer(entering = false) {
    stopRaf();
    gpuCanvas.hidden = fallbackCanvas.hidden = true;
    renderer = null;
    if (!scene) return;
    if (gpu === undefined) gpu = webglRenderer(gpuCanvas);
    if (gpu && gpu.load(scene.image)) {
      renderer = gpu;
      if (scene.lakeRegion) {
        if (lakeRuntime.bloomActive && lakeRuntime.bloomPrevImage) {
          gpu.loadPrev(lakeRuntime.bloomPrevImage);
        }
        if (bloomMaskImg) gpu.loadMask(bloomMaskImg);
      }
    } else if (scene.lakeRegion) {
      // Lake scenes fall back safely and immediately to untouched 2D approved stills when WebGL2 is unavailable.
      return;
    } else {
      fallback ??= canvasRenderer(fallbackCanvas);
      if (!fallback) return;
      renderer = fallback;
      renderer.load(scene.image);
    }
    field.stamp = renderer.stamp;
    field.stampRaw = renderer.stampRaw;
    resize();
    renderer.canvas.hidden = false;
    if (entering && !scene.lakeRegion && renderer.canvas.animate) {
      renderer.canvas.getAnimations?.().forEach(animation => animation.cancel());
      renderer.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease" });
    }
    lastFrameAt = 0;
    if (!document.hidden && lakeRuntime.videoHandoffPhase !== "playing") {
      draw(performance.now());
    }
  }

  gpuCanvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    stopRaf();
    gpu = null;
    selectRenderer();
  });
  gpuCanvas.addEventListener("webglcontextrestored", () => {
    gpu = undefined;
    selectRenderer();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopRaf();
    } else if (scene && renderer && !raf && lakeRuntime.videoHandoffPhase !== "playing") {
      lastFrameAt = 0;
      draw(performance.now());
    }
  });
  window.addEventListener("resize", resize);

  function applyLakeHints(mediaId, region, options = {}, entering = false) {
    const lakeOpt = options.lake || {};
    const artOpt = options.art || {};
    if (region.budQuad) ensureBloomMask();

    lakeRuntime.moonCue = mediaId === "E01-ST-012" && artOpt.cue === "moon";

    // Real-time organic bloom when arriving on 013 from 012 or 012b.
    if (region.bloomable && entering && (options.previousMediaId === "E01-ST-012" || options.previousMediaId === "E01-ST-012b") && options.previousImage) {
      lakeRuntime.bloomPrevImage = options.previousImage;
      lakeRuntime.bloomPrevId = options.previousMediaId;
      lakeRuntime.bloomCrossfadeBg = options.previousMediaId === "E01-ST-012b";
      lakeRuntime.bloomStartedAt = performance.now();
      lakeRuntime.bloomProgress = 0;
      lakeRuntime.bloomActive = true;
      if (gpu && renderer === gpu) gpu.loadPrev(options.previousImage);
    } else if (!region.bloomable) {
      lakeRuntime.bloomActive = false;
      lakeRuntime.bloomProgress = 0;
      lakeRuntime.bloomPrevImage = null;
      lakeRuntime.bloomPrevId = null;
    }

    // Anomaly state (beat 4 "水面の異変" = ripple; whale chapter 20s countdown = approach).
    const nextMode = lakeOpt.anomaly === "approach" ? 2 : lakeOpt.anomaly === "ripple" ? 1 : 0;
    if (nextMode !== lakeRuntime.anomalyMode) {
      lakeRuntime.anomalyMode = nextMode;
      const initProg = Number.isFinite(lakeOpt.anomalyProgress) ? clamp(lakeOpt.anomalyProgress, 0, 1) : (nextMode === 1 ? 0.08 : 0);
      lakeRuntime.anomalyTarget = initProg;
      lakeRuntime.anomalyDrift = initProg;
      if (nextMode === 0) lakeRuntime.anomalySmooth = 0;
    } else if (nextMode > 0 && Number.isFinite(lakeOpt.anomalyProgress)) {
      const p = clamp(lakeOpt.anomalyProgress, 0, 1);
      // Reset drift when timer is explicitly reset back toward 0.
      if (p < lakeRuntime.anomalyTarget - 0.05) {
        lakeRuntime.anomalyDrift = p;
        lakeRuntime.anomalySmooth = p;
      }
      lakeRuntime.anomalyTarget = p;
    }
    lakeRuntime.anomalyRunning = Boolean(lakeOpt.anomalyRunning);
    lakeRuntime.anomalyPaused = Boolean(lakeOpt.anomalyPaused);

    // Post-A10 015 Flower-Snow Afterglow (starts once on fresh 015 entrance or new afterglowAt token).
    if (region.afterglow) {
      const token = Number(lakeOpt.afterglowAt) || 0;
      if (entering || (token && token !== lakeRuntime.afterglowAt)) {
        lakeRuntime.afterglowAt = token || Date.now();
        lakeRuntime.afterglowStartedPerf = performance.now();
        lakeRuntime.afterglowElapsed = 0;
        lakeRuntime.afterglowActive = lakeOpt.afterglow !== false;
      }
    } else {
      lakeRuntime.afterglowActive = false;
      lakeRuntime.afterglowElapsed = 0;
    }
  }

  function show(mediaId, enabled, image, entering = false, options = {}) {
    // These two A2 accents follow the decoded plate, not a pending image request.
    const accent = enabled && image && (mediaId === "E01-ST-017" || mediaId === "E01-ST-027");
    if (accent) plane.dataset.accent = mediaId;
    else delete plane.dataset.accent;

    const paint = enabled && image && painterFor(mediaId);
    const region = mediaId ? lakeRegions[mediaId] || null : null;

    if (paint && scene?.id === mediaId && scene.image === image) {
      if (region) {
        applyLakeHints(mediaId, region, options, false);
        if (renderer && !raf && !document.hidden && lakeRuntime.videoHandoffPhase !== "playing") {
          lastFrameAt = 0;
          draw(performance.now());
        }
      }
      return;
    }
    if (!paint && !scene) return;
    if (scene?.id === "E01-ST-002") guests(null);
    delete plane.dataset.camera;
    scene = null;
    lakeRuntime.videoHandoffPhase = "idle";
    lakeRuntime.videoHandoff = 0;

    if (paint) {
      const key = mediaId.replace(/^E01-ST-/, "");
      const fixedPair = key === "012" || key === "012b" || key === "013";
      const numericSeed = Number.parseInt(key, 10) || 10;
      scene = {
        id: mediaId,
        image,
        paint,
        lakeRegion: region,
        seed: fixedPair ? 12 : numericSeed,
        tempo: region ? region.tempo : (key === "006" ? 0.45 : 1)
      };
      field.horizon = horizons[key] || [0.5, 0.5];
      started = fixedPair ? 0 : performance.now();
      if (key === "003") plane.dataset.camera = "lift";
      if (key === "023" && entering) plane.dataset.camera = "release";
      if (region) applyLakeHints(mediaId, region, options, entering);
    } else {
      lakeRuntime.bloomActive = false;
      lakeRuntime.anomalyMode = 0;
      lakeRuntime.afterglowActive = false;
    }
    selectRenderer(entering);
  }

  // Seamless A10 <video> handoff control methods (coordinated with projector.js & #276 S5).
  show.beginVideoHandoff = (durationMs = 850) => {
    lakeRuntime.videoHandoffPhase = "dissolving";
    lakeRuntime.videoHandoffStart = performance.now();
    lakeRuntime.videoHandoffDuration = Math.max(120, Number(durationMs) || 850);
  };
  show.completeVideoHandoff = () => {
    lakeRuntime.videoHandoffPhase = "playing";
    lakeRuntime.videoHandoff = 1;
    stopRaf();
  };
  show.cancelVideoHandoff = () => {
    lakeRuntime.videoHandoffPhase = "idle";
    lakeRuntime.videoHandoff = 0;
    if (scene && renderer && !raf && !document.hidden) {
      lastFrameAt = 0;
      draw(performance.now());
    }
  };
  show.triggerAfterglow = () => {
    if (!scene?.lakeRegion?.afterglow) return false;
    lakeRuntime.afterglowAt = Date.now();
    lakeRuntime.afterglowStartedPerf = performance.now();
    lakeRuntime.afterglowElapsed = 0;
    lakeRuntime.afterglowActive = true;
    return true;
  };
  // Deterministic inspection/diagnostic snapshot (no DOM mutation, display-only safe).
  show.getState = () => ({
    active: Boolean(scene && renderer),
    mediaId: scene?.id || null,
    isLake: Boolean(scene?.lakeRegion),
    renderer: renderer ? renderer.kind : "none",
    rafActive: Boolean(raf),
    frameCount,
    fps: Math.round(emaFps),
    bloomActive: lakeRuntime.bloomActive,
    bloomProgress: Number(lakeRuntime.bloomProgress.toFixed(3)),
    hasBloomMask: Boolean(bloomMaskImg && bloomMaskImg.complete && bloomMaskImg.naturalWidth),
    anomalyMode: lakeRuntime.anomalyMode,
    anomalyProgress: Number(field.lake.anomalyProgress.toFixed(3)),
    anomalyPaused: lakeRuntime.anomalyPaused,
    afterglowActive: lakeRuntime.afterglowActive,
    afterglowElapsed: Number(lakeRuntime.afterglowElapsed.toFixed(2)),
    videoHandoffPhase: lakeRuntime.videoHandoffPhase,
    videoHandoff: Number(lakeRuntime.videoHandoff.toFixed(3))
  });
  // Allow automated tests to advance bloom/afterglow clocks deterministically without sleeping 10s.
  show._setClockOffsetForTest = ({ bloomProgress, afterglowElapsed, anomalyProgress } = {}) => {
    const now = performance.now();
    if (typeof bloomProgress === "number" && scene?.lakeRegion?.bloomable) {
      lakeRuntime.bloomActive = bloomProgress < 1;
      lakeRuntime.bloomProgress = clamp(bloomProgress, 0, 1);
      lakeRuntime.bloomStartedAt = now - lakeRuntime.bloomProgress * BLOOM_DURATION_SEC * 1000;
    }
    if (typeof afterglowElapsed === "number" && scene?.lakeRegion?.afterglow) {
      lakeRuntime.afterglowActive = afterglowElapsed < AFTERGLOW_DURATION_SEC + AFTERGLOW_SETTLE_TAIL_SEC;
      lakeRuntime.afterglowElapsed = Math.max(0, afterglowElapsed);
      lakeRuntime.afterglowStartedPerf = now - lakeRuntime.afterglowElapsed * 1000;
    }
    if (typeof anomalyProgress === "number") {
      const p = clamp(anomalyProgress, 0, 1);
      lakeRuntime.anomalyTarget = p;
      lakeRuntime.anomalyDrift = p;
      lakeRuntime.anomalySmooth = p;
    }
  };

  return show;
}
