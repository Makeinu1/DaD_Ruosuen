// タイトル「光苔の星空の下、岩棚の野営」の生きた絵。
// 座標はすべて原画（1672 × 941）のピクセル。外枠に合わせて全体を拡縮する。
// 前景は4人の野営。終幕で使う旧 plate.webp は独立して残す。
import { getPerfProfile } from "../perf-profile.js";
const W = 1672, H = 941, TAU = Math.PI * 2;

// メインテーマ（The Cobblestone Waltz, Seamless Loop）：142.8953秒 = 384拍 = 128小節（3/4）
const MUSIC = { track: "waltz", loop: 142.8953 };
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

// 参照する番号は原画シートの左上から 1〜6。原画の保持時間は秒。
// 1人の動作を最後まで再生し、待機姿勢を経てから次のきっかけを受け取る。
const GESTURES = {
  // 膝下を振る間、少しだけ顔を上げる。腰の浮く深い前傾は使わない。
  swing: { id: "rolan", keys: [[1,.32],[6,.16],[2,.16],[3,.34],[2,.17],[6,.21],[1,.94]] },
  // グロムは視線が先。③④を通って顎を上げ、⑥で口元だけ緩めて戻す。
  watch: { id: "priest", keys: [[2,.32],[3,.15],[4,.21],[5,1.24],[6,1.08],[4,.21],[3,.16],[2,.24]] },
  glance: { id: "priest", keys: [[2,.29],[3,.17],[4,.89],[3,.16],[2,.24]] },
  blink: { id: "oliver", keys: [[6,.15]] },
  study: { id: "oliver", keys: [[2,.46],[3,1.82],[2,.65]] },
  ripple: { id: "farseek", keys: [[3,.19],[5,.14],[3,.26]] },
};
// 竜の出現からの経過秒。曲頭は飛行中。反応を終えた後に野営の仕草を散らす。
const CUES = [
  [3.6,"swing"], [7.4,"watch"], [14,"blink"], [19.5,"ripple"],
  [26,"study"], [35,"swing"], [43,"blink"], [48,"glance"],
  [56,"ripple"], [63,"study"], [73,"blink"], [79,"swing"],
  [89,"glance"], [94,"ripple"], [103,"study"], [112,"blink"],
  [118,"swing"], [127,"ripple"], [134,"glance"],
];

export function campDirector() {
  let previous = null, lastTime = 0, active = null, started = 0;
  const pose = { id:null, cel:1, angle:0 };
  return (now, flight) => {
    // 音楽の同期補正や途中再開で過去の動作を追いかけない。手動発火時も
    // 開始済みの動作はローカルの単調時計で最後まで再生する。
    // 短い描画停止では合図を拾う。音源だけが先へ飛んだ場合と長い休止は除く。
    const delta = flight - previous;
    const slowFrame = delta < 2 && Math.abs(delta - (now - lastTime)) < .1;
    if (!active && previous !== null && delta > 0 && (delta < .5 || slowFrame)) {
      for (const [cue, name] of CUES) {
        if (previous < cue && cue <= flight) {
          active = GESTURES[name];
          started = now;
          break;
        }
      }
    }
    previous = flight;
    lastTime = now;
    pose.id = null;
    pose.angle = 0;
    pose.cel = 1;
    if (!active) return pose;
    const t = now - started;
    let end = 0;
    for (const [cel, hold] of active.keys) {
      end += hold;
      if (t >= end) continue;
      pose.id = active.id;
      pose.cel = cel;
      if (active.id === "rolan") {
        // 膝を軸とする小さな振り子。溜め、前振り、減衰した戻り。
        const u = clamp01(t / 2.3);
        pose.angle = .148 * Math.sin(u * Math.PI) ** 2 * Math.sin(u * TAU * 1.55);
      }
      return pose;
    }
    active = null;
    return pose;
  };
}

const CAST = [
  { id:"priest", x:367, y:302, size:380, shadows:[[544,659,170,27],[516,673,45,10],[674,666,60,11]] },
  { id:"rolan", x:902, y:347, size:254, shadows:[[1039,503,56,7],[1036,503,40,4],[990,502,19,4]] },
  { id:"oliver", x:21, y:500, size:361, shadows:[[197,786,105,24],[298,837,62,12],[99,832,67,13]] },
  { id:"farseek", x:515, y:616, size:235, shadows:[[637,794,113,13]] },
];

// ロランは①の左掌、腰、太腿を固定。奥の脛を岩棚の裏へ回し、手前の膝下だけ別関節で描く。
// 岩の稜線を原画座標から512角のセル座標へ移したマスク。
const FAR_SHIN = "M289 316L325 307L345 308L365 312L366 322L373 327L372 338L359 364L346 389L329 403L318 418L311 421L294 450H281Z";
const NEAR_SHIN = "M370 321Q392 301 418 317L470 502H370Z";

// 仕草の合図と独立した呼吸。BGM同期や竜の呼び出しで位相をリセットしない。
// 変位は512角のセル座標。腰と接地面より下の画素は描き直さない。
function mountBreath(id, ctx, x, y, size, sheet) {
  const slime = id === "farseek", grom = id === "priest";
  const master = document.createElement("canvas");
  master.width = 512;
  master.height = 338;
  master.dataset.breath = id;
  const paint = master.getContext("2d");
  // スライムは大きな気泡を横切らず胴を分ける。オリバは帯から肘の下を通る。
  // グロムは襟と肩だけを上下させ、胸の天秤から下は静止。
  const cut = (grom ? "M0 0H512V143H0Z" : slime
    ? "M0 0H512V302L432 286L361 280L255 278Q219 266 187 261H135L0 306Z"
    : "M0 0H512V282H320L285 301L232 302L180 315H0Z");
  const upper = new Path2D(cut);
  const light = {};
  const k = size / 512;
  const px = slime ? 265 : 223, py = slime ? 280 : 303;
  // 上部を固定した窓の中で動かす。原画を転写するのは切替時のみ。
  const windowLayer = document.createElement("div");
  windowLayer.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:512px;height:338px;transform-origin:0 0;transform:scale(${k});clip-path:path("${cut}");pointer-events:none`;
  master.style.cssText = `display:block;transform-origin:${px}px ${py}px;will-change:transform`;
  windowLayer.appendChild(master);
  ctx.canvas.after(windowLayer);
  let initialized = false;
  return (t, cel, changed, anchor) => {
    if (changed && grom && initialized) {
      // 顔だけを呼吸レイヤー上で差し替える。帳簿・両手・靴の画素は初回から保持。
      const i = cel - 1;
      paint.clearRect(165,0,175,124);
      paint.drawImage(sheet, (i%3)*512+165, Math.floor(i/3)*512, 175,124, 165,0,175,124);
    } else if (changed) {
      initialized = true;
      paint.clearRect(0,0,512,338);
      paint.drawImage(ctx.canvas,0,0);
      ctx.save();
      ctx.translate(0,-1);
      ctx.clip(upper);
      ctx.clearRect(0,0,512,338);
      ctx.restore();
    }
    let dx, dy, angle;
    if (grom) {
      dx = angle = 0;
      dy = -1.4*Math.sin(TAU*t/6.9 + .20*Math.sin(.38*t));
    } else if (slime) {
      // 張りが戻ってから水面が少し遅れて傾く。波が立つ芝居も同じ呼吸を保つ。
      const phase = TAU*t/3.15 + .31*Math.sin(.67*t);
      const lift = Math.sin(phase) - .13*Math.sin(2*phase);
      dy = -5.9*lift;
      angle = .011*Math.sin(phase-.66) + .002*Math.sin(2*phase);
      dx = .22*(dy + 178*angle);
    } else {
      const phase = TAU*t/4.92 + .26*Math.sin(.48*t) + 1.3;
      const amount = cel === 2 || cel === 3 ? .27 : 1;
      dx = 0;
      dy = -1.55*amount*Math.sin(phase);
      angle = -.013*amount*(.81*Math.sin(phase-.48) + .19*Math.sin(.71*t));
    }
    master.style.transform = `translate(${dx.toFixed(3)}px,${dy.toFixed(3)}px) rotate(${angle.toFixed(6)}rad)`;
    if (slime || grom) return;
    // 魔石とレンズの光を、各コマの手元と同じ関節に追従させる。
    const a = Math.cos(angle), b = Math.sin(angle);
    const ox = x + k*px, oy = y + k*py;
    light.x = ox + dx*k + a*(anchor.x-ox) - b*(anchor.y-oy);
    light.y = oy + dy*k + b*(anchor.x-ox) + a*(anchor.y-oy);
    light.lx = ox + dx*k + a*(anchor.lx-ox) - b*(anchor.ly-oy);
    light.ly = oy + dy*k + b*(anchor.lx-ox) + a*(anchor.ly-oy);
    return light;
  };
}

// ①の二本の布を隙間に沿って分離。x=168 より右の結び目・左肩は常に固定。
// 風は上側の布から下側へ、さらに焚き火へ届く。曲や脚のセルと同期させない。
function mountScarf(ctx, sheet) {
  const root = 168, end = 24, step = 12;
  const tails = [false, true].map(lower => {
    const cloth = document.createElement("canvas");
    cloth.width = root;
    cloth.height = 260;
    const cut = cloth.getContext("2d");
    const edge = lower ? 260 : 90;
    cut.clip(new Path2D(`M0 ${edge}H168V166L150 170L128 182L84 194L0 207Z`));
    cut.drawImage(sheet,0,0);
    return cloth;
  });
  return (t, windAge) => {
    ctx.clearRect(end,80,root-end,196);
    ctx.save();
    for (let i = 1; i >= 0; i--) {
      const wind = gust(windAge - .21*i);
      const phase = TAU*(t-.24*i)/3.35 + .32*Math.sin(.89*t);
      let last = 0;
      for (let x = root-step; x >= end; x -= step) {
        // 布の曲がりに沿って波を送る。自由端ほど振幅と遅れを大きくする。
        const u = (root-x)/(root-end);
        const wave = Math.sin(phase - 3.2*u) + .28*Math.sin(3.9*t - 5.1*u - i);
        const y = u*u*((14+3*i+5*wind)*wave - (20+3*i)*wind);
        const slope = (last-y)/step;
        ctx.setTransform(1,slope,0,1,0,y-slope*x);
        ctx.drawImage(tails[i], x,100,step,160, x,100,step,160);
        last = y;
      }
    }
    ctx.restore();
  };
}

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
  const rest = id === "farseek" ? 6 : 1;
  const breathe = (id === "farseek" || id === "oliver" || id === "priest") && mountBreath(id,ctx,x,y,size,sheet);
  const light = {};
  let last = 0, lastAngle = 0;
  const scarf = id === "rolan" && mountScarf(ctx,sheet);
  const leg = id === "rolan" && new Path2D(NEAR_SHIN);
  const body = id === "rolan" && new Path2D("M0 0H512V512H0Z" + FAR_SHIN + "M374 328H472V502H369L369 353Z");
  const draw = (cel, dx=0, dy=0) => {
    const i = cel - 1;
    ctx.drawImage(sheet,(i%3)*512,Math.floor(i/3)*512,512,512,dx,dy,512,512);
  };
  // 動かない部分の描線を残し、必要な範囲だけ原画から差し替える。
  const replace = (clip, cel, dx=0, dy=0) => {
    ctx.save();
    ctx.clip(new Path2D(clip));
    ctx.clearRect(0,0,512,512);
    draw(cel,dx,dy);
    ctx.restore();
  };
  return (pose, t=0, windAge=-99) => {
    const cel = pose.id === id ? pose.cel : rest;
    const angle = pose.id === id ? pose.angle : 0;
    if (scarf && last) scarf(t,windAge);
    if (last === cel && angle === lastAngle) return breathe ? breathe(t,cel,false,light) : light;
    const first = last === 0, changed = cel !== last;
    last = cel;
    lastAngle = angle;
    canvas.dataset.cel = String(cel);
    if (id === "priest") {
      if (first) draw(rest);
    } else if (id === "rolan") {
      // 支点は初回に焼き込む。以降は上部のセルと膝下の小矩形しか更新しない。
      ctx.save();
      if (!first) {
        ctx.beginPath();
        ctx.rect(365,300,111,209);
        ctx.clip();
        ctx.clearRect(365,300,111,209);
      }
      ctx.clip(body,"evenodd");
      draw(1);
      ctx.restore();
      if (first) scarf(t,windAge);
      if (changed && !first) replace("M204 0H325V114H204Z",cel);
      ctx.save();
      ctx.translate(394,316);
      ctx.rotate(angle);
      ctx.translate(-394,-316);
      ctx.clip(leg);
      draw(1);
      ctx.restore();
    } else {
      ctx.clearRect(0,0,512,512);
      const inspecting = id === "oliver" && (cel === 2 || cel === 3);
      // 肩から肘まで動くため、靴底を合わせて上着ごと切り替える。
      if (inspecting) draw(cel,cel === 2 ? 7 : 13);
      else draw(rest);
      if (id === "oliver") {
        if (cel === 6) replace("M271 124L300 121L303 141L274 144Z",6,2,-2);
        const [gx,gy,lx,ly] = cel === 2 ? [412,155,369,161]
          : cel === 3 ? [414,133,377,157] : [405,156,355,180];
        light.x = x + gx*size/512;
        light.y = y + gy*size/512;
        light.lx = x + lx*size/512;
        light.ly = y + ly*size/512;
      }
      if (id === "farseek" && cel !== rest) replace("M0 0H512V319H0Z",cel);
    }
    return breathe ? breathe(t,cel,true,light) : light;
  };
}

// グロムの手前にくる三脚・鍋と、スライムの手前の仮面を背景から一度だけ重ね直す。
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
  // 大小の気泡。液面の動きに遅れて上昇し、縁に届く前に消える。
  ctx.lineWidth = .85;
  ctx.strokeStyle = "#b2e7ff";
  for (let i=0; i<4; i++) {
    const u = (t/(4.3+.57*i) + i*.39) % 1;
    const x = 592 + 23*i + 4*Math.sin(7*u+i) + 1.4*Math.sin(2*t-.9);
    const y = 781 - 89*u - 2.1*Math.sin(TAU*t/3.15-.65)*u;
    const a = Math.sin(Math.PI*u)**1.5, r = 1.7 + (i%3)*.8 + u*.6;
    ctx.globalAlpha = .46*a;
    ctx.beginPath();
    ctx.arc(x,y,r,0,TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    glow(x,y,1.8*r,"#72c9fb",.31*a);
    glow(x-r*.46,y-r*.55,1.6,"#f1fdff",.8*a);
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
  const direct = campDirector();
  const actors = {};
  try {
    await Promise.all([plate, ...sheets].map(el => el.decode()));
    if (sheets.some(el => el.naturalWidth !== 1536 || el.naturalHeight !== 1024)) {
      throw new Error("Unexpected cel sheet dimensions");
    }
    CAST.forEach((actor,i) => {
      actors[actor.id] = mountCel(stage, actor, sheets[i]);
      actors[actor.id]({id:null});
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

    // 身振りは一人ずつ。呼吸と気泡はその間も独立して続く。
    flame({t, breeze, flick});
    const pose = direct(t, flight);
    actors.priest?.(pose,t);
    actors.rolan?.(pose,t,t-gustAt);
    actors.farseek?.(pose,t);
    const gem = actors.oliver?.(pose,t) || { x:314, y:612, lx:286, ly:610 };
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
      const y = 286 + 22 * ft + lift * 0.6 - 10 * Math.sin(Math.PI * ft);   // グロムの頭（y≈314）と輪郭が接しない高さ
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
