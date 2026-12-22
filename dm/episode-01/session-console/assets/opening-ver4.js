import { playFootstepsSE, playDoorBellSE, playStartSE, playOpeningWindSE } from "./opening-se.js";

// Live transport belongs to the DM. Only the visible frame crosses to the stage.
// No media element, clock position or play intent is part of the saved session.
const VOICE_VOL_KEY = "ruosuen_e01_voice_volume";
const cuts = ["遠景", "魔石と冒険", "市場", "西広場", "暗転", "モグラの寝床"];
const art = [null, "030", "027", "029", "029"];
const rests = { "OP-T2": 1420, "OP-B1": 900, "OP-T4": 90, "OP-B4": 490, "OP-T6": 850 };
const breaks = ["OP-T2", "OP-B4", "OP-T6"];

// Cue starts checked against the quiet gaps of the current verified Ver.4 MP3s.
// Anchor text comes from the canonical script; no second copy of the narration.
const captionBeats = {
  "OP-01": [[4.94,"その両岸"],[8.58,"自由迷宮都市"],[13.44,"この街の地下"],[16,"今もなお"]],
  "OP-02": [[3.92,"彼らが"],[7.37,"街の人々"],[11.96,"ここでは"],[13.64,"冒険が日常"]],
  "OP-03": [[5.82,"市場は"],[9.19,"街は新しい"]],
  "OP-04": [[2.03,"ある昼下がり"]],
  "OP-05": [[4.86,"その名は"]],
  "OP-06": [[2.78,"今日、"],[7.04,"同じテーブル"]]
};
const innNameEnded = 1.30; // OP-06 only. OP-05 never speaks the name.
const innRoomBegins = 2.78;
const crystalBegins = 5.08;
const crystalDuration = 2.22;
const REGIONAL_ZOOM_LEAD_MS = 4800; // 4.5s CSS zoom + 0.3s settle before OP-01 narration begins

function loadVoiceVolume() {
  try {
    const raw = localStorage.getItem(VOICE_VOL_KEY);
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0 && n <= 1.5) return n;
    }
  } catch (_) {}
  return 1.0;
}

function captionAt(row, time) {
  const text = row?.text || "";
  let offset = 0;
  for (const [start, anchor] of captionBeats[row?.id] || []) {
    const next = text.indexOf(anchor, offset + 1);
    if (next < offset) return text;
    if (start > time) return text.slice(offset, next);
    offset = next;
  }
  return text.slice(offset);
}

export function openingVer4({ files, muted, unlock, update, mouth, context, entrance, speaking, finish, legacy, motion = () => true, ambienceLevel = () => .35, onVolumeChange = () => {} }) {
  let cue, index, mode = "ready", reason = "", hold = false, scoreTime = 0, lastFrame = "";
  let audio, prepared, timer, watchdog, due, remaining = 0, releaseMeter;
  let zooming = false, zoomDone = false;
  let voiceVol = loadVoiceVolume();
  let voiceGainCtx = null, voiceGain = null;
  const routed = new WeakMap();

  function ensureVoiceGain(ctx) {
    if (!ctx) return null;
    if (voiceGain && voiceGainCtx === ctx) return voiceGain;
    voiceGainCtx = ctx;
    voiceGain = ctx.createGain();
    voiceGain.gain.value = voiceVol;
    voiceGain.connect(ctx.destination);
    return voiceGain;
  }

  function getVolume() {
    return voiceVol;
  }

  function setVolume(v) {
    const nextVol = Math.max(0, Math.min(1.5, Number(v)));
    if (!Number.isFinite(nextVol)) return;
    voiceVol = Math.round(nextVol * 100) / 100;
    try { localStorage.setItem(VOICE_VOL_KEY, String(voiceVol)); } catch (_) {}
    if (voiceGain && voiceGainCtx) {
      voiceGain.gain.setValueAtTime(voiceVol, voiceGainCtx.currentTime);
    } else if (audio && !routed.has(audio)) {
      audio.volume = Math.min(1, voiceVol);
    }
    const inlineSlider = document.getElementById("v4Volume");
    if (inlineSlider && Number(inlineSlider.value) !== voiceVol) inlineSlider.value = String(voiceVol);
    const setupSlider = document.getElementById("voiceVolume");
    if (setupSlider && Number(setupSlider.value) !== voiceVol) setupSlider.value = String(voiceVol);
    onVolumeChange(voiceVol);
  }

  // Warm just one approved line, never across a PC turn, never call play().
  // In particular the city plate may be expensive to decode on a shared GPU.
  function prepareNext() {
    if (prepared || last()) return;
    const next = files().slice(index + 1).find(c => c.src);
    if (!next || !dialogue() && next.actor !== "narrator") return;
    prepared = new Audio(next.src);
    prepared.preload = "auto";
  }

  function forgetNext() {
    if (!prepared) return;
    prepared.removeAttribute("src");
    prepared.load();
    prepared = null;
  }
  let bus, chime, effectVersion = 0, awaitingDoor = false;

  function cutEffects() {
    effectVersion++;
    clearTimeout(chime);
    bus?.disconnect();
    bus = null;
  }

  function effect(door) {
    const ctx = context();
    if (!ctx || muted()) return;
    cutEffects();
    const version = effectVersion;
    const playEffect = () => {
      if (version !== effectVersion || muted() || ctx.state !== "running") return;
      bus = ctx.createGain();
      bus.connect(ctx.destination);
      if (!door) {
        playStartSE(ctx, bus);
        playOpeningWindSE(ctx, bus, ambienceLevel());
        return;
      }
      playFootstepsSE(ctx, bus);
      chime = setTimeout(() => playDoorBellSE(ctx, bus), 700);
    };
    if (ctx.state === "running") playEffect();
    else if (!door && ctx.state === "suspended") ctx.resume().then(playEffect, () => {});
  }
  const row = () => files()[index];
  const dialogue = () => cue === 6;
  const baseIndex = () => dialogue() ? cuts.length : 0;
  const last = () => index === (dialogue() ? files().length - 1 : cuts.length - 1);
  const active = () => cue === 1 || dialogue();
  const running = () => ["playing", "loading", "gap"].includes(mode);
  const message = () => mode === "gap" && zooming ? "都市へズーム中" : ({
    playing: "再生中", loading: "読込中", gap: "間", ready: "待機",
    paused: "一時停止", live: "生演技", failed: "再生できません。台詞を生で読むか再試行",
    ended: dialogue() ? "返答を待つ。受諾は自由" : "次はDMの合図で"
  })[mode];

  // Unified GainNode path for both narration and dialogue, plus real amplitude
  // metering for dialogue lip-sync. Falls back to element volume if AudioContext
  // is unavailable.
  function routeAudio(a) {
    const ctx = context();
    if (!ctx) {
      a.volume = Math.min(1, voiceVol);
      return;
    }
    const g = ensureVoiceGain(ctx);
    let source = routed.get(a);
    if (!source) {
      source = ctx.createMediaElementSource(a);
      routed.set(a, source);
    }
    source.connect(g);
    let handle = null;
    let analyser = null;
    const line = row();
    if (dialogue() && mouth && ctx.state === "running") {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      const values = new Float32Array(analyser.fftSize);
      source.connect(analyser);
      handle = setInterval(() => {
        if (mode !== "playing" || audio !== a) return;
        analyser.getFloatTimeDomainData(values);
        let sum = 0;
        for (const v of values) sum += v * v;
        mouth(line.id, Math.max(0, Math.min(1, (Math.sqrt(sum / values.length) - .018) * 5)));
      }, 64);
    }
    releaseMeter = () => {
      if (handle !== null) clearInterval(handle);
      try { source.disconnect(); } catch (_) {}
      if (analyser) {
        try { analyser.disconnect(); } catch (_) {}
        mouth(line.id, 0);
      }
    };
  }

  function release() {
    clearTimeout(watchdog);
    clearTimeout(timer);
    remaining = 0;
    const a = audio;
    audio = null;
    if (!a) return;
    a.pause();
    releaseMeter?.();
    releaseMeter = null;
  }

  function set(value, why = "") {
    mode = value;
    speaking(running() && !zooming);
    if (!running()) cutEffects();
    if (mode === "live" || mode === "failed") forgetNext();
    reason = why;
    render();
    update();
  }

  function pause(why = "") {
    cutEffects();
    if (!running()) return;
    if (mode === "gap") remaining = Math.max(1, due - performance.now());
    clearTimeout(timer);
    clearTimeout(watchdog);
    audio?.pause();
    set("paused", why);
  }

  function wait(ms) {
    if (awaitingDoor) {
      awaitingDoor = false;
      entrance();
      effect(true);
    }
    remaining = ms;
    due = performance.now() + ms;
    timer = setTimeout(() => {
      if (mode !== "gap") return;
      remaining = 0;
      if (zooming) {
        zooming = false;
        zoomDone = true;
      }
      play();
    }, ms);
    set("gap");
  }

  function ended() {
    release();
    if (!dialogue() || last()) return set("ended");
    const prev = row().id;
    index++;
    // T3 is one visible, silent beat, not a thirteenth file.
    remaining = rests[prev] ?? 310;
    awaitingDoor = prev === "OP-T2";
    if (hold && breaks.includes(prev)) {
      hold = false;
      return set("paused", "区切りで待機");
    }
    wait(remaining);
  }

  function play() {
    if (!active() || running() && mode !== "gap") return;
    if (muted()) return set("paused", "消音中。解除してから再開");
    unlock();
    if (remaining) return wait(remaining);
    if (row().id === "OP-T3") index++;
    if (!row().src) return set("failed", "音源がありません");
    if (!dialogue() && row().id === "OP-01" && !zoomDone) {
      if (motion()) {
        zooming = true;
        if (!prepared || prepared.getAttribute("src") !== row().src) {
          forgetNext();
          prepared = new Audio(row().src);
          prepared.preload = "auto";
        }
        return wait(REGIONAL_ZOOM_LEAD_MS);
      }
      zoomDone = true;
    }
    const primed = prepared?.getAttribute("src") === row().src && !prepared.error;
    const a = audio || (primed ? prepared : new Audio(row().src));
    if (a === prepared) prepared = null;
    else if (!audio) forgetNext();
    const fresh = !audio;
    if (fresh && !dialogue()) { scoreTime = 0; lastFrame = ""; }
    audio = a;
    const current = () => audio === a && running();
    const fail = () => {
      if (!current()) return;
      release();
      set("failed");
    };
    const guard = () => {
      clearTimeout(watchdog);
      const time = a.currentTime;
      const ready = a.readyState;
      watchdog = setTimeout(() => {
        if (!current()) return;
        // A blocked event loop can deliver a timeout before queued media events.
        // Real decoding progress buys another interval; a frozen element cannot.
        if (a.ended) return ended();
        if (a.currentTime > time || a.readyState > ready) return guard();
        fail();
      }, 8000);
    };
    if (fresh) {
      a.onplaying = () => {
        if (!current()) { a.pause(); return; }
        guard();
        set("playing");
        prepareNext();
      };
      a.onended = () => { if (current()) ended(); };
      a.onloadedmetadata = a.oncanplay = () => { if (current()) guard(); };
      a.onpause = () => { if (current() && a.paused && !a.ended) pause("再生が中断されました"); };
      a.onerror = fail;
      a.ontimeupdate = () => {
        if (!current() || a.paused) return;
        const progress = document.getElementById("v4Time");
        if (progress && a.duration) progress.value = a.currentTime / a.duration;
        if (!dialogue()) {
          scoreTime = a.currentTime;
          const signature = JSON.stringify(snapshot());
          if (signature !== lastFrame) {
            lastFrame = signature;
            update();
          }
        }
      };
      try { routeAudio(a); } catch { a.volume = Math.min(1, voiceVol); }
    }
    set("loading");
    guard();
    try {
      a.play().catch(err => {
        if (err.name !== "AbortError" || a.paused) fail();
      });
    } catch { fail(); }
  }

  // Accident recovery: replay the current line from 0 without advancing (#187).
  function replayCurrent() {
    if (!active() || mode === "live") return;
    release();
    cutEffects();
    awaitingDoor = false;
    zooming = false;
    if (!dialogue() && row()?.id === "OP-01") zoomDone = true;
    scoreTime = 0;
    lastFrame = "";
    play();
  }

  // Accident recovery: return from live acting back to recorded audio at the current line.
  function returnToAudio() {
    if (!active() || mode !== "live") return;
    release();
    cutEffects();
    awaitingDoor = false;
    zooming = false;
    hold = false;
    scoreTime = 0;
    lastFrame = "";
    play();
  }

  function canPrev() {
    return active() && index > baseIndex();
  }

  // Rewind 1 cut/line inside Ver.4 without jumping back to Cue 0.
  function prev() {
    if (!canPrev()) return false;
    const wasLive = mode === "live";
    release();
    forgetNext();
    cutEffects();
    awaitingDoor = false;
    zooming = false;
    zoomDone = false;
    hold = false;
    index--;
    if (!wasLive && row()?.id === "OP-T3" && index > baseIndex()) index--;
    scoreTime = 0;
    lastFrame = "";
    set(wasLive ? "live" : "ready", "1カット戻しました");
    return true;
  }

  function next() {
    if (running()) return pause();
    if (mode !== "live" && mode !== "ended") return play();
    if (last()) return finish(cue);
    index++;
    scoreTime = 0;
    lastFrame = "";
    if (mode === "live") return set("live");
    play();
  }

  function label() {
    if (running()) return "一時停止";
    if (mode === "paused") return "再開";
    if (mode === "failed") return "再試行";
    if (mode === "ready") return dialogue() ? "掛け合いを始める" : "語りを再生";
    if (last()) return dialogue() ? "返答を聞いて宿へ" : "PC紹介へ";
    return mode === "live" ? "次の台本へ" : "次の語りを再生";
  }

  function snapshot() {
    if (!active()) return null;
    if (!dialogue()) {
      const id = row()?.id;
      const live = mode === "live", done = mode === "ended", advancing = mode === "playing";
      const isBlack = id === "OP-05" && (done || live) ||
        id === "OP-06" && !live && !done && scoreTime < innRoomBegins;
      const nameSpoken = id === "OP-06" && isBlack && scoreTime >= innNameEnded;
      const caption = !isBlack && !zooming && (advancing || done || mode === "paused")
        ? captionAt(row(), scoreTime) : "";
      const beat = (scoreTime - crystalBegins) / crystalDuration;
      const crystalGlow = advancing && id === "OP-02" && beat > 0 && beat < 1
        ? Math.round(Math.sin(Math.PI * beat) ** 2 * 12) / 12 : 0;
      return {
        cut: index + 1,
        still: art[index],
        black: isBlack,
        caption,
        crystalGlow,
        regionalZoom: id === "OP-01" && (zooming || zoomDone || advancing || done || live),
        regionalZoomInstant: id === "OP-01" && !zooming && (zoomDone || done || live),
        titleCard: nameSpoken ? "モグラの寝床" : ""
      };
    }
    const { id, actor, text, speaker } = row();
    if (id === "OP-B1" && remaining && mode !== "gap") return {id:"OP-T2"};
    const speaking = mode === "playing";
    return { id, door: id === "OP-B1" && mode === "gap",
      actor: speaking ? actor : "", text: speaking ? text : "", speaker: speaking ? speaker : "" };
  }

  function render() {
    const panel = document.getElementById("v4Controls");
    if (!panel || !active()) return;
    const item = row();
    const progress = document.getElementById("v4Time");
    progress.value = audio?.duration ? audio.currentTime / audio.duration : mode === "ended" ? 1 : 0;
    const btn = document.getElementById("v4Play");
    btn.textContent = label();
    btn.hidden = mode === "ended" || mode === "live";
    const replayBtn = document.getElementById("v4Replay");
    if (replayBtn) replayBtn.hidden = mode === "live" || mode === "ready";
    const live = document.getElementById("v4Live");
    live.hidden = mode === "ended" || mode === "live";
    const returnAudioBtn = document.getElementById("v4ReturnAudio");
    if (returnAudioBtn) returnAudioBtn.hidden = mode !== "live";
    const waitBtn = document.getElementById("v4Hold");
    waitBtn.hidden = !dialogue() || index > files().findIndex(c => c.id === "OP-T6") || mode === "live";
    waitBtn.textContent = hold ? "区切り待ちを解除" : "区切りで待つ";
    document.getElementById("legacyOp").hidden = dialogue() || index !== 0 || mode !== "ready";
    const volSlider = document.getElementById("v4Volume");
    if (volSlider && Number(volSlider.value) !== voiceVol) volSlider.value = String(voiceVol);
    document.getElementById("v4State").textContent = [message(), reason].filter(Boolean).join(" · ");
    document.getElementById("v4Speaker").textContent = "Ver.4  ·  " + item.id + "  " +
      (dialogue() ? item.speaker || "タッカー" : cuts[index] + " ／ " + item.speaker);
    document.getElementById("v4Script").textContent = item.text || "（無言。タッカーがベルを見る）";
    panel.dataset.mode = mode;
    panel.dataset.id = item.id;
  }

  function mount(ws) {
    const note = ws.querySelector(".seq-cue-note");
    note.innerHTML = '<div id="v4Controls">' +
      '<button id="v4Play" class="btn-sub" type="button"></button>' +
      '<button id="v4Replay" class="btn-sub" type="button" title="この台詞を頭から再生し直す">↺ 現台詞</button>' +
      '<button id="v4Hold" class="btn-sub" type="button"></button>' +
      '<button id="v4Live" class="btn-sub" type="button">生演技に切替</button>' +
      '<button id="v4ReturnAudio" class="btn-sub" type="button">🎙 音声へ戻る</button>' +
      '<button id="legacyOp" class="btn-sub" type="button">旧版で進行</button>' +
      '<label class="v4-vol-wrap" title="開幕音声（語り・掛け合い）の独立声量">声量 <input type="range" id="v4Volume" min="0" max="1.5" step="0.05" value="' + voiceVol + '" aria-label="開幕音声の音量"></label>' +
      '<span id="v4State" role="status"></span></div>';
    ws.querySelector(".seq-script-stage").innerHTML =
      '<div><div id="v4Speaker" class="speech-speaker"></div><div id="v4Script" class="speech-line"></div>' +
      '<progress max="1" id="v4Time" aria-label="音声の進行"></progress></div>';
    document.getElementById("v4Play").onclick = () => running() ? pause() : play();
    document.getElementById("v4Replay").onclick = replayCurrent;
    document.getElementById("v4Hold").onclick = () => { hold = !hold; render(); };
    document.getElementById("v4Live").onclick = () => {
      release();
      awaitingDoor = hold = false;
      zooming = false;
      if (!dialogue() && row()?.id === "OP-01") zoomDone = true;
      set("live");
    };
    document.getElementById("v4ReturnAudio").onclick = returnToAudio;
    document.getElementById("legacyOp").onclick = legacy;
    document.getElementById("v4Volume").oninput = (e) => setVolume(e.target.value);
    render();
  }

  function sync(nextCue) {
    if (cue === nextCue) return;
    release();
    forgetNext();
    cutEffects();
    awaitingDoor = false;
    zooming = false;
    zoomDone = false;
    cue = nextCue;
    speaking(false);
    index = dialogue() ? cuts.length : 0;
    mode = "ready";
    reason = "";
    hold = false;
    scoreTime = 0;
    lastFrame = "";
  }

  window.addEventListener("pagehide", () => { sync(undefined); });
  return {
    sync, active, next, canPrev, prev,
    replay: replayCurrent, returnToAudio,
    mount, pause, label, snapshot,
    getVolume, setVolume, getVoiceGain: () => voiceGain,
    start: () => effect(false)
  };
}
