// All sound is synthesized in the DM window. A preset owns one bed, one timer
// and a gain bus shared by the bed, its passing sounds and the DM's one-shots.
const lake = { cutoff: 116, air: 0.003, events: ["lakeDrop", "ripple"] };
const presets = {
  "E01-ST-001": { cutoff: 158, air: 0.007, events: ["bird", "cart", "bell"] },
  "E01-ST-002": { cutoff: 118, air: 0.003, hum: 53, events: ["log", "mug", "floorboard"] },
  "E01-ST-019": { cutoff: 91, air: 0.002, events: ["page", "pen", "hallSteps"] },
  "E01-ST-021": { cutoff: 129, air: 0.004, hum: 72, events: ["glass", "page", "distantDrop"] },
  "E01-ST-003": { cutoff: 102, air: 0.002, hum: 47, pulse: 3.8, events: ["pulley", "coldDraft"] },
  "E01-ST-023": { cutoff: 139, air: 0.006, hum: 59, events: ["horn", "timber", "highWind"] },
  "E01-ST-024": { cutoff: 134, air: 0.004, events: ["cart", "mug", "hallSteps"] },
  "E01-ST-004": { cutoff: 164, air: 0.005, events: ["drop", "hallSteps", "lantern"] },
  "E01-ST-005": { cutoff: 147, air: 0.004, hum: 66, events: ["gravelSteps", "cart", "distantDrop"] },
  "E01-ST-006": { cutoff: 105, air: 0.003, level: 0.45, minGap: 46, events: ["pebbles", "distantDrop", "draft"] },
  "E01-ST-007v": { cutoff:105, air:0.004, events:["draft","pebbles"] },
  "E01-ST-008": { cutoff:84, air:0.005, hum:48, torch:true, events:["heavyDrop","pebbles"] },
  "E01-ST-009v": { cutoff:84, air:0.005, hum:48, torch:true, events:["heavyDrop","distantDrop"] },
  "E01-ST-012v": { cutoff:100, air:0.003, events:["heavyDrop","drop","distantDrop"] },
  lake,
  ripples: { ...lake, events: ["ripple"] },
  "E01-ST-017": { cutoff: 96, air: 0.002, events: ["fold", "clock", "floorboard"] }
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
    v.tone(0, 3.4, 99, 0.24, { end: 96, wave: "triangle", attack: 0.62 });
    v.tone(0.12, 2.86, 148, 0.093, { end: 144, attack: 0.60 });
    v.tone(0.53, 3.12, 98, 0.046, { end: 96, attack: 0.68 });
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
    v.tone(0, 1.8, 75, 0.19, { end: 49, wave: "triangle", attack: 0.36 });
    v.noise(0, 1.72, 193, 0.48, { end: 116, attack: 0.41 });
    for (let i = 0; i < 15; i++) {
      v.noise(0.10 + i * 0.076, 0.13, between(190, 310), 0.26 * Math.sin(Math.PI * (i + 1) / 16));
    }
  },
  whale(v) {
    v.tone(0, 2.5, 64, 0.23, { end: 93, attack: 0.86 });
    v.tone(1.52, 3.5, 91, 0.19, { end: 57, attack: 0.63 });
    v.tone(0.35, 3.8, 132, 0.069, { end: 168, attack: 1.25 });
  },
  fold(v) {
    v.noise(0, 0.22, 1680, 0.25, { end: 980, attack: 0.055 });
    v.noise(0.27, 0.38, 2860, 0.19, { end: 1990, attack: 0.15 });
  },
  clock(v) {
    for (let i = 0; i < 4; i++) v.tone(i * 0.56, 0.035, i % 2 ? 1270 : 1540, 0.065, { wave: "triangle" });
  }
};

function ramp(ctx, param, target, seconds) {
  const now = ctx.currentTime;
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
  else {
    const current = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
  }
  param.linearRampToValueAtTime(target, now + seconds);
}

function startBed({ ctx, buffer, playing }, profile, bus) {
  const wind = ctx.createBufferSource();
  wind.buffer = buffer;
  wind.loop = true;
  const sources = [wind], nodes = [];
  // Two 12 dB/octave filters per branch leave a wide gap around speech.
  function airBand(type, hz, level) {
    const a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), gain = ctx.createGain();
    for (const filter of [a, b]) {
      filter.type = type;
      filter.frequency.value = hz;
      filter.Q.value = Math.SQRT1_2;
    }
    gain.gain.value = level;
    wind.connect(a).connect(b).connect(gain).connect(bus);
    nodes.push(a, b, gain);
    return gain;
  }
  const low = airBand("lowpass", profile.cutoff, 0.48);
  const upperAir = airBand("highpass", 4800, profile.air);
  if (profile.torch) {
    const flutter = ctx.createOscillator(), amount = ctx.createGain();
    flutter.frequency.value = 4.7;
    amount.gain.value = 0.0025;
    flutter.connect(amount).connect(upperAir.gain);
    sources.push(flutter);
    nodes.push(amount);
  }
  const pulse = ctx.createOscillator(), depth = ctx.createGain();
  pulse.frequency.value = profile.pulse || between(0.055, 0.10);
  depth.gain.value = 0.057;
  pulse.connect(depth).connect(low.gain);
  nodes.push(depth);
  sources.push(pulse);
  if (profile.hum) {
    const hum = ctx.createOscillator(), level = ctx.createGain();
    hum.frequency.value = profile.hum;
    level.gain.value = 0.016;
    hum.connect(level).connect(bus);
    nodes.push(level);
    sources.push(hum);
  }
  sources.forEach(source => { playing.add(source); source.start(); });
  return (when) => {
    wind.onended = () => {
      for (const source of sources) playing.delete(source);
      for (const node of [...sources, ...nodes, bus]) node.disconnect();
    };
    sources.forEach(source => source.stop(when));
  };
}

function playSound({ ctx, buffer, playing }, bus, name) {
  const pan = ctx.createStereoPanner(), gain = ctx.createGain();
  const pitch = between(0.90, 1.10), start = ctx.currentTime;
  // Place foreground sounds at their point of origin on the projected painting.
  const position={scoop:.35,grate:.47,chain:-.64,crease:-.12,horn:.56}[name];
  pan.pan.setValueAtTime(position??between(-.58,.58), start);
  if(name==="horn")pan.pan.linearRampToValueAtTime(.27,start+3.4);
  gain.gain.value = between(0.65, 0.93);
  gain.connect(pan).connect(bus);
  let voices = 0, endTime = start;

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
    env.gain.linearRampToValueAtTime(level, when + (options.attack || 0.009));
    env.gain.exponentialRampToValueAtTime(0.00002, end);
    (filter || source).connect(env).connect(gain);
    voices++;
    playing.add(source);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
      filter?.disconnect();
      env.disconnect();
      if (--voices === 0) { gain.disconnect(); pan.disconnect(); }
    };
    if (isNoise) source.start(when, between(0, buffer.duration));
    else source.start(when);
    source.stop(end);
    endTime = Math.max(endTime, end);
  }
  sounds[name]({
    tone: (...args) => voice(false, ...args),
    noise: (...args) => voice(true, ...args)
  });
  return endTime;
}

export class AmbienceEngine {
  constructor() {
    this.ctx = null;
    this.scene = null;
    this.timer = null;
    this.lastEvent = null;
    this.mix = { presetId: null, enabled: true, volume: 0.35, muted: false, ducked: false };
    this.lastPlayed = new Map();
    this.playing = new Set();
  }

  attach(ctx) {
    if (!ctx || this.ctx === ctx) return;
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const samples = this.buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = between(-1, 1);
    ctx.addEventListener("statechange", () => this.sync());
    this.sync();
  }

  // Unlike a regular mute, also cut outgoing beds and scheduled one-shots for VLC.
  stopAll() {
    this.update({ ...this.mix, muted: true });
    this.master?.gain.cancelScheduledValues(0).setValueAtTime(0, this.ctx.currentTime);
    for (const source of this.playing) {
      source.stop();
      source.disconnect();
    }
    // A resume() in flight belongs to the previous set, even if we return to the same lake.
    this.playing = new Set();
  }

  update(mix) {
    this.mix = mix;
    this.sync();
  }

  sync() {
    const ctx = this.ctx;
    if (!ctx) return;
    const { presetId, enabled, volume, muted, ducked } = this.mix;
    const gain = enabled && !muted ? volume * (ducked ? 0.28 : 1) : 0;
    if (gain !== this.lastGain) {
      ramp(ctx, this.master.gain, gain, gain === 0 ? 0.08 : 0.4);
      this.lastGain = gain;
    }
    const profile = gain > 0 && ctx.state === "running" && presets[presetId];
    const id = profile ? presetId : null;
    if ((this.scene?.id ?? null) === id) return;
    clearTimeout(this.timer);
    this.timer = null;
    const fade = gain && ctx.state === "running" ? 1.2 : 0.08;
    if (this.scene) {
      ramp(ctx, this.scene.bus.gain, 0, fade);
      this.scene.stopBed(ctx.currentTime + fade);
      this.scene = null;
    }
    if (!profile) return;
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(this.master);
    const stopProc = startBed(this, profile, bus);
    const sceneObj = { id, bus, profile, remaining: [], stopBed: stopProc, manualUntil: 0 };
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
    if (!manual[id] || !this.ctx) return;
    if (this.ctx.state !== "running") {
      const playing = this.playing;
      try { await this.ctx.resume(); } catch (_) { return; }
      if (playing !== this.playing) return;
    }
    this.sync();
    const scene = this.scene;
    if (scene?.id !== id || this.ctx.currentTime < scene.manualUntil) return;
    scene.manualUntil = playSound(this, scene.bus, manual[id].sound);
  }

  async playLivingCue(name) {
    if (!Object.hasOwn(sounds,name) || !this.ctx) return;
    const now=performance.now();
    if(now-this.lastPlayed.get(name)<160)return;
    this.lastPlayed.set(name,now);
    const target=this.mix.presetId;
    if (this.ctx.state !== "running") {
      const playing = this.playing;
      try { await this.ctx.resume(); } catch (_) { return; }
      if (playing !== this.playing) return;
    }
    this.sync();
    if(this.scene?.id===target&&target)playSound(this,this.scene.bus,name);
  }
}
