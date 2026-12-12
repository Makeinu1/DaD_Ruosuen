// Coordinates follow the r01 paintings on a 1000 × 562.5 drawing surface.
// Only local patches are shaded. The native-resolution painting remains visible underneath.
const WIDTH = 1000;
const HEIGHT = 562.5;
const TAU = Math.PI * 2;
const wave = Math.sin;
const LIGHT = 0, AIR = 1, RAY = 2, INK = 3, HEAT = 4, WATER = 5;
const amber = "#e3ac69", daylight = "#d9dcd3", air = "#a4b6bd";
const lamp = "#ccdfe2", moss = "#83afa4", dust = "#baa98d";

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
  },
  "E01-ST-008"(ctx, t) {
    wash(ctx, amber, 80, 289, 170 + 27 * ctx.light, 151 + 11 * ctx.light, 0.065 + 0.16 * ctx.light, -0.43);
    wash(ctx, "#333337", 805, 273, 113, 109, 0.063 - 0.020 * ctx.light, 0, INK);
    const p = (t / 27) % 1;
    wash(ctx, air, 607 - 49 * p, 315 + 48 * p, 52 + 16 * p, 8, 0.029 * wave(Math.PI * p), -0.2, AIR);
  },
  "E01-ST-017"(ctx, t) {
    wash(ctx, amber, 215, 129, 35, 39, 0.05 + 0.016 * ctx.light);
    drift(ctx, t, { x: 219, y: 153, width: 162, height: 112, dx: 8, dy: 13, count: 3, period: 43, color: dust, alpha: 0.28 });
  }
};

// Tier 3 (010–015): register only regions visible in an approved painting.
// moon / water each take [x, y, radiusX, radiusY]. Leave unlit comparison areas unset.
const lakeRegions = {};
function painterFor(mediaId) {
  const regions = lakeRegions[mediaId];
  if (!regions) return paintings[mediaId];
  return (ctx, t) => {
    if (regions.moon && mediaId !== "E01-ST-012") wash(ctx, daylight, ...regions.moon, 0.031 + 0.006 * ctx.wind, 0, RAY);
    if (regions.water) wash(ctx, air, ...regions.water, 0.25, 0, WATER);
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
uniform vec2 texel, horizon;
uniform vec3 cause; // elapsed seconds, wind, local light intensity
out vec4 frag;
void main() {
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
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
  const stride = 11;
  const instances = new Float32Array(stride * 64);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, instances.byteLength, gl.DYNAMIC_DRAW);
  for (const [index, size, offset] of [[0,4,0], [1,4,4], [2,3,8]]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(index, 1);
  }
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let count = 0, sourceUrl = "";
  return {
    canvas,
    load(image) {
      if (sourceUrl === image.src) return true;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      if (gl.getError() !== gl.NO_ERROR) return false;
      gl.uniform2f(texel, 1 / image.naturalWidth, 1 / image.naturalHeight);
      sourceUrl = image.src;
      return true;
    },
    begin(field) {
      count = 0;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(cause, field.time, field.wind, field.light);
      gl.uniform2fv(horizon, field.horizon);
    },
    stamp(kind, color, x, y, rx, ry, alpha, angle) {
      const i = count++ * stride;
      instances.set([x, y, rx, ry, ...rgb(color), alpha, Math.cos(angle), Math.sin(angle), kind], i);
    },
    end() {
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
      const shade = pen.createRadialGradient(32,32,0,32,32,32);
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
    end() {}
  };
}

const horizons = {
  "001": [0.67,0.49], "002": [0.77,0.50], "019": [0.61,0.46], "021": [0.79,0.73],
  "003": [0.51,0.59], "023": [0.65,0.52], "004": [0.42,0.47], "005": [0.48,0.40],
  "006": [0.30,0.50], "008": [0.64,0.50], "017": [0.47,0.43]
};

export function createLivingBackground(frame, plane, gpuCanvas, fallbackCanvas) {
  let gpu, fallback, renderer, scene = null, raf = 0, started = 0;
  const field = {
    time: 0, wind: 0, light: 0, horizon: [0.5, 0.5],
    depth(x, y) {
      return Math.max(0, 1 - 1.55 * Math.abs(y / HEIGHT - this.horizon[1]) - 0.78 * Math.abs(x / WIDTH - this.horizon[0]));
    }
  };

  function resize() {
    if (!renderer || !scene) return;
    const maxWidth = renderer === gpu ? scene.image.naturalWidth : WIDTH;
    const width = Math.max(1, Math.min(maxWidth, Math.round(frame.clientWidth * devicePixelRatio)));
    const height = Math.max(1, Math.round(width * scene.image.naturalHeight / scene.image.naturalWidth));
    renderer.canvas.width = width;
    renderer.canvas.height = height;
  }
  function draw(now) {
    if(document.getElementById("e01Stage")?.hidden===false){raf=requestAnimationFrame(draw);return}
    const t = Math.max(0, now - started) * 0.001 * scene.tempo;
    field.wind = noise(scene.seed, t * 0.22);
    field.light = 0.5 + 0.16 * field.wind + 0.22 * noise(scene.seed, t * 2.9) + 0.11 * noise(scene.seed, t * 5.1);
    field.time = t + (1 + field.wind) * 0.22 + (scene.seed % 7);
    renderer.begin(field);
    scene.paint(field, field.time);
    renderer.end();
    raf = requestAnimationFrame(draw);
  }
  function selectRenderer(entering = false) {
    cancelAnimationFrame(raf);
    gpuCanvas.hidden = fallbackCanvas.hidden = true;
    renderer = null;
    if (!scene) return;
    if (gpu === undefined) gpu = webglRenderer(gpuCanvas);
    if (gpu && gpu.load(scene.image)) renderer = gpu;
    else {
      fallback ??= canvasRenderer(fallbackCanvas);
      if (!fallback) return;
      renderer = fallback;
      renderer.load(scene.image);
    }
    field.stamp = renderer.stamp;
    resize();
    renderer.canvas.hidden = false;
    if (entering && renderer.canvas.animate) {
      renderer.canvas.getAnimations?.().forEach(animation => animation.cancel());
      renderer.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease" });
    }
    draw(performance.now());
  }
  gpuCanvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    gpu = null;
    selectRenderer();
  });
  gpuCanvas.addEventListener("webglcontextrestored", () => {
    gpu = undefined;
    selectRenderer();
  });
  window.addEventListener("resize", resize);

  return function show(mediaId, enabled, image, entering = false) {
    const paint = enabled && image && painterFor(mediaId);
    if (paint && scene?.id === mediaId && scene.image === image) return;
    if (!paint && !scene) return;
    delete plane.dataset.camera;
    scene = null;
    if (paint) {
      const suffix = mediaId.slice(-3);
      const fixedPair = suffix === "012" || suffix === "013";
      scene = { id: mediaId, image, paint, seed: fixedPair ? 12 : Number(suffix), tempo: suffix === "006" ? 0.45 : 1 };
      field.horizon = horizons[suffix] || [0.5,0.5];
      started = fixedPair ? 0 : performance.now();
      if (suffix === "003") plane.dataset.camera = "lift";
      if (suffix === "023" && entering) plane.dataset.camera = "release";
    }
    selectRenderer(entering);
  };
}
