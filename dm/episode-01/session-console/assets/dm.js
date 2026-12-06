import { BgmEngine } from "/assets/audio.js";

const CHANNEL_NAME = "ruosuen-e01-projector";
const PROJ_STORAGE_KEY = "ruosuen_e01_projector_state_v1";
const DM_STORAGE_KEY = "ruosuen_e01_dm_presenter_v1";

let DATA = null;
let ASSETS = { stills: {}, bgm: {}, openingStageUrl: "/opening-stage.html", op3dUrl: "/threejs-op-demo.html" };
let TIMELINE = [];

const DEFAULT_STATE = () => ({
  cueIndex: 0,
  blackout: false,
  drawer: "qa",
  qaQuery: "",
  qaScope: "scene",
  wolfMaxHp: 52,
  wolfHp: 52,
  wolfAc: 13,
  wolfRelentlessUsed: false,
  wolfReactionUsed: false,
  wolfRound: 1,
  roadSec: "A",
  roadRoll: "",
  timerSec: 20
});

let state = DEFAULT_STATE();
let timerRunning = false;
let timerHandle = null;
let toastTimer = null;

const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;
const bgm = new BgmEngine({
  crossfadeSec: 2.0,
  duckingGain: 0.25,
  onChange: renderBgmBar
});

function saveState() {
  try { localStorage.setItem(DM_STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
}
function loadState() {
  try {
    const raw = localStorage.getItem(DM_STORAGE_KEY);
    if (raw) state = { ...DEFAULT_STATE(), ...JSON.parse(raw) };
  } catch (_) {}
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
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

function buildTimeline() {
  const opCues = [
    {
      group: "オープニング", sceneId: "intro", title: "タイトル画面（待機）",
      kind: "op", opCue: 0, bgm: "main_theme", thumb: "E01-ST-001",
      guide: "全員が席に着いたら【▶ 次へ】で開始。プロジェクター側には触りません。",
      speeches: [{ speaker: "DM 準備", lines: ["プレイヤーが揃ったら『はじめから』を宣言して Space またはボタンを押す。"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "暗転モノローグ",
      kind: "op", opCue: 1, bgm: "m06", thumb: null,
      guide: "4行の導入文が順に表示されます。読み上げが終わったら次へ。",
      speeches: [{ speaker: "モノローグ読み上げ", lines: [
        "年の瀬、自由迷宮都市ルオスエン。",
        "凍てつく冬の空気から逃れるように、人々が集う温かい場所がある。",
        "宿屋兼酒場『モグラの寝床』。迷宮へ向かう者も、この街に根を下ろす者も、今宵ここで相席となる——。"
      ]}]
    },
    {
      group: "オープニング", sceneId: "intro", title: "相席4人：PC 1（オリバ）",
      kind: "op", opCue: 2, bgm: "m06", thumb: "E01-ST-002",
      guide: "オリバのPLへ「今この店で何をしているか？」を20〜30秒ヒアリング。",
      speeches: [{ speaker: "ヒアリング（オリバ・グレイロック）", lines: ["ロックノームの個人魔石鑑定士。年末の精算や魔石の鑑定ついでに、拡大鏡を覗きながら一息ついている。"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "相席4人：PC 2（地図屋）",
      kind: "op", opCue: 3, bgm: "m06", thumb: "E01-ST-002",
      guide: "地図屋のPLへ「今この店で何をしているか？」を20〜30秒ヒアリング。",
      speeches: [{ speaker: "ヒアリング（プラズモイドの地図屋）", lines: ["個人地図屋のアーティフィサー。背中の筒から地図や測量道具を広げ、店番終わりの整理をしている。"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "相席4人：PC 3（旅人 1）",
      kind: "op", opCue: 4, bgm: "m06", thumb: "E01-ST-002",
      guide: "旅人1のPLへ「なぜこの宿へ立ち寄ったか？」を20〜30秒ヒアリング。",
      speeches: [{ speaker: "ヒアリング（旅人 PC 1）", lines: ["初めてルオスエンに来た旅人。温かい煮込みと街の情報を求めて相席に着いた。"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "相席4人：PC 4（旅人 2）",
      kind: "op", opCue: 5, bgm: "m06", thumb: "E01-ST-002",
      guide: "4人目が語り終えたら次へ進み、タッカーの掲示板作業へ入ります。",
      speeches: [{ speaker: "ヒアリング（旅人 PC 2）", lines: ["温かい飲み物を手に、店内や左壁のチクタク掲示板へ目を向けている。"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "掲示板を締めるタッカー",
      kind: "op", opCue: 6, bgm: "m06", thumb: "E01-ST-002",
      guide: "一言読み上げたら、間を置かずに【▶ ベル乱入！】を押します。",
      speeches: [{ speaker: "タッカー（掲示板の依頼票を外しながら）", lines: ["「さて。今年の仕事も、これでおしまいかな」"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "ベル乱入！（扉SE＋揺れ）",
      kind: "op", opCue: 7, bgm: "m06", thumb: "E01-ST-002",
      guide: "扉SEと画面揺れが鳴ります。勢いよくベルの台詞を読み上げます。",
      speeches: [{ speaker: "ベル（駆け込み）", lines: ["「待って、待ってください！ まだ一件あるんです！」"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "掛け合い：タッカー",
      kind: "op", opCue: 8, bgm: "m06", thumb: "E01-ST-002",
      guide: "余裕のある口調で軽くいなします。",
      speeches: [{ speaker: "タッカー", lines: ["「おや、ベル。残念だが、今年はもうおしまいだよ」"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "掛け合い：ベル",
      kind: "op", opCue: 9, bgm: "m06", thumb: "E01-ST-002",
      guide: "ここで一度止めてPCの反応を待ちます。誰も動かなければ次へ。",
      speeches: [{ speaker: "ベル", lines: ["「えっ！？ ……どうしましょう。今からじゃ、誰にお願いすれば……」"] }]
    },
    {
      group: "オープニング", sceneId: "intro", title: "2人がテーブルへ接近・依頼",
      kind: "op", opCue: 10, bgm: "m06", thumb: "E01-ST-002",
      guide: "2人がPC側へ歩み寄ります。次のボタンで本編静止画へ切り替えます。",
      speeches: [{ speaker: "タッカー ＆ ベル", lines: ["「おや、あんたら。仕事を探しているのかい？ ちょっと話を聞いてみないか」"] }]
    }
  ];

  const scIntro = getScene("intro");
  const scHome = getScene("home");
  const scRoad = getScene("road");
  const scCave = getScene("cave");
  const scLake = getScene("lake");
  const scWhale = getScene("whale");
  const scEpi = getScene("epilogue");

  const mainCues = [
    {
      group: "01. 導入・街準備", sceneId: "intro", title: "モグラの寝床（依頼提示・読図）",
      kind: "image", mediaId: "E01-ST-002", bgm: "m06",
      guide: "ベル(10/5GP)＋タッカー(経路10/20・群生20/40)の依頼を提示し、物理携行図で R3→R65→S34 を確認。",
      speeches: scIntro.scripts.slice(2, 4)
    },
    {
      group: "01. 導入・街準備", sceneId: "intro", title: "【任意】王立地図院",
      kind: "image", mediaId: "E01-ST-019", bgm: "city_secrets",
      guide: "任意訪問（スキップ可）。登録20GPは任意・一般流通図の確認。",
      speeches: [{ speaker: "王立地図院（任意訪問）", lines: ["流通地図（改訂03）の確認や探索者登録（任意20GP）。寄らなければキュー一覧から HOME へ飛んでOK。"] }]
    },
    {
      group: "01. 導入・街準備", sceneId: "intro", title: "【任意】伽藍の塔",
      kind: "image", mediaId: "E01-ST-021", bgm: "city_secrets",
      guide: "任意訪問（スキップ可）。空雪花の標本閲覧と帰還後の後払い報告契約。",
      speeches: scIntro.scripts.slice(4)
    },
    {
      group: "02. 地下へ降下", sceneId: "home", title: "HOME 地下への降下【溜め】",
      kind: "image", mediaId: "E01-ST-003", bgm: "keep",
      guide: "狭い昇降路で視界を絞る『溜め』。数秒置いてから一撃で次の大空洞へ切替えます！",
      speeches: scHome.scripts.slice(0, 1)
    },
    {
      group: "02. 地下へ降下", sceneId: "home", title: "ファーストライト大空洞【解放！】",
      kind: "image", mediaId: "E01-ST-023", bgm: "quiet_road",
      guide: "一撃で『パッ』と解放！地下世界の広がりを数秒見せます。",
      speeches: scHome.scripts.slice(1)
    },
    {
      group: "02. 地下へ降下", sceneId: "home", title: "NODE:GATE 出入口",
      kind: "image", mediaId: "E01-ST-004", bgm: "quiet_road",
      guide: "地下探索の起点。R3 方面へ出発します。",
      speeches: [{ speaker: "NODE:GATE", lines: ["整備された地下街道 R3 への玄関口。ここから探索が始まる。"] }]
    },
    {
      group: "03. 地下街道", sceneId: "road", title: "アルデン大街道 R3（区間A）",
      kind: "image", mediaId: "E01-ST-005", bgm: "quiet_road",
      guide: "右の『⚔ 戦闘・ツール』タブに D100 遭遇表があります。物理ダイスの出目で即参照。",
      speeches: scRoad.scripts
    },
    {
      group: "03. 地下街道", sceneId: "road", title: "R65 文明の外縁（区間B〜C）",
      kind: "image", mediaId: "E01-ST-006", bgm: "quiet_road",
      guide: "標高 -50 付近の短い横道 S34（GATE 側へ折り返す短い方）へ入ります。",
      speeches: [{ speaker: "R65 外縁 → 横道 S34", lines: ["整備された道が途切れ、手つかずの岩道・洞窟へ続く横道 S34 が口を開けている。"] }]
    },
    {
      group: "04. 洞窟の巨狼", sceneId: "cave", title: "洞窟の接近通路（巨狼戦）",
      kind: "image", mediaId: "E01-ST-008", bgm: "silent",
      guide: "右の『⚔ 戦闘・ツール』タブで巨狼の HP・AC・使える行動・リアクションを管理（戦闘は物理マップ併用）。",
      speeches: scCave.scripts
    },
    {
      group: "05. 地底湖・鯨", sceneId: "lake", title: "地底湖の探索（口頭描写）",
      kind: "blackout", mediaId: null, bgm: "silent",
      guide: "Tier 3 未生成のため黒画面＋口頭描写で進行。開花タイムライン（20:30 A → 20:47 B → 20:53 C → 21:00 鯨）。",
      speeches: scLake.scripts
    },
    {
      group: "06. 鯨・上映", sceneId: "whale", title: "年渡の鯨 → 黒画面（外部VLC上映）",
      kind: "blackout", mediaId: null, bgm: "silent",
      guide: "右の『⚔ 戦闘・ツール』で20秒タイマー→黒画面＆無音のまま外部 VLC で『空に降る雪』を上映！",
      speeches: scWhale.scripts
    },
    {
      group: "07. 終幕", sceneId: "epilogue", title: "ラウルの製本工房（終幕・カード手渡し）",
      kind: "image", mediaId: "E01-ST-017", bgm: "m06",
      guide: "自発語りは『花吹雪』まで（鯨は先出ししない）。実物カードを手渡し、読む数秒を確保して『よいお年を』。",
      speeches: scEpi.scripts
    }
  ];

  TIMELINE = [...opCues, ...mainCues];
}

function broadcastProjector(payload) {
  try { localStorage.setItem(PROJ_STORAGE_KEY, JSON.stringify(payload)); } catch (_) {}
  if (bc) bc.postMessage({ type: "set-state", payload });
}

function sendCurrentCueToProjector(autoSwitchDrawer = false) {
  const cue = TIMELINE[state.cueIndex];
  if (!cue) return;

  if (state.blackout || cue.kind === "blackout") {
    broadcastProjector({ mode: "blackout" });
    bgm.transitionTo("silent");
  } else if (cue.kind === "op") {
    const url = ASSETS.openingStageUrl || "/opening-stage.html";
    broadcastProjector({ mode: "webapp", url });
    setTimeout(() => {
      if (bc) bc.postMessage({ type: "op-command", payload: { command: "cue", cue: cue.opCue } });
    }, 60);
    if (cue.bgm) bgm.transitionTo(cue.bgm);
  } else if (cue.kind === "image") {
    const src = getStillUrl(cue.mediaId);
    if (src) broadcastProjector({ mode: "image", src });
    else broadcastProjector({ mode: "blackout" });
    if (cue.bgm) bgm.transitionTo(cue.bgm);
  }

  if (autoSwitchDrawer && ["cave", "road", "whale"].includes(cue.sceneId)) {
    state.drawer = "combat";
  }

  saveState();
  renderAll();
}

function goToCue(idx) {
  state.blackout = false;
  state.cueIndex = Math.max(0, Math.min(TIMELINE.length - 1, idx));
  sendCurrentCueToProjector(true);
}

function toggleBlackout() {
  state.blackout = !state.blackout;
  sendCurrentCueToProjector(false);
  showToast(state.blackout ? "黒画面 [B]（BGMフェードアウト）" : "投影を再開しました");
}

function setConnBadge(connected) {
  const el = document.getElementById("projConnBadge");
  el.textContent = connected ? "接続中" : "未接続";
  el.className = "pill " + (connected ? "pill-safe" : "pill-muted");
}

if (bc) {
  bc.onmessage = (ev) => {
    const d = ev.data;
    if (!d) return;
    if (d.type === "projector-ready" || d.type === "pong") {
      setConnBadge(true);
      sendCurrentCueToProjector(false);
    } else if (d.type === "op-event" && d.payload && d.payload.event === "opening-started") {
      bgm.transitionTo("m06");
    }
  };
}

function renderMonitor(prefix, cue, idx, isBlackout = false) {
  const img = document.getElementById(`${prefix}Img`);
  const fb = document.getElementById(`${prefix}Fallback`);
  const title = document.getElementById(`${prefix}Title`);
  const bgmEl = document.getElementById(`${prefix}Bgm`);
  const stepEl = document.getElementById(`${prefix}Step`);

  if (!cue) {
    img.classList.remove("show");
    fb.style.display = "block";
    fb.textContent = "終幕（完了）";
    title.textContent = "セッション終了";
    bgmEl.textContent = "—";
    stepEl.textContent = "END";
    return;
  }

  stepEl.textContent = `${idx + 1} / ${TIMELINE.length}`;
  title.textContent = isBlackout ? "黒画面（待機 / VLC）" : cue.title;
  const track = cue.bgm && DATA.bgmTracks[cue.bgm] ? DATA.bgmTracks[cue.bgm].name.split("（")[0] : (cue.bgm === "silent" ? "無音" : "継続");
  bgmEl.textContent = `BGM: ${isBlackout ? "無音" : track}`;

  const thumbId = cue.kind === "image" ? cue.mediaId : cue.thumb;
  const src = (!isBlackout && thumbId) ? getStillUrl(thumbId) : null;
  if (src) {
    img.src = src;
    img.classList.add("show");
    fb.style.display = "none";
  } else {
    img.classList.remove("show");
    fb.style.display = "block";
    fb.textContent = isBlackout ? "BLACKOUT" : (cue.kind === "op" ? "暗転モノローグ" : "黒画面 / 口頭描写");
  }
}

function renderStage() {
  const cur = TIMELINE[state.cueIndex];
  const nxt = TIMELINE[state.cueIndex + 1] || null;
  const sc = getScene(cur.sceneId);

  const onairCard = document.getElementById("onairCard");
  const onairBadge = document.getElementById("onairBadge");
  onairCard.classList.toggle("blackout", state.blackout || cur.kind === "blackout");
  onairBadge.textContent = state.blackout ? "BLACKOUT" : (cur.kind === "op" ? "OP ON AIR" : "ON AIR");

  renderMonitor("onair", cur, state.cueIndex, state.blackout);
  renderMonitor("next", nxt, state.cueIndex + 1, false);

  document.getElementById("btnPrev").disabled = state.cueIndex <= 0;
  const btnNext = document.getElementById("btnNext");
  btnNext.disabled = !nxt;
  document.getElementById("nextBtnLabel").textContent = nxt ? `▶ 次へ：${nxt.title}` : "セッション完了";
  document.getElementById("btnBlackout").classList.toggle("active", state.blackout);

  const spoilerStrip = document.getElementById("spoilerStrip");
  if (sc && sc.spoiler) {
    spoilerStrip.style.display = "flex";
    document.getElementById("spoilerText").textContent = sc.spoiler;
  } else {
    spoilerStrip.style.display = "none";
  }

  document.getElementById("guideStrip").textContent = `💡 DMガイド：${cur.guide}`;

  const scroll = document.getElementById("scriptScroll");
  const speeches = cur.speeches && cur.speeches.length ? cur.speeches : sc.scripts;
  scroll.innerHTML = speeches.map(blk => `
    <div class="speech-box">
      <div class="speech-speaker">${esc(blk.speaker)}</div>
      ${blk.lines.map(l => `<div class="speech-line">${esc(l)}</div>`).join("")}
    </div>
  `).join("");
}

function renderDrawer() {
  document.querySelectorAll(".dtab").forEach(b => b.classList.toggle("active", b.dataset.drawer === state.drawer));
  const body = document.getElementById("drawerBody");
  const cur = TIMELINE[state.cueIndex];
  const sc = getScene(cur.sceneId);

  if (state.drawer === "qa") {
    const q = state.qaQuery.trim().toLowerCase();
    const pool = (state.qaScope === "all" || q)
      ? DATA.scenes.flatMap(s => s.qa.map(item => ({ ...item, sceneShort: s.short })))
      : sc.qa.map(item => ({ ...item, sceneShort: sc.short }));
    const hits = q
      ? pool.filter(i => i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q))
      : pool;

    body.innerHTML = `
      <div class="box">
        <div class="box-title">
          <span>プレイヤーの質問・行動への即応検索</span>
          <div style="display:flex;gap:4px;">
            <button data-qa-scope="scene" class="${state.qaScope === "scene" && !q ? "primary" : ""}" type="button">現シーン</button>
            <button data-qa-scope="all" class="${state.qaScope === "all" || q ? "primary" : ""}" type="button">全シーン</button>
          </div>
        </div>
        <input class="search-input" id="qaSearch" type="search" placeholder="キーワード検索（例：報酬、地図院、塔、光、魔石、狼、鯨）" value="${esc(state.qaQuery)}">
        <div style="margin-top:8px;">
          ${hits.length ? hits.map(h => `
            <div class="qa-row">
              <div class="qa-q"><span class="qa-tag">[${esc(h.sceneShort)}]</span>Q. ${esc(h.q)}</div>
              <div class="qa-a">${esc(h.a)}</div>
            </div>
          `).join("") : `<div style="font-size:12.5px;color:var(--muted);padding:8px 0;">該当なし</div>`}
        </div>
      </div>
    `;
    const inp = document.getElementById("qaSearch");
    inp.addEventListener("input", () => {
      state.qaQuery = inp.value;
      renderDrawer();
      const el = document.getElementById("qaSearch");
      if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
    });
    body.querySelectorAll("[data-qa-scope]").forEach(b => {
      b.addEventListener("click", () => { state.qaScope = b.dataset.qaScope; renderDrawer(); });
    });
    return;
  }

  if (state.drawer === "combat") {
    const pct = Math.max(0, Math.min(100, Math.round((state.wolfHp / state.wolfMaxHp) * 100)));
    const bloodied = state.wolfHp <= Math.floor(state.wolfMaxHp / 2) && state.wolfHp > 1;
    const fleeing = state.wolfRelentlessUsed;

    const encList = DATA.encounters[state.roadSec] || [];
    const rollNum = parseInt(state.roadRoll, 10);
    const encHit = (!isNaN(rollNum) && rollNum >= 1 && rollNum <= 100)
      ? encList.find(e => rollNum >= e.lo && rollNum <= e.hi)
      : null;

    body.innerHTML = `
      <div class="box">
        <div class="box-title">
          <span>🐺 ボス戦闘管理：洞窟の巨狼（v0.2）</span>
          <span class="pill pill-muted">Round ${state.wolfRound}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="pill ${fleeing ? "pill-accent" : "pill-muted"}">AC ${state.wolfAc}${fleeing ? " (逃走↑16)" : ""}</span>
          <span class="pill pill-muted">移動 60ft</span>
          <span class="pill ${fleeing ? "pill-safe" : "pill-muted"}">魔石(40GP): ${fleeing ? "ドロップ済" : "胃の中"}</span>
          <button id="btnWolfNextR" style="margin-left:auto;" type="button">次ラウンド</button>
          <button id="btnWolfReset" type="button">初期化</button>
        </div>
        <div class="hp-bar">
          <div class="hp-fill" style="width:${pct}%"></div>
          <div class="hp-half"></div>
          <div class="hp-txt">HP ${state.wolfHp} / ${state.wolfMaxHp} ${bloodied ? "（重傷）" : ""} ${fleeing ? "（逃走）" : ""}</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button data-dmg="1" type="button">-1</button>
          <button data-dmg="5" type="button">-5</button>
          <button data-dmg="10" type="button">-10</button>
          <button data-dmg="15" type="button">-15</button>
          <button data-dmg="-5" type="button">+5 回復</button>
        </div>

        <div style="margin-top:9px;font-size:11.5px;font-weight:800;color:var(--muted);">使える行動・リアクション</div>
        <div class="action-item">
          <span><strong>噛みつき</strong>：+5 命中 ／ 2d6+3 刺突（通常アクション）</span>
          <span class="pill pill-muted">常時</span>
        </div>
        <div class="action-item">
          <span><strong>《荒ぶる足取り》</strong>：被弾時 ${fleeing ? "30ft" : "15ft"} 移動（機会攻撃誘発せず）</span>
          <button id="btnWolfRea" class="${state.wolfReactionUsed ? "" : "primary"}" type="button">
            ${state.wolfReactionUsed ? "使用済" : "未使用"}
          </button>
        </div>
        <div class="action-item">
          <span><strong>《不屈の吐き出し》</strong>：HP0→1で踏みとどまり魔石吐出・AC16・戦意喪失</span>
          <span class="pill ${fleeing ? "pill-safe" : "pill-accent"}">${fleeing ? "発動済" : "未発動"}</span>
        </div>

        ${bloodied ? `<div class="alert-note">⚠ HP50%以下：咽せが激化し、腹への一撃で喉を鳴らす描写を入れる。</div>` : ""}
        ${fleeing ? `<div class="alert-note flee">✨ 逃走フェーズ：機会攻撃すべて不利。早足(120ft)で瓦礫無視し北東裂け目へ逃走。</div>` : ""}
      </div>

      <div class="box">
        <div class="box-title"><span>🎲 街道 D100 遭遇クイック検索</span></div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          ${["A", "B", "C"].map(s => `<button data-rsec="${s}" class="${state.roadSec === s ? "primary" : ""}" type="button">区間${s}</button>`).join("")}
          <input id="roadRollInp" type="number" min="1" max="100" placeholder="1-100" value="${esc(state.roadRoll)}" style="width:74px;padding:5px;border-radius:6px;background:var(--bg);color:var(--text);border:1px solid var(--border);text-align:center;">
          <button id="btnRollRand" type="button">予備抽選</button>
        </div>
        ${encHit ? `
          <div style="margin-top:8px;padding:8px 10px;border-radius:6px;background:rgba(11,15,22,0.7);border:1px solid var(--gold);font-size:12.5px;">
            <div style="font-weight:800;color:var(--gold-bright);">${state.roadSec} ${esc(encHit.range)}：${esc(encHit.title)}</div>
            <div style="margin:4px 0;">${esc(encHit.read)}</div>
            <div style="color:var(--muted);">裁定：${esc(encHit.ruling)}</div>
          </div>
        ` : ""}
      </div>

      <div class="box">
        <div class="box-title">
          <span>⏱ 鯨20秒タイマー ＆ VLC上映切替</span>
          <button class="danger" id="btnVlcBlack" type="button">黒画面にしてVLCへ [B]</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:26px;color:var(--gold);font-variant-numeric:tabular-nums;">${state.timerSec}s</strong>
          <div style="display:flex;gap:6px;">
            <button class="primary" id="btnTimerGo" type="button">${timerRunning ? "一時停止" : "20秒スタート"}</button>
            <button id="btnTimerRst" type="button">リセット</button>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-dmg]").forEach(b => {
      b.addEventListener("click", () => {
        const dmg = parseInt(b.dataset.dmg, 10);
        const nxt = state.wolfHp - dmg;
        if (nxt <= 0 && !state.wolfRelentlessUsed) {
          state.wolfHp = 1;
          state.wolfAc = DATA.wolfDefaults.fleeAc;
          state.wolfRelentlessUsed = true;
          showToast("《不屈の吐き出し》発動！ HP1・AC16・魔石ドロップ");
        } else {
          state.wolfHp = Math.max(0, Math.min(state.wolfMaxHp, nxt));
        }
        saveState(); renderDrawer();
      });
    });
    document.getElementById("btnWolfRea")?.addEventListener("click", () => {
      state.wolfReactionUsed = !state.wolfReactionUsed; saveState(); renderDrawer();
    });
    document.getElementById("btnWolfNextR")?.addEventListener("click", () => {
      state.wolfRound += 1; state.wolfReactionUsed = false; saveState(); renderDrawer();
    });
    document.getElementById("btnWolfReset")?.addEventListener("click", () => {
      state.wolfHp = state.wolfMaxHp; state.wolfAc = DATA.wolfDefaults.baseAc;
      state.wolfRelentlessUsed = false; state.wolfReactionUsed = false; state.wolfRound = 1;
      saveState(); renderDrawer();
    });
    body.querySelectorAll("[data-rsec]").forEach(b => {
      b.addEventListener("click", () => { state.roadSec = b.dataset.rsec; state.roadRoll = ""; saveState(); renderDrawer(); });
    });
    const rInp = document.getElementById("roadRollInp");
    rInp?.addEventListener("input", () => {
      state.roadRoll = rInp.value; saveState(); renderDrawer();
      const el = document.getElementById("roadRollInp");
      if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
    });
    document.getElementById("btnRollRand")?.addEventListener("click", () => {
      state.roadRoll = String(Math.floor(Math.random() * 100) + 1); saveState(); renderDrawer();
    });
    document.getElementById("btnVlcBlack")?.addEventListener("click", () => {
      state.blackout = true; sendCurrentCueToProjector(false);
      showToast("黒画面＆無音完了 → 外部VLCでエンディング上映してください");
    });
    document.getElementById("btnTimerGo")?.addEventListener("click", () => {
      if (timerRunning) { clearInterval(timerHandle); timerRunning = false; }
      else {
        if (state.timerSec <= 0) state.timerSec = 20;
        timerRunning = true;
        timerHandle = setInterval(() => {
          state.timerSec = Math.max(0, state.timerSec - 1);
          if (state.timerSec === 0) { clearInterval(timerHandle); timerRunning = false; }
          if (state.drawer === "combat") renderDrawer();
        }, 1000);
      }
      renderDrawer();
    });
    document.getElementById("btnTimerRst")?.addEventListener("click", () => {
      clearInterval(timerHandle); timerRunning = false; state.timerSec = 20; renderDrawer();
    });
    return;
  }

  if (state.drawer === "cues") {
    let html = "";
    let lastGroup = "";
    TIMELINE.forEach((c, idx) => {
      if (c.group !== lastGroup) {
        html += `<div class="cue-group-title">${esc(c.group)}</div>`;
        lastGroup = c.group;
      }
      html += `
        <button class="cue-btn ${idx === state.cueIndex && !state.blackout ? "active" : ""}" data-jump-cue="${idx}" type="button">
          <span><span class="cue-num">${String(idx + 1).padStart(2, "0")}</span>${esc(c.title)}</span>
          <span class="pill pill-muted">${c.kind === "op" ? "OP" : (c.kind === "blackout" ? "黒" : "画")}</span>
        </button>
      `;
    });
    body.innerHTML = html;
    body.querySelectorAll("[data-jump-cue]").forEach(b => {
      b.addEventListener("click", () => goToCue(parseInt(b.dataset.jumpCue, 10)));
    });
  }
}

function renderBgmBar(info) {
  document.getElementById("bgmTitle").textContent = `BGM: ${info.trackName}`;
  const map = { playing: "再生中", silent: "無音", missing: "音源未配置", blocked: "クリック有効化" };
  const badge = document.getElementById("bgmStatusBadge");
  badge.textContent = info.muted ? "ミュート" : (info.ducked ? "小声" : (map[info.status] || "待機"));
  document.getElementById("btnDuck").classList.toggle("on", !!info.ducked);
  document.getElementById("btnMute").classList.toggle("on", !!info.muted);
}

function renderAll() {
  renderStage();
  renderDrawer();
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
  state.cueIndex = Math.max(0, Math.min(TIMELINE.length - 1, state.cueIndex || 0));
  bgm.configure(DATA.bgmTracks, ASSETS.bgm);

  document.getElementById("btnOpenProjector").addEventListener("click", () => {
    window.open("/projector.html", "ruosuen_projector", "width=1280,height=720");
    if (bc) setTimeout(() => bc.postMessage({ type: "ping" }), 400);
  });
  document.getElementById("btnNext").addEventListener("click", () => goToCue(state.cueIndex + 1));
  document.getElementById("btnPrev").addEventListener("click", () => goToCue(state.cueIndex - 1));
  document.getElementById("btnBlackout").addEventListener("click", toggleBlackout);

  document.querySelectorAll(".dtab").forEach(b => {
    b.addEventListener("click", () => {
      state.drawer = b.dataset.drawer;
      saveState();
      renderDrawer();
    });
  });

  document.getElementById("bgmVolume").addEventListener("input", e => bgm.setVolume(e.target.value));
  document.getElementById("btnDuck").addEventListener("click", () => bgm.toggleDucking());
  document.getElementById("btnMute").addEventListener("click", () => bgm.toggleMute());

  document.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      if (state.cueIndex < TIMELINE.length - 1) goToCue(state.cueIndex + 1);
    } else if (e.key === "ArrowLeft") {
      if (state.cueIndex > 0) goToCue(state.cueIndex - 1);
    } else if (e.key === "b" || e.key === "B") {
      toggleBlackout();
    } else if (e.key === "d" || e.key === "D") {
      bgm.toggleDucking();
    } else if (e.key === "m" || e.key === "M") {
      bgm.toggleMute();
    }
  });

  if (bc) bc.postMessage({ type: "ping" });
  renderAll();
}

init();
