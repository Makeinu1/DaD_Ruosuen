import { applyDocumentPerfClasses, getPerfProfile } from "./perf-profile.js";
applyDocumentPerfClasses();
import { changeLine, stopLine, voiceButton } from "./opening-voice.js";
import { openingVer4 } from "./opening-ver4.js";
import * as session from "./session.js";
import * as rescue from "./rescue.js";
import { createScriptReader, playbackScript } from "./live-script-reader.js";
import { getLiveScriptCue, encounterOutcome, encounterReply, pendingWhaleChoice } from "./live-script-cues.js";
import { BgmEngine } from "/assets/audio.js";
import { AmbienceEngine, manualSoundLabel } from "/assets/ambience.js";
import { mountPortraitRemote, restorePortraits } from "/assets/portraits.js";

const CHANNEL_NAME = "ruosuen-e01-projector";
const PROJ_STORAGE_KEY = "ruosuen_e01_projector_state_v1";
const DM_STORAGE_KEY = "ruosuen_e01_dm_presenter_v32";
const ADVANCE_DEBOUNCE_MS = 350;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const motionAllowed = () => state.motionEnabled && !reducedMotion.matches;

let DATA = null;
let ASSETS = { stills: {}, bgm: {}, openingStageUrl: "/opening-stage.html", op3dUrl: "/threejs-op-demo.html" };
let TIMELINE = [];
let projectorConnected = false;

const CHAPTERS = [
  { id: "op", label: "OP" },
  { id: "town", label: "①宿・町" },
  { id: "home", label: "②降下" },
  { id: "road", label: "③街道" },
  { id: "cave", label: "④巨狼" },
  { id: "lake", label: "⑤地底湖" },
  { id: "whale", label: "⑥鯨・上映" },
  { id: "return", label: "帰還" },
  { id: "epilogue", label: "⑦終幕" }
];

const QA_TAGS = [
  { id: "scene", label: "この場面" },
  { id: "all", label: "すべて" },
  { id: "ベル", label: "ベル" },
  { id: "タッカー", label: "タッカー" },
  { id: "報酬", label: "報酬" },
  { id: "地図", label: "地図院" },
  { id: "塔", label: "塔" },
  { id: "狼", label: "狼" },
  { id: "鯨", label: "湖・鯨" }
];

const PIN_STILLS_BY_CHAPTER = {
  town: [
    { id: "town-map", label: "街の地図（西の広場）" },
    { id: "E01-ST-001", label: "街の俯瞰" },
    { id: "E01-ST-019", label: "王立地図院" },
    { id: "E01-ST-021", label: "伽藍の塔" },
    { id: "E01-ST-027", label: "市場" },
    { id: "E01-ST-028", label: "星路教会" }
  ],
  home: [
    { id: "E01-ST-029", label: "西の広場（昼）" },
    { id: "E01-ST-003", label: "HOME降下" },
    { id: "E01-ST-023", label: "ファーストライト大空洞" },
    { id: "E01-ST-024", label: "中央広場" },
    { id: "E01-ST-004", label: "NODE:GATE" }
  ],
  road: [
    { id: "E01-ST-023", label: "大空洞" },
    { id: "E01-ST-005", label: "アルデン大街道 R3" },
    { id: "E01-ST-006", label: "R65 外縁" }
  ],
  lake: [
    { id: "E01-ST-008", label: "洞窟通路" },
    { id: "E01-ST-006", label: "R65 外縁" }
  ],
  default: [
    { id: "E01-ST-001", label: "街の俯瞰" },
    { id: "E01-ST-002", label: "モグラの寝床" }
  ]
};

const WHALE_ABCD_LINKS = [
  { id: "A", code: "A 直接", cond: "遊泳・開花・散布・退場が成立し観察可能", quote: "「鯨はそのまま月光の方へ向かっていきます」" },
  { id: "B", code: "B 俯瞰", cond: "現象は成立、PCは退避・視界外等", quote: "「ここからは皆さんの視点を離れ、湖で起きた光景です」" },
  { id: "C", code: "C 過去", cond: "今日の現象が不成立・大幅相違、元冒険者に会える", quote: "「昔、仲間とあの湖で不思議な光景を見たんだ」" },
  { id: "D", code: "D 卓外", cond: "C相当だが面会なし／帰還不能等", quote: "「今日とは別に、かつての湖の光景をお見せします」" }
];

const DEFAULT_PARTY = () => ([
  { name: "オリバ・グレイロック", role: "ロックノーム／モンク・魔石鑑定士", pp: "12", darkvision: "60ft", light: "拡大鏡・ランタン等" },
  { name: "遥か見", role: "プラズモイド／アーティフィサー（「先生」の下働き）", pp: "10", darkvision: "60ft", light: "暗視60ft・魔法探知のワンド" },
  { name: "ロラン", role: "人間／バーバリアン（ヴェルダの渡し出身）", pp: "13", darkvision: "なし（光源確認）", light: "松明／グロムのライト連携" },
  { name: "グロム・ペイファースト", role: "オーク／クレリック（ワウキーン）", pp: "13", darkvision: "120ft", light: "ライト" }
]);

const DEFAULT_STATE = () => ({
  cueIndex: 0,
  plazaTimeline: true,
  guided: false,
  autoScore: false,
  beatIndex: 0,
  visitedCues: [],
  blackout: true,
  manualBlackout: false,
  pinnedMediaId: null,
  portraits: [],
  qaTag: "scene",
  qaQuery: "",
  caveTab: "avoid",
  whaleLink: "A",
  whaleSelected: false,
  whaleSoundPlayed: false,
  returnOrigin: "",
  wolfMaxHp: 85,
  wolfHp: 85,
  wolfAc: 14,
  wolfRelentlessUsed: false,
  wolfReactionUsed: false,
  wolfRound: 1,
  wolfHistory: [],
  rescue: rescue.freshRescue(),
  roadSec: "A",
  roadRoll: "",
  timerSec: 20,
  ...session.fresh(),
  party: DEFAULT_PARTY(),
  bgmVolume: 0.65,
  innClosed: false,
  motionEnabled: !reducedMotion.matches,
  ambienceEnabled: true,
  foleyEnabled: true,
  ambienceVolume: 0.35,
  sessionStartMs: Date.now(),
  rightTab: "qa",
  usedFlavors: [],
  ambientFirst: false,
  activeCamId: "wide",
  pinnedCamId: "wide",
});

// The DM's reading position lives only in this window, never in the adventure or its history.
const reader = createScriptReader();
let state = DEFAULT_STATE();
let towerStudy = false; // Only a temporary view, never a saved visit or contract.
let finale = false; // Only an explicit temporary view, never a saved ending.
let pendingBgmCue = null;
let timerRunning = false;
let timerHandle = null;
let whaleSeatNotesOpen = false; // DM view preference; not part of the adventure or the timer.
let toastTimer = null;
let lastAdvanceMs = -ADVANCE_DEBOUNCE_MS; // Guard repeats, not the first click after a reload.
let wolfDamageDraft = ""; // Not applied or saved as damage until the DM confirms it.
let arrivalTimer = null; // One short pause on the plaza painting. Never persisted or replayed.
let ascending = false;
let lakeAfterglowAt = 0; // Runtime trigger token for 015 afterglow; never persisted.

const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;
const ambience = new AmbienceEngine(renderFoleyStatus);
const bgm = new BgmEngine({
  crossfadeSec: 2.0,
  duckingGain: 0.28,
  duckRampMs: 400,
  onChange: renderBgmBar
});

let oldOpening = false;
const useVer4 = () => !oldOpening && ASSETS.ver4?.length === 19;
const ver4 = openingVer4({
  files: () => ASSETS.ver4,
  muted: () => bgm.muted || state.blackout || state.projectionHold || !!state.pinnedMediaId,
  unlock: unlockAudio,
  motion: motionAllowed,
  ambienceLevel: () => !state.ambienceEnabled ? 0 : state.ambienceVolume * (bgm.ducked ? bgm.duckingGain : 1),
  context: () => bgm.context,
  mouth: bc && ((id, level) => bc.postMessage({type:"op-command",payload:{command:"mouth", id, level}})),
  speaking: active => bgm.setSpeaking(active),
  entrance: () => {
    // Follow the standard score, but do not undo an intentional silence or manual selection.
    if ((state.autoScore || (bgm.currentTrackId === "theme" && !bgm.pending)) && ASSETS.bgm.plaza) {
      evaluateBgmProposal(null);
      bgm.transitionTo("plaza");
    } else evaluateBgmProposal({bgm:"plaza"});
  },
  finish: cue => cue === 1 ? goToCue(2) : goToCueById("inn"),
  legacy: () => {
    oldOpening = true;
    sendCurrentCueToProjector({silent:true, checkBgmProposal:false});
  },
  update: () => {
    const current = TIMELINE[state.cueIndex];
    if (!current || state.blackout || state.pinnedMediaId || state.projectionHold) return;
    broadcastProjector(projectionFor(current));
    syncAmbience();
    renderMicroDock();
    const head = document.querySelector("#workspace .scene-head");
    if (head && current.opCue === 1) {
      const visual = projectionFor(current);
      head.querySelectorAll("img").forEach(img => {
        img.hidden = visual.mode === "blackout";
        const src = visual.src || ASSETS.openingAssets?.regionalBg;
        if (src && img.getAttribute("src") !== src) img.src = src;
      });
    }
  }
});

// BGMの再生位置をプロジェクターへ知らせる（タイトルの生きた絵が拍に合わせて動くため）。
setInterval(() => {
  if (!bc || !bgm.activeSlot || !bgm.currentTrackId) return;
  bc.postMessage({ type: "bgm-clock", payload: { track: bgm.currentTrackId, t: bgm.currentTime, wall: Date.now() } });
}, 1000);

function applyBgmVolume() {
  bgm.setVolume((state.bgmVolume ?? 0.65) * (state.ambientFirst ? 0.35 : 1));
}

function unlockAudio() {
  if (!bgm.unlocked || bgm.context?.state !== "running") bgm.unlock();
  ambience.attach(bgm.context);
}

// 巨狼戦の既存HPトラッカー／《不屈の吐き出し》へ動的4ステム音響を自動連動（DM専用ミキサーUIゼロ）
function syncWolfAudio({ spitOutTriggered = false, restored = false } = {}) {
  const halfHp = Math.floor((state.wolfMaxHp || 85) / 2);
  const bloodied = state.wolfHp > 0 && state.wolfHp <= halfHp && !state.wolfRelentlessUsed && !state.wolfResult;
  if (spitOutTriggered) {
    bgm.setTension(0, { trackId: "duel", quantize: false, fadeSec: 0.06 });
    bgm.triggerBreak({ dropSec: 0.06 });
    if (!state.blackout && !bgm.muted) {
      unlockAudio();
      ambience.playEffect("manastone");
    }
    return;
  }
  if (restored && bgm.broken && state.wolfResult !== "吐き出し") {
    bgm.clearBreak({ restoreSec: 0.45 });
  }
  bgm.setTension(bloodied ? 1 : 0, {
    trackId: "duel",
    quantize: bloodied,
    fadeSec: bloodied ? 1.5 : 0.85
  });
}

let _lastSavedStateJson = "";
function saveState() {
  try {
    const raw = JSON.stringify(state);
    if (raw === _lastSavedStateJson) return;
    _lastSavedStateJson = raw;
    localStorage.setItem(DM_STORAGE_KEY, raw);
  } catch (_) {}
}
function loadState() {
  try {
    const raw = localStorage.getItem(DM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...DEFAULT_STATE(), ...parsed, plazaTimeline: !!parsed.plazaTimeline };
      // Older saves only recorded the insert's framing while it was on screen.
      if (state.pinnedMediaId && !parsed.pinnedCamId) {
        state.pinnedCamId = state.activeCamId;
        state.activeCamId = "wide";
      }
      state.settleGem = 0;
      if (!Array.isArray(state.wolfHistory)) state.wolfHistory = [];
      if (!Array.isArray(state.rescue?.seats) || state.rescue.seats.length !== 4 || !Array.isArray(state.rescue.log))
        state.rescue = rescue.freshRescue();
      if (!Array.isArray(state.visitedCues)) state.visitedCues = [];
      if (!Array.isArray(state.party) || state.party.length !== 4) state.party = DEFAULT_PARTY();
      // 仮枠・シート確定前の初期値のままの卓のみ移行する。個別に調整した値はそのまま残す。
      const defaults = DEFAULT_PARTY();
      const pc1 = state.party[1];
      if (pc1?.name === "地図屋（プラズモイド）" || pc1?.name === "ファルシーク") {
        pc1.name = defaults[1].name;
        if (pc1.role === "アーティフィサー" || pc1.role === "プラズモイド／アーティフィサー・地図屋") pc1.role = defaults[1].role;
        if (pc1.pp === "12") pc1.pp = defaults[1].pp;
        if (pc1.light === "測量道具・光源確認") pc1.light = defaults[1].light;
      }
      const pc2 = state.party[2];
      if (pc2?.name === "ロラン") {
        if (pc2.pp === "—") pc2.pp = defaults[2].pp;
        if (pc2.light === "未確認") pc2.light = defaults[2].light;
      }
      const pc3 = state.party[3];
      if (pc3?.name === "冒険者 4" && pc3.role === "旅人") {
        pc3.name = defaults[3].name;
        pc3.role = defaults[3].role;
        if (pc3.pp === "—") pc3.pp = defaults[3].pp;
        if (pc3.darkvision === "未確認") pc3.darkvision = defaults[3].darkvision;
        if (pc3.light === "未確認") pc3.light = defaults[3].light;
      }
    }
  } catch (_) {}
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

function getScene(id) {
  return DATA.scenes.find(s => s.id === id) || DATA.scenes[0];
}
function getMedia(id) {
  return DATA.mediaItems.find(m => m.id === id) || null;
}
function getStillUrl(mediaId) {
  if (mediaId === "town-map") return ASSETS.townMapUrl || null;
  const m = getMedia(mediaId);
  if (!m || m.type !== "image") return null;
  return ASSETS.stills[m.file] || null;
}
function getThumbUrl(mediaId) {
  if (mediaId === "town-map") return ASSETS.townMapThumbUrl || ASSETS.townMapUrl || null;
  const m = getMedia(mediaId);
  if (!m || m.type !== "image") return null;
  return ASSETS.thumbs?.[m.file] || ASSETS.stills[m.file] || null;
}
function trackShortName(bgmId) {
  if (!bgmId || bgmId === "keep") return "継続";
  if (bgmId === "silent") return "無音";
  return DATA?.bgmTracks?.[bgmId] ? DATA.bgmTracks[bgmId].name.split("（")[0] : bgmId;
}

function placePortraitOnStage(castSpec) {
  if (!castSpec || !DATA?.portraits?.[castSpec.id] || state.blackout) return;
  const catalog = DATA.portraits;
  const faces = catalog[castSpec.id].faces;
  const face = (castSpec.face && Object.hasOwn(faces, castSpec.face))
    ? castSpec.face
    : Object.keys(faces)[0];
  const person = {
    id: castSpec.id,
    position: castSpec.position || "center",
    face,
    flip: Boolean(castSpec.flip)
  };
  const previous = state.portraits.find(p => p.id === person.id);
  const others = state.portraits.filter(p => p.id !== person.id).flatMap(p => {
    if (p.position !== person.position) return [p];
    return previous ? [{ ...p, position: previous.position }] : [];
  });
  state.portraits = [...others.slice(-1), person];
  saveState();
  const cur = TIMELINE[state.cueIndex];
  if (cur) broadcastProjector(projectionFor(cur));
}

function buildTimeline() {
  const opCues = [
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "タイトル画面（待機）", kind: "op", opCue: 0, bgm: "main_theme", thumb: "E01-ST-001",
      seNote: "",
      guide: "全員が席に着いたら「次へ」で開始。",
      speeches: [{ speaker: "DM 準備", lines: ["プレイヤーが揃ったら『はじめから』を宣言して Space または下のボタンを押す。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "ルオスエンの街と迷宮", kind: "op", opCue: 1, bgm: "m06", thumb: null,
      seNote: "開始SE",
      guide: "地理は下の台本で。女神の声は宿への導入（別台本）です。使う場合は最後の「さて、今夜の君たちは…」を読まずに再生。",
      speeches: [{ speaker: "DM 読み上げ", lines: [
        "ここはレウナ。魔石で灯りをともし、機械を動かす世界です。",
        "深い裂け目の両岸に、家々がぎっしりと並んでいます。橋を渡る人も、荷車も、年の瀬の買い出しで大忙し。ここが自由迷宮都市ルオスエンです。",
        "大昇降機で地下へ降りても、まだ街の中。人の行き交う広場があり、空飛ぶ船が出入りする港まであります。",
        "その広場の先にある門が、街の出口です。門を抜けると、地下街道が迷宮の奥へと続いています。",
        "さて、今夜の君たちは地上です。宿酒場『モグラの寝床』。湯気の立つ料理を囲んで、四人が同じ卓についています。"
      ]}]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "相席4人：PC 1（オリバ）", kind: "op", opCue: 2, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "オリバのPLへ「今この店で何をしているか？」を20〜30秒ヒアリング。",
      speeches: [{ speaker: "ヒアリング（オリバ・グレイロック）", lines: ["ロックノームの個人魔石鑑定士。年末の精算や魔石の鑑定ついでに、拡大鏡を覗きながら一息ついている。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "相席4人：PC 2（遥か見）", kind: "op", opCue: 3, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "遥か見のPLへ「今この店で何をしているか？」を20〜30秒ヒアリング。",
      speeches: [{ speaker: "ヒアリング（遥か見）", lines: ["魔石から自我を得たらしき粘体（プラズモイド）のアーティフィサー。「先生」のお使いの合間に相席へ。ベルにはお茶を出し、タッカーには仕事の恩義がある。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "相席4人：PC 3（ロラン）", kind: "op", opCue: 4, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "ロランのPLへ「今この宿で何をしているか？」を20〜30秒ヒアリング。",
      speeches: [{ speaker: "ヒアリング（ロラン）", lines: ["ヴェルダの渡し出身の人間バーバリアン。大河を川船で上ってルオスエンへ着き、温かい煮込みと兄弟子ガルドの消息の手掛かりを求めて相席に着いた。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "相席4人：PC 4（グロム）", kind: "op", opCue: 5, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "グロムのPLへ「今この宿で何をしていますか？」と20〜30秒ヒアリング。語り終えたらタッカーの掲示板作業へ進みます。",
      speeches: [{ speaker: "ヒアリング（グロム）", lines: ["交易の女神ワウキーンに仕える、礼儀正しいオークの聖職者。街に着いたばかりで、治療や支援を必要とする人の紹介をタッカーに頼んでいる。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "掲示板を締めるタッカー", kind: "op", opCue: 6, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "一言読み上げたら、間を置かずに次（ベル乱入）へ。",
      speeches: [{ speaker: "タッカー（掲示板の依頼票を外しながら）", lines: ["「さて。今年の仕事も、これでおしまいかな」"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "ベル乱入！（扉SE＋揺れ）", kind: "op", opCue: 7, bgm: "m06", thumb: "E01-ST-002",
      seNote: "扉SE＋揺れ",
      guide: "扉SEと画面揺れが鳴ります。勢いよくベルの台詞を読み上げます。",
      speeches: [{ speaker: "ベル（駆け込み）", lines: ["「待って、待ってください！ まだ一件あるんです！」"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "掛け合い：タッカー", kind: "op", opCue: 8, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "余裕のある口調で軽くいなします。",
      speeches: [{ speaker: "タッカー", lines: ["「おや、ベル。残念だが、今年の掲示板はもうおしまいだよ」"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "掛け合い：ベル", kind: "op", opCue: 9, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "一度止めてPCの反応を待ちます。誰も動かなければ次へ。",
      speeches: [{ speaker: "ベル", lines: ["「えっ！？ ……どうしましょう。今からじゃ、誰にお願いすれば……」"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "2人がテーブルへ接近・依頼", kind: "op", opCue: 10, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "2人がPC側へ歩み寄ります。次を押すと依頼提示ステップへ進みます。",
      speeches: [{ speaker: "タッカー → ベル", lines: ["「おや、あんたら。仕事を探しているのかい？ ちょっと話を聞いてみないか」", "「よかったら、皆さんも！」"] }]
    }
  ];

  const scIntro = getScene("intro");

  const scCave = getScene("cave");
  const scLake = getScene("lake");
  const scWhale = getScene("whale");
  const scEpi = getScene("epilogue");

  const mainCues = [
    {
      cueId: "inn", chapter: "town", group: "01. 導入・街準備", mode: "roleplay", sceneId: "intro",
      title: "モグラの寝床（依頼・街地図）", kind: "image", mediaId: "E01-ST-002", bgm: "m06",
      portraitChoices: ["bell", "tucker", "mob_innkeeper"],
      seNote: "",
      guide: "①ベル → ②タッカー → ③出発先を選ぶ の順に進めます。",
      beats: [
        {
          title: "ベル：空雪花の依頼（10GP）",
          cast: { id: "bell", position: "right", face: "bell_normal", label: "ベルを右に出す" },
          points: [
            "年始のお便りに添える「空雪花」を地下の湖から持ち帰ってほしい。",
            "口頭提示は金貨10枚のみ（少量時の部分達成5枚はDM裏裁定）。",
            "ベルは地図の詳細・月光開花の理由・鯨の全貌を知らない（同行しない）。"
          ],
          scripts: scIntro.scripts.slice(2, 3)
        },
        {
          title: "タッカー：情報買付の上乗せ（群生20GP・地図付き+40GP）",
          cast: { id: "tucker", position: "left", face: "tucker_normal", label: "タッカーを左に出す" },
          points: [
            "まず「10枚じゃ安すぎる」とリアクションし、自分の情報依頼を上乗せする。",
            "群生地20GP・辿り着ける地図付きなら+40GP。珍しい目撃も値をつけて買う（鯨の名・金額は伏せる）。",
            "道の詳細は宿では出さず、次のビートで王立地図院（ニルス）へ繋ぐ。"
          ],
          scripts: scIntro.scripts.slice(3, 4)
        },
        {
          title: "依頼に必要なもの：地下経験の確認と準備先",
          points: [
            "地下に潜ったことがあるか尋ね、西広場の街地図を広げて「湖の場所が分かるか」を聞く。",
            "王立地図院（会員登録は必須級・リフト無料・ニルスに紹介）、伽藍の塔（標本）、市場を提案。"
          ],
          choices: [
            { targetCueId: "map_hall", label: "▶ 王立地図院へ（推奨・地図と道順）", primary: true },
            { targetCueId: "garland_tower", label: "寄り道：伽藍の塔（標本と記録）" },
            { targetCueId: "west_plaza_day", label: "地図院を飛ばして地下へ（HOME降下）" }
          ]
        }
      ],
      speeches: scIntro.scripts.slice(2, 4)
    },
    {
      cueId: "map_hall", chapter: "town", group: "01. 導入・街準備", mode: "roleplay", sceneId: "intro",
      title: "【任意】王立地図院", kind: "image", mediaId: "E01-ST-019", bgm: "city_secrets",
      portraitChoices: ["mob_scholar", "mob_explorer", "mob_citizen"],
      seNote: "",
      guide: "任意訪問。用が済んだら次の行き先を選びます。",
      beats: [
        {
          title: "流通地図（改訂04）の確認",
          cast: { id: "map_scholar", position: "left", label: "地図院の学者を出す" },
          points: [
            "一般流通図（AREA 1 改訂04・GATE 1 手描き淡彩）で R3・R65 周辺の記録を確認できる。",
            "S34 の先（湖）は地図に未記載のため現地確認が必要。"
          ]
        },
        {
          title: "探索者登録の判断（任意）＆ 次の行き先",
          points: [
            "年末は今年分と来年分で20GP/人。PCが自らニルスにタッカーの紹介を伝えたら来年分10GPのみ。今回から会員。代表携行図は共同利用可。"
          ],
          choices: [
            { targetCueId: "west_plaza_day", label: "▶ 地下へ出発（HOME降下）", primary: true },
            { targetCueId: "garland_tower", label: "寄り道：伽藍の塔" },
            { targetCueId: "inn", label: "モグラの寝床へ戻る" }
          ]
        }
      ],
      speeches: [{ speaker: "王立地図院", lines: ["流通地図（改訂04・GATE 1）の確認や会員登録（任意）。"] }]
    },
    {
      cueId: "garland_tower", chapter: "town", group: "01. 導入・街準備", mode: "roleplay", sceneId: "intro",
      title: "【任意】伽藍の塔", kind: "image", mediaId: "E01-ST-021", bgm: "city_secrets",
      portraitChoices: ["mob_scholar", "mob_citizen"],
      seNote: "",
      guide: "任意訪問。用が済んだら次の行き先を選びます。",
      beats: [
        {
          title: "空雪花の標本閲覧",
          cast: { id: "mob_scholar", position: "center", label: "学者を出す" },
          points: [
            "1組5GPか帰還後の観測報告の約束で、開花標本と採集記録3件を閲覧（投影用「空雪花スケッチ」も任意で切替可）。配布しない。",
            "閉じた蕾や月光開花の答え自体は伏せ、現地での観察に委ねる。"
          ],
          scripts: scIntro.scripts.slice(4)
        },
        {
          title: "観測報告の約束 ＆ 次の行き先",
          points: [
            "約束した場合は代表者の名前を記録。見つからなかったという報告でもよい。"
          ],
          choices: [
            { targetCueId: "west_plaza_day", label: "▶ 地下へ出発（HOME降下）", primary: true },
            { targetCueId: "map_hall", label: "寄り道：王立地図院" },
            { targetCueId: "inn", label: "モグラの寝床へ戻る" }
          ]
        }
      ],
      speeches: scIntro.scripts.slice(4)
    },
    {
      cueId: "west_plaza_day", chapter: "home", group: "02. 地下へ降下", mode: "sequence", sceneId: "home",
      title: "西の広場　大昇降機の前", kind: "image", mediaId: "E01-ST-029", bgm: "keep",
      seNote: "", guide: "リフト：会員無料。非会員は初回のみ5GP/人、復路の再徴収なし。地上への最終便は22時。「次へ」で乗り込みます。",
      speeches: [{ speaker: "語り", lines: ["広場の中央に、巨大な木鉄の巻上機がそびえています。"] }]
    },
    {
      cueId: "home_descent", chapter: "home", group: "02. 地下へ降下", mode: "sequence", sceneId: "home",
      title: "HOME　地下への降下", kind: "image", mediaId: "E01-ST-003", bgm: "keep",
      seNote: "",
      guide: "「次へ」で降下ループ開始。頃合いを見て「視界が開ける」で開放。",
      speeches:[{speaker:"語り",lines:["足の裏に、短い震えが伝わります。","地上の明かりが、ゆっくり頭の上に遠ざかっていきます。"]}]
    },
    {
      chapter: "home", group: "02. 地下へ降下", mode: "sequence", sceneId: "home",
      title: "ファーストライト大空洞", kind: "image", mediaId: "E01-ST-023", bgm: "quiet_road",
      seNote: "",
      guide: "降下中は岩壁がループします。「視界が開ける」で開放。遠くを見る人がいたら「汽笛で通過を描写」。",
      speeches:[{speaker:"語り",lines:["そのとき、岩壁が、足元でふっと途切れます。","向こうの桟橋に、人がいます。……その足の下にも、まだ空間が続いています。"]}]
    },
    {
      cueId: "route_zero_plaza", chapter: "home", group: "02. 地下へ降下", mode: "sequence", sceneId: "home",
      title: "ROUTE ZERO 中央広場", kind: "image", mediaId: "E01-ST-024", bgm: "underfield",
      seNote: "",
      guide: "誰に声をかけるか、どこへ向かうかを待つ。先を急ぐなら GATE へ。",
      speeches:[{speaker:"語り",lines:["扉が開くと、すぐそこに食堂の灯り。","荷車が行き交う広場の真ん中に、大きな石がひとつ。","近づくと、石に刻まれているのは、数字の『0』です。"]}]
    },
    {
      chapter: "home", group: "02. 地下へ降下", mode: "roleplay", sceneId: "home",
      title: "NODE:GATE 出入口", kind: "image", mediaId: "E01-ST-004", bgm: "quiet_road",
      portraitChoices: ["mob_citizen", "mob_lamplighter", "mob_explorer"],
      seNote: "",
      guide: "地下探索の起点。隊列と光源を確認して R3 へ出発。",
      beats: [
        {
          title: "携行図を開く → 隊列と灯りを決める",
          cast: { id: "mob_lamplighter", position: "center", label: "灯守を出す" },
          points: [
            "紙の街地図を AREA 1 携行図（改訂04・GATE 1）に替え、GATE 1 に指を置く。道を聞いていれば一行にたどってもらう。",
            "道案内の控え：GATE 1 → R3 → R65 → レムナ谷を過ぎて下った先、GATE 1 側へ折り返す短い踏み分け道（S34）。別の道なら目的を聞く。",
            "「先頭は誰ですか？　灯りは誰が、何番目で持ちますか？」暗視も確認し、R3なら「次へ」。"
          ]
        }
      ],
      speeches: [{ speaker: "語り", lines: ["昇降機を降りると、道は二手です。どちらへ進みますか？"] }]
    },
    {
      chapter: "road", group: "03. 地下街道", mode: "roleplay", sceneId: "road",
      title: "アルデン大街道 R3（区間A）", kind: "image", mediaId: "E01-ST-005", bgm: "quiet_road",
      portraitChoices: ["mob_lamplighter", "mob_citizen", "mob_explorer"],
      defaultSec: "A",
      seNote: "",
      guide: "往路の区間A（GATE〜N103）。PCが物理D100を1回振り、数字を入力。",
      speeches: [{ speaker: "アルデン大街道 R3（情景）", lines: [
        "光苔に縁取られた広い地下街道。年の瀬の帰還者や灯守、運搬人が行き交う日常の道。"
      ]}]
    },
    {
      chapter: "road", group: "03. 地下街道", mode: "roleplay", sceneId: "road",
      title: "R65 文明の外縁（区間B〜C）", kind: "image", mediaId: "E01-ST-006", bgm: "quiet_road",
      portraitChoices: ["mob_explorer", "mob_lamplighter"],
      defaultSec: "B",
      seNote: "",
      guide: "区間B・CでD100を各1回。レムナ谷を過ぎて下った先の短い踏み分け道 S34 から洞窟へ。",
      speeches: [{ speaker: "R65 外縁 → 横道 S34（情景）", lines: [
        "人の気配がまばらになり、整備された道の外側に手つかずの自然岩が広がる。",
        "レムナ谷を過ぎて下った先、GATE 1 側へ折り返す短い踏み分け道 S34 が口を開けている。"
      ]}]
    },
    {
      chapter: "cave", group: "04. 洞窟の巨狼", mode: "combat", sceneId: "cave",
      title: "洞窟の接近通路（巨狼）", kind: "image", mediaId: "E01-ST-008", bgm: "dungeon",
      seNote: "",
      guide: "まず回避か戦闘かを判定。戦闘時は数値入力＋Enterで減算。",
      speeches: scCave.scripts
    },
    {
      chapter: "lake", group: "05. 地底湖", mode: "roleplay", sceneId: "lake",
      title: "地底湖", kind: "image", mediaId: "E01-ST-010", bgm: "underfield",
      portraitChoices: ["mob_explorer", "mob_scholar"], seNote:"",
      speeches: scLake.scripts
    },
    {
      chapter: "whale", group: "06. 鯨・上映", mode: "combat", sceneId: "whale",
      title: "年渡の鯨 → 外部VLC上映", kind: "image", mediaId: "E01-ST-010", bgm: "silent",
      seNote: "",
      guide: "低空接近で20秒。目撃と行動によって、上映の時機を選ぶ。",
      beats: [
        { id: "timer", title: "20秒カウント開始" },
        { id: "link", title: "上映接続台詞（A / B / C / D）を選ぶ" },
        { id: "vlc", title: "黒画面＆無音にして VLC 上映へ" }
      ],
      speeches: scWhale.scripts
    },
    {
      chapter: "epilogue", group: "07. 終幕", mode: "sequence", sceneId: "epilogue",
      title: "ラウルの製本工房（終幕）", kind: "image", mediaId: "E01-ST-017", bgm: "m06",
      portraitChoices: ["raul", "bell"],
      seNote: "",
      guide: "①朗読＆カード手渡し → ②30秒事務精算で締め。",
      beats: [
        {
          id: "read",
          title: "朗読 ＆ 実物カード手渡し",
          cast: { id: "raul", position: "center", face: "raul_normal", label: "ラウルを出す" }
        },
        {
          id: "settle",
          title: "30秒事務精算（合計GP・4人割）"
        }
      ],
      speeches: scEpi.scripts
    }
  ];

  TIMELINE = session.arrange(opCues, mainCues, state);
}

// Never put transition progress in the saved table or its history.
let descentStartedAt = null;
let departureBus = null;
let directFilm = null;
let filmRequestSeq = 0;
let dmFilmAudio = null;

function hasLocalA10() {
  return Boolean(ASSETS?.a10Film?.available && ASSETS?.a10Film?.url);
}

function formatFilmClock(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function stopDmFilmAudio() {
  if (!dmFilmAudio) return;
  try { dmFilmAudio.pause(); dmFilmAudio.currentTime = 0; } catch (_) {}
}

function clearDirectFilmTimers() {
  if (!directFilm) return;
  clearTimeout(directFilm.startTimer);
  clearTimeout(directFilm.silenceTimer);
  directFilm.startTimer = null;
  directFilm.silenceTimer = null;
}

function sendFilmCommand(command, extra = {}) {
  const payload = { command, request: directFilm?.requestId, ...extra };
  if (bc) bc.postMessage({ type: "film-command", payload });
  else {
    try { localStorage.setItem("e01_film_command", JSON.stringify({ ...payload, at: Date.now() })); } catch (_) {}
  }
}

function enterVlcFallback(reasonToast = "黒画面＆全ミュート完了 → 外部VLCで『空に降る雪』を上映") {
  const wasFilm = Boolean(directFilm?.active);
  const wasBlackout = wasFilm ? directFilm.wasBlackout : state.blackout;
  const wasMuted = wasFilm ? directFilm.wasMuted : bgm.muted;
  if (wasFilm) {
    sendFilmCommand("stop");
    clearDirectFilmTimers();
    stopDmFilmAudio();
    directFilm = null;
  }
  finale = false;
  stopCountdown();
  state.wasBlackout = wasBlackout;
  state.projectionHold = true;
  state.wasMuted = wasMuted;
  state.blackout = true;
  bgm.setMute(true);
  bgm.stopAll();
  ambience.stopAll();
  pendingBgmCue = null;
  sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
  showToast(reasonToast);
}

function startDirectFilm(origin = "lake") {
  if (navigationBlocked() || state.screened) return;
  if (!hasLocalA10()) {
    enterVlcFallback("A10動画が未配置のため外部VLCモードへ切替ました");
    return;
  }
  if (!projectorConnected) {
    enterVlcFallback("投影窓が未接続のため外部VLCモードへ切替ました");
    return;
  }
  finale = false;
  towerStudy = false;
  stopCountdown();
  pendingBgmCue = null;
  renderBgmPromptBar();
  const cur = TIMELINE[state.cueIndex];
  const wasBlackout = state.blackout;
  const wasMuted = bgm.muted;
  state.blackout = false;
  state.manualBlackout = false;
  // Smooth fade-out of BGM and ambience instead of an abrupt cut.
  bgm.transitionTo("silent");
  ambience.update({ ...ambience.mix, enabled: false });
  const reqId = ++filmRequestSeq;
  directFilm = {
    active: true,
    requestId: reqId,
    status: "starting",
    origin,
    src: ASSETS.a10Film.url,
    stillMediaId: state.picture || cur?.mediaId || "E01-ST-010",
    currentTime: 0,
    duration: ASSETS.a10Film.durationSec || 81.25,
    mutedInProjector: false,
    wasBlackout,
    wasMuted,
    startTimer: null,
    silenceTimer: null
  };
  if (!dmFilmAudio) {
    dmFilmAudio = document.createElement("audio");
    dmFilmAudio.preload = "metadata";
  }
  if (dmFilmAudio.getAttribute("src") !== directFilm.src) dmFilmAudio.src = directFilm.src;
  directFilm.silenceTimer = setTimeout(() => {
    if (directFilm?.active && directFilm.requestId === reqId) {
      bgm.stopAll();
    }
  }, 1800);
  directFilm.startTimer = setTimeout(() => {
    if (directFilm?.active && directFilm.requestId === reqId && directFilm.status === "starting") {
      enterVlcFallback("A10の再生開始が応答しないため外部VLCモードへ自動切替しました");
    }
  }, 5000);
  broadcastProjector(projectionFor(cur));
  renderTopBar();
  renderWorkspace();
  showToast("『空に降る雪』A10 を直接上映中（[B]で即停止・暗転）");
}

function finishDirectFilm({ markScreened = true, returnPicture } = {}) {
  if (!directFilm?.active) return;
  const { origin, wasBlackout, wasMuted } = directFilm;
  sendFilmCommand("stop");
  clearDirectFilmTimers();
  stopDmFilmAudio();
  directFilm = null;
  bgm.setMute(!!wasMuted);
  if (markScreened) {
    state.screened = state.whaleLink;
    if (origin === "lake") {
      const targetPic = returnPicture !== undefined ? returnPicture : "E01-ST-015";
      if (targetPic === "E01-ST-015") state.scattered = true;
      state.blackout = !!wasBlackout;
      jumpToChapter("return", { returnPicture: targetPic });
      showToast(targetPic === "E01-ST-015"
        ? "『空に降る雪』上映終了 → 静かな湖（015）へ自動復帰"
        : "『空に降る雪』上映終了 → 湖畔へ戻りました");
      return;
    }
    state.blackout = !!wasBlackout;
    sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
    showToast("『空に降る雪』上映終了 → 工房へ戻りました");
    return;
  }
  state.blackout = !!wasBlackout;
  sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
  showToast("A10 直接上映を中断しました");
}

function abortDirectFilmToBlackout() {
  if (!directFilm?.active) return;
  const wasMuted = directFilm.wasMuted;
  sendFilmCommand("stop");
  clearDirectFilmTimers();
  stopDmFilmAudio();
  directFilm = null;
  state.blackout = true;
  state.manualBlackout = true;
  bgm.stopAll();
  ambience.stopAll();
  bgm.setMute(!!wasMuted);
  sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
  showToast("A10 即停止 → 黒画面・無音 [B]");
}

function handleFilmEvent(ev) {
  if (!directFilm?.active || ev?.request !== directFilm.requestId) return;
  if (ev.event === "playing" || ev.event === "autoplay-muted") {
    clearTimeout(directFilm.startTimer);
    directFilm.startTimer = null;
    const changed = directFilm.status !== "playing" || directFilm.mutedInProjector !== (ev.event === "autoplay-muted" || !!ev.muted);
    directFilm.status = "playing";
    directFilm.currentTime = Number(ev.currentTime) || 0;
    if (Number.isFinite(ev.duration) && ev.duration > 0) directFilm.duration = ev.duration;
    directFilm.mutedInProjector = ev.event === "autoplay-muted" || !!ev.muted;
    if (directFilm.mutedInProjector && dmFilmAudio) {
      dmFilmAudio.muted = bgm.muted;
      try { dmFilmAudio.currentTime = directFilm.currentTime; } catch (_) {}
      dmFilmAudio.play().catch(() => {});
    }
    if (changed) renderWorkspace();
    else {
      const clock = document.getElementById("filmClock");
      if (clock) clock.textContent = `${formatFilmClock(directFilm.currentTime)} / ${formatFilmClock(directFilm.duration)}`;
    }
    return;
  }
  if (ev.event === "paused") {
    directFilm.status = "paused";
    directFilm.currentTime = Number(ev.currentTime) || directFilm.currentTime;
    if (dmFilmAudio) { try { dmFilmAudio.pause(); } catch (_) {} }
    renderWorkspace();
    return;
  }
  if (ev.event === "progress") {
    directFilm.currentTime = Number(ev.currentTime) || 0;
    if (Number.isFinite(ev.duration) && ev.duration > 0) directFilm.duration = ev.duration;
    const clock = document.getElementById("filmClock");
    if (clock) clock.textContent = `${formatFilmClock(directFilm.currentTime)} / ${formatFilmClock(directFilm.duration)}`;
    if (directFilm.mutedInProjector && dmFilmAudio && !dmFilmAudio.paused &&
        Math.abs((dmFilmAudio.currentTime || 0) - directFilm.currentTime) > 0.45) {
      try { dmFilmAudio.currentTime = directFilm.currentTime; } catch (_) {}
    }
    return;
  }
  if (ev.event === "ended") {
    finishDirectFilm({ markScreened: true });
    return;
  }
  if (ev.event === "error") {
    enterVlcFallback("A10再生エラーのため外部VLCモードへ自動切替しました");
  }
}
// Projection feedback is transient. Never replay a saved error or a previous shot's reply.
let imageRequest = Date.now();
let sentMediaId = null;
let failedRequest = null;
const projectionError = document.getElementById("projectionError");
function finishDescent() {
  // Release the continuous lift only on the DM’s cue.
  // This is the outgoing 003 scene only; don't mute the new ambience.
  departureBus?.disconnect();
  departureBus = null;
  descentStartedAt = null;
  renderMicroDock();
}
function broadcastProjector(payload) {
  if (payload.mode !== "webapp") stopLine();
  if (payload.mode === "webapp" || payload.mediaId === "E01-ST-002") {
    payload.innClosed = state.innClosed;
    payload.motion = motionAllowed();
  }
  imageRequest++;
  // A reconnect must change the serialized payload in the storage-only transport.
  if (payload.mode === "image" || payload.mode === "tower-study" || (payload.mode === "webapp" && !bc)) {
    payload.imageRequest = imageRequest;
  }
  if (payload.mediaId !== sentMediaId) projectionError.hidden = true;
  sentMediaId = payload.mediaId;
  if (descentStartedAt !== null && !payload.descentAt && !payload.descending) finishDescent();
  try { localStorage.setItem(PROJ_STORAGE_KEY, JSON.stringify(payload)); } catch (_) {}
  if (bc) bc.postMessage({ type: "set-state", payload });
}

function supportsPortraits(cue) {
  return cue.mode === "roleplay" || cue.chapter === "epilogue" || cue.chapter === "cave" ||
    ["west_plaza_day", "route_zero_plaza"].includes(cue.cueId);
}

function defaultPortraitsFor(cue, picture = state.picture) {
  if (!cue || state.skippedVisit || !DATA?.portraits) return [];
  const make = (id, position, face) => {
    const faces = DATA.portraits[id]?.faces;
    if (!faces) return null;
    return { id, position, face: Object.hasOwn(faces, face) ? face : Object.keys(faces)[0], flip: false };
  };
  // Bind only registered people/objects; never substitute an unrelated actor.
  const preset = {map_hall:"map_scholar", garland_tower:"mob_scholar",
    west_plaza_day:"station_guide", route_zero_plaza:"route_guide"}[cue.cueId];
  if (preset && (!picture || picture === cue.mediaId))
    return [make(preset, "left")].filter(Boolean);
  if (cue.chapter === "cave" && (picture || cue.mediaId) === "E01-ST-008" && state.art.clues === 1)
    return [make("cave_traces", "center")].filter(Boolean);
  if (cue.chapter === "cave" && rescue.active(state.rescue))
    return [make("liv","center")].filter(Boolean);
  if (cue.chapter === "cave" && picture === "E01-ST-009v" && state.art.wolf && !state.rescue.phase)
    return [make("great_wolf", "center")].filter(Boolean);
  if (cue.chapter === "road") {
    const ids = (roadEncounter()?.portraitIds || []).filter(id => DATA.portraits[id]).slice(0, 2);
    return ids.map((id,i)=>make(id, i ? "right" : "left"));
  }
  if (cue.cueId === "inn") {
    return [make("tucker", "left", "tucker_normal"), make("bell", "right", "bell_normal")].filter(Boolean);
  }
  if (cue.chapter === "return" && (picture === "E01-ST-016" || (picture === "E01-ST-024" && state.latePickup))) {
    if (state.latePickup) return [make("tucker","left","tucker_normal"), make("bell","right","bell_normal")].filter(Boolean);
    return [make("bell", "right", "bell_normal")].filter(Boolean);
  }
  if (cue.chapter === "epilogue") {
    return [make("raul", "center", "raul_normal"), make("bell", "right", "bell_normal")].filter(Boolean);
  }
  return [];
}

function roadEncounter() {
  const value = Number(state.roadRoll);
  if (!Number.isInteger(value) || value < 1 || value > 100) return null;
  return DATA.encounters[state.roadSec]?.find(row => row.lo <= value && value <= row.hi) || null;
}

// Only committed actors are sent to the audience. No result, DC, or script is broadcast.
function commitRoadCast(cue, toggle = false) {
  if (cue !== TIMELINE[state.cueIndex] || cue.chapter !== "road" || state.blackout || state.projectionHold || state.pinnedMediaId) return;
  const wanted = defaultPortraitsFor(cue);
  const showing = wanted.length && wanted.length === state.portraits.length &&
    wanted.every(p => state.portraits.some(live => live.id === p.id));
  state.portraits = toggle && showing ? [] : wanted;
  saveState();
  broadcastProjector(projectionFor(cue));
  const switcher = document.querySelector("[data-encounter-cast]");
  if (switcher) {
    switcher.setAttribute("aria-pressed", String(!!state.portraits.length));
    const names = (roadEncounter()?.cast || []).join("・");
    switcher.textContent = (state.portraits.length ? "立ち絵を隠す" : "立ち絵を表示") + (names ? "：" + names : "");
  }
}

function beforeReturnExit(cue) {
  return cue.chapter === "return" && (arrivalTimer !== null || !!state.pinnedMediaId ||
    !(state.picture === "E01-ST-016" || (state.picture === "E01-ST-024" && state.latePickup)));
}

// A temporary painting may have its own zoom. Leave the adventure camera untouched.
function cameraKey() {
  return state.pinnedMediaId ? "pinnedCamId" : "activeCamId";
}

const workshopRoomC = "/assets/workshop/E01-ST-017-C.webp";

// Only the costume and pose are public. Never send a beat, dialogue, consent,
// speaker notes or the decision behind an entrance to the spectator window.
function conversationActor(person, cue) {
  if (!state.guided || !motionAllowed() || state.pinnedMediaId || !["bell","tucker"].includes(person.id)) return person;
  let pose;
  const bell = person.id === "bell";
  if (cue.cueId === "inn") {
    pose = state.beatIndex === (bell ? 0 : 1) ? "explain" : "idle";
  } else if (cue.chapter === "return") {
    pose = bell && !state.latePickup && state.flower === "unknown" ? "wave" : "idle";
  } else if (cue.chapter === "epilogue") {
    pose = bell && state.workshopStep === "door" && !state.beatIndex ? "explain" : "idle";
  }
  if (pose && state.portraits.at(-1)?.id !== person.id) pose = "idle";
  return pose ? {...person, pose} : person;
}

function projectionFor(cue) {
  if (finale && canShowFinale(cue)) {
    if (finale === "workshop" && canShowWorkshopFinale(cue)) {
      return { mode: "image", mediaId: "E01-ST-017", src: workshopRoomC,
        workshopVariant: "ensemble", motion: false, finale: true };
    }
    return { mode: "image", mediaId: "E01-FIN", src: "/assets/title-living/plate.webp", motion: false, finale: true };
  }
  if (state.blackout || ascending) return { mode: "blackout" };
  if (directFilm?.active) return { mode: "film", src: directFilm.src, filmRequest: directFilm.requestId, mediaId: directFilm.stillMediaId || "" };
  if (towerStudy && cue.cueId === "garland_tower") return { mode: "tower-study" };
  if (cue.kind === "op" && !state.pinnedMediaId) {
    const frame = ver4.snapshot();
    const overlay = {
      ...(frame?.caption ? { caption: frame.caption, captionBand: true } : {}),
      ...(frame?.titleCard ? { titleCard: frame.titleCard } : {})
    };
    if (frame?.black) return { mode: "blackout", ...overlay };
    if (frame?.still) {
      const mediaId = "E01-ST-" + frame.still;
      const src = getStillUrl(mediaId);
      if (src) return { mode: "image", mediaId, src, motion: motionAllowed(), crystalGlow: frame.crystalGlow, ...overlay };
      return { mode: "blackout", ...overlay };
    }
    return { mode: "webapp", motion: motionAllowed(), opCue: cue.opCue, ver4: frame, ...overlay, party: state.party.map(({name,role,intro})=>({name,role,intro:intro||""})), url: ASSETS.openingStageUrl || "/opening-stage.html" };
  }
  const hideWolf = cue.chapter === "cave" && state.guided && state.wolfResult && state.wolfResult !== "吐き出し";
  const portraits = state.pinnedMediaId !== "town-map" && supportsPortraits(cue) && !beforeReturnExit(cue)
    ? state.portraits.filter(p => !hideWolf || p.id !== "great_wolf").map(p => conversationActor(p,cue)) : [];
  let mediaId = state.pinnedMediaId || state.picture || cue.mediaId;
  if (cue.chapter === "return" && /^E01-ST-01[0-35]$/.test(mediaId) &&
      !session.returnShotAllowed(state, mediaId.endsWith("015") ? "015" : "010")) mediaId = "";
  else if (mediaId === "E01-ST-015" && cue.chapter !== "return") mediaId = cue.mediaId;
  if (mediaId) {
    const cam = DATA.livingWorld?.cameras?.[mediaId]?.find(c => c.id === state[cameraKey()]);
    const inWorkshopC = cue.chapter === "epilogue" && !state.skippedVisit &&
      mediaId === "E01-ST-017" && !state.pinnedMediaId && !cam?.transform;
    const src = inWorkshopC ? workshopRoomC : getStillUrl(mediaId);
    // Discovery notes and the pre-cover lamp state are for the DM only.
    const { clues, wolf, beforeCover, ...visual } = state.art;
    const homeFrame = cue.chapter === "home" && mediaId === "E01-ST-023" && !state.pinnedMediaId
      ? getStillUrl("E01-ST-003") : undefined;
    const clueCaptions = {
      1: "濃い獣の臭い。噛み砕かれた骨に、太い灰色の毛が絡んでいる。",
      2: "湿った岩壁に残る深い擦れ痕のそばに、千切れた革紐が引っかかっている。",
      3: "南の窪みに、引き裂かれた革袋と干し肉の破片、ちぎれた星路教会の組み紐飾り、そして深い爪痕が残されている。"
    };
    const clueCaption = (!state.pinnedMediaId && mediaId === "E01-ST-008" && clueCaptions[clues]) ? clueCaptions[clues] : "";
    const keepLoop = descentStartedAt !== null && motionAllowed() && cue.chapter === "home" && mediaId === "E01-ST-023" && !state.pinnedMediaId;
    const lake = (motionAllowed() && !state.pinnedMediaId && /^E01-ST-(?:010b?|012b?|013|015)$/.test(mediaId)) ? {
      anomaly: cue.chapter === "whale" ? "approach" : (cue.chapter === "lake" && state.beatIndex === 4 ? "ripple" : null),
      anomalyProgress: cue.chapter === "whale" ? Math.max(0, Math.min(1, (20 - state.timerSec) / 20))
        : (cue.chapter === "lake" && state.beatIndex === 4 ? 0.08 : 0),
      anomalyRunning: Boolean(cue.chapter === "whale" && timerRunning),
      anomalyPaused: Boolean(cue.chapter === "whale" && !timerRunning && state.timerSec > 0 && state.timerSec < 20),
      ...(mediaId === "E01-ST-015" ? { afterglow: true, afterglowAt: lakeAfterglowAt } : {})
    } : undefined;
    const preloadFilm = (hasLocalA10() && !state.screened && ["lake", "whale", "epilogue"].includes(cue.chapter))
      ? ASSETS.a10Film.url : undefined;
    const preloadFilmMode = preloadFilm ? (cue.chapter === "whale" ? "auto" : "metadata") : undefined;
    if (src) return { mode: "image", src, mediaId, homeFrame,
      ...(keepLoop ? { descentAt: descentStartedAt, descending: true } : {}),
      ...(preloadFilm ? { preloadFilm, preloadFilmMode } : {}),
      // The bone-and-fur cut-in fills the lower centre. Keep its descriptive text above it.
      ...(clueCaption ? { caption: clueCaption, captionAtTop: portraits.some(p => p.id === "cave_traces") } : {}),
      ...(inWorkshopC ? { workshopVariant: "ensemble" } : {}),
      ...(lake ? { lake } : {}), art:state.pinnedMediaId?{}:{...visual,mossOff:!!state.mossOff}, motion: motionAllowed(), portraits, cameraTransform: cam?.transform || "", video: Boolean(DATA.livingWorld?.videos?.includes(mediaId)) };
  }
  if (mediaId && (state.pinnedMediaId === "town-map" || portraits.length)) return { mode: "blackout" };
  return supportsPortraits(cue) ? { mode: "portraits", portraits } : { mode: "blackout" };
}

function publishCue(cue, silent, descend = false) {
  if (cue.opCue === 0) oldOpening = false;
  ver4.sync(useVer4() ? cue.opCue : undefined);
  if (state.blackout || state.pinnedMediaId || state.projectionHold) ver4.pause();
  changeLine(cue.opCue, motionAllowed(), silent);
  if (cue.opCue >= 6 && !state.blackout && !state.pinnedMediaId) state.innClosed = true;
  const projection = projectionFor(cue);
  if (descend && projection.motion && projection.mediaId === "E01-ST-023") {
    projection.descentAt = Date.now();
    projection.descending = true;
    // Loop continuously until the DM presses "視界が開ける" (no auto timeout).
    descentStartedAt = projection.descentAt;
    // Use the outgoing machinery bus before it fades. Never queue a late resume.
    if (ambience.ctx?.state === "running" && ambience.scene?.id === "E01-ST-003") {
      departureBus = ambience.scene.bus;
      ambience.playLivingCue("chain");
    }
  }
  broadcastProjector(projection);
  if (projection.mode === "webapp" && !projection.ver4) {
    setTimeout(() => {
      if (bc && TIMELINE[state.cueIndex] === cue && !state.blackout && !state.pinnedMediaId) {
        bc.postMessage({ type: "op-command", payload: { command: "cue", cue: cue.opCue, silent } });
      }
    }, 60);
  }
}

function ambienceFor(cue) {
  if (!cue || state.blackout || directFilm?.active) return null;
  if (ascending) return "E01-ST-024";
  if (cue.kind === "op" && cue.opCue === 0) return null;
  const output = projectionFor(cue);
  if (output.mode === "blackout" || output.mediaId === "town-map") return null;
  if (cue.opCue === 1 && ver4.snapshot()?.cut === 6) return "E01-ST-002";
  if (output.mode === "tower-study") return cue.mediaId;
  if (output.mode === "image") {
    if(["007v","009v","012v"].includes(output.mediaId.slice(7)))return output.mediaId;
    if(["027","028","tower-flower-sketch"].includes(output.mediaId.slice(7)))return output.mediaId.endsWith("027")?"E01-ST-001":"E01-ST-021";
    if (getMedia(output.mediaId)?.tier === 3) return cue.chapter === "return" ? "ripples" : "lake";
    return output.mediaId;
  }
  if (output.mode === "webapp") return cue.thumb;
  return cue.chapter === "lake" || cue.chapter === "whale" ? "lake" : null;
}

function renderFoleyStatus() {
  const status = document.getElementById("foleyStatus");
  const toggle = document.getElementById("foleyEnabled");
  toggle.checked = state.foleyEnabled;
  toggle.disabled = !state.ambienceEnabled;
  const text = !state.ambienceEnabled ? "環境SEはオフです" :
    !state.foleyEnabled ? "合成音のみ" : {
      idle: "音声解禁後に読み込みます",
      loading: "読込中は合成音のみ",
      ready: "紙・布・木・金属・足音・鯨・狼・魔石に使用",
      failed: "素材を読めないため合成音で再生。オフ→オンで再試行"
    }[ambience.foleyState];
  if (status.textContent !== text) status.textContent = text;
}

function syncAmbience() {
  const presetId = ambienceFor(TIMELINE[state.cueIndex]);
  ambience.update({
    presetId, enabled: state.ambienceEnabled && !directFilm?.active, volume: state.ambienceVolume,
    muted: bgm.muted, ducked: bgm.ducked || bgm.speaking, blackout: state.blackout,
    duckingGain: bgm.duckingGain, foley: state.foleyEnabled
  });
  renderFoleyStatus();
  const button = document.getElementById("btnManualSe");
  if (button) button.disabled = bgm.muted || state.blackout;
  const stoneBtn = document.getElementById("btnManastoneSe");
  if (stoneBtn) stoneBtn.disabled = bgm.muted || state.blackout;
}

function sceneBgm(cue) {
  if (rescue.active(state.rescue)) return "silent";
  if (cue.chapter === "cave" && state.guided && state.wolfResult && state.wolfResult !== "吐き出し") return "dungeon";
  if (state.autoScore && cue.chapter === "cave" && state.caveTab === "combat") return "duel";
  if (state.guided && cue.chapter === "lake" && state.beatIndex === 4) return "silent";
  if (cue.chapter === "return") {
    if (arrivalTimer !== null || state.picture === "E01-ST-024") return "silent";
    if (state.picture === "E01-ST-029") return "plaza";
    if (["E01-ST-006", "E01-ST-004"].includes(state.picture)) return "underfield";
    if (state.picture === "E01-ST-016") return "theme";
  }
  return cue.bgm;
}

// Only the score fades. The lake bed and the DM's mute/duck settings stay intact.
function fadeMusic() {
  pendingBgmCue = null;
  renderBgmPromptBar();
  bgm.transitionTo("silent");
}

function evaluateBgmProposal(cue) {
  if (!cue || !cue.bgm || cue.bgm === "keep") {
    pendingBgmCue = null;
    renderBgmPromptBar();
    return;
  }
  const currentId = bgm.currentTrackId || "silent";
  pendingBgmCue = cue.bgm !== currentId ? cue.bgm : null;
  renderBgmPromptBar();
}

function renderBgmPromptBar() {
  const bar = document.getElementById("bgmPromptBar");
  if (!bar) return;
  if (!pendingBgmCue || state.blackout) {
    bar.hidden = true;
    return;
  }
  const isSilent = pendingBgmCue === "silent";
  const missingFile = !isSilent && !ASSETS.bgm[pendingBgmCue];
  const targetName = isSilent ? "無音（フェードアウト）" : trackShortName(pendingBgmCue);
  const curName = bgm.currentTrackId ? trackShortName(bgm.currentTrackId) : "無音";

  document.getElementById("bgmPromptMissingBadge").hidden = !missingFile;
  document.getElementById("btnApplySuggestedBgm").disabled=missingFile;
  document.getElementById("bgmPromptText").textContent = missingFile
    ? `推奨「${targetName}」（音源未配置）`
    : `${curName}　→　${targetName}`;
  document.getElementById("btnApplySuggestedBgm").textContent = "切り替える";
  bar.hidden = false;
}

function sendCurrentCueToProjector({ silent = false, checkBgmProposal = true, descend = false } = {}) {
  const cue = TIMELINE[state.cueIndex];
  if (!cue) return;
  validateWhaleStep(cue);
  if (state.blackout || state.pinnedMediaId || cue.chapter !== "return" || state.picture !== "E01-ST-016")
    cancelArrival();

  if (state.blackout) state.portraits = [];
  publishCue(cue, silent, descend);
  syncAmbience();
  if (state.blackout) {
    fadeMusic();
  } else if (!state.pinnedMediaId && checkBgmProposal) {
    const track = sceneBgm(cue);
    if (track === "silent") fadeMusic();
    else if (
      (state.autoScore && track && track !== "keep" && (cue.chapter !== "op" || cue.opCue <= 1)) ||
      (cue.chapter === "cave" && track === "dungeon") ||
      (cue.chapter === "return" && state.picture === "E01-ST-016" && track === "theme") ||
      (bgm.currentTrackId === "duel" && track && track !== "keep" && track !== "duel")
    ) {
      pendingBgmCue = null;
      renderBgmPromptBar();
      if ((bgm.pending || bgm.currentTrackId !== track) && ASSETS.bgm[track]) bgm.transitionTo(track);
      else if (!ASSETS.bgm[track]) evaluateBgmProposal({ bgm: track });
    } else evaluateBgmProposal({ bgm: track });
  }

  saveState();
  renderAll();
  revealScriptGuide();
}

// Narrow layouts share a scroller across scenes. After a shot change or a
// speaker entrance, don't leave the new cue above the viewport. Never open it.
function revealScriptGuide() {
  const ws = document.getElementById("workspace");
  if (!ws.scrollTop || reader.isOpen()) return;
  const trigger = ws.querySelector("#liveScriptTrigger");
  if (trigger && trigger.getBoundingClientRect().top < ws.getBoundingClientRect().top) {
    (trigger.closest(".line-guide") || trigger).scrollIntoView({ block: "nearest" });
  }
}

function stopCountdown(){
  clearInterval(timerHandle);timerRunning=false;
}
function navigationBlocked() {
  if (state.projectionHold) return true;
  if (directFilm?.active) {
    showToast("A10 上映中です。一時停止・中断または [B] 黒画面で操作してください");
    return true;
  }
  if (rescue.active(state.rescue)) {
    showToast("救援中です。手当てと返事を確認するか、救援を一手戻してください");
    return true;
  }
  if (!state.manualBlackout) return false;
  showToast("暗転中。場面は変わっていません。「投影復帰」（B）で元の画面へ");
  return true;
}

function goToCue(idx, { silent = false, descend = false, returnPicture, section, rescueRoute, viaRoad } = {}) {
  if (navigationBlocked()) return;
  reader.close({ restore: false });
  towerStudy = false;
  finale = false;
  unlockAudio();
  const nextIndex = Math.max(0, Math.min(TIMELINE.length - 1, idx));
  const nextCue = TIMELINE[nextIndex];
  // Keep only the lake view actually revealed at the table, never an insert or the aftermath.
  const from = TIMELINE[state.cueIndex];
  if (from?.chapter === "cave" && nextCue.chapter !== "cave") wolfDamageDraft = "";
  const lakeView = state.picture || from?.mediaId;
  const observedLake = ["lake", "whale"].includes(from?.chapter) && !state.pinnedMediaId && !state.blackout && /^E01-ST-01[0-3](?:[a-c])?$/.test(lakeView);
  const keepLake = observedLake && (
    (nextCue.chapter === "whale" && from?.chapter === "lake") ||
    (nextCue.chapter === "return" && returnPicture === undefined &&
      (from?.chapter === "lake" || state.whaleLink !== "B"))
  );
  if (state.cueIndex !== nextIndex || state.skippedVisit) {
    rememberView(rescueRoute);
    state.skippedVisit=false;state.workshopStep='door';
    state.beatIndex = 0;
    stopCountdown();
    if(!keepLake){state.picture="";state.art={};}
    if (nextCue.chapter === "return") {
      state.latePickup = false;
      // The default film branch isn't proof that the party reached the lake.
      state.returnOrigin = returnPicture !== undefined || (from?.chapter === "whale" && !pendingWhaleChoice(state)) ? "whale"
        : from?.chapter === "lake" || observedLake ? "lake" : "away";
      state.picture = (rescueRoute === "return" || viaRoad) ? "E01-ST-006" : returnPicture ?? (keepLake ? lakeView : "");
      if (state.picture === "E01-ST-015") lakeAfterglowAt = Date.now();
      if (state.returnOrigin === "away") state.beatIndex = 1;
    }
    if(nextCue.chapter==="cave")state.caveTab="avoid";
    state.qaQuery="";state.qaTag="scene";
    if (nextCue?.defaultSec) {
      state.roadSec = section || nextCue.defaultSec;
      state.roadRoll = state.rolls[state.roadSec]||"";
    }
    state.portraits = defaultPortraitsFor(nextCue, state.picture);
  }
  if (nextCue?.cueId && !state.visitedCues.includes(nextCue.cueId)) {
    state.visitedCues.push(nextCue.cueId);
  }
  state.blackout = false;
  state.pinnedMediaId = null;
  if (!keepLake) state.activeCamId = "wide";
  state.cueIndex = nextIndex;
  sendCurrentCueToProjector({ silent, checkBgmProposal: true, descend });
}

function goToCueById(cueId) {
  const idx = TIMELINE.findIndex(c => c.cueId === cueId);
  if (idx >= 0) goToCue(idx, { silent: false });
}

function jumpToChapter(chapterId, options) {
  // A direct chapter jump still means the lift itself. The on-foot route visits 029 first.
  const idx = TIMELINE.findIndex(c => c.chapter === chapterId && c.cueId !== "west_plaza_day");
  if (idx < 0) return;
  goToCue(idx, options);
}

// R65 has two encounter sections but a single painting. Keep the projection still.
function nextR65Section(cur) {
  return cur.defaultSec === "B" && ({ A: "B", B: "C" })[state.roadSec];
}
function selectRoadSection(section) {
  if (state.roadSec === section) return;
  if (state.guided) {
    if (state.blackout || state.pinnedMediaId || state.projectionHold) return;
    const index = TIMELINE.findIndex(c => c.defaultSec === (section === "A" ? "A" : "B"));
    if (index !== state.cueIndex) return goToCue(index, {section});
  }
  rememberView();
  state.roadSec = section;
  state.roadRoll = state.rolls[section] || "";
  commitRoadCast(TIMELINE[state.cueIndex]);
  saveState();
  renderAll();
  revealScriptGuide();
}

function needsCaveExitConfirm(cur) {
  return cur.chapter === "cave" && state.picture !== "E01-ST-012v";
}

// A legacy save, a Back entry or a switch from free play can reach the
// screening step with only the default A. Preserve a running screening.
function validateWhaleStep(cue) {
  if (cue?.chapter === "whale" && state.beatIndex === 2 &&
      !state.projectionHold && pendingWhaleChoice(state)) state.beatIndex = 1;
}

function setPlayback(guided) {
  state.guided = guided;
  state.autoScore = guided;
  validateWhaleStep(TIMELINE[state.cueIndex]);
  if (TIMELINE[state.cueIndex].chapter === "epilogue") session.validateWorkshopStep(state);
  saveState();
}

function playStep(step, cur) {
  const press = selector => document.querySelector(selector)?.click();
  switch (step.action) {
    case "beat": return selectBeat(cur, step.value);
    case "route": return openDestinations(cur);
    case "shot": return press('[data-shot="' + step.value + '"]');
    case "study": return setTowerStudy(true);
    case "wolf": return press('[data-art="wolf"]');
    case "whale": return jumpToChapter("whale");
    case "checkLift": return document.getElementById("latePickup")?.scrollIntoView({block:"center"});
    case "unpin": return togglePinMedia(state.pinnedMediaId);
    case "flowers": {
      // Repeated Space on the main action must not choose a player's answer.
      const group = document.querySelector(".gift");
      group?.focus({preventScroll:true});
      group?.scrollIntoView({block:"center"});
      return;
    }
  }
}

function advanceNext(guidedStart = true, skipRoll = false) {
  if(state.projectionHold||arrivalTimer!==null||document.getElementById("destination").open)return;
  const cur = TIMELINE[state.cueIndex];
  if (awaitingDeclarations(cur)) return;
  const now = performance.now();
  if (now - lastAdvanceMs < ADVANCE_DEBOUNCE_MS) return;
  lastAdvanceMs = now;

  if (isStandby()) {
    setPlayback(guidedStart !== false);
    state.blackout = false;
    unlockAudio();
    sendCurrentCueToProjector({ silent: false, checkBgmProposal: true });
    showToast("開演！タイトル画面を投影しました");
    return;
  }

  if(state.blackout){showToast("暗転中。Bで元の画面に復帰してください");return}
  if (rescue.active(state.rescue)) return advanceRescue();
  if (cur.chapter === "cave" && rescue.canOffer(state)) {
    document.querySelector('.rescue-seats')?.scrollIntoView({block:"nearest"});
    return;
  }
  if (cur.chapter === "cave" && state.guided && state.wolfResult === "撤退" && !state.pinnedMediaId && state.picture !== "E01-ST-012v") {
    document.querySelector(".withdraw-options")?.scrollIntoView({block:"nearest"});
    return;
  }
  if (cur.chapter === "cave" && state.guided && state.caveTab === "combat" && !state.wolfResult && !state.pinnedMediaId) return;
  if (cur.opCue === 0 && useVer4() && !state.pinnedMediaId) {
    goToCue(1);
    ver4.start();
    if (bgm.currentTrackId === "waltz" && !bgm.pending && ASSETS.bgm.theme) {
      evaluateBgmProposal(null);
      bgm.transitionTo("theme");
    }
    return;
  }
  if (!state.pinnedMediaId && ver4.active()) return ver4.next();
  if (cur.opCue === 5 && useVer4() && !state.pinnedMediaId) {
    goToCue(6);
    return ver4.next();
  }
  if (!skipRoll && (needsRoadRoll(cur) || hasRoadDraft())) {
    document.getElementById("roadRollInp")?.focus();
    return;
  }
  const step = session.playbackStep(state, cur, towerStudy);
  if (step) return playStep(step, cur);
  if(["town","return"].includes(cur.chapter) || needsCaveExitConfirm(cur)){openDestinations(cur);return}
  const lakeNext = cur.chapter === "lake" && !state.pinnedMediaId && session.nextLakeShot(state.picture || cur.mediaId);
  if (lakeNext) {
    document.querySelector('[data-shot="' + lakeNext[0] + '"]')?.click();
    return;
  }
  const section = nextR65Section(cur);
  if (section) return selectRoadSection(section);
  if(cur.chapter==='epilogue'&&!state.beatIndex){
    const next=session.nextWork(state);
    document.querySelector(next?'[data-work="'+next[0]+'"]':'[data-beat-next="1"]')?.click();
    return;
  }
  if (descentStartedAt !== null) {
    const startAt = descentStartedAt;
    finishDescent();
    const revealPayload = projectionFor(cur);
    revealPayload.descentAt = startAt;
    revealPayload.descending = false;
    broadcastProjector(revealPayload);
    renderWorkspace();
    return;
  }
  if (state.cueIndex < TIMELINE.length - 1) {
    const descend = cur.cueId === "home_descent" && !state.pinnedMediaId && projectorConnected;
    goToCue(state.cueIndex + 1, { descend });
  }
}

// The DM's route is a stack of views. Clock, purchases and decisions stay in the present.
function rememberView(rescueRoute){
  if (state.blackout || state.projectionHold) return;
  const fields=['cueIndex','beatIndex','picture','art','activeCamId','portraits','roadSec','caveTab','workshopStep','returnOrigin','latePickup'];
  const view=Object.fromEntries(fields.map(k=>[k,state[k]]));
  if (rescueRoute) view.rescueRoute = rescueRoute;
  state.trail.push(structuredClone(view));
  if(state.trail.length>64)state.trail.shift();
}

function fromTransport() {
  return state.skippedVisit && !state.manualBlackout && state.trail.at(-1)?.rescueRoute === "transport";
}

function rewindPrev(){
  if (finale) { setFinale(false); return; }
  if(state.projectionHold || (state.blackout && !fromTransport()))return;
  if (fromTransport()) state.blackout = state.skippedVisit = false;
  if (towerStudy) { setTowerStudy(false); return; }
  if(state.pinnedMediaId){togglePinMedia(state.pinnedMediaId);return}
  if (rescue.active(state.rescue)) return undoRescue();
  if (useVer4() && ver4.canPrev()) { ver4.prev(); return; }
  const previous=state.trail.pop();
  if(!previous)return;
  reader.close({ restore: false });
  stopCountdown();
  const changed=state.cueIndex!==previous.cueIndex;
  if (changed && TIMELINE[state.cueIndex].chapter === "cave") wolfDamageDraft = "";
  const {rescueRoute, ...view} = previous;
  Object.assign(state,view);
  if (rescueRoute && state.rescue.phase === "done") {
    // Revisit the farewell, keeping the actual care already given.
    state.rescue.phase = rescueRoute;
    state.rescue.route = "";
    state.caveTab = "combat";
    state.portraits = defaultPortraitsFor(TIMELINE[state.cueIndex]);
  }
  state.roadRoll=state.rolls[state.roadSec]||'';
  if(TIMELINE[state.cueIndex].chapter==='epilogue')session.validateWorkshopStep(state);
  sendCurrentCueToProjector({silent:true,checkBgmProposal:changed || state.autoScore || TIMELINE[state.cueIndex].chapter === "return"});
}

function openDestinations(cur){
  reader.close({ restore: false });
  const dialog=document.getElementById('destination');
  if (needsCaveExitConfirm(cur)) {
    dialog.innerHTML = `<div class="way-head"><h2>一行は洞窟を抜けましたか？</h2></div>
      <div class="way-choices">
        <button id="cancelRoute" autofocus>いまは洞窟に留まる<small>Esc</small></button>
        <button id="confirmCaveExit" class="primary">洞窟を抜けた　→ 湖畔へ</button>
      </div>`;
    dialog.querySelector("#cancelRoute").onclick = () => dialog.close();
    dialog.querySelector("#confirmCaveExit").onclick = () => {
      dialog.close();
      if (!state.blackout && !state.projectionHold && TIMELINE[state.cueIndex] === cur) {
        goToCue(state.cueIndex + 1);
      }
    };
    dialog.showModal();
    return;
  }
  if (session.atReturnLake(state,cur)) {
    dialog.innerHTML = `<div class="way-head"><h2>帰還の宣言がありましたか？</h2></div>
      <div class="way-choices">
        <button id="cancelRoute" autofocus>${state.returnOrigin === "away" ? "今いる場所に留まる" : "湖畔に残る"}<small>Esc</small></button>
        <button id="confirmReturn" class="primary">帰還する　→ 街道</button>
      </div>`;
    dialog.querySelector("#cancelRoute").onclick = () => dialog.close();
    dialog.querySelector("#confirmReturn").onclick = () => {
      dialog.close();
      document.querySelector('[data-shot="006"]').click();
    };
    dialog.showModal();
    return;
  }
  const town=cur.chapter==='town';
  const choices=town?cur.beats.at(-1).choices:[
    {label:'工房を訪ねる',targetCueId:'workshop'},
    {label:'面会なしで精算',targetCueId:'skip'}
  ];
  dialog.innerHTML=`<div class="way-head"><div><small>${cur.cueId==='inn'?'西広場の街地図を卓へ。宿と「→ 地下へ」を指す。':'場面を選ぶまで投影はそのまま'}</small>
    <h2>${town?'次はどこへ向かいますか？':'ラウルに会いに行きますか？'}</h2></div>
    <button id="cancelRoute">閉じる　Esc</button></div><div class="way-choices">`+
    (town && ASSETS.townMapUrl ? `<button id="toggleTownMap"><img src="${esc(ASSETS.townMapThumbUrl || ASSETS.townMapUrl)}" alt="" loading="lazy" decoding="async"><strong>${state.pinnedMediaId === "town-map" ? "街の地図をしまう" : "街の地図を映す"}</strong><small>現在地・訪問記録は変わりません</small></button>` : "") +
    choices.map(({targetCueId:key,label})=>{
      const dest=TIMELINE.find(c=>c.cueId===key);
      const src=key === "workshop" ? workshopRoomC : dest?.mediaId&&getThumbUrl(dest.mediaId);
      return `<button data-route="${key}">${src?`<img src="${src}" alt="" loading="lazy" decoding="async">`:'<span>暗転</span>'}
        <strong>${esc(label)}</strong><small>${state.visitedCues.includes(key)?'訪問済み':'→'}</small></button>`;
    }).join('')+'</div>';
  dialog.querySelector('#cancelRoute').onclick=()=>dialog.close();
  dialog.querySelector("#toggleTownMap")?.addEventListener("click", () => {
    dialog.close();
    togglePinMedia("town-map");
  });
  dialog.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{
    dialog.close();
    if(b.dataset.route==='skip')finishWithoutVisit();
    else {
      if (b.dataset.route === "inn" && cur.cueId === "inn") state.portraits = defaultPortraitsFor(cur);
      goToCueById(b.dataset.route);
    }
  });
  dialog.showModal();
}

function finishWithoutVisit({rescueRoute}={}){
  if (navigationBlocked()) return;
  stopCountdown();
  rememberView(rescueRoute);
  finale = false;
  state.cueIndex=TIMELINE.findIndex(c=>c.cueId==='workshop');
  if(state.whaleLink==='C')state.whaleLink='D';
  state.beatIndex=1;state.blackout=true;state.pinnedMediaId=null;
  state.skippedVisit=true;
  state.picture='';state.art={};state.portraits=[];
  pendingBgmCue=null;
  sendCurrentCueToProjector({silent:true,checkBgmProposal:false});
}

// The initial black screen allows a direct chapter start; an emergency stop does not.
function isStandby() {
  return state.blackout && !state.manualBlackout && state.cueIndex === 0;
}

function toggleBlackout() {
  document.querySelector('#destination[open]')?.close();
  if (directFilm?.active) { abortDirectFilmToBlackout(); return; }
  if (state.projectionHold) return;
  if (finale && state.skippedVisit) { setFinale(false); return; }
  if(state.skippedVisit){showToast("面会なしで精算中。工房を映すには「終幕」を選択");return}
  towerStudy = false;
  finale = false;
  stopCountdown();
  state.blackout = !state.blackout;
  state.manualBlackout = state.blackout;
  if (!state.blackout) {
    unlockAudio();
    if (rescue.active(state.rescue) || (state.latePickup && ["E01-ST-024","E01-ST-016"].includes(state.picture)))
      state.portraits = defaultPortraitsFor(TIMELINE[state.cueIndex]);
  }
  sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
  showToast(state.blackout ? "黒画面 [B]" : "投影を再開しました");
}

function getPinListForChapter(chapterId) {
  const list = PIN_STILLS_BY_CHAPTER[chapterId] || PIN_STILLS_BY_CHAPTER.default;
  return list.filter(c => getStillUrl(c.id));
}

function setTowerStudy(show, {render = true} = {}) {
  const cue = TIMELINE[state.cueIndex];
  if (state.blackout || state.projectionHold || state.pinnedMediaId ||
      cue?.cueId !== "garland_tower" || show === towerStudy) return;
  towerStudy = show;
  broadcastProjector(projectionFor(cue));
  if (!render) return;
  const button = document.getElementById("btnTowerStudy");
  if (button) {
    button.textContent = show ? "塔の絵に戻す" : "標本・採集記録を映す";
    button.setAttribute("aria-pressed", String(show));
  }
  if (state.guided) renderWorkspace();
  renderMicroDock();
}

function togglePinMedia(mediaId) {
  if(state.projectionHold||state.blackout||rescue.active(state.rescue))return;
  towerStudy = false;
  finale = false;
  unlockAudio();
  state.pinnedCamId = "wide";
  if (state.pinnedMediaId === mediaId) {
    state.pinnedMediaId = null;
    sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
    showToast("元のシーンに戻しました");
  } else {
    state.blackout = false;
    state.pinnedMediaId = mediaId;
    sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
    const allPins = Object.values(PIN_STILLS_BY_CHAPTER).flat();
    const cand = allPins.find(c => c.id === mediaId);
    showToast(`差し込み：${cand ? cand.label : mediaId}`);
  }
}

function openProjectorWindow() {
  unlockAudio();
  const useNoopener = getPerfProfile().isSafari;
  const features = useNoopener ? "width=1280,height=720,noopener" : "width=1280,height=720";
  const popup = window.open("/projector.html", "ruosuen_projector", features);
  if (!popup && !useNoopener) {
    showToast("投影窓が開けません。ブラウザのポップアップを許可して、もう一度開いてください");
    return;
  }
  if (bc) setTimeout(() => bc.postMessage({ type: "ping" }), 400);
}

// One DM may have more than one audience window. A stale heartbeat or the
// closing of a second viewer is not proof that the table has lost its picture.
const viewers = new Map();
let poll = 0;
function viewerEvent(type, viewer = "legacy") {
  if (type === "projector-closed") {
    if (!viewers.delete(viewer) || viewers.size) return;
    stopLine();
    ver4.pause("投影窓が閉じました");
    setConnBadge(false);
    if (directFilm?.active) enterVlcFallback("投影窓が閉じたため外部VLCモードへ切替ました");
    return;
  }
  viewers.set(viewer, poll);
  setConnBadge(true);
  if (type === "projector-ready" && TIMELINE.length) publishCue(TIMELINE[state.cueIndex], true);
}

let everConnected = false;

function setConnBadge(connected) {
  if (connected) everConnected = true;
  if(connected===projectorConnected)return;
  projectorConnected = connected;
  const label=document.querySelector('.signal');
  if(label)label.textContent=connected?'投影窓 接続中':'投影窓 未接続';
  document.body.classList.toggle('linked',connected);
  const el = document.getElementById("projConnBadge");
  if (el) {
    el.textContent = connected ? "接続中" : "未接続";
    el.className = "pill " + (connected ? "pill-safe" : "pill-muted");
  }
  const dot = document.getElementById("connDot");
  if (dot) dot.classList.toggle("ok", connected);
  const discBar = document.getElementById("projectionDisconnected");
  if (discBar) {
    discBar.hidden = connected || !everConnected;
  }
  if (TIMELINE.length && isStandby()) renderWorkspace();
}

function handleImageReport(report) {
  if (report?.request !== imageRequest || !sentMediaId) return;
  if (report.type === "image-ready") {
    // A second display succeeding cannot clear this attempt's failure on the first.
    if (failedRequest !== imageRequest) projectionError.hidden = true;
    return;
  }
  if (descentStartedAt !== null) {
    finishDescent();
    renderWorkspace();
  }
  if (report.type === "home-motion-stop") return;
  failedRequest = imageRequest;
  const message = report.type === "home-vista-error"
    ? "大空洞を読み込めません。昇降機を表示中。"
    : `投影窓で画像 ${sentMediaId.replace("E01-ST-", "")} を読み込めません。`;
  projectionError.querySelector("span").textContent = message;
  projectionError.hidden = false;
  if (report.type === "home-vista-error") showToast(message + "「同じ絵を再送」で再試行");
}

function liftSound(name){
  if(!["scoop","grate","chain"].includes(name)||state.blackout||!motionAllowed())return;
  if(ambienceFor(TIMELINE[state.cueIndex])==="E01-ST-003")ambience.playLivingCue(name);
}

if (bc) {
  bc.onmessage = (ev) => {
    const d = ev.data;
    if (!d) return;
    if (["home-vista-error", "home-motion-stop", "image-error", "image-ready"].includes(d.type)) return handleImageReport(d);
    if (d.type === "film-event") { handleFilmEvent(d); return; }
    if(d.type==="lift-sound"){liftSound(d.name);return}
    if (["pong", "projector-ready", "projector-closed"].includes(d.type)) viewerEvent(d.type, d.viewer);
  };
}

window.addEventListener('storage',ev=>{
  if (!bc && ev.key === "e01_film_event" && ev.newValue) {
    try { handleFilmEvent(JSON.parse(ev.newValue)); } catch {}
  }
  if (!bc && ev.key === "e01_image_report" && ev.newValue) {
    try { handleImageReport(JSON.parse(ev.newValue)); } catch {}
  }
  if(!bc&&ev.key==='e01_lift_sound'&&ev.newValue){
    try{liftSound(JSON.parse(ev.newValue).name)}catch{}
  }
  if (!bc && ["e01_ready","e01_pong"].includes(ev.key) && ev.newValue) {
    try {
      const {type, viewer} = JSON.parse(ev.newValue);
      if (viewer) viewerEvent(type,viewer);
      else viewerEvent(ev.key === "e01_ready" ? "projector-ready" : "pong");
    } catch {
      if (ev.newValue === "closed") viewerEvent("projector-closed");
    }
  }
});
function populateBgmSelect() {
  const sel = document.getElementById("bgmSelect");
  if (!sel || !DATA) return;
  const opts = [`<option value="silent">BGM: 無音</option>`];
  Object.values(DATA.bgmTracks || {}).forEach(t => {
    const hasFile = !!ASSETS.bgm[t.id];
    opts.push(`<option value="${esc(t.id)}">${esc(t.name.split("（")[0])}${hasFile ? "" : "（未配置）"}</option>`);
  });
  sel.innerHTML = opts.join("");
}

function renderTopBar() {
  document.getElementById("guided").checked = state.guided;
  document.getElementById("autoScore").checked = state.autoScore;
  const cur = TIMELINE[state.cueIndex];
  const shell = document.getElementById("cockpitShell");
  shell.dataset.mode = cur.mode;

  const curtain=document.getElementById("btnBlackout");
  curtain.classList.toggle("active",state.blackout&&!finale);
  curtain.textContent=directFilm?.active?"即停止・黒画面":state.projectionHold?"上映中":finale?"黒画面":state.skippedVisit?"暗転中":state.blackout?(isStandby()?"待機中":"投影復帰"):"黒画面";
  curtain.disabled=state.projectionHold||(state.skippedVisit&&!finale);
  document.getElementById("bgmSelect").disabled = state.manualBlackout || !!state.projectionHold || !!directFilm?.active;

  const curChapIdx = CHAPTERS.findIndex(c => c.id === cur.chapter);
  const track = document.getElementById("chapterTrack");
  if (track.dataset.renderedChapIdx !== String(curChapIdx) || track.childElementCount === 0) {
    track.dataset.renderedChapIdx = String(curChapIdx);
    track.innerHTML = CHAPTERS.map((ch, idx) => {
      const cls = idx === curChapIdx ? "current" : (idx < curChapIdx ? "done" : "");
      const arrow = idx < CHAPTERS.length - 1 ? `<span class="chap-arrow">›</span>` : "";
      return `<button class="chap-pill ${cls}" data-jump-chap="${ch.id}" type="button" title="${esc(ch.label)}へ直接移動">${esc(ch.label)}</button>${arrow}`;
    }).join("");

    track.querySelectorAll("[data-jump-chap]").forEach(b => {
      b.addEventListener("click", () => jumpToChapter(b.dataset.jumpChap));
    });
  }

  renderBgmPromptBar();
}

function buildSceneHeadHtml(cur, sc) {
  const manualSe = descentStartedAt === null && !(cur.chapter === "cave" && state.wolfResult) && manualSoundLabel(ambienceFor(cur));
  const seDisabled = bgm.muted || state.blackout;
  const activeThumbId = state.pinnedMediaId || state.picture || (cur.kind === "image" ? cur.mediaId : cur.thumb);
  const src = cur.chapter === "epilogue" ? projectionFor(cur).src : state.blackout ? null : activeThumbId ? getStillUrl(activeThumbId)
    : cur.opCue === 1 ? ASSETS.openingAssets?.regionalBg : null;
  const stampSrc = cur.chapter === "epilogue" ? src : state.blackout ? null : activeThumbId ? getThumbUrl(activeThumbId)
    : cur.opCue === 1 ? (ASSETS.regionalThumbUrl || ASSETS.openingAssets?.regionalBg) : null;
  const allPins = Object.values(PIN_STILLS_BY_CHAPTER).flat();
  const pinMeta = state.pinnedMediaId ? allPins.find(c => c.id === state.pinnedMediaId) : null;

  const voice=session.voice(state,cur);
  const title=descentStartedAt !== null ? "HOME　降下中" :
    state.skippedVisit?"精算":(state.picture?getMedia(state.picture)?.name:cur.title)||cur.title;
  const badgeHtml = state.blackout
    ? `<span class="pill pill-live">黒画面中</span>`
    : (state.pinnedMediaId
      ? `<span class="pill pill-purple">差し込み：${esc(pinMeta ? pinMeta.label : state.pinnedMediaId)}</span>`
      : `<span class="pill pill-muted">${state.cueIndex + 1} / ${TIMELINE.length}</span>`);

  return `
    <div class="scene-head ${state.blackout ? "blackout" : ""}">
      ${src?`<img class="head-landscape" alt="" decoding="async" src="${esc(src)}">`:""}
      <div class="stamp-thumb">
        ${stampSrc
          ? `<img src="${esc(stampSrc)}" alt="" loading="lazy" decoding="async">`
          : `<div class="stamp-fb">${state.blackout ? "黒画面" : (cur.opCue === 1 ? "都市名" : cur.kind === "op" ? "暗転" : "口頭")}</div>`
        }
      </div>
      <div class="scene-head-info">
        <div class="scene-head-top">
          ${badgeHtml}
          <h1 class="scene-title">${esc(title)}</h1>
          <span class="signal">${projectorConnected?"投影窓 接続中":"投影窓 未接続"}</span>
          ${state.pinnedMediaId ? `<button id="btnClearPin" type="button" style="margin-left:auto;padding:3px 9px;font-size:11.5px;">元の絵に戻す</button>` : ""}
        </div>
        <div class="scene-meta">
          ${cur.chapter !== "op" ? `<button type="button" class="playback-switch" aria-pressed="${state.guided}" title="台本進行と自動選曲をまとめて切り替え。選曲だけの変更は設定から">${state.guided ? "台本進行 ✓" : "台本進行に切替"}</button>` : ""}
          <span>${state.autoScore ? "自動選曲" : "選曲"}　${esc(trackShortName(sceneBgm(cur)))}</span>
          ${manualSe ? `<button class="manual-se" id="btnManualSe" type="button" ${seDisabled ? "disabled" : ""}>${esc(manualSe)}</button>` : ""}
          ${cur.chapter === "lake" && !state.pinnedMediaId ? `<button class="manual-se" id="btnLakeDropSe" type="button" ${seDisabled ? "disabled" : ""}>💧 水面に落ちる音</button>` : ""}
          ${buildCameraStripHtml(cur)}
        </div>
      </div>
    </div>
    ${voice?`<div class="line-guide"><div><b>${esc(voice[0])}</b><span>${esc(voice[1])}</span></div><div class="aside-line">${esc(voice[2])}</div></div>`:''}
    ${sc?.spoiler&&cur.chapter!=='op'&&cur.chapter!=='return'&&cur.chapter!=='epilogue'&&cur.mode!=='sequence'?`<details class="spoiler-line"><summary>開示の注意</summary>${esc(sc.spoiler)}</details>`:''}
  `;
}

function buildBeatRailHtml(cur) {
  const beats = cur.beats || [];
  const activeIdx = Math.max(0, Math.min(beats.length - 1, state.beatIndex || 0));

  return `
    <div class="beat-rail">
      ${beats.map((b, i) => {
        if (cur.chapter === "return" && i === 2 && state.latePickup) {
          b = {title:"ベルとタッカーの迎え", points:[
            "22時の通常便を逃した時のみ。その夜のうちに地上へ。塔の報告は翌朝でも正直なら履行。情報の買付は後日。",
            "訪問は任意。実際にベルに託す分を確認。"]};
        }
        const isDone = i < activeIdx;
        const isActive = i === activeIdx;
        const nextBeat = beats[i + 1] || null;
        const castActor = b.cast ? state.portraits.find(p => p.id === b.cast.id) : null;
        const castBtnLabel = b.cast
          ? (castActor ? `✓ ${b.cast.label.replace("を出す", "")}表示中` : `👤 ${b.cast.label}`)
          : "";
        const scriptsHtml = (b.scripts && b.scripts.length) ? `
          <details class="beat-script-details">
            <summary>▸ 読み上げ全文を開く</summary>
            <div class="beat-script-lines">
              ${b.scripts.map(s => s.lines.map(l => `<p>${esc(l)}</p>`).join("")).join("")}
            </div>
          </details>
        ` : "";

        return `
          <section class="beat-card ${isActive ? "active" : (isDone ? "done" : "")}">
            <button class="beat-head" type="button" data-beat-select="${i}">
              <span class="beat-num">${isDone ? "✓" : (i + 1)}</span>
              <span class="beat-title">${esc(b.title)}</span>
              ${b.cast && !isActive ? `<span class="beat-cast-tag">${esc(DATA.portraits?.[b.cast.id]?.name || "")}</span>` : ""}
            </button>
            ${isActive ? `
              <div class="beat-body">
                <ul class="beat-points">
                  ${(b.points || []).map(pt => `<li>${esc(pt)}</li>`).join("")}
                </ul>
                ${scriptsHtml}
                <div class="beat-actions">
                  ${b.cast && !beforeReturnExit(cur) ? `<button class="btn-sub" type="button" data-beat-cast="${i}" ${state.blackout ? "disabled" : ""}>${esc(castBtnLabel)}</button>` : ""}
                  ${cur.cueId === "garland_tower" && !i && !state.pinnedMediaId ? `<button id="btnTowerStudy" type="button" class="btn-sub" aria-pressed="${towerStudy}" ${state.blackout ? "disabled" : ""}>${towerStudy ? "塔の絵に戻す" : "標本・採集記録を映す"}</button>` : ""}
                  ${nextBeat ? `<button class="primary" type="button" data-beat-next="${i + 1}">次へ：${esc(nextBeat.title.split("（")[0])} →</button>` : ""}
                  ${(b.choices || []).map(ch => {
                    const visited = state.visitedCues.includes(ch.targetCueId) && ch.targetCueId !== "west_plaza_day" && ch.targetCueId !== "inn";
                    return `<button class="${ch.primary ? "primary" : "btn-sub"}" type="button" data-jump-cue-id="${esc(ch.targetCueId)}">${esc(ch.label)}${visited ? " ✓済" : ""}</button>`;
                  }).join("")}
                </div>
              </div>
            ` : ""}
          </section>
        `;
      }).join("")}
    </div>
  `;
}

function normalizeQaItem(item) {
  if (item.q && item.q.startsWith("狼を倒した/追い払った。「")) {
    return {
      ...item,
      q: "狼を倒した／追い払った",
      a: "「そうか、あの狼も、もういないのか」（実際に倒した／追い払った場合のみ）。"
    };
  }
  return item;
}


function buildCameraStripHtml(cur) {
  const cams = DATA.livingWorld?.cameras?.[state.pinnedMediaId || state.picture || cur.mediaId];
  if (!cams || !cams.length || state.blackout) return "";
  return `<span class="cam-strip">${cams.map(c => `<button class="cam-chip ${(state[cameraKey()] || "wide") === c.id ? "active" : ""}" data-cam-id="${esc(c.id)}" type="button">${esc(c.label)}</button>`).join("")}</span>`;
}

// Memory hooks: only the selected cue expands. Never put DM-only terms in spoken text.
function buildFlavorPanelHtml(cur) {
  const lw = DATA.livingWorld || {};
  const hl = lw.sceneHighlights?.[cur.chapter];
  const used = new Set(state.usedFlavors || []);
  const list = byScene(lw.flavorSnippets || [], cur);
  return `<div class="ref-collection"><div class="ref-head"><span>世界のひと滴</span>
    <span class="qa-count" id="flavorUsedCount">使用済 ${used.size}件</span></div><div class="scroll-pane">
    ${hl ? `<details name="ref-hook" class="ref-hook"><summary>この場面の情景と地元PCへの問い</summary>
       <div class="ref-body">${(hl.mustDrop || []).map(t => `<p>${esc(t)}</p>`).join("")}
       ${(hl.pcPasses || []).map(p => `<p><b>${esc(p.pc)}</b>　${esc(p.line)}</p>`).join("")}</div></details>` : ""}
    ${list.map(s => {
      const [line, source] = s.text.split("（元ネタ：");
      return `<details name="ref-hook" class="ref-hook flavor-item ${used.has(s.id) ? "used" : ""}">
        <summary><span>${esc(s.topic || s.theme)}</span></summary><div class="ref-body">
        <p class="ref-point">${esc(s.point || s.theme)}</p>
        <p class="ref-spoken">${esc(line)}</p>${source ? `<small>DM用の元ネタ：${esc(source.replace(/）$/, ""))}</small>` : ""}<label class="ref-check"><input type="checkbox" data-flavor-used="${esc(s.id)}" ${used.has(s.id) ? "checked" : ""}> この卓で使った</label></div></details>`;
    }).join("")}</div></div>`;
}

function byScene(items, cur) {
  return [...items].sort((a, b) => Number((b.scenes||[]).includes(cur.chapter)) - Number((a.scenes||[]).includes(cur.chapter)));
}

function buildNpcMatrixPanelHtml(cur) {
  const list = byScene(DATA.livingWorld?.npcMatrix || [], cur);
  return `<div class="ref-collection"><div class="ref-head"><span>NPC開示</span><span class="qa-count">${list.length}組</span></div>
    <div class="scroll-pane">${list.map(n => `<details class="ref-hook" name="ref-hook">
      <summary><span>${esc(n.name.replace(/^\d+\.\s*/, ""))}</span></summary><div class="ref-body">
      <p class="ref-point">自分から：${esc(n.point || n.voluntary)}</p>
      <p class="ref-spoken">${esc(n.reply)}</p>
      <div class="ref-conditions"><b>質問が来たら</b>${n.triggers.map(t => `<p>${esc(t)}</p>`).join("")}
        <p class="ref-withhold"><b>まだ伏せる：</b>${esc(n.withheld)}</p>
        <details><summary>開示範囲の全文</summary><p>${esc(n.voluntary)}</p></details>
      </div></div></details>`).join("")}</div></div>`;
}

function buildRefTabsHtml() {
  const tabs = [["qa", "Q&amp;A"], ["flavor", "世界のひと滴"], ["npc", "NPC開示"]];
  const current = state.rightTab || "qa";
  return `<div class="right-tabs">${tabs.map(([id, label]) => `<button class="right-tab-btn ${current === id ? "active" : ""}" aria-pressed="${current === id}" data-right-tab="${id}" type="button">${label}</button>`).join("")}</div>`;
}

function buildQaResults(sc) {
  const q = state.qaQuery.trim().toLowerCase();
  let pool;
  if (q) {
    pool = DATA.scenes.flatMap(s => s.qa.map(item => ({ ...normalizeQaItem(item), sceneShort: s.short })));
  } else if (state.qaTag === "scene") {
    pool = sc.qa.map(item => ({ ...normalizeQaItem(item), sceneShort: sc.short }));
    if (state.guided) {
      // Surface the current exchange first, keeping all other scene questions accessible.
      const cur = TIMELINE[state.cueIndex];
      const topic = {
        inn: [/ベル|花|依頼/, /タッカー|情報|報告|買付/, /地図|出発|寄り道/][state.beatIndex],
        map_hall: /地図|登録|紹介|会員/, garland_tower: /塔|標本|報告|光で/,
        market: /市場|品|薬|装備/, church: /教会/, west_plaza_day: /便|リフト/,
        route_zero_plaza: /港|ゲート/
      }[cur.cueId] || (cur.chapter === "cave" && (rescue.active(state.rescue) || rescue.canOffer(state)) ? /リヴ|救援/ :
        cur.chapter === "return" ? /ベル|ラウル|渡さず/ : null);
      if (topic) pool.sort((a,b) => Number(topic.test(b.q)) - Number(topic.test(a.q)));
    }
  } else if (state.qaTag === "all") {
    pool = DATA.scenes.flatMap(s => s.qa.map(item => ({ ...normalizeQaItem(item), sceneShort: s.short })));
  } else {
    const tagKw = state.qaTag.toLowerCase();
    pool = DATA.scenes.flatMap(s => s.qa.map(item => ({ ...normalizeQaItem(item), sceneShort: s.short })))
      .filter(i => i.q.toLowerCase().includes(tagKw) || i.a.toLowerCase().includes(tagKw) || i.sceneShort.toLowerCase().includes(tagKw));
  }

  const hits = q ? session.findQuestions(pool, q) : pool;
  const showSceneTag = Boolean(q || state.qaTag !== "scene");
  const single = q && hits.length === 1;
  const results = hits.length ? hits.map(h => {
    const [spoken, detail] = h.a.split("｜DM：");
    const full = detail || h.a.replace(/^DM：/, "");
    return `<details class="qa-item ref-hook" name="ref-hook" ${single ? "open" : ""}>
      <summary><span>${showSceneTag ? `<small class="qa-tag">${esc(h.sceneShort)}</small>` : ""}${esc(h.q)}</span></summary>
      <div class="qa-a ref-body"><p class="ref-point">${esc(h.point || full)}</p>
        <p class="ref-spoken">${esc(h.reply || spoken)}</p>
        <details class="ref-conditions"><summary>DM用：条件・裁定の全文</summary><p>${esc(full)}</p></details>
      </div></details>`;
  }).join("") : `<div class="ref-empty">該当なし</div>`;
  return { q, count: hits.length, results };
}

function buildReferenceRailHtml(cur, sc) {
  const pins = getPinListForChapter(cur.chapter);
  const pinHtml = pins.length ? `
    <details class="pin-drawer" ${state.pinnedMediaId ? "open" : ""}>
      <summary><span>背景の一時差し込み${state.pinnedMediaId ? "（差し込み中）" : ""}</span></summary>
      <div class="pin-strip">
        ${pins.map(c => `
          <button class="pin-btn ${state.pinnedMediaId === c.id ? "active" : ""}" data-pin-media="${c.id}" type="button">${esc(c.label)}</button>
        `).join("")}
        ${state.pinnedMediaId ? `<button id="btnClearPin2" type="button" style="font-size:11.5px;padding:4px 9px;">元に戻す</button>` : ""}
      </div>
    </details>
  ` : "";

  return `
    <aside class="stage-reference" aria-label="DM用の参照資料と補助操作">
      ${buildRefTabsHtml()}
      <div class="ref-contents">${referenceContents(cur, sc)}</div>
      ${pinHtml}
    </aside>
  `;
}

function referenceContents(cur, sc) {
  if (state.rightTab === "flavor") return buildFlavorPanelHtml(cur);
  if (state.rightTab === "npc") return buildNpcMatrixPanelHtml(cur);
  const { q, count, results } = buildQaResults(sc);
  return `
      <div class="search-wrap ref-head">
        <input class="search-input" id="qaSearch" type="search" aria-label="全場面の質問を検索" aria-keyshortcuts="/" placeholder="質問を検索…　/" value="${esc(state.qaQuery)}">
        <span class="qa-count" role="status">${count}件</span>
        <button id="btnClearSearch" type="button" style="padding:5px 9px;font-size:11.5px;" ${q ? "" : "hidden"}>消去</button>
      </div>
      <div class="tag-bar">
        ${QA_TAGS.map(t => `<button class="tag-chip ${!q && state.qaTag === t.id ? "active" : ""}" data-qa-tag="${esc(t.id)}" type="button">${esc(t.label)}</button>`).join("")}
      </div>
      <div class="scroll-pane qa-list">
        ${results}
      </div>
  `;
}

function needsRoadRoll(cur) {
  return state.guided && cur.chapter === "road" && !state.pinnedMediaId &&
    !state.blackout && !state.projectionHold && !roadEncounter();
}

function hasRoadDraft() {
  const input = document.getElementById("roadRollInp");
  return state.guided && input && !input.disabled && input.value.normalize("NFKC").trim() !== String(state.roadRoll);
}

function revealEncounter() {
  const card = document.querySelector(".d100-result");
  if (!state.guided || !card) return;
  const bottom = document.getElementById("workspace").getBoundingClientRect().bottom;
  if (card.getBoundingClientRect().bottom > bottom) card.scrollIntoView({block:"start"});
}

function roadDecisions(encounter) {
  const lines = encounterOutcome(state.roadSec, encounter);
  const reply = encounterReply(state.roadSec, encounter);
  const labels = {ask:"PCに聞く",check:"判定",success:"成功",failure:"失敗",reward:"報酬",next:"次へ"};
  if (!lines && state.guided) {
    labels.success = "反応";
    if (encounter.resolution.failure === "判定不要のため失敗処理なし。") delete labels.failure;
    else labels.failure = "補足";
  }
  function response(tag, summary, script = lines) {
    const paragraphs = script?.paragraphs.filter(p => p.tag === tag);
    return paragraphs?.length ? `<details class="road-response" name="road-response">
      <summary>${summary}</summary>
      ${paragraphs.map(line=>`<p><b>${esc(line.speaker)}</b>　${esc(line.text)}</p>`).join("")}
    </details>` : summary;
  }
  return Object.entries(labels).map(([key,label]) => {
    let detail = response(label, esc(encounter.resolution[key]));
    if (key === "success" && reply) {
      for (const tag of new Set(reply.paragraphs.map(p => p.tag))) {
        detail += response(tag, esc(tag || reply.title), reply);
      }
    }
    return `<div><dt>${label}</dt><dd>${detail}</dd></div>`;
  }).join("");
}

function buildRoadStageHtml(cur) {
  const encHit = roadEncounter();

  const [firstLine, ...extra] = encHit?.resolution && encHit.readExtra?.length
    ? encHit.readExtra : [encHit?.read, ...(encHit?.readExtra || [])];


  return `
    <div class="box">
      <div class="box-title"><span>${state.guided ? "D100　各区間で一度だけ。00＋0 は 100" : "1. D100を入力 → Enterで投影"}</span></div>
      <div class="d100-controls">
        ${["A", "B", "C"].map(s => `<button data-rsec="${s}" class="${state.roadSec === s ? "on" : ""}" type="button">区間 ${s}${state.rolls[s]?"　"+esc(state.rolls[s]):""}</button>`).join("")}
        <input id="roadRollInp" type="text" inputmode="numeric" aria-label="D100の出目" title="${state.guided ? "Enterか確定で配役と台本を更新します" : "入力後、Enterまたは欄を離れると登場者を投影します"}" placeholder="1-100" value="${esc(state.roadRoll)}" class="d100-input">
        ${state.guided ? `<button type="button" id="confirmRoll" class="primary" disabled>確定</button>
          ${!encHit ? '<button type="button" id="skipRoll">振らずに進む</button>' : ""}` : ""}
        <button id="btnRollRand" ${encHit ? 'disabled title="出目の訂正は手入力"' : 'class="primary"'} type="button">🎲 予備抽選</button>
      </div>
      <div class="d100-controls" style="margin-top:3px;gap:4px;">
        <span style="font-size:11.5px;color:var(--muted);">1d6：</span>
        ${(DATA.encounters[state.roadSec] || []).map((row, i) => `<button data-d6="${row.lo}" class="${encHit?.id === row.id ? "on" : ""}" style="min-height:24px;padding:2px 8px;font-size:12px;" type="button" title="${esc(row.title)}" ${state.guided && (state.blackout || state.pinnedMediaId || state.projectionHold) ? "disabled" : ""}>${i + 1}</button>`).join("")}
      </div>
      ${state.guided ? '<div id="rollStatus" role="status"></div>' : ""}
      ${state.roadRoll&&!encHit?'<div role="alert">出目は 1 から 100 までの整数です。</div>':''}
      ${encHit ? `
        <article class="d100-result" aria-label="選んだ遭遇の台本と裁定">
          <div class="d100-head">
            <div class="d100-result-title">${state.roadSec} ${esc(encHit.range)}：${esc(encHit.title)}</div>
            ${encHit.portraitIds?.length ? `<button class="d100-cast" data-encounter-cast type="button" aria-pressed="${encHit.portraitIds.every(id => state.portraits.some(p => p.id === id))}" ${state.blackout ? "disabled" : ""}>${encHit.portraitIds.every(id => state.portraits.some(p => p.id === id)) ? "立ち絵を隠す" : "立ち絵を表示"}：${esc((encHit.cast || []).join("・"))}</button>` : ""}
          </div>
          <div class="d100-result-read">${esc(firstLine)}</div>
          ${extra.length ? `
            <details class="d100-extra">
              <summary>＋ 追加描写・読み上げ文（${extra.length}段落）</summary>
              <div class="d100-extra-body">
                ${extra.map(line => `<p class="d100-extra-line">${esc(line)}</p>`).join("")}
              </div>
            </details>
          ` : ""}
          ${encHit.resolution ? `<dl class="d100-decisions">${roadDecisions(encHit)}</dl>
            ${encHit.npc ? `<div class="d100-result-meta" style="margin-top:4px;font-size:12px;color:var(--muted);">${encHit.bg || encHit.bgm ? `<b>演出：</b>背景 ${esc(encHit.bg || "—")} ／ BGM ${esc(encHit.bgm || "—")} ／ ` : ""}<b>ひとこと：</b>${esc(encHit.npc)}</div>` : ""}
            <details class="ref-conditions"><summary>裁定の全文</summary><div class="d100-result-rule">裁定：${esc(encHit.ruling)}</div></details>`
            : `<div class="d100-result-rule">裁定：${esc(encHit.ruling)}</div>`}
          ${encHit.qa?.length ? `<details class="ref-conditions"><summary>想定Q&amp;A（2手目の返し・${encHit.qa.length}本）</summary><ul>${encHit.qa.map(text => `<li>${esc(text)}</li>`).join("")}</ul></details>` : ""}
          ${encHit.combat?.length ? `<details class="ref-conditions"><summary>⚔ 戦闘に進んだら</summary><ul>${encHit.combat.map(text => `<li>${esc(text)}</li>`).join("")}</ul></details>` : ""}
        </article>
      ` : `<p style="margin:10px 0 0;font-size:12.5px;color:var(--muted);">${esc(cur.guide)}</p>`}
    </div>
    <details class="beat-script-details" style="margin-top:4px;">
      <summary>▸ 街道の情景テキストを開く</summary>
      <div class="beat-script-lines">
        ${(cur.speeches || []).map(s => s.lines.map(l => `<p>${esc(l)}</p>`).join("")).join("")}
      </div>
    </details>
  `;
}

function buildCaveStageHtml(cur) {
  if (state.rescue.phase) return rescue.panel(state);
  const isAvoid = state.caveTab !== "combat";
  const pct = Math.max(0, Math.min(100, Math.round((state.wolfHp / state.wolfMaxHp) * 100)));
  const bloodied = state.wolfHp <= Math.floor(state.wolfMaxHp / 2) && state.wolfHp > 0 && !state.wolfResult;
  const fallen = state.wolfHp === 0;
  const hasSpat = state.wolfRelentlessUsed;
  const fleeing = hasSpat && !fallen;

  return `
    ${state.picture==="E01-ST-008"&&state.art.clues?
       `<div class="sense">${state.art.clues===3
         ? `<strong>Z2 伏線窪み（罠なし）</strong>：引き裂かれた革袋・干し肉・古い骨・爪痕・ちぎれた星路教会の組み紐飾り（小さな留め具）。C15–26未遭遇でも星路信徒の落とし物へ繋がるバックアップ伏線。`
         : state.art.clues===2
           ? `<strong>壁の痕跡・革紐</strong>：肩の高さほどの擦れ痕と千切れた革紐。奥の巨狼の気配を匂わせる。`
           : `受動〈知覚〉12以上　${state.party.filter(pc=>Number(pc.pp)>=12).map(pc=>esc(pc.name)).join('、')||'該当者なし・未入力'}<br>苦しそうに咽せる。〈自然〉か〈生存〉DC12 なら、体長3m級の巨狼が一頭。`}</div>`:''}
    ${session.outcomes(state)}
    <div class="mode-tabs" role="tablist">
      <button class="mode-tab ${isAvoid ? "active" : ""}" data-cave-tab="avoid" type="button">1. 異物除去・偵察（例外参考）</button>
      <button class="mode-tab ${!isAvoid ? "active" : ""}" data-cave-tab="combat" type="button">2. 戦闘コックピット（HP ${state.wolfHp}）</button>
    </div>

    ${!isAvoid ? rescue.seatPanel(state) : ""}
    ${state.wolfResult === "撤退" ? `<div class="take withdraw-options">
      <button type="button" id="retryWolf">態勢を立て直して再挑戦（狼 HP ${state.wolfHp}）</button>
      <button type="button" id="withdrawHome">街へ引き返す</button>
      消耗はそのまま。通路Bへ離れて攻撃をやめれば原則追ってこない。</div>` : ""}
    ${isAvoid ? `
      <div class="box">
        <div class="box-title"><span>基本2路線（戦闘 or 異物除去）＋ 例外裁量参考</span></div>
        <p style="margin:0 0 8px;">標準の回避 3 ルートは基本なし。<strong>戦闘（HP85→吐き出し）</strong>または<strong>異物除去（wolf-treated）</strong>を主軸とし、街道報酬の〈隠密〉有利は北西岩棚（+2.5m）確保や先手取りの偵察に活かす。</p>
        <div class="avoid-grid">
          <div class="avoid-chip"><strong>［主軸・非戦闘］異物除去（wolf-treated）</strong>グロム医術+5等の胃痛観察・対話＋動物使い13＋医術13で異物除去</div>
          <div class="avoid-chip"><strong>［偵察／例外参考］隠密 DC12（必要時）</strong>覆いランタン・暗視・遮蔽は実際の位置で扱う。視線・光・音で発見が明白なら振らない。不確かな接近だけ原則1回。</div>
          <div class="avoid-chip"><strong>［例外参考］餌で釣る DC10</strong>よほど特殊な工夫のみDM例外裁量</div>
          <div class="avoid-chip"><strong>［例外参考］威嚇 DC14 / 動物使い DC13</strong>よほど特殊な工夫のみDM例外裁量</div>
        </div>
        <p>撤退：攻撃をやめ、広間Cから接近通路Bへ退けば原則追わない。広間内は救助・機会攻撃・死亡セーヴを通常どおり扱う。</p>
        <div style="margin-top:12px;display:flex;justify-content:flex-end;">
          <button class="primary" data-cave-tab="combat" type="button">戦闘に入る（HP管理へ）→</button>
        </div>
      </div>
    ` : `
      <div class="box">
        <div class="box-title">
          <span role="status">洞窟の巨狼　Round ${state.wolfRound}</span>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <button id="btnWolfNextR" class="primary" type="button">▶ 次ラウンド</button>
            <button id="btnWolfUndo" type="button" ${state.wolfHistory.length ? "" : "disabled"}>↩ ${esc(wolfUndoLabel())}</button>
          </div>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="pill pill-muted">AC ${state.wolfAc}${fleeing ? "（逃走↑16）" : ""}</span>
          <span class="pill pill-muted">移動 60ft</span>
          <span class="pill ${hasSpat ? "pill-safe" : "pill-muted"}">青い石（売却不可）：${state.gem ? "取得済" : hasSpat ? "吐き出し済・未取得" : "未取得"}</span>
          ${hasSpat ? `<button id="btnManastoneSe" class="btn-sub" type="button" ${bgm.muted || state.blackout ? "disabled" : ""}>💎 魔石の転がる音</button>` : ""}
        </div>

        <div class="hp-bar">
          <div class="hp-fill" style="width:${pct}%"></div>
          <div class="hp-half"></div>
          <div class="hp-txt">HP ${state.wolfHp} / ${state.wolfMaxHp} ${bloodied ? "（重傷）" : ""} ${fleeing ? "（逃走）" : ""}</div>
        </div>

        <div class="dmg-row">
          <button data-dmg="1" type="button">-1</button>
          <button data-dmg="5" type="button">-5</button>
          <button data-dmg="10" type="button">-10</button>
          <button data-dmg="15" type="button">-15</button>
          <button data-dmg="-5" type="button">+5</button>
          <input id="wolfDmgInput" class="dmg-input" type="number" min="1" max="200" placeholder="数値→Enter" value="${esc(wolfDamageDraft)}">
          <button id="btnWolfApplyDmg" class="danger" type="button">減算</button>
        </div>

        ${bloodied ? `<div class="alert-banner" id="wolfWounded">重傷（HP50%以下）　咽せが激化し、腹への一撃で喉を鳴らす描写を入れる。</div>` : ""}
        ${fleeing ? `<div class="alert-banner flee">《不屈の吐き出し》発動済：魔石を吐き出し戦意喪失。直後、リアクションが残っていれば30ft後退。使用済みなら即時移動なし。<br>逃走中の狼への機会攻撃は不利。自身のターンに離脱または早足（最大120ft）で北東の裂け目へ。早足中は瓦礫を無視。</div>` : ""}

        <div class="action-item">
          <span><strong>マルチアタック（噛みつき×2）</strong>：+6 命中 ／ 2d6+3 刺突（別対象優先・HP42以下で即反撃噛み1回）</span>
          <span class="pill pill-muted">通常</span>
        </div>
        <div class="action-item">
          <span><strong>《荒ぶる足取り》</strong>：他者のターン終了時、リアクションで1R1回・最大15ft。通常の機会攻撃を誘発。</span>
          <button id="btnWolfRea" class="${state.wolfReactionUsed ? "" : "on"}" type="button" aria-label="リアクション：${state.wolfReactionUsed ? "使用済" : "未使用"}">
            ${state.wolfReactionUsed ? "使用済" : "未使用"}
          </button>
        </div>
        <div class="action-item">
          <span><strong>《不屈の吐き出し》</strong>：1戦闘1回、即死を除くHP0→1。魔石吐出・AC16・戦意喪失。</span>
          <span class="pill ${hasSpat ? "pill-safe" : "pill-muted"}">${hasSpat ? "発動済" : fallen ? "未発動" : "自動"}</span>
        </div>
        <button id="btnWolfReset" type="button">巨狼戦を初期化</button>
      </div>
    `}
    <details class="beat-script-details" style="margin-top:6px;">
      <summary>▸ 洞窟の描写テキストを開く</summary>
      <div class="beat-script-lines">
        ${(cur.speeches || []).map(s => s.lines.map(l => `<p>${esc(l)}</p>`).join("")).join("")}
      </div>
    </details>
  `;
}

// Space / ArrowRight cannot skip a running countdown or the declaration review.
function awaitingDeclarations(cur) {
  return cur.chapter === "whale" && (timerRunning || state.beatIndex < 2);
}

const WHALE_NOTE_FIELDS = [
  ["intent", "宣言"],
  ["effect", "継続中の効果・解除の条件"],
  ["seen", "実際に見聞きした範囲"],
];
const WHALE_NOTE_LIMIT = 160;
function whaleNoteAt(seat, field) {
  const saved = state.whaleSeatNotes?.[seat]?.[field];
  return typeof saved === "string" ? saved.slice(0, WHALE_NOTE_LIMIT) : "";
}
function whaleSeatNotesHtml() {
  return `<details class="reply" id="whaleSeatNotes" ${whaleSeatNotesOpen ? "open" : ""}>
    <summary>4席の宣言メモ（DM専用・任意）</summary>
    <p>宣言は短く。上映前に継続中の効果や、追跡・騎乗を確認。分からないことは空欄で構いません。メモだけで裁定・目撃・報酬は変わりません。</p>
    ${Array.from({ length: 4 }, (_, seat) => `<div class="take">
      <fieldset data-seat="${seat}"><legend>${seat + 1}席</legend>
        ${WHALE_NOTE_FIELDS.map(([key, label]) => `<label>${label}
          <input type="text" size="14" maxlength="${WHALE_NOTE_LIMIT}" autocomplete="off"
            data-whale-note="${key}" value="${esc(whaleNoteAt(seat, key))}">
        </label>`).join("")}
      </fieldset>
    </div>`).join("")}
  </details>`;
}

function buildWhaleStageHtml() {
  const activeIdx = Math.max(0, Math.min(2, state.beatIndex || 0));
  const pending = pendingWhaleChoice(state);
  const picked = WHALE_ABCD_LINKS.find(x => x.id === state.whaleLink) || WHALE_ABCD_LINKS[0];
  const deferred = ["C", "D"].includes(picked.id);
  const expired = state.guided && state.timerSec <= 0;
  const timerLabel = expired ? "宣言を確認" : timerRunning ? "⏸ 一時停止" :
    state.timerSec > 0 && state.timerSec < 20 ? "▶ 再開" : "▶ 20秒カウント開始";

  return `
    <div class="beat-rail">
      <section class="beat-card ${activeIdx === 0 ? "active" : "done"}">
        <button class="beat-head" type="button" data-beat-select="0">
          <span class="beat-num">${activeIdx > 0 ? "✓" : "1"}</span>
          <span class="beat-title">20秒カウント開始</span>
        </button>
        ${activeIdx === 0 ? `
          <div class="beat-body">
            <p class="beat-points" id="whaleCueBeforeTimer">カウント前に、巨体の位置と進む向き、今いる場所から分かる距離を伝える。水面の動きや飛沫は別に、実際に見聞きできることだけ。退路と遮蔽物も、ここから分かるものだけを伝える。</p>
            <div class="whale-timer-big" id="whaleTimerReadout" role="timer" aria-label="宣言の残り時間">${state.timerSec}s</div>
            <div class="beat-actions">
              <button class="primary" id="btnTimerGo" type="button" ${expired || state.blackout ? "disabled" : ""}>${timerLabel}</button>
              <button class="btn-sub" id="btnTimerRst" type="button">20秒に戻す</button>
              <button class="btn-sub" type="button" data-beat-next="1">宣言を解決して上映方法を選ぶ →</button>
            </div>
          </div>
        ` : ""}
      </section>

      <section class="beat-card ${activeIdx === 1 ? "active" : (activeIdx > 1 ? "done" : "")}">
        <button class="beat-head" type="button" data-beat-select="1">
          <span class="beat-num">${activeIdx > 1 ? "✓" : "2"}</span>
          <span class="beat-title">各自の宣言を解決し、上映方法（A / B / C / D）を選ぶ</span>
        </button>
        ${activeIdx === 1 ? `
          <div class="beat-body">
            <p class="beat-points" id="whaleCueBeforeFilm">上映は任意。映像も見たいかを尋ねる。上映しなくても、今いる場面で自由行動を続ける。</p>
            <div class="abcd-pick-row">
              ${WHALE_ABCD_LINKS.map(x => `<button data-whale-link="${x.id}" aria-pressed="${!pending && state.whaleLink === x.id}" class="${!pending && state.whaleLink === x.id ? "active" : ""}" type="button">${esc(x.code)}</button>`).join("")}
            </div>
            ${pending ? "" : `<div class="abcd-quote-box">
              <div class="abcd-quote-cond">${esc(picked.cond)}</div>
              ${state.guided ? "" : `<div class="abcd-quote-text">${esc(picked.quote)}</div>`}
            </div>`}
            <div class="beat-actions">
              <button class="primary" type="button" data-beat-next="2" ${pending?"disabled":""}>${pending?"実際の状況を選んでください":deferred?"上映の時機を確認":"上映するか確認 →"}</button>
            </div>
          </div>
        ` : ""}
      </section>

      <section class="beat-card ${activeIdx === 2 ? "active" : ""}">
        <button class="beat-head" type="button" data-beat-select="2" ${pending?"disabled":""}>
          <span class="beat-num">3</span>
          <span class="beat-title">${deferred?"後で上映する場合":hasLocalA10()?"A10 直接上映・予備VLC・省略":"外部VLC上映・省略"}</span>
        </button>
        ${activeIdx === 2 ? `
          <div class="beat-body">
            <p>${deferred ? (picked.id === "C" ? "工房で昔の話になったら回想として上映できます。" : "Fin. 後、希望があれば卓外で上映します。") : hasLocalA10() ? "宣言と継続中の行動を解決してから、プロジェクター内で『空に降る雪』A10（81秒）を直接上映します。終了後は自動で静かな湖（015）へ戻ります。" : "宣言と継続中の行動を解決してから、外部VLCで『空に降る雪』を上映します。"}</p>
            <div class="beat-actions">
              ${state.screened ? '<b>上映済み。同じ映像は繰り返しません。</b>' : deferred ? "" : hasLocalA10()
                ? '<button class="primary" id="btnPlayA10" type="button">🎬 A10『空に降る雪』を直接上映（81秒）</button><button class="btn-sub" id="btnVlcBlack" type="button">予備：黒画面で外部VLCへ</button>'
                : '<button class="danger" id="btnVlcBlack" type="button">黒画面・全消音でVLCへ</button>'}
              <button id="skipFilm" type="button">${state.screened?"湖畔の自由行動に戻る":"上映せずに湖畔の自由行動へ"}</button>
            </div>
          </div>
        ` : ""}
      </section>
    </div>
    ${whaleSeatNotesHtml()}
  `;
}

function buildSettlementHtml() {
  const total = session.totals(state).sum;
  const perPc = (total / 4).toFixed(2).replace(/\.00$/, "");
  const row = (label, key, vals) => `
    <div class="settle-row">
      <span>${esc(label)}</span>
      <div class="settle-opts">
        ${vals.map(v => `<button data-settle-key="${key}" data-settle-val="${v}" class="${state[key] === v ? "selected" : ""}" type="button">${v} GP</button>`).join("")}
      </div>
    </div>
  `;
  return `
    ${state.skippedVisit || state.flower === "unknown" ? session.gifts(state) : ""}
    ${session.evidence(state)}
    ${row("ベル：空雪花", "settleBell", session.bellAmounts(state))}
    ${row("タッカー：群生地の発見（20）／撤退時の経路救済（10）", "settleRoute", [0, 10, 20])}
    ${row("タッカー：辿り着ける地図・詳細追加（+40／部分+20）", "settleColony", [0, 20, 40])}
    ${row("タッカー：年渡の鯨（直接目撃のみ）", "settleWhale", state.witness?[0,50,100]:[0])}
    <div class="settle-row">
      <span>洞窟の青い石（値がつけられない特別な品）</span>
      <span class="pill pill-muted" id="settleGemStatus">${state.gem ? "取得済・売却不可（0 GP）" : "未取得（0 GP）"}</span>
    </div>
    ${session.account(state)}
    <div class="settle-total">
      <span>精算額 ${Number(total.toFixed(2))} GP</span>
      <span>均等分配の例　${perPc} GP / 人</span>
    </div>
  `;
}

function canShowFinale(cue) {
  return cue?.chapter === "epilogue" && state.beatIndex === 1 && !state.projectionHold &&
    !state.manualBlackout && !state.pinnedMediaId && (!state.blackout || state.skippedVisit);
}

function canShowWorkshopFinale(cue) {
  return canShowFinale(cue) && !state.skippedVisit && state.visitedCues.includes(cue.cueId);
}

function setFinale(show) {
  const cue = TIMELINE[state.cueIndex];
  if (show === finale || (show && !canShowFinale(cue)) ||
      (show === "workshop" && !canShowWorkshopFinale(cue))) return;
  finale = show;
  if (show && bgm.currentTrackId !== "waltz" && ASSETS.bgm.waltz) {
    pendingBgmCue = null;
    renderBgmPromptBar();
    bgm.transitionTo("waltz");
  }
  const output = projectionFor(cue);
  broadcastProjector(output);
  const preview = document.querySelector(".head-landscape");
  if (preview && output.src) preview.src = output.src;
  const titleBtn = document.getElementById("btnFinale");
  if (titleBtn) {
    titleBtn.textContent = show === true ? "Fin.を閉じる" : "Fin.を映す";
    titleBtn.setAttribute("aria-pressed", String(show === true));
  }
  const workshopBtn = document.getElementById("btnWorkshopFinale");
  if (workshopBtn) {
    workshopBtn.textContent = show === "workshop" ? "工房のFin.を閉じる" : "工房の余韻でFin.";
    workshopBtn.setAttribute("aria-pressed", String(show === "workshop"));
  }
  renderTopBar();
}

function syncWorkshopControls(ws) {
  const face = ws.querySelector('[data-work-cast="raul-face"]');
  if (!face) return; // Not the workshop mise-en-scène sheet.
  const raul = state.portraits.find(p => p.id === "raul");
  const bell = state.portraits.some(p => p.id === "bell");
  ws.querySelector('[data-beat-cast="0"]').hidden = Boolean(raul);
  ws.querySelector('[data-work-cast="raul-hide"]').hidden = !raul;
  face.hidden = !raul;
  face.textContent = raul?.face === "raul_smile" ? "通常の表情に戻す" : "微笑にする";
  ws.querySelector('[data-work-cast="bell-toggle"]').textContent = bell ? "ベルを隠す" : "ベルを出す";
}

function buildEpilogueStageHtml(cur) {
  const activeIdx = Math.max(0, Math.min(1, state.beatIndex || 0));
  const raulCast = cur.beats?.[0]?.cast;
  const raul = state.portraits.find(p => p.id === "raul");
  const bell = state.portraits.some(p => p.id === "bell");
  const canChangeCast = !state.blackout && !state.skippedVisit;
  return `
    <div class="beat-rail">
      <section class="beat-card ${activeIdx === 0 ? "active" : "done"}">
        <button class="beat-head" type="button" data-beat-select="0" ${state.skippedVisit?"disabled":""}>
          <span class="beat-num">${activeIdx > 0 ? "✓" : "1"}</span>
          <span class="beat-title">${state.skippedVisit?"工房での面会なし":"ラウルの工房　花便り"}</span>
        </button>
        ${activeIdx === 0 ? `
          <div class="beat-body">
            ${session.gifts(state)}
            ${state.whaleLink==="C" && !state.screened && (!state.guided || state.workshopStep==="story") ? movie("昔、仲間とあの湖で不思議な光景を見たんだ。") : ""}
            ${session.workshop(state)}
            <div class="beat-actions">
              ${raulCast ? `<button class="btn-sub" type="button" data-beat-cast="0" ${raul ? "hidden" : ""} ${canChangeCast ? "" : "disabled"}>ラウルを出す</button>` : ""}
              <button class="btn-sub" type="button" data-work-cast="raul-face" ${raul ? "" : "hidden"} ${canChangeCast ? "" : "disabled"}>${raul?.face === "raul_smile" ? "通常の表情に戻す" : "微笑にする"}</button>
              <button class="btn-sub" type="button" data-work-cast="raul-hide" ${raul ? "" : "hidden"} ${canChangeCast ? "" : "disabled"}>ラウルを隠す</button>
              <button class="btn-sub" type="button" data-work-cast="bell-toggle" ${canChangeCast ? "" : "disabled"}>${bell ? "ベルを隠す" : "ベルを出す"}</button>
              <button class="btn-sub" type="button" data-beat-next="1">精算を開く</button>
            </div>
          </div>
        ` : ""}
      </section>

      <section class="beat-card ${activeIdx === 1 ? "active" : ""}">
        <button class="beat-head" type="button" data-beat-select="1">
          <span class="beat-num">2</span>
          <span class="beat-title">30秒事務精算（合計GP・4人割）</span>
        </button>
        ${activeIdx === 1 ? `
          <div class="beat-body">
            ${buildSettlementHtml()}
            <button id="btnFinale" class="btn-sub" type="button" aria-pressed="${finale === true}" ${canShowFinale(cur) ? "" : "disabled"}>${finale === true ? "Fin.を閉じる" : "Fin.を映す"}</button>
            ${canShowWorkshopFinale(cur) ? `<button id="btnWorkshopFinale" class="btn-sub" type="button" aria-pressed="${finale === "workshop"}">${finale === "workshop" ? "工房のFin.を閉じる" : "工房の余韻でFin."}</button>` : ""}
            ${state.whaleLink==="D" && !state.screened?'<p class="take">Fin. 後、希望者のみ。卓を閉じ、コンソールの投影と音を止めてから、外部VLCでかつての湖の光景を上映します。希望がなければ上映しません。</p>':""}
          </div>
        ` : ""}
      </section>
    </div>
  `;
}

function wolfUndoLabel() {
  const step = state.wolfHistory.at(-1);
  if (!step) return "戻す";
  if (step.kind === "round") return "R" + step.round + " に戻す";
  if (step.kind === "reaction") return "反応を戻す";
  if (step.kind === "result") return "結果を戻す";
  return "HPを戻す";
}

function wolfStep(kind) {
  // Keep the original HP fields for saves opened on an older console.
  return {
    kind, round: state.wolfRound, reaction: state.wolfReactionUsed,
    hp: state.wolfHp, ac: state.wolfAc,
    relentless: state.wolfRelentlessUsed, result: state.wolfResult
  };
}

function saveWolfEdit(ws, before) {
  // A no-op (e.g. healing at maximum HP) must not bury the last reversible action.
  const spitOutTriggered = Boolean(
    before && !before.relentless && state.wolfRelentlessUsed && state.wolfResult === "吐き出し"
  );
  if (before) {
    const after = wolfStep(before.kind);
    if (Object.keys(before).some(key => before[key] !== after[key])) {
      state.wolfHistory.push(before);
      if (state.wolfHistory.length > 20) state.wolfHistory.shift();
    }
  }
  const active = document.activeElement;
  const target = active?.id ? "#" + CSS.escape(active.id)
    : active?.hasAttribute("data-dmg") ? '[data-dmg="' + active.dataset.dmg + '"]'
    : active?.hasAttribute("data-result") ? '[data-result="' + CSS.escape(active.dataset.result) + '"]' : null;
  saveAndKeepPosition(ws, ".journal,.beat-script-details,.qa-item");
  syncWolfAudio({ spitOutTriggered, restored: !before });
  if (state.guided && before?.result !== state.wolfResult && !state.blackout && !state.pinnedMediaId) {
    const cur = TIMELINE[state.cueIndex];
    broadcastProjector(projectionFor(cur));
    if (state.autoScore) bgm.transitionTo(sceneBgm(cur));
  }
  const control = target && ws.querySelector(target);
  if (state.wolfHp === 0 && before) ws.querySelector("#wolfOutcome")?.focus({preventScroll:true});
  else if (control) (control.disabled ? ws.querySelector("#wolfDmgInput") : control)?.focus();
}

function applyWolfDamage(ws, dmg) {
  if (!Number.isFinite(dmg) || dmg === 0 || state.wolfHp === 0) return;
  const before = wolfStep("hp");
  const nxt = state.wolfHp - dmg;
  if (nxt <= -state.wolfMaxHp) {
    state.wolfHp=0;state.wolfResult='即死';
    showToast("余剰ダメージが最大HP以上。即死扱い。魔石取得は別に確認");
  } else if (nxt <= 0 && !state.wolfRelentlessUsed) {
    state.wolfResult='吐き出し';
    state.wolfHp = 1;
    state.wolfAc = DATA.wolfDefaults.fleeAc;
    state.wolfRelentlessUsed = true;
    ambience.playEffect("manastone");
    showToast("《不屈の吐き出し》発動！ HP1・AC16・魔石ドロップ");
  } else {
    state.wolfHp = Math.max(0, Math.min(state.wolfMaxHp, nxt));
    if(!state.wolfHp)state.wolfResult="討伐";
  }
  saveWolfEdit(ws, before);
}

function movie(line){
  const direct = hasLocalA10();
  return `<div class="take">${line}${direct ? '<button class="primary" data-play-a10 type="button">🎬 A10を直接上映（81秒）</button>' : ''}<button data-movie type="button">${direct ? '予備：外部VLCへ' : '暗転・消音して上映'}</button></div>`;
}
function renderWorkspace() {
  const ws = document.getElementById("workspace");
  const seatsOpen = ws.querySelector(".rescue-seats [data-condition]")?.closest("details").open;
  const cur = TIMELINE[state.cueIndex];
  const sc = getScene(cur.chapter==="return" && state.picture==="E01-ST-016"?"epilogue":cur.sceneId);

  if (state.projectionHold || directFilm?.active || isStandby()) reader.mount(null, null);
  if (directFilm?.active) {
    ws.className = "workspace mode-sequence";
    const lake = directFilm.origin === "lake";
    const paused = directFilm.status === "paused";
    const statusText = directFilm.status === "starting" ? "再生準備中…" : paused ? "一時停止中" : "上映中";
    const audioNote = directFilm.mutedInProjector ? "音声：DM側同期再生" : "音声：プロジェクター再生";
    ws.innerHTML = `<div class="launch-card" id="directFilmCard">
      <h1>🎬 A10『空に降る雪』直接上映（${esc(statusText)}）</h1>
      <p><strong id="filmClock">${esc(formatFilmClock(directFilm.currentTime))} / ${esc(formatFilmClock(directFilm.duration))}</strong>　·　${esc(audioNote)}</p>
      <p>終了（81秒）で自動的に${lake ? "静かな湖（015）" : "工房"}へ滑らかに戻ります。緊急時は <b>[B]</b> で即座に黒画面・無音へ停止できます。</p>
      <div class="beat-actions" style="flex-wrap:wrap;gap:8px;justify-content:center;">
        <button class="primary" id="btnFilmPause" type="button">${paused ? "▶ 再開" : "⏸ 一時停止"}</button>
        <button id="btnFilmFinishNow" type="button">${lake ? "今すぐ静かな湖（015）へ進む" : "今すぐ工房へ戻る"}</button>
        <button id="btnFilmStop" type="button">⏹ 上映を中断・元の操作へ</button>
        <button class="btn-sub" id="btnFilmToVlc" type="button">予備：黒画面で外部VLCへ切替</button>
      </div>
    </div>`;
    ws.querySelector("#btnFilmPause")?.addEventListener("click", () => {
      if (!directFilm?.active) return;
      if (directFilm.status === "paused") {
        sendFilmCommand("resume");
      } else {
        sendFilmCommand("pause");
      }
    });
    ws.querySelector("#btnFilmFinishNow")?.addEventListener("click", () => {
      finishDirectFilm({ markScreened: true });
    });
    ws.querySelector("#btnFilmStop")?.addEventListener("click", () => {
      finishDirectFilm({ markScreened: false });
    });
    ws.querySelector("#btnFilmToVlc")?.addEventListener("click", () => {
      enterVlcFallback("外部VLCモードへ切替ました（黒画面＆全ミュート）");
    });
    return;
  }
  if(state.projectionHold){
    ws.className="workspace mode-sequence";
    const lake = cur.chapter === "whale" && ["A", "B"].includes(state.whaleLink);
    ws.innerHTML=`<div class="launch-card"><h1>外部上映中　投影は黒・音は停止中</h1>
      <p>宣言があればVLCを一時停止。実際の位置と作中時刻で裁定します。映像の尺を作中時計に加えません。</p>
      ${lake ? `<div>上映終了後は実際に見える景色へ。目撃・報酬は別に確認。</div>
        <button class="${state.whaleLink === "A" ? "primary" : ""}" id="afterFilm">湖畔へ　湖面のみ</button>
        <button id="afterFilmPetals">湖畔へ　散布を確認・花びらが見える</button>
        ${state.whaleLink === "B" ? '<button class="primary" id="afterFilmOral">視界外　退避先から口頭で続ける</button>' : ""}`
        : '<button class="primary" id="afterFilm">上映終了　手元の進行に戻る</button>'}
      <button id="stopFilm">上映を中断・元の操作へ</button></div>`;
    const back = returnPicture => {
      state.projectionHold = false;
      if (returnPicture !== undefined) state.screened = state.whaleLink;
      if (lake && returnPicture === "E01-ST-015") state.scattered = true;
      bgm.setMute(!!state.wasMuted);
      if (lake && returnPicture !== undefined && !state.manualBlackout) {
        // The blackout was only for VLC. Preserve the actual declaration card
        // in Back history, without ever showing it between the film and shore.
        state.blackout = !!state.wasBlackout;
        jumpToChapter("return", { returnPicture });
        return;
      }
      state.blackout = !!state.wasBlackout || state.manualBlackout;
      if (!state.blackout) unlockAudio();
      sendCurrentCueToProjector({silent:true});
    };
    ws.querySelector("#afterFilm").onclick = () => back("E01-ST-010");
    ws.querySelector("#afterFilmPetals")?.addEventListener("click", () => back("E01-ST-015"));
    ws.querySelector("#afterFilmOral")?.addEventListener("click", () => back(""));
    ws.querySelector("#stopFilm").onclick = () => back();
    return;
  }
  if (isStandby()) {
    ws.className = "workspace mode-sequence";
    ws.innerHTML = `
      <div class="launch-card overture">
        <div class="frontispiece">
          <small>ルオスエン　／　第 1 話　　DM 用</small>
          <h1>ある年の瀬、ルオスエンにて</h1>
          <div>開演まで投影は黒画面で待機します。　<a href="/field-guide.html" target="_blank" rel="noopener">進行表と配布メモ ↗</a></div>
        </div>
        <div class="launch-steps">
          <div class="launch-step ${projectorConnected ? "done" : ""}">
            <span class="launch-step-num">STEP 1</span>
            <span class="launch-step-name">${projectorConnected ? "✓ プロジェクター接続済" : "プロジェクターを開く"}</span>
            <button class="${projectorConnected ? "" : "primary"}" id="btnLaunchProj" type="button">${projectorConnected ? "再確認" : "ウィンドウを開く"}</button>
          </div>
          <div class="launch-step ${bgm.unlocked ? "done" : ""}">
            <span class="launch-step-num">STEP 2</span>
            <span class="launch-step-name">${bgm.unlocked ? "✓ 音声再生OK" : "音声再生を解禁"}</span>
            <button class="${projectorConnected && !bgm.unlocked ? "primary" : "btn-ready"}" id="btnLaunchAudio" type="button">${bgm.unlocked ? "✓ 準備完了" : "🔊 音声OKにする"}</button>
          </div>
          <div class="launch-step">
            <span class="launch-step-num">STEP 3</span>
            <span class="launch-step-name">台本・配役・選曲を連動</span>
            <button class="primary" id="btnGuidedStart" type="button">▶ 台本で開演</button>
            <button id="btnLaunchStart" type="button">自由進行で開演</button>
          </div>
        </div>
      </div>
    `;
    ws.querySelector("#btnLaunchProj")?.addEventListener("click", openProjectorWindow);
    ws.querySelector("#btnLaunchAudio")?.addEventListener("click", () => {
      unlockAudio();
      renderWorkspace();
      showToast("音声再生を解禁しました");
    });
    ws.querySelector("#btnGuidedStart").onclick = () => advanceNext();
    ws.querySelector("#btnLaunchStart").onclick = () => advanceNext(false);
    return;
  }

  // 1) EPILOGUE (centered 2-step flow + manual portrait bar)
  if (cur.sceneId === "epilogue") {
    ws.className = "workspace mode-sequence";
    ws.innerHTML = `
      <div class="stage-single">
        ${buildSceneHeadHtml(cur, sc)}
        <div class="scroll-pane">
          ${buildEpilogueStageHtml(cur)}
          <div class="portrait-host"></div>
        </div>
      </div>
    `;
  // 2) SEQUENCE (OP & HOME descent — centered read-aloud hero, zero clutter)
  } else if (cur.mode === "sequence") {
    const passing=!state.pinnedMediaId && cur.mediaId==="E01-ST-023" && state.art.cue==="ship";
    const terminal=descentStartedAt===null&&cur.mediaId==="E01-ST-023"&&!state.pinnedMediaId
      ? "GATEへ向かう前に一度だけ：「ここが地下のターミナルです。中央広場の下に、魔導船が泊まる港、PORTがあります。街道へ向かう人たちは、もう一段下のGATEから、別の昇降機に乗ります」" : "";
    const liftLine=cur.mediaId==="E01-ST-003"&&!state.pinnedMediaId
      ? {weight:"重い釣合錘が、すぐ脇を上へ抜けていきます。",fuel:"機関士が、ひとすくいの魔石屑を炉にくべます。"}[state.art.cue] : "";
    const guide=descentStartedAt!==null ? "合図するまで降下を続けます。景色を見せるときに「視界が開ける」。" :
      passing ? "船の行方を追う間は待つ。着いたら「次へ」で中央広場へ。" :
      terminal ? "景色を眺める間を取る。船を追う人がいたら汽笛を鳴らす。" : cur.guide;
    const speeches=liftLine?[{speaker:"描写のみ",lines:[liftLine]}]:passing?[{speaker:"語り",lines:["右手から、船が一隻。","遠い汽笛が、岩壁に長く響きます。"]}]:cur.speeches;
    ws.className = "workspace mode-sequence";
    ws.innerHTML = `
      <div class="stage-single">
        ${buildSceneHeadHtml(cur, sc)}
        <div class="seq-cue-note">${esc(guide)}${terminal?"<br>"+esc(terminal):""}</div>
        <div class="seq-script-stage">
          ${(speeches || []).map(blk => `
            <div>
              <div class="speech-speaker">${esc(blk.speaker)}</div>
              ${blk.lines.map(l => `<div class="speech-line">${esc(l)}</div>`).join("")}
            </div>
          `).join("")}
        </div>
      </div>
    `;
    if (ver4.active() && !state.pinnedMediaId) {
      ver4.mount(ws);
      if (state.blackout) ws.querySelector("#v4Controls").hidden = true;
      ws.querySelector(".scene-title").textContent = cur.opCue === 6 ? "ベルとタッカー" : "街から宿へ";
    } else if (cur.kind === "op" && !state.blackout && !state.pinnedMediaId)
      voiceButton(ws.querySelector(".seq-cue-note"), cur.opCue, ASSETS.voices,
        () => bgm.muted || state.projectionHold,
        line => bc?.postMessage({ type:"op-command", payload:{command:"voice", line} }), showToast);
  // 3) ROAD (D100 hero + quiet Q&A right rail)
  } else if (cur.sceneId === "road") {
    ws.className = "workspace mode-roleplay";
    ws.innerHTML = `
      <div class="stage-split">
        <div class="stage-primary">
          ${buildSceneHeadHtml(cur, sc)}
          <div class="scroll-pane">
            ${buildRoadStageHtml(cur)}
            <div class="portrait-host"></div>
          </div>
        </div>
        ${buildReferenceRailHtml(cur, sc)}
      </div>
    `;
  // 4) CAVE (Avoid vs Combat tab + quiet Q&A right rail)
  } else if (cur.sceneId === "cave") {
    ws.className = "workspace mode-combat";
    ws.innerHTML = `
      <div class="stage-split">
        <div class="stage-primary">
          ${buildSceneHeadHtml(cur, sc)}
          <div class="scroll-pane">
            ${buildCaveStageHtml(cur)}
          </div>
        </div>
        ${buildReferenceRailHtml(cur, sc)}
      </div>
    `;
  // 5) WHALE (Strict 3-step countdown → quote → VLC + quiet Q&A right rail)
  } else if (cur.sceneId === "whale") {
    ws.className = "workspace mode-combat";
    ws.innerHTML = `
      <div class="stage-split">
        <div class="stage-primary">
          ${buildSceneHeadHtml(cur, sc)}
          <div class="scroll-pane">
            ${buildWhaleStageHtml()}
          </div>
        </div>
        ${buildReferenceRailHtml(cur, sc)}
      </div>
    `;
  // 6) TOWN / GATE / LAKE (Step-by-step Beat Rail + subordinate portrait strip + quiet Q&A right rail)
  } else {
    ws.className = "workspace mode-roleplay";
    ws.innerHTML = `
      <div class="stage-split">
        <div class="stage-primary">
          ${buildSceneHeadHtml(cur, sc)}
          <div class="scroll-pane">
            ${buildBeatRailHtml(cur)}
            <div class="portrait-host"></div>
          </div>
        </div>
        ${buildReferenceRailHtml(cur, sc)}
      </div>
    `;
  }

  const seats = ws.querySelector(".rescue-seats [data-condition]")?.closest("details");
  if (seats && seatsOpen !== undefined) seats.open = seatsOpen || rescue.canOffer(state);
  const portraitHost = ws.querySelector(".portrait-host");
  if (portraitHost && !beforeReturnExit(cur)) {
    mountPortraitRemote(portraitHost, DATA.portraits, cur.portraitChoices || [], state.portraits, state.blackout, cast => {
      state.portraits = cast;
      saveState();
      broadcastProjector(projectionFor(cur));
      if (cur.chapter === "epilogue") syncWorkshopControls(ws);
    });
  }
  const rail=document.createElement("div");
  rail.className="session-tools";
  rail.innerHTML=session.take(state,cur,esc);
  if (descentStartedAt !== null) rail.querySelector('[data-art="ship"]')?.remove();
  const pane=ws.querySelector(".scroll-pane")||ws.querySelector(".seq-script-stage");
  if(pane){
    pane.prepend(rail);
    const caution=ws.querySelector('.spoiler-line');
    const ref=ws.querySelector('.stage-reference');
    if(caution&&ref)ref.prepend(caution);
  }
  ws.querySelector(".playback-switch")?.addEventListener("click", () => {
    setPlayback(!state.guided);
    if (state.portraits.some(p=>["bell","tucker"].includes(p.id))) broadcastProjector(projectionFor(cur));
    renderAll();
    ws.querySelector(".playback-switch")?.focus({preventScroll:true});
  });
  bindWorkspaceEvents(ws, sc);
  bindSession(ws,cur);
  // Append to the current DM note only. A pin, a later beat or a history entry
  // must not preload text for a different shot or reopen the panel by itself.
  mountReading(ws, cur);
}

function mountReading(ws, cur) {
  const encounter = cur.chapter === "road" ? roadEncounter() : null;
  const cue = getLiveScriptCue(state, cur, {encounter, study:towerStudy, descending:descentStartedAt !== null});
  let host = cue && (ws.querySelector(".line-guide .aside-line, .seq-cue-note, .reading") || ws.querySelector(".scene-head-info"));
  const emergency = cur.chapter === "cave" && (rescue.active(state.rescue) || state.wolfResult === "撤退");
  const wolfResponse = cur.chapter === "cave" && state.guided && !!state.wolfResult && !state.rescue.phase;
  const inline = (state.guided || emergency) && cue && cur.chapter !== "op" && !encounter &&
    (emergency || wolfResponse || !(cur.chapter === "cave" && state.caveTab === "combat")) &&
    !(cur.chapter === "epilogue" && state.beatIndex);
  if (cue?.id === "wolf-wounded" && ws.querySelector("#wolfWounded")) {
    ws.querySelector("#wolfWounded").textContent = "重傷　" + cue.paragraphs.map(p=>p.text).join("　");
    // Keep the combat controls directly under the current line.
    const line = ws.querySelector(".line-guide span");
    if (line) line.textContent = cue.paragraphs[0].text;
  }
  if (inline) {
    const pane = ws.querySelector(".scroll-pane, .seq-script-stage");
    const script = playbackScript(cue);
    host = script.querySelector(".playback-head");
    if (cur.chapter === "lake" && state.beatIndex !== 4) {
      const shadow = document.createElement("button");
      shadow.type = "button";
      shadow.id = "lakeWithoutHarvest";
      shadow.textContent = "採らずに留まる → 水面の異変";
      shadow.onclick = () => selectBeat(cur, 4);
      host.append(shadow);
    }
    if (cur.chapter === "town" && cur.beats[state.beatIndex + 1] && !towerStudy) {
      const route = document.createElement("button");
      route.type = "button";
      route.id = "chooseRoute";
      route.textContent = "行き先を選ぶ";
      route.onclick = () => openDestinations(cur);
      host.append(route);
    }
    if (towerStudy && !state.signed) {
      const report = document.createElement("button");
      report.type = "button";
      report.id = "agreeReport";
      report.textContent = "報告を約束して記録";
      report.onclick = () => { state.signed = true; selectBeat(cur, 1); };
      host.append(report);
    }
    if ((cur.chapter === "town" || cur.chapter === "lake" || cur.chapter === "return") && pane.querySelector(".beat-rail")) {
      const rail = pane.querySelector(".beat-rail");
      const details = document.createElement("details");
      details.className = "playback-outline";
      const summary = document.createElement("summary");
      summary.textContent = "進行メモ・別の段階を選ぶ";
      rail.replaceWith(details);
      details.append(summary, rail);
    }
    if (cur.chapter === "epilogue") ws.querySelector(".reading").replaceWith(script);
    else if (cur.chapter === "whale" && !state.beatIndex) {
      // Keep the same live controls in view, even on a 768px projector laptop.
      const timer = document.createElement("div");
      timer.className = "playback-timer";
      timer.append(ws.querySelector("#whaleTimerReadout"), ws.querySelector("#btnTimerGo"), ws.querySelector("#btnTimerRst"));
      pane.prepend(timer, script);
      ws.querySelector('[data-beat-select="0"] .beat-title').textContent = "宣言を聞く・解決する";
    }
    else if (cur.chapter === "whale" || cur.chapter === "cave") ws.querySelector(".session-tools").after(script);
    else pane.prepend(script);
    ws.querySelector(".line-guide")?.remove();
    if (cur.mode === "sequence" && cur.chapter === "home" && !["weight","fuel"].includes(state.art.cue))
      pane.querySelectorAll(":scope > div:not(.session-tools)").forEach(node => node.remove());
  } else if (encounter && cue && state.guided) {
    ws.querySelector(".line-guide")?.remove();
    host = ws.querySelector(".d100-result-title");
  }
  reader.mount(host, host ? cue : null);
}

function selectBeat(cur, index, cast = true) {
  if (!cur.beats?.[index] || state.beatIndex === index) return;
  if (cur.chapter === "whale" && index === 2 && pendingWhaleChoice(state)) return;
  if (state.guided) rememberView();
  setTowerStudy(false, {render:false});
  if (finale) setFinale(false);
  stopCountdown();
  const prevBeat = state.beatIndex;
  state.beatIndex = index;
  if (cur.chapter === "lake" && index === 4 && !state.blackout && !state.pinnedMediaId && state.picture === "E01-ST-011c") {
    state.picture = "E01-ST-010";
  }
  if (state.guided && cur.chapter === "lake" && !state.blackout && !state.pinnedMediaId) {
    if (index === 4) {
      fadeMusic();
      if (!state.whaleSoundPlayed && !bgm.muted) {
        unlockAudio();
        ambience.playManual("lake");
      }
      state.whaleSoundPlayed = true;
    }
    else if (state.autoScore) bgm.transitionTo(sceneBgm(cur));
  }
  const actor = cur.beats[index].cast;
  if (cast && actor && !state.blackout && cur.chapter !== "return") placePortraitOnStage(actor);
  else if (cur.chapter === "lake" && (index === 4 || prevBeat === 4) && !state.blackout && !state.pinnedMediaId) broadcastProjector(projectionFor(cur));
  else if (state.guided && (cur.cueId === "inn" || cur.chapter === "epilogue")) broadcastProjector(projectionFor(cur));
  saveState();
  renderAll();
  revealScriptGuide();
}

// A heading at the bottom of the list may open entirely below the fold.
// Keep the active summary and its reply together; leave the script and
// search caret alone. On phones the whole workspace scrolls as one column.
function revealReference({target}) {
  if (!target.open || !target.isConnected || !target.closest(".ref-hook")) return;
  const pane = target.closest(".scroll-pane");
  if (getComputedStyle(pane).overflowY === "visible") {
    if (target.firstElementChild === document.activeElement)
      target.scrollIntoView({block:"start"});
    return;
  }
  const top = target.getBoundingClientRect().top - pane.getBoundingClientRect().top;
  const overflow = top + target.offsetHeight - pane.clientHeight;
  if (top < 0 || overflow > 0) pane.scrollTop += top;
}

function bindReferenceContents(contents, sc) {
  contents.querySelectorAll("[data-flavor-used]").forEach(chk => {
    chk.addEventListener("change", () => {
      const set = new Set(state.usedFlavors || []);
      if (chk.checked) set.add(chk.dataset.flavorUsed);
      else set.delete(chk.dataset.flavorUsed);
      state.usedFlavors = [...set];
      saveState();
      chk.closest(".flavor-item").classList.toggle("used", chk.checked);
      contents.querySelector("#flavorUsedCount").textContent = `使用済 ${set.size}件`;
    });
  });

  // Search changes the results, not the search input, the scene, or the combat controls.
  const qaInp = contents.querySelector("#qaSearch");
  if (qaInp) {
    const clear = contents.querySelector("#btnClearSearch");
    const list = contents.querySelector(".qa-list");
    const countLabel = contents.querySelector(".qa-count");
    const tags = contents.querySelectorAll("[data-qa-tag]");
    const refreshQa = () => {
      state.qaQuery = qaInp.value;
      const { q, count, results } = buildQaResults(sc);
      countLabel.textContent = count + "件";
      list.innerHTML = results;
      list.scrollTop = 0;
      clear.hidden = !q;
      tags.forEach(b => b.classList.toggle("active", !q && b.dataset.qaTag === state.qaTag));
      saveState();
    };
    const clearQuery = () => {
      qaInp.value = "";
      refreshQa();
    };
    tags.forEach(b => b.addEventListener("click", () => {
      state.qaTag = b.dataset.qaTag;
      clearQuery();
    }));
    const commitQuery = () => {
      if (state.qaQuery !== qaInp.value) refreshQa();
    };
    qaInp.addEventListener("input", e => {
      // Pause at the first actual question, including IME pre-edit. Rebuilding
      // the workspace here would destroy the composing input and its caret.
      if (timerRunning && qaInp.value.trim()) {
        stopCountdown();
        const btn = document.getElementById("btnTimerGo");
        if (btn) btn.textContent = "▶ 再開";
        showToast("質問のため残り" + state.timerSec + "秒で停止。「再開」で続けます");
        const activeCue = TIMELINE[state.cueIndex];
        if (motionAllowed() && activeCue?.chapter === "whale" && !state.blackout && !state.pinnedMediaId && !state.projectionHold) {
          broadcastProjector(projectionFor(activeCue));
        }
      }
      if (!e.isComposing) commitQuery();
    });
    qaInp.addEventListener("compositionend", commitQuery);
    qaInp.addEventListener("keydown", e => {
      if (e.key === "Escape" && !e.isComposing && e.keyCode !== 229) clearQuery();
    });
    clear.addEventListener("click", () => {
      clearQuery();
      qaInp.focus();
    });
  }
}

function bindWorkspaceEvents(ws, sc) {
  const cur = TIMELINE[state.cueIndex];

  ws.querySelector("#btnManualSe")?.addEventListener("click", () => {
    unlockAudio();
    const preset = ambienceFor(cur);
    if (preset === "lake") fadeMusic();
    if (preset === "lake" && cur.chapter === "lake") {
      state.whaleSoundPlayed = true;
      saveState();
    }
    ambience.playManual(preset);
  });

  ws.querySelector("#btnLakeDropSe")?.addEventListener("click", () => {
    unlockAudio();
    ambience.playEffect("lakeDrop");
  });

  const contents = ws.querySelector(".ref-contents");
  if (contents) {
    // Only the index changes. Replacing the whole workspace would close
    // rulings, move the script and recreate every combat control.
    contents.addEventListener("toggle", revealReference, true);
    bindReferenceContents(contents, sc);
    const tabs = ws.querySelectorAll("[data-right-tab]");
    tabs.forEach(button => button.addEventListener("click", () => {
      if (button.classList.contains("active")) return;
      state.rightTab = button.dataset.rightTab;
      saveState();
      tabs.forEach(tab => {
        tab.classList.toggle("active", tab === button);
        tab.setAttribute("aria-pressed", String(tab === button));
      });
      contents.innerHTML = referenceContents(cur, sc);
      bindReferenceContents(contents, sc);
    }));
  }

  ws.querySelectorAll("[data-cam-id]").forEach(b => {
    b.addEventListener("click", () => {
      if (finale) setFinale(false);
      state[cameraKey()] = b.dataset.camId;
      broadcastProjector(projectionFor(cur));
      saveState();
      ws.querySelectorAll("[data-cam-id]").forEach(x => x.classList.toggle("active", x === b));
    });
  });

  ws.querySelector("#btnClearPin")?.addEventListener("click", () => togglePinMedia(state.pinnedMediaId));
  ws.querySelector("#btnClearPin2")?.addEventListener("click", () => togglePinMedia(state.pinnedMediaId));
  ws.querySelectorAll("[data-pin-media]").forEach(b => {
    b.addEventListener("click", () => togglePinMedia(b.dataset.pinMedia));
  });

  ws.querySelector("#btnTowerStudy")?.addEventListener("click", () => setTowerStudy(!towerStudy));
  ws.querySelector("#btnFinale")?.addEventListener("click", () => setFinale(finale !== true));
  ws.querySelector("#btnWorkshopFinale")?.addEventListener("click", () =>
    setFinale(finale === "workshop" ? false : "workshop"));

  // Beat Rail events
  ws.querySelectorAll("[data-beat-select]").forEach(b => {
    b.onclick = () => selectBeat(cur, Number(b.dataset.beatSelect), false);
  });
  ws.querySelectorAll("[data-beat-next]").forEach(b => {
    b.onclick = () => selectBeat(cur, Number(b.dataset.beatNext));
  });
  ws.querySelectorAll("[data-beat-cast]").forEach(b => {
    b.addEventListener("click", () => {
      const idx = parseInt(b.dataset.beatCast, 10);
      const spec = cur?.beats?.[idx]?.cast;
      if (spec) {
        placePortraitOnStage(spec);
        renderAll();
        revealScriptGuide();
      }
    });
  });
  ws.querySelectorAll("[data-work-cast]").forEach(b => {
    b.addEventListener("click", () => {
      if (state.blackout || state.skippedVisit || cur.chapter !== "epilogue") return;
      const op = b.dataset.workCast;
      const bell = state.portraits.some(p => p.id === "bell");
      if (op === "bell-toggle" && !bell) {
        placePortraitOnStage({ id: "bell", position: "right", face: "bell_normal" });
      } else {
        if (op === "raul-face") {
          state.portraits = state.portraits.map(p => p.id === "raul" ? {
            ...p, face: p.face === "raul_smile" ? "raul_normal" : "raul_smile"
          } : p);
        } else if (op === "raul-hide" || op === "bell-toggle") {
          state.portraits = state.portraits.filter(p => p.id !== (op === "raul-hide" ? "raul" : "bell"));
        } else return;
        saveState();
        broadcastProjector(projectionFor(cur));
      }
      renderAll();
      (ws.querySelector('[data-work-cast="' + op + '"]:not([hidden])') ||
        ws.querySelector('[data-beat-cast="0"]'))?.focus({ preventScroll: true });
    });
  });
  ws.querySelectorAll("[data-jump-cue-id]").forEach(b => {
    b.addEventListener("click", () => {
      if (b.dataset.jumpCueId === "inn" && cur.cueId === "inn") state.portraits = defaultPortraitsFor(cur);
      goToCueById(b.dataset.jumpCueId);
    });
  });

  // Cave tab
  ws.querySelectorAll("[data-cave-tab]").forEach(b => {
    b.addEventListener("click", () => {
      state.caveTab = b.dataset.caveTab;
      const score = sceneBgm(cur);
      if (state.autoScore && ASSETS.bgm[score]) {
        evaluateBgmProposal(null);
        bgm.transitionTo(score);
      } else if (state.caveTab !== "combat" && bgm.currentTrackId === "duel" && ASSETS.bgm.dungeon) {
        pendingBgmCue = null;
        renderBgmPromptBar();
        bgm.transitionTo("dungeon");
      } else {
        evaluateBgmProposal({bgm:state.caveTab==="combat"?"duel":"dungeon"});
      }
      saveState();
      renderAll();
    });
  });

  const notes = ws.querySelector("#whaleSeatNotes");
  if (notes) {
    notes.addEventListener("toggle", () => {
      if (notes.isConnected) whaleSeatNotesOpen = notes.open;
    });
    notes.querySelectorAll("[data-whale-note]").forEach(input => {
      input.addEventListener("input", () => {
        const seat = Number(input.closest("[data-seat]").dataset.seat);
        const rows = Array.from({ length: 4 }, (_, i) =>
          Object.fromEntries(WHALE_NOTE_FIELDS.map(([key]) => [key, whaleNoteAt(i, key)])));
        rows[seat][input.dataset.whaleNote] = input.value.slice(0, WHALE_NOTE_LIMIT);
        // Free notes never become outcomes, projection data or an advance signal.
        if (rows.some(row => Object.values(row).some(Boolean))) state.whaleSeatNotes = rows;
        else delete state.whaleSeatNotes;
        saveState();
      });
    });
  }

  // Whale link picker
  ws.querySelectorAll("[data-whale-link]").forEach(b => {
    b.addEventListener("click", () => {
      state.whaleLink = b.dataset.whaleLink;
      state.whaleSelected = true;
      saveState();
      renderWorkspace();
    });
  });

  // Epilogue settlement
  ws.querySelectorAll("[data-settle-key]").forEach(b => {
    b.addEventListener("click", () => {
      state[b.dataset.settleKey] = parseInt(b.dataset.settleVal, 10);
      saveAndKeepPosition(ws);
    });
  });

  // Road D100
  ws.querySelectorAll("[data-rsec]").forEach(b => {
    b.addEventListener("click", () => selectRoadSection(b.dataset.rsec));
  });
  const rInp = ws.querySelector("#roadRollInp");
  // Do not project intermediate digits of a physical D100 roll (e.g. 1 before 100).
  if (rInp && state.guided) {
    // Only a complete, explicit commit may change the saved roll, cast or detached reader.
    const confirm = ws.querySelector("#confirmRoll");
    const status = ws.querySelector("#rollStatus");
    const random = ws.querySelector("#btnRollRand");
    const skip = ws.querySelector("#skipRoll");
    const blocked = state.blackout || state.pinnedMediaId || state.projectionHold;
    rInp.disabled = random.disabled = !!blocked;
    if (skip) skip.onclick = () => advanceNext(true, true);
    const preview = () => {
      const value = rInp.value.normalize("NFKC").trim();
      const valid = /^[0-9]{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100;
      const dirty = hasRoadDraft();
      confirm.disabled = !!blocked || !dirty || !valid;
      random.disabled = !!blocked || dirty || !!roadEncounter();
      if (skip) skip.disabled = !!blocked || dirty;
      status.textContent = !dirty ? "" : valid ? "未確定　Enterで台本と立ち絵を更新・Escで取消" : "1〜100 の整数を入力してください。Escで取消";
      rInp.setAttribute("aria-invalid", String(dirty && !valid));
      return value;
    };
    const commit = () => {
      const value = preview();
      if (confirm.disabled) return;
      state.roadRoll = state.rolls[state.roadSec] = String(Number(value));
      commitRoadCast(cur);
      renderAll();
      revealEncounter();
    };
    preview();
    rInp.oninput = () => { preview(); renderMicroDock(); };
    rInp.onkeydown = e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault(); e.stopPropagation();
        if (e.key === "Enter") commit();
        else { rInp.value = state.roadRoll; preview(); renderMicroDock(); }
      }
    };
    confirm.onclick = commit;
    ws.querySelector("[data-encounter-cast]")?.addEventListener("click", () => commitRoadCast(cur, true));
  } else {
    let replacingRollInput = false;
    rInp?.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault(); e.stopPropagation(); commitRoadCast(cur);
      }
    });
    rInp?.addEventListener("blur", e => {
      if (!replacingRollInput && !e.relatedTarget?.closest("[data-encounter-cast]")) commitRoadCast(cur);
    });
    ws.querySelector("[data-encounter-cast]")?.addEventListener("click", () => commitRoadCast(cur, true));
    rInp?.addEventListener("input", () => {
      state.roadRoll = rInp.value.normalize("NFKC").replace(/[^0-9]/g,'').slice(0,3);
      state.rolls[state.roadSec]=state.roadRoll;
      saveState();
      replacingRollInput = true;
      renderAll();
      const el = document.getElementById("roadRollInp");
      if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
    });
  }
  ws.querySelector("#btnRollRand")?.addEventListener("click", () => {
    if (state.guided && (state.blackout || state.pinnedMediaId || roadEncounter())) return;
    state.roadRoll = String(Math.floor(Math.random() * 100) + 1);
    state.rolls[state.roadSec]=state.roadRoll;
    commitRoadCast(cur);
    saveState();
    renderAll();
    revealEncounter();
  });
  ws.querySelectorAll("[data-d6]").forEach(b => {
    b.addEventListener("click", () => {
      if (state.guided && (state.blackout || state.pinnedMediaId || state.projectionHold)) return;
      state.roadRoll = state.rolls[state.roadSec] = String(Number(b.dataset.d6));
      commitRoadCast(cur);
      saveState();
      renderAll();
      revealEncounter();
    });
  });

  // Wolf combat
  if (state.wolfHp === 0) {
    ws.querySelectorAll("[data-dmg],#wolfDmgInput,#btnWolfApplyDmg,#btnWolfNextR,#btnWolfRea")
      .forEach(control => { control.disabled = true; });
  }
  ws.querySelectorAll("[data-dmg]").forEach(b => {
    b.addEventListener("click", () => applyWolfDamage(ws, parseInt(b.dataset.dmg, 10)));
  });
  const dmgInp = ws.querySelector("#wolfDmgInput");
  dmgInp?.addEventListener("input", () => { wolfDamageDraft = dmgInp.value; });
  const commitCustomDmg = () => {
    if (!dmgInp?.reportValidity() || !Number.isInteger(dmgInp.valueAsNumber)) return;
    wolfDamageDraft = "";
    applyWolfDamage(ws, dmgInp.valueAsNumber);
  };
  ws.querySelector("#btnWolfApplyDmg")?.addEventListener("click", commitCustomDmg);
  dmgInp?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (!e.repeat) commitCustomDmg();
    }
  });
  ws.querySelector("#btnWolfUndo")?.addEventListener("click", () => {
    const last = state.wolfHistory.pop();
    if (!last) return;
    if (last.kind === "round" || last.kind === "reaction") {
      if (last.kind === "round") state.wolfRound = last.round;
      state.wolfReactionUsed = last.reaction;
      showToast(`Round ${state.wolfRound}・リアクション${last.reaction ? "使用済" : "未使用"} に戻しました`);
    } else {
      // Older saves contain only HP edits. Never infer a previous round from them.
      state.wolfHp = last.hp;
      state.wolfAc = last.ac;
      state.wolfRelentlessUsed = last.relentless;
      state.wolfResult = last.result || "";
      showToast(last.kind === "result" ? "巨狼の結果を戻しました" : "巨狼のHPを1手前に戻しました");
    }
    saveWolfEdit(ws);
  });
  ws.querySelector("#btnWolfRea")?.addEventListener("click", () => {
    const before = wolfStep("reaction");
    state.wolfReactionUsed = !state.wolfReactionUsed;
    saveWolfEdit(ws, before);
  });
  ws.querySelector("#btnWolfNextR")?.addEventListener("click", () => {
    const before = wolfStep("round");
    state.wolfRound += 1;
    state.wolfReactionUsed = false;
    saveWolfEdit(ws, before);
    showToast(`Round ${state.wolfRound} 開始`);
  });
  ws.querySelector("#btnWolfReset")?.addEventListener("click", async () => {
    if (!(await askConfirm("巨狼戦のHP・AC・ラウンド・リアクション・結果・入力履歴を初期化します。取得済みの魔石と精算は残ります。続けますか？", { confirmLabel: "初期化する" }))) return;
    wolfDamageDraft = "";
    state.wolfHp = state.wolfMaxHp;
    state.wolfAc = DATA.wolfDefaults.baseAc;
    state.wolfRelentlessUsed = false;
    state.wolfReactionUsed = false;
    state.wolfRound = 1;
    state.wolfHistory = [];state.wolfResult="";
    state.rescue = rescue.freshRescue();
    syncWolfAudio({ restored: true });
    saveState();
    renderAll();
  });

  ws.querySelector("#btnManastoneSe")?.addEventListener("click", () => {
    unlockAudio();
    ambience.playEffect("manastone");
  });

  // Whale timer, A10 direct screening & VLC fallback
  ws.querySelector("#skipFilm")?.addEventListener("click", () => jumpToChapter("return"));
  ws.querySelectorAll("#btnPlayA10,[data-play-a10]").forEach(btn => btn.addEventListener("click", () => {
    const origin = cur.chapter === "whale" && ["A", "B"].includes(state.whaleLink) ? "lake" : "workshop";
    startDirectFilm(origin);
  }));
  ws.querySelectorAll("#btnVlcBlack,[data-movie]").forEach(btn => btn.addEventListener("click", () => {
    if (navigationBlocked() || state.screened) return;
    enterVlcFallback();
  }));
  const syncWhaleProjection = () => {
    const activeCue = TIMELINE[state.cueIndex];
    if (motionAllowed() && activeCue?.chapter === "whale" && !state.blackout && !state.pinnedMediaId && !state.projectionHold) {
      broadcastProjector(projectionFor(activeCue));
    }
  };
  ws.querySelector("#btnTimerGo")?.addEventListener("click", () => {
    if (timerRunning) {
      stopCountdown();
    } else {
      if (state.timerSec <= 0) state.timerSec = 20;
      timerRunning = true;
      timerHandle = setInterval(() => {
        state.timerSec = Math.max(0, state.timerSec - 1);
        const readout = document.getElementById("whaleTimerReadout");
        if (readout) readout.textContent = `${state.timerSec}s`;
        if (state.timerSec === 0) {
          stopCountdown();
          const timerButton = document.getElementById("btnTimerGo");
          if (timerButton) {
            timerButton.textContent = state.guided ? "宣言を確認" : "20秒カウント開始";
            timerButton.disabled = state.guided;
          }
          showToast("20秒経過。各自の意図を確認し、準備ができたら上映方法へ");
          // Keep the DM in the same beat and leave any in-progress note focused.
        }
        saveState(); // Save the remaining seconds only. Reload never starts a timer.
        syncWhaleProjection();
      }, 1000);
    }
    saveState();
    syncWhaleProjection();
    renderWorkspace();
  });
  ws.querySelector("#btnTimerRst")?.addEventListener("click", () => {
    stopCountdown();
    state.timerSec = 20;
    saveState();
    syncWhaleProjection();
    renderWorkspace();
  });
}

function isNextSceneReady(cur) {
  if (isStandby()) return true;
  if (cur.beats && cur.beats.length) {
    const activeBeat = cur.beats[state.beatIndex || 0];
    if (activeBeat?.choices?.length) return false;
    return (state.beatIndex || 0) >= cur.beats.length - 1;
  }
  if (cur.mode === "sequence") return true;
  if (cur.sceneId === "road") return Number(state.roadRoll)>0&&Number(state.roadRoll)<=100;
  if (cur.sceneId === "cave") return Boolean(state.wolfResult || state.wolfRelentlessUsed || state.wolfHp <= 0);
  return false;
}

function renderMicroDock() {
  const cur = TIMELINE[state.cueIndex];
  const past=state.trail.at(-1);
  const prev = past&&TIMELINE[past.cueIndex];
  const nxt = TIMELINE[state.cueIndex + 1] || null;

  const ver4Prev = useVer4() && ver4.canPrev();
  const btnPrev = document.getElementById("btnPrev");
  btnPrev.disabled = (state.blackout && !fromTransport()) || state.projectionHold || (!prev&&!state.pinnedMediaId&&!towerStudy&&!ver4Prev);
  document.getElementById("prevBtnLabel").textContent = fromTransport() ? "搬送の相談に戻る" : towerStudy ? "塔の絵に戻す" : state.pinnedMediaId?"差し込みを終了":
    ver4Prev ? "前のカットへ戻る" :
    prev ? (prev.chapter==="epilogue" ? "工房　"+({door:"扉",receive:"花を渡す",empty:"話を聞く",story:"昔の話",write:"製本の手元",gift:"手渡し"}[past.workshopStep]||"会話") : getMedia(past.picture)?.name||prev.title) : "履歴なし";

  const btnNext = document.getElementById("btnNext");
  const kicker = document.getElementById("nextBtnKicker");
  const badgesEl = document.getElementById("nextBtnBadges");
  const label = document.getElementById("nextBtnLabel");
  const thumbWrap = document.getElementById("nextBtnThumb");
  const thumbImg = document.getElementById("nextBtnThumbImg");

  const ready = isNextSceneReady(cur);
  btnNext.classList.toggle("ready", ready && Boolean(nxt || isStandby()));

  if (!state.blackout && cur.chapter === "cave" && !state.pinnedMediaId) {
    const inRescue = rescue.active(state.rescue);
    const instructions = inRescue ? rescue.prompt(state.rescue)
      : rescue.canOffer(state) ? ["4席の状態を確認", "救援を始めるか確認してください", true]
      : state.guided && state.wolfResult === "撤退" && state.picture !== "E01-ST-012v" ? ["再挑戦か帰還を選ぶ", "広間Cを離れたら", true]
      : state.guided && !state.wolfResult && state.caveTab === "combat" ? ["戦闘の結果を確認", "解決を待つ・進行は停止中", true] : null;
    if (instructions) {
      if (inRescue) {
        btnPrev.disabled = false;
        document.getElementById("prevBtnLabel").textContent = state.rescue.phase === "entry" ? "救援開始を取り消す" : "救援を一手戻す";
      }
      btnNext.disabled = !!instructions[2];
      btnNext.classList.toggle("ready", !btnNext.disabled);
      badgesEl.innerHTML = "";
      thumbWrap.hidden = true;
      kicker.textContent = instructions[1];
      label.textContent = instructions[0];
      return;
    }
  }
  if (isStandby() && !state.projectionHold) {
    btnNext.disabled = false;
    kicker.textContent = "台本で開演・自動選曲";
    badgesEl.innerHTML = "";
    label.textContent = `▶ ${cur.title} を投影`;
    const startSrc = getThumbUrl(cur.thumb);
    if (startSrc) {
      if (thumbImg.dataset.src !== startSrc) { thumbImg.dataset.src = startSrc; thumbImg.src = startSrc; }
      thumbWrap.hidden = false;
    }
    else thumbWrap.hidden = true;
    return;
  }

  if (arrivalTimer !== null) {
    btnNext.disabled = true;
    badgesEl.innerHTML = "";
    thumbWrap.hidden = true;
    kicker.textContent = "夜景のあと、自動で登場";
    label.textContent = ascending ? "リフトで上昇中" : "ベルが駆け寄る";
    return;
  }
  if (needsRoadRoll(cur) || hasRoadDraft()) {
    btnNext.disabled = false;
    badgesEl.innerHTML = "";
    thumbWrap.hidden = true;
    kicker.textContent = hasRoadDraft() ? "入力中・投影はそのまま" : "一行の出目を待つ";
    label.textContent = "区間 " + state.roadSec + (hasRoadDraft() ? " の出目を確認" : " の D100 を入力");
    return;
  }
  const step = session.playbackStep(state, cur, towerStudy);
  if (step) {
    btnNext.disabled = false;
    btnNext.classList.add("ready");
    badgesEl.innerHTML = "";
    thumbWrap.hidden = true;
    kicker.textContent = step.hint;
    label.textContent = step.label + "　→";
    return;
  }
  if(state.blackout||state.projectionHold||["town","return"].includes(cur.chapter)){
    btnNext.disabled=state.blackout||state.projectionHold;
    btnNext.classList.toggle('ready',!btnNext.disabled);
    badgesEl.innerHTML="";thumbWrap.hidden=true;
    kicker.textContent=btnNext.disabled?"投影停止中":"選択するまで投影を維持";
    label.textContent=state.projectionHold?"上映中":state.skippedVisit?"面会なしで精算":
      state.blackout?"B で復帰":cur.chapter==="town"?"行き先を選ぶ　→":
      session.atReturnLake(state,cur)?"帰還の宣言を確認　→":"工房へ行くか選ぶ　→";
    return;
  }
  if (!state.pinnedMediaId && (ver4.active() || cur.opCue === 5 && useVer4())) {
    btnNext.disabled = false;
    thumbWrap.hidden = true;
    badgesEl.innerHTML = "";
    kicker.textContent = cur.opCue === 5 ? "4人全員に発言の機会を" : "Ver.4";
    label.textContent = cur.opCue === 5 ? "紹介を終えて掛け合いを始める" : ver4.label();
    return;
  }
  const lakeNext = cur.chapter === "lake" && !state.pinnedMediaId && session.nextLakeShot(state.picture || cur.mediaId);
  if (lakeNext) {
    btnNext.disabled = false; badgesEl.innerHTML = ""; thumbWrap.hidden = true;
    kicker.textContent = "地底湖・次の投影";
    label.textContent = lakeNext[1] + "　→";
    return;
  }
  if (needsCaveExitConfirm(cur)) {
    btnNext.disabled = false;
    badgesEl.innerHTML = "";
    thumbWrap.hidden = true;
    kicker.textContent = "選択するまで洞窟の絵を維持";
    label.textContent = "洞窟を抜けたか確認　→";
    return;
  }
  if (awaitingDeclarations(cur)) {
    btnNext.disabled = true;
    badgesEl.innerHTML = "";
    thumbWrap.hidden = true;
    kicker.textContent = "湖の投影を維持";
    label.textContent = "各自の宣言を解決してから上映へ";
    return;
  }
  if (state.guided && cur.cueId === "home_descent" && motionAllowed() && projectorConnected) {
    btnNext.disabled = false;
    thumbWrap.hidden = true;
    badgesEl.innerHTML = "";
    kicker.textContent = "次の合図まで岩壁を映す";
    label.textContent = "降下を始める　→";
    return;
  }
  if (descentStartedAt !== null) {
    btnNext.disabled = false;
    thumbWrap.hidden = true;
    badgesEl.innerHTML = "";
    kicker.textContent = "降下中（ループ）";
    label.textContent = "視界が開ける";
    return;
  }
  if(cur.chapter==='epilogue'&&!state.beatIndex){
    const next=session.nextWork(state);
    btnNext.disabled=false;btnNext.classList.add('ready');thumbWrap.hidden=true;
    badgesEl.innerHTML='';
    kicker.textContent=next?'工房　次の所作へ':'カードを読む間をおく';
    label.textContent=next?next[1]+'　→':'物語を終えて精算へ　→';
    return;
  }
  const section = nextR65Section(cur);
  if (section) {
    btnNext.disabled = false;
    thumbWrap.hidden = true;
    badgesEl.innerHTML = "";
    kicker.textContent = ready ? "同じ絵のまま次の区間へ" : "出目未確定・そのまま進めます";
    label.textContent = "R65　区間 " + section + " の遭遇表へ　→";
    return;
  }
  btnNext.disabled = !nxt;
  if (!nxt) {
    kicker.textContent = "完了";
    badgesEl.innerHTML = "";
    label.textContent = "終幕";
    thumbWrap.hidden = true;
    return;
  }

  const nxtThumbId = nxt.kind === "image" ? nxt.mediaId : nxt.thumb;
  const nxtSrc = (cur.mode === "sequence" && nxtThumbId) ? getThumbUrl(nxtThumbId) : null;
  if (nxtSrc) {
    if (thumbImg.dataset.src !== nxtSrc) { thumbImg.dataset.src = nxtSrc; thumbImg.src = nxtSrc; }
    thumbWrap.hidden = false;
  } else {
    thumbWrap.hidden = true;
  }

  kicker.textContent = ready ? "次の場面へ" : "次の場面へ進む";

  const badges = [];
  if (nxt.seNote) badges.push(`<span class="pill pill-danger">${esc(nxt.seNote)}</span>`);
  if (nxt.bgm && nxt.bgm !== "keep" && nxt.bgm !== cur.bgm) {
    badges.push(`<span class="pill pill-muted">BGM→${esc(trackShortName(nxt.bgm))}</span>`);
  }
  badgesEl.innerHTML = badges.join("");
  label.textContent = cur.chapter === "whale" ? "上映せずに湖畔の自由行動へ" : `▶ ${nxt.title}`;
}

function openOverview() {
  reader.close({ restore: false });
  const modal = document.getElementById("overviewModal");
  const body = document.getElementById("overviewBody");

  const byChapter = CHAPTERS.map(ch => ({
    ...ch,
    items: TIMELINE.map((c, idx) => ({ ...c, idx })).filter(c => c.chapter === ch.id)
  }));

  body.innerHTML = byChapter.map(ch => `
    <section data-ov-chap="${ch.id}">
      <div class="ov-group-title">${esc(ch.label)}（${ch.items.length}）</div>
      <div class="ov-grid">
        ${ch.items.map(c => `
          <button class="ov-card ${c.idx === state.cueIndex ? "current" : ""}" data-jump-cue="${c.idx}" type="button">
            <div class="ov-card-head">
              <span>#${String(c.idx + 1).padStart(2, "0")}</span>
            </div>
            <div class="ov-card-title">${esc(c.title)}</div>
            <div class="ov-card-guide">${esc(c.guide)}</div>
          </button>
        `).join("")}
      </div>
    </section>
  `).join("");

  body.querySelectorAll("[data-jump-cue]").forEach(b => {
    b.addEventListener("click", () => {
      const idx = parseInt(b.dataset.jumpCue, 10);
      closeAllModals();
      goToCue(idx, { silent: false });
    });
  });

  modal.hidden = false;
}

function openPartyModal() {
  reader.close({ restore: false });
  const modal = document.getElementById("partyModal");
  const body = document.getElementById("partyBody");

  body.innerHTML = `
    <div class="party-grid">
      ${state.party.map((pc, idx) => `
        <div class="pc-card">
          <strong style="font-size:13px;color:var(--text);">PC ${idx + 1}</strong>
          <label class="pc-card-row"><span>名前</span><input data-pc-idx="${idx}" data-pc-field="name" value="${esc(pc.name)}"></label>
          <label class="pc-card-row"><span>種族・職</span><input data-pc-idx="${idx}" data-pc-field="role" value="${esc(pc.role)}"></label>
          <label class="pc-card-row"><span>紹介文（投影）</span><input maxlength="90" data-pc-idx="${idx}" data-pc-field="intro" value="${esc(pc.intro)}"></label>
          <label class="pc-card-row"><span>受動〈知覚〉</span><input data-pc-idx="${idx}" data-pc-field="pp" value="${esc(pc.pp)}"></label>
          <label class="pc-card-row"><span>暗視</span><input data-pc-idx="${idx}" data-pc-field="darkvision" value="${esc(pc.darkvision)}"></label>
          <label class="pc-card-row"><span>光源・メモ</span><input data-pc-idx="${idx}" data-pc-field="light" value="${esc(pc.light)}"></label>
        </div>
      `).join("")}
    </div>
  `;

  body.querySelectorAll("[data-pc-idx]").forEach(inp => {
    inp.addEventListener("input", () => {
      const i = parseInt(inp.dataset.pcIdx, 10);
      state.party[i][inp.dataset.pcField] = inp.value;
      buildTimeline();renderAll();
      saveState();
    });
  });

  modal.hidden = false;
}

function openPendingModal() {
  const modal = document.getElementById("pendingModal");
  const body = document.getElementById("pendingBody");

  const stills = (DATA.mediaItems || []).filter(m => m.type === "image");
  const missingStills = stills.filter(m => !ASSETS.stills[m.file]);
  const missingBgms = Object.values(DATA.bgmTracks || {}).filter(t => !ASSETS.bgm[t.id]);

  const items = [
    {title:"投影 "+(stills.length-missingStills.length)+" / "+stills.length+"　音楽 "+(6-missingBgms.length)+" / 6",
     status:missingStills.length||missingBgms.length?"要確認":"読込可",pill:"pill-muted",
     desc:[...missingStills,...missingBgms].map(x=>x.name).join("、")||"湖の絵とループ音源は試演用。映像本編は別途VLCで開いてください。"},
    {title:"PC紹介と手渡し",status:"卓前確認",pill:"pill-muted",desc:"PC欄の名前・種族職・紹介文は投影されます。光源やメモは手元のみ。紙カードと花を準備。"}
  ];
  body.innerHTML = items.map(it => `
    <div class="pend-item">
      <div>
        <div class="pend-title">${esc(it.title)}</div>
        <div class="pend-desc">${esc(it.desc)}</div>
      </div>
      <span class="pill ${it.pill}">${esc(it.status)}</span>
    </div>
  `).join("");

  body.insertAdjacentHTML("beforeend",'<p><a href="/field-guide.html" target="_blank">卓の早見表・配布用の依頼メモ ↗</a></p><button id="restartTable">新しい卓を開始（PC入力を残す）</button>');
  body.querySelector("#restartTable").onclick=async ()=>{
    if(!(await askConfirm("PC入力以外の進行・時計・精算を消して開演前に戻りますか？", { confirmLabel: "開演前に戻す" })))return;
    towerStudy = false;
    stopCountdown();state={...DEFAULT_STATE(),party:state.party};saveState();
    broadcastProjector({mode:"blackout"});location.reload();
  };
  modal.hidden = false;
}


function askConfirm(message, { confirmLabel = "実行する", cancelLabel = "キャンセル" } = {}) {
  const dialog = document.getElementById("confirmDialog");
  if (!dialog || typeof dialog.showModal !== "function") return Promise.resolve(false);
  if (dialog.open) dialog.close();
  dialog.innerHTML = `<p id="confirmMessage"></p>
    <div class="confirm-actions">
      <button type="button" id="confirmCancel" autofocus></button>
      <button type="button" id="confirmOk" class="confirm-ok"></button>
    </div>`;
  dialog.querySelector("#confirmMessage").textContent = message;
  dialog.querySelector("#confirmCancel").textContent = cancelLabel;
  dialog.querySelector("#confirmOk").textContent = confirmLabel;
  return new Promise(resolve => {
    let settled = false;
    const finish = ok => {
      if (settled) return;
      settled = true;
      if (dialog.open) dialog.close();
      resolve(ok);
    };
    dialog.querySelector("#confirmCancel").onclick = () => finish(false);
    dialog.querySelector("#confirmOk").onclick = () => finish(true);
    dialog.addEventListener("cancel", e => { e.preventDefault(); finish(false); }, { once: true });
    dialog.showModal();
  });
}

function playPreflightTone() {
  unlockAudio();
  const ctx = bgm.context;
  if (!ctx) return { ok: false, detail: "AudioContext 未初期化" };
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.35);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch (_) {}
    };
    osc.start(now);
    osc.stop(now + 1.0);
    return { ok: true, detail: "1秒テスト音OK" };
  } catch (err) {
    return { ok: false, detail: String(err?.message || err) };
  }
}

async function runPreflight() {
  const box = document.getElementById("preflightResult");
  const btn = document.getElementById("btnPreflight");
  if (btn) btn.disabled = true;
  unlockAudio();
  if (bgm.context && bgm.context.state === "suspended") {
    try { await bgm.context.resume(); } catch (_) {}
  }
  const audioOk = Boolean(bgm.context && bgm.context.state === "running");
  let health = null;
  let healthErr = "";
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    health = await res.json();
  } catch (err) {
    healthErr = String(err?.message || err);
  }
  const ver4Ok = Boolean(health?.ver4?.ok);
  const ver4Label = health ? `${health.ver4.ready}/${health.ver4.expected}` : "取得失敗";
  const bgmOk = Boolean(health?.bgm?.ok);
  const bgmLabel = health ? `${health.bgm.ready}/${health.bgm.expected}` : "取得失敗";
  const stillsOk = Boolean(health?.stills?.ok);
  const specimenOk = Boolean(health?.specimen?.ok);
  const projOk = Boolean(projectorConnected);
  const tone = playPreflightTone();
  const allOk = audioOk && ver4Ok && bgmOk && stillsOk && specimenOk && projOk && tone.ok;

  if (box) {
    const rows = [
      { label: "音声解錠 (AudioContext)", ok: audioOk, val: audioOk ? "OK" : (bgm.context?.state || "未解錠") },
      { label: "Ver.4 音声 (18本SHA)", ok: ver4Ok, val: ver4Ok ? `OK (${ver4Label})` : `異常 (${ver4Label})` },
      { label: "BGM 準備 (6曲SHA)", ok: bgmOk, val: bgmOk ? `OK (${bgmLabel})` : `異常 (${bgmLabel})` },
      { label: "静止画・標本", ok: stillsOk && specimenOk, val: (stillsOk && specimenOk) ? "OK" : "欠損あり" },
      { label: "投影窓接続", ok: projOk, val: projOk ? "接続中" : "未接続（投影窓を開く）" },
      { label: "A10 本編映像", ok: true, val: health?.a10Film?.available ? "直接再生OK（81秒）" : "未配置（外部VLC予備）" },
      { label: "1秒テスト音", ok: tone.ok, val: tone.ok ? "鳴動OK" : tone.detail }
    ];
    const details = [
      ...(healthErr ? [`/api/health 取得失敗: ${healthErr}`] : []),
      ...(health?.issues || [])
    ];
    box.hidden = false;
    box.className = "preflight-result " + (allOk ? "ok" : "warn");
    box.dataset.status = allOk ? "ok" : "warn";
    box.innerHTML = rows.map(r => `<div class="pf-row"><span>${esc(r.label)}</span><span class="pf-badge ${r.ok ? "ok" : "warn"}">${esc(r.val)}</span></div>`).join("") +
      (details.length ? `<div class="pf-detail">${details.slice(0, 4).map(d => esc(d)).join("<br>")}</div>` : "");
  }
  if (btn) btn.disabled = false;
  showToast(allOk ? "プリフライト完了：すべて緑（開演OK）" : "プリフライト完了：要確認項目があります");
  return { ok: allOk, audioOk, ver4Ok, bgmOk, stillsOk, specimenOk, projOk, toneOk: tone.ok, health };
}

function closeAllModals() {
  if(!document.getElementById("partyModal").hidden && TIMELINE[state.cueIndex]?.kind==="op")
    publishCue(TIMELINE[state.cueIndex],true);
  document.getElementById("overviewModal").hidden = true;
  document.getElementById("partyModal").hidden = true;
  document.getElementById("pendingModal").hidden = true;
  document.getElementById("helpModal").hidden = true;
  document.getElementById("setupPopover").hidden = true;
}

function renderBgmBar(info) {
  if (info.muted) { stopLine(); ver4.pause("消音中"); }
  syncAmbience();
  const sel = document.getElementById("bgmSelect");
  if (sel) sel.value = info.trackId || "silent";
  const map = { playing: "再生", silent: "無音", missing: "未配置", blocked: "要解禁", loading: "読込中", failed: "読込失敗" };
  const badge = document.getElementById("bgmStatusBadge");
  badge.textContent = info.muted ? "消音" : bgm.speaking ? "声を優先" : (info.ducked ? "小声" : (map[info.status] || "待機"));
  badge.className = "bgm-dot " + (info.muted ? "danger" : (info.status === "playing" ? "playing" : ""));
  document.getElementById("bgmStrip").classList.toggle("ducked", !!info.ducked);
  document.getElementById("btnDuck").classList.toggle("on", !!info.ducked);
  document.getElementById("btnMute").classList.toggle("on", !!info.muted);
  if (info.unlocked) {
    const rb = document.getElementById("btnReady");
    rb.classList.add("unlocked");
    rb.textContent = "✓ 音声OK";
  }
}

function updateClock(force = false) {
  const pop = document.getElementById("setupPopover");
  if (!force && pop && pop.hidden) return;
  const el = document.getElementById("clockChip");
  if (!el) return;
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const elapsedSec = Math.max(0, Math.floor((Date.now() - (state.sessionStartMs || Date.now())) / 1000));
  const em = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const es = String(elapsedSec % 60).padStart(2, "0");
  const next = `${hh}:${mm} ｜ ${em}:${es}`;
  if (el.textContent !== next) el.textContent = next;
}

function renderAll() {
  renderTopBar();
  renderWorkspace();
  renderMicroDock();
}

async function init() {
  loadState();
  state.blackout=true;state.portraits=[];
  // The single-controller lock has been granted. Blank the old projection even
  // if a slow or missing catalog later prevents the console from initializing.
  broadcastProjector({mode:"blackout"});
  const [dataRes, assetsRes] = await Promise.all([
    fetch("/data/episode01-data.json"),
    fetch("/api/assets")
  ]);
  DATA = await dataRes.json();
  ASSETS = await assetsRes.json();
  const metaCrossfade = Number(DATA.meta?.bgmCrossfadeSec);
  if (Number.isFinite(metaCrossfade) && metaCrossfade >= 0) bgm.crossfadeSec = metaCrossfade;
  const metaDuck = Number(DATA.meta?.duckingGain);
  if (Number.isFinite(metaDuck) && metaDuck > 0 && metaDuck <= 1) {
    bgm.duckingGain = metaDuck;
    ambience.duckingGain = metaDuck;
  }
  if (DATA.meta?.version) {
    const verLabel = `v${DATA.meta.version}`;
    const verBadge = document.getElementById("consoleVerBadge");
    if (verBadge) verBadge.textContent = verLabel;
    document.title = `ルオスエン第一話 DM コックピット ${verLabel}`;
  }
  const helpDuckPct = document.getElementById("helpDuckPct");
  if (helpDuckPct) helpDuckPct.textContent = `${Math.round(bgm.duckingGain * 100)}%`;
  buildTimeline();
  if (!state.plazaTimeline) {
    // v3.4 stored numeric positions, including every Back entry.
    const at = TIMELINE.findIndex(c => c.cueId === "west_plaza_day");
    for (const view of [state, ...state.trail]) {
      if (Number.isInteger(view.cueIndex) && view.cueIndex >= at) view.cueIndex++;
      if (TIMELINE[view.cueIndex]?.chapter === "return" && view.picture === "E01-ST-001")
        view.picture = "E01-ST-016";
    }
    state.plazaTimeline = true;
  }
  populateBgmSelect();
  state.cueIndex = Number.isInteger(state.cueIndex) ? Math.max(0, Math.min(TIMELINE.length - 1, state.cueIndex)) : 0;
  // Legacy saves have no return origin. Use their actual preceding scene; if the
  // history is absent, retain a specific lake plate, not the old automatic 010.
  let lastNonReturn;
  for (const view of [...state.trail, state]) {
    const chapter = TIMELINE[view.cueIndex]?.chapter;
    if (chapter !== "return") { lastNonReturn = chapter || lastNonReturn; continue; }
    if (view.returnOrigin) continue;
    view.returnOrigin = ["lake", "whale"].includes(lastNonReturn) ? lastNonReturn
      : !lastNonReturn && view.picture === "E01-ST-015" ? "whale"
      : !lastNonReturn && /^E01-ST-01(?:0b|[1-3][a-c]?)$/.test(view.picture) ? "lake" : "away";
    if (view.returnOrigin === "away" && !["E01-ST-006", "E01-ST-016"].includes(view.picture)) {
      view.picture = "";
      view.art = {};
      view.beatIndex = 1;
    }
  }
  const cue = TIMELINE[state.cueIndex];
  validateWhaleStep(cue);
  ver4.sync(useVer4() ? cue.opCue : undefined);
  state.portraits = !state.blackout && supportsPortraits(cue) ? restorePortraits(state.portraits, DATA.portraits) : [];
  saveState();
  broadcastProjector(projectionFor(cue));
  bgm.configure(DATA.bgmTracks, ASSETS.bgm, ASSETS.bgmLoops, ASSETS.bgmStems);
  syncWolfAudio();
  if (typeof window !== "undefined") {
    Object.defineProperty(window, "__ruosuenAudio", {
      value: Object.freeze({ bgm, ambience }),
      configurable: true
    });
  }
  if(state.projectionHold)bgm.setMute(true);
  applyBgmVolume();
  document.getElementById("bgmVolume").value = String(state.bgmVolume ?? 0.65);
  const voiceVolInput = document.getElementById("voiceVolume");
  if (voiceVolInput) {
    voiceVolInput.value = String(ver4.getVolume());
    voiceVolInput.addEventListener("input", () => ver4.setVolume(voiceVolInput.valueAsNumber));
  }

  document.getElementById("guided").onchange = e => {
    setPlayback(e.target.checked);
    renderAll();
  };
  document.getElementById("autoScore").onchange = e => {
    state.autoScore = e.target.checked;
    saveState();
    renderAll();
  };
  const ambientFirstSwitch = document.getElementById("ambientFirst");
  ambientFirstSwitch.checked = state.ambientFirst;
  ambientFirstSwitch.addEventListener("change", () => {
    state.ambientFirst = ambientFirstSwitch.checked;
    applyBgmVolume();
    saveState();
  });

  const motion = document.getElementById("motionEnabled");
  const ambientSwitch = document.getElementById("ambienceEnabled");
  const ambientVolume = document.getElementById("ambienceVolume");
  function syncMotion() {
    motion.checked = motionAllowed();
    motion.disabled = reducedMotion.matches;
    motion.parentElement.title = reducedMotion.matches ? "端末の視差効果を減らす設定を優先中" : "";
    if (!motionAllowed() && descentStartedAt !== null) {
      finishDescent();
      renderWorkspace();
    }
    const output = projectionFor(TIMELINE[state.cueIndex]);
    if (output.mode === "image" || output.mode === "webapp") broadcastProjector(output);
  }
  syncMotion();
  reducedMotion.addEventListener("change", syncMotion);
  ambientSwitch.checked = state.ambienceEnabled;
  ambientVolume.value = state.ambienceVolume;
  ambientVolume.disabled = !state.ambienceEnabled;
  motion.addEventListener("change", () => {
    state.motionEnabled = motion.checked;
    syncMotion();
    saveState();
  });
  ambientSwitch.addEventListener("change", () => {
    state.ambienceEnabled = ambientSwitch.checked;
    ambientVolume.disabled = !ambientSwitch.checked;
    if (ambientSwitch.checked) unlockAudio();
    syncAmbience();
    saveState();
  });
  ambientVolume.addEventListener("input", () => {
    state.ambienceVolume = ambientVolume.valueAsNumber;
    syncAmbience();
    saveState();
  });
  document.getElementById("foleyEnabled").addEventListener("change", e => {
    state.foleyEnabled = e.target.checked;
    syncAmbience();
    saveState();
  });

  const setupPop = document.getElementById("setupPopover");
  document.getElementById("btnSetup").addEventListener("click", (e) => {
    e.stopPropagation();
    reader.close({ restore: false });
    setupPop.hidden = !setupPop.hidden;
    if (!setupPop.hidden) updateClock(true);
  });
  document.addEventListener("click", (e) => {
    if (!setupPop.hidden && !setupPop.contains(e.target) && e.target.id !== "btnSetup") {
      setupPop.hidden = true;
    }
  });

  document.getElementById("btnReady").addEventListener("click", () => {
    unlockAudio();
    if (bc) bc.postMessage({ type: "ping" });
    renderWorkspace();
    showToast("音声再生を解禁しました");
  });

  document.getElementById("btnOpenProjector").addEventListener("click", openProjectorWindow);
  document.getElementById("btnReconnectProjector")?.addEventListener("click", openProjectorWindow);
  document.getElementById("btnPreflight")?.addEventListener("click", () => { void runPreflight(); });

  document.getElementById("btnResetClock").addEventListener("click", () => {
    state.sessionStartMs = Date.now();
    saveState();
    updateClock();
    showToast("経過タイマーをリセットしました");
  });

  document.getElementById("bgmSelect").addEventListener("change", (e) => {
    if(state.projectionHold)return;
    const val = e.target.value;
    if (state.autoScore) {
      state.autoScore = false;
      saveState();
      renderAll();
    }
    unlockAudio();
    bgm.transitionTo(val);
    pendingBgmCue = null;
    renderBgmPromptBar();
    showToast(`BGM：${trackShortName(val)}`);
  });

  document.getElementById("btnApplySuggestedBgm").addEventListener("click", () => {
    if (!pendingBgmCue) return;
    const target = pendingBgmCue;
    unlockAudio();
    bgm.transitionTo(target);
    pendingBgmCue = null;
    renderBgmPromptBar();
    showToast(`BGM：${trackShortName(target)}`);
  });

  document.getElementById("btnKeepCurrentBgm").addEventListener("click", () => {
    pendingBgmCue = null;
    renderBgmPromptBar();
  });

  document.getElementById("btnNext").addEventListener("click", advanceNext);
  document.getElementById("btnPrev").addEventListener("click", rewindPrev);
  document.getElementById("btnBlackout").addEventListener("click", toggleBlackout);
  document.getElementById("btnRetryImage").addEventListener("click", () => {
    if (!projectionError.hidden) broadcastProjector(projectionFor(TIMELINE[state.cueIndex]));
  });
  document.getElementById("btnOverview").addEventListener("click", openOverview);
  document.getElementById("btnParty").addEventListener("click", openPartyModal);
  document.getElementById("btnPending").addEventListener("click", () => {
    setupPop.hidden = true;
    openPendingModal();
  });
  document.getElementById("btnCloseOverview").addEventListener("click", closeAllModals);
  document.getElementById("btnCloseParty").addEventListener("click", closeAllModals);
  document.getElementById("btnClosePending").addEventListener("click", closeAllModals);
  document.getElementById("btnHelp").addEventListener("click", () => {
    setupPop.hidden = true;
    const hm = document.getElementById("helpModal");
    hm.hidden = !hm.hidden;
  });
  document.getElementById("btnCloseHelp").addEventListener("click", closeAllModals);

  ["overviewModal", "partyModal", "pendingModal", "helpModal"].forEach(id => {
    document.getElementById(id).addEventListener("click", (e) => {
      if (e.target.id === id) closeAllModals();
    });
  });

  document.getElementById("bgmVolume").addEventListener("input", e => {
    state.bgmVolume = Number(e.target.value);
    applyBgmVolume();
    saveState();
  });
  document.getElementById("btnDuck").addEventListener("click", () => bgm.toggleDucking());
  document.getElementById("btnMute").addEventListener("click", () => !state.projectionHold && bgm.toggleMute());

  document.addEventListener("keydown", (e) => {
    if(e.defaultPrevented||e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey)return;
    if (e.repeat && e.key === "Enter" && e.target.closest?.('#btnNext,#btnPrev,[id^="btnWolf"],[data-dmg],[data-result]')) {
      e.preventDefault();
      return;
    }
    if(e.repeat&&!e.target.closest?.('textarea,input,select')&&['arrowleft','arrowright',' ','b','m','d'].includes(e.key.toLowerCase())){e.preventDefault();return}
    if(document.getElementById("confirmDialog")?.open)return;
    if(document.getElementById("destination").open){
      if(e.key.toLowerCase()==='b')toggleBlackout();
      return;
    }
    const isInput = e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT");
    // The reader handles its own keys. If focus leaves it for a live control,
    // do not turn reading keys into navigation or Esc into an audio stop.
    if (reader.isOpen()) {
      if (e.key === "Escape") { e.preventDefault(); reader.close(); return; }
      if (!/^[bdm]$/i.test(e.key)) return;
    }
    if (e.key === "Escape") {
      stopLine(); ver4.pause();
      if (isInput) e.target.blur();
      closeAllModals();
      return;
    }
    const setupAudioKey = e.target.closest?.("#setupPopover") && /^[bdm]$/i.test(e.key);
    if ((isInput && !setupAudioKey) || (setupAudioKey && e.repeat)) return;
    const focusedControl = e.target.closest?.("button, summary, a");
    if (focusedControl) {
      if (e.key === " " && focusedControl.id !== "btnNext") return; // Let the control handle activation.
      if (["ArrowRight", "ArrowLeft"].includes(e.key) && !["btnNext", "btnPrev"].includes(focusedControl.id)) return;
    }

    const overviewOpen = !document.getElementById("overviewModal").hidden;
    const partyOpen = !document.getElementById("partyModal").hidden;
    const pendingOpen = !document.getElementById("pendingModal").hidden;
    const helpOpen = !document.getElementById("helpModal").hidden;

    // Inside a reference card, Tab must reach its nested details and controls.
    if (e.key === "Tab" && (state.guided || rescue.active(state.rescue) || e.target.closest?.(".stage-reference, .d100-result, .playback-switch, .setup-popover, .rescue-seats"))) return;
    if (e.key === "Tab") {
      e.preventDefault();
      if (overviewOpen) closeAllModals();
      else { closeAllModals(); openOverview(); }
      return;
    }
    if (e.key === "?") {
      e.preventDefault();
      if (helpOpen) closeAllModals();
      else { closeAllModals(); document.getElementById("helpModal").hidden = false; }
      return;
    }
    if (overviewOpen || partyOpen || pendingOpen || helpOpen){
      if(e.key.toLowerCase()==='b'&&(!state.blackout||finale))toggleBlackout();
      return;
    }

    if (e.key === "/" && document.querySelector(".stage-reference")) {
      e.preventDefault();
      if (!document.getElementById("qaSearch")) document.querySelector('[data-right-tab="qa"]')?.click();
      const search = document.getElementById("qaSearch");
      search?.focus();
      search?.select();
    } else if (e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      advanceNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      rewindPrev();
    } else if (e.key === "b" || e.key === "B") {
      toggleBlackout();
    } else if (e.key === "d" || e.key === "D") {
      bgm.toggleDucking();
    } else if (e.key === "m" || e.key === "M") {
      if(!state.projectionHold)bgm.toggleMute();
    }
  });

  updateClock();
  setInterval(updateClock, 1000);

  setInterval(()=>{
    if(bc)bc.postMessage({type:"ping"});
    else localStorage.setItem('e01_ping',String(Date.now()));
    // Count missed probes rather than wall-clock time (suspended laptops, long frames).
    poll++;
    for (const [viewer, seen] of viewers) if (poll - seen > 4) viewers.delete(viewer);
    if (!viewers.size) setConnBadge(false);
  },3500);
  if (bc) bc.postMessage({ type: "ping" });
  else localStorage.setItem("e01_ping", String(Date.now()));
  syncAmbience();
  renderAll();
  if (ASSETS.ver4Issues?.length) {
    showToast(`Ver.4音声に異常があります（${ASSETS.ver4Issues.length}件）。⚙ プリフライトで確認してください`);
  }
}

await init();

function saveAndKeepPosition(ws, sections = ".journal"){
  const selector=".scroll-pane,.seq-script-stage,.workspace-body";
  const positions=[...ws.querySelectorAll(selector)].map(n=>n.scrollTop);
  const opened = [...ws.querySelectorAll(sections)].map(el => el.open);
  saveState();renderAll();
  ws.querySelectorAll(sections).forEach((el,i) => { if (i < opened.length) el.open = opened[i]; });
  ws.querySelectorAll(selector).forEach((n,i)=>n.scrollTop=positions[i]||0);
}
function performSound(action){
  const sound={ship:"horn",fold:"crease",give:"page",lift:"pulley",cloth:"cloth"}[action];
  if(sound&&!state.blackout){
    unlockAudio();
    ambience.playLivingCue(sound);
  }
}

function advanceRescue() {
  const r = state.rescue;
  if (rescue.next(r)) {
    saveState();
    renderAll();
    return;
  }
  const rescueRoute = rescue.finish(state);
  if (!rescueRoute) return;
  wolfDamageDraft = "";
  if (rescueRoute === "transport") return finishWithoutVisit({rescueRoute});
  if (rescueRoute === "return") return jumpToChapter("return", {rescueRoute});
  rememberView(rescueRoute);
  state.picture = "E01-ST-012v";
  state.art = {torch: !!state.art.torch, cover: state.art.cover || 0};
  sendCurrentCueToProjector({silent:true});
}

function undoRescue() {
  if (state.blackout || !rescue.undo(state)) return;
  if (!state.rescue.phase) sendCurrentCueToProjector({silent:true});
  else { saveState(); renderAll(); }
}

function bindRescue(ws) {
  ws.querySelectorAll("[data-condition]").forEach(el => el.onchange = () => {
    if (state.rescue.phase || state.wolfResult) return;
    state.rescue.seats[Number(el.dataset.condition)] = el.value;
    saveAndKeepPosition(ws);
    ws.querySelector(`[data-condition="${el.dataset.condition}"]`)?.focus({preventScroll:true});
  });
  ws.querySelectorAll("[data-care]").forEach(el => el.onchange = () => {
    if (state.blackout || !rescue.treat(state.rescue, Number(el.dataset.care), el.value)) return;
    saveAndKeepPosition(ws, ".journal,.rescue-panel details");
    const next = rescue.status(state.rescue).seats.findIndex(x => x === "down" || x === "dead");
    if (next >= 0) ws.querySelector(`[data-care="${next}"]`)?.focus({preventScroll:true});
  });
  ws.querySelectorAll("[data-rescue]").forEach(el => el.onclick = () => {
    if (state.blackout || state.pinnedMediaId || state.projectionHold) return;
    const action = el.dataset.rescue;
    if (action === "start" && rescue.start(state)) {
      unlockAudio();
      sendCurrentCueToProjector({silent:true});
    } else if (action === "undo") undoRescue();
    else if (rescue.choose(state.rescue, action)) { saveState(); renderAll(); }
  });
  ws.querySelector("#withdrawHome")?.addEventListener("click", () => jumpToChapter("return", {viaRoad:true}));
  ws.querySelector("#retryWolf")?.addEventListener("click", () => {
    if (state.blackout || state.wolfResult !== "撤退") return;
    state.caveTab = "avoid";
    state.wolfResult = "";
    state.picture = "E01-ST-008";
    state.portraits = [];
    state.art = {...state.art, wolf:false, clues:0};
    sendCurrentCueToProjector({silent:true});
  });
}

function cancelArrival() {
  clearTimeout(arrivalTimer);
  arrivalTimer = null;
  ascending = false;
}

// Trigger only on the DM's explicit boarding cue. Back, a reconnect, an emergency
// blackout and app startup never replay the lift sound or start a delayed entrance.
function stageArrival(cur) {
  ascending = true;
  const reveal = () => {
    if (state.blackout || state.pinnedMediaId || TIMELINE[state.cueIndex] !== cur ||
        state.picture !== "E01-ST-016") return cancelArrival();
    if (ascending && !state.latePickup) {
      ascending = false;
      arrivalTimer = setTimeout(reveal, 2300);
    } else cancelArrival();
    sendCurrentCueToProjector({silent:true});
  };
  arrivalTimer = setTimeout(reveal, 950);
}

function bindSession(ws,cur){
  if (cur.chapter === "cave") bindRescue(ws);
  const refresh=()=>saveAndKeepPosition(ws);
  const changePicture=()=>{
    state.pinnedMediaId=null;
    sendCurrentCueToProjector({silent:true,checkBgmProposal:cur.chapter === "return" || (state.autoScore && ["lake","cave"].includes(cur.chapter))});
  };
  ws.querySelectorAll('[data-work]').forEach(el=>el.onclick=()=>{
    if(state.blackout)return;
    if(state.workshopStep!==el.dataset.work)rememberView();
    state.workshopStep=el.dataset.work;
    // Same room. Keep the cast and face until the DM changes them.
    session.action(state,el.dataset.gesture);
    performSound(el.dataset.gesture);
    changePicture();
  });
  ws.querySelector('#latePickup')?.addEventListener('click', () => {
    if (state.blackout || state.pinnedMediaId || cur.chapter !== "return") return;
    rememberView();
    state.latePickup = !state.latePickup;
    state.picture = "E01-ST-024";
    state.beatIndex = 1;
    state.portraits = defaultPortraitsFor(cur);
    changePicture();
  });
  ws.querySelectorAll('[data-shot]').forEach(b=>b.onclick=()=>{
    if(state.blackout)return;
    if (cur.chapter === "return" && !session.returnShotAllowed(state, b.dataset.shot)) return;
    if (b.dataset.shot === "015" && cur.chapter !== "return") return;
    if (!projectionError.hidden && sentMediaId === "E01-ST-" + b.dataset.shot) {
      broadcastProjector(projectionFor(cur));
      return;
    }
    if(!state.pinnedMediaId && !towerStudy && (state.picture||cur.mediaId)==="E01-ST-"+b.dataset.shot && state.art.cue!=="moon"){
      if (b.dataset.shot === "023") publishCue(cur, true);
      return;
    }
    rememberView();
    const board = cur.chapter === "return" && state.guided && state.picture === "E01-ST-024" && b.dataset.shot === "016";
    if (cur.chapter === "return" && b.dataset.shot !== "016") state.latePickup = false;
    if (cur.chapter === "return" && b.dataset.shot === "015") {
      state.scattered = true;
      lakeAfterglowAt = Date.now();
    }
    towerStudy = false;
    state.picture="E01-ST-"+b.dataset.shot;
    const steps={lake:{'010':0,'011a':1,'011b':1,'011':2,'010b':2,'011c':3,'012':3,'012b':3,'013':3},return:{'015':0,'010':0,'006':1,'004':1,'024':1,'029':1,'016':2}};
    state.beatIndex=steps[cur.chapter]?.[b.dataset.shot]??state.beatIndex;
    state.activeCamId="wide";
    const previous=state.art;
    state.art={};state.portraits=defaultPortraitsFor(cur, state.picture);
    if(cur.chapter==="cave"){
      if (state.guided && b.dataset.shot === "012v") state.caveTab = "avoid";
      state.art={torch:!!previous.torch,cover:previous.cover||0,
        night:!!previous.night&&['008','009v'].includes(b.dataset.shot),
        beforeCover:previous.beforeCover==='torch'?'torch':null};
    }
    if (board) stageArrival(cur);
    changePicture();
    if (board) ambience.playLivingCue("chain");
  });
  ws.querySelectorAll('[data-art]').forEach(b=>b.onclick=()=>{
    if(state.blackout)return;
    if(cur.chapter==="epilogue")state.portraits=[];
    if (state.guided && ["bone","trace","alcove","none","wolf"].includes(b.dataset.art)) rememberView();
    session.action(state,b.dataset.art);
    if (cur.chapter === "cave" && ["bone","none","trace","alcove","wolf"].includes(b.dataset.art))
      state.portraits = defaultPortraitsFor(cur);
    performSound(b.dataset.art);changePicture();
  });
  ws.querySelectorAll('[data-flag]').forEach(el=>el.onchange=()=>{
    state[el.dataset.flag]=el.checked;
    if (el.dataset.flag === "scattered" && !state.scattered) {
      // Correcting the fact must also withdraw the petals from current and past
      // views. A party outside the line of sight returns to an oral description.
      const fallback = state.whaleLink === "A" ? "E01-ST-010" : "";
      for (const view of state.trail) if (view.picture === "E01-ST-015") view.picture = fallback;
      if (state.picture === "E01-ST-015") {
        state.picture = fallback;
        state.activeCamId = "wide";
        state.art = {};
        if (!state.pinnedMediaId) {
          broadcastProjector(projectionFor(cur));
          syncAmbience();
        }
      }
    }
    if (!state.signed) state.reported = false;
    if(!state.witness)state.settleWhale=0;
    if(!state.gem)state.settleGem=0;
    refresh();
  });
  ws.querySelectorAll('[data-amount]').forEach(el=>el.onchange=()=>{
    state[el.dataset.amount]=Math.max(0,Math.round((Number(el.value)||0)*100)/100);
    refresh();
  });
  ws.querySelectorAll('[data-flower]').forEach(el=>el.onclick=()=>{
    state.flower=state.flower === el.dataset.flower ? "unknown" : el.dataset.flower;
    if (state.flower === "unknown" || !session.bellAmounts(state).includes(state.settleBell)) state.settleBell=0;
    session.validateWorkshopStep(state);
    if (cur.chapter === "return" && state.guided) broadcastProjector(projectionFor(cur));
    refresh();
  });
  ws.querySelectorAll('[data-result]').forEach(el=>el.onclick=()=>{
    if (!state.wolfHp || el.dataset.result === state.wolfResult) return;
    const before = wolfStep("result");
    state.wolfResult=el.dataset.result;
    if(['即死','討伐'].includes(state.wolfResult)){
      state.wolfHp=0;
    }
    if(state.wolfResult==='吐き出し'){state.wolfHp=1;state.wolfAc=DATA.wolfDefaults.fleeAc;state.wolfRelentlessUsed=true;ambience.playEffect("manastone");}
    else if(state.wolfResult==='異物除去'){ambience.playEffect("manastone");}
    saveWolfEdit(ws, before);
  });
  ws.querySelector('[data-finish]')?.addEventListener('click',finishWithoutVisit);
  ws.querySelector('#lognote')?.addEventListener('input',e=>{state.notes=e.target.value;saveState()});
  function clockChanged(){
    saveState();
    ws.querySelector('.journal summary').textContent='作中 '+session.clock(state)+'　·　記録';
    if(state.minutes!==null)ws.querySelector('#fiction').value=session.clock(state).split(' ').at(-1);
    if (cur.chapter === "return") renderMicroDock();
  }
  ws.querySelector('#fiction')?.addEventListener('change',e=>{
    const [h,m]=e.target.value.split(':').map(Number);
    state.minutes=e.target.value?h*60+m:null;state.elapsed=0;clockChanged();
  });
  ws.querySelectorAll('[data-mins]').forEach(b=>b.onclick=()=>{
    state.elapsed=Math.max(-(state.minutes||0),state.elapsed+Number(b.dataset.mins));clockChanged();
  });
}
