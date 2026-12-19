import { FOLEY, loadFoley } from "./foley.js";

// A preset owns one timer and a bus for finite sounds. No standing broadband bed:
// a quiet cue or BGM-only playback must not have an added noise floor.
const lake = { events: ["lakeDrop", "ripple"] };
const presets = {
  "E01-ST-001": { events: ["bird", "cart", "bell"] },
  "E01-ST-002": { events: ["log", "mug", "floorboard"] },
  "E01-ST-019": { events: ["page", "pen", "hallSteps"] },
  "E01-ST-021": { events: ["glass", "page", "distantDrop"] },
  "E01-ST-003": { events: ["pulley", "coldDraft"] },
  "E01-ST-023": { events: ["horn", "timber", "highWind"] },
  "E01-ST-024": { events: ["cart", "mug", "hallSteps"] },
  "E01-ST-004": { events: ["drop", "hallSteps", "lantern"] },
  "E01-ST-005": { events: ["gravelSteps", "cart", "distantDrop"] },
  "E01-ST-006": { level: 0.45, minGap: 46, events: ["pebbles", "distantDrop", "draft"] },
  "E01-ST-007v": { events:["draft","pebbles"] },
  "E01-ST-008": { events:["heavyDrop","pebbles"] },
  "E01-ST-009v": { events:["heavyDrop","distantDrop"] },
  "E01-ST-012v": { events:["heavyDrop","drop","distantDrop"] },
  lake,
  ripples: { ...lake, events: ["ripple"] },
  "E01-ST-017": { events: ["fold", "clock", "floorboard"] }
};

const manual = {
  "E01-ST-023": { sound: "horn", label: "汽笛だけ鳴らす" },
  "E01-ST-008": { sound: "labored", label: "奥の息遣い" },
  "E01-ST-009v": { sound: "growl", label: "🐺 巨狼の低い唸り声" },
  lake: { sound: "whale", label: "🐋 鯨の低い遠鳴り" }
};
export function manualSoundLabel(presetId) {
  return manual[presetId]?.label;
}

const between = (low, high) => low + Math.random() * (high - low);

function waterDrop(v, at, hz, level, tail) {
  v.tone(at, 0.085, hz * 0.72, level, { end: hz * 1.38 });
  v.tone(at + 0.035, tail, hz, level * 0.54, { end: hz * 0.98 });
}
function creak(v, at, hz, length, level) {
  v.noise(at, length, hz * 4, level, { end: hz * 2, attack: length * 0.28, q: 3.5 });
  v.tone(at, length, hz, level * 0.46, { wave: "triangle", end: hz * 0.69, attack: length * 0.31 });
}
function steps(v, gravel) {
  const pace = between(0.43, 0.62);
  for (let i = 0; i < 3; i++) {
    const at = i * pace, level = 0.13 - i * 0.024;
    v.step(i, at);
    v.tone(at, 0.16, 102, level, { end: 62 });
    v.noise(at + 0.02, gravel ? 0.21 : 0.12, gravel ? 1850 : 480, level * 1.4);
    if (!gravel) v.tone(at + 0.13, 0.24, 87, level * 0.24);
  }
}

const sounds = {
  bird(v) {
    v.tone(0, 0.15, 3490, 0.085, { end: 4310, attack: 0.035 });
    v.tone(0.23, 0.11, 4060, 0.065, { end: 3620, attack: 0.02 });
  },
  cart(v) {
    creak(v, 0, 161, 0.83, 0.15);
    creak(v, 0.94, 148, 0.65, 0.10);
    v.noise(0.2, 1.48, 142, 0.22, { attack: 0.4 });
  },
  bell(v) {
    v.tone(0, 2.9, 336, 0.092);
    v.tone(0, 1.54, 858, 0.036);
    v.tone(0, 0.68, 1331, 0.018);
  },
  log(v) {
    v.noise(0, 0.043, 2120, 0.39);
    v.noise(0.067, 0.026, 3180, 0.16);
    v.tone(0, 0.08, 148, 0.075, { end: 96 });
  },
  mug(v) {
    v.tone(0, 0.13, 270, 0.21, { end: 157, wave: "triangle" });
    v.noise(0, 0.07, 720, 0.24);
  },
  floorboard(v) { creak(v, 0, 191, 0.62, 0.19); },
  page(v) {
    v.noise(0, 0.34, 1950, 0.29, { end: 3740, attack: 0.12 });
    v.noise(0.24, 0.12, 1160, 0.18);
  },
  pen(v) {
    for (const at of [0, 0.19, 0.46, 0.58]) {
      v.noise(at, between(0.05, 0.14), 2720, 0.16, { end: 1920, q: 2 });
    }
  },
  hallSteps(v) { steps(v, false); },
  gravelSteps(v) { steps(v, true); },
  glass(v) {
    v.tone(0, 1.05, 1850, 0.085);
    v.tone(0, 0.49, 3140, 0.037);
  },
  distantDrop(v) { waterDrop(v, 0, 781, 0.075, 0.72); },
  drop(v) { waterDrop(v, 0, 1030, 0.13, 0.41); },
  heavyDrop(v) {
    waterDrop(v, 0, 390, 0.16, 0.76);
    v.noise(0.025, 0.13, 610, 0.14);
  },
  lakeDrop(v) {
    waterDrop(v, 0, 1180, 0.14, 1.65);
    waterDrop(v, 0.37, 1180, 0.034, 1.9);
    v.tone(0.78, 2.15, 1176, 0.012);
  },
  ripple(v) {
    v.noise(0, 2.9, 690, 0.20, { end: 1120, attack: 1.1 });
    v.noise(1.82, 1.5, 1420, 0.12, { end: 660, attack: 0.42 });
  },
  scoop(v) {
    v.noise(0,.36,861,.23,{end:362,attack:.09});
    v.tone(.11,.23,185,.096,{end:134,wave:"triangle"});
  },
  grate(v) {
    for (const [at,hz,level] of [[0,318,.186],[.073,481,.128],[.19,264,.093]]) {
      v.tone(at,.29,hz,level,{end:hz*.81,wave:"triangle"});
      v.noise(at,.14,hz*4.1,level*.92);
    }
    v.noise(.08,1.43,217,.28,{end:609,attack:.24});
    v.tone(.09,1.1,99,.15,{end:58,attack:.17});
  },
  chain(v) {
    v.noise(0,2.13,397,.29,{end:217,attack:.62});
    for (let i=0;i<6;i++) {
      const k=Math.sin(Math.PI*(i+1)/7);
      v.tone(i*.196,.22,372-i*12,.09*k,{end:246,wave:"triangle"});
      v.noise(i*.196,.145,1387,.17*k);
    }
  },
  crease(v) {
    v.noise(.14,1.04,2470,.19,{end:1120,attack:.43});
    v.noise(1.12,.085,811,.10);
    v.noise(1.83,1.3,1490,.105,{end:2260,attack:.42});
  },
  pulley(v) {
    v.noise(0, 0.12, 390, 0.34);
    v.tone(0, 0.22, 98, 0.18, { end: 69 });
    creak(v, 0.18, 272, 0.94, 0.21);
  },
  coldDraft(v) { v.noise(0, 2.7, 360, 0.36, { end: 610, attack: 0.96 }); },
  highWind(v) { v.noise(0, 3.5, 1380, 0.15, { end: 780, attack: 1.35 }); },
  draft(v) { v.noise(0, 1.95, 680, 0.23, { end: 960, attack: 0.78 }); },
  timber(v) { creak(v, 0, 107, 1.52, 0.25); },
  horn(v) {
    v.tone(0, 3.4, 99, 0.24, { end: 96, wave: "triangle", attack: 0.28 });
    v.tone(0.08, 2.86, 148, 0.093, { end: 144, attack: 0.26 });
    v.tone(0.53, 3.12, 98, 0.046, { end: 96, attack: 0.68 });
    // Subtle 250Hz-1.2kHz harmonic presence and steam onset for small tabletop speakers.
    v.tone(0, 2.6, 297, 0.095, { end: 288, wave: "triangle", attack: 0.14 });
    v.tone(0.02, 2.1, 495, 0.052, { end: 480, attack: 0.12 });
    v.noise(0, 0.38, 760, 0.075, { end: 520, attack: 0.035, q: 2.2 });
  },
  lantern(v) {
    v.noise(0, 0.06, 1970, 0.19);
    v.tone(0.055, 0.28, 1530, 0.08);
    v.tone(0.15, 0.16, 2160, 0.043);
  },
  pebbles(v) {
    for (const [at, hz, level] of [[0, 720, 0.14], [0.17, 953, 0.10], [0.29, 810, 0.06]]) {
      v.noise(at, 0.045, hz * 1.8, level);
      v.tone(at, 0.075, hz, level * 0.72, { end: hz * 0.76, wave: "triangle" });
    }
  },
  breath(v) { v.noise(0, 1.4, 177, 0.37, { end: 294, attack: 0.43 }); },
  labored(v) {
    // An uneven breath, a catch in the throat, then a claw on stone.
    v.noise(0,1.24,216,.36,{end:373,attack:.42});
    v.noise(1.36,.83,303,.31,{end:142,attack:.14});
    for(const t of [2.36,2.58]) {
      v.noise(t,.21,361,.16,{end:178,attack:.027,q:1.2});
      v.tone(t,.17,112,.064,{end:74,wave:"triangle"});
    }
    v.noise(3.15,.42,1250,.08,{end:715,attack:.08,q:2.6});
  },
  growl(v) {
    v.tone(0, 1.8, 75, 0.19, { end: 49, wave: "triangle", attack: 0.18 });
    v.noise(0, 1.72, 193, 0.48, { end: 116, attack: 0.24 });
    for (let i = 0; i < 15; i++) {
      v.noise(0.10 + i * 0.076, 0.13, between(190, 310), 0.26 * Math.sin(Math.PI * (i + 1) / 16));
    }
    // Subtle 250Hz-1.2kHz throat formant and snarl attack for small tabletop speakers.
    v.tone(0, 1.5, 300, 0.085, { end: 210, wave: "triangle", attack: 0.10 });
    v.noise(0, 0.45, 780, 0.19, { end: 420, attack: 0.03, q: 1.9 });
    v.noise(0.08, 1.35, 520, 0.16, { end: 320, attack: 0.12, q: 1.7 });
  },
  whale(v) {
    v.tone(0, 2.5, 64, 0.23, { end: 93, attack: 0.62 });
    v.tone(1.52, 3.5, 91, 0.19, { end: 57, attack: 0.55 });
    v.tone(0.35, 3.8, 132, 0.069, { end: 168, attack: 1.05 });
    // Subtle 250Hz-1.2kHz resonant overtones and clear onset for small tabletop speakers.
    v.tone(0.06, 2.4, 256, 0.058, { end: 372, wave: "triangle", attack: 0.22 });
    v.tone(0.28, 3.1, 528, 0.028, { end: 672, attack: 0.35 });
    v.tone(1.52, 3.2, 364, 0.044, { end: 228, wave: "triangle", attack: 0.28 });
    v.noise(0.04, 0.65, 680, 0.045, { end: 440, attack: 0.08, q: 3.2 });
  },
  manastone(v) {
    // Egg-sized dense crystalline stone hitting cave rock and rolling to a stop (fallback synthesis).
    v.tone(0, 0.22, 240, 0.36, { end: 115, wave: "triangle", attack: 0.005 });
    v.noise(0, 0.14, 880, 0.42, { end: 460, attack: 0.004, q: 1.2 });
    v.tone(0.01, 0.85, 1140, 0.14, { end: 1110, attack: 0.006 });
    v.tone(0.015, 0.55, 680, 0.10, { end: 660, attack: 0.006 });
    for (const [at, hz, level] of [[0.18, 620, 0.28], [0.32, 740, 0.24], [0.47, 680, 0.20], [0.64, 590, 0.15]]) {
      v.noise(at, 0.075, hz * 1.45, level, { q: 1.5 });
      v.tone(at, 0.10, hz, level * 0.72, { end: hz * 0.78, wave: "triangle", attack: 0.004 });
    }
  },
  fold(v) {
    v.noise(0, 0.22, 1680, 0.25, { end: 980, attack: 0.055 });
    v.noise(0.27, 0.38, 2860, 0.19, { end: 1990, attack: 0.15 });
  },
  cloth(v) { sounds.fold(v); },
  clock(v) {
    for (let i = 0; i < 4; i++) v.tone(i * 0.56, 0.035, i % 2 ? 1270 : 1540, 0.065, { wave: "triangle" });
  }
};

function ramp(ctx, param, target, seconds) {
  const now = ctx.currentTime;
  const current = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(current, now);
  param.linearRampToValueAtTime(target, now + seconds);
}

// The rehearsal comparison uses the same renderer as the DM window.
export function playSound({ ctx, buffer, playing, mix, pickSample }, bus, name) {
  // Take a snapshot. Loading an asset must never enqueue or restart an old cue.
  const recipe = pickSample && mix.foley !== false && FOLEY[name];
  const contacts = [];
  const pan = ctx.createStereoPanner(), gain = ctx.createGain();
  const pitch = between(0.90, 1.10), start = ctx.currentTime;
  // Place foreground sounds at their point of origin on the projected painting.
  const position={scoop:.35,grate:.47,chain:-.64,crease:-.12,horn:.56,whale:0,growl:.14,manastone:-.08}[name];
  pan.pan.setValueAtTime(position??between(-.58,.58), start);
  if(name==="horn")pan.pan.linearRampToValueAtTime(.27,start+3.4);
  gain.gain.value = between(0.65, 0.93);
  gain.connect(pan).connect(bus);
  let voices = 0, endTime = start;

  function track(source, end, ...nodes) {
    voices++;
    playing.add(source);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
      for (const node of nodes) node?.disconnect();
      if (--voices === 0) { gain.disconnect(); pan.disconnect(); }
    };
    endTime = Math.max(endTime, end);
  }

  function voice(isNoise, at, duration, hz, level, options = {}) {
    const when = start + at, end = when + duration;
    const source = isNoise ? ctx.createBufferSource() : ctx.createOscillator();
    let filter;
    if (isNoise) {
      source.buffer = buffer;
      source.loop = true;
      filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = options.q || 0.85;
      source.connect(filter);
    } else source.type = options.wave || "sine";
    const frequency = isNoise ? filter.frequency : source.frequency;
    frequency.setValueAtTime(hz * pitch, when);
    if (options.end) frequency.exponentialRampToValueAtTime(options.end * pitch, end);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(level * (recipe ? recipe.body : 1), when + (options.attack || 0.009));
    env.gain.exponentialRampToValueAtTime(0.00002, end);
    (filter || source).connect(env).connect(gain);
    track(source, end, filter, env);
    if (isNoise) source.start(when, between(0, buffer.duration));
    else source.start(when);
    source.stop(end);
  }
  sounds[name]({
    tone: (...args) => voice(false, ...args),
    noise: (...args) => voice(true, ...args),
    step(i, at) {
      if (recipe) contacts.push([recipe.steps[i % 2], at, recipe.gain * (1 - .18 * i), recipe.rate]);
    }
  });
  if (recipe) {
    for (const [group, at, level, speed] of recipe.layers || contacts) {
      const source = ctx.createBufferSource();
      source.buffer = pickSample(group);
      const rate = speed * between(.96, 1.04);
      source.playbackRate.value = rate;
      const trim = ctx.createGain();
      trim.gain.value = level;
      source.connect(trim).connect(gain);
      track(source, start + at + source.buffer.duration / rate, trim);
      source.start(start + at);
    }
  }
  return endTime;
}

export class AmbienceEngine {
  constructor(reportFoley = () => {}) {
    this.reportFoley = reportFoley;
    this.foleyState = "idle";
    this.pickSample = null;
    this.cueRevision = 0;
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.sfxVolume = 0.5;
    this.duckingGain = 0.28;
    this.lastGain = null;
    this.lastSfxGain = null;
    this.manualUntil = 0;
    this.scene = null;
    this.timer = null;
    this.lastEvent = null;
    this.mix = { presetId: null, enabled: true, volume: 0.35, muted: false, ducked: false, blackout: false };
    this.lastPlayed = new Map();
    this.playing = new Set();
  }

  attach(ctx) {
    if (!ctx || this.ctx === ctx) return;
    this.cueRevision++;
    this.ctx = ctx;
    this.pickSample = null;
    this.foleyState = "idle";
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    // Dedicated SFX bus: independent of ambience ON/OFF and [D] ducking; follows only Mute [M] & Blackout [B].
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0;
    this.sfxBus.connect(ctx.destination);
    this.lastGain = null;
    this.lastSfxGain = null;
    this.buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const samples = this.buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = between(-1, 1);
    ctx.addEventListener("statechange", () => this.sync());
    this.sync();
  }

  // Unlike a regular mute, also cut outgoing and scheduled one-shots for VLC.
  stopAll() {
    this.update({ ...this.mix, muted: true });
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.master) {
        this.master.gain.cancelScheduledValues(0);
        this.master.gain.setValueAtTime(0, now);
        this.master.gain.value = 0;
      }
      if (this.sfxBus) {
        this.sfxBus.gain.cancelScheduledValues(0);
        this.sfxBus.gain.setValueAtTime(0, now);
        this.sfxBus.gain.value = 0;
      }
    }
    this.lastGain = 0;
    this.lastSfxGain = 0;
    this.manualUntil = 0;
    for (const source of this.playing) {
      source.stop();
      source.disconnect();
    }
    this.playing.clear();
  }

  update(mix) {
    // A suspended context may resume after a mute, blackout or scene change.
    if (mix.muted || !mix.enabled || !mix.volume || mix.presetId !== this.mix.presetId) this.cueRevision++;
    if (!this.mix.foley && mix.foley && this.foleyState === "failed") this.foleyState = "idle";
    this.mix = mix;
    this.sync();
  }

  prepareFoley(ctx) {
    this.foleyState = "loading";
    this.reportFoley(this.foleyState);
    loadFoley(ctx).then(pick => {
      if (ctx !== this.ctx) return;
      this.pickSample = pick;
      this.foleyState = "ready";
      this.reportFoley(this.foleyState);
    }, () => {
      if (ctx !== this.ctx) return;
      this.foleyState = "failed";
      this.reportFoley(this.foleyState);
    });
  }

  sync() {
    const ctx = this.ctx;
    if (!ctx) return;
    const { presetId, enabled, volume, muted, ducked, blackout, sfxVolume, duckingGain } = this.mix;
    if (this.mix.foley && (enabled || !muted) && this.foleyState === "idle") this.prepareFoley(ctx);
    const duck = Number.isFinite(duckingGain) ? duckingGain : this.duckingGain;
    const gain = enabled && !muted && !blackout ? volume * (ducked ? duck : 1) : 0;
    if (gain !== this.lastGain) {
      ramp(ctx, this.master.gain, gain, gain === 0 ? 0.08 : 0.4);
      this.lastGain = gain;
    }
    const sfxGain = !muted && !blackout ? (Number.isFinite(sfxVolume) ? sfxVolume : this.sfxVolume) : 0;
    if (this.sfxBus && sfxGain !== this.lastSfxGain) {
      ramp(ctx, this.sfxBus.gain, sfxGain, sfxGain === 0 ? 0.08 : 0.12);
      this.lastSfxGain = sfxGain;
    }
    const profile = gain > 0 && ctx.state === "running" && presets[presetId];
    const id = profile ? presetId : null;
    if ((this.scene?.id ?? null) === id) return;
    clearTimeout(this.timer);
    this.timer = null;
    const fade = gain && ctx.state === "running" ? 1.2 : 0.08;
    if (this.scene) {
      const { bus } = this.scene;
      ramp(ctx, bus.gain, 0, fade);
      setTimeout(() => bus.disconnect(), fade * 1000 + 25);
      this.scene = null;
    }
    if (!profile) return;
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(this.master);
    const sceneObj = { id, bus, profile, remaining: [], manualUntil: 0 };
    this.scene = sceneObj;
    ramp(ctx, bus.gain, profile.level || 1, 1.2);
    if (id === "ripples") playSound(this, bus, "ripple");
    this.schedule(this.scene);
  }

  schedule(scene) {
    const delay = between(scene.profile.minGap || 20, 65) * 1000;
    this.timer = setTimeout(() => {
      if (this.scene !== scene || this.ctx.state !== "running") return;
      if (!scene.remaining.length) scene.remaining = [...scene.profile.events];
      const choices = scene.remaining.length === 1 ? scene.remaining : scene.remaining.filter(name => name !== this.lastEvent);
      this.lastEvent = choices[Math.floor(Math.random() * choices.length)];
      scene.remaining.splice(scene.remaining.indexOf(this.lastEvent), 1);
      playSound(this, scene.bus, this.lastEvent);
      this.schedule(scene);
    }, delay);
  }

  async playManual(id) {
    if (!manual[id] || !this.ctx || !this.sfxBus) return;
    if (this.mix.muted || this.mix.blackout) return;
    if (this.ctx.state !== "running") {
      const revision = this.cueRevision;
      try { await this.ctx.resume(); } catch (_) { return; }
      if (revision !== this.cueRevision) return;
    }
    this.sync();
    if (this.mix.muted || this.mix.blackout) return;
    if (this.mix.presetId && this.mix.presetId !== id) return;
    const now = this.ctx.currentTime;
    const until = Math.max(this.manualUntil, this.scene?.id === id ? this.scene.manualUntil : 0);
    if (now < until) return;
    const endTime = playSound(this, this.sfxBus, manual[id].sound);
    this.manualUntil = endTime;
    if (this.scene?.id === id) this.scene.manualUntil = endTime;
  }

  async playEffect(name) {
    if (!Object.hasOwn(sounds, name) || !this.ctx || !this.sfxBus) return false;
    if (this.mix.muted || this.mix.blackout) return false;
    const wallNow = performance.now();
    const last = this.lastPlayed.get("sfx:" + name);
    if (last !== undefined && wallNow - last < 900) return false;
    this.lastPlayed.set("sfx:" + name, wallNow);
    if (this.ctx.state !== "running") {
      const revision = this.cueRevision;
      try { await this.ctx.resume(); } catch (_) { return false; }
      if (revision !== this.cueRevision) return false;
    }
    this.sync();
    if (this.mix.muted || this.mix.blackout) return false;
    playSound(this, this.sfxBus, name);
    return true;
  }

  async playLivingCue(name) {
    if (!Object.hasOwn(sounds,name) || !this.ctx || this.mix.muted || !this.mix.enabled || !this.mix.volume) return;
    const now=performance.now();
    if(now-this.lastPlayed.get(name)<160)return;
    this.lastPlayed.set(name,now);
    const target=this.mix.presetId;
    if (this.ctx.state !== "running") {
      const revision = this.cueRevision;
      try { await this.ctx.resume(); } catch (_) { return; }
      if (revision !== this.cueRevision) return;
    }
    this.sync();
    if(this.scene?.id===target&&target)playSound(this,this.scene.bus,name);
  }
}
