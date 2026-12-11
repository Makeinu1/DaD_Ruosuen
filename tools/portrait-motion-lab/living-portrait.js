// living-portrait.js — 透過の立ち絵 1 枚を、そのまま WebGL2 のメッシュ変形で「息づかせる」試作。
// 依存ゼロ。絵は描き直さない。リグ（rigs/*.json）は原画の画素座標で書く。
//
// 顔を歪ませないための約束：
//   rig.keep の楕円の中（顔・頭頂）は「剛体」で動かす。回転と平行移動だけで、拡大・ゆがみは一切かけない。
//   ゆがむ（曲がる）のは耳・スカーフの先など、rig.danglers に書いた揺れ物と、体の呼吸だけ。
//
// 使い方：
//   const lp = await LivingPortrait.create(canvas, 'samples/bell_normal.webp', rig);
//   lp.start();            // requestAnimationFrame で動かす
//   lp.render(1.25);       // 時刻を指定して 1 コマ描く（撮影用。毎回同じ絵になる）
//   lp.talking = true;     // 話している間は、うなずきと耳の揺れを少し大きくする

const TAU = Math.PI * 2;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ellipseDist = (x, y, [cx, cy, rx, ry]) => Math.hypot((x - cx) / rx, (y - cy) / ry);
const rot = (x, y, px, py, a) => { const c = Math.cos(a), s = Math.sin(a), dx = x - px, dy = y - py; return [px + c * dx - s * dy, py + s * dx + c * dy]; };

const VS = `#version 300 es
in vec2 aPos; in vec2 aUV; in vec3 aW;
uniform vec2 uSize; uniform float uPad;
out vec2 vUV; out vec3 vW;
void main(){
  vec2 p = (aPos + uPad) / (uSize + 2.0 * uPad);
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  vUV = aUV; vW = aW;
}`;
const FS = `#version 300 es
precision mediump float;
in vec2 vUV; in vec3 vW; uniform sampler2D uTex; uniform float uDebug; out vec4 o;
void main(){
  vec4 c = texture(uTex, vUV);
  if (uDebug > 0.5) {
    // 赤 = 剛体の顔、緑 = 揺れ物、青 = 頭に付いて動く範囲
    vec3 tint = vec3(vW.z, vW.y, vW.x * (1.0 - vW.z));
    c.rgb = mix(c.rgb, tint * c.a, 0.55 * max(max(tint.r, tint.g), tint.b));
  }
  o = c;
}`;

export class LivingPortrait {
  static async create(canvas, src, rig, opts = {}) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    await img.decode();
    return new LivingPortrait(canvas, img, rig, opts);
  }

  constructor(canvas, img, rig, { pad = 32, dpr = Math.min(2, globalThis.devicePixelRatio || 1) } = {}) {
    this.canvas = canvas; this.img = img; this.rig = rig; this.pad = pad;
    this.talking = false; this.debug = false; this.speed = 1;
    this._talk = 0; this._raf = 0;
    const [W, H] = rig.image;
    this.W = W; this.H = H;
    canvas.width = Math.round((W + 2 * pad) * dpr * (rig.renderScale || 1));
    canvas.height = Math.round((H + 2 * pad) * dpr * (rig.renderScale || 1));
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 が使えません');
    this.gl = gl;
    this._initGL();
    this._buildMesh();
  }

  _initGL() {
    const gl = this.gl;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.prog = p;
    this.u = { size: gl.getUniformLocation(p, 'uSize'), pad: gl.getUniformLocation(p, 'uPad'), tex: gl.getUniformLocation(p, 'uTex'), debug: gl.getUniformLocation(p, 'uDebug') };
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  // 格子の各点に「どの部位にどれだけ付いて動くか」の重みを一度だけ計算する
  _buildMesh() {
    const { W, H, rig, gl } = this;
    const [gx, gy] = rig.grid || [64, 80];
    const n = (gx + 1) * (gy + 1);
    const rest = new Float32Array(n * 2), uv = new Float32Array(n * 2), wts = new Float32Array(n * 3);
    const dang = (rig.danglers || []).map(() => new Float32Array(n));
    const head = rig.head, keep = rig.keep || [], pins = rig.pins || [];
    for (let j = 0, k = 0; j <= gy; j++) for (let i = 0; i <= gx; i++, k++) {
      const x = (i / gx) * W, y = (j / gy) * H;
      rest[k * 2] = x; rest[k * 2 + 1] = y; uv[k * 2] = i / gx; uv[k * 2 + 1] = j / gy;
      // 剛体の芯（顔）。境界のすぐ外まで 1 にして、顔の線に変形が掛からないようにする
      let core = 0;
      for (const e of keep) core = Math.max(core, 1 - sstep(1.0, 1.12, ellipseDist(x, y, e)));
      // 頭（耳の付け根・首まわりへなめらかに減る）
      let wh = core;
      for (const e of head.ellipses) wh = Math.max(wh, 1 - sstep(1, 1 + head.feather / Math.min(e[2], e[3]), ellipseDist(x, y, e)));
      // 体に留める範囲（時計など）。頭にも揺れ物にも付けない
      let pin = 0;
      for (const e of pins) pin = Math.max(pin, 1 - sstep(1.0, 1.2, ellipseDist(x, y, e)));
      let we = 0;
      (rig.danglers || []).forEach((d, di) => {
        const [rx, ry] = d.root, [tx, ty] = d.tip;
        const vx = tx - rx, vy = ty - ry, L2 = vx * vx + vy * vy;
        const s = ((x - rx) * vx + (y - ry) * vy) / L2;
        const sc = Math.min(1, Math.max(0, s));
        const dist = Math.hypot(x - (rx + vx * sc), y - (ry + vy * sc));
        const r = d.radius * (1 + (d.taper || 0) * (1 - sc));
        const inside = 1 - sstep(r * 0.8, r * 1.25, dist);
        const along = sstep(0, d.stiffRoot ?? 0.3, s);   // 付け根は動かさず、先ほど大きく曲がる
        const w = inside * along * (1 - core) * (1 - pin);
        dang[di][k] = w;
        we = Math.max(we, w);
        if (d.attach === 'head') wh = Math.max(wh, inside * (1 - sstep(1, 1.6, s)));
      });
      wh *= 1 - pin * (1 - core);
      wts[k * 3] = wh; wts[k * 3 + 1] = we; wts[k * 3 + 2] = core;
    }
    const idx = new Uint32Array(gx * gy * 6);
    for (let j = 0, t = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
      const a = j * (gx + 1) + i, b = a + 1, c = a + gx + 1, d = c + 1;
      idx.set([a, b, c, b, d, c], t); t += 6;
    }
    this.rest = rest; this.dang = dang; this.wts = wts; this.pos = new Float32Array(n * 2); this.count = idx.length;
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (data, loc, size, usage = gl.STATIC_DRAW) => {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      const l = gl.getAttribLocation(this.prog, loc); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return b;
    };
    this.posBuf = buf(this.pos, 'aPos', 2, gl.DYNAMIC_DRAW);
    buf(uv, 'aUV', 2); buf(wts, 'aW', 3);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    this.vao = vao;
  }

  // 時刻 t（秒）の姿勢。乱数を使わないので、同じ t なら必ず同じ絵になる
  pose(t) {
    const r = this.rig, talk = this._talk;
    const b = r.breath, h = r.head;
    const ph = TAU * t / b.periodSec;
    const breath = (1 - Math.cos(ph)) / 2;                       // 0..1 吸う→吐く
    const sway = Math.sin(TAU * t / (b.swayPeriodSec || 7.3)) * (b.swayDeg || 0) * Math.PI / 180;
    const nod = Math.sin(TAU * t / (h.talkPeriodSec || 0.9)) * talk;  // 話している間の小さなうなずき
    const headRot = (Math.sin(TAU * t / h.periodSec + 0.6) * h.rotDeg + nod * (h.talkRotDeg || 0)) * Math.PI / 180;
    const bob = Math.sin(ph - 0.5) * h.bobPx + Math.max(0, nod) * (h.talkBobPx || 0);
    return { breath, sway, headRot, bob, t, talk };
  }

  _deform(t) {
    const { rig, rest, pos, wts, dang } = this;
    const P = this.pose(t), b = rig.breath, h = rig.head;
    const [bx, by] = b.base;
    const sx = 1 + b.scaleX * P.breath, sy = 1 + b.scaleY * P.breath;
    const B = (x, y) => rot(bx + (x - bx) * sx, by + (y - by) * sy, bx, by, P.sway);
    // 頭は剛体：首の点が体と一緒に動いた分だけ平行移動し、首の点まわりに回るだけ（拡大しない）
    const [hx, hy] = h.pivot, [nx, ny] = B(hx, hy);
    const hr = P.headRot + P.sway;
    const Hd = (x, y) => { const [rx, ry] = rot(x, y, hx, hy, hr); return [rx + nx - hx, ry + ny - hy + P.bob]; };
    const angles = (rig.danglers || []).map((d) => {
      const lag = d.lagSec || 0, amp = d.ampDeg * (1 + P.talk * (d.talkGain || 0));
      // 頭の回りに遅れてついてくる（慣性）＋ 自分の周期のゆらぎ
      const follow = -(Math.sin(TAU * (t - lag) / h.periodSec + 0.6) * h.rotDeg) * (d.follow || 0);
      return (Math.sin(TAU * (t - lag) / (d.periodSec || b.periodSec) + (d.phase || 0)) * amp + follow) * Math.PI / 180;
    });
    const n = rest.length / 2;
    for (let k = 0; k < n; k++) {
      const x = rest[k * 2], y = rest[k * 2 + 1];
      const wh = wts[k * 3];
      let [px, py] = B(x, y);
      if (wh > 0) { const [qx, qy] = Hd(x, y); px += (qx - px) * wh; py += (qy - py) * wh; }
      for (let di = 0; di < angles.length; di++) {
        const w = dang[di][k];
        if (w <= 0) continue;
        const d = rig.danglers[di];
        const [rx, ry] = rot(x, y, d.root[0], d.root[1], angles[di] * Math.pow(w, d.bend || 1.2));
        const [qx, qy] = d.attach === 'head' ? Hd(rx, ry) : B(rx, ry);
        px += (qx - px) * Math.min(1, w * 1.0); py += (qy - py) * Math.min(1, w * 1.0);
      }
      pos[k * 2] = px; pos[k * 2 + 1] = py;
    }
  }

  render(t) {
    const target = this.talking ? 1 : 0;
    this._talk += (target - this._talk) * 0.08;
    this._deform(t);
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pos);
    gl.uniform2f(this.u.size, this.W, this.H); gl.uniform1f(this.u.pad, this.pad);
    gl.uniform1i(this.u.tex, 0); gl.uniform1f(this.u.debug, this.debug ? 1 : 0);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
  }

  // 顔（keep の中）の点が、剛体変換からどれだけずれたかの最大値（画素）。0 なら顔は一切ゆがんでいない
  faceDistortion(t) {
    this._deform(t);
    const { rest, pos, wts } = this;
    const idx = []; for (let k = 0; k < rest.length / 2; k++) if (wts[k * 3 + 2] >= 0.999) idx.push(k);
    if (idx.length < 2) return 0;
    // 2 点から回転と平行移動を求め、残りの点との差を測る
    const a = idx[0], b = idx[idx.length - 1];
    const ang = Math.atan2(pos[b * 2 + 1] - pos[a * 2 + 1], pos[b * 2] - pos[a * 2]) - Math.atan2(rest[b * 2 + 1] - rest[a * 2 + 1], rest[b * 2] - rest[a * 2]);
    let worst = 0;
    for (const k of idx) {
      const [rx, ry] = rot(rest[k * 2], rest[k * 2 + 1], rest[a * 2], rest[a * 2 + 1], ang);
      const ex = rx - rest[a * 2] + pos[a * 2], ey = ry - rest[a * 2 + 1] + pos[a * 2 + 1];
      worst = Math.max(worst, Math.hypot(ex - pos[k * 2], ey - pos[k * 2 + 1]));
    }
    return worst;
  }

  start() {
    if (this._raf) return;
    const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { this.render(0); return; }                     // 動きを減らす設定では静止画のまま
    let t = 0, last = performance.now();
    const loop = (now) => { t += Math.min(0.1, (now - last) / 1000) * this.speed; last = now; this.render(t); this._raf = requestAnimationFrame(loop); };
    this._raf = requestAnimationFrame(loop);
  }

  stop() { cancelAnimationFrame(this._raf); this._raf = 0; }
}
