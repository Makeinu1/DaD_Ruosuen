// Issue #159 • the four seat numbers are local to the DM. Nothing here is a clock,
// a character sheet or a projector payload. Roll and confirm at the table first.
export function freshRescue() {
  return {seats: Array(4).fill("ok"), phase: "", log: [], before: null, route: ""};
}
export function active(r) {
  return !!r?.phase && r.phase !== "done";
}
export function canOffer(s) {
  const r = s.rescue;
  return !r.phase && s.caveTab === "combat" && !s.wolfResult && s.wolfHp > 0 &&
    !s.wolfRelentlessUsed && !s.blackout && !s.pinnedMediaId && !s.projectionHold &&
    (r.seats.includes("dead") || r.seats.every(x => x === "down"));
}
const actions = {
  recent:"1分以内・本人同意・接触 → 蘇生（HP1）",
  late:"1分超過・搬送", declined:"蘇生辞退・搬送", transfer:"街へ搬送",
  word:"回復の言葉", potion:"ポーション", kit:"治療用具で安定化", help:"仲間が手当て",
  died:"死亡確定"
};

// Derive all remaining charges and current conditions from one undoable log.
// The original seat conditions and confirmed PC rolls are never overwritten.
export function status(r) {
  const seats = r.seats.slice();
  let word = 2, potion = 4, revive = 1;
  for (const {seat, kind} of r.log) {
    if (kind === "word") word--;
    if (kind === "potion") potion--;
    if (kind === "recent") revive--;
    seats[seat] = ({recent:"raised", late:"transport", declined:"transport",
      transfer:"transport", kit:"stable", died:"dead"})[kind] || "treated";
  }
  const pending = seats.filter(x => x === "down" || x === "dead").length;
  const dead = seats.filter(x => x === "dead" || x === "transport").length;
  const mobile = seats.some(x => ["ok","treated","raised"].includes(x));
  return {seats, word, potion, revive, pending, dead, mobile};
}

export function available(r, seat) {
  const {seats, dead, word, potion, revive} = status(r);
  const condition = seats[seat];
  if (r.phase !== "care" || !condition || condition === "transport") return [];
  if (condition === "dead") return dead === 1 && revive ?
    ["recent","late","declined","transfer"] : ["transfer"];
  return [...(word ? ["word"] : []), ...(potion ? ["potion"] : []),
    ...(condition === "down" ? ["kit", "help", "died"] : [])];
}

export function treat(r, seat, kind) {
  if (!Number.isInteger(seat) || !available(r, seat).includes(kind)) return false;
  r.log.push({seat, kind});
  return true;
}

export function start(s) {
  if (!canOffer(s)) return false;
  const r = s.rescue;
  r.before = structuredClone({picture:s.picture, portraits:s.portraits, art:s.art, activeCamId:s.activeCamId});
  r.phase = "entry";
  s.wolfResult = "救援離脱";
  s.picture = "E01-ST-009v";
  s.activeCamId = "wide";
  s.art = {...s.art, wolf:false};
  s.portraits = [{id:"liv", face:"liv", position:"center", flip:false}];
  return true;
}

export function next(r) {
  if (r.phase === "entry") r.phase = "care";
  else if (r.phase === "care" && !status(r).pending) r.phase = status(r).mobile ? "choice" : "transport";
  else return false;
  return true;
}

export function choose(r, route) {
  if (r.phase !== "choice" || !status(r).mobile || !["return","continue"].includes(route)) return false;
  r.phase = route;
  return true;
}

export function undo(s) {
  const r = s.rescue;
  if (!active(r)) return false;
  if (r.phase === "entry") {
    Object.assign(s, r.before);
    s.wolfResult = "";
    r.before = null;
    r.phase = "";
  } else if (r.phase === "care") {
    if (!r.log.pop()) r.phase = "entry";
  } else r.phase = ["choice","transport"].includes(r.phase) ? "care" : "choice";
  return true;
}

export function finish(s) {
  const r = s.rescue;
  if (!["continue", "return", "transport"].includes(r.phase)) return false;
  r.route = r.phase;
  r.phase = "done";
  s.caveTab = "avoid";
  s.portraits = [];
  return r.route;
}

export function prompt(r) {
  const {pending,mobile} = status(r);
  return ({
    entry:["救命・回復へ", "一撃離脱を読んだら"],
    care: pending ? ["残り" + pending + "席の救命を確認", "処置を選ぶまで進みません", true]
                  : !mobile ? ["搬送を相談する", "行動できる人がいません。追加の手当てがあれば先に"]
                  : ["一行に帰還か続行かを聞く", "必要な手当てが済んだら"],
    transport:["面会なしで区切る", "搬送と地上の相談を終えたら・暗転"],
    choice:["一行の返事を待つ", "帰還か続行を選んでください", true],
    continue:["別れて湖への通路へ", "移動と搬送の手配を確認したら"],
    return:["街道の合流点へ", "同行の描写を終えたら"]
  })[r.phase];
}

const labels = {ok:"行動可", down:"HP0・生存", dead:"死亡", transport:"搬送", raised:"蘇生・HP1",
  stable:"安定・HP0", treated:"手当て済"};
export function seatPanel(s) {
  const r = s.rescue;
  if (s.wolfResult || s.wolfHp <= 0 || s.wolfRelentlessUsed || r.phase) return "";
  const count = r.seats.filter(x => x !== "ok").length;
  return `<details class="rescue-seats" ${count ? "open" : ""}>
    <summary>4席の状態${count ? "（"+count+"席）" : ""}　·　初めてPCが死亡、または全員が戦闘不能なら救援。劣勢だけでは乱入しない。</summary>
    <div class="rescue-grid">${r.seats.map((value, i) => `<label>${i+1}席
      <select data-condition="${i}">${["ok","down","dead"].map(x =>
        `<option value="${x}" ${value === x ? "selected" : ""}>${labels[x]}</option>`).join("")}</select></label>`).join("")}</div>
    ${canOffer(s) ? `<div class="take"><b>${r.seats.includes("dead") ? "死亡を確認" : "全員が戦闘不能"}</b>
      <button type="button" class="primary" data-rescue="start">リヴの救援を開始</button></div>`
    : "死亡セーヴの失敗だけなら「HP0・生存」。戦闘中、最初の死亡か全員戦闘不能で救援を選べます。"}
  </details>`;
}

function summary(r) {
  const {word, potion, revive} = status(r);
  return `<strong>指輪　蘇生 ${revive} 回 ／ 回復の言葉 ${word} 回　·　ポーション ${potion} 本</strong>
    ${r.log.length ? `<p class="care-log">${r.log.map(e => `${e.seat+1}席 ${actions[e.kind]}`).join("　→　")}</p>` : ""}`;
}

function care(r) {
  const {seats, dead, revive} = status(r);
  const rows = seats.map((condition,i) => {
    const choices = available(r,i);
    return `<div class="care-seat"><span>${i+1}席　${labels[condition]}</span>
      ${choices.length ? `<select aria-label="${i+1}席の処置" data-care="${i}">
        <option value="">${condition === "dead" ? "死亡からの時間と意思を確認" : "実際に行った処置を記録"}</option>
        ${choices.map(k=>`<option value="${k}">${actions[k]}</option>`).join("")}</select>` : "地上で相談"}</div>`;
  }).join("");
  return `${summary(r)}
    ${dead ? `<p class="care-warning">${dead > 1 ? "複数死亡" : !revive ? "蘇生を使用済み" : "1分を過ぎた場合、または蘇生を望まない場合"}は、街へ搬送して地上で相談。</p>` : ""}
    <div class="care-seats">${rows}</div>
    <details><summary>回復量・行動・費用</summary>
    最大HPの半分程度が目安。実際に使えた分だけ各自のシートで処理。回復の言葉は視認できる60ft以内の生存者に、蓄積時の能力値で。
    蘇生は1アクション。回復の言葉とポーションの投与はそれぞれボーナスアクション。安定化ではHP0のまま。費用請求なし。</details>`;
}

export function panel(s) {
  const r = s.rescue;
  if (r.phase === "done") return `<details class="rescue-seats"><summary>救援済み　·　巨狼は離脱、${r.route === "continue" ? "探索続行" : r.route === "transport" ? "搬送の相談" : "街へ帰還"}</summary>${summary(r)}</details>`;
  if (s.blackout) return "";
  const undoLabel = r.phase === "entry" ? "救援開始を取り消す" :
    r.phase === "care" && r.log.length ? "直前の処置を戻す" : "救援を一手戻す";
  return `<section class="rescue-panel">
    ${r.phase === "care" ? care(r) : ""}
    ${r.phase === "choice" ? `<div class="take">
      <button type="button" data-rescue="return">街まで引き返す</button>
      <button type="button" data-rescue="continue">探索を続ける</button></div>
      分かれるなら、合意と搬送手段を確認。街へ戻る人は安全な街道まで送り、探索組の場面へ。` : ""}
    <div class="take"><button type="button" data-rescue="undo">↶ ${undoLabel}</button>
      <details><summary>リヴのデータ</summary>
      Lv5 エルフ・ファイター（チャンピオン）。AC18 ／ HP49 ／ 移動30ft ／ 暗視60ft。<br>
      +1大剣で2回、命中+8、2d6+5斬撃、Graze 4。底力1d10+5。救援の一撃は判定不要。<br>
      無償の救命。ラウルの昔の仲間とだけ伝える。</details></div></section>`;
}
