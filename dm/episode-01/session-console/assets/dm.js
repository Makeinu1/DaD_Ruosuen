import { BgmEngine } from "/assets/audio.js";
import { AmbienceEngine, manualSoundLabel } from "/assets/ambience.js";

const CHANNEL_NAME = "ruosuen-e01-projector";
const PROJ_STORAGE_KEY = "ruosuen_e01_projector_state_v1";
const DM_STORAGE_KEY = "ruosuen_e01_dm_presenter_v2";
const ADVANCE_DEBOUNCE_MS = 350;

let DATA = null;
let ASSETS = { stills: {}, bgm: {}, openingStageUrl: "/opening-stage.html", op3dUrl: "/threejs-op-demo.html" };
let TIMELINE = [];
let projectorConnected = false;

const CHAPTERS = [
  { id: "op", label: "OP" },
  { id: "town", label: "①宿・町" },
  { id: "home", label: "②降下" },
  { id: "road", label: "③街道" },
  { id: "cave", label: "④巨狼戦" },
  { id: "lake", label: "⑤地底湖" },
  { id: "whale", label: "⑥鯨・上映" },
  { id: "epilogue", label: "⑦終幕" }
];

const MODE_META = {
  sequence: { label: "🎬 演出・転換", pillClass: "pill-accent" },
  roleplay: { label: "💬 芝居・探索", pillClass: "pill-next" },
  combat: { label: "⚔ 戦闘・アクション", pillClass: "pill-danger" }
};

const QA_TAGS = [
  { id: "scene", label: "現シーン" },
  { id: "all", label: "すべて" },
  { id: "ベル", label: "ベル" },
  { id: "タッカー", label: "タッカー" },
  { id: "報酬", label: "報酬・依頼" },
  { id: "地図", label: "地図院" },
  { id: "塔", label: "伽藍の塔" },
  { id: "狼", label: "狼・洞窟" },
  { id: "鯨", label: "湖・鯨" }
];

// Context-filtered pin-in stills (only 2-3 relevant stills per chapter)
const PIN_STILLS_BY_CHAPTER = {
  town: [
    { id: "E01-ST-001", label: "街の俯瞰" },
    { id: "E01-ST-019", label: "王立地図院" },
    { id: "E01-ST-021", label: "伽藍の塔" }
  ],
  home: [
    { id: "E01-ST-003", label: "HOME降下" },
    { id: "E01-ST-023", label: "ファーストライト大空洞" },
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

const LAKE_CLOCK_STEPS = [
  { id: "20:30", time: "20:30", label: "A 最初の一輪", note: "岸を探せば判定なしで発見。群生の伝聞との違和感。" },
  { id: "20:47", time: "20:47", label: "B 閉蕾が開花", note: "さっき閉じていたBの蕾が月光を受けて開いている！" },
  { id: "20:53", time: "20:53", label: "C 自然開花・採集", note: "推理できなくても目の前で自然開花。普通の採集は自動成功。" },
  { id: "21:00", time: "21:00", label: "W 鯨の異変", note: "採集終了間際に水面へ巨大な影。次のシーン（鯨20秒）へ！" }
];

const WHALE_ABCD_LINKS = [
  { code: "A 直接", cond: "遊泳・開花・散布・退場が成立し観察可能", quote: "「鯨はそのまま月光の方へ向かっていきます」" },
  { code: "B 俯瞰", cond: "現象は成立、PCは退避・視界外等", quote: "「ここからは皆さんの視点を離れ、湖で起きた光景です」" },
  { code: "C 過去", cond: "今日の現象が不成立・大幅相違、元冒険者に会える", quote: "「昔、仲間とあの湖で不思議な光景を見たんだ」" },
  { code: "D 卓外", cond: "C相当だが面会なし／帰還不能等", quote: "「今日とは別に、かつての湖の光景をお見せします」" }
];

const DEFAULT_PARTY = () => ([
  { name: "オリバ・グレイロック", role: "ロックノーム／魔石鑑定士", pp: "12", darkvision: "60ft", light: "拡大鏡・ランタン等" },
  { name: "地図屋（プラズモイド）", role: "アーティフィサー", pp: "12", darkvision: "60ft", light: "測量道具・光源確認" },
  { name: "PC 3（未確定枠）", role: "確定後に記入", pp: "—", darkvision: "未確認", light: "未確認" },
  { name: "PC 4（未確定枠）", role: "確定後に記入", pp: "—", darkvision: "未確認", light: "未確認" }
]);

const DEFAULT_STATE = () => ({
  cueIndex: 0,
  blackout: true,
  pinnedMediaId: null,
  qaTag: "scene",
  qaQuery: "",
  wolfMaxHp: 52,
  wolfHp: 52,
  wolfAc: 13,
  wolfRelentlessUsed: false,
  wolfReactionUsed: false,
  wolfRound: 1,
  wolfHistory: [],
  roadSec: "A",
  roadRoll: "",
  lakeClock: "20:30",
  timerSec: 20,
  settleBell: 10,
  settleRoute: 20,
  settleColony: 40,
  settleWhale: 50,
  settleGem: 40,
  party: DEFAULT_PARTY(),
  bgmVolume: 0.65,
  motionEnabled: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  ambienceEnabled: true,
  ambienceVolume: 0.35,
  sessionStartMs: Date.now(),
  rightTab: "qa",
  usedFlavors: [],
  ambientFirst: false,
  activeCamId: "wide",
  lastLivingCueText: "",
  lastLivingMomentId: ""
});

let state = DEFAULT_STATE();
let pendingBgmCue = null;
let timerRunning = false;
let timerHandle = null;
let toastTimer = null;
let lastAdvanceMs = 0;

const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;
const ambience = new AmbienceEngine();
const bgm = new BgmEngine({
  crossfadeSec: 2.0,
  duckingGain: 0.28,
  duckRampMs: 400,
  onChange: renderBgmBar
});

function unlockAudio() {
  if (!bgm.unlocked || bgm.context?.state !== "running") bgm.unlock();
  ambience.attach(bgm.context);
}

function saveState() {
  try { localStorage.setItem(DM_STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
}
function loadState() {
  try {
    const raw = localStorage.getItem(DM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...DEFAULT_STATE(), ...parsed };
      if (!Array.isArray(state.wolfHistory)) state.wolfHistory = [];
      if (!Array.isArray(state.party) || state.party.length !== 4) state.party = DEFAULT_PARTY();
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
  const m = getMedia(mediaId);
  if (!m || m.type !== "image") return null;
  return ASSETS.stills[m.file] || null;
}
function trackShortName(bgmId) {
  if (!bgmId || bgmId === "keep") return "継続";
  if (bgmId === "silent") return "無音";
  return DATA?.bgmTracks?.[bgmId] ? DATA.bgmTracks[bgmId].name.split("（")[0] : bgmId;
}

function buildTimeline() {
  const opCues = [
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "タイトル画面（待機）", kind: "op", opCue: 0, bgm: "main_theme", thumb: "E01-ST-001",
      seNote: "",
      guide: "全員が席に着いたら【▶ 次へ】で開始。プロジェクター側には触りません。",
      speeches: [{ speaker: "DM 準備", lines: ["プレイヤーが揃ったら『はじめから』を宣言して Space または下の巨大ボタンを押す。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "暗転モノローグ", kind: "op", opCue: 1, bgm: "m06", thumb: null,
      seNote: "開始SE",
      guide: "4行の導入文が順に表示されます。読み上げが終わったら次へ。",
      speeches: [{ speaker: "モノローグ読み上げ", lines: [
        "年の瀬、自由迷宮都市ルオスエン。",
        "凍てつく冬の空気から逃れるように、人々が集う温かい場所がある。",
        "宿屋兼酒場『モグラの寝床』。迷宮へ向かう者も、この街に根を下ろす者も、今宵ここで相席となる——。"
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
      title: "相席4人：PC 2（地図屋）", kind: "op", opCue: 3, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "地図屋のPLへ「今この店で何をしているか？」を20〜30秒ヒアリング。",
      speeches: [{ speaker: "ヒアリング（プラズモイドの地図屋）", lines: ["個人地図屋のアーティフィサー。背中の筒から地図や測量道具を広げ、店番終わりの整理をしている。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "相席4人：PC 3 [未確定PC枠]", kind: "op", opCue: 4, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "※PC3確定後に差し替え予定。PLへ「なぜこの宿へ立ち寄ったか？」を20〜30秒ヒアリング。",
      speeches: [{ speaker: "ヒアリング（PC 3 ※仮枠）", lines: ["初めてルオスエンに来た旅人（PC確定後に差し替え）。温かい煮込みと街の情報を求めて相席に着いた。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "相席4人：PC 4 [未確定PC枠]", kind: "op", opCue: 5, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "※PC4確定後に差し替え予定。4人目が語り終えたらタッカーの掲示板作業へ進みます。",
      speeches: [{ speaker: "ヒアリング（PC 4 ※仮枠）", lines: ["温かい飲み物を手に、店内や左壁のチクタク掲示板へ目を向けている（PC確定後に差し替え）。"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "掲示板を締めるタッカー", kind: "op", opCue: 6, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "一言読み上げたら、間を置かずに【▶ ベル乱入！】を押します。",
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
      speeches: [{ speaker: "タッカー", lines: ["「おや、ベル。残念だが、今年はもうおしまいだよ」"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "掛け合い：ベル", kind: "op", opCue: 9, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "ここで一度止めてPCの反応を待ちます。誰も動かなければ次へ。",
      speeches: [{ speaker: "ベル", lines: ["「えっ！？ ……どうしましょう。今からじゃ、誰にお願いすれば……」"] }]
    },
    {
      chapter: "op", group: "オープニング", mode: "sequence", sceneId: "intro",
      title: "2人がテーブルへ接近・依頼", kind: "op", opCue: 10, bgm: "m06", thumb: "E01-ST-002",
      seNote: "",
      guide: "2人がPC側へ歩み寄ります。次を押すと『芝居・探索モード』へ自動切替します。",
      speeches: [{ speaker: "タッカー ＆ ベル", lines: ["「おや、あんたら。仕事を探しているのかい？ ちょっと話を聞いてみないか」"] }]
    }
  ];

  const scIntro = getScene("intro");
  const scHome = getScene("home");
  const scCave = getScene("cave");
  const scLake = getScene("lake");
  const scWhale = getScene("whale");
  const scEpi = getScene("epilogue");

  const mainCues = [
    {
      chapter: "town", group: "01. 導入・街準備", mode: "roleplay", sceneId: "intro",
      title: "モグラの寝床（依頼提示・読図）", kind: "image", mediaId: "E01-ST-002", bgm: "m06",
      seNote: "",
      guide: "ベル(10/5GP)＋タッカー(経路10/20・群生20/40)の依頼を提示し、物理携行図で R3→R65→S34 を確認。",
      speeches: scIntro.scripts.slice(2, 4)
    },
    {
      chapter: "town", group: "01. 導入・街準備", mode: "roleplay", sceneId: "intro",
      title: "【任意】王立地図院", kind: "image", mediaId: "E01-ST-019", bgm: "city_secrets",
      seNote: "",
      guide: "任意訪問（スキップ可）。登録20GPは任意・一般流通図の確認。",
      speeches: [{ speaker: "王立地図院（任意訪問）", lines: ["流通地図（改訂03）の確認や探索者登録（任意20GP）。寄らなければ上部の『②降下』をクリックして直接飛んでOK。"] }]
    },
    {
      chapter: "town", group: "01. 導入・街準備", mode: "roleplay", sceneId: "intro",
      title: "【任意】伽藍の塔", kind: "image", mediaId: "E01-ST-021", bgm: "city_secrets",
      seNote: "",
      guide: "任意訪問（スキップ可）。空雪花の標本閲覧と帰還後の後払い報告契約。",
      speeches: scIntro.scripts.slice(4)
    },
    {
      chapter: "home", group: "02. 地下へ降下", mode: "sequence", sceneId: "home",
      title: "HOME 地下への降下【溜め】", kind: "image", mediaId: "E01-ST-003", bgm: "keep",
      seNote: "",
      guide: "狭い昇降路で視界を絞る『溜め』。数秒置いてから一撃で次の大空洞へ切替えます！",
      speeches: scHome.scripts.slice(0, 1)
    },
    {
      chapter: "home", group: "02. 地下へ降下", mode: "sequence", sceneId: "home",
      title: "ファーストライト大空洞【解放！】", kind: "image", mediaId: "E01-ST-023", bgm: "quiet_road",
      seNote: "",
      guide: "一撃で『パッ』と解放！地下世界の広がりを数秒見せます。",
      speeches: scHome.scripts.slice(1)
    },
    {
      chapter: "home", group: "02. 地下へ降下", mode: "roleplay", sceneId: "home",
      title: "NODE:GATE 出入口", kind: "image", mediaId: "E01-ST-004", bgm: "quiet_road",
      seNote: "",
      guide: "地下探索の起点。R3 方面へ出発します。",
      speeches: [{ speaker: "NODE:GATE（GATE 1）", lines: ["最も古くから整備された地下街道 R3 への玄関口（GATE 1）。ここから探索が始まる。", "※視界の奥には注意札・封鎖札の掛かった GATE 2 以降のゲート群が並び、赤チョークや綱を下げた熟練パーティが吸い込まれていく。"] }]
    },
    {
      chapter: "road", group: "03. 地下街道", mode: "roleplay", sceneId: "road",
      title: "アルデン大街道 R3（区間A）", kind: "image", mediaId: "E01-ST-005", bgm: "quiet_road",
      seNote: "",
      guide: "往路の区間A（GATE〜N103 / 716m）。PCが物理D100を1回振り、左の検索欄に数字を入れる。",
      speeches: [{ speaker: "アルデン大街道 R3（情景）", lines: [
        "光苔に縁取られた広い地下街道。年の瀬の帰還者や灯守、運搬人が行き交う日常の道。",
        "※レア敵（Rust Monster / Stirge）の戦闘データは、D100で B98–100 / C98–100 が出た時だけ自動で表示されます。"
      ]}]
    },
    {
      chapter: "road", group: "03. 地下街道", mode: "roleplay", sceneId: "road",
      title: "R65 文明の外縁（区間B〜C）", kind: "image", mediaId: "E01-ST-006", bgm: "quiet_road",
      seNote: "",
      guide: "区間B・CでD100各1回（C15–26は巨狼＆40GP魔石の伏線）。標高-50付近の短い横道 S34 から洞窟へ。",
      speeches: [{ speaker: "R65 外縁 → 横道 S34（情景）", lines: [
        "人の気配がまばらになり、整備された道の外側に手つかずの自然岩が広がる。",
        "標高マイナス50の近く、GATE側へ折り返す短い横道 S34 が口を開けている。"
      ]}]
    },
    {
      chapter: "cave", group: "04. 洞窟の巨狼", mode: "combat", sceneId: "cave",
      title: "洞窟の接近通路（巨狼戦）", kind: "image", mediaId: "E01-ST-008", bgm: "silent",
      seNote: "",
      guide: "戦闘回避3ルート＆特殊解も右上に常時表示。戦闘時は数値入力＋Enterで一発減算。",
      speeches: scCave.scripts
    },
    {
      chapter: "lake", group: "05. 地底湖", mode: "roleplay", sceneId: "lake",
      title: "地底湖の探索（口頭描写）", kind: "blackout", mediaId: null, bgm: "silent",
      seNote: "",
      guide: "※Tier 3 湖静止画5枚は未作成のため黒画面＋口頭描写。左の『作中時計』で開花を進行します。",
      speeches: scLake.scripts
    },
    {
      chapter: "whale", group: "06. 鯨・上映", mode: "combat", sceneId: "whale",
      title: "年渡の鯨 → 黒画面（外部VLC上映）", kind: "blackout", mediaId: null, bgm: "silent",
      seNote: "",
      guide: "20秒カウント → A/B/C/D接続台詞を確認 → 『黒画面＆無音にしてVLCへ』で外部上映！",
      speeches: scWhale.scripts
    },
    {
      chapter: "epilogue", group: "07. 終幕", mode: "sequence", sceneId: "epilogue",
      title: "ラウルの製本工房（終幕・カード手渡し）", kind: "image", mediaId: "E01-ST-017", bgm: "m06",
      seNote: "",
      guide: "復路は安全路短縮（D100なし）。花吹雪まで語り実物カード手渡し → 下の『30秒精算』で締め。",
      speeches: scEpi.scripts
    }
  ];

  TIMELINE = [...opCues, ...mainCues];
}

function broadcastProjector(payload) {
  try { localStorage.setItem(PROJ_STORAGE_KEY, JSON.stringify(payload)); } catch (_) {}
  if (bc) bc.postMessage({ type: "set-state", payload });
}

function projectionFor(cue) {
  if (state.blackout) return { mode: "blackout" };
  const mediaId = state.pinnedMediaId || cue.mediaId;
  if (mediaId) {
    const src = getStillUrl(mediaId);
    if (src) return { mode: "image", src, mediaId, motion: state.motionEnabled };
  } else if (cue.kind === "op") {
    return { mode: "webapp", url: ASSETS.openingStageUrl || "/opening-stage.html" };
  }
  return { mode: "blackout" };
}

function ambienceFor(cue) {
  if (!cue || state.blackout) return null;
  const output = projectionFor(cue);
  if (output.mode === "image") {
    return getMedia(output.mediaId)?.tier === 3 ? "lake" : output.mediaId;
  }
  if (output.mode === "webapp") return cue.thumb; // OP title / inn, silent during the monologue.
  return cue.chapter === "lake" || cue.chapter === "whale" ? "lake" : null;
}

function syncAmbience() {
  const presetId = ambienceFor(TIMELINE[state.cueIndex]);
  ambience.update({
    presetId, enabled: state.ambienceEnabled, volume: state.ambienceVolume,
    muted: bgm.muted, ducked: bgm.ducked
  });
  const button = document.getElementById("btnManualSe");
  if (button) button.disabled = !state.ambienceEnabled || bgm.muted || state.ambienceVolume === 0;
}

function evaluateBgmProposal(cue) {
  if (!cue || !cue.bgm || cue.bgm === "keep") {
    pendingBgmCue = null;
    renderBgmPromptBar();
    return;
  }
  const currentId = bgm.currentTrackId || "silent";
  if (cue.bgm !== currentId) {
    pendingBgmCue = cue.bgm;
  } else {
    pendingBgmCue = null;
  }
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
  document.getElementById("bgmPromptText").textContent = missingFile
    ? `推奨「${targetName}」（※音源ファイル未配置のため切替しても無音になります）`
    : `現在「${curName}」→ 推奨「${targetName}」へ切り替えますか？`;
  document.getElementById("btnApplySuggestedBgm").textContent = `▶ ${targetName} へ切替`;
  bar.hidden = false;
}

function sendCurrentCueToProjector({ silent = false, checkBgmProposal = true } = {}) {
  const cue = TIMELINE[state.cueIndex];
  if (!cue) return;

  const output = projectionFor(cue);
  broadcastProjector(output);
  syncAmbience();
  if (state.blackout) {
    bgm.transitionTo("silent");
    pendingBgmCue = null;
  } else if (!state.pinnedMediaId) {
    if (output.mode === "webapp") {
      setTimeout(() => {
        if (TIMELINE[state.cueIndex] === cue && !state.blackout && !state.pinnedMediaId) {
          bc?.postMessage({ type: "op-command", payload: { command: "cue", cue: cue.opCue, silent } });
        }
      }, 60);
    }
    if (checkBgmProposal) evaluateBgmProposal(cue);
  }

  saveState();
  renderAll();
}

function goToCue(idx, { silent = false } = {}) {
  unlockAudio();
  state.blackout = false;
  state.pinnedMediaId = null;
  state.activeCamId = "wide";
  state.lastLivingCueText = "";
  state.lastLivingMomentId = "";
  state.cueIndex = Math.max(0, Math.min(TIMELINE.length - 1, idx));
  sendCurrentCueToProjector({ silent, checkBgmProposal: true });
}

function jumpToChapter(chapterId) {
  const idx = TIMELINE.findIndex(c => c.chapter === chapterId);
  if (idx < 0) return;
  goToCue(idx, { silent: false });
  const ch = CHAPTERS.find(c => c.id === chapterId);
  showToast(`章ジャンプ：${ch ? ch.label : chapterId}`);
}

function advanceNext() {
  const now = performance.now();
  if (now - lastAdvanceMs < ADVANCE_DEBOUNCE_MS) return;
  lastAdvanceMs = now;

  if (state.blackout && state.cueIndex === 0) {
    state.blackout = false;
    unlockAudio();
    sendCurrentCueToProjector({ silent: false, checkBgmProposal: true });
    showToast("開演！タイトル画面を投影しました");
    return;
  }

  if (state.cueIndex < TIMELINE.length - 1) {
    goToCue(state.cueIndex + 1, { silent: false });
  }
}

function rewindPrev() {
  if (state.cueIndex <= 0) return;
  goToCue(state.cueIndex - 1, { silent: true });
  showToast("1つ前へ静かに戻しました（SEなし）");
}

function toggleBlackout() {
  state.blackout = !state.blackout;
  if (!state.blackout) unlockAudio();
  sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
  showToast(state.blackout ? "黒画面 [B]（BGM・環境SEフェードアウト）" : "投影を再開しました");
}

function getPinListForChapter(chapterId) {
  const list = PIN_STILLS_BY_CHAPTER[chapterId] || PIN_STILLS_BY_CHAPTER.default;
  return list.filter(c => getStillUrl(c.id));
}

function togglePinMedia(mediaId) {
  unlockAudio();
  if (state.pinnedMediaId === mediaId) {
    state.pinnedMediaId = null;
  state.activeCamId = "wide";
  state.lastLivingCueText = "";
  state.lastLivingMomentId = "";
    sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
    showToast("差し込みを解除して元のシーンに戻しました");
  } else {
    state.blackout = false;
    state.pinnedMediaId = mediaId;
    sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
    const allPins = Object.values(PIN_STILLS_BY_CHAPTER).flat();
    const cand = allPins.find(c => c.id === mediaId);
    showToast(`📌 一時差し込み：${cand ? cand.label : mediaId}（BGM継続）`);
  }
}

function openProjectorWindow() {
  unlockAudio();
  window.open("/projector.html", "ruosuen_projector", "width=1280,height=720");
  if (bc) setTimeout(() => bc.postMessage({ type: "ping" }), 400);
}

function setConnBadge(connected) {
  projectorConnected = connected;
  const el = document.getElementById("projConnBadge");
  if (el) {
    el.textContent = connected ? "接続中" : "未接続";
    el.className = "pill " + (connected ? "pill-safe" : "pill-muted");
  }
  const dot = document.getElementById("connDot");
  if (dot) dot.classList.toggle("ok", connected);
  if (TIMELINE.length && state.blackout && state.cueIndex === 0) renderWorkspace();
}

if (bc) {
  bc.onmessage = (ev) => {
    const d = ev.data;
    if (!d) return;
    if (d.type === "projector-ready" || d.type === "pong") {
      setConnBadge(true);
      sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
    }
  };
}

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

function renderTopAndMacro() {
  const cur = TIMELINE[state.cueIndex];
  const shell = document.getElementById("cockpitShell");
  shell.dataset.mode = cur.mode;

  const mm = MODE_META[cur.mode] || MODE_META.sequence;
  const mb = document.getElementById("modeBadge");
  mb.textContent = mm.label;
  mb.className = `pill ${mm.pillClass}`;

  document.getElementById("btnBlackout").classList.toggle("active", state.blackout);

  const curChapIdx = CHAPTERS.findIndex(c => c.id === cur.chapter);
  const track = document.getElementById("chapterTrack");
  track.innerHTML = CHAPTERS.map((ch, idx) => {
    const cls = idx === curChapIdx ? "current" : (idx < curChapIdx ? "done" : "");
    const arrow = idx < CHAPTERS.length - 1 ? `<span class="chap-arrow">→</span>` : "";
    return `<button class="chap-pill ${cls}" data-jump-chap="${ch.id}" type="button" title="${esc(ch.label)}へ直接移動">${idx < curChapIdx ? "✓ " : ""}${esc(ch.label)}</button>${arrow}`;
  }).join("");

  track.querySelectorAll("[data-jump-chap]").forEach(b => {
    b.addEventListener("click", () => jumpToChapter(b.dataset.jumpChap));
  });

  renderBgmPromptBar();
}

function buildOnAirStripHtml(cur, sc) {
  const manualSe = manualSoundLabel(ambienceFor(cur));
  const seDisabled = !state.ambienceEnabled || bgm.muted || state.ambienceVolume === 0;
  const activeThumbId = state.pinnedMediaId || (cur.kind === "image" ? cur.mediaId : cur.thumb);
  const src = (!state.blackout && activeThumbId) ? getStillUrl(activeThumbId) : null;
  const allPins = Object.values(PIN_STILLS_BY_CHAPTER).flat();
  const pinMeta = state.pinnedMediaId ? allPins.find(c => c.id === state.pinnedMediaId) : null;

  const stripCls = state.blackout ? "blackout" : (state.pinnedMediaId ? "pinned" : "");
  const badgeHtml = state.blackout
    ? `<span class="pill pill-live">BLACKOUT</span>`
    : (state.pinnedMediaId
      ? `<span class="pill pill-purple">📌 差し込み中：${esc(pinMeta ? pinMeta.label : state.pinnedMediaId)}</span>`
      : `<span class="pill pill-live">ON AIR</span>`);

  return `
    <div class="onair-strip ${stripCls}">
      <div class="stamp-thumb">
        ${src
          ? `<img src="${esc(src)}" alt="">`
          : `<div class="stamp-fb">${state.blackout ? "黒画面待機" : (cur.kind === "op" ? "暗転モノローグ" : "黒画面 / 口頭")}</div>`
        }
      </div>
      <div class="onair-info">
        <div class="onair-info-top">
          ${badgeHtml}
          <span class="pill pill-muted">${state.cueIndex + 1} / ${TIMELINE.length}</span>
          <span class="onair-title">${esc(cur.title)}</span>
          ${state.pinnedMediaId ? `<button class="primary" id="btnClearPin" type="button" style="margin-left:auto;padding:3px 10px;font-size:11.5px;">元の絵に戻す</button>` : ""}
        </div>
        <div class="onair-meta">
          <span>章：${esc(cur.group)}</span>
          <span>推奨BGM：${esc(trackShortName(cur.bgm))}</span>
          ${manualSe ? `<button class="manual-se" id="btnManualSe" type="button" ${seDisabled ? "disabled" : ""}>${esc(manualSe)}</button>` : ""}
          ${buildCameraStripHtml(cur)}
        </div>
      </div>
    </div>
    ${sc && sc.spoiler ? `<div class="spoiler-sticky"><span class="pill pill-danger">🚫 伏せる</span><span>${esc(sc.spoiler)}</span></div>` : ""}
  `;
}

function buildSpeechesHtml(cur, sc) {
  const speeches = cur.speeches && cur.speeches.length ? cur.speeches : (sc ? sc.scripts : []);
  return speeches.map(blk => `
    <div class="speech-card">
      <div class="speech-speaker">${esc(blk.speaker)}</div>
      ${blk.lines.map(l => `<div class="speech-line">${esc(l)}</div>`).join("")}
    </div>
  `).join("");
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
  const cams = DATA.livingWorld?.cameras?.[cur.mediaId];
  if (!cams || !cams.length) return "";
  return `<span class="cam-strip">${cams.map(c => `<button class="cam-chip ${state.activeCamId === c.id ? "active" : ""}" data-cam-id="${esc(c.id)}" data-cam-tf="${esc(c.transform)}" type="button">🎥 ${esc(c.label)}</button>`).join("")}</span>`;
}

function buildLivingMomentsHtml(cur) {
  const moments = DATA.livingWorld?.sceneMoments?.[cur.chapter];
  if (!moments || !moments.length) return "";
  return `
    <div class="living-moments-box">
      <div class="box-title" style="margin-bottom:4px;">
        <span>🎛 世界のひと押し（1タップ＝音＋光＋読み上げ1文カンペ）</span>
        <span class="pill pill-muted">任意・押さなくてもOK</span>
      </div>
      <div class="living-btn-row">
        ${moments.map(m => `<button class="living-moment-btn ${state.lastLivingMomentId === m.id ? "active" : ""}" data-living-moment="${esc(m.id)}" type="button">${esc(m.label)}</button>`).join("")}
      </div>
      ${state.lastLivingCueText ? `<div class="living-cue-box">${esc(state.lastLivingCueText)}</div>` : ""}
    </div>
  `;
}

function buildRightTabbedPanelHtml(cur, sc) {
  const tab = state.rightTab || "qa";
  let bodyHtml = "";
  if (tab === "flavor") {
    bodyHtml = buildFlavorPanelHtml(cur);
  } else if (tab === "npc") {
    bodyHtml = buildNpcMatrixPanelHtml(cur);
  } else {
    bodyHtml = buildQaPanelHtml(sc);
  }
  return `
    <div class="right-tabs">
      <button class="right-tab-btn ${tab === "qa" ? "active" : ""}" data-right-tab="qa" type="button">💬 Q&amp;A</button>
      <button class="right-tab-btn ${tab === "flavor" ? "active" : ""}" data-right-tab="flavor" type="button">🌍 世界のひと滴</button>
      <button class="right-tab-btn ${tab === "npc" ? "active" : ""}" data-right-tab="npc" type="button">👤 NPC開示</button>
    </div>
    ${bodyHtml}
  `;
}

function buildFlavorPanelHtml(cur) {
  const lw = DATA.livingWorld || {};
  const hl = lw.sceneHighlights?.[cur.chapter] || lw.sceneHighlights?.town;
  const usedSet = new Set(state.usedFlavors || []);
  const allSnips = lw.flavorSnippets || [];
  const sorted = [...allSnips].sort((a, b) => {
    const aMatch = (a.scenes || []).includes(cur.chapter) ? 0 : 1;
    const bMatch = (b.scenes || []).includes(cur.chapter) ? 0 : 1;
    return aMatch - bMatch;
  });

  return `
    <div class="box" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="box-title">
        <span>🌍 世界のひと滴（1セッション2〜3個でOK）</span>
        <span class="pill pill-muted">使用済 ${usedSet.size}件</span>
      </div>
      <div class="scroll-pane">
        ${hl ? `
          <div class="highlight-card">
            <div><strong>🌟 この場面で迷ったらこれだけ</strong></div>
            ${(hl.mustDrop || []).map(t => `<div style="margin-top:4px;">・${esc(t)}</div>`).join("")}
            ${(hl.pcPasses || []).length ? `<div style="margin-top:6px;"><strong>👤 地元PCへの1行パス</strong></div>` : ""}
            ${(hl.pcPasses || []).map(p => `<div class="pc-pass-row"><b>${esc(p.pc)}</b>：${esc(p.line)}</div>`).join("")}
          </div>
        ` : ""}
        ${sorted.map(s => {
          const isUsed = usedSet.has(s.id);
          const isCur = (s.scenes || []).includes(cur.chapter);
          return `
            <label class="flavor-item ${isUsed ? "used" : ""}">
              <input type="checkbox" data-flavor-used="${esc(s.id)}" ${isUsed ? "checked" : ""}>
              <div>
                <span class="flavor-theme">${esc(s.theme)}${isCur ? " ★現場面" : ""}</span>
                <span>${esc(s.text)}</span>
              </div>
            </label>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function buildNpcMatrixPanelHtml(cur) {
  const list = DATA.livingWorld?.npcMatrix || [];
  const sorted = [...list].sort((a, b) => {
    const aM = (a.scenes || []).includes(cur.chapter) ? 0 : 1;
    const bM = (b.scenes || []).includes(cur.chapter) ? 0 : 1;
    return aM - bM;
  });
  return `
    <div class="box" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="box-title">
        <span>👤 NPC情報開示マトリクス（3層早見）</span>
        <span class="pill pill-muted">${sorted.length}組</span>
      </div>
      <div class="scroll-pane">
        ${sorted.map(n => `
          <div class="npc-card">
            <div class="npc-card-head">${esc(n.name)}${(n.scenes || []).includes(cur.chapter) ? ' <span class="pill pill-accent">現場面</span>' : ""}</div>
            <div class="npc-tier"><span class="npc-tier-badge t1">①自発</span>${esc(n.voluntary)}</div>
            <div class="npc-tier"><span class="npc-tier-badge t2">②聞かれたら</span>${(n.triggers || []).map(t => `<div style="margin-left:8px;">・${esc(t)}</div>`).join("")}</div>
            <div class="npc-tier"><span class="npc-tier-badge t3">③伏せる</span>${esc(n.withheld)}</div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function buildQaPanelHtml(sc) {
  const q = state.qaQuery.trim().toLowerCase();
  let pool;
  if (q) {
    pool = DATA.scenes.flatMap(s => s.qa.map(item => ({ ...normalizeQaItem(item), sceneShort: s.short })));
  } else if (state.qaTag === "scene") {
    pool = sc.qa.map(item => ({ ...normalizeQaItem(item), sceneShort: sc.short }));
  } else if (state.qaTag === "all") {
    pool = DATA.scenes.flatMap(s => s.qa.map(item => ({ ...normalizeQaItem(item), sceneShort: s.short })));
  } else {
    const tagKw = state.qaTag.toLowerCase();
    pool = DATA.scenes.flatMap(s => s.qa.map(item => ({ ...normalizeQaItem(item), sceneShort: s.short })))
      .filter(i => i.q.toLowerCase().includes(tagKw) || i.a.toLowerCase().includes(tagKw) || i.sceneShort.toLowerCase().includes(tagKw));
  }

  const hits = q
    ? pool.filter(i => i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q))
    : pool;

  return `
    <div class="box" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="box-title">
        <span>💬 プレイヤー質問・行動 即応（1タップ絞り込み）</span>
        <span class="pill pill-muted">${hits.length}件</span>
      </div>
      <div class="tag-bar">
        ${QA_TAGS.map(t => `<button class="tag-chip ${!q && state.qaTag === t.id ? "active" : ""}" data-qa-tag="${esc(t.id)}" type="button">${esc(t.label)}</button>`).join("")}
      </div>
      <div class="search-wrap">
        <input class="search-input" id="qaSearch" type="search" placeholder="自由検索（Esc で即クリア＆フォーカス解除）" value="${esc(state.qaQuery)}">
        ${q ? `<button id="btnClearSearch" type="button">クリア</button>` : ""}
      </div>
      <div class="scroll-pane qa-list">
        ${hits.length ? hits.map(h => `
          <div class="qa-row">
            <div class="qa-q"><span class="qa-tag">[${esc(h.sceneShort)}]</span>Q. ${esc(h.q)}</div>
            <div class="qa-a">${esc(h.a)}</div>
          </div>
        `).join("") : `<div style="font-size:13px;color:var(--muted);padding:10px 2px;">該当するQ&Aがありません</div>`}
      </div>
    </div>
  `;
}

function buildD100Html() {
  const encList = DATA.encounters[state.roadSec] || [];
  const rollNum = parseInt(state.roadRoll, 10);
  const encHit = (!isNaN(rollNum) && rollNum >= 1 && rollNum <= 100)
    ? encList.find(e => rollNum >= e.lo && rollNum <= e.hi)
    : null;

  let rareEnemyCard = "";
  if (encHit && state.roadSec === "B" && encHit.lo >= 98) {
    rareEnemyCard = `<div class="alert-banner" style="margin-top:8px;">⚔ 戦闘カード【Rust Monster (CR1/2)】AC14 / HP33 / 移動40ft / 暗視60ft。噛みつき+3(1d8+1)＋触角2回(DEX DC11で非魔法金属-1)。HP16以下で逃走。反対側30ft離れれば無判定通過。</div>`;
  } else if (encHit && state.roadSec === "C" && encHit.lo >= 98) {
    rareEnemyCard = `<div class="alert-banner" style="margin-top:8px;">⚔ 戦闘カード【Stirge (CR1/8)】AC13 / HP5 / 歩10ft・飛40ft。口吻+5(1d6+3)で付着、次ターン開始時2d4死霊（アクションで取外し可）。静かに離れれば無判定通過。</div>`;
  }

  return `
    <div class="box">
      <div class="box-title"><span>🎲 街道 D100 遭遇クイック検索</span></div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        ${["A", "B", "C"].map(s => `<button data-rsec="${s}" class="${state.roadSec === s ? "primary" : ""}" type="button">区間${s}</button>`).join("")}
        <input id="roadRollInp" type="number" min="1" max="100" placeholder="1-100" value="${esc(state.roadRoll)}" class="dmg-input" style="width:76px;padding:5px;">
        <button id="btnRollRand" type="button">予備抽選</button>
      </div>
      ${encHit ? `
        <div style="margin-top:8px;padding:9px 11px;border-radius:8px;background:var(--card);border:1px solid var(--gold);font-size:13px;">
          <div style="font-weight:900;color:var(--gold-bright);">${state.roadSec} ${esc(encHit.range)}：${esc(encHit.title)}</div>
          <div style="margin:5px 0;">${esc(encHit.read)}</div>
          <div style="color:var(--muted);font-size:12px;">裁定：${esc(encHit.ruling)}</div>
        </div>
        ${rareEnemyCard}
      ` : ""}
    </div>
  `;
}

function buildLakeClockHtml() {
  const activeStep = LAKE_CLOCK_STEPS.find(s => s.id === state.lakeClock) || LAKE_CLOCK_STEPS[0];
  return `
    <div class="box">
      <div class="box-title">
        <span>🌙 地底湖 作中時計（月光開花タイムライン）</span>
        <span class="pill pill-accent">現在 ${esc(activeStep.time)}</span>
      </div>
      <div class="lake-clock-grid">
        ${LAKE_CLOCK_STEPS.map(st => `
          <button class="lake-step-btn ${state.lakeClock === st.id ? "active" : ""}" data-lake-clock="${st.id}" type="button">
            <span class="lake-step-time">${esc(st.time)}</span>
            <span>${esc(st.label)}</span>
          </button>
        `).join("")}
      </div>
      <div style="margin-top:8px;font-size:12.5px;color:#fef3c7;">💡 ${esc(activeStep.note)}</div>
    </div>
  `;
}

function buildSettlementHtml() {
  const total = state.settleBell + state.settleRoute + state.settleColony + state.settleWhale + state.settleGem;
  const perPc = (total / 4).toFixed(2).replace(/\.00$/, "");
  const row = (label, key, vals) => `
    <div class="settle-row">
      <span>${esc(label)}</span>
      <div class="settle-opts">
        ${vals.map(v => `<button data-settle-key="${key}" data-settle-val="${v}" class="${state[key] === v ? "primary" : ""}" type="button">${v} GP</button>`).join("")}
      </div>
    </div>
  `;
  return `
    <div class="box">
      <div class="box-title">
        <span>💰 終幕 30秒事務精算（E01-03 採用表）</span>
        <span class="pill pill-muted">タッカー演技カット・卓外精算</span>
      </div>
      ${row("ベル：空雪花", "settleBell", [0, 5, 10])}
      ${row("タッカー：経路現況", "settleRoute", [0, 10, 20])}
      ${row("タッカー：群生地・条件", "settleColony", [0, 20, 40])}
      ${row("タッカー：年渡の鯨（直接目撃のみ）", "settleWhale", [0, 50, 100])}
      ${row("洞窟の巨狼：小粒魔石（売却目安）", "settleGem", [0, 40])}
      <div class="settle-total">
        <span>パーティー合計：${total} GP</span>
        <span>4人割：${perPc} GP / 人</span>
      </div>
    </div>
  `;
}

function buildWolfAvoidCardHtml() {
  return `
    <div class="avoid-box">
      <div class="box-title" style="margin-bottom:4px;color:#86efac;">
        <span>🕊 非戦闘クリア・回避 3ルート ＋ 特殊解（桜井式リターン）</span>
      </div>
      <div class="avoid-grid">
        <div class="avoid-chip"><strong>隠密 DC12</strong>：覆いランタン最小5ft／無灯火暗視は不発覚（南壁沿い風下）</div>
        <div class="avoid-chip"><strong>餌で釣る DC10</strong>：干し肉などで注意を逸らし、脇を抜ける</div>
        <div class="avoid-chip"><strong>威嚇 DC14 / 動物使い DC13</strong>：工夫でDC12 or 有利。追い払い可</div>
        <div class="avoid-chip"><strong>✨ 特殊解</strong>：対話＋動物使い13＋医術13で異物除去 → <strong>戦わず魔石40GP</strong></div>
      </div>
    </div>
  `;
}

function buildWolfCombatHtml() {
  const pct = Math.max(0, Math.min(100, Math.round((state.wolfHp / state.wolfMaxHp) * 100)));
  const bloodied = state.wolfHp <= Math.floor(state.wolfMaxHp / 2) && state.wolfHp > 1;
  const fleeing = state.wolfRelentlessUsed;

  return `
    <div class="box">
      <div class="box-title">
        <span>🐺 ボス戦闘コックピット：洞窟の巨狼</span>
        <div style="display:flex;gap:6px;align-items:center;">
          <span class="pill pill-accent">Round ${state.wolfRound}</span>
          <button id="btnWolfNextR" class="primary" type="button">▶ 次ラウンド（リアクション回復）</button>
          <button id="btnWolfReset" type="button">初期化</button>
        </div>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <span class="pill ${fleeing ? "pill-accent" : "pill-muted"}">AC ${state.wolfAc}${fleeing ? "（逃走↑16）" : ""}</span>
        <span class="pill pill-muted">移動 60ft</span>
        <span class="pill ${fleeing ? "pill-safe" : "pill-muted"}">魔石(40GP)：${fleeing ? "ドロップ済" : "胃の中"}</span>
      </div>

      <div class="hp-bar">
        <div class="hp-fill" style="width:${pct}%"></div>
        <div class="hp-half"></div>
        <div class="hp-txt">HP ${state.wolfHp} / ${state.wolfMaxHp} ${bloodied ? "（重傷）" : ""} ${fleeing ? "（逃走フェーズ）" : ""}</div>
      </div>

      <div class="dmg-row">
        <button data-dmg="1" type="button">-1</button>
        <button data-dmg="5" type="button">-5</button>
        <button data-dmg="10" type="button">-10</button>
        <button data-dmg="15" type="button">-15</button>
        <button data-dmg="-5" type="button">+5 回復</button>
        <input id="wolfDmgInput" class="dmg-input" type="number" min="1" max="200" placeholder="数値→Enter">
        <button id="btnWolfApplyDmg" class="danger" type="button">減算</button>
        <button id="btnWolfUndo" type="button" ${state.wolfHistory.length ? "" : "disabled"}>↩ 1手戻す</button>
      </div>

      ${bloodied ? `<div class="alert-banner">⚠ HP 50%以下（重傷）：咽せが激化し、腹への一撃で喉を鳴らす描写を入れる！</div>` : ""}
      ${fleeing ? `<div class="alert-banner flee">✨ 《不屈の吐き出し》発動済：魔石を吐き出し戦意喪失。機会攻撃すべて不利・早足(120ft)で北東裂け目へ逃走！</div>` : ""}

      <div style="margin-top:11px;font-size:12px;font-weight:800;color:var(--muted);">使える行動・リアクション</div>
      <div class="action-item">
        <span><strong>噛みつき</strong>：+5 命中 ／ 2d6+3 刺突（通常アクション）</span>
        <span class="pill pill-muted">常時</span>
      </div>
      <div class="action-item">
        <span><strong>《荒ぶる足取り》</strong>：被弾時 ${fleeing ? "30ft" : "15ft"} 移動（機会攻撃誘発せず）</span>
        <button id="btnWolfRea" class="${state.wolfReactionUsed ? "" : "primary"}" type="button">
          ${state.wolfReactionUsed ? "使用済" : "未使用（タップで使用）"}
        </button>
      </div>
      <div class="action-item">
        <span><strong>《不屈の吐き出し》</strong>：HP0→1踏みとどまり・魔石吐出・AC16・戦意喪失</span>
        <span class="pill ${fleeing ? "pill-safe" : "pill-accent"}">${fleeing ? "発動済" : "自動発動待機"}</span>
      </div>
    </div>
  `;
}

function buildWhaleActionHtml() {
  return `
    <div class="box">
      <div class="box-title">
        <span>🐋 クライマックス：年渡の鯨 20秒カウント ＆ VLC上映切替</span>
      </div>
      <div class="whale-timer-big" id="whaleTimerReadout">${state.timerSec}s</div>
      <div class="whale-macro-row">
        <button class="primary" id="btnTimerGo" type="button">${timerRunning ? "⏸ 一時停止" : "🐋 20秒カウント開始"}</button>
        <button class="danger" id="btnVlcBlack" type="button">🎬 黒画面＆無音にしてVLCへ</button>
      </div>
      <div style="margin-top:8px;display:flex;justify-content:flex-end;">
        <button id="btnTimerRst" type="button">タイマーを20秒にリセット</button>
      </div>
    </div>

    <div class="box">
      <div class="box-title"><span>🎬 上映接続条件 A / B / C / D（E01-06 採用）</span></div>
      <div class="abcd-grid">
        ${WHALE_ABCD_LINKS.map(x => `
          <div class="abcd-card">
            <strong>${esc(x.code)}</strong>
            <div style="color:var(--muted);">${esc(x.cond)}</div>
            <div class="abcd-quote">${esc(x.quote)}</div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function applyWolfDamage(dmg) {
  if (!Number.isFinite(dmg) || dmg === 0) return;
  state.wolfHistory.push({
    hp: state.wolfHp,
    ac: state.wolfAc,
    relentless: state.wolfRelentlessUsed
  });
  if (state.wolfHistory.length > 20) state.wolfHistory.shift();

  const nxt = state.wolfHp - dmg;
  if (nxt <= 0 && !state.wolfRelentlessUsed) {
    state.wolfHp = 1;
    state.wolfAc = DATA.wolfDefaults.fleeAc;
    state.wolfRelentlessUsed = true;
    showToast("《不屈の吐き出し》発動！ HP1・AC16・魔石ドロップ");
  } else {
    state.wolfHp = Math.max(0, Math.min(state.wolfMaxHp, nxt));
  }
  saveState();
  renderWorkspace();
}

function renderWorkspace() {
  const ws = document.getElementById("workspace");
  const cur = TIMELINE[state.cueIndex];
  const sc = getScene(cur.sceneId);

  // Pre-show 3-step launch guide on initial blackout at Cue 0
  if (state.blackout && state.cueIndex === 0) {
    ws.className = "workspace mode-sequence";
    ws.innerHTML = `
      <div class="launch-card">
        <div>
          <div class="launch-title">🎬 開演前チェック（現在プロジェクターは安全な黒画面待機中）</div>
          <div class="launch-sub">下の3ステップを順に押せば、ネタバレや無音トラブルなしで開演できます。</div>
        </div>
        <div class="launch-steps">
          <div class="launch-step ${projectorConnected ? "done" : ""}">
            <span class="launch-step-num">STEP 1</span>
            <span class="launch-step-name">${projectorConnected ? "✓ プロジェクター接続済" : "プロジェクターを開く"}</span>
            <button class="btn-proj" id="btnLaunchProj" type="button">${projectorConnected ? "再確認" : "ウィンドウを開く"}</button>
          </div>
          <div class="launch-step ${bgm.unlocked ? "done" : ""}">
            <span class="launch-step-num">STEP 2</span>
            <span class="launch-step-name">${bgm.unlocked ? "✓ 音声再生OK" : "音声再生を解禁"}</span>
            <button class="btn-ready" id="btnLaunchAudio" type="button">${bgm.unlocked ? "✓ 準備完了" : "🔊 音声OKにする"}</button>
          </div>
          <div class="launch-step">
            <span class="launch-step-num">STEP 3</span>
            <span class="launch-step-name">タイトル画面を投影</span>
            <button class="primary" id="btnLaunchStart" type="button">▶ 開演スタート</button>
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
    ws.querySelector("#btnLaunchStart")?.addEventListener("click", advanceNext);
    return;
  }

  if (cur.mode === "sequence") {
    ws.className = "workspace mode-sequence";
    ws.innerHTML = `
      <div class="seq-layout">
        ${buildOnAirStripHtml(cur, sc)}
        <div class="guide-bar">💡 DMガイド：${esc(cur.guide)}</div>
        <div class="script-panel">
          ${buildLivingMomentsHtml(cur)}
          ${buildSpeechesHtml(cur, sc)}
          ${cur.sceneId === "epilogue" ? buildSettlementHtml() : ""}
        </div>
      </div>
    `;
  } else if (cur.mode === "roleplay") {
    ws.className = "workspace mode-roleplay";
    const pins = getPinListForChapter(cur.chapter);
    const pinBar = pins.length ? `
      <div class="box">
        <div class="box-title">
          <span>📌 この場面の一時差し込み（BGM維持・絵だけ見せる）</span>
          ${state.pinnedMediaId ? `<button class="primary" id="btnClearPin2" type="button" style="padding:2px 8px;font-size:11px;">元に戻す</button>` : ""}
        </div>
        <div class="pin-strip">
          ${pins.map(c => `
            <button class="pin-btn ${state.pinnedMediaId === c.id ? "active" : ""}" data-pin-media="${c.id}" type="button">${esc(c.label)}</button>
          `).join("")}
        </div>
      </div>
    ` : "";

    ws.innerHTML = `
      <div class="split-layout split-roleplay">
        <div class="col-pane">
          ${buildOnAirStripHtml(cur, sc)}
          <div class="guide-bar">💡 ${esc(cur.guide)}</div>
          <div class="scroll-pane">
            ${cur.sceneId === "road" ? buildD100Html() : ""}
            ${cur.sceneId === "lake" ? buildLakeClockHtml() : ""}
            ${buildLivingMomentsHtml(cur)}
            <div class="box">${buildSpeechesHtml(cur, sc)}</div>
            ${pinBar}
          </div>
        </div>
        <div class="col-pane">
          ${buildRightTabbedPanelHtml(cur, sc)}
        </div>
      </div>
    `;
  } else {
    ws.className = "workspace mode-combat";
    ws.innerHTML = `
      <div class="split-layout split-combat">
        <div class="col-pane">
          ${buildOnAirStripHtml(cur, sc)}
          <div class="scroll-pane">
            ${cur.sceneId === "whale" ? buildWhaleActionHtml() : buildWolfCombatHtml()}
          </div>
        </div>
        <div class="col-pane">
          ${cur.sceneId === "cave" ? buildWolfAvoidCardHtml() : `<div class="guide-bar">💡 ${esc(cur.guide)}</div>`}
          <div class="scroll-pane">
            <div class="box">${buildSpeechesHtml(cur, sc)}</div>
            ${buildQaPanelHtml(sc)}
          </div>
        </div>
      </div>
    `;
  }

  bindWorkspaceEvents(ws);
}

function bindWorkspaceEvents(ws) {
  ws.querySelector("#btnManualSe")?.addEventListener("click", () => {
    unlockAudio();
    ambience.playManual(ambienceFor(TIMELINE[state.cueIndex]));
  });

  ws.querySelectorAll("[data-right-tab]").forEach(b => {
    b.addEventListener("click", () => {
      state.rightTab = b.dataset.rightTab;
      saveState();
      renderWorkspace();
    });
  });

  ws.querySelectorAll("[data-flavor-used]").forEach(chk => {
    chk.addEventListener("change", () => {
      const set = new Set(state.usedFlavors || []);
      if (chk.checked) set.add(chk.dataset.flavorUsed);
      else set.delete(chk.dataset.flavorUsed);
      state.usedFlavors = [...set];
      saveState();
      renderWorkspace();
    });
  });

  ws.querySelectorAll("[data-cam-id]").forEach(b => {
    b.addEventListener("click", () => {
      state.activeCamId = b.dataset.camId;
      if (bc) bc.postMessage({ type: "set-camera", payload: { transform: b.dataset.camTf } });
      saveState();
      renderWorkspace();
    });
  });

  ws.querySelectorAll("[data-living-moment]").forEach(b => {
    b.addEventListener("click", () => {
      unlockAudio();
      const cur = TIMELINE[state.cueIndex];
      const m = (DATA.livingWorld?.sceneMoments?.[cur.chapter] || []).find(x => x.id === b.dataset.livingMoment);
      if (!m) return;
      state.lastLivingMomentId = m.id;
      state.lastLivingCueText = m.dmCue || "";
      if (m.audio) ambience.playLivingCue(m.audio, 0.9);
      if (m.followAudio) setTimeout(() => ambience.playLivingCue(m.followAudio, 0.85), m.followDelayMs || 400);
      if (m.projectorFx && bc) bc.postMessage({ type: "living-fx", payload: { kind: m.projectorFx } });
      renderWorkspace();
    });
  });

  ws.querySelector("#btnClearPin")?.addEventListener("click", () => togglePinMedia(state.pinnedMediaId));
  ws.querySelector("#btnClearPin2")?.addEventListener("click", () => togglePinMedia(state.pinnedMediaId));
  ws.querySelectorAll("[data-pin-media]").forEach(b => {
    b.addEventListener("click", () => togglePinMedia(b.dataset.pinMedia));
  });

  ws.querySelectorAll("[data-lake-clock]").forEach(b => {
    b.addEventListener("click", () => {
      state.lakeClock = b.dataset.lakeClock;
      saveState();
      renderWorkspace();
    });
  });

  ws.querySelectorAll("[data-settle-key]").forEach(b => {
    b.addEventListener("click", () => {
      state[b.dataset.settleKey] = parseInt(b.dataset.settleVal, 10);
      saveState();
      renderWorkspace();
    });
  });

  ws.querySelectorAll("[data-qa-tag]").forEach(b => {
    b.addEventListener("click", () => {
      state.qaTag = b.dataset.qaTag;
      state.qaQuery = "";
      saveState();
      renderWorkspace();
    });
  });

  const qaInp = ws.querySelector("#qaSearch");
  qaInp?.addEventListener("input", () => {
    state.qaQuery = qaInp.value;
    saveState();
    renderWorkspace();
    const el = document.getElementById("qaSearch");
    if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
  });
  ws.querySelector("#btnClearSearch")?.addEventListener("click", () => {
    state.qaQuery = "";
    saveState();
    renderWorkspace();
  });

  ws.querySelectorAll("[data-rsec]").forEach(b => {
    b.addEventListener("click", () => {
      state.roadSec = b.dataset.rsec;
      state.roadRoll = "";
      saveState();
      renderWorkspace();
    });
  });
  const rInp = ws.querySelector("#roadRollInp");
  rInp?.addEventListener("input", () => {
    state.roadRoll = rInp.value;
    saveState();
    renderWorkspace();
    const el = document.getElementById("roadRollInp");
    if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
  });
  ws.querySelector("#btnRollRand")?.addEventListener("click", () => {
    state.roadRoll = String(Math.floor(Math.random() * 100) + 1);
    saveState();
    renderWorkspace();
  });

  ws.querySelectorAll("[data-dmg]").forEach(b => {
    b.addEventListener("click", () => applyWolfDamage(parseInt(b.dataset.dmg, 10)));
  });
  const dmgInp = ws.querySelector("#wolfDmgInput");
  const commitCustomDmg = () => {
    const val = parseInt(dmgInp?.value || "", 10);
    if (!isNaN(val) && val > 0) applyWolfDamage(val);
  };
  ws.querySelector("#btnWolfApplyDmg")?.addEventListener("click", commitCustomDmg);
  dmgInp?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); commitCustomDmg(); }
  });
  ws.querySelector("#btnWolfUndo")?.addEventListener("click", () => {
    const last = state.wolfHistory.pop();
    if (!last) return;
    state.wolfHp = last.hp;
    state.wolfAc = last.ac;
    state.wolfRelentlessUsed = last.relentless;
    saveState();
    renderWorkspace();
    showToast("巨狼のHPを1手前に戻しました");
  });
  ws.querySelector("#btnWolfRea")?.addEventListener("click", () => {
    state.wolfReactionUsed = !state.wolfReactionUsed;
    saveState();
    renderWorkspace();
  });
  ws.querySelector("#btnWolfNextR")?.addEventListener("click", () => {
    state.wolfRound += 1;
    state.wolfReactionUsed = false;
    saveState();
    renderWorkspace();
    showToast(`Round ${state.wolfRound} 開始（リアクション回復）`);
  });
  ws.querySelector("#btnWolfReset")?.addEventListener("click", () => {
    state.wolfHp = state.wolfMaxHp;
    state.wolfAc = DATA.wolfDefaults.baseAc;
    state.wolfRelentlessUsed = false;
    state.wolfReactionUsed = false;
    state.wolfRound = 1;
    state.wolfHistory = [];
    saveState();
    renderWorkspace();
  });

  ws.querySelector("#btnVlcBlack")?.addEventListener("click", () => {
    state.blackout = true;
    bgm.setMute(true);
    pendingBgmCue = null;
    sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
    showToast("黒画面＆全ミュート完了 → 外部VLCで『空に降る雪』を上映！");
  });
  ws.querySelector("#btnTimerGo")?.addEventListener("click", () => {
    if (timerRunning) {
      clearInterval(timerHandle);
      timerRunning = false;
    } else {
      if (state.timerSec <= 0) state.timerSec = 20;
      timerRunning = true;
      timerHandle = setInterval(() => {
        state.timerSec = Math.max(0, state.timerSec - 1);
        const readout = document.getElementById("whaleTimerReadout");
        if (readout) readout.textContent = `${state.timerSec}s`;
        if (state.timerSec === 0) {
          clearInterval(timerHandle);
          timerRunning = false;
          showToast("⏱ 20秒経過！VLC上映切替ボタンを押してください");
          renderWorkspace();
        }
      }, 1000);
    }
    renderWorkspace();
  });
  ws.querySelector("#btnTimerRst")?.addEventListener("click", () => {
    clearInterval(timerHandle);
    timerRunning = false;
    state.timerSec = 20;
    renderWorkspace();
  });
}

function renderMicroDock() {
  const cur = TIMELINE[state.cueIndex];
  const prev = TIMELINE[state.cueIndex - 1] || null;
  const nxt = TIMELINE[state.cueIndex + 1] || null;

  const btnPrev = document.getElementById("btnPrev");
  btnPrev.disabled = !prev;
  document.getElementById("prevBtnLabel").textContent = prev ? prev.title : "先頭シーン";

  const btnNext = document.getElementById("btnNext");
  const kicker = document.getElementById("nextBtnKicker");
  const badgesEl = document.getElementById("nextBtnBadges");
  const label = document.getElementById("nextBtnLabel");
  const thumbWrap = document.getElementById("nextBtnThumb");
  const thumbImg = document.getElementById("nextBtnThumbImg");

  if (state.blackout && state.cueIndex === 0) {
    btnNext.disabled = false;
    kicker.textContent = "開演スタート（SPACE / クリック）";
    badgesEl.innerHTML = `<span class="pill pill-safe">黒画面解除</span>`;
    label.textContent = `▶ 開演：${cur.title} を投影`;
    const startSrc = getStillUrl(cur.thumb);
    if (startSrc) { thumbImg.src = startSrc; thumbWrap.hidden = false; }
    else thumbWrap.hidden = true;
    return;
  }

  btnNext.disabled = !nxt;
  if (!nxt) {
    kicker.textContent = "セッション完了";
    badgesEl.innerHTML = "";
    label.textContent = "終幕（完了）";
    thumbWrap.hidden = true;
    return;
  }

  // Show mini thumbnail inside giant advance button during sequence mode
  const nxtThumbId = nxt.kind === "image" ? nxt.mediaId : nxt.thumb;
  const nxtSrc = (cur.mode === "sequence" && nxtThumbId) ? getStillUrl(nxtThumbId) : null;
  if (nxtSrc) {
    thumbImg.src = nxtSrc;
    thumbWrap.hidden = false;
  } else {
    thumbWrap.hidden = true;
  }

  kicker.textContent = cur.mode === "sequence"
    ? "シーン切替（SPACE / クリック）"
    : (cur.mode === "combat" ? "戦闘終了後に押す" : "この場面を終えて次へ");

  const badges = [];
  if (nxt.seNote) badges.push(`<span class="pill pill-danger">🔊 ${esc(nxt.seNote)}</span>`);
  if (nxt.bgm && nxt.bgm !== "keep" && nxt.bgm !== cur.bgm) {
    badges.push(`<span class="pill pill-next">🎵 BGM提案→${esc(trackShortName(nxt.bgm))}</span>`);
  }
  if (nxt.mode !== cur.mode) {
    const nm = MODE_META[nxt.mode];
    badges.push(`<span class="pill ${nm.pillClass}">${esc(nm.label)}へ</span>`);
  }
  badgesEl.innerHTML = badges.join("");
  label.textContent = `▶ 次へ：${nxt.title}`;
}

function openOverview() {
  const modal = document.getElementById("overviewModal");
  const body = document.getElementById("overviewBody");

  const byChapter = CHAPTERS.map(ch => ({
    ...ch,
    items: TIMELINE.map((c, idx) => ({ ...c, idx })).filter(c => c.chapter === ch.id)
  }));

  body.innerHTML = byChapter.map(ch => `
    <section data-ov-chap="${ch.id}">
      <div class="ov-group-title">${esc(ch.label)}（${ch.items.length}キュー）</div>
      <div class="ov-grid">
        ${ch.items.map(c => {
          const mm = MODE_META[c.mode];
          return `
            <button class="ov-card ${c.idx === state.cueIndex ? "current" : ""}" data-jump-cue="${c.idx}" type="button">
              <div class="ov-card-head">
                <span>#${String(c.idx + 1).padStart(2, "0")}</span>
                <span class="pill ${mm.pillClass}">${esc(mm.label)}</span>
              </div>
              <div class="ov-card-title">${esc(c.title)}</div>
              <div class="ov-card-guide">${esc(c.guide)}</div>
            </button>
          `;
        }).join("")}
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
  const modal = document.getElementById("partyModal");
  const body = document.getElementById("partyBody");

  body.innerHTML = `
    <div class="party-grid">
      ${state.party.map((pc, idx) => `
        <div class="pc-card">
          <strong style="font-size:13px;color:var(--gold-bright);">PC ${idx + 1}</strong>
          <label class="pc-card-row"><span>名前</span><input data-pc-idx="${idx}" data-pc-field="name" value="${esc(pc.name)}"></label>
          <label class="pc-card-row"><span>種族・職</span><input data-pc-idx="${idx}" data-pc-field="role" value="${esc(pc.role)}"></label>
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
      saveState();
    });
  });

  modal.hidden = false;
}

function openPendingModal() {
  const modal = document.getElementById("pendingModal");
  const body = document.getElementById("pendingBody");

  const missingStills = (DATA.mediaItems || []).filter(m => m.type === "image" && !ASSETS.stills[m.file]);
  const missingBgms = Object.values(DATA.bgmTracks || {}).filter(t => !ASSETS.bgm[t.id]);

  const items = [
    {
      status: missingStills.length ? "未作成" : "完了",
      pill: missingStills.length ? "pill-danger" : "pill-safe",
      title: `地底湖〜鯨の投影静止画（残り ${missingStills.length} 枚 / Tier 3）`,
      desc: missingStills.length
        ? `${missingStills.map(m => `${m.id} ${m.name}`).join("、")}。エンディング映像(E01-09)→地底湖詳細(E01-02)確定待ち。当面は黒画面＋口頭描写で進行。`
        : "全投影静止画が揃っています。"
    },
    {
      status: "別スレッド制作中",
      pill: "pill-accent",
      title: "ベル ＆ タッカー 本番2D立ち絵（OP用）",
      desc: "現在はキャラシート仮切り抜き3枚（assets/op-sprites/）を使用中。本番立ち絵が完成したら同名差し替えで自動反映。"
    },
    {
      status: missingBgms.length ? "未配置あり" : "配置済",
      pill: missingBgms.length ? "pill-danger" : "pill-safe",
      title: `BGM音源ファイル（未配置 ${missingBgms.length} 曲）＆ 巨狼戦BGM`,
      desc: `${missingBgms.length ? `未配置：${missingBgms.map(t => t.name.split("（")[0]).join("、")}（local-assets/bgm/ へ配置で有効化）。` : "全登録BGMが配置済。"}巨狼戦は現在「無音」設定（専用戦闘曲を入れるか要判断）。`
    },
    {
      status: "確定待ち",
      pill: "pill-accent",
      title: "実PC 4人の確定情報（PC3・PC4枠 ＆ 全員の暗視・受動知覚）",
      desc: "上段の『👥 PC早見』から直接入力・保存できます。確定後すぐOP台本へも反映可能。"
    },
    {
      status: "制作・準備中",
      pill: "pill-muted",
      title: "外部上映『空に降る雪』完成版（E01-09）＆ ラウルの実物カード＋造花（E01-07）",
      desc: "映像は外部VLCで上映（黒画面マクロで切替）。実物カードは e01-07-card-print.html から印刷＋造花を用意。"
    }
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

  modal.hidden = false;
}

function closeAllModals() {
  document.getElementById("overviewModal").hidden = true;
  document.getElementById("partyModal").hidden = true;
  document.getElementById("pendingModal").hidden = true;
  document.getElementById("helpModal").hidden = true;
  document.getElementById("setupPopover").hidden = true;
}

function renderBgmBar(info) {
  syncAmbience();
  const sel = document.getElementById("bgmSelect");
  if (sel) sel.value = info.trackId || "silent";
  const map = { playing: "再生中", silent: "無音", missing: "未配置", blocked: "設営で解禁" };
  const badge = document.getElementById("bgmStatusBadge");
  badge.textContent = info.muted ? "ミュート" : (info.ducked ? "小声中" : (map[info.status] || "待機"));
  badge.className = "pill " + (info.muted ? "pill-danger" : (info.ducked ? "pill-accent" : (info.status === "playing" ? "pill-safe" : "pill-muted")));
  document.getElementById("bgmStrip").classList.toggle("ducked", !!info.ducked);
  document.getElementById("btnDuck").classList.toggle("on", !!info.ducked);
  document.getElementById("btnMute").classList.toggle("on", !!info.muted);
  if (info.unlocked) {
    const rb = document.getElementById("btnReady");
    rb.classList.add("unlocked");
    rb.textContent = "✓ 音声OK";
  }
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const elapsedSec = Math.max(0, Math.floor((Date.now() - (state.sessionStartMs || Date.now())) / 1000));
  const em = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const es = String(elapsedSec % 60).padStart(2, "0");
  const el = document.getElementById("clockChip");
  if (el) el.textContent = `${hh}:${mm} ｜ ${em}:${es}`;
}

function renderAll() {
  renderTopAndMacro();
  renderWorkspace();
  renderMicroDock();
}

async function init() {
  loadState();
  const [dataRes, assetsRes] = await Promise.all([
    fetch("/data/episode01-data.json"),
    fetch("/api/assets")
  ]);
  DATA = await dataRes.json();
  ASSETS = await assetsRes.json();
  buildTimeline();
  populateBgmSelect();
  state.cueIndex = Math.max(0, Math.min(TIMELINE.length - 1, state.cueIndex || 0));
  bgm.configure(DATA.bgmTracks, ASSETS.bgm);
  bgm.setVolume(state.bgmVolume ?? 0.65);
  document.getElementById("bgmVolume").value = String(state.bgmVolume ?? 0.65);

  const motion = document.getElementById("motionEnabled");
  const ambientSwitch = document.getElementById("ambienceEnabled");
  const ambientVolume = document.getElementById("ambienceVolume");
  motion.checked = state.motionEnabled;
  ambientSwitch.checked = state.ambienceEnabled;
  ambientVolume.value = state.ambienceVolume;
  ambientVolume.disabled = !state.ambienceEnabled;
  motion.addEventListener("change", () => {
    state.motionEnabled = motion.checked;
    const output = projectionFor(TIMELINE[state.cueIndex]);
    if (output.mode === "image") broadcastProjector(output);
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

  const setupPop = document.getElementById("setupPopover");
  document.getElementById("btnSetup").addEventListener("click", (e) => {
    e.stopPropagation();
    setupPop.hidden = !setupPop.hidden;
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
    showToast("音声再生を解禁しました（開演準備OK）");
  });

  document.getElementById("btnOpenProjector").addEventListener("click", openProjectorWindow);

  document.getElementById("btnResetClock").addEventListener("click", () => {
    state.sessionStartMs = Date.now();
    saveState();
    updateClock();
    showToast("セッション経過タイマーを 00:00 にリセットしました");
  });

  document.getElementById("bgmSelect").addEventListener("change", (e) => {
    const val = e.target.value;
    unlockAudio();
    bgm.transitionTo(val);
    pendingBgmCue = null;
    renderBgmPromptBar();
    showToast(`🎵 BGM切替：${trackShortName(val)}`);
  });

  document.getElementById("btnApplySuggestedBgm").addEventListener("click", () => {
    if (!pendingBgmCue) return;
    const target = pendingBgmCue;
    unlockAudio();
    bgm.transitionTo(target);
    pendingBgmCue = null;
    renderBgmPromptBar();
    showToast(`🎵 BGM切替：${trackShortName(target)}`);
  });

  document.getElementById("btnKeepCurrentBgm").addEventListener("click", () => {
    pendingBgmCue = null;
    renderBgmPromptBar();
    showToast("現在のBGMを継続します");
  });

  document.getElementById("btnNext").addEventListener("click", advanceNext);
  document.getElementById("btnPrev").addEventListener("click", rewindPrev);
  document.getElementById("btnBlackout").addEventListener("click", toggleBlackout);
  document.getElementById("btnOverview").addEventListener("click", openOverview);
  document.getElementById("btnParty").addEventListener("click", openPartyModal);
  document.getElementById("btnPending").addEventListener("click", openPendingModal);
  document.getElementById("btnCloseOverview").addEventListener("click", closeAllModals);
  document.getElementById("btnCloseParty").addEventListener("click", closeAllModals);
  document.getElementById("btnClosePending").addEventListener("click", closeAllModals);
  document.getElementById("btnHelp").addEventListener("click", () => {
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
    bgm.setVolume(state.bgmVolume);
    saveState();
  });
  document.getElementById("btnDuck").addEventListener("click", () => bgm.toggleDucking());
  document.getElementById("btnMute").addEventListener("click", () => bgm.toggleMute());

  document.addEventListener("keydown", (e) => {
    const isInput = e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT");
    if (e.key === "Escape") {
      if (isInput) {
        if (e.target.id === "qaSearch") { state.qaQuery = ""; saveState(); renderWorkspace(); }
        e.target.blur();
      }
      closeAllModals();
      return;
    }
    const setupAudioKey = e.target.closest?.("#setupPopover") && /^[bdm]$/i.test(e.key);
    if (isInput && !setupAudioKey) return;

    const overviewOpen = !document.getElementById("overviewModal").hidden;
    const partyOpen = !document.getElementById("partyModal").hidden;
    const pendingOpen = !document.getElementById("pendingModal").hidden;
    const helpOpen = !document.getElementById("helpModal").hidden;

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
    if (overviewOpen || partyOpen || pendingOpen || helpOpen) return;

    if (e.key === " " || e.key === "ArrowRight") {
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
      bgm.toggleMute();
    }
  });

  updateClock();
  setInterval(updateClock, 1000);

  if (bc) bc.postMessage({ type: "ping" });
  sendCurrentCueToProjector({ silent: true, checkBgmProposal: false });
}

init();
