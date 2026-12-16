import { mountInnLiving } from "./inn-living/inn-a2.js";
import { score, rehearsal, poseAt } from "./ver4-score.js";
import { setPortrait } from "./portraits.js";

const $ = id => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const still = () => reduced.matches || $("still").checked;
const roles = ["tucker","bell"];
const names = { tucker:"タッカー", bell:"ベル" };
// 表情に開口キーを焼き込まず、眉・目・頬と発話を分ける。待ちと中断では口を閉じる。
const faces = {
  見る:   ["通常", 0, 0, 0, 0, 0],
  気づく: ["通常", .73, 0, 0, -.38, 0],
  急ぐ:   ["通常", .5, .32, .28, -.12, .23],
  頼む:   ["通常", .27, -.42, -.23, .11, .19],
  切実:   ["通常", .04, -.93, -.89, .07, .08],
  聞く:   ["通常", .12, -.16, -.08, .04, 0],
  待つ:   ["通常", .18, -.14, 0, .07, 0],
  和む:   ["にこ", .12, 0, 0, 0, .07],
  冗談:   ["にこ", .35, .17, .09, -.07, .03],
  心配:   ["困り", 0, 0, 0, 0, 0],
  考える: ["通常", -.33, -.23, -.2, .04, 0]
};
// 本編 #213 opening-stage.html K2D_CUE 7〜10。比較時も音と旧台詞は呼ばない。
const former = {
  7: [["びっくり",.6],["困り",-.55]],
  8: [["にこ",.6],["困り",-.5]],
  9: [["にこ",.55],["困り",-.55]],
  10:[["笑顔",.05],["笑顔",-.05]]
};
const frames = new Map();
let generation = 0;
function model(role) {
  const frame = document.createElement("iframe");
  frame.title = names[role];
  frame.tabIndex = -1;
  frame.inert = true;
  frame.style.visibility = "hidden";
  // No microphone, talk demo, idle mouth or random emotional break during a held line.
  frame.src = "/k2d/index.html?model=ruosuen_" + role + "&ui=0&bg=transparent&zoom=.7&life=0&idleMouth=0";
  $(role).append(frame);
  return new Promise(resolve => {
    const start = performance.now();
    function check() {
      const w = frame.contentWindow;
      if (w?.__ready && w.__cue && w.__param && !w.__loading?.err) return resolve(frame);
      if (!frame.isConnected || w?.__loading?.err || performance.now() - start > 12000) return resolve(null);
      setTimeout(check, 80);
    }
    check();
  });
}

function unload() {
  generation++;
  for (const role of roles) {
    $(role).querySelector("img").hidden = false;
    $(role).querySelector("iframe")?.remove();
  }
  frames.clear();
}
async function loadCast() {
  unload();
  const ticket = generation;
  $("renderer").textContent = "公式2D静止画";
  if (still()) return;
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  $("renderer").textContent = "2D準備中";
  // 構成が欠けたオフライン配布物で片役だけを起動し、読込待ちにしない。
  try {
    await Promise.all(roles.map(async role => {
      const r = await fetch("/k2d/models/ruosuen_" + role + "/model.json", { signal:AbortSignal.timeout(3000) });
      if (!r.ok || !(await r.json()).layers?.length) throw Error(role);
    }));
  } catch {
    if (ticket === generation) $("renderer").textContent = "モデル未読込・公式2D静止画";
    return;
  }
  if (ticket !== generation) return;
  const pair = await Promise.all(roles.map(model));
  if (ticket !== generation) return;
  if (pair.includes(null)) {
    unload();
    $("renderer").textContent = "モデル未読込・公式2D静止画";
    return;
  }
  pair.forEach((frame,i) => {
    const role = roles[i];
    frame.contentWindow.document.querySelector("canvas")?.addEventListener("webglcontextlost", () => {
      if (generation !== ticket) return;
      unload();
      $("renderer").textContent = "描画停止・公式2D静止画";
      draw();
    });
    frames.set(role, frame.contentWindow);
    $(role).querySelector("img").hidden = true;
    frame.style.visibility = "";
  });
  $("renderer").textContent = "Keshin2D　／　2人";
}

// T3 is explicitly a silent breath and glance, not a new line or a general idle loop.
function thoughtfulBreath(ms) {
  const breathe = Math.max(0, Math.min(1, (ms - 80) / 790));
  return { breathe: Math.sin(breathe * Math.PI) ** 2, blink: ms >= 225 && ms < 515 };
}
function show(role, face, x, y, mouth, lean, lit, entrance, base, accent) {
  const root = $(role), frame = frames.get(role), side = role === "tucker" ? 1 : -1;
  root.classList.toggle("listen", !lit);
  root.style.opacity = String(Math.min(1, entrance * 2));
  const height = role === "bell" ? 20 * (1 - entrance) - 3.8 * Math.sin(entrance*Math.PI) : 8 * (1 - entrance);
  const rise = accent ? .95 * accent.breathe : 0;
  root.style.transform = still() ? "none" :
    "translate(" + side * (lean*11 - (1-entrance)*5) + "%," + (height - rise) + "%) rotate(" +
    (side * lean * 2.6) + "deg) scale(" + (1 + lean*.055) + ")";
  root.dataset.face = base ? base[0] : face;
  const img = root.querySelector("img");
  const stillFace = $("stage").dataset.mode !== "running" ? "normal" : (face === "和む" || face === "冗談") ? "smile" :
    role === "bell" && ["急ぐ","頼む","心配","切実"].includes(face) ? "rush" :
    role === "tucker" && face === "気づく" ? "surprise" : "normal";
  if (img.dataset.face !== stillFace) {
    img.dataset.face = stillFace;
    setPortrait(img, role, role + "_" + stillFace);
  }
  if (!frame) return;
  const [expr, ...params] = faces[base ? "見る" : face];
  const expression = base ? base[0] : accent?.blink ? "閉じ目" : expr;
  const changed = root.dataset.expression !== expression;
  if (changed) {
    root.dataset.expression = expression;
    frame.__cue("expr:" + expression);
  }
  if (changed || root.dataset.look !== x + "," + y || root.dataset.mood !== face) {
    root.dataset.look = x + "," + y;
    root.dataset.mood = face;
    ["browY","browAngle","eyeTilt","irisSize","cheek"].forEach((key,i) => frame.__param(key, params[i]));
    // 「困り」は口が固定されるので、既存の眉・瞼と閉口時の口角で描き分ける。
    // 通常値は両モデルの params.mouthForm。発話の開閉とは独立。
    const form = face === "切実" ? -.78 : face === "聞く" ? -.53 : -.1;
    frame.__param("mouthForm", base ? -.1 : form);
    frame.dispatchEvent(new frame.PointerEvent("pointermove", {
      clientX: (x+1) * frame.innerWidth / 2, clientY: (y+1) * frame.innerHeight / 2
    }));
  }
  frame.__param("mouthOpen", mouth);
}

let inn, player, previous = "";
const draw = () => player?.display();
function paint({ mode, row, index, elapsed, duration, total, position }) {
  const running = mode === "running", ready = mode === "ready", waiting = mode === "waiting";
  const live = mode === "live" || mode === "error";
  const stopped = !running && !ready && !waiting;
  const pair = index > 2 || index === 2 && elapsed >= row.lead;
  $("style").disabled = !frames.size;
  const style = frames.size ? $("style").value : "play", comparison = style === "base" && running;
  const strong = style === "strong";
  const part = ready ? "before" : !index ? "paper" : index === 1 ? "clock" : pair ? "pair" : "door";
  const seconds = elapsed / 1000;
  inn.rehearse(part, stopped && part === "paper" ? (seconds > .73 ? 1.41 : 0) : seconds, still());
  const ratio = elapsed/duration, since = elapsed - row.lead;
  const speaking = running && row.actor && since >= 0 && since < row.speech;
  // B1: one small door jolt, then the turn. No sound effect in the silent preview.
  const jolt = part === "door" && running && !still() ? 4 * Math.sin(elapsed*.049) * Math.max(0,1-elapsed/230) : 0;
  $("inn").style.transform = jolt ? "translateX(" + jolt + "px)" : "";
  $("stage").dataset.cue = ready ? "" : row.id;
  $("stage").dataset.mode = mode;
  for (const [i, role] of roles.entries()) {
    const active = speaking && row.actor === role;
    const actor = $(role);
    actor.dataset.speaking = String(Boolean(active && pair && !comparison && frames.has(role)));
    if (!pair) { actor.style.opacity = "0"; frames.get(role)?.__param("mouthOpen",0); continue; }
    let [,face,x,y,lean] = poseAt(row, role, ratio, style === "earlier" || comparison);
    const previousPose = former[index < 5 ? 7 : index < 8 ? 8 : index < 10 ? 9 : 10][i];
    if (face === "心配" && active) face = "頼む";
    if (comparison) {
      x = previousPose[1]; y = index >= 10 ? .05 : 0;
      lean = index >= 10 ? 1 : 0;
    } else if (waiting || stopped) {
      face = waiting && !i ? "和む" : "待つ";
      x = i ? -.04 : .04; y = .04; lean = waiting ? .88 : .1;
    } else if (strong) {
      x *= 1.24; y *= 1.5; lean *= 1.42;
    }
    if (!still()) {
      actor.style.transition = "filter .2s, transform " + (strong ? ".16s" : ".35s") + " cubic-bezier(.22,.78,.3,1)";
    } else actor.style.transition = "none";
    // 俳優ごとの間。母音・音圧の推定ではない。口は語頭の前と語尾で閉じる。
    const pulse = .36 + .23 * Math.sin(since * (i ? .027 : .021)) + .12 * Math.sin(since * .011);
    // B4の言葉を継ぐ間だけ口を休める。仮尺の中で収め、録音には流用しない。
    const gather = !row.clip && face === "切実" && ratio < .4;
    const mouth = active && !comparison && !gather ? Math.max(0,pulse) * Math.min(1,since/75,(row.speech-since)/90) : 0;
    const enter = index === 2 && running && !still() ? Math.min(1,(since+60)/(i ? 470 : 330)) : 1;
    // No scripted pulse in comparison, reduced-motion, question holds, or other cues.
    const accent = running && !still() && !comparison && role === "tucker" && row.id === "OP-T3"
      ? thoughtfulBreath(elapsed) : null;
    show(role,face,x,y,mouth,lean,live || !speaking || active,enter,comparison ? previousPose : null,accent);
  }
  const changed = [mode,row.id,since>=0,style].join(":");
  if (previous !== changed) {
    previous = changed;
    $("toggle").textContent = ready ? "掛け合いを始める" : running ? "一時停止" : waiting ? "もう一度試演" : "続きから再開";
    $("toggle").disabled = mode === "error";
    $("live").disabled = !running && mode !== "paused";
    $("status").textContent = ready ? "4人の紹介と応答が終わったら、一度だけ開始します。" :
      waiting ? "ここで止めます。PCの返事を待ち、相談に移ってください。" :
      mode === "error" ? "再生できません。生演技で続けてください。" :
      live ? "生演技中。返答を済ませたら、そのまま続けるか試演に戻れます。" :
      stopped ? "一時停止中。台詞の途中から再開できます。" :
      row.actor ? "試演中　／　プレイヤーの質問があれば生演技へ。" : "タッカーが一息おいて、ベルを見る。";
    $("caption").hidden = ready || live || !row.text || since < 0;
    $("speaker").textContent = names[row.actor] || "";
    $("line").textContent = row.text;
  }
  $("meter").value = position / total;
  const pos = (ready ? "開始前" : row.id + "　" + (index + 1) + "/13") + "　" + (position/1000).toFixed(1) + " 秒";
  if ($("position").textContent !== pos) $("position").textContent = pos;
}

async function setup() {
  const motion = () => {
    $("still").checked = reduced.matches;
    $("still").disabled = reduced.matches;
  };
  motion();
  [inn] = await Promise.all([mountInnLiving($("inn")), loadCast()]);
  await inn.ready;
  player = rehearsal(score, paint);
  const change = async () => {
    player.pause();
    await loadCast();
    for (const role of roles) {
      delete $(role).dataset.expression;
      delete $(role).dataset.look;
    }
    draw();
  };
  reduced.addEventListener("change", () => { motion(); change(); });
  $("still").onchange = change;
  $("style").onchange = draw;
  $("toggle").onclick = () => $("stage").dataset.mode === "running" ? player.pause() : player.start();
  $("live").onclick = player.live;
  window.addEventListener("keydown", e => { if (e.key === "Escape") player.live(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) player.pause(); });
  window.addEventListener("pagehide", player.pause);
  draw();
}
setup().catch(() => { $("status").textContent = "宿の舞台を読み込めません。試演を閉じ、生演技を続けてください。"; });
