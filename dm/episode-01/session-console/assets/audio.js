/**
 * スイッチャー自動連動型シンプル BGM エンジン（v2.0）
 * - 同じ曲が割り当てられている画同士では継続再生（頭出ししない）
 * - 別曲への切替時は 2.0 秒クロスフェード
 * - 黒画面 [B] / silent 指定時は 2.0 秒フェードアウト
 * - 読み上げ用ダッキング [D]（0.4 秒滑らかフェード）・ミュート [M] 対応
 * - 開演前の音声解禁 unlock() 対応
 */
export class BgmEngine {
  constructor({ crossfadeSec = 2.0, duckingGain = 0.28, duckRampMs = 400, onChange = () => {} } = {}) {
    this.crossfadeSec = crossfadeSec;
    this.duckingGain = duckingGain;
    this.duckRampMs = duckRampMs;
    this.onChange = onChange;

    this.tracksMeta = {};
    this.availableUrls = {};
    this.currentTrackId = null;
    this.volume = 0.65;
    this.muted = false;
    this.ducked = false;
    this.speaking = false;
    this.unlocked = false;
    this.context = null;

    this._duckFactor = 1.0;
    this._duckRaf = null;

    this.pending = null;
    this.fadingSlot = null;
    this.activeSlot = null;
    this._fadeRaf = null;
  }

  configure(tracksMeta, availableUrls, loops = {}) {
    this.loops = loops;
    this.tracksMeta = tracksMeta || {};
    this.availableUrls = availableUrls || {};
    this._emit();
  }

  unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!this.context) {
          this.context = new AC();
          const src = this.context.createBufferSource();
          src.buffer = this.context.createBuffer(1, 1, 22050);
          src.connect(this.context.destination);
          src.onended = () => src.disconnect();
          src.start();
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

  _targetGain() {
    if (this.muted) return 0;
    return this.volume * this._duckFactor;
  }

  _applyInstantGains() {
    const g = this._targetGain();
    for (const slot of [this.activeSlot, this.fadingSlot]) {
      if (slot) slot.setGain(slot.baseGain * g);
    }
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
    if (this._duckRaf) cancelAnimationFrame(this._duckRaf);
    const startVal = this._duckFactor;
    const startTime = performance.now();
    const dur = Math.max(60, this.duckRampMs);

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / dur);
      this._duckFactor = startVal + (target - startVal) * t;
      this._applyInstantGains();
      if (t < 1) {
        this._duckRaf = requestAnimationFrame(step);
      } else {
        this._duckFactor = target;
        this._duckRaf = null;
      }
    };
    this._duckRaf = requestAnimationFrame(step);
  }

  /**
   * cue: "keep" | "silent" | trackId (e.g. "m06", "city_secrets", "quiet_road")
   */
  async _prepare(cue, url, signal) {
    const loop = this.loops[cue];
    if (!loop) {
      // Keep the original title clock and whole-file playback for Waltz/Cover.
      const el = new Audio(url);
      el.volume = 0;
      el.loop = true;
      signal.addEventListener("abort", () => el.pause(), { once: true });
      await el.play();
      return {
        clock: () => el.currentTime,
        setGain: value => { el.volume = value; },
        stop: () => el.pause()
      };
    }

    const ctx = this.context;
    if (!ctx || ctx.state !== "running") throw new Error("AudioContext locked");
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error("BGM " + response.status);
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    signal.throwIfAborted();
    if (!(loop.start >= 0 && loop.start < loop.end && loop.end <= buffer.duration)) {
      throw new Error("Invalid loop points");
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = loop.start;
    source.loopEnd = loop.end;
    source.connect(gain);
    const start = ctx.currentTime;
    source.start(start);
    return {
      clock() {
        const t = ctx.currentTime - start;
        return t < loop.end ? t : loop.start + (t - loop.end) % (loop.end - loop.start);
      },
      setGain: value => { gain.gain.value = value; },
      stop() {
        source.stop();
        source.disconnect();
        gain.disconnect();
      }
    };
  }

  // VLC owns the sound now. Unmuting after a quick abort must not revive a fade.
  stopAll() {
    this.pending?.abort();
    this.pending = null;
    if (this._fadeRaf !== null) cancelAnimationFrame(this._fadeRaf);
    this._fadeRaf = null;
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
      if (this.loops[cue] && this.context?.state === "suspended") await this.context.resume();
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
      this._emit("playing");
    } catch (error) {
      if (request.signal.aborted) return;
      this.pending = null;
      console.warn("BGM", cue, error);
      this._emit(error.name === "NotAllowedError" || !this.unlocked ? "blocked" : "failed");
    }
  }

  _crossfade(incoming) {
    if (this._fadeRaf) cancelAnimationFrame(this._fadeRaf);
    this.fadingSlot?.stop();
    this.fadingSlot = this.activeSlot;
    this.activeSlot = incoming;
    if (incoming) incoming.baseGain = 0;
    const initial = this.fadingSlot?.baseGain ?? 0;
    const start = performance.now();
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / Math.max(150, this.crossfadeSec * 1000));
      if (this.fadingSlot) this.fadingSlot.baseGain = initial * (1 - t);
      if (incoming) incoming.baseGain = t;
      this._applyInstantGains();
      if (t < 1) {
        this._fadeRaf = requestAnimationFrame(step);
      } else {
        this.fadingSlot?.stop();
        this.fadingSlot = null;
        this._fadeRaf = null;
      }
    };
    step();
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
