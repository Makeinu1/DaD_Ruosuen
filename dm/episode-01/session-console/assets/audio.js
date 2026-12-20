import { getPerfProfile } from "./perf-profile.js";
/**
 * スイッチャー自動連動型 動的4ステム BGM エンジン（v3.0）
 * - plaza / underfield / duel は位相同期4ステム（S1:Pad / S2:Pulse / S3:Melody / S4:Tension）で同時再生
 * - waltz / theme / dungeon およびステム欠損・読込失敗時は既存ステレオMP3原本＋gainTrimへシームレスフォールバック
 * - 会話時ダッキング [D]／読み上げ中は、4ステム曲では S3（主旋律）のみ滑らかに抜き（0.35s）、S1+S2 の温かい伴奏を維持
 * - 戦闘曲（duel）は小節グリッド（getNextBarTime）を保持し、巨狼 HP<=50% で次小節頭から S4（緊張）を同期フェードイン
 * - 《不屈の吐き出し》時は全ステムを 60ms で鋭くブレイク（無音化）し、独立 sfxBus の魔石SEを引き立てる
 * - 展開済み4ステムを2曲分保持。外れた曲は圧縮済みの音源から再デコードする
 * - 別曲への切替時は Web Audio ハードウェアランプで 2.0 秒イコールパワークロスフェード（タブ非表示時も完走）
 */
const NEXT_TRACKS = {
  waltz: ["theme", "plaza"],
  theme: ["plaza", "underfield"],
  plaza: ["underfield", "dungeon"],
  underfield: ["dungeon", "theme", "plaza"],
  dungeon: ["duel", "underfield"],
  duel: ["dungeon", "underfield"]
};

export const STEM_IDS = ["s1_pad", "s2_pulse", "s3_melody", "s4_tension"];

export const MELODY_CARVE_CONFIG = {
  rampSec: 0.35,
  s1_pad: 0.62,
  s2_pulse: 0.56,
  s3_melody: 0.05,
  s4_tensionScale: 0.52
};

export const BREAK_CONFIG = {
  dropSec: 0.06,
  restoreSec: 0.45
};

export const TENSION_CONFIG = {
  fadeInSec: 1.5,
  fadeOutSec: 0.85,
  minLeadSec: 0.03
};

const FADE_CURVE_STEPS = 16;
const STEM_START_LEAD_SEC = 0.025;

function holdParam(param, now) {
  if (param.cancelAndHoldAtTime) {
    param.cancelAndHoldAtTime(now);
  } else {
    const current = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
  }
  return param.value;
}

function rampLinear(ctx, param, target, seconds) {
  const now = ctx.currentTime;
  holdParam(param, now);
  if (seconds <= 0) {
    param.setValueAtTime(target, now);
  } else {
    param.linearRampToValueAtTime(target, now + seconds);
  }
}

function rampEqualPower(ctx, param, fromVal, toVal, seconds, fadeIn) {
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(fromVal, now);
  if (seconds <= 0) {
    param.setValueAtTime(toVal, now);
    return;
  }
  for (let i = 1; i <= FADE_CURVE_STEPS; i++) {
    const t = i / FADE_CURVE_STEPS;
    const curve = fadeIn ? Math.sin(t * Math.PI * 0.5) : Math.cos(t * Math.PI * 0.5);
    const value = fadeIn ? fromVal + (toVal - fromVal) * curve : toVal + (fromVal - toVal) * curve;
    param.linearRampToValueAtTime(value, now + seconds * t);
  }
}

export class BgmEngine {
  constructor({ crossfadeSec = 2.0, duckingGain = 0.28, duckRampMs = 400, onChange = () => {} } = {}) {
    this.crossfadeSec = crossfadeSec;
    this.duckingGain = duckingGain;
    this.duckRampMs = duckRampMs;
    this.onChange = onChange;

    this.tracksMeta = {};
    this.availableUrls = {};
    this.loops = {};
    this.stemsMeta = {};
    this.currentTrackId = null;
    this.volume = 0.65;
    this.muted = false;
    this.ducked = false;
    this.speaking = false;
    this.broken = false;
    this.unlocked = false;
    this.context = null;
    this.masterGain = null;
    this.duckGain = null;

    this._duckFactor = 1.0;
    this.tensionByTrack = new Map();

    this.bufferCache = new Map();
    this._bufferUrls = new Map();
    this._decoding = new Map();

    this.stemBufferCache = new Map();
    this._stemBufferUrls = new Map();
    this._stemDecoding = new Map();
    // 第1話の3曲×4本（約16 MiB）。PCMを解放した後も再取得は不要。
    this._stemBytes = new Map();
    this._stereoLru = [];
    this._stemLru = [];
    this._prefetchTimer = null;
    this._prefetchAbort = null;
    this._perf = getPerfProfile();

    this.pending = null;
    this.fadingSlot = null;
    this.activeSlot = null;
    this._fadeTimer = null;
  }

  configure(tracksMeta, availableUrls, loops = {}, stemsMeta = {}) {
    this.loops = loops || {};
    this.tracksMeta = tracksMeta || {};
    const nextUrls = availableUrls || {};
    for (const [id, prevUrl] of this._bufferUrls.entries()) {
      if (nextUrls[id] !== prevUrl) {
        this.bufferCache.delete(id);
        this._bufferUrls.delete(id);
      }
    }
    this.availableUrls = nextUrls;

    const nextStems = stemsMeta || {};
    for (const [key, prevUrl] of this._stemBufferUrls.entries()) {
      const [cue, stemId] = key.split(":");
      const curUrl = nextStems?.[cue]?.stems?.[stemId];
      if (curUrl !== prevUrl) {
        this.stemBufferCache.delete(key);
        this._stemBufferUrls.delete(key);
      }
    }
    const urls = new Set(Object.values(nextStems).flatMap(spec => Object.values(spec.stems || {})));
    for (const url of this._stemBytes.keys()) {
      if (!urls.has(url)) this._stemBytes.delete(url);
    }
    this.stemsMeta = nextStems;
    this._emit();
  }

  _ensureBus() {
    const ctx = this.context;
    if (!ctx || this.masterGain) return;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(ctx.destination);

    this.duckGain = ctx.createGain();
    this.duckGain.gain.value = this._duckFactor;
    this.duckGain.connect(this.masterGain);
  }

  unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!this.context) {
          this.context = new AC();
          this._ensureBus();
          const src = this.context.createBufferSource();
          src.buffer = this.context.createBuffer(1, 1, 22050);
          src.connect(this.context.destination);
          src.onended = () => src.disconnect();
          src.start();
        } else {
          this._ensureBus();
        }
        if (this.context.state !== "running") this.context.resume().catch(() => {});
      }
      this.unlocked = true;
      this._emit();
      return true;
    } catch (_) {
      return false;
    }
  }

  _gainTrim(cue) {
    const trim = Number(this.tracksMeta?.[cue]?.gainTrim);
    return Number.isFinite(trim) && trim > 0 ? trim : 1.0;
  }

  _isCarved() {
    return this.ducked || this.speaking;
  }

  _hasStemConfig(cue) {
    const spec = this.stemsMeta?.[cue];
    if (!spec || !spec.stems) return false;
    if (!STEM_IDS.every(id => typeof spec.stems[id] === "string" && spec.stems[id].length > 0)) return false;
    const rate = Number(spec.sampleRate);
    const barDur = Number(spec.barDurationSec);
    return Number.isFinite(rate) && rate > 0 && Number.isFinite(barDur) && barDur > 0;
  }

  _targetGain() {
    if (this.muted) return 0;
    return this.volume * this._duckFactor;
  }

  _applyInstantGains() {
    if (!this.context || !this.masterGain) return;
    const now = this.context.currentTime;
    const target = this.muted ? 0 : this.volume;
    holdParam(this.masterGain.gain, now);
    this.masterGain.gain.setValueAtTime(target, now);
  }

  get currentTime() {
    return this.activeSlot?.clock() ?? 0;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v)));
    this._applyInstantGains();
    this._emit();
  }

  toggleMute() {
    this.muted = !this.muted;
    this._applyInstantGains();
    this._emit();
  }

  setMute(flag) {
    this.muted = !!flag;
    this._applyInstantGains();
    this._emit();
  }

  toggleDucking() {
    this.ducked = !this.ducked;
    this._syncDuckOrCarve();
    this._emit();
  }

  // A voice run may end while the DM still wants a quiet room (D).
  setSpeaking(active) {
    const flag = !!active;
    if (this.speaking === flag) return;
    this.speaking = flag;
    this._syncDuckOrCarve();
    this._emit();
  }

  _syncDuckOrCarve() {
    const carved = this._isCarved();
    this._rampDuckFactor(carved ? this.duckingGain : 1);
    const carveRamp = Math.min(MELODY_CARVE_CONFIG.rampSec, Math.max(0.06, this.duckRampMs / 1000));
    if (this.activeSlot?.isStemSlot) this.activeSlot.applyCarve(carved, carveRamp);
    if (this.fadingSlot?.isStemSlot) this.fadingSlot.applyCarve(carved, carveRamp);
  }

  _rampDuckFactor(target) {
    this._duckFactor = target;
    if (!this.context || !this.duckGain) return;
    const durSec = Math.max(0.06, this.duckRampMs / 1000);
    rampLinear(this.context, this.duckGain.gain, target, durSec);
  }

  /**
   * 緊張レイヤー（S4）の目標レベル（0..1）を設定する。
   * quantize=true（既定）のフェードインは、現在再生中の4ステム曲の次小節頭（getNextBarTime）へ同期予約される。
   */
  setTension(level, { trackId = null, quantize = true, fadeSec } = {}) {
    const clamped = Math.max(0, Math.min(1, Number(level) || 0));
    if (trackId) {
      this.tensionByTrack.set(trackId, clamped);
    }
    const slot = this.activeSlot;
    if (slot?.isStemSlot && (!trackId || slot.trackId === trackId)) {
      return slot.setTension(clamped, { quantize, fadeSec });
    }
    return null;
  }

  /**
   * 劇的な全ステム即時ブレイク（《不屈の吐き出し》用：既定 60ms で全ステムを落とし SE を際立たせる）
   */
  triggerBreak({ dropSec = BREAK_CONFIG.dropSec } = {}) {
    this.broken = true;
    if (this.activeSlot) {
      this.activeSlot.triggerBreak(dropSec);
    }
    this._emit();
  }

  clearBreak({ restoreSec = BREAK_CONFIG.restoreSec } = {}) {
    this.broken = false;
    if (this.activeSlot) {
      this.activeSlot.clearBreak(restoreSec);
    }
    this._emit();
  }

  getNextBarTime(minLeadSec = TENSION_CONFIG.minLeadSec) {
    if (!this.activeSlot?.isStemSlot) return null;
    return this.activeSlot.getNextBarTime(minLeadSec);
  }

  getBarClock() {
    if (!this.activeSlot?.isStemSlot) return null;
    return this.activeSlot.getBarClock();
  }

  getStemState() {
    const slot = this.activeSlot;
    if (!slot) {
      return {
        mode: "silent",
        trackId: this.currentTrackId,
        carved: this._isCarved(),
        broken: this.broken,
        tension: 0,
        stemGains: null,
        barClock: null,
        lastTensionSchedule: null
      };
    }
    if (!slot.isStemSlot) {
      return {
        mode: "stereo",
        trackId: slot.trackId,
        carved: this._isCarved(),
        broken: slot.broken,
        tension: 0,
        stemGains: null,
        barClock: null,
        lastTensionSchedule: null
      };
    }
    return {
      mode: "4stem",
      trackId: slot.trackId,
      carved: this._isCarved(),
      broken: slot.broken,
      tension: slot.tensionTarget,
      stemGains: Object.fromEntries(STEM_IDS.map(id => [id, slot.stemGains[id].gain.value])),
      breakGain: slot.breakGain.gain.value,
      barClock: slot.getBarClock(),
      lastTensionSchedule: slot.lastTensionSchedule
    };
  }

  _awaitWithAbort(task, signal) {
    if (!signal) return task;
    if (signal.aborted) signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(signal.reason || new DOMException("Aborted", "AbortError"));
      signal.addEventListener("abort", onAbort, { once: true });
      task.then(
        (buf) => {
          signal.removeEventListener("abort", onAbort);
          resolve(buf);
        },
        (err) => {
          signal.removeEventListener("abort", onAbort);
          reject(err);
        }
      );
    });
  }

  _protectedCues(extraCue = null) {
    const keep = new Set();
    if (this.currentTrackId) keep.add(this.currentTrackId);
    if (this.activeSlot?.trackId) keep.add(this.activeSlot.trackId);
    // フェード中の音源は再生ノードが保持する。キャッシュから外しても停止しない。
    if (extraCue) keep.add(extraCue);
    return keep;
  }

  _touchStereoLru(cue) {
    this._stereoLru = this._stereoLru.filter(id => id !== cue);
    this._stereoLru.push(cue);
    const limit = Math.max(1, this._perf?.maxCachedStereoCues || 2);
    const keep = this._protectedCues(cue);
    while (this._stereoLru.length > limit) {
      const victimIdx = this._stereoLru.findIndex(id => !keep.has(id));
      if (victimIdx < 0) break;
      const [victim] = this._stereoLru.splice(victimIdx, 1);
      this.bufferCache.delete(victim);
      this._bufferUrls.delete(victim);
    }
  }

  _touchStemLru(cue) {
    this._stemLru = this._stemLru.filter(id => id !== cue);
    this._stemLru.push(cue);
    const limit = Math.max(1, this._perf?.maxCachedStemCues || 2);
    const keep = this._protectedCues(cue);
    while (this._stemLru.length > limit) {
      const victimIdx = this._stemLru.findIndex(id => !keep.has(id));
      if (victimIdx < 0) break;
      const [victim] = this._stemLru.splice(victimIdx, 1);
      for (const stemId of STEM_IDS) {
        const key = `${victim}:${stemId}`;
        this.stemBufferCache.delete(key);
        this._stemBufferUrls.delete(key);
      }
    }
  }

  async _loadBuffer(cue, url, signal) {
    if (this.bufferCache.has(cue) && this._bufferUrls.get(cue) === url) {
      this._touchStereoLru(cue);
      return this.bufferCache.get(cue);
    }
    const ctx = this.context;
    if (!ctx) throw new Error("AudioContext locked");

    let task = this._decoding.get(cue);
    if (!task) {
      task = (async () => {
        const response = await fetch(url);
        if (!response.ok) throw new Error("BGM " + response.status);
        const arrayBuf = await response.arrayBuffer();
        const buffer = await ctx.decodeAudioData(arrayBuf);
        this.bufferCache.set(cue, buffer);
        this._bufferUrls.set(cue, url);
        this._touchStereoLru(cue);
        return buffer;
      })().finally(() => {
        if (this._decoding.get(cue) === task) this._decoding.delete(cue);
      });
      this._decoding.set(cue, task);
    }
    return this._awaitWithAbort(task, signal);
  }

  async _loadStemBuffer(cue, stemId, url, signal) {
    const key = `${cue}:${stemId}`;
    if (this.stemBufferCache.has(key) && this._stemBufferUrls.get(key) === url) {
      return this.stemBufferCache.get(key);
    }
    const ctx = this.context;
    if (!ctx) throw new Error("AudioContext locked");

    let task = this._stemDecoding.get(url);
    if (!task) {
      task = (async () => {
        let bytes = this._stemBytes.get(url);
        if (!bytes) {
          const response = await fetch(url);
          if (!response.ok) throw new Error(`BGM stem ${key} ${response.status}`);
          bytes = await response.arrayBuffer();
        }
        // decodeAudioData は渡した ArrayBuffer を切り離す。原本は成功時のみ保持。
        const buffer = await ctx.decodeAudioData(bytes.slice(0));
        if (this.stemsMeta[cue]?.stems?.[stemId] === url) this._stemBytes.set(url, bytes);
        return buffer;
      })().finally(() => {
        if (this._stemDecoding.get(url) === task) this._stemDecoding.delete(url);
      });
      this._stemDecoding.set(url, task);
    }
    return this._awaitWithAbort(task, signal);
  }

  async _loadAllStems(cue, signal, { sequential = false } = {}) {
    const spec = this.stemsMeta?.[cue];
    if (!spec?.stems) throw new Error("Missing stem spec");
    const entries = [];
    if (sequential) {
      const gapMs = this._perf?.sequentialPrefetchGapMs ?? 120;
      for (let i = 0; i < STEM_IDS.length; i++) {
        signal?.throwIfAborted();
        const stemId = STEM_IDS[i];
        const buf = await this._loadStemBuffer(cue, stemId, spec.stems[stemId], signal);
        entries.push([stemId, buf]);
        if (i + 1 < STEM_IDS.length && gapMs > 0) {
          await new Promise(resolve => setTimeout(resolve, gapMs));
        }
      }
    } else {
      const batchSize = Math.max(1, this._perf?.activeStemDecodeConcurrency || 4);
      for (let i = 0; i < STEM_IDS.length; i += batchSize) {
        signal?.throwIfAborted();
        const slice = STEM_IDS.slice(i, i + batchSize);
        const batch = await Promise.all(
          slice.map(async stemId => [stemId, await this._loadStemBuffer(cue, stemId, spec.stems[stemId], signal)])
        );
        entries.push(...batch);
      }
    }
    signal?.throwIfAborted();
    // 中断した先読みで一部のPCMがLRUの管理外に残らないよう、4本を一括登録する。
    if (entries.every(([id]) => this.stemsMeta[cue]?.stems?.[id] === spec.stems[id])) {
      for (const [id, buffer] of entries) {
        const key = `${cue}:${id}`;
        this.stemBufferCache.set(key, buffer);
        this._stemBufferUrls.set(key, spec.stems[id]);
      }
      this._touchStemLru(cue);
    }
    return Object.fromEntries(entries);
  }

  async prefetch(cue, signal = null) {
    if (!cue || !this.context || this.context.state === "closed") return false;
    if (this._hasStemConfig(cue)) {
      const allCached = STEM_IDS.every(id => {
        const key = `${cue}:${id}`;
        return this.stemBufferCache.has(key) && this._stemBufferUrls.get(key) === this.stemsMeta[cue].stems[id];
      });
      if (allCached) {
        this._touchStemLru(cue);
        return true;
      }
      try {
        await this._loadAllStems(cue, signal, { sequential: true });
        return true;
      } catch (err) {
        if (err?.name === "AbortError") return false;
        // Fall through to stereo prefetch
      }
    }
    const url = this.availableUrls[cue];
    if (!url) return false;
    if (this.bufferCache.has(cue) && this._bufferUrls.get(cue) === url) {
      this._touchStereoLru(cue);
      return true;
    }
    try {
      await this._loadBuffer(cue, url, signal);
      return true;
    } catch (_) {
      return false;
    }
  }

  _schedulePrefetch(cue) {
    this._cancelPrefetch();
    const candidates = (NEXT_TRACKS[cue] || []).filter((id) => {
      if (this._hasStemConfig(id)) {
        return !STEM_IDS.every(s => this.stemBufferCache.has(`${id}:${s}`)) &&
          !STEM_IDS.some(s => this._stemDecoding.has(this.stemsMeta[id].stems[s]));
      }
      return this.availableUrls[id] && !this.bufferCache.has(id) && !this._decoding.has(id);
    });
    if (!candidates.length || !this.context || this.context.state === "closed") return;
    const nextId = candidates[0];
    const run = () => {
      this._prefetchTimer = null;
      if (this.currentTrackId !== cue) return;
      this._prefetchAbort = new AbortController();
      this.prefetch(nextId, this._prefetchAbort.signal);
    };
    const delayMs = this._perf?.prefetchDelayMs ?? 1500;
    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function" && !this._perf?.eco) {
      const handle = window.requestIdleCallback(run, { timeout: delayMs });
      this._prefetchTimer = { idle: true, handle };
    } else {
      const handle = setTimeout(run, delayMs);
      this._prefetchTimer = { idle: false, handle };
    }
  }

  _cancelPrefetch() {
    if (this._prefetchAbort) {
      this._prefetchAbort.abort();
      this._prefetchAbort = null;
    }
    if (!this._prefetchTimer) return;
    if (this._prefetchTimer.idle && typeof window !== "undefined" && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(this._prefetchTimer.handle);
    } else {
      clearTimeout(this._prefetchTimer.handle);
    }
    this._prefetchTimer = null;
  }

  async _prepareStems(cue, signal) {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") throw new Error("AudioContext locked");
    this._ensureBus();

    const spec = this.stemsMeta[cue];
    const buffers = await this._loadAllStems(cue, signal);
    signal.throwIfAborted();

    const loopStart = Number(spec.loopStartFrame) / Number(spec.sampleRate);
    const loopEnd = Number(spec.loopEndFrame) / Number(spec.sampleRate);
    const loopDur = loopEnd - loopStart;
    if (!(loopStart >= 0 && loopDur > 0)) throw new Error("Invalid stem loop points");

    const refLen = buffers[STEM_IDS[0]].length;
    for (const id of STEM_IDS) {
      const buf = buffers[id];
      if (loopEnd > buf.duration + 0.001) throw new Error(`Stem ${id} shorter than loopEnd`);
      if (Math.abs(buf.length - refLen) > 2) throw new Error(`Stem length mismatch: ${id}`);
    }

    const barDurationSec = Number(spec.barDurationSec);
    const barOffsetSec = Number(spec.barOffsetSec) || 0;
    const bpm = Number(spec.bpm) || (60 * (Number(spec.beatsPerBar) || 4)) / barDurationSec;
    const beatsPerBar = Number(spec.beatsPerBar) || 4;

    const now = ctx.currentTime;
    const startAt = now + STEM_START_LEAD_SEC;

    // Assigning .value updates the reported current value immediately (setValueAtTime alone
    // leaves the default 1.0 visible until the next render quantum).
    const fadeGain = ctx.createGain();
    fadeGain.gain.value = 0;
    // 4-stem slots connect directly to masterGain; melody carving runs per-stem rather than squashing to 28%.
    fadeGain.connect(this.masterGain);

    const breakGain = ctx.createGain();
    breakGain.gain.value = 1.0;
    breakGain.connect(fadeGain);

    const carved = this._isCarved();
    const initialTension = this.tensionByTrack.get(cue) || 0;

    const stemGains = {};
    const sources = {};
    let activeSources = STEM_IDS.length;
    let stopped = false;

    const initialStemGain = (id) => {
      if (id === "s4_tension") {
        // If tension is already armed when track begins, enter cleanly at target level (scaled when carved).
        return initialTension * (carved ? MELODY_CARVE_CONFIG.s4_tensionScale : 1.0);
      }
      return carved ? MELODY_CARVE_CONFIG[id] : 1.0;
    };

    for (const id of STEM_IDS) {
      const g = ctx.createGain();
      g.gain.value = initialStemGain(id);
      g.connect(breakGain);
      stemGains[id] = g;

      const src = ctx.createBufferSource();
      src.buffer = buffers[id];
      src.loop = true;
      src.loopStart = loopStart;
      src.loopEnd = loopEnd;
      src.connect(g);
      sources[id] = src;
    }

    const trim = this._gainTrim(cue);

    const posAt = (time) => {
      const elapsed = Math.max(0, time - startAt);
      return elapsed < loopEnd ? elapsed : loopStart + ((elapsed - loopEnd) % loopDur);
    };

    const getNextBarTime = (minLeadSec = TENSION_CONFIG.minLeadSec) => {
      const t = ctx.currentTime;
      const pos = posAt(t);
      const barAnchor = loopStart + barOffsetSec;
      const delta = pos - barAnchor;
      const phase = ((delta % barDurationSec) + barDurationSec) % barDurationSec;
      let rem = barDurationSec - phase;
      if (rem < minLeadSec) rem += barDurationSec;
      return t + rem;
    };

    const getBarClock = () => {
      const t = ctx.currentTime;
      const pos = posAt(t);
      const barAnchor = loopStart + barOffsetSec;
      const rel = pos - barAnchor;
      const barFloat = rel / barDurationSec;
      const currentBar = Math.floor(barFloat);
      const beatInBar = (((barFloat - currentBar) * beatsPerBar) % beatsPerBar + beatsPerBar) % beatsPerBar;
      return {
        bpm,
        beatsPerBar,
        barDurationSec,
        positionSec: pos,
        currentBar,
        beatInBar,
        nextBarTime: getNextBarTime()
      };
    };

    const slot = {
      isStemSlot: true,
      trackId: cue,
      trim,
      fadeGain,
      breakGain,
      stemGains,
      sources,
      startAt,
      loopStart,
      loopEnd,
      barDurationSec,
      bpm,
      beatsPerBar,
      broken: false,
      tensionTarget: initialTension,
      tensionPendingAt: 0,
      tensionPendingFadeSec: TENSION_CONFIG.fadeInSec,
      lastTensionSchedule: null,
      clock() {
        return posAt(ctx.currentTime);
      },
      getNextBarTime,
      getBarClock,
      applyCarve: (isCarved, rampSec = MELODY_CARVE_CONFIG.rampSec) => {
        rampLinear(ctx, stemGains.s1_pad.gain, isCarved ? MELODY_CARVE_CONFIG.s1_pad : 1.0, rampSec);
        rampLinear(ctx, stemGains.s2_pulse.gain, isCarved ? MELODY_CARVE_CONFIG.s2_pulse : 1.0, rampSec);
        rampLinear(ctx, stemGains.s3_melody.gain, isCarved ? MELODY_CARVE_CONFIG.s3_melody : 1.0, rampSec);
        const s4Target = slot.tensionTarget * (isCarved ? MELODY_CARVE_CONFIG.s4_tensionScale : 1.0);
        const tNow = ctx.currentTime;
        if (slot.tensionPendingAt > tNow + 0.01 && slot.tensionTarget > 0) {
          // Preserve pending bar-quantized S4 entrance while updating its destination level.
          const cur = holdParam(stemGains.s4_tension.gain, tNow);
          stemGains.s4_tension.gain.setValueAtTime(cur, slot.tensionPendingAt);
          stemGains.s4_tension.gain.linearRampToValueAtTime(s4Target, slot.tensionPendingAt + slot.tensionPendingFadeSec);
          if (slot.lastTensionSchedule) slot.lastTensionSchedule.targetGain = s4Target;
        } else {
          rampLinear(ctx, stemGains.s4_tension.gain, s4Target, rampSec);
        }
      },
      setTension: (level, { quantize = true, fadeSec } = {}) => {
        const clamped = Math.max(0, Math.min(1, Number(level) || 0));
        if (Math.abs(clamped - slot.tensionTarget) < 1e-6 && slot.lastTensionSchedule) {
          return slot.lastTensionSchedule;
        }
        slot.tensionTarget = clamped;
        const carvedNow = this._isCarved();
        const targetGain = clamped * (carvedNow ? MELODY_CARVE_CONFIG.s4_tensionScale : 1.0);
        const tNow = ctx.currentTime;
        if (quantize && clamped > 0) {
          const at = getNextBarTime();
          const dur = Number.isFinite(fadeSec) ? Math.max(0.05, fadeSec) : TENSION_CONFIG.fadeInSec;
          const cur = holdParam(stemGains.s4_tension.gain, tNow);
          stemGains.s4_tension.gain.setValueAtTime(cur, at);
          stemGains.s4_tension.gain.linearRampToValueAtTime(targetGain, at + dur);
          slot.tensionPendingAt = at;
          slot.tensionPendingFadeSec = dur;
          slot.lastTensionSchedule = {
            scheduledAt: at,
            requestedAt: tNow,
            targetLevel: clamped,
            targetGain,
            fadeSec: dur,
            quantized: true
          };
        } else {
          const dur = Number.isFinite(fadeSec)
            ? Math.max(0.02, fadeSec)
            : (clamped > 0 ? TENSION_CONFIG.fadeInSec : TENSION_CONFIG.fadeOutSec);
          slot.tensionPendingAt = 0;
          rampLinear(ctx, stemGains.s4_tension.gain, targetGain, dur);
          slot.lastTensionSchedule = {
            scheduledAt: tNow,
            requestedAt: tNow,
            targetLevel: clamped,
            targetGain,
            fadeSec: dur,
            quantized: false
          };
        }
        return slot.lastTensionSchedule;
      },
      triggerBreak(dropSec = BREAK_CONFIG.dropSec) {
        slot.broken = true;
        slot.tensionPendingAt = 0;
        rampLinear(ctx, breakGain.gain, 0, Math.max(0.01, dropSec));
      },
      clearBreak(restoreSec = BREAK_CONFIG.restoreSec) {
        slot.broken = false;
        rampLinear(ctx, breakGain.gain, 1.0, Math.max(0.05, restoreSec));
      },
      scheduleStop(when) {
        if (stopped) return;
        for (const src of Object.values(sources)) {
          try { src.stop(when); } catch (_) {}
        }
      },
      stop() {
        if (stopped) return;
        stopped = true;
        for (const src of Object.values(sources)) {
          try { src.stop(); } catch (_) {}
          try { src.disconnect(); } catch (_) {}
        }
        for (const g of Object.values(stemGains)) {
          try { g.disconnect(); } catch (_) {}
        }
        try { breakGain.disconnect(); } catch (_) {}
        try { fadeGain.disconnect(); } catch (_) {}
      }
    };

    for (const src of Object.values(sources)) {
      src.onended = () => {
        try { src.disconnect(); } catch (_) {}
        if (--activeSources === 0) {
          stopped = true;
          for (const g of Object.values(stemGains)) {
            try { g.disconnect(); } catch (_) {}
          }
          try { breakGain.disconnect(); } catch (_) {}
          try { fadeGain.disconnect(); } catch (_) {}
          if (this.fadingSlot === slot) this.fadingSlot = null;
        }
      };
    }

    // Phase-locked simultaneous start across all 4 stems at identical AudioContext timestamp.
    for (const id of STEM_IDS) {
      sources[id].start(startAt);
    }
    return slot;
  }

  async _prepareStereo(cue, url, signal) {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") throw new Error("AudioContext locked");
    this._ensureBus();

    const buffer = await this._loadBuffer(cue, url, signal);
    signal.throwIfAborted();

    const loop = this.loops[cue];
    if (loop && !(loop.start >= 0 && loop.start < loop.end && loop.end <= buffer.duration)) {
      throw new Error("Invalid loop points");
    }

    const fadeGain = ctx.createGain();
    fadeGain.gain.setValueAtTime(0, ctx.currentTime);
    fadeGain.connect(this.duckGain);

    const breakGain = ctx.createGain();
    breakGain.gain.setValueAtTime(1.0, ctx.currentTime);
    breakGain.connect(fadeGain);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    if (loop) {
      source.loopStart = loop.start;
      source.loopEnd = loop.end;
    }
    source.connect(breakGain);

    const start = ctx.currentTime;
    const trim = this._gainTrim(cue);
    let stopped = false;

    const slot = {
      isStemSlot: false,
      trackId: cue,
      trim,
      fadeGain,
      breakGain,
      source,
      broken: false,
      clock() {
        const t = Math.max(0, ctx.currentTime - start);
        if (loop) {
          return t < loop.end ? t : loop.start + (t - loop.end) % (loop.end - loop.start);
        }
        return buffer.duration > 0 ? t % buffer.duration : t;
      },
      triggerBreak(dropSec = BREAK_CONFIG.dropSec) {
        slot.broken = true;
        rampLinear(ctx, breakGain.gain, 0, Math.max(0.01, dropSec));
      },
      clearBreak(restoreSec = BREAK_CONFIG.restoreSec) {
        slot.broken = false;
        rampLinear(ctx, breakGain.gain, 1.0, Math.max(0.05, restoreSec));
      },
      scheduleStop(when) {
        if (stopped) return;
        try {
          source.stop(when);
        } catch (_) {}
      },
      stop() {
        if (stopped) return;
        stopped = true;
        try {
          source.stop();
        } catch (_) {}
        try {
          source.disconnect();
        } catch (_) {}
        try {
          breakGain.disconnect();
        } catch (_) {}
        try {
          fadeGain.disconnect();
        } catch (_) {}
      }
    };

    source.onended = () => {
      stopped = true;
      try {
        source.disconnect();
      } catch (_) {}
      try {
        breakGain.disconnect();
      } catch (_) {}
      try {
        fadeGain.disconnect();
      } catch (_) {}
      if (this.fadingSlot === slot) this.fadingSlot = null;
    };

    source.start(start);
    return slot;
  }

  /**
   * cue: "keep" | "silent" | trackId (e.g. "waltz", "theme", "plaza", "underfield", "dungeon", "duel")
   */
  async _prepare(cue, url, signal) {
    if (this._hasStemConfig(cue)) {
      try {
        return await this._prepareStems(cue, signal);
      } catch (err) {
        if (signal?.aborted) throw err;
        console.warn("BGM stems fallback to stereo:", cue, err);
        if (!url) throw err;
      }
    }
    return this._prepareStereo(cue, url, signal);
  }

  // VLC owns the sound now. Unmuting after a quick abort must not revive a fade.
  stopAll() {
    this.pending?.abort();
    this.pending = null;
    this._cancelPrefetch();
    if (this._fadeTimer !== null) clearTimeout(this._fadeTimer);
    this._fadeTimer = null;
    this.activeSlot?.stop();
    this.fadingSlot?.stop();
    this.activeSlot = this.fadingSlot = null;
    this.currentTrackId = null;
    this.broken = false;
    this._emit();
  }

  async transitionTo(cue) {
    if (!cue || cue === "keep") return;
    this.pending?.abort();
    this.pending = null;
    this._cancelPrefetch();

    if (cue === "silent") {
      this.broken = false;
      if (this.activeSlot) this._crossfade(null);
      this.currentTrackId = null;
      this._emit();
      return;
    }
    if (cue === this.currentTrackId && this.activeSlot) {
      this._emit();
      return;
    }
    const url = this.availableUrls[cue];
    if (!url && !this._hasStemConfig(cue)) {
      this._emit("missing");
      return;
    }

    // Keep playing while loading. A later selection or blackout wins.
    const request = new AbortController();
    this.pending = request;
    this._emit("loading");
    try {
      if (!this.context) this.unlock();
      if (this.context?.state === "suspended") await this.context.resume();
      request.signal.throwIfAborted();
      const incoming = await this._prepare(cue, url, request.signal);
      if (request.signal.aborted) {
        incoming.stop();
        return;
      }
      this.pending = null;
      this.unlocked = true;
      this.broken = false;
      this.currentTrackId = cue;
      this._crossfade(incoming);
      this._schedulePrefetch(cue);
      this._emit("playing");
    } catch (error) {
      if (request.signal.aborted) return;
      this.pending = null;
      console.warn("BGM", cue, error);
      this._emit(error.name === "NotAllowedError" || !this.unlocked ? "blocked" : "failed");
    }
  }

  _crossfade(incoming) {
    if (this._fadeTimer !== null) {
      clearTimeout(this._fadeTimer);
      this._fadeTimer = null;
    }
    this.fadingSlot?.stop();
    const outgoing = this.activeSlot;
    this.fadingSlot = outgoing;
    this.activeSlot = incoming;

    const ctx = this.context;
    const durSec = Math.max(0.15, this.crossfadeSec);

    if (ctx) {
      const now = ctx.currentTime;
      if (incoming && outgoing) {
        const outStart = holdParam(outgoing.fadeGain.gain, now);
        rampEqualPower(ctx, outgoing.fadeGain.gain, outStart, 0, durSec, false);
        rampEqualPower(ctx, incoming.fadeGain.gain, 0, incoming.trim, durSec, true);
      } else if (incoming) {
        rampLinear(ctx, incoming.fadeGain.gain, incoming.trim, durSec);
      } else if (outgoing) {
        rampLinear(ctx, outgoing.fadeGain.gain, 0, durSec);
      }

      if (outgoing) {
        outgoing.scheduleStop(now + durSec + 0.02);
        this._fadeTimer = setTimeout(() => {
          this._fadeTimer = null;
          if (this.fadingSlot === outgoing) {
            outgoing.stop();
            this.fadingSlot = null;
          }
        }, Math.ceil(durSec * 1000) + 40);
      }
    } else if (outgoing) {
      outgoing.stop();
      this.fadingSlot = null;
    }
  }

  _emit(status) {
    const meta = this.currentTrackId ? this.tracksMeta[this.currentTrackId] : null;
    this.onChange({
      trackId: this.currentTrackId,
      trackName: meta ? meta.name : "無音（待機）",
      volume: this.volume,
      muted: this.muted,
      ducked: this.ducked,
      broken: this.broken,
      stemMode: Boolean(this.activeSlot?.isStemSlot),
      unlocked: this.unlocked,
      status: status || (this.currentTrackId ? (this.availableUrls[this.currentTrackId] || this._hasStemConfig(this.currentTrackId) ? "playing" : "missing") : "silent")
    });
  }
}
