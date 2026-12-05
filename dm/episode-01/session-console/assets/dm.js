import { BgmEngine } from "/assets/audio.js";

const CHANNEL_NAME = "ruosuen-e01-projector";
const PROJ_STORAGE_KEY = "ruosuen_e01_projector_state_v1";
const DM_STORAGE_KEY = "ruosuen_e01_dm_state_v1";

let DATA = null;
let ASSETS = { stills: {}, bgm: {}, op3dLocalAvailable: false, op3dUrl: "/threejs-op-demo.html" };

const DEFAULT_STATE = () => ({
  view: "top", // "top" | sceneId
  subTab: {},  // { [sceneId]: "steps" | "scripts" | "qa" | "tool" }
  doneScenes: {},
  clockMin: 19 * 60 + 30,
  liveMediaId: "E01-OP-STAGE", // null = blackout
  opStep: 0,
  prevMediaId: "E01-ST-001",
  stripMode: "recommended",
  qaQuery: "",
  introChecks: { bell: false, tucker: false, map: false, towerContract: false },
  roadSec: "A",
  roadRoll: "",
  wolfMaxHp: 52,
  wolfHp: 52,
  wolfAc: 13,
  wolfRelentlessUsed: false,
  wolfReactionUsed: false,
  wolfRound: 1,
  lakeFlowers: 4,
  screeningMode: "A",
  epiChecks: { snowTalk: false, whaleAsked: false, cardGiven: false },
  rewards: { bell: 10, route: 20, colony: 40, whale: 50, extra: 0, gem: 40, advance: 0 }
});

let state = DEFAULT_STATE();
let timerSec = 20;
let timerRunning = false;
let timerHandle = null;
let resetArmed = false;
let resetArmTimer = null;
let projectorWin = null;
let projectorConnected = false;

const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

const bgm = new BgmEngine({
  crossfadeSec: 2.0,
  duckingGain: 0.25,
  onChange: renderBgmDock
});

// ===== PERSISTENCE =====
function saveState() {
  try {
    localStorage.setItem(DM_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem(DM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...DEFAULT_STATE(), ...parsed };
    }
  } catch (_) {}
}

// ===== HELPERS =====
function fmtClock(m) {
  const hh = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  return String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
}

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getScene(id) {
  return DATA.scenes.find(s => s.id === id) || null;
}

function getMedia(id) {
  return DATA.mediaItems.find(m => m.id === id) || null;
}

function getMediaSrc(item) {
  if (!item) return null;
  if (item.type === "image") {
    return ASSETS.stills[item.file] || null;
  }
  if (item.type === "webapp") {
    if (item.opMode === "stage") {
      return ASSETS.openingStageUrl || item.url || item.fallbackUrl;
    }
    return ASSETS.op3dUrl || item.fallbackUrl;
  }
  return null;
}

function getActiveSubTab(sc) {
  if (state.subTab[sc.id]) return state.subTab[sc.id];
  // Real-time scenes open directly to their live board
  if (["road", "cave", "whale"].includes(sc.id)) return "tool";
  return "steps";
}

// ===== PROJECTOR SYNC =====
function broadcastProjector(payload) {
  try {
    localStorage.setItem(PROJ_STORAGE_KEY, JSON.stringify(payload));
  } catch (_) {}
  if (bc) bc.postMessage({ type: "set-state", payload });
}

function sendOpCommand(payload) {
  if (bc) bc.postMessage({ type: "op-command", payload });
  if (payload.command === "start") {
    bgm.transitionTo("m06");
    showToast("OP開始 ▶ 暗転モノローグ（BGM: モグラの寝床へ切替）");
  } else if (payload.command === "step") {
    const labels = ["タイトル", "暗転モノローグ", "相席4人", "掲示板タッカー", "ベル乱入!", "掛け合い", "接近・依頼"];
    showToast(`OP進行: ${labels[payload.step] || payload.step}`);
  } else if (payload.command === "pc") {
    showToast(`OPスポットライト: PC ${payload.pcIndex + 1}`);
  } else if (payload.command === "speaker") {
    showToast(`OP発言フォーカス: ${payload.speaker === "tucker" ? "タッカー" : "ベル"}`);
  } else if (payload.command === "next") {
    showToast("OP: 次のステップへ");
  } else if (payload.command === "reset") {
    showToast("OP演出を最初へリセット");
  } else if (typeof payload.shotIndex === "number") {
    showToast(`OP演出: Shot ${payload.shotIndex + 1}`);
  }
}

function setProjectorMedia(mediaId) {
  if (mediaId !== state.liveMediaId) {
    state.prevMediaId = state.liveMediaId;
    state.liveMediaId = mediaId;
  }

  if (mediaId === null) {
    broadcastProjector({ mode: "blackout" });
    bgm.transitionTo("silent");
    showToast("黒画面 [B]（BGM 自動フェードアウト）");
  } else {
    const item = getMedia(mediaId);
    const src = getMediaSrc(item);
    if (!item || !src) {
      showToast("未配置の素材です（口頭描写で進行してください）");
      return;
    }
    if (item.type === "image") {
      broadcastProjector({ mode: "image", src });
    } else if (item.type === "webapp") {
      broadcastProjector({ mode: "webapp", url: src });
    }
    if (item.bgm) {
      bgm.transitionTo(item.bgm);
    }
    showToast(`プロジェクター送出 → ${item.name}`);
  }

  saveState();
  renderDock();
}

function setConnBadge(connected) {
  projectorConnected = connected;
  const b = document.getElementById("projConnBadge");
  b.textContent = connected ? "接続中" : "未接続";
  b.className = "badge " + (connected ? "badge-safe" : "badge-muted");
}

if (bc) {
  bc.onmessage = (ev) => {
    const d = ev.data;
    if (!d) return;
    if (d.type === "projector-ready" || d.type === "pong") {
      setConnBadge(true);
      // Sync current state immediately to newly opened projector
      const item = getMedia(state.liveMediaId);
      if (state.liveMediaId === null) {
        broadcastProjector({ mode: "blackout" });
      } else if (item) {
        const src = getMediaSrc(item);
        if (src) {
          broadcastProjector(item.type === "webapp" ? { mode: "webapp", url: src } : { mode: "image", src });
        }
      }
    } else if (d.type === "op-event" && d.payload) {
      if (d.payload.event === "opening-started") {
        bgm.transitionTo("m06");
        showToast("プロジェクター側で『はじめから』選択 → BGM切替");
      }
      if (typeof d.payload.step === "number") {
        state.opStep = d.payload.step;
        renderDock();
      }
    }
  };
}

// ===== RENDER: LEFT SITEMAP =====
function renderSitemap() {
  const nav = document.getElementById("sitemap");
  nav.innerHTML = "";

  const topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.className = "nav-item" + (state.view === "top" ? " active" : "");
  topBtn.innerHTML = `
    <div class="nav-row-top"><span>🗺 全体フローチャート（TOP）</span></div>
    <div class="nav-branch">第一話 全体鳥瞰・分岐マップ</div>
  `;
  topBtn.addEventListener("click", () => {
    state.view = "top";
    saveState();
    renderAll();
  });
  nav.appendChild(topBtn);

  DATA.scenes.forEach(sc => {
    const done = !!state.doneScenes[sc.id];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-item" + (state.view === sc.id ? " active" : "");
    btn.innerHTML = `
      <div class="nav-row-top">
        <span>${esc(sc.num)}. ${esc(sc.short)}</span>
        <span class="nav-done">${done ? "✓" : ""}</span>
      </div>
      <div class="nav-branch">${esc(sc.branch)}</div>
    `;
    btn.addEventListener("click", () => {
      state.view = sc.id;
      state.qaQuery = "";
      saveState();
      renderAll();
    });
    nav.appendChild(btn);
  });
}

function renderClock() {
  document.getElementById("clockDisplay").textContent = fmtClock(state.clockMin);
}

// ===== RENDER: RIGHT MAIN FRAME =====
function renderMain() {
  const crumbs = document.getElementById("crumbs");
  const navBtns = document.getElementById("sceneNavBtns");
  const scroll = document.getElementById("mainScroll");

  if (state.view === "top") {
    crumbs.innerHTML = `<strong>全体フローチャート（TOP）</strong>`;
    navBtns.innerHTML = `<span class="badge badge-info">シーンをクリックして詳細へ</span>`;
    scroll.innerHTML = `
      <div class="card">
        <div class="card-title">第一話『ある年の瀬、ルオスエンにて』全体フローチャート</div>
        <div style="font-size:12.5px;color:var(--muted);">
          古のホームページ型：ここから各シーンへ潜り、シーン内では骨格（入口・出口・伏せる情報）を残したまま台本・想定問答・専用ボードを 1 クリックで開閉できます。左のナビやここを動かしてもプロジェクターは自動切替されません。
        </div>
      </div>
      <div class="flow-map">
        ${DATA.scenes.map(sc => `
          <div class="flow-card ${state.doneScenes[sc.id] ? "done" : ""}" data-jump-scene="${sc.id}">
            <div>
              <div style="font-weight:800;font-size:14px;">${esc(sc.title)}</div>
              <div style="font-size:12px;color:var(--muted);margin-top:2px;">入口：${esc(sc.entry)}</div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;">
              <span class="badge badge-accent">${esc(sc.branch)}</span>
              <span style="font-size:11px;color:var(--muted);">${esc(sc.timeEst)}</span>
            </div>
          </div>
        `).join("")}
      </div>
    `;
    scroll.querySelectorAll("[data-jump-scene]").forEach(el => {
      el.addEventListener("click", () => {
        state.view = el.dataset.jumpScene;
        saveState();
        renderAll();
      });
    });
    return;
  }

  const scIdx = DATA.scenes.findIndex(s => s.id === state.view);
  const sc = DATA.scenes[scIdx];
  const tab = getActiveSubTab(sc);

  crumbs.innerHTML = `
    <button class="crumb-link" id="crumbTop" type="button">全体図 (TOP)</button>
    <span class="crumb-sep">&gt;</span>
    <strong>${esc(sc.title)}</strong>
    ${state.doneScenes[sc.id] ? '<span class="badge badge-safe">完了</span>' : ""}
  `;
  document.getElementById("crumbTop").addEventListener("click", () => {
    state.view = "top";
    saveState();
    renderAll();
  });

  navBtns.innerHTML = `
    <button class="ghost" id="btnPrevSc" ${scIdx <= 0 ? "disabled" : ""} type="button">← 前</button>
    <button class="${state.doneScenes[sc.id] ? "ghost" : "safe"}" id="btnDoneSc" type="button">${state.doneScenes[sc.id] ? "完了を解除" : "シーン完了"}</button>
    <button class="ghost" id="btnNextSc" ${scIdx >= DATA.scenes.length - 1 ? "disabled" : ""} type="button">次 →</button>
  `;
  document.getElementById("btnPrevSc").addEventListener("click", () => {
    if (scIdx > 0) { state.view = DATA.scenes[scIdx - 1].id; saveState(); renderAll(); }
  });
  document.getElementById("btnNextSc").addEventListener("click", () => {
    if (scIdx < DATA.scenes.length - 1) { state.view = DATA.scenes[scIdx + 1].id; saveState(); renderAll(); }
  });
  document.getElementById("btnDoneSc").addEventListener("click", () => {
    state.doneScenes[sc.id] = !state.doneScenes[sc.id];
    saveState();
    renderSitemap();
    renderMain();
  });

  // Scene skeleton (always visible at top of right frame)
  const toolLabels = {
    intro: "導入チェック",
    home: "溜め→解放テスト",
    road: "D100 遭遇表 (54枠)",
    cave: "巨狼トラッカー (v0.2)",
    lake: "地底湖タイムライン",
    whale: "20秒タイマー＆VLC上映",
    epilogue: "ラウル開示＆30秒精算"
  };

  let bodyHtml = `
    <div class="spoiler-bar">
      <span class="badge badge-danger">伏せる</span>
      <span>${esc(sc.spoiler)}</span>
    </div>
    <div class="io-grid">
      <div class="io-box"><div class="io-lbl">入口（導入）</div>${esc(sc.entry)}</div>
      <div class="io-box"><div class="io-lbl">出口（次へ繋ぐ条件）</div>${esc(sc.exit)}</div>
    </div>
    <div class="drill-tabs">
      <button class="drill-tab ${tab === "steps" ? "active" : ""}" data-subtab="steps" type="button">📋 進行手順</button>
      <button class="drill-tab ${tab === "scripts" ? "active" : ""}" data-subtab="scripts" type="button">🎭 NPC・台本 (${sc.scripts.length})</button>
      <button class="drill-tab ${tab === "qa" ? "active" : ""}" data-subtab="qa" type="button">💬 想定問答 Q&amp;A (${sc.qa.length})</button>
      <button class="drill-tab ${tab === "tool" ? "active" : ""}" data-subtab="tool" type="button">🛠 ${esc(toolLabels[sc.liveTool] || "専用ツール")}</button>
    </div>
  `;

  if (tab === "steps") {
    bodyHtml += `
      <div class="card">
        <div class="card-title">
          <span>進行の骨格</span>
          <span class="badge badge-muted">${esc(sc.timeEst)}</span>
        </div>
        <ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:7px;">
          ${sc.steps.map(st => `<li>${esc(st)}</li>`).join("")}
        </ol>
      </div>
    `;
  } else if (tab === "scripts") {
    bodyHtml += sc.scripts.map(blk => `
      <div class="script-block">
        <div class="script-speaker">${esc(blk.speaker)}</div>
        ${blk.lines.map(l => `<div class="script-line">${esc(l)}</div>`).join("")}
      </div>
    `).join("");
  } else if (tab === "qa") {
    const q = state.qaQuery.trim().toLowerCase();
    const filtered = q
      ? sc.qa.filter(item => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q))
      : sc.qa;
    bodyHtml += `
      <div class="card">
        <input class="qa-search" id="qaSearchInput" type="search" placeholder="キーワードで絞り込み（例：報酬、地図院、塔、光、魔石、鯨）" value="${esc(state.qaQuery)}">
        ${filtered.length ? filtered.map(item => `
          <div class="qa-item">
            <div class="qa-q">Q. ${esc(item.q)}</div>
            <div class="qa-a">${esc(item.a)}</div>
          </div>
        `).join("") : `<div style="color:var(--muted);font-size:12.5px;">該当する想定問答はありません。</div>`}
      </div>
    `;
  } else if (tab === "tool") {
    bodyHtml += buildLiveTool(sc.liveTool);
  }

  scroll.innerHTML = bodyHtml;

  scroll.querySelectorAll("[data-subtab]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.subTab[sc.id] = btn.dataset.subtab;
      saveState();
      renderMain();
    });
  });

  const qaInput = document.getElementById("qaSearchInput");
  if (qaInput) {
    qaInput.addEventListener("input", () => {
      state.qaQuery = qaInput.value;
      renderMain();
      const el = document.getElementById("qaSearchInput");
      if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
    });
  }

  bindLiveToolEvents(sc.liveTool);
}

// ===== LIVE TOOLS =====
function buildLiveTool(kind) {
  if (kind === "intro") {
    const items = [
      ["bell", "ベルの依頼提示（空雪花：十分10GP／少量5GP・自腹・同行なし）"],
      ["tucker", "タッカーの独立買付提示（経路10/20GP・群生20/40GP・珍しい話も買う）"],
      ["map", "物理携行図の三問（R3 → R65 → S34の短い横道・帰路）を確認"],
      ["towerContract", "【任意】伽藍の塔へ寄った：標本閲覧・帰還後報告の後払い契約を記帳"]
    ];
    return `
      <div class="card">
        <div class="card-title">導入チェックリスト（出発前確認）</div>
        ${items.map(([k, lbl]) => `
          <label class="check-item ${state.introChecks[k] ? "checked" : ""}">
            <input type="checkbox" data-intro-check="${k}" ${state.introChecks[k] ? "checked" : ""}>
            <span>${esc(lbl)}</span>
          </label>
        `).join("")}
      </div>
    `;
  }

  if (kind === "home") {
    return `
      <div class="card">
        <div class="card-title">桜井流「ギュッ（溜め）→ パッ（解放）」ワンクリック演出</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <button data-quick-media="E01-ST-003" type="button">① 003 HOME降下（溜め）</button>
          <span style="color:var(--muted);">→ 数秒置いて →</span>
          <button class="primary" data-quick-media="E01-ST-023" type="button">② 023 ファーストライト大空洞（解放！）</button>
          <button data-quick-media="E01-ST-004" type="button">③ 004 NODE:GATE</button>
        </div>
      </div>
    `;
  }

  if (kind === "road") {
    const list = DATA.encounters[state.roadSec] || [];
    const rollNum = parseInt(state.roadRoll, 10);
    const hit = (!isNaN(rollNum) && rollNum >= 1 && rollNum <= 100)
      ? list.find(e => rollNum >= e.lo && rollNum <= e.hi)
      : null;

    return `
      <div class="card">
        <div class="card-title">
          <span>街道 D100 遭遇表（v0.5・全54枠）</span>
          <span class="badge badge-info">物理ダイスの出目を入力</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <div class="seg-tabs">
            <button class="${state.roadSec === "A" ? "active" : ""}" data-road-sec="A" type="button">A: R3大街道 (19)</button>
            <button class="${state.roadSec === "B" ? "active" : ""}" data-road-sec="B" type="button">B: R65前半 (18)</button>
            <button class="${state.roadSec === "C" ? "active" : ""}" data-road-sec="C" type="button">C: R65外縁 (17)</button>
          </div>
          <input class="d100-input" id="d100Input" type="number" min="1" max="100" placeholder="1-100" value="${esc(state.roadRoll)}">
          <button id="btnRollD100" type="button">予備抽選</button>
          ${hit ? `<button class="safe" id="btnAddEncTime" type="button">作中時計 +${hit.mins}分 反映</button>` : ""}
        </div>
        ${hit ? `
          <div class="d100-result">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
              <span class="badge badge-accent">${state.roadSec} ${esc(hit.range)}</span>
              <span class="badge badge-muted">${esc(hit.kind)}</span>
              <strong>${esc(hit.title)}</strong>
            </div>
            <div style="margin-bottom:6px;">${esc(hit.read)}</div>
            <div style="font-size:12.5px;color:#cbd5e1;border-top:1px solid var(--border);padding-top:6px;"><strong>裁定：</strong>${esc(hit.ruling)}</div>
          </div>
        ` : `<div style="font-size:12px;color:var(--muted);margin-top:6px;">PLが振った物理D100の出目（1〜100）を入力するか、一覧をクリックしてください。</div>`}
        <div class="d100-list">
          ${list.map(e => `
            <div class="d100-row ${hit === e ? "hit" : ""}" data-pick-roll="${e.lo}">
              <span style="font-family:monospace;font-weight:800;color:var(--accent);min-width:48px;">${esc(e.range)}</span>
              <span class="badge badge-muted" style="font-size:10px;">${esc(e.kind)}</span>
              <span style="font-weight:700;">${esc(e.title)}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  if (kind === "cave") {
    const pct = Math.max(0, Math.min(100, Math.round((state.wolfHp / state.wolfMaxHp) * 100)));
    const bloodied = state.wolfHp <= Math.floor(state.wolfMaxHp / 2) && state.wolfHp > 1;
    const fleeing = state.wolfRelentlessUsed;
    return `
      <div class="card">
        <div class="card-title">
          <span>巨狼 1体専用トラッカー（v0.2・物理マップ併用）</span>
          <span class="badge badge-muted">Round ${state.wolfRound}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="badge ${fleeing ? "badge-accent" : "badge-muted"}" style="font-size:13px;padding:4px 10px;">AC ${state.wolfAc}${fleeing ? " (↑16)" : ""}</span>
            <span class="badge badge-muted" style="font-size:12px;padding:4px 9px;">移動 60ft / 噛みつき +5 (2d6+3)</span>
            <span class="badge ${fleeing ? "badge-safe" : "badge-muted"}" style="font-size:12px;padding:4px 9px;">魔石(40GP): ${fleeing ? "床にドロップ済" : "胃の中"}</span>
          </div>
          <div style="display:flex;gap:6px;">
            <button id="btnWolfRea" class="${state.wolfReactionUsed ? "ghost" : "primary"}" type="button">
              リアクション《荒ぶる足取り》${fleeing ? "30ft" : "15ft"}: ${state.wolfReactionUsed ? "使用済" : "未使用"}
            </button>
            <button id="btnWolfNextR" type="button">次ラウンド</button>
          </div>
        </div>

        <div class="hp-bar-outer">
          <div class="hp-bar-inner" style="width:${pct}%"></div>
          <div class="hp-bar-mid" title="50% 重傷サイン"></div>
          <div class="hp-bar-text">HP ${state.wolfHp} / ${state.wolfMaxHp} ${bloodied ? "（重傷・咽せ激化）" : ""} ${fleeing ? "（逃走フェーズ）" : ""}</div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <button data-wolf-dmg="1" type="button">-1</button>
          <button data-wolf-dmg="5" type="button">-5</button>
          <button data-wolf-dmg="10" type="button">-10</button>
          <button data-wolf-dmg="15" type="button">-15</button>
          <button data-wolf-dmg="-5" type="button">+5 回復</button>
          <span style="margin-left:auto;font-size:11.5px;color:var(--muted);">最大HP調整(45-52):</span>
          <input id="wolfMaxHpInput" type="number" min="30" max="80" value="${state.wolfMaxHp}" style="width:58px;padding:4px;border-radius:5px;border:1px solid var(--border);background:var(--bg);color:var(--text);text-align:center;">
          <button class="ghost" id="btnWolfReset" type="button">リセット</button>
        </div>

        ${bloodied ? `<div class="alert-box"><strong>⚠ HP50%以下・重傷サイン：</strong>咽せが激しくなり、腹に一撃入るたび苦しそうに喉を鳴らす描写を入れる！</div>` : ""}
        ${fleeing ? `<div class="alert-box flee"><strong>✨ 《不屈の吐き出し》発動済み（HP1・AC13→16・40GP魔石ドロップ）：</strong>戦意喪失！リアクション残存なら即30ft後退。逃走中は機会攻撃すべて不利、早足(120ft)は瓦礫無視で北東裂け目へ逃走。</div>` : ""}

        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);font-size:12px;color:var(--muted);">
          <strong>回避3ルート＋特殊解：</strong>①隠密すり抜け（グループ〈隠密〉DC12） ／ ②干し肉で北へ釣る（〈隠密〉DC10） ／ ③威嚇・火・音（〈威圧〉DC14→工夫でDC12/有利・〈動物使い〉DC13） ／ ★特殊解：対話＋〈動物使い〉DC13＋〈医術〉DC13で戦わず魔石40GP
        </div>
      </div>
    `;
  }

  if (kind === "lake") {
    const milestones = [
      { min: 20 * 60 + 30, label: "20:30 (A)", text: "Aの一輪に光が届く" },
      { min: 20 * 60 + 35, label: "20:35 (S)", text: "標準到着・入口からは白花が目立たない" },
      { min: 20 * 60 + 47, label: "20:47 (B)", text: "Bの株が自然開花（探索・会話中の変化）" },
      { min: 20 * 60 + 53, label: "20:53 (C)", text: "Cの若齢群が順に照射され開花・採集可能" },
      { min: 21 * 60 + 0,  label: "21:00 (W)", text: "年渡の鯨の異変（→ シーン06へ）" }
    ];
    return `
      <div class="card">
        <div class="card-title">
          <span>地底湖 開花タイムライン（左下の作中時計と連動）</span>
          <span class="badge badge-info">現在 ${fmtClock(state.clockMin)}</span>
        </div>
        ${milestones.map(m => {
          const reached = state.clockMin >= m.min;
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 9px;margin-bottom:5px;border-radius:6px;background:${reached ? "var(--safe-dim)" : "var(--card)"};border:1px solid ${reached ? "rgba(34,197,94,0.5)" : "var(--border)"};font-size:12.5px;">
              <span><strong>${m.label}</strong> — ${m.text}</span>
              <span class="badge ${reached ? "badge-safe" : "badge-muted"}">${reached ? "到達" : "未到達"}</span>
            </div>
          `;
        }).join("")}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid var(--border);">
          <span>採集した若齢生花の記録（終幕のカード配布目安に連動）：</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <button data-flower-delta="-1" type="button">−</button>
            <strong style="min-width:46px;text-align:center;">${state.lakeFlowers} 輪</strong>
            <button data-flower-delta="1" type="button">＋</button>
          </div>
        </div>
      </div>
    `;
  }

  if (kind === "whale") {
    const modes = [
      { id: "A", title: "A: 今日直接", cond: "遊泳・開花・退場が成立し観察可能", line: "「鯨はそのまま月光の方へ向かっていきます」" },
      { id: "B", title: "B: 今日俯瞰", cond: "現象は成立、PCは退避・視界外", line: "「ここからは皆さんの視点を離れ、湖で起きた光景です」" },
      { id: "C", title: "C: 過去の体験", cond: "今日不成立／相違、ラウルに会える", line: "「昔、仲間とあの湖で不思議な光景を見たんだ」" },
      { id: "D", title: "D: 卓外の過去", cond: "C相当だが面会なし／帰還不能", line: "「今日とは別に、かつての湖の光景をお見せします」" }
    ];
    return `
      <div class="card">
        <div class="card-title">
          <span>20秒一斉意思決定タイマー（質問時即停止・時間切れ罰なし・1度だけ）</span>
          <button class="danger" id="btnPrepVlc" type="button">黒画面にしてVLC上映準備 [B]</button>
        </div>
        <div class="timer-box">
          <div>
            <div class="timer-num ${timerSec === 0 ? "done" : ""}">${timerSec}s</div>
            <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">${timerSec === 0 ? "時間切れ（罰なし・簡単な意思を本人確認）" : (timerRunning ? "カウント中…質問が出たら即一時停止" : "待機中")}</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="primary" id="btnTimerToggle" type="button">${timerRunning ? "一時停止" : "20秒スタート"}</button>
            <button id="btnTimerReset" type="button">リセット</button>
          </div>
        </div>

        <div style="margin-top:10px;">
          <div class="card-title">地点別 距離早見（即応開始 → V通過最短）</div>
          <table class="table-mini">
            <tr><th>地点</th><th>V</th><th>A</th><th>B</th><th>C</th><th>P0</th><th>E(退路)</th></tr>
            <tr><td>即応時</td><td><strong>56ft</strong></td><td>144ft</td><td>183ft</td><td>198ft</td><td>195ft</td><td>151ft</td></tr>
            <tr><td>最短</td><td><strong>22ft</strong></td><td>100ft</td><td>148ft</td><td>165ft</td><td>176ft</td><td>75ft</td></tr>
          </table>
        </div>

        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);">
          <div class="card-title">上映接続 A〜D 選択（接続台詞 → 外部VLCで70.5秒再生）</div>
          <div class="scr-grid">
            ${modes.map(m => `
              <button class="scr-card ${state.screeningMode === m.id ? "selected" : ""}" data-scr-mode="${m.id}" type="button">
                <div style="font-weight:800;font-size:12.5px;">${m.title}</div>
                <div style="font-size:11px;color:var(--muted);">${m.cond}</div>
                <div style="font-size:12px;color:#dbeafe;margin-top:4px;font-style:italic;">${m.line}</div>
              </button>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }

  if (kind === "epilogue") {
    const r = state.rewards;
    const total = r.bell + r.route + r.colony + r.whale + r.extra + r.gem - r.advance;
    const perPc = (total / 4).toFixed(2).replace(/\.00$/, "");
    const cardGuide = state.lakeFlowers >= 7
      ? "余剰4輪以上想定：4人に各1輪付き実物カード"
      : (state.lakeFlowers >= 4 ? "余剰1〜3輪想定：花付きカード＋花の絵の紙カード" : "余剰0想定：依頼用花を削らず紙カードのみ");

    return `
      <div class="card">
        <div class="card-title">ラウル会話開示 ＆ カード配布チェック（採集記録: ${state.lakeFlowers}輪）</div>
        <div style="font-size:12px;color:var(--accent);margin-bottom:6px;">配布目安：${cardGuide}</div>
        <label class="check-item ${state.epiChecks.snowTalk ? "checked" : ""}">
          <input type="checkbox" data-epi-check="snowTalk" ${state.epiChecks.snowTalk ? "checked" : ""}>
          <span>① 自発的に語るのは「花吹雪」まで。PCの反応を待つ（鯨を先出ししない）</span>
        </label>
        <label class="check-item ${state.epiChecks.whaleAsked ? "checked" : ""}">
          <input type="checkbox" data-epi-check="whaleAsked" ${state.epiChecks.whaleAsked ? "checked" : ""}>
          <span>② PCから鯨の話題が出た → 年渡の鯨と「翌年の幸運」伝承を語る</span>
        </label>
        <label class="check-item ${state.epiChecks.cardGiven ? "checked" : ""}">
          <input type="checkbox" data-epi-check="cardGiven" ${state.epiChecks.cardGiven ? "checked" : ""}>
          <span>③ 実物カード手渡し → 読む数秒を確保 →「よいお年を」で終幕</span>
        </label>
      </div>

      <div class="card">
        <div class="card-title">終幕後 30秒事務精算（パーティー全体 GP）</div>
        <div class="reward-row">
          <span>ベルの空雪花</span>
          <div class="seg-tabs">
            ${[0, 5, 10].map(v => `<button class="${r.bell === v ? "active" : ""}" data-rew="bell" data-val="${v}" type="button">${v} GP</button>`).join("")}
          </div>
        </div>
        <div class="reward-row">
          <span>タッカー：経路情報</span>
          <div class="seg-tabs">
            ${[0, 10, 20].map(v => `<button class="${r.route === v ? "active" : ""}" data-rew="route" data-val="${v}" type="button">${v} GP</button>`).join("")}
          </div>
        </div>
        <div class="reward-row">
          <span>タッカー：群生地情報</span>
          <div class="seg-tabs">
            ${[0, 20, 40].map(v => `<button class="${r.colony === v ? "active" : ""}" data-rew="colony" data-val="${v}" type="button">${v} GP</button>`).join("")}
          </div>
        </div>
        <div class="reward-row">
          <span>タッカー：鯨の目撃（直接観察のみ）</span>
          <div class="seg-tabs">
            ${[0, 50, 100].map(v => `<button class="${r.whale === v ? "active" : ""}" data-rew="whale" data-val="${v}" type="button">${v} GP</button>`).join("")}
          </div>
        </div>
        <div class="reward-row">
          <span>洞窟の小粒魔石（買付目安）</span>
          <div class="seg-tabs">
            ${[0, 40].map(v => `<button class="${r.gem === v ? "active" : ""}" data-rew="gem" data-val="${v}" type="button">${v === 0 ? "なし" : "40 GP"}</button>`).join("")}
          </div>
        </div>
        <div class="reward-row">
          <span>その他有用情報（0〜10GP）／ ベル前渡し控除</span>
          <div style="display:flex;gap:8px;align-items:center;font-size:12px;">
            <label>他+<input id="rewExtra" type="number" min="0" max="10" value="${r.extra}" style="width:48px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:4px;padding:2px 4px;"></label>
            <label>前渡-<input id="rewAdvance" type="number" min="0" max="10" value="${r.advance}" style="width:48px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:4px;padding:2px 4px;"></label>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;background:var(--card);border:1px solid var(--accent);border-radius:8px;padding:10px 14px;margin-top:10px;">
          <div>
            <div style="font-size:11px;color:var(--muted);">精算合計（4人分）</div>
            <div style="font-size:24px;font-weight:900;color:var(--accent);">${total} GP</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;color:var(--muted);">4人均等参考額</div>
            <div style="font-size:18px;font-weight:800;color:var(--info);">${perPc} GP / 人</div>
          </div>
        </div>
      </div>
    `;
  }
  return "";
}

function bindLiveToolEvents(kind) {
  document.querySelectorAll("[data-intro-check]").forEach(el => {
    el.addEventListener("change", () => {
      state.introChecks[el.dataset.introCheck] = el.checked;
      saveState(); renderMain();
    });
  });
  document.querySelectorAll("[data-quick-media]").forEach(el => {
    el.addEventListener("click", () => setProjectorMedia(el.dataset.quickMedia));
  });
  // Road
  document.querySelectorAll("[data-road-sec]").forEach(el => {
    el.addEventListener("click", () => {
      state.roadSec = el.dataset.roadSec; state.roadRoll = ""; saveState(); renderMain();
    });
  });
  const d100Input = document.getElementById("d100Input");
  if (d100Input) {
    d100Input.addEventListener("input", () => {
      state.roadRoll = d100Input.value; saveState(); renderMain();
      const el = document.getElementById("d100Input");
      if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
    });
  }
  const btnRoll = document.getElementById("btnRollD100");
  if (btnRoll) {
    btnRoll.addEventListener("click", () => {
      state.roadRoll = String(Math.floor(Math.random() * 100) + 1);
      saveState(); renderMain();
    });
  }
  document.querySelectorAll("[data-pick-roll]").forEach(el => {
    el.addEventListener("click", () => {
      state.roadRoll = el.dataset.pickRoll; saveState(); renderMain();
    });
  });
  const btnAddTime = document.getElementById("btnAddEncTime");
  if (btnAddTime) {
    btnAddTime.addEventListener("click", () => {
      const list = DATA.encounters[state.roadSec] || [];
      const rollNum = parseInt(state.roadRoll, 10);
      const hit = list.find(e => rollNum >= e.lo && rollNum <= e.hi);
      if (hit) {
        state.clockMin += hit.mins;
        saveState(); renderClock();
        showToast(`作中時計を +${hit.mins}分 進めました（${fmtClock(state.clockMin)}）`);
      }
    });
  }
  // Wolf
  document.querySelectorAll("[data-wolf-dmg]").forEach(el => {
    el.addEventListener("click", () => {
      const dmg = parseInt(el.dataset.wolfDmg, 10);
      const next = state.wolfHp - dmg;
      if (next <= 0 && !state.wolfRelentlessUsed) {
        state.wolfHp = 1;
        state.wolfAc = DATA.wolfDefaults.fleeAc;
        state.wolfRelentlessUsed = true;
        showToast("《不屈の吐き出し》発動！ HP1・AC16・魔石40GPドロップ");
      } else {
        state.wolfHp = Math.max(0, Math.min(state.wolfMaxHp, next));
      }
      saveState(); renderMain();
    });
  });
  const wolfMaxInput = document.getElementById("wolfMaxHpInput");
  if (wolfMaxInput) {
    wolfMaxInput.addEventListener("change", () => {
      const v = Math.max(30, Math.min(80, parseInt(wolfMaxInput.value, 10) || 52));
      state.wolfMaxHp = v;
      if (state.wolfHp > v) state.wolfHp = v;
      saveState(); renderMain();
    });
  }
  const btnWolfRea = document.getElementById("btnWolfRea");
  if (btnWolfRea) {
    btnWolfRea.addEventListener("click", () => {
      state.wolfReactionUsed = !state.wolfReactionUsed; saveState(); renderMain();
    });
  }
  const btnWolfNextR = document.getElementById("btnWolfNextR");
  if (btnWolfNextR) {
    btnWolfNextR.addEventListener("click", () => {
      state.wolfRound += 1; state.wolfReactionUsed = false; saveState(); renderMain();
    });
  }
  const btnWolfReset = document.getElementById("btnWolfReset");
  if (btnWolfReset) {
    btnWolfReset.addEventListener("click", () => {
      state.wolfHp = state.wolfMaxHp;
      state.wolfAc = DATA.wolfDefaults.baseAc;
      state.wolfRelentlessUsed = false;
      state.wolfReactionUsed = false;
      state.wolfRound = 1;
      saveState(); renderMain();
    });
  }
  // Lake
  document.querySelectorAll("[data-flower-delta]").forEach(el => {
    el.addEventListener("click", () => {
      state.lakeFlowers = Math.max(0, state.lakeFlowers + parseInt(el.dataset.flowerDelta, 10));
      saveState(); renderMain();
    });
  });
  // Whale
  const btnTimerToggle = document.getElementById("btnTimerToggle");
  if (btnTimerToggle) {
    btnTimerToggle.addEventListener("click", () => {
      if (timerRunning) {
        clearInterval(timerHandle); timerRunning = false;
      } else {
        if (timerSec === 0) timerSec = 20;
        timerRunning = true;
        timerHandle = setInterval(() => {
          timerSec = Math.max(0, timerSec - 1);
          if (timerSec === 0) { clearInterval(timerHandle); timerRunning = false; }
          if (state.view === "whale") renderMain();
        }, 1000);
      }
      renderMain();
    });
  }
  const btnTimerReset = document.getElementById("btnTimerReset");
  if (btnTimerReset) {
    btnTimerReset.addEventListener("click", () => {
      clearInterval(timerHandle); timerRunning = false; timerSec = 20; renderMain();
    });
  }
  document.querySelectorAll("[data-scr-mode]").forEach(el => {
    el.addEventListener("click", () => {
      state.screeningMode = el.dataset.scrMode; saveState(); renderMain();
    });
  });
  const btnPrepVlc = document.getElementById("btnPrepVlc");
  if (btnPrepVlc) {
    btnPrepVlc.addEventListener("click", () => {
      setProjectorMedia(null);
      showToast("黒画面＆BGMフェードアウト完了 → 外部VLCで上映してください");
    });
  }
  // Epilogue
  document.querySelectorAll("[data-epi-check]").forEach(el => {
    el.addEventListener("change", () => {
      state.epiChecks[el.dataset.epiCheck] = el.checked; saveState(); renderMain();
    });
  });
  document.querySelectorAll("[data-rew]").forEach(el => {
    el.addEventListener("click", () => {
      state.rewards[el.dataset.rew] = parseInt(el.dataset.val, 10); saveState(); renderMain();
    });
  });
  const rewExtra = document.getElementById("rewExtra");
  if (rewExtra) {
    rewExtra.addEventListener("input", () => {
      state.rewards.extra = Math.max(0, Math.min(10, parseInt(rewExtra.value, 10) || 0));
      saveState(); renderMain();
    });
  }
  const rewAdv = document.getElementById("rewAdvance");
  if (rewAdv) {
    rewAdv.addEventListener("input", () => {
      state.rewards.advance = Math.max(0, Math.min(10, parseInt(rewAdv.value, 10) || 0));
      saveState(); renderMain();
    });
  }
}

// ===== RENDER: BOTTOM DOCK (PROJECTOR + AUTO BGM) =====
function getStripItems() {
  if (state.stripMode === "all" || state.view === "top") {
    return DATA.mediaItems;
  }
  const sc = getScene(state.view);
  if (!sc) return DATA.mediaItems;
  return sc.recMedia.map(id => getMedia(id)).filter(Boolean);
}

function renderDock() {
  const mini = document.getElementById("onairMini");
  const tag = document.getElementById("onairMiniTag");
  const img = document.getElementById("onairMiniImg");
  const label = document.getElementById("onairMiniLabel");
  const opMount = document.getElementById("opRemoteMount");

  if (state.liveMediaId === null) {
    mini.classList.add("blackout");
    tag.textContent = "BLACKOUT";
    img.style.display = "none";
    label.textContent = "黒画面（待機 / VLC用）";
    opMount.innerHTML = "";
  } else {
    const item = getMedia(state.liveMediaId);
    const src = getMediaSrc(item);
    mini.classList.remove("blackout");
    tag.textContent = item && item.type === "webapp" ? "3D ON AIR" : "ON AIR";
    label.textContent = item ? item.name : state.liveMediaId;
    if (item && item.type === "image" && src) {
      img.src = src;
      img.style.display = "block";
    } else {
      img.style.display = "none";
    }
    if (item && item.type === "webapp" && item.opMode === "stage") {
      const st = state.opStep || 0;
      const cls = (n) => st === n ? ' class="primary"' : "";
      opMount.innerHTML = `
        <span class="op-remote" style="flex-wrap:wrap;gap:3px;">
          <span style="font-size:10px;color:var(--accent);font-weight:800;">OP進行:</span>
          <button${cls(0)} data-op-step="0" type="button">タイトル</button>
          <button${cls(1)} data-op-start="1" type="button">▶はじめから</button>
          <button${cls(2)} data-op-step="2" type="button">相席4人</button>
          <button data-op-pc="0" type="button" title="オリバ">PC1</button>
          <button data-op-pc="1" type="button" title="地図屋">PC2</button>
          <button data-op-pc="2" type="button" title="旅人1">PC3</button>
          <button data-op-pc="3" type="button" title="旅人2">PC4</button>
          <button${cls(3)} data-op-step="3" type="button">掲示板</button>
          <button${cls(4)} data-op-step="4" type="button">ベル乱入!</button>
          <button${cls(5)} data-op-spk="tucker" type="button">会話:T</button>
          <button${cls(5)} data-op-spk="bell" type="button">会話:B</button>
          <button${cls(6)} data-op-step="6" type="button">接近・依頼</button>
          <button data-op-next="1" type="button" title="次のステップへ [Space]">次へ</button>
        </span>
      `;
      opMount.querySelector("[data-op-start]")?.addEventListener("click", () => sendOpCommand({ command: "start" }));
      opMount.querySelectorAll("[data-op-step]").forEach(b => {
        b.addEventListener("click", () => sendOpCommand({ command: "step", step: parseInt(b.dataset.opStep, 10) }));
      });
      opMount.querySelectorAll("[data-op-pc]").forEach(b => {
        b.addEventListener("click", () => sendOpCommand({ command: "pc", pcIndex: parseInt(b.dataset.opPc, 10) }));
      });
      opMount.querySelectorAll("[data-op-spk]").forEach(b => {
        b.addEventListener("click", () => sendOpCommand({ command: "speaker", speaker: b.dataset.opSpk }));
      });
      opMount.querySelector("[data-op-next]")?.addEventListener("click", () => sendOpCommand({ command: "next" }));
    } else if (item && item.type === "webapp" && item.shots) {
      opMount.innerHTML = `
        <span class="op-remote">
          <span style="font-size:10px;color:var(--accent);font-weight:800;">OP操作:</span>
          ${item.shots.map((s, idx) => `<button data-op-shot="${idx}" type="button">Shot ${idx + 1}</button>`).join("")}
          <button data-op-reset="1" type="button">最初へ</button>
        </span>
      `;
      opMount.querySelectorAll("[data-op-shot]").forEach(b => {
        b.addEventListener("click", () => sendOpCommand({ command: "shot", shotIndex: parseInt(b.dataset.opShot, 10) }));
      });
      const rbtn = opMount.querySelector("[data-op-reset]");
      if (rbtn) rbtn.addEventListener("click", () => sendOpCommand({ command: "reset" }));
    } else {
      opMount.innerHTML = "";
    }
  }

  const strip = document.getElementById("dockStrip");
  const items = getStripItems();
  strip.innerHTML = "";
  items.forEach((item, idx) => {
    const src = getMediaSrc(item);
    const isLive = state.liveMediaId === item.id;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "strip-card" + (isLive ? " live" : "");
    btn.disabled = !src;
    const hotkey = state.stripMode === "recommended" && state.view !== "top" && src && idx < 4 ? `<span class="strip-key">${idx + 1}</span>` : "";
    const thumbInner = item.type === "webapp"
      ? `<span style="color:var(--accent);font-weight:800;">${item.opMode === "stage" ? "OP STAGE" : "3D OP"}</span>${hotkey}`
      : (src ? `<img src="${src}" alt="${esc(item.name)}">${hotkey}` : `<span>未生成</span>`);
    btn.innerHTML = `
      <div class="strip-thumb">${thumbInner}</div>
      <div>
        <div class="strip-title">${esc(item.name)}</div>
        <div class="strip-sub">${esc(item.note)}</div>
      </div>
    `;
    if (src) btn.addEventListener("click", () => setProjectorMedia(item.id));
    strip.appendChild(btn);
  });
}

function renderBgmDock(info) {
  const titleEl = document.getElementById("bgmTitle");
  const statusEl = document.getElementById("bgmStatusBadge");
  const btnDuck = document.getElementById("btnDuck");
  const btnMute = document.getElementById("btnMute");

  titleEl.textContent = info.trackName;
  const statusMap = {
    playing: "再生中",
    silent: "無音",
    missing: "音源未配置",
    blocked: "クリックで有効化"
  };
  statusEl.textContent = info.muted ? "ミュート" : (info.ducked ? "小声中" : (statusMap[info.status] || "待機"));
  btnDuck.classList.toggle("on", !!info.ducked);
  btnMute.classList.toggle("on", !!info.muted);
}

function renderAll() {
  renderSitemap();
  renderClock();
  renderMain();
  renderDock();
}

// ===== BOOTSTRAP =====
async function init() {
  loadState();
  const [dataRes, assetsRes] = await Promise.all([
    fetch("/data/episode01-data.json"),
    fetch("/api/assets")
  ]);
  DATA = await dataRes.json();
  ASSETS = await assetsRes.json();
  bgm.configure(DATA.bgmTracks, ASSETS.bgm);

  // Wire global controls
  document.getElementById("btnOpenProjector").addEventListener("click", () => {
    projectorWin = window.open("/projector.html", "ruosuen_projector", "width=1280,height=720");
    if (bc) setTimeout(() => bc.postMessage({ type: "ping" }), 400);
  });

  document.getElementById("btnBlackout").addEventListener("click", () => setProjectorMedia(null));
  document.getElementById("btnUndoProj").addEventListener("click", () => setProjectorMedia(state.prevMediaId));

  document.querySelectorAll("[data-strip-mode]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.stripMode = btn.dataset.stripMode;
      document.querySelectorAll("[data-strip-mode]").forEach(b => b.classList.toggle("active", b === btn));
      renderDock();
    });
  });

  document.querySelectorAll("[data-clock-add]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.clockMin += parseInt(btn.dataset.clockAdd, 10);
      saveState(); renderClock();
      if (state.view === "lake") renderMain();
    });
  });
  document.querySelectorAll("[data-clock-set]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.clockMin = parseInt(btn.dataset.clockSet, 10);
      saveState(); renderClock();
      if (state.view === "lake") renderMain();
      showToast(`作中時計を ${fmtClock(state.clockMin)} に設定`);
    });
  });

  document.getElementById("btnResetSession").addEventListener("click", () => {
    if (!resetArmed) {
      resetArmed = true;
      showToast("もう一度押すと進行状態を初期化します（3秒以内）");
      clearTimeout(resetArmTimer);
      resetArmTimer = setTimeout(() => { resetArmed = false; }, 3000);
      return;
    }
    resetArmed = false;
    state = DEFAULT_STATE();
    saveState();
    renderAll();
    showToast("セッション状態を初期化しました");
  });

  document.getElementById("bgmVolume").addEventListener("input", (e) => bgm.setVolume(e.target.value));
  document.getElementById("btnDuck").addEventListener("click", () => bgm.toggleDucking());
  document.getElementById("btnMute").addEventListener("click", () => bgm.toggleMute());

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === " " && state.liveMediaId === "E01-OP-STAGE") {
      e.preventDefault();
      sendOpCommand({ command: "next" });
      return;
    }
    if (e.key === "b" || e.key === "B") setProjectorMedia(null);
    else if (e.key === "z" || e.key === "Z") setProjectorMedia(state.prevMediaId);
    else if (e.key === "d" || e.key === "D") bgm.toggleDucking();
    else if (e.key === "m" || e.key === "M") bgm.toggleMute();
    else if (e.key === "[") {
      const idx = DATA.scenes.findIndex(s => s.id === state.view);
      if (idx > 0) { state.view = DATA.scenes[idx - 1].id; saveState(); renderAll(); }
    } else if (e.key === "]") {
      const idx = DATA.scenes.findIndex(s => s.id === state.view);
      if (idx >= 0 && idx < DATA.scenes.length - 1) { state.view = DATA.scenes[idx + 1].id; saveState(); renderAll(); }
    } else if (["1", "2", "3", "4"].includes(e.key) && state.view !== "top") {
      const items = getStripItems();
      const target = items[parseInt(e.key, 10) - 1];
      if (target && getMediaSrc(target)) setProjectorMedia(target.id);
    }
  });

  if (bc) bc.postMessage({ type: "ping" });
  renderAll();
}

init();
