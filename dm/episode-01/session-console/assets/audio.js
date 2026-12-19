/**
 * スイッチャー自動連動型シンプル BGM エンジン（v2.1）
 * - 全6曲を Web Audio GainNode 統一経路＋曲別 gainTrim で再生（MP3原本は無改変）
 * - AudioBuffer キャッシュ＋次曲アイドル先読みにより 2 回目以降の切替をゼロ遅延化
 * - 同じ曲が割り当てられている画同士では継続再生（頭出ししない）
 * - 別曲への切替時は Web Audio ハードウェアランプで 2.0 秒イコールパワークロスフェード
 * - 黒画面 [B] / silent 指定時は 2.0 秒フェードアウト（タブ非表示時も完走）
 * - 読み上げ用ダッキング [D]（0.4 秒 Web Audio ランプ）・ミュート [M] 対応
 * - 開演前の音声解禁 unlock() および未初期化時の自動 unlock() 試行に対応
 */
const NEXT_TRACKS = {
  waltz: ["theme", "plaza"],
  theme: ["plaza", "underfield"],
  plaza: ["underfield", "dungeon"],
  underfield: ["dungeon", "theme", "plaza"],
  dungeon: ["duel", "underfield"],
  duel: ["dungeon", "underfield"]
};

const FADE_CURVE_STEPS = 16;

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
    this.currentTrackId = null;
    this.volume = 0.65;
    this.muted = false;
    this.ducked = false;
    this.speaking = false;
    this.unlocked = false;
    this.context = null;
    this.masterGain = null;
    this.duckGain = null;

    this._duckFactor = 1.0;

    this.bufferCache = new Map();
    this._bufferUrls = new Map();
    this._decoding = new Map();
    this._prefetchTimer = null;

    this.pending = null;
    this.fadingSlot = null;
    this.activeSlot = null;
    this._fadeTimer = null;
  }

  configure(tracksMeta, availableUrls, loops = {}) {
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
    this._rampDuckFactor(this.ducked || this.speaking ? this.duckingGain : 1);
    this._emit();
  }

  // A voice run may end while the DM still wants a quiet room (D).
  setSpeaking(active) {
    if (this.speaking === active) return;
    this.speaking = active;
    this._rampDuckFactor(this.ducked || this.speaking ? this.duckingGain : 1);
    this._emit();
  }

  _rampDuckFactor(target) {
    this._duckFactor = target;
    if (!this.context || !this.duckGain) return;
    const durSec = Math.max(0.06, this.duckRampMs / 1000);
    rampLinear(this.context, this.duckGain.gain, target, durSec);
  }

  async _loadBuffer(cue, url, signal) {
    if (this.bufferCache.has(cue) && this._bufferUrls.get(cue) === url) {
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
        return buffer;
      })().finally(() => {
        if (this._decoding.get(cue) === task) this._decoding.delete(cue);
      });
      this._decoding.set(cue, task);
    }

    if (!signal) return task;
    if (signal.aborted) {
      signal.throwIfAborted();
    }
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

  async prefetch(cue) {
    if (!cue || !this.context || this.context.state === "closed") return false;
    const url = this.availableUrls[cue];
    if (!url) return false;
    if (this.bufferCache.has(cue) && this._bufferUrls.get(cue) === url) return true;
    try {
      await this._loadBuffer(cue, url, null);
      return true;
    } catch (_) {
      return false;
    }
  }

  _schedulePrefetch(cue) {
    this._cancelPrefetch();
    const candidates = (NEXT_TRACKS[cue] || []).filter(
      (id) => this.availableUrls[id] && !this.bufferCache.has(id) && !this._decoding.has(id)
    );
    if (!candidates.length || !this.context || this.context.state === "closed") return;
    const nextId = candidates[0];
    const run = () => {
      this._prefetchTimer = null;
      if (this.currentTrackId !== cue) return;
      this.prefetch(nextId);
    };
    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(run, { timeout: 1500 });
      this._prefetchTimer = { idle: true, handle };
    } else {
      const handle = setTimeout(run, 400);
      this._prefetchTimer = { idle: false, handle };
    }
  }

  _cancelPrefetch() {
    if (!this._prefetchTimer) return;
    if (this._prefetchTimer.idle && typeof window !== "undefined" && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(this._prefetchTimer.handle);
    } else {
      clearTimeout(this._prefetchTimer.handle);
    }
    this._prefetchTimer = null;
  }

  /**
   * cue: "keep" | "silent" | trackId (e.g. "waltz", "theme", "plaza", "underfield", "dungeon", "duel")
   */
  async _prepare(cue, url, signal) {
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

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    if (loop) {
      source.loopStart = loop.start;
      source.loopEnd = loop.end;
    }
    source.connect(fadeGain);

    const start = ctx.currentTime;
    const trim = this._gainTrim(cue);
    let stopped = false;

    const slot = {
      trackId: cue,
      trim,
      fadeGain,
      source,
      clock() {
        const t = Math.max(0, ctx.currentTime - start);
        if (loop) {
          return t < loop.end ? t : loop.start + (t - loop.end) % (loop.end - loop.start);
        }
        return buffer.duration > 0 ? t % buffer.duration : t;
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
        fadeGain.disconnect();
      } catch (_) {}
      if (this.fadingSlot === slot) this.fadingSlot = null;
    };

    source.start(start);
    return slot;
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
    this._emit();
  }

  async transitionTo(cue) {
    if (!cue || cue === "keep") return;
    this.pending?.abort();
    this.pending = null;
    this._cancelPrefetch();

    if (cue === "silent") {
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
    if (!url) {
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
      unlocked: this.unlocked,
      status: status || (this.currentTrackId ? (this.availableUrls[this.currentTrackId] ? "playing" : "missing") : "silent")
    });
  }
}
