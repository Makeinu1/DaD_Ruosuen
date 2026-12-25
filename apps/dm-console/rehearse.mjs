// Replay a path from the command line. Default output is player-visible only.
import fs from 'node:fs';
import { auditRoute } from '../../scripts/exploration.mjs';

export function replay(ep, path, dm = false) {
  const errors = auditRoute(ep);
  if (errors.length) throw Error(errors.join('\n'));
  const scenes = new Map(ep.scenes.map(s => [s.id,s]));
  let s = scenes.get(ep.route.start);
  const visited = new Set();
  for (const id of path) {
    if (!s.exits.includes(id)) throw Error('invalid move');
    visited.add(s.id);
    s = scenes.get(id);
  }
  const lines = visited.has(s.id) ? s.revisit ?? s.read_aloud : s.read_aloud;
  return dm ? {lines,scene:s,visited:[...visited],path} : {lines};
}

if (process.argv[1] === import.meta.filename) {
  const [file,...args] = process.argv.slice(2);
  const ep = JSON.parse(fs.readFileSync(file,'utf8'));
  console.log(JSON.stringify(replay(ep,args.filter(x => x !== '--dm'),args.includes('--dm')),null,2));
}
