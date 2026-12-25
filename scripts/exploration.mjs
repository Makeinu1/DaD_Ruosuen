// Schema 1.1. Static directed graph, one scene per stop.
const filled = x => typeof x === 'string' && x.trim().length > 0;
export function auditRoute(ep) {
  const errors = [];
  const byId = new Map(ep.scenes.map(s => [s?.id, s]));
  const { start, climax, end } = ep.route ?? {};
  const covered = new Set();
  if (new Set([start, climax, end]).size !== 3) errors.push('distinct start/climax/end required');
  for (const id of [start, climax, end]) {
    if (!filled(id) || byId.get(id)?.stretch_tag !== 'required') errors.push('invalid required stop: '+id);
  }
  const edges = new Map();
  for (const s of ep.scenes) {
    if (!s?.id) continue;
    if (!Array.isArray(s.read_aloud) || !s.read_aloud.length || !s.read_aloud.every(filled))
      errors.push(s.id+' missing read_aloud');
    if (Array.isArray(s.pc_hooks)) for (const h of s.pc_hooks) {
      if (filled(h?.trigger) && filled(h?.clue)) covered.add(h.pc);
    }
    if (!Array.isArray(s.exits)) errors.push(s.id+' missing exits');
    const exits = Array.isArray(s.exits) ? s.exits : [];
    edges.set(s.id, exits);
    for (const id of exits) if (!byId.has(id)) errors.push(s.id+' unknown exit '+id);
    if (s.id === end && (exits.length || s.reflection_beat !== true)) errors.push('end must be terminal reflection');
    if (s.id !== end && s.reflection_beat) errors.push('early reflection '+s.id);
    if (s.id === climax && (exits.length !== 1 || exits[0] !== end)) errors.push('climax must lead directly to end');
    if (s.id !== climax && exits.includes(end)) errors.push('bypass climax '+s.id);
  }
  for (const pc of ['オリバ','ロラン','遥か見','グロム'])
    if (!covered.has(pc)) errors.push('missing PC hook '+pc);
  function reach(origin, short = false) {
    const seen = new Set([origin]);
    for (const id of seen) for (const next of edges.get(id) ?? [])
      if (!short || byId.get(next)?.stretch_tag !== 'cuttable') seen.add(next);
    return seen;
  }
  const seen = reach(start);
  for (const id of edges.keys()) {
    if (!seen.has(id)) errors.push('unreachable '+id);
    if (!reach(id).has(end)) errors.push('trapped '+id);
  }
  if (!reach(start,true).has(end)) errors.push('cuttable stop required');
  return errors;
}
