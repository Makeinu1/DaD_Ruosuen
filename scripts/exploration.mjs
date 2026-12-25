// Schema 1.1. Free-map / pointcrawl directed graph with multiple endings and data-driven party_pcs.
const filled = (x) => typeof x === 'string' && x.trim().length > 0;

export function auditRoute(ep) {
  const errors = [];
  const byId = new Map((ep.scenes || []).map((s) => [s?.id, s]));
  const { start, climax, endings } = ep.route ?? {};

  if (!filled(start) || byId.get(start)?.stretch_tag !== 'required') {
    errors.push('invalid required stop: ' + start);
  }
  if (!Array.isArray(endings) || endings.length === 0) {
    errors.push('route.endings must be a non-empty array');
  }
  const endingList = Array.isArray(endings) ? endings : [];
  const endingSet = new Set(endingList);
  if (endingSet.size !== endingList.length) {
    errors.push('duplicate id in route.endings');
  }
  for (const id of endingList) {
    if (!filled(id) || id === start || byId.get(id)?.stretch_tag !== 'required') {
      errors.push('invalid required ending: ' + id);
    }
  }
  if (climax !== undefined && climax !== null) {
    if (!filled(climax) || climax === start || endingSet.has(climax) || byId.get(climax)?.stretch_tag !== 'required') {
      errors.push('invalid optional climax: ' + climax);
    }
  }

  const edges = new Map();
  const covered = new Set();
  let hasReflectionEnding = false;

  for (const s of ep.scenes || []) {
    if (!s?.id) continue;
    if (!Array.isArray(s.read_aloud) || !s.read_aloud.length || !s.read_aloud.every(filled)) {
      errors.push(s.id + ' missing read_aloud');
    }
    if (Array.isArray(s.pc_hooks)) {
      for (const h of s.pc_hooks) {
        if (filled(h?.trigger) && filled(h?.clue)) covered.add(h.pc);
      }
    }
    if (!Array.isArray(s.exits)) errors.push(s.id + ' missing exits');
    const exits = Array.isArray(s.exits) ? s.exits : [];
    edges.set(s.id, exits);
    for (const id of exits) {
      if (!byId.has(id)) errors.push(s.id + ' unknown exit ' + id);
    }
    if (endingSet.has(s.id)) {
      if (exits.length > 0) errors.push('ending must be terminal: ' + s.id);
      if (s.reflection_beat === true) hasReflectionEnding = true;
    } else if (s.reflection_beat === true) {
      errors.push('early reflection ' + s.id);
    }
  }

  if (endingSet.size > 0 && !hasReflectionEnding) {
    errors.push('at least one ending must have reflection_beat: true');
  }

  const requiredPcs = Array.isArray(ep.party_pcs) ? ep.party_pcs : [];
  for (const pc of requiredPcs) {
    if (filled(pc) && !covered.has(pc)) errors.push('missing PC hook ' + pc);
  }

  function reach(origin, short = false) {
    const seen = new Set([origin]);
    for (const id of seen) {
      for (const next of edges.get(id) ?? []) {
        if (!short || byId.get(next)?.stretch_tag !== 'cuttable') seen.add(next);
      }
    }
    return seen;
  }

  const reachesAnyEnding = (nodes) => [...endingSet].some((id) => nodes.has(id));
  if (filled(start) && byId.has(start)) {
    const seen = reach(start);
    for (const id of edges.keys()) {
      if (!seen.has(id)) errors.push('unreachable ' + id);
      if (endingSet.size > 0 && !reachesAnyEnding(reach(id))) errors.push('trapped ' + id);
    }
    if (endingSet.size > 0 && !reachesAnyEnding(reach(start, true))) {
      errors.push('cuttable stop required');
    }
  }

  return errors;
}
