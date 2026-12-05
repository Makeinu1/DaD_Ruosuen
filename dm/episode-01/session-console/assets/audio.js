/**
 * スイッチャー自動連動型シンプル BGM エンジン
 * - 同じ曲が割り当てられている画同士では継続再生（頭出ししない）
 * - 別曲への切替時は 2.0 秒クロスフェード
 * - 黒画面 [B] / silent 指定時は 2.0 秒フェードアウト
 * - 読み上げ用ダッキング [D]・ミュート [M] 対応
 */
export class BgmEngine {
  constructor({ crossfadeSec = 2.0, duckingGain = 0.25, onChange = () => {} } = {}) {
    this.crossfadeSec = crossfadeSec;
    this.duckingGain = duckingGain;
    this.onChange = onChange;

    this.tracksMeta = {};
    this.availableUrls = {};
    this.currentTrackId = null;
    this.volume = 0.65;
    this.muted = false;
    this.ducked = false;
    this.unlocked = false;

    this.slotA = this._createSlot();
    this.slotB = this._createSlot();
    this.activeSlot = null;
    this._fadeRaf = null;
  }

  _createSlot() {
    const el = new Audio();
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;
    return { el, trackId: null, baseGain: 0 };
  }

  configure(tracksMeta, availableUrls) {
    this.tracksMeta = tracksMeta || {};
    this.availableUrls = availableUrls || {};
    this._emit();
  }

  _targetGain() {
    if (this.muted) return 0;
    return this.volume * (this.ducked ? this.duckingGain : 1.0);
  }

  _applyInstantGains() {
    const g = this._targetGain();
    if (this.activeSlot) {
      this.activeSlot.el.volume = Math.max(0, Math.min(1, this.activeSlot.baseGain * g));
    }
    const other = this.activeSlot === this.slotA ? this.slotB : this.slotA;
    if (other) {
      other.el.volume = Math.max(0, Math.min(1, other.baseGain * g));
    }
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

  toggleDucking() {
    this.ducked = !this.ducked;
    this._applyInstantGains();
    this._emit();
  }

  /**
   * cue: "keep" | "silent" | trackId (e.g. "m06", "city_secrets", "quiet_road")
   */
  transitionTo(cue) {
    if (!cue || cue === "keep") return;

    if (cue === "silent") {
      this.currentTrackId = null;
      this._crossfade(this.activeSlot, null);
      this._emit();
      return;
    }

    if (cue === this.currentTrackId && this.activeSlot && !this.activeSlot.el.paused) {
      return; // Same track already playing — keep seamlessly
    }

    const url = this.availableUrls[cue];
    if (!url) {
      // Track binary not placed locally yet — fade out previous gently and notify status
      this.currentTrackId = cue;
      this._crossfade(this.activeSlot, null);
      this._emit("missing");
      return;
    }

    const incoming = this.activeSlot === this.slotA ? this.slotB : this.slotA;
    const outgoing = this.activeSlot;

    incoming.trackId = cue;
    incoming.baseGain = 0;
    if (incoming.el.getAttribute("src") !== url) {
      incoming.el.src = url;
    }
    incoming.el.currentTime = 0;
    incoming.el.volume = 0;

    const p = incoming.el.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        this.unlocked = true;
        this.currentTrackId = cue;
        this.activeSlot = incoming;
        this._crossfade(outgoing, incoming);
        this._emit("playing");
      }).catch(() => {
        this.currentTrackId = cue;
        this._emit("blocked");
      });
    } else {
      this.unlocked = true;
      this.currentTrackId = cue;
      this.activeSlot = incoming;
      this._crossfade(outgoing, incoming);
      this._emit("playing");
    }
  }

  _crossfade(outSlot, inSlot) {
    if (this._fadeRaf) cancelAnimationFrame(this._fadeRaf);
    const durMs = Math.max(150, this.crossfadeSec * 1000);
    const start = performance.now();
    const outStartGain = outSlot ? outSlot.baseGain : 0;

    const step = (now) => {
      const t = Math.min(1, (now - start) / durMs);
      const g = this._targetGain();
      if (outSlot && outSlot !== inSlot) {
        outSlot.baseGain = outStartGain * (1 - t);
        outSlot.el.volume = Math.max(0, Math.min(1, outSlot.baseGain * g));
        if (t >= 1) {
          outSlot.el.pause();
          outSlot.baseGain = 0;
        }
      }
      if (inSlot) {
        inSlot.baseGain = t;
        inSlot.el.volume = Math.max(0, Math.min(1, inSlot.baseGain * g));
      }
      if (t < 1) {
        this._fadeRaf = requestAnimationFrame(step);
      } else {
        this._fadeRaf = null;
      }
    };
    this._fadeRaf = requestAnimationFrame(step);
  }

  _emit(status) {
    const meta = this.currentTrackId ? this.tracksMeta[this.currentTrackId] : null;
    this.onChange({
      trackId: this.currentTrackId,
      trackName: meta ? meta.name : "無音（待機）",
      volume: this.volume,
      muted: this.muted,
      ducked: this.ducked,
      status: status || (this.currentTrackId ? (this.availableUrls[this.currentTrackId] ? "playing" : "missing") : "silent")
    });
  }
}
