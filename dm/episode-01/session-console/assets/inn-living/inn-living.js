// 宿「モグラの寝床」の生きた絵（オープニングのキュー2〜10）。
// 座標はすべて原画（1672 × 941）のピクセル。外枠に合わせて全体を拡縮する。
// 部品の位置は parts.json（inn-work/build_parts.sh が書き出す）。
// 動きの層（LIVING_SCENES_DRAFT.md「002」、12/10 合意）
//   ①光：暖炉のゆらぎと部屋への照り返し、帳場の手燭、ランタンの油の火、鍋の湯気。理由のない揺れは置かない。
//   ②物語る（20〜60秒に1つ、順番に）：タッカーが掲示板を片付ける／薪が崩れて火の粉／トータルが船を漕ぐ／客の卓のしぐさ
//   ③応える：キュー6 最後の紙票と懐中時計。キュー7 足音→タッカーの耳→扉が開く→冷気と客の反応→ベルの影で一瞬止める→切り替え。
const W = 1672, H = 941, TAU = Math.PI * 2;

const FIRE = { x: 835, y: 487 };
const CANDLE = { x: 129, y: 398 };
const LANTERNS = [{ x: 700, y: 151 }, { x: 1113, y: 234 }, { x: 596, y: 284 }];   // 吊りランタンの火（ガラスの中）
const POT = { x: 832, y: 418 };                  // 鍋の口（湯気の出どころ）
const GEAR = { x: 318.3, y: 168.3 };              // 掲示板の上の歯車の軸
const DOOR = { x0: 1478, x1: 1598, y0: 250, y1: 722 };   // 開いた右の扉板の開口部
// キューの初めに掲示板に残っている紙票の数（キュー6の終わりに0）。外す順は REMOVE_ORDER。
const SLIPS_AT_CUE = { 2: 13, 3: 10, 4: 7, 5: 4, 6: 1 };
const REMOVE_ORDER = ["s10", "s13", "s1", "s6", "s11", "s8", "s4", "s12", "s2", "s7", "s5", "s9", "s3"];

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
const lerp = (a, b, k) => a + (b - a) * k;

export async function mountInnLiving(host, base = "/assets/inn-living") {
  const stage = document.createElement("div");
  stage.className = "inn-stage";
  stage.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;overflow:hidden;transition:filter 0.6s ease;`;
  host.appendChild(stage);

  const img = (src, css = "") => {
    const el = new Image();
    el.src = `${base}/${src}`;
    el.decoding = "async";
    el.draggable = false;
    el.style.cssText = `position:absolute;pointer-events:none;${css}`;
    stage.appendChild(el);
    return el;
  };

  let parts = {};
  try { parts = await (await fetch(`${base}/parts.json`)).json(); } catch { /* 部品なしでも背景は出す */ }

  img("plate.webp", `left:0;top:0;width:${W}px;height:${H}px;`);
  // 切り替える部品。opacity を毎フレーム目標へ寄せる（k＝寄せる速さ）。
  const layers = {};
  const add = (name, z = "") => {
    const p = parts[name];
    if (!p) return null;
    const el = img(`${name}.webp`, `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;opacity:0;${z}`);
    layers[name] = { el, cur: 0, to: 0, k: 6 };
    return layers[name];
  };
  // 空の掲示板の上に、紙票を1枚ずつ。
  const slips = {};
  if (parts.board) { const b = add("board"); b.cur = b.to = 1; b.el.style.opacity = "1"; }
  for (const s of parts.slips || []) {
    const el = img(`slip_${s.id}.webp`, `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;transform-origin:50% 8%;`);
    slips[s.id] = { el, on: 1, cur: 1 };
  }
  // 掲示板の上の歯車：歯車を消した板（gearbed）を敷き、その上で歯車（gear）を回す
  if (parts.gearbed) { const b = add("gearbed"); b.cur = b.to = 1; b.el.style.opacity = "1"; }
  const gear = parts.gear ? add("gear") : null;
  if (gear) {
    gear.cur = gear.to = 1; gear.el.style.opacity = "1";
    // 影と厚みは回さない：外側の箱に影を付け、中の歯車だけを回す（影はいつも左下＝光は右上の手燭と暖炉から）
    const p = parts.gear, box = document.createElement("div");
    box.style.cssText = `position:absolute;left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;pointer-events:none;filter:drop-shadow(-2px 3px 0 rgba(70,32,14,0.85)) drop-shadow(-3px 5px 4px rgba(20,10,5,0.55));`;
    stage.insertBefore(box, gear.el); box.appendChild(gear.el);
    gear.el.style.left = "0px"; gear.el.style.top = "0px";
    gear.el.style.transformOrigin = `${GEAR.x - p.x}px ${GEAR.y - p.y}px`;
  }
  // 客：ふだんのしぐさ（s1・s8）と、扉を見る（s2）
  for (const n of ["chatL", "chatTalk", "chatLean", "chatR"]) add(n);
  for (const n of ["left1", "left2", "tortle1", "tortle2", "right1", "right2", "door", "bellsil"]) add(n);
  for (const n of ["tuckerT0", "tuckerT1", "tuckerT2", "tuckerT3", "tuckerT5"]) add(n);

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;`;
  stage.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  function fit() {
    const r = host.getBoundingClientRect();
    const s = Math.max(r.width / W, r.height / H);
    stage.style.transform = `translate(${(r.width - W * s) / 2}px,${(r.height - H * s) / 2}px) scale(${s})`;
  }
  const ro = new ResizeObserver(fit); ro.observe(host); fit();

  // ── 状態
  const t0 = performance.now();
  let clockT = 0, lastNow = t0, freezeUntil = 0;   // ヒットストップ中は時間を止める
  let cue = 2;
  let tucker = "tuckerT0";        // 今の姿勢（null＝いない）
  const mob = { left: 0, tortle: 0, right: 0 };   // 0 ふだん／1 しぐさ／2 扉を見る
  const ev = { busy: null, start: 0, next: 14, log: -99, slip: null };
  let door = null;                // キュー7の流れの開始時刻
  let onCut = null;
  const sparks = [];

  const setLayer = (name, to, k = 6) => { const l = layers[name]; if (l) { l.to = to; l.k = k; } };
  const snap = () => {
    for (const l of Object.values(layers)) { l.cur = l.to; l.el.style.opacity = l.cur.toFixed(3); }
    for (const s of Object.values(slips)) { s.cur = s.on; s.el.style.opacity = s.on ? "1" : "0"; }
  };
  function setTucker(name, k = 9) {
    tucker = name;
    for (const n of ["tuckerT0", "tuckerT1", "tuckerT2", "tuckerT3", "tuckerT5"]) setLayer(n, n === name ? 1 : 0, k);
  }
  function setMob(group, state, k = 5) {
    mob[group] = state;
    setLayer(`${group}1`, state === 1 ? 1 : 0, k);
    setLayer(`${group}2`, state === 2 ? 1 : 0, k);
  }
  const slipsLeft = () => REMOVE_ORDER.filter(id => slips[id]?.on);
  function setSlipCount(n) {
    REMOVE_ORDER.forEach((id, i) => { if (slips[id]) slips[id].on = i >= REMOVE_ORDER.length - n ? 1 : 0; });
  }
  // REMOVE_ORDER の後ろから n 枚を残す、という意味にそろえる（外すのは前から）
  setSlipCount(13);

  // ── 客のしぐさ（寝床の空気）：一度に1卓・1人だけ。2つの姿勢の切り替えで、動く時間より止まる時間を長く。
  //   同じしぐさは続けない。間は 3〜8 秒の不規則。扉の流れの間と、物語の出来事の間は休む。
  const AMB = [
    { layers: ["left1"], dur: 3.4 },                  // 猫人が杯を口へ
    { layers: ["right1"], dur: 2.8, bob: "right1" },  // ハーフオークが笑う（肩が揺れる）
    { layers: ["chatL"], dur: 3.0 },                  // 左端の客が飲む
    { layers: ["chatTalk"], dur: 4.6 },               // 男が猫人に話しかけ、猫人が耳を向ける
    { layers: ["chatLean"], dur: 4.0 },               // 暖炉側の客が身を乗り出す
    { layers: ["chatR"], dur: 4.2 },                  // ノームがひげをなで、ハーフオークが聞き入る
  ].filter(a => a.layers.every(n => layers[n]));
  const amb = { cur: null, start: 0, next: 4, last: -1 };
  function ambStop(k = 7) { if (amb.cur) for (const n of amb.cur.layers) setLayer(n, 0, k); amb.cur = null; }
  function runAmbient(t, dt) {
    // 扉の流れ（開いてから客が戻りきるまで）の間は休む。会話のキュー8〜10では、ぼけた奥でまた動く。
    const doorOn = door !== null && t - door < DOOR_T.back[2] + 1.5;
    const quiet = cue < 2 || doorOn || !AMB.length;
    if (amb.cur) {
      const u = t - amb.start;
      if (u > amb.cur.dur || doorOn) { const was = amb.cur; ambStop(doorOn ? 20 : 7); if (was.bob) layers[was.bob].el.style.transform = ""; amb.next = t + 3 + 5 * (0.5 + 0.5 * noise(81, t)); }
      else if (amb.cur.bob && u > 0.3 && u < 1.9) layers[amb.cur.bob].el.style.transform = `translateY(${(-1.2 * Math.abs(Math.sin(TAU * 2.6 * u))).toFixed(2)}px)`;
      else if (amb.cur.bob) layers[amb.cur.bob].el.style.transform = "";
      return;
    }
    if (quiet || ev.busy || t < amb.next) return;
    let i = Math.floor((0.5 + 0.5 * noise(83, t * 1.7)) * AMB.length) % AMB.length;
    if (i === amb.last) i = (i + 1) % AMB.length;
    amb.last = i; amb.cur = AMB[i]; amb.start = t;
    for (const n of amb.cur.layers) setLayer(n, 1, 9);   // 溶かさず、ほぼ切り替える（約0.3秒）
  }

  // ── ②物語るの予定表：1つずつ、20〜60秒おき。
  function startEvent(kind, t) {
    ev.busy = kind; ev.start = t;
    if (kind === "take") {
      const left = slipsLeft();
      const floor = SLIPS_AT_CUE[cue + 1] ?? 0;
      if (left.length <= Math.max(1, floor)) { ev.busy = null; return false; }
      ev.slip = left[0];
    }
    if (kind === "log") ev.log = t;
    return true;
  }
  function runEvents(t) {
    const quiet = cue < 2 || cue > 6 || door !== null;
    if (!ev.busy && !quiet && t >= ev.next) {
      const pool = ["take", "take", "log", "doze"];
      const kind = pool[Math.floor((0.5 + 0.5 * noise(17, t)) * pool.length) % pool.length];
      if (startEvent(kind, t) === false) startEvent("log", t);
      ev.next = t + 20 + 40 * (0.5 + 0.5 * noise(23, t * 1.3));
    }
    const u = t - ev.start;
    switch (ev.busy) {
      case "take":   // 手を伸ばして紙票を外し（0.4秒）、手元で読み（3秒）、また次へ手を伸ばす
        if (u > 0.25 && slips[ev.slip]?.on) { slips[ev.slip].on = 0; setTucker("tuckerT1", 7); }
        if (u > 3.6 && tucker === "tuckerT1") setTucker("tuckerT0", 4);
        if (u > 4.6) ev.busy = null;
        break;
      case "log":    // 薪が崩れる：火の粉と、部屋が一瞬明るく
        if (u < 0.05 && !sparks.length) for (let i = 0; i < 9; i++) sparks.push({ born: t + i * 0.03, x: FIRE.x - 20 + 40 * (0.5 + 0.5 * noise(300 + i, t)), vx: 18 * noise(400 + i, t), vy: -(70 + 60 * (0.5 + 0.5 * noise(500 + i, t))), life: 0.55 + 0.4 * (0.5 + 0.5 * noise(600 + i, t)) });
        if (u > 2) ev.busy = null;
        break;
      case "doze":   // トータルが船を漕ぐ：ゆっくり沈み、はっと戻る
        if (u < 2.6) setLayer("tortle1", ease(clamp01(u / 2.2)), 3);
        else setLayer("tortle1", 0, 14);
        if (u > 3.4) ev.busy = null;
        break;
    }
  }

  // ── キュー7：扉が開く流れ（秒）。予兆→開く→反応→ヒットストップ→切り替え→閉じる→日常に戻る。
  const DOOR_T = { ear: 0.15, open: 0.7, react: 0.82, tortle: 0.9, hit: 0.95, cut: 1.3, close: 3.2, back: [4.4, 5.3, 7.0] };
  function runDoor(t) {
    if (door === null) return { draft: 0, wedge: 0 };
    const u = t - door;
    if (u >= DOOR_T.ear && tucker === "tuckerT3") setTucker("tuckerT5", 10);   // 耳が先に扉へ
    if (u >= DOOR_T.open && u < DOOR_T.close) { setLayer("door", 1, 30); if (u < DOOR_T.cut) setLayer("bellsil", 1, 30); }
    if (u >= DOOR_T.hit && u < DOOR_T.hit + 0.02 && freezeUntil < t) freezeUntil = t + 0.3;   // 影で0.3秒止める
    if (u >= DOOR_T.react) { if (mob.left !== 2 && u < DOOR_T.back[0]) setMob("left", 2, 14); if (mob.right !== 2 && u < DOOR_T.back[1]) setMob("right", 2, 14); }
    if (u >= DOOR_T.tortle && u < DOOR_T.back[2] && mob.tortle !== 2) setMob("tortle", 2, 16);
    if (u >= DOOR_T.cut && onCut) { const f = onCut; onCut = null; setLayer("bellsil", 0, 20); setTucker(null, 8); f(); }
    if (u >= DOOR_T.close) setLayer("door", 0, 5);
    if (u >= DOOR_T.back[0] && mob.left === 2) setMob("left", 0, 3);
    if (u >= DOOR_T.back[1] && mob.right === 2) setMob("right", 0, 3);
    if (u >= DOOR_T.back[2] && mob.tortle === 2) setMob("tortle", 0, 1.5);
    // 冷気：開いた瞬間に強く、閉じると2秒で収まる
    const draft = u < DOOR_T.open ? 0 : u < DOOR_T.close ? ease(clamp01((u - DOOR_T.open) / 0.25)) * (0.85 + 0.15 * noise(71, t * 3)) : ease(clamp01(1 - (u - DOOR_T.close) / 2));
    const wedge = u < DOOR_T.open ? 0 : u < DOOR_T.close ? ease(clamp01((u - DOOR_T.open) / 0.3)) : ease(clamp01(1 - (u - DOOR_T.close) / 0.45));
    return { draft, wedge };
  }

  let raf = 0, alive = true;
  function frame(now) {
    if (!alive) return;
    const real = (now - t0) / 1000;
    const dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
    if (real >= freezeUntil) clockT += dt;            // ヒットストップ中は絵の時間を止める
    const t = clockT;

    runEvents(t);
    runAmbient(t, dt);
    const { draft, wedge } = runDoor(t);
    // 歯車：チクタク掲示板。約3秒ごとに歯を少し送る（ゆっくり進み、わずかに行き過ぎて戻る）。冷気には関係しない。
    if (gear) {
      const P = 3.1, n = Math.floor(t / P), u = (t - n * P) / 0.45;
      const k = u >= 1 ? 1 : 1 - Math.pow(1 - u, 3) + 0.08 * Math.sin(Math.PI * u);
      gear.el.style.transform = `rotate(${(3 * (n + k)).toFixed(2)}deg)`;
    }

    // 部品の不透明度を目標へ寄せる
    for (const l of Object.values(layers)) {
      if (Math.abs(l.to - l.cur) < 0.002) { if (l.cur !== l.to) { l.cur = l.to; l.el.style.opacity = l.cur.toFixed(3); } continue; }
      l.cur = lerp(l.cur, l.to, 1 - Math.exp(-l.k * dt));
      l.el.style.opacity = l.cur.toFixed(3);
    }
    for (const s of Object.values(slips)) {
      if (s.cur === s.on) continue;
      s.cur = s.on ? Math.min(1, s.cur + dt * 6) : Math.max(0, s.cur - dt * 9);
      s.el.style.opacity = s.cur.toFixed(3);
    }

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    // ── 暖炉：2つの周波数の連続ノイズ。冷気で沈み、薪が崩れると一瞬強まる。照り返しも同じ値で。
    const flare = Math.exp(-Math.max(0, t - ev.log) * 2.2) * (t >= ev.log ? 1 : 0);
    const flick = (0.5 + 0.3 * noise(11, t * 2.7) + 0.2 * noise(29, t * 6.9)) * (1 - 0.45 * draft) + 0.55 * flare;
    const lean = -18 * draft;                       // 冷気は右の扉から：炎は左へ傾く
    let g = ctx.createRadialGradient(FIRE.x + lean, FIRE.y, 6, FIRE.x, FIRE.y, 760);
    g.addColorStop(0, `rgba(255,150,70,${0.10 + 0.09 * flick})`);
    g.addColorStop(0.25, `rgba(220,110,45,${0.035 + 0.04 * flick})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createRadialGradient(FIRE.x + lean, FIRE.y + 4, 2, FIRE.x + lean * 0.6, FIRE.y, 70);
    g.addColorStop(0, `rgba(255,215,140,${0.18 + 0.28 * flick})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(FIRE.x - 90, FIRE.y - 90, 180, 180);

    // ── 手燭：暖炉とは別の、遅いリズム。冷気で一度大きく揺らぐ。掲示板を2番目に明るく保つ。
    const cfl = 0.6 + 0.25 * noise(41, t * 1.3) + 0.15 * noise(43, t * 4.1) - 0.35 * draft * (0.5 + 0.5 * Math.sin(TAU * t * 5));
    g = ctx.createRadialGradient(CANDLE.x, CANDLE.y, 2, CANDLE.x + 60, CANDLE.y - 20, 300);
    g.addColorStop(0, `rgba(255,190,110,${0.10 + 0.10 * cfl})`);
    g.addColorStop(0.4, `rgba(230,140,60,${0.025 + 0.03 * cfl})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 100, 560, 600);

    // ── ランタン：油の火の明滅。ガラスの中の芯と、まわりの梁・天井への光だまり。ときどき火が細く沈んで戻る。形は揺らさない。
    LANTERNS.forEach((p, i) => {
      const dip = Math.max(0, noise(90 + i, t * 0.35) - 0.55) * 1.6;            // 数秒に一度の、火の沈み
      const f = clamp01(0.55 + 0.25 * noise(60 + i, t * 2.3) + 0.2 * noise(70 + i, t * 7.1) - dip - 0.35 * draft);
      g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 16);
      g.addColorStop(0, `rgba(255,220,150,${0.12 + 0.30 * f})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(p.x - 16, p.y - 16, 32, 32);
      g = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y + 10, 170);
      g.addColorStop(0, `rgba(255,170,80,${0.03 + 0.08 * f})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(p.x - 170, p.y - 170, 340, 340);
    });

    // ── 火の粉：薪が崩れたとき。1秒以内に消える（漂わせない）。
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i], a = t - s.born;
      if (a < 0) continue;
      if (a > s.life) { sparks.splice(i, 1); continue; }
      const x = s.x + s.vx * a, y = FIRE.y - 6 + s.vy * a + 40 * a * a;
      const k = 1 - a / s.life;
      g = ctx.createRadialGradient(x, y, 0, x, y, 3.2);
      g.addColorStop(0, `rgba(255,200,110,${0.85 * k})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(x - 4, y - 4, 8, 8);
    }

    // ── 冬の青い光の楔：開いた扉から、手前の床へ。
    if (wedge > 0.002) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(DOOR.x0, DOOR.y1); ctx.lineTo(DOOR.x1, DOOR.y1);
      ctx.lineTo(1520, H); ctx.lineTo(1000, H); ctx.closePath();
      g = ctx.createLinearGradient(0, DOOR.y1, 0, H);
      g.addColorStop(0, `rgba(120,160,235,${0.30 * wedge})`);
      g.addColorStop(1, `rgba(90,120,200,${0.06 * wedge})`);
      ctx.fillStyle = g; ctx.filter = "blur(6px)"; ctx.fill();
      ctx.restore();
      g = ctx.createRadialGradient((DOOR.x0 + DOOR.x1) / 2, DOOR.y1 - 120, 10, (DOOR.x0 + DOOR.x1) / 2, DOOR.y1 - 120, 420);
      g.addColorStop(0, `rgba(110,150,230,${0.10 * wedge})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(1050, 250, 622, 691);
    }

    // ── 鍋の湯気：鍋の口から。暖炉に照らされた白。巻きながら上がって薄れ、冷気で左へ流れる。
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 14; i++) {
      const ph = (t / 5.5 + i / 14) % 1;
      const seed = 100 + i + 14 * Math.floor(t / 5.5 + i / 14);   // 一つ一つの湯気の筋が、毎回違う道を通る
      const x = POT.x + 22 * noise(seed, 0.5) + 14 * Math.sin(TAU * (ph * 0.8 + 0.13 * i)) * ph - ph * 90 * draft;
      const y = POT.y - 4 - ph * 120;
      const r = 6 + ph * 24;
      const a = 0.17 * Math.sin(Math.PI * Math.min(1, ph * 1.4)) * (1 - ph) * (1 - 0.5 * draft);
      if (a <= 0.002) continue;
      g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,236,214,${a})`);
      g.addColorStop(1, "rgba(255,236,214,0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  // キューごとの「止まっている状態」。instant なら一瞬でそろえる（直接開いたとき・戻ったとき）。
  function applyCue(c, { instant = false } = {}) {
    const prev = cue;
    cue = c;
    if (c < 7) { door = null; onCut = null; setLayer("door", 0, 8); setLayer("bellsil", 0, 8); for (const g of ["left", "tortle", "right"]) setMob(g, 0, 4); }
    if (c >= 2 && c <= 5) {
      const n = SLIPS_AT_CUE[c];
      if (instant || slipsLeft().length > n || c < prev) setSlipCount(n);   // 進んだのに多く残っていれば減らす
      setTucker("tuckerT0", 5);
    } else if (c === 6) {
      setSlipCount(1);
      if (instant) { setSlipCount(0); setTucker("tuckerT3"); }
      else {
        // 最後の1枚を外し、手元で見て、懐中時計を取り出す
        ev.busy = "final"; setTucker("tuckerT0", 6);
        setTimeout(() => { if (cue !== 6) return; setSlipCount(0); setTucker("tuckerT1", 7); }, 700);
        setTimeout(() => { if (cue !== 6) return; setTucker("tuckerT3", 3); ev.busy = null; }, 2600);
      }
    } else if (c >= 7) {
      setSlipCount(0);
      if (c > 7 || instant) { setTucker(null); setLayer("door", 0); setLayer("bellsil", 0); }
    }
    if (instant) snap();
  }

  return {
    stage,
    applyCue,
    // キュー7：扉の流れを始める。cut は「影で止めたあと、ADVの立ち絵へ切り替える」瞬間に呼ばれる。
    doorBurst(cut) {
      cue = 7; setSlipCount(0);
      if (tucker !== "tuckerT3" && tucker !== "tuckerT5") setTucker("tuckerT3", 20);
      door = clockT; onCut = cut || null;
    },
    // ADVの会話の間は、宿を少しぼかして暗くする（写真のピントのように）
    setFocus(on) { stage.style.filter = on ? "blur(2.4px) brightness(0.8) saturate(0.9)" : ""; },
    // 試写用
    logNow() { ev.busy = null; startEvent("log", clockT); },
    dozeNow() { ev.busy = null; startEvent("doze", clockT); },
    takeNow() { ev.busy = null; startEvent("take", clockT); },
    mobNow() { ambStop(); amb.next = 0; },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); stage.remove(); },
  };
}
