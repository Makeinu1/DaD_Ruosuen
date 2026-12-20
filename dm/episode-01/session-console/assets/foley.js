// One local file, no loops. Values are [material, offset in seconds, gain, playback rate].
// The original synthesized layer keeps the timing and low end of each contact.
export const FOLEY = {
  mug:        { body: .56, layers: [["cup", 0, .21, .88]] },
  floorboard: { body: .59, layers: [["board", .02, .17, .55]] },
  page:       { body: .57, layers: [["paper", 0, .42, .84]] },
  crease:     { body: .58, layers: [["paper", .17, .34, .78], ["paper", 1.84, .24, .72]] },
  fold:       { body: .58, layers: [["paper", .04, .34, .90]] },
  cloth:      { body: .45, layers: [["fabric", 0, .19, .81]] },
  hallSteps:  { body: .55, steps: ["boot", "boot"], gain: .20, rate: .93 },
  gravelSteps: { body: .58, steps: ["gritL", "gritR"], gain: .22, rate: .92 },
  chain:      { body: .63, layers: [["links", .05, .15, .60], ["links", .60, .12, .57], ["latch", 1.08, .11, .67]] },
  grate:      { body: .76, layers: [["latch", .03, .21, .70]] },
  pulley:     { body: .61, layers: [["gear", 0, .15, .79], ["board", .20, .09, .61]] },
  lantern:    { body: .60, layers: [["links", 0, .09, 1.03]] },
  whale:      { body: .08, layers: [["whaleCall", 0, .58, 1.0]] },
  growl:      { body: .06, layers: [["wolfGrowl", 0, .62, 1.0]] },
  manastone:  { body: .22, layers: [["stoneDrop", 0, .95, .98], ["crystalRing", .015, .55, 1.0], ["stoneRoll", .18, .85, 1.0]] }
};

export async function loadFoley(ctx) {
  const fetchLocal = async (file, type) => {
    const response = await fetch("/assets/foley/" + file, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(file);
    return response[type]();
  };
  const [index, audio] = await Promise.all([
    fetchLocal("sources.json", "json"), fetchLocal("contacts.flac", "arrayBuffer")
  ]);
  return decodeFoley(ctx, index, audio);
}

async function digest(data) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(hash, x => x.toString(16).padStart(2, "0")).join("");
}

export async function decodeFoley(ctx, index, audio) {
  const { gapMs, bytes, sha256, layoutSha256 } = index.audio;
  const layout = index.clips.map(c => [c.group, ...c.trimMs]);
  if (bytes !== audio.byteLength || await digest(audio) !== sha256 ||
      await digest(new TextEncoder().encode(JSON.stringify(layout))) !== layoutSha256) {
    throw new Error("Effect audio or layout mismatch");
  }

  const decoded = await ctx.decodeAudioData(audio);
  const mono = decoded.getChannelData(0);
  const frame = ms => Math.round(ms * decoded.sampleRate / 1000);
  const groups = new Map();
  let at = 0;
  for (const { group, trimMs: [from, to] } of index.clips) {
    const end = at + to - from;
    const slice = mono.subarray(frame(at), frame(end));
    const sample = ctx.createBuffer(1, slice.length, decoded.sampleRate);
    sample.copyToChannel(slice, 0);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(sample);
    at = end + gapMs;
  }
  // Rounding of the final fractional sample varies with the device rate.
  if (Math.abs(frame(at) - mono.length) > 1) throw new Error("Effect duration mismatch");
  for (const { layers, steps } of Object.values(FOLEY)) {
    for (const group of steps || layers.map(layer => layer[0])) {
      if (!groups.has(group)) throw new Error("Missing material: " + group);
    }
  }
  const last = new Map();
  return group => {
    const variants = groups.get(group);
    if (variants.length === 1) return variants[0];
    const options = variants.filter(buffer => buffer !== last.get(group));
    const buffer = options[Math.floor(Math.random() * options.length)];
    last.set(group, buffer);
    return buffer;
  };
}
