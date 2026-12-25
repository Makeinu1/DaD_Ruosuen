import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function inspect(file, body, skills) {
  const errors = [], candidates = [];
  body.split(/\r?\n/).forEach((line, i) => {
    const at = file + ':' + (i + 1);
    if (file === 'AGENTS.md' && line.startsWith('| **')) {
      const column = line.split('|').at(-2);
      for (const [,name] of column.matchAll(/`([\w-]+)`/g))
        if (!skills.has(name)) errors.push(at+' missing skill '+name);
    }
    if (/R2\s*(?:同期|アップロード|移管|格納|直配信)|upload to (?:Cloudflare )?R2|Cloudflare R2\** に保管/i.test(line))
      candidates.push(at+' '+line.trim());
  });
  return {errors,candidates};
}

export function audit(root) {
  const skills = new Set(), errors = [], candidates = [];
  const read = file => readFileSync(join(root,file),'utf8');
  const files = ['AGENTS.md','README.md'];
  for (const d of readdirSync(join(root,'.agents/skills'),{withFileTypes:true})) {
    if (!d.isDirectory()) continue;
    const path = '.agents/skills/'+d.name+'/SKILL.md';
    if (!existsSync(join(root,path))) { errors.push('missing '+path); continue; }
    const name = read(path).match(/^name:[ \t]*(?:\|-?\s+)?([\w-]+)\s*$/m)?.[1];
    if (name !== d.name) errors.push('check name '+path);
    skills.add(d.name);
    files.push(path);
  }
  for (const dir of ['guides','campaign','episodes/_template','.github']) {
    for (const file of readdirSync(join(root,dir),{recursive:true}))
      if (/\.(md|ya?ml)$/.test(file)) files.push(join(dir,file));
  }
  for (const file of files) {
    const result = inspect(file,read(file),skills);
    errors.push(...result.errors);
    candidates.push(...result.candidates);
  }
  return {skills:[...skills].sort(), errors, candidates};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = audit(resolve(import.meta.dirname,'..'));
  console.log(JSON.stringify(result,null,2));
  if (result.errors.length) process.exitCode = 1;
}
