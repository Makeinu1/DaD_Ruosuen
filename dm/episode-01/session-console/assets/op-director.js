/**
 * オープニング進行ディレクター（桜井式 1ボタン進行 UI — v0.3）
 * - プロジェクターは完全観賞専用。DM画面の「大きな【▶ 次へ】ボタン 1つ」だけで全11ステップを完結
 * - 既存の dm.js には手を入れず、BroadcastChannel と DOM 監視で安全に連携
 */
(() => {
  const CHANNEL_NAME = "ruosuen-e01-projector";
  const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

  const OP_CUES = [
    {
      cue: 0,
      title: "タイトル画面（待機中）",
      guide: "全員が席に着いたら下のボタンを押して開始。プロジェクター側を触る必要はありません。",
      nextLabel: "▶ 『はじめから』を押す（暗転モノローグへ）"
    },
    {
      cue: 1,
      title: "暗転モノローグ",
      guide: "4行の導入文が順番に出ます。読み上げが終わったら（途中でも可）次へ進んでください。",
      nextLabel: "▶ モグラの寝床・相席の4人へ"
    },
    {
      cue: 2,
      title: "相席4人：PC 1（オリバ）",
      guide: "オリバのプレイヤーへ「今この店で何をしているか？」を20〜30秒ほどヒアリング。",
      nextLabel: "▶ PC 2（プラズモイドの地図屋）へ"
    },
    {
      cue: 3,
      title: "相席4人：PC 2（地図屋）",
      guide: "地図屋のプレイヤーへ「今この店で何をしているか？」を20〜30秒ほどヒアリング。",
      nextLabel: "▶ PC 3（旅人 1）へ"
    },
    {
      cue: 4,
      title: "相席4人：PC 3（旅人 1）",
      guide: "旅人1のプレイヤーへ「なぜこの宿に来たか？」を20〜30秒ほどヒアリング。",
      nextLabel: "▶ PC 4（旅人 2）へ"
    },
    {
      cue: 5,
      title: "相席4人：PC 4（旅人 2）",
      guide: "旅人2のヒアリングが終わったら、そのままプロローグ（タッカーの作業）へ入ります。",
      nextLabel: "▶ プロローグ開始（掲示板タッカー）"
    },
    {
      cue: 6,
      title: "掲示板を締めるタッカー",
      guide: "「さて。今年の仕事も、これでおしまいかな」— 一拍置いてベル乱入を切ります。",
      nextLabel: "▶ ベル乱入！（扉SE＋画面揺れ）"
    },
    {
      cue: 7,
      title: "ベル乱入！",
      guide: "扉が開く音と画面揺れでベルが飛び込みます。「待って、待ってください！ まだ一件あるんです！」",
      nextLabel: "▶ タッカーの返答へ"
    },
    {
      cue: 8,
      title: "掛け合い：タッカー",
      guide: "「おや、ベル。残念だが、今年の掲示板はもうおしまいだよ」",
      nextLabel: "▶ ベルの困り事へ"
    },
    {
      cue: 9,
      title: "掛け合い：ベル",
      guide: "「えっ！？ ……どうしましょう。今からじゃ、誰にお願いすれば……」※ここで一度止めてPCの反応を待つのも◎。",
      nextLabel: "▶ 2人がテーブルへ接近（依頼開始）"
    },
    {
      cue: 10,
      title: "2人が接近・依頼持ちかけ",
      guide: "2人がPCたちのテーブルへ近寄ります。依頼説明が落ち着いたら押して本編静止画（モグラの寝床）へ切替えます。",
      nextLabel: "▶ OP終了 → 本編の宿静止画へ切替"
    }
  ];

  let currentCue = 0;

  const style = document.createElement("style");
  style.textContent = `
    .op-presenter-card {
      background: linear-gradient(135deg, rgba(240, 180, 76, 0.14), rgba(19, 25, 35, 0.96));
      border: 1px solid rgba(240, 180, 76, 0.55);
      border-radius: 10px;
      padding: 12px 14px;
      display: flex; flex-direction: column; gap: 8px;
    }
    .op-pres-head {
      display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .op-pres-step {
      font-size: 13.5px; font-weight: 800; color: #ffe2a8;
    }
    .op-pres-guide {
      font-size: 12.5px; color: #dbeafe; line-height: 1.5;
    }
    .op-pres-actions {
      display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
    }
    .op-pres-next {
      flex: 1; min-width: 240px;
      background: #f0b44c !important; color: #111 !important;
      border-color: #f6c367 !important;
      font-size: 14px !important; font-weight: 900 !important;
      padding: 9px 14px !important;
      box-shadow: 0 4px 16px rgba(240, 180, 76, 0.28);
    }
    .op-pres-next:hover { background: #f8ca74 !important; }
    .op-pres-list summary {
      cursor: pointer; font-size: 11.5px; color: var(--muted); user-select: none;
    }
    .op-pres-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 4px; margin-top: 6px;
    }
    .op-pres-grid button {
      text-align: left; font-size: 11px; padding: 4px 7px;
    }
    .op-dock-simple {
      display: inline-flex; align-items: center; gap: 6px;
      background: rgba(240, 180, 76, 0.14);
      border: 1px solid rgba(240, 180, 76, 0.48);
      border-radius: 6px; padding: 2px 7px;
    }
    .op-dock-simple .op-dock-now {
      font-size: 11px; font-weight: 800; color: #ffe2a8; white-space: nowrap;
    }
    .op-dock-simple button.primary {
      padding: 3px 10px; font-size: 11.5px;
    }
  `;
  document.head.appendChild(style);

  function isOpeningStageLive() {
    const label = document.getElementById("onairMiniLabel");
    return !!(label && label.textContent && label.textContent.includes("タイトル〜ベル乱入"));
  }

  function finishOpeningToInnStill() {
    const cards = Array.from(document.querySelectorAll("#dockStrip .strip-card"));
    const innCard = cards.find(c => c.textContent && c.textContent.includes("モグラの寝床 内観"));
    if (innCard) {
      innCard.click();
    } else {
      const allTab = document.querySelector('[data-strip-mode="all"]');
      if (allTab) {
        allTab.click();
        setTimeout(() => {
          const c2 = Array.from(document.querySelectorAll("#dockStrip .strip-card"))
            .find(c => c.textContent && c.textContent.includes("モグラの寝床 内観"));
          if (c2) c2.click();
        }, 40);
      }
    }
  }

  function sendCue(cueIdx) {
    if (cueIdx > 10) {
      finishOpeningToInnStill();
      return;
    }
    currentCue = Math.max(0, Math.min(10, cueIdx));
    if (bc) {
      bc.postMessage({ type: "op-command", payload: { command: "cue", cue: currentCue } });
    }
    renderPresenterUI();
  }

  function renderDockSimple() {
    const opMount = document.getElementById("opRemoteMount");
    if (!opMount || !isOpeningStageLive()) return;
    if (opMount.dataset.v03Cue === String(currentCue) && opMount.querySelector(".op-dock-simple")) return;

    const info = OP_CUES[currentCue] || OP_CUES[0];
    opMount.dataset.v03Cue = String(currentCue);
    opMount.innerHTML = `
      <span class="op-dock-simple">
        <span class="op-dock-now">OP ${currentCue + 1}/${OP_CUES.length}: ${info.title}</span>
        <button data-v03-prev="1" type="button" ${currentCue === 0 ? "disabled" : ""}>◀</button>
        <button class="primary" data-v03-next="1" type="button">${info.nextLabel}</button>
        <button data-v03-reset="1" type="button" title="タイトルへ戻す">最初へ</button>
      </span>
    `;
    opMount.querySelector("[data-v03-prev]")?.addEventListener("click", () => sendCue(currentCue - 1));
    opMount.querySelector("[data-v03-next]")?.addEventListener("click", () => sendCue(currentCue + 1));
    opMount.querySelector("[data-v03-reset]")?.addEventListener("click", () => sendCue(0));
  }

  function renderMainCard() {
    const scroll = document.getElementById("mainScroll");
    if (!scroll) return;
    const existing = document.getElementById("opPresenterCard");

    if (!isOpeningStageLive()) {
      if (existing) existing.remove();
      return;
    }

    const info = OP_CUES[currentCue] || OP_CUES[0];
    const card = existing || document.createElement("div");
    card.id = "opPresenterCard";
    card.className = "op-presenter-card";
    card.innerHTML = `
      <div class="op-pres-head">
        <span class="op-pres-step">🎬 いま投影中（${currentCue + 1} / ${OP_CUES.length}）：${info.title}</span>
        <span class="badge badge-accent">プロジェクター操作不要・DM画面で完結</span>
      </div>
      <div class="op-pres-guide">${info.guide}</div>
      <div class="op-pres-actions">
        <button class="op-pres-next" data-v03-main-next="1" type="button">${info.nextLabel}  [Space]</button>
        <button data-v03-main-prev="1" type="button" ${currentCue === 0 ? "disabled" : ""}>◀ 1つ戻る</button>
        <button class="ghost" data-v03-main-reset="1" type="button">タイトルへ戻す</button>
      </div>
      <details class="op-pres-list">
        <summary>全 ${OP_CUES.length} ステップ一覧（途中から飛びたいときだけ開く）</summary>
        <div class="op-pres-grid">
          ${OP_CUES.map(c => `
            <button type="button" class="${c.cue === currentCue ? "primary" : ""}" data-v03-jump="${c.cue}">
              ${c.cue + 1}. ${c.title}
            </button>
          `).join("")}
        </div>
      </details>
    `;

    if (!existing) {
      scroll.prepend(card);
    }

    card.querySelector("[data-v03-main-next]")?.addEventListener("click", () => sendCue(currentCue + 1));
    card.querySelector("[data-v03-main-prev]")?.addEventListener("click", () => sendCue(currentCue - 1));
    card.querySelector("[data-v03-main-reset]")?.addEventListener("click", () => sendCue(0));
    card.querySelectorAll("[data-v03-jump]").forEach(btn => {
      btn.addEventListener("click", () => sendCue(parseInt(btn.dataset.v03Jump, 10)));
    });
  }

  function renderPresenterUI() {
    renderDockSimple();
    renderMainCard();
  }

  if (bc) {
    bc.addEventListener("message", (ev) => {
      const d = ev.data;
      if (!d || d.type !== "op-event" || !d.payload) return;
      if (typeof d.payload.cue === "number" && d.payload.cue !== currentCue) {
        currentCue = d.payload.cue;
        renderPresenterUI();
      }
      if (d.payload.event === "opening-finished") {
        finishOpeningToInnStill();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === " " && isOpeningStageLive()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      sendCue(currentCue + 1);
    }
  }, true);

  const obs = new MutationObserver(() => {
    renderPresenterUI();
  });

  function startObserving() {
    const opMount = document.getElementById("opRemoteMount");
    const mainScroll = document.getElementById("mainScroll");
    const onairLabel = document.getElementById("onairMiniLabel");
    if (opMount) obs.observe(opMount, { childList: true });
    if (mainScroll) obs.observe(mainScroll, { childList: true });
    if (onairLabel) obs.observe(onairLabel, { childList: true, characterData: true, subtree: true });
    renderPresenterUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserving);
  } else {
    startObserving();
  }
})();
