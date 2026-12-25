#!/usr/bin/env node
/**
 * DaD_Ruosuen v2 repository hygiene & boundary guard (zero dependencies, Node 20+).
 * Checks:
 *  1. Forbidden binary extensions & oversized files (> 2 MiB)
 *  2. Reverse dependencies: production trees must not link/import from notes/
 *  3. Player-portal boundary: site/ must not link to campaign/, episodes/, or dm/
 *  4. media-manifest.json integrity (campaign/ and episodes/<ep>/)
 *  5. AGENTS.md size cap (<= 8,192 bytes)
 *  6. Skill frontmatter & AGENTS.md routing consistency (.agents/skills/<name>/SKILL.md)
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MiB
export const MAX_AGENTS_BYTES = 8192;
export const FORBIDDEN_EXTS = new Set([
  '.mp4', '.mov', '.avi', '.mkv', '.wav', '.aiff',
  '.blend', '.blend1', '.glb', '.gltf', '.fbx',
  '.psd', '.xcf', '.zip',
]);
const PART_RE = /\.part\d{2,}$/i;
const TAR_GZ_RE = /\.tar\.gz$/i;
const VALID_UPLOAD_STATES = new Set(['pending_r2_upload', 'uploaded', 'verified']);
const SHA256_RE = /^[0-9a-f]{64}$/;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

export function validateManifest(manifest, label) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') return [`${label}: manifest must be an object`];
  if (manifest.schema_version !== '1.0') errors.push(`${label}: invalid schema_version (${manifest.schema_version})`);
  if (!Array.isArray(manifest.assets)) return [...errors, `${label}: assets must be an array`];
  const ids = new Set();
  const keys = new Set();
  for (let i = 0; i < manifest.assets.length; i++) {
    const a = manifest.assets[i];
    const loc = `${label}.assets[${i}]`;
    if (!a || typeof a !== 'object') { errors.push(`${loc}: expected object`); continue; }
    if (!a.id || typeof a.id !== 'string') errors.push(`${loc}: missing id`);
    else if (ids.has(a.id)) errors.push(`${loc}: duplicate id "${a.id}"`);
    else ids.add(a.id);

    if (!a.r2_key || typeof a.r2_key !== 'string' || a.r2_key.startsWith('/') || a.r2_key.includes('..')) {
      errors.push(`${loc}: invalid r2_key "${a.r2_key}"`);
    } else if (keys.has(a.r2_key)) {
      errors.push(`${loc}: duplicate r2_key "${a.r2_key}"`);
    } else {
      keys.add(a.r2_key);
    }

    if (!SHA256_RE.test(a.sha256 || '')) errors.push(`${loc} (${a.id}): invalid sha256`);
    if (typeof a.bytes !== 'number' || !Number.isInteger(a.bytes) || a.bytes <= 0) {
      errors.push(`${loc} (${a.id}): bytes must be positive integer`);
    }
    if (!VALID_UPLOAD_STATES.has(a.upload_status)) {
      errors.push(`${loc} (${a.id}): invalid upload_status "${a.upload_status}"`);
    }
  }
  return errors;
}

export function checkRepoHygiene(rootDir) {
  const root = path.resolve(rootDir);
  const errors = [];
  const files = walk(root);

  // 1. Binary & size limits
  for (const full of files) {
    const rel = path.relative(root, full).split(path.sep).join('/');
    const ext = path.extname(full).toLowerCase();
    const base = path.basename(full);
    if (FORBIDDEN_EXTS.has(ext) || PART_RE.test(base) || TAR_GZ_RE.test(base)) {
      errors.push(`forbidden binary/archive in repo: ${rel}`);
    }
    const size = fs.statSync(full).size;
    if (size > MAX_FILE_BYTES) {
      errors.push(`file exceeds 2 MiB limit (${size} bytes): ${rel}`);
    }
  }

  // 2. AGENTS.md cap
  const agentsPath = path.join(root, 'AGENTS.md');
  if (fs.existsSync(agentsPath)) {
    const agentsSize = fs.statSync(agentsPath).size;
    if (agentsSize > MAX_AGENTS_BYTES) {
      errors.push(`AGENTS.md exceeds ${MAX_AGENTS_BYTES} bytes (${agentsSize} bytes)`);
    }
  }

  // 3. Reverse dependency check: production dirs must not link/import notes/
  const textExts = new Set(['.md', '.js', '.mjs', '.cjs', '.py', '.html', '.css', '.json']);
  const mdNotesLinkRe = /\]\((?:\.\.\/|\.\/|\/)?notes\//;
  const codeNotesImportRe = /(?:from|import|require\(|readFileSync\(|open\(|Path\()\s*['"](?:\.\.\/|\.\/)?notes\//;
  for (const top of ['site', 'world', 'campaign', 'episodes', 'scripts']) {
    for (const full of walk(path.join(root, top))) {
      const rel = path.relative(root, full).split(path.sep).join('/');
      if (rel === 'scripts/verify-repo-hygiene.mjs') continue;
      const ext = path.extname(full).toLowerCase();
      if (!textExts.has(ext)) continue;
      const content = fs.readFileSync(full, 'utf8');
      if (mdNotesLinkRe.test(content)) {
        errors.push(`reverse dependency link to notes/: ${rel}`);
      }
      if (ext !== '.md' && codeNotesImportRe.test(content)) {
        errors.push(`reverse dependency code ref to notes/: ${rel}`);
      }
    }
  }

  // 4. Player portal boundary: site/ must not link to campaign/, episodes/, or dm/
  const siteSpoilerRe = /(?:\bhref|\bsrc)\s*=\s*["'](?:\.\.\/|\/)?(?:campaign|episodes|dm)\/|\]\((?:\.\.\/|\.\/|\/)?(?:campaign|episodes|dm)\//;
  for (const full of walk(path.join(root, 'site'))) {
    const ext = path.extname(full).toLowerCase();
    if (!textExts.has(ext)) continue;
    const rel = path.relative(root, full).split(path.sep).join('/');
    const content = fs.readFileSync(full, 'utf8');
    if (siteSpoilerRe.test(content)) {
      errors.push(`player portal spoiler leak link in ${rel}`);
    }
  }

  // 5. Media manifests
  const manifestCandidates = [path.join(root, 'campaign', 'media-manifest.json')];
  const epDir = path.join(root, 'episodes');
  if (fs.existsSync(epDir)) {
    for (const entry of fs.readdirSync(epDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const m = path.join(epDir, entry.name, 'media-manifest.json');
        if (fs.existsSync(m)) manifestCandidates.push(m);
      }
    }
  }
  let manifestCount = 0;
  for (const mPath of manifestCandidates) {
    if (!fs.existsSync(mPath)) continue;
    manifestCount++;
    const rel = path.relative(root, mPath).split(path.sep).join('/');
    try {
      const parsed = JSON.parse(fs.readFileSync(mPath, 'utf8'));
      errors.push(...validateManifest(parsed, rel));
    } catch (e) {
      errors.push(`${rel}: invalid JSON (${e.message})`);
    }
  }

  // 6. Skill frontmatter & AGENTS.md routing table consistency
  const skillCheck = checkSkillsRouting(root);
  errors.push(...skillCheck.errors);

  return { errors, filesChecked: files.length, manifestsChecked: manifestCount, skillsChecked: skillCheck.skills.length };
}

export function checkSkillsRouting(rootDir) {
  const root = path.resolve(rootDir);
  const errors = [];
  const skills = [];
  const skillsDir = path.join(root, '.agents', 'skills');
  if (fs.existsSync(skillsDir)) {
    for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const skillFile = path.join(skillsDir, entry.name, 'SKILL.md');
      if (!fs.existsSync(skillFile)) {
        errors.push(`missing skill entry file: .agents/skills/${entry.name}/SKILL.md`);
        continue;
      }
      const text = fs.readFileSync(skillFile, 'utf8');
      const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const nameMatch = fm?.[1].match(/^name:[ \t]*(?:\|-?[ \t]*\r?\n[ \t]+)?([A-Za-z0-9_-]+)[ \t]*$/m);
      const declared = nameMatch?.[1];
      if (declared !== entry.name) {
        errors.push(`skill frontmatter name "${declared || ''}" does not match directory "${entry.name}"`);
      }
      skills.push(entry.name);
    }
  }
  const skillSet = new Set(skills);
  const agentsPath = path.join(root, 'AGENTS.md');
  if (fs.existsSync(agentsPath) && skillSet.size > 0) {
    const lines = fs.readFileSync(agentsPath, 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.startsWith('| **')) continue;
      const cols = line.split('|');
      const skillCol = cols.at(-2) || '';
      for (const [, name] of skillCol.matchAll(/`([a-z0-9-]+)`/g)) {
        if (!skillSet.has(name)) {
          errors.push(`AGENTS.md:${i + 1} routes to missing skill "${name}"`);
        }
      }
    }
  }
  return { skills: skills.sort(), errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rootDir = path.resolve(import.meta.dirname, '..');
  const { errors, filesChecked, manifestsChecked } = checkRepoHygiene(rootDir);
  for (const e of errors) console.error('HYGIENE ERROR:', e);
  console.log(`Hygiene check: ${filesChecked} files, ${manifestsChecked} manifests, ${errors.length} errors`);
  if (errors.length) process.exitCode = 1;
}
