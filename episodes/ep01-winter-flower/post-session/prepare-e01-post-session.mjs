#!/usr/bin/env node
/**
 * Episode 1 Post-Session Living Atlas & Ruosuen Kawaraban Dry-Run Generator
 * and Hard Spoiler-Guard CLI (Issue #284).
 *
 * ZERO-TOLERANCE SPOILER BOUNDARY:
 * - Never modifies public Pages (`index.html`, `assets/`, `llms.txt`, `docs/`,
 *   `players/`, `adventures/`) or `world/underground/atlas.json`.
 * - Defaults to a temporary dry-run directory outside the repository.
 * - Refuses to write into any protected public directory.
 * - Hard-blocks Episode 2+ DM secrets and any fact/zone marked `kept_secret`.
 * - Validates all referenced Institute IDs read-only against `world/underground/atlas.json`.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
export const DEFAULT_ATLAS_PATH = path.join(REPO_ROOT, 'world', 'underground', 'atlas.json');

export const FACTION_KEYS = ['tucker', 'cartographers', 'garan', 'seiro', 'quentha'];
export const REPORT_STATES = ['reported', 'partial', 'kept_secret', 'not_visited'];
export const DISCOVERY_STATES = ['visited_known', 'discovered_unregistered', 'not_visited'];
export const REGISTRATION_STATES = [
  'existing_registered',
  'propose_report_only',
  'pending_survey',
  'unregistered_dm_only',
];
export const WHALE_DISCLOSURE_STATES = ['reported', 'partial', 'kept_secret', 'not_applicable'];
export const FLOWER_DELIVERY_STATES = ['full', 'partial', 'none', 'declined_delivery'];
export const WOLF_OUTCOMES = [
  'defeated',
  'driven_off',
  'bypassed',
  'cured_and_left',
  'retreated',
  'not_encountered',
  'kept_secret',
];

const PROTECTED_DIRS = ['site', 'episodes', 'guides', 'campaign', 'world', '.github'];

/**
 * Episode 2+ undisclosed DM secrets that are ALWAYS forbidden in any
 * player-facing Episode 1 post-session output.
 */
export const EP2_FORBIDDEN_PATTERNS = [
  { label: 'EP2+ secret: モグラ商館の指輪', pattern: /モグラ商館の指輪/ },
  { label: 'EP2+ secret: Ring of Mind Shielding', pattern: /ring\s+of\s+mind\s+shielding/i },
  { label: 'EP2+ secret: 精神遮蔽の指輪', pattern: /精神遮蔽の指輪/ },
  { label: 'EP2+ secret: 九聖獣', pattern: /九聖獣/ },
  { label: 'EP2+ secret: リヴ', pattern: /リヴ/ },
  { label: 'EP2+ secret: Liv', pattern: /\bLiv\b/i },
  { label: 'EP2+ secret: クェンサの客分', pattern: /クェンサの客分/ },
  { label: 'EP2+ secret: 神核', pattern: /神核/ },
  { label: 'EP2+ secret: 月の石', pattern: /月の石/ },
  { label: 'EP2+ secret: 月光石', pattern: /月光石/ },
  { label: 'EP2+ secret: ムーンストーン', pattern: /ムーンストーン/ },
  { label: 'EP2+ secret: moonstone', pattern: /\bmoonstone\b/i },
  { label: 'EP2+ secret: 真月石', pattern: /真月石/ },
  { label: 'DM-only repository path leak', pattern: /(?<![a-z0-9_])dm\/[a-z0-9_./-]+/i },
];

export class ValidationError extends Error {
  constructor(errors) {
    super('Outcome validation failed:\n- ' + errors.join('\n- '));
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export class ConsentError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConsentError';
  }
}

export class SpoilerViolationError extends Error {
  constructor(violations) {
    const lines = violations.map(v => `[${v.document}] ${v.rule} (matched: "${v.match}")`);
    super('Spoiler audit failed:\n- ' + lines.join('\n- '));
    this.name = 'SpoilerViolationError';
    this.violations = violations;
  }
}

export class UnsafeOutputPathError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UnsafeOutputPathError';
  }
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function isValidIsoDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Load `world/underground/atlas.json` strictly read-only and index all real IDs.
 */
export function loadAtlasIndex(atlasPath = DEFAULT_ATLAS_PATH) {
  const raw = fs.readFileSync(atlasPath, 'utf8');
  const atlas = JSON.parse(raw);
  const groups = ['areas', 'nodes', 'segments', 'routes', 'facilities', 'reports'];
  const ids = new Map();
  for (const group of groups) {
    for (const rec of atlas[group] || []) {
      if (rec && typeof rec.id === 'string') {
        ids.set(rec.id, { group, record: rec });
      }
    }
  }
  return { version: atlas.version, ids, atlasPath };
}

/**
 * Resolve effective wolf report status (fail-closed: defaults to kept_secret/not_visited).
 */
export function resolveWolfReportStatus(outcome) {
  if (outcome.wolf_outcome === 'kept_secret') return 'kept_secret';
  if (outcome.wolf_outcome === 'not_encountered') return 'not_visited';
  return outcome.wolf_report_status || 'kept_secret';
}

/**
 * Resolve effective flower location status (fail-closed: defaults to kept_secret when omitted).
 */
export function resolveFlowerLocationStatus(outcome) {
  return outcome.flower_location_status || 'kept_secret';
}

/**
 * Validate outcome JSON against schema rules, logical invariants, and real atlas IDs.
 */
export function validateOutcome(outcome, atlasIndex) {
  const errors = [];
  if (!isPlainObject(outcome)) {
    throw new ValidationError(['Root outcome JSON must be an object']);
  }

  if (outcome.schema_version !== '1.0') {
    errors.push(`schema_version must be "1.0" (got ${JSON.stringify(outcome.schema_version)})`);
  }
  if (typeof outcome.session_id !== 'string' || !/^[a-z0-9][a-z0-9_-]{1,63}$/.test(outcome.session_id)) {
    errors.push('session_id must match ^[a-z0-9][a-z0-9_-]{1,63}$');
  }
  if (!isValidIsoDate(outcome.session_date)) {
    errors.push(`session_date must be a valid YYYY-MM-DD date (got ${JSON.stringify(outcome.session_date)})`);
  }
  if (!isNonEmptyString(outcome.in_world_date)) {
    errors.push('in_world_date must be a non-empty string');
  }
  if (!isNonEmptyString(outcome.party_name)) {
    errors.push('party_name must be a non-empty string');
  }
  if (!Array.isArray(outcome.pc_names) || outcome.pc_names.length < 1 || outcome.pc_names.length > 6) {
    errors.push('pc_names must be an array of 1 to 6 fictional character names');
  } else {
    const seenNames = new Set();
    for (const name of outcome.pc_names) {
      if (!isNonEmptyString(name)) {
        errors.push('pc_names must contain only non-empty strings');
      } else if (seenNames.has(name.trim())) {
        errors.push(`duplicate PC name in pc_names: ${name}`);
      } else {
        seenNames.add(name.trim());
      }
    }
  }
  if (typeof outcome.pl_publish_consent !== 'boolean') {
    errors.push('pl_publish_consent must be a boolean');
  }
  if (typeof outcome.atlas_commit_ref !== 'string' || outcome.atlas_commit_ref.trim().length < 7) {
    errors.push('atlas_commit_ref must be a git commit SHA string (at least 7 characters)');
  }

  // Validate explored_zones against real world/underground/atlas.json IDs
  if (!Array.isArray(outcome.explored_zones)) {
    errors.push('explored_zones must be an array');
  } else {
    const seenZones = new Set();
    for (let i = 0; i < outcome.explored_zones.length; i++) {
      const z = outcome.explored_zones[i];
      const prefix = `explored_zones[${i}]`;
      if (!isPlainObject(z)) {
        errors.push(`${prefix} must be an object`);
        continue;
      }
      if (!isNonEmptyString(z.atlas_id)) {
        errors.push(`${prefix}.atlas_id must be a non-empty string`);
      } else {
        if (!atlasIndex.ids.has(z.atlas_id)) {
          errors.push(
            `${prefix}.atlas_id "${z.atlas_id}" does not exist in world/underground/atlas.json (never invent Institute IDs)`
          );
        }
        if (seenZones.has(z.atlas_id)) {
          errors.push(`${prefix}.atlas_id "${z.atlas_id}" is duplicated`);
        }
        seenZones.add(z.atlas_id);
      }
      if (!DISCOVERY_STATES.includes(z.discovery_status)) {
        errors.push(`${prefix}.discovery_status invalid: ${JSON.stringify(z.discovery_status)}`);
      }
      if (!REPORT_STATES.includes(z.report_status)) {
        errors.push(`${prefix}.report_status invalid: ${JSON.stringify(z.report_status)}`);
      }
      if (!REGISTRATION_STATES.includes(z.registration_status)) {
        errors.push(`${prefix}.registration_status invalid: ${JSON.stringify(z.registration_status)}`);
      }
      if (z.discovery_status === 'not_visited' && ['reported', 'partial'].includes(z.report_status)) {
        errors.push(`${prefix} (${z.atlas_id}): cannot mark unvisited zone as ${z.report_status}`);
      }
      if (z.observed_summary !== undefined && typeof z.observed_summary !== 'string') {
        errors.push(`${prefix}.observed_summary must be a string`);
      }
      if (z.secret_keywords !== undefined) {
        if (!Array.isArray(z.secret_keywords) || !z.secret_keywords.every(isNonEmptyString)) {
          errors.push(`${prefix}.secret_keywords must be an array of non-empty strings`);
        }
      }
    }
  }

  // Validate unregistered_observations (optional)
  if (outcome.unregistered_observations !== undefined) {
    if (!Array.isArray(outcome.unregistered_observations)) {
      errors.push('unregistered_observations must be an array when provided');
    } else {
      const seenTemp = new Set();
      for (let i = 0; i < outcome.unregistered_observations.length; i++) {
        const obs = outcome.unregistered_observations[i];
        const prefix = `unregistered_observations[${i}]`;
        if (!isPlainObject(obs)) {
          errors.push(`${prefix} must be an object`);
          continue;
        }
        if (typeof obs.temp_key !== 'string' || !/^tmp:[a-z0-9_-]+:[a-z0-9_-]+$/i.test(obs.temp_key)) {
          errors.push(
            `${prefix}.temp_key "${obs.temp_key}" must use pending temporary key format tmp:<scope>:<target> (do not invent formal IDs)`
          );
        } else {
          if (seenTemp.has(obs.temp_key)) errors.push(`${prefix}.temp_key "${obs.temp_key}" is duplicated`);
          seenTemp.add(obs.temp_key);
        }
        if (!isNonEmptyString(obs.anchor_atlas_id) || !atlasIndex.ids.has(obs.anchor_atlas_id)) {
          errors.push(
            `${prefix}.anchor_atlas_id "${obs.anchor_atlas_id}" does not exist in world/underground/atlas.json`
          );
        }
        if (!isNonEmptyString(obs.label)) {
          errors.push(`${prefix}.label must be a non-empty string`);
        }
        if (typeof obs.visited !== 'boolean') {
          errors.push(`${prefix}.visited must be a boolean`);
        }
        if (!REPORT_STATES.includes(obs.report_status)) {
          errors.push(`${prefix}.report_status invalid: ${JSON.stringify(obs.report_status)}`);
        }
        if (obs.visited === false && ['reported', 'partial'].includes(obs.report_status)) {
          errors.push(`${prefix} (${obs.temp_key}): cannot mark unvisited observation as ${obs.report_status}`);
        }
        if (obs.reported_to !== undefined) {
          if (!Array.isArray(obs.reported_to) || !obs.reported_to.every(f => FACTION_KEYS.includes(f))) {
            errors.push(`${prefix}.reported_to must only contain valid faction keys (${FACTION_KEYS.join(', ')})`);
          }
        }
        if (obs.secret_keywords !== undefined) {
          if (!Array.isArray(obs.secret_keywords) || !obs.secret_keywords.every(isNonEmptyString)) {
            errors.push(`${prefix}.secret_keywords must be an array of non-empty strings`);
          }
        }
      }
    }
  }

  // Validate faction_reports
  if (!isPlainObject(outcome.faction_reports)) {
    errors.push('faction_reports must be an object');
  } else {
    const keys = Object.keys(outcome.faction_reports);
    for (const k of FACTION_KEYS) {
      if (!REPORT_STATES.includes(outcome.faction_reports[k])) {
        errors.push(`faction_reports.${k} must be one of ${REPORT_STATES.join('|')} (got ${JSON.stringify(outcome.faction_reports[k])})`);
      }
    }
    for (const k of keys) {
      if (!FACTION_KEYS.includes(k)) {
        errors.push(`faction_reports contains unknown faction key: ${k}`);
      }
    }
  }

  // Validate whale, flower, wolf
  if (typeof outcome.whale_seen !== 'boolean') {
    errors.push('whale_seen must be a boolean');
  }
  if (!WHALE_DISCLOSURE_STATES.includes(outcome.whale_disclosed)) {
    errors.push(`whale_disclosed must be one of ${WHALE_DISCLOSURE_STATES.join('|')}`);
  }
  if (outcome.whale_seen === false && ['reported', 'partial'].includes(outcome.whale_disclosed)) {
    errors.push('whale_disclosed cannot be reported/partial when whale_seen is false');
  }
  if (!FLOWER_DELIVERY_STATES.includes(outcome.flower_delivered)) {
    errors.push(`flower_delivered must be one of ${FLOWER_DELIVERY_STATES.join('|')}`);
  }
  if (outcome.flower_location_status !== undefined && !REPORT_STATES.includes(outcome.flower_location_status)) {
    errors.push(`flower_location_status must be one of ${REPORT_STATES.join('|')}`);
  }
  if (!WOLF_OUTCOMES.includes(outcome.wolf_outcome)) {
    errors.push(`wolf_outcome must be one of ${WOLF_OUTCOMES.join('|')}`);
  }
  if (outcome.wolf_report_status !== undefined && !REPORT_STATES.includes(outcome.wolf_report_status)) {
    errors.push(`wolf_report_status must be one of ${REPORT_STATES.join('|')}`);
  }
  if (outcome.wolf_outcome === 'not_encountered' && ['reported', 'partial'].includes(outcome.wolf_report_status)) {
    errors.push('wolf_report_status cannot be reported/partial when wolf_outcome is not_encountered');
  }
  if (outcome.wolf_outcome === 'kept_secret' && ['reported', 'partial'].includes(outcome.wolf_report_status)) {
    errors.push('wolf_report_status cannot be reported/partial when wolf_outcome is kept_secret');
  }

  // Validate optional commemorative art path
  if (outcome.optional_commemorative_art_path !== null && outcome.optional_commemorative_art_path !== undefined) {
    const p = outcome.optional_commemorative_art_path;
    if (typeof p !== 'string' || !/^assets\/[a-zA-Z0-9._-]+\.webp$/.test(p) || p.includes('..')) {
      errors.push(
        `optional_commemorative_art_path must be null or a safe WebP path matching assets/<filename>.webp (got ${JSON.stringify(p)})`
      );
    }
  }

  // Validate public_notes
  if (outcome.public_notes !== undefined) {
    if (!isPlainObject(outcome.public_notes)) {
      errors.push('public_notes must be an object');
    } else {
      if (outcome.public_notes.highlights !== undefined) {
        if (!Array.isArray(outcome.public_notes.highlights) || !outcome.public_notes.highlights.every(isNonEmptyString)) {
          errors.push('public_notes.highlights must be an array of non-empty strings');
        }
      }
      if (outcome.public_notes.extra_secret_terms !== undefined) {
        if (
          !Array.isArray(outcome.public_notes.extra_secret_terms) ||
          !outcome.public_notes.extra_secret_terms.every(isNonEmptyString)
        ) {
          errors.push('public_notes.extra_secret_terms must be an array of non-empty strings');
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new ValidationError(errors);
  }
}

/**
 * Derive short form alias (e.g. SEGMENT:34 -> S34, NODE:108 -> N108, ROUTE:65 -> R65)
 * for secret-leak detection.
 */
function atlasShorthandRegex(atlasId) {
  const m = /^(SEGMENT|NODE|ROUTE):(\d+)$/.exec(atlasId);
  if (!m) return null;
  const letter = m[1][0];
  return new RegExp(`(?<![A-Z0-9])${letter}${m[2]}(?![0-9])`, 'i');
}

/**
 * Build dynamic spoiler/secrecy rules from the session outcome JSON so any fact
 * or zone marked `kept_secret` or `not_visited` is hard-blocked from public drafts.
 */
export function buildDynamicSecretRules(outcome) {
  const rules = [];
  const addLiteral = (label, term) => {
    const t = String(term || '').trim();
    if (!t) return;
    rules.push({ label, pattern: new RegExp(escapeRegex(t), 'i') });
  };

  // 1. Whale secrecy guard
  const whalePublic =
    outcome.whale_seen === true && ['reported', 'partial'].includes(outcome.whale_disclosed);
  if (!whalePublic) {
    for (const term of ['年渡の鯨', '鯨', 'クジラ', 'くじら', '空に降る雪', '空へ向かう花吹雪', '白い花吹雪']) {
      addLiteral(`kept_secret/unseen whale fact: ${term}`, term);
    }
  }

  // 2. Wolf secrecy guard
  const wolfReport = resolveWolfReportStatus(outcome);
  const wolfPublic =
    !['kept_secret', 'not_encountered'].includes(outcome.wolf_outcome) &&
    ['reported', 'partial'].includes(wolfReport);
  if (!wolfPublic) {
    for (const term of ['巨狼', 'はぐれ狼', '大狼', '狼', 'オオカミ', '巨狼の魔石', '小粒魔石']) {
      addLiteral(`kept_secret/unencountered wolf fact: ${term}`, term);
    }
  }

  // 3. Flower colony / underground lake secrecy guard
  const flowerLoc = resolveFlowerLocationStatus(outcome);
  if (!['reported', 'partial'].includes(flowerLoc)) {
    for (const term of ['群生地', '地底湖', '空雪花の湖']) {
      addLiteral(`kept_secret/unvisited flower location: ${term}`, term);
    }
  }

  // 4. Faction disclosure claim guards
  const fr = outcome.faction_reports || {};
  if (!['reported', 'partial'].includes(fr.cartographers)) {
    rules.push({
      label: 'kept_secret/unvisited cartographers report claim',
      pattern: /王立地図院[へに](?:届|報告|提出)|地図院の控え帳へ書き留め/,
    });
  }
  if (!['reported', 'partial'].includes(fr.garan)) {
    rules.push({
      label: 'kept_secret/unvisited garan report claim',
      pattern: /伽藍の塔(?:の書庫)?[へに](?:収め|報告|提出)/,
    });
  }
  if (!['reported', 'partial'].includes(fr.seiro)) {
    rules.push({
      label: 'kept_secret/unvisited seiro report claim',
      pattern: /新春巡礼の灯り支度が早まっ|星路教会[へに]報告/,
    });
  }
  if (!['reported', 'partial'].includes(fr.tucker)) {
    rules.push({
      label: 'kept_secret/unvisited tucker report claim',
      pattern: /タッカーが上機嫌で来年の帳面|タッカー[へに](?:報告|売却)/,
    });
  }
  if (!['reported', 'partial'].includes(fr.quentha)) {
    rules.push({
      label: 'kept_secret/unvisited quentha report claim',
      pattern: /クェンサ[へに]報告|裏通りの古い石畳でも/,
    });
  }

  // 5. Explored zones marked kept_secret or not_visited
  for (const z of outcome.explored_zones || []) {
    if (z.report_status === 'kept_secret' || z.discovery_status === 'not_visited' || z.report_status === 'not_visited') {
      addLiteral(`kept_secret/unvisited zone ID: ${z.atlas_id}`, z.atlas_id);
      const shortRe = atlasShorthandRegex(z.atlas_id);
      if (shortRe) {
        rules.push({ label: `kept_secret/unvisited zone shorthand: ${z.atlas_id}`, pattern: shortRe });
      }
      if (isNonEmptyString(z.observed_summary)) {
        addLiteral(`kept_secret zone summary (${z.atlas_id})`, z.observed_summary);
      }
      for (const kw of z.secret_keywords || []) {
        addLiteral(`kept_secret zone keyword (${z.atlas_id}): ${kw}`, kw);
      }
    }
  }

  // 6. Unregistered observations marked kept_secret / not_visited / !visited
  for (const obs of outcome.unregistered_observations || []) {
    if (!obs.visited || obs.report_status === 'kept_secret' || obs.report_status === 'not_visited') {
      addLiteral(`kept_secret/unvisited observation key: ${obs.temp_key}`, obs.temp_key);
      addLiteral(`kept_secret/unvisited observation label: ${obs.label}`, obs.label);
      if (isNonEmptyString(obs.summary)) {
        addLiteral(`kept_secret observation summary (${obs.temp_key})`, obs.summary);
      }
      for (const kw of obs.secret_keywords || []) {
        addLiteral(`kept_secret observation keyword (${obs.temp_key}): ${kw}`, kw);
      }
    }
  }

  // 7. Explicit extra secret terms
  for (const term of outcome.public_notes?.extra_secret_terms || []) {
    addLiteral(`custom extra_secret_term: ${term}`, term);
  }

  return rules;
}

/**
 * Audit a candidate public text against both Episode 2+ forbidden terms
 * and dynamic kept_secret rules derived from the outcome JSON.
 */
export function auditCandidateText(text, outcome, documentName = 'candidate') {
  const dynamicRules = buildDynamicSecretRules(outcome);
  const violations = [];

  for (const rule of EP2_FORBIDDEN_PATTERNS) {
    const m = rule.pattern.exec(text);
    if (m) {
      violations.push({
        document: documentName,
        category: 'ep2_forbidden',
        rule: rule.label,
        match: m[0],
      });
    }
  }

  for (const rule of dynamicRules) {
    const m = rule.pattern.exec(text);
    if (m) {
      violations.push({
        document: documentName,
        category: 'kept_secret_leak',
        rule: rule.label,
        match: m[0],
      });
    }
  }

  return {
    ok: violations.length === 0,
    violations,
    checkedEp2Rules: EP2_FORBIDDEN_PATTERNS.length,
    checkedDynamicRules: dynamicRules.length,
  };
}

function getZone(outcome, atlasId) {
  return (outcome.explored_zones || []).find(z => z.atlas_id === atlasId) || null;
}

function isZonePubliclyReported(outcome, atlasId) {
  const z = getZone(outcome, atlasId);
  return Boolean(z && z.discovery_status !== 'not_visited' && ['reported', 'partial'].includes(z.report_status));
}

function formatAtlasDisplay(atlasId, atlasIndex) {
  const entry = atlasIndex.ids.get(atlasId);
  if (!entry) return atlasId;
  const r = entry.record;
  if (r.display_name_ja) return `${r.display_name_ja}（${atlasId}）`;
  if (r.name && r.name !== atlasId) return `${r.name}（${atlasId}）`;
  return atlasId;
}

/**
 * Render choice-reactive Ruosuen Kawaraban (`ルオスエン瓦版`) candidate draft.
 */
export function renderKawaraban(outcome, atlasIndex, { dmDraftOnly = false } = {}) {
  const issueLabel = outcome.kawaraban_issue_label || '新春号外';
  const party = outcome.party_name;
  const fr = outcome.faction_reports;
  const s34Public = isZonePubliclyReported(outcome, 'SEGMENT:34');
  const r65Public = isZonePubliclyReported(outcome, 'ROUTE:65');
  const r3Public = isZonePubliclyReported(outcome, 'ROUTE:3');
  const wolfReport = resolveWolfReportStatus(outcome);
  const flowerLoc = resolveFlowerLocationStatus(outcome);

  // Block A: Cartographers & Road dispatch
  let blockA;
  if (fr.cartographers === 'reported') {
    const roadPhrase = r3Public && r65Public
      ? 'アルデン大街道（ROUTE:3）から65番街道（ROUTE:65）へ至る現況報告'
      : r65Public
        ? '65番街道（ROUTE:65）沿いの現況報告'
        : 'ファーストライト大空洞（AREA:1）の街道現況報告';
    const s34Sentence = s34Public
      ? 'レムナ谷の先から折り返す横道（SEGMENT:34）周辺についても最新の踏み跡と通行所見が控え帳へ書き留められ、年明けの測量照合を待つ運びとなった。'
      : '既知の分岐と標識の無事があらためて確かめられ、次期携行図改訂に向けた控え帳へ記録された。';
    blockA =
      `王立地図院の窓口に、年の瀬ぎりぎりで嬉しい知らせが舞い込んだ。${outcome.session_date}付の記録として、冒険者一行「${party}」より${roadPhrase}が届けられたのである。${s34Sentence}年をまたいで机に向かう測量士たちも、「年末に生の足跡を届けてくれる若い手があるのは頼もしい」と筆を弾ませていた。`;
  } else if (fr.cartographers === 'partial') {
    const roadPhrase = r65Public ? '65番街道（ROUTE:65）沿い' : '大空洞の主要街道沿い';
    blockA =
      `王立地図院には、年の瀬の探索から戻った「${party}」より${roadPhrase}の通行現況が簡潔に届けられた。細かな脇道の先は未測量のまま年を越すが、街道の安全を確かめる生の声に窓口の職員も安堵の息をついていた。`;
  } else {
    blockA =
      '年末の王立地図院では、測量士たちが今年の台帳を閉じ、机の上の携行図と定規を丁寧に片付けていた。大昇降機の最終便に合わせて窓口の灯りも落とされ、次期改訂に向けた新しい探索報告は年明けの持ち越しとなっている。';
  }

  // Block B: Wolf safety notice (strictly gated)
  let blockB;
  const wolfDisclosed =
    !['kept_secret', 'not_encountered'].includes(outcome.wolf_outcome) &&
    ['reported', 'partial'].includes(wolfReport);
  if (wolfDisclosed && ['defeated', 'driven_off', 'cured_and_left'].includes(outcome.wolf_outcome)) {
    const locationText = s34Public
      ? '65番街道の奥手、横道（S34）の先に居座っていた大柄なはぐれ狼'
      : '南側の街道脇に居座っていた大柄なはぐれ狼';
    const creditText = ['reported', 'partial'].includes(fr.cartographers) || ['reported', 'partial'].includes(fr.tucker)
      ? `「${party}」の働きによって`
      : '年末の探索者たちの働きによって';
    blockB =
      `また、ここしばらく採集人や旅人を遠ざけていた${locationText}の騒動が、${creditText}年越し前に収まったとの知らせが入った。門（GATE 1）の詰所でも「これで年明けの見回りもずいぶん歩きやすくなる」と胸をなで下ろす声が上がっている。`;
  } else if (wolfDisclosed && ['bypassed', 'retreated'].includes(outcome.wolf_outcome)) {
    const locationText = s34Public ? '65番街道の南手、横道（S34）付近' : '南側の街道から外れた脇道付近';
    blockB =
      `一方、門（GATE 1）の掲示板には新しい注意書きが貼られた。${locationText}に気の立った大狼が居座っているとの報告があり、年明けに出かける者は覆い付きランタンを絞り、単独で踏み込まぬよう呼びかけられている。`;
  } else {
    blockB =
      '門（GATE 1）と大昇降機（HOME）の乗り場では、年末短縮営業の案内とともに最終便（22時）を知らせる鐘が忙しなく鳴り響いている。土産を抱えた山師や帰省客が次々と地上へ上がり、地下広場にも静かな年越しの空気が満ちてきた。';
  }

  // Block C: Seiro Church & Whale branch (strictly gated)
  let blockC;
  const whalePublic =
    outcome.whale_seen === true && ['reported', 'partial'].includes(outcome.whale_disclosed);
  if (whalePublic && outcome.whale_disclosed === 'reported' && fr.seiro === 'reported') {
    blockC =
      '星路教会の聖堂では、年明けを待たずに静かなざわめきが広がっている。年の瀬の地下で「年渡の鯨」を目にしたという知らせが教会へ届き、新春の巡礼に向けた灯りの支度が例年より早まったというのだ。古くから幸運の兆しと語り継がれる名に、鐘の音へ耳を傾ける市民の表情もどこか晴れやかである。';
  } else if (whalePublic) {
    blockC =
      'モグラの寝床の湯気の向こうでは、年の瀬らしい小さな噂が囁かれている。地下の暗がりで「空に向かって白い花吹雪が舞うような景色と、巨大な鯨の影を見た者がいる」という話だ。半信半疑で笑い飛ばす客も多いが、古参の探索者ばかりは杯を止めて静かに聞き入っていた。';
  } else {
    blockC =
      '星路教会では年越しの祈りと新春巡礼の支度が穏やかに進み、地上の河港と地下の空中港からは故郷へ帰る人々を乗せた船が次々と旅立っている。それぞれの帰る場所と新しい年への願いを乗せて、ルオスエンの師走は静かに更けていく。';
  }

  // Block D: Garan / Tucker / Flower / Quentha subtle echoes
  const echoes = [];
  if (fr.garan === 'reported') {
    if (['reported', 'partial'].includes(flowerLoc)) {
      echoes.push(
        '伽藍の塔の書庫には、冬の地下湖畔で確かめられた空雪花の生きた現地所見が新しく収められ、長年の記録の食い違いを読み解く手がかりとして研究員たちが目を細めていた。'
      );
    } else {
      echoes.push(
        '伽藍の塔の書庫には、冬の地下植物に関する新しい観察記録が収められ、仕事納め間際の閲覧室にささやかな活気をもたらしていた。'
      );
    }
  } else if (fr.garan === 'partial') {
    echoes.push(
      '伽藍の塔では年末の標本整理が終わり、受付の控え帳に「年明けにまた詳しい所見を伺いたい」と小さな覚書が残されていた。'
    );
  }

  if (fr.tucker === 'reported') {
    echoes.push(
      'モグラ商館のチクタク掲示板は年内の依頼札をすべて下ろし終えたが、世話役のタッカーは上機嫌で来年の帳面に新しい頁を開いていたという。'
    );
  } else if (fr.tucker === 'partial') {
    echoes.push(
      'モグラの寝床の片隅では、タッカーが年の瀬の帳面を閉じながら「年明けも面白い話が転がり込みそうだ」と髭を揺らしていた。'
    );
  }

  if (outcome.flower_delivered === 'full' || outcome.flower_delivered === 'partial') {
    echoes.push(
      '西広場では、年の瀬の鐘が鳴る前に白い花を添えた年始の便りを抱えて駆けていく配達員の晴れやかな姿が見かけられた。忙しない師走でも、ささやかな約束はちゃんと誰かの手元へ届くらしい。'
    );
  }

  if (fr.quentha === 'reported' || fr.quentha === 'partial') {
    echoes.push(
      'また、裏通りの古い石畳でも、年の瀬に筋を通した探索者たちの働きぶりが静かな語り草になっていたとか。'
    );
  }

  if (echoes.length === 0) {
    echoes.push(
      'モグラの寝床の鍋からは温かな湯気が立ちのぼり、泥を落としたばかりの冒険者たちが今年一番の旅を肴に杯を傾けている。'
    );
  }

  const blockD = echoes.join('\n\n');

  // Block E: Next year hook (Sakurai #162)
  const blockE =
    '年の瀬の鐘が鳴り終われば、自由迷宮都市ルオスエンにまた新しい一年がやって来る。地図の余白も、まだ名前のない道も、この街の下にはいくらでも残っている。年を越えた先にどんな依頼と景色が待っているのか、紙面を畳んだあとも楽しみにしていたい。';

  const banner = dmDraftOnly
    ? '> **[DM-INTERNAL DRAFT ONLY — PL CONSENT PENDING]** `pl_publish_consent` が `false` のため公開不可。\n\n'
    : '';

  return `${banner}# ルオスエン瓦版 — ${issueLabel}

*RUOSUEN BROADSHEET — YEAR'S END*

> ${outcome.in_world_date}（記録日：${outcome.session_date}）／西広場・大昇降機前 刷り立て一枚

## 地下街道の便り：<wbr>年の瀬の測量帳より

*DISPATCH FROM THE UNDERGROUND*

${blockA}

${blockB}

## 街角の噂と、<wbr>新しい年の気配

*WHISPERS OF THE NEW YEAR*

${blockC}

${blockD}

---

${blockE}
`;
}

/**
 * Render player-facing Adventure Log (`adventures/`) candidate draft
 * matching `adventures/最初の冒険.md` chapter-door Markdown structure.
 */
export function renderAdventureLog(outcome, atlasIndex, { dmDraftOnly = false } = {}) {
  const party = outcome.party_name;
  const pcList = outcome.pc_names.join('、');
  const fr = outcome.faction_reports;
  const wolfReport = resolveWolfReportStatus(outcome);
  const flowerLoc = resolveFlowerLocationStatus(outcome);
  const whalePublic =
    outcome.whale_seen === true && ['reported', 'partial'].includes(outcome.whale_disclosed);

  // Optional L6-b commemorative art line
  const artLine = outcome.optional_commemorative_art_path
    ? `![${party}の第一話記念イラスト](../${outcome.optional_commemorative_art_path})\n\n`
    : '';

  // Publicly disclosed route zones ONLY (never list kept_secret or not_visited)
  const publicZones = (outcome.explored_zones || []).filter(
    z => z.discovery_status !== 'not_visited' && ['reported', 'partial'].includes(z.report_status)
  );

  let routeSection;
  if (publicZones.length > 0) {
    const zoneNames = publicZones.map(z => formatAtlasDisplay(z.atlas_id, atlasIndex)).join('、');
    routeSection =
      `一行がたどった公開記録上の行程は、${zoneNames}へと続いた。地下の冷気と明かりを確かめ合いながら、四人は一歩ずつ自分たちの足で道を刻んでいった。`;
  } else {
    routeSection =
      '四人は大昇降機を降り、年の瀬の地下へと足を踏み入れた。どこをどう抜けたのか、その細かな足取りは一行だけの記憶として胸のうちにしまわれている。';
  }

  // Optional spoiler-audited table highlights
  const highlights = outcome.public_notes?.highlights || [];
  const highlightsSection = highlights.length > 0
    ? highlights.map(h => h.trim()).join('\n\n')
    : '初めての顔合わせと相談から始まった旅は、誰か一人の力ではなく、四人が互いの目と手と知恵を持ち寄ることで形になっていった。';

  // Return & echoes (choice-reactive, strictly obeying kept_secret boundaries)
  const returnParagraphs = [];
  if (outcome.flower_delivered === 'full') {
    returnParagraphs.push(
      '地上へ戻った四人を待っていたのは、約束の白い花を待ちわびていた配達員の笑顔だった。年の瀬の小さな頼み事は無事に果たされ、花便りは新しい年へ向けて送り出された。'
    );
  } else if (outcome.flower_delivered === 'partial') {
    returnParagraphs.push(
      '限られた本数ではあったものの、持ち帰られた白い花は確かに手渡され、年の瀬の便りに温かな彩りを添えた。'
    );
  } else if (outcome.flower_delivered === 'none') {
    returnParagraphs.push(
      '今回は花を持ち帰るまでには至らなかったが、四人は無事に地上へ戻り、引き返す判断も含めて自分たちの冒険の第一歩を踏み出した。'
    );
  } else {
    returnParagraphs.push(
      '依頼の扱いにはそれぞれの選択が残り、四人は自分たちの意思で年の瀬の旅を締めくくった。'
    );
  }

  const wolfDisclosed =
    !['kept_secret', 'not_encountered'].includes(outcome.wolf_outcome) &&
    ['reported', 'partial'].includes(wolfReport);
  if (wolfDisclosed && ['defeated', 'driven_off', 'cured_and_left'].includes(outcome.wolf_outcome)) {
    returnParagraphs.push(
      '道中で立ちはだかった大柄なはぐれ狼の騒動も収まり、地下街道には年の瀬らしい静けさが戻った。'
    );
  } else if (wolfDisclosed && ['bypassed', 'retreated'].includes(outcome.wolf_outcome)) {
    returnParagraphs.push(
      '脇道に潜む大狼への警戒は街にも伝えられ、次に向かう探索者たちへの貴重な備えとなった。'
    );
  }

  if (whalePublic) {
    returnParagraphs.push(
      'そして、地下の暗がりの向こうで目にした「年渡の鯨」の記憶は、新しい年の幸運を願う静かな余韻として語り継がれていくことになる。'
    );
  }

  const reportedInstitutions = [];
  if (['reported', 'partial'].includes(fr.cartographers)) reportedInstitutions.push('王立地図院');
  if (['reported', 'partial'].includes(fr.garan)) reportedInstitutions.push('伽藍の塔');
  if (['reported', 'partial'].includes(fr.seiro)) reportedInstitutions.push('星路教会');
  if (['reported', 'partial'].includes(fr.tucker)) reportedInstitutions.push('モグラ商館');
  if (['reported', 'partial'].includes(fr.quentha)) reportedInstitutions.push('街の裏手を知る人々');

  if (reportedInstitutions.length > 0) {
    const locTail = ['reported', 'partial'].includes(flowerLoc)
      ? '地底湖と空雪花をめぐる確かな手応えとともに、'
      : '';
    returnParagraphs.push(
      `${locTail}一行の報告は${reportedInstitutions.join('・')}へと届き、ルオスエンの街に小さな変化の波紋を広げた。`
    );
  }

  const banner = dmDraftOnly
    ? '> **[DM-INTERNAL DRAFT ONLY — PL CONSENT PENDING]** `pl_publish_consent` が `false` のため公開不可。\n\n'
    : '';

  return `${banner}# 第一話の記録

## 第一話<br>ある年の瀬、<wbr>ルオスエンにて

*CHAPTER I — PLAYLOG*

${artLine}> **記録日**：${outcome.session_date}（作中：${outcome.in_world_date}）
>
> **一行**：${party}（${pcList}）

年の瀬、自由迷宮都市ルオスエン。

大昇降機の響きと帰省客のざわめきが残る街で、四人の冒険者がひとつの小さな頼み事から地下へ向かった。

${routeSection}

${highlightsSection}

${returnParagraphs.join('\n\n')}

## 新しい年へ、<wbr>次の<wbr>冒険へ

*THE JOURNEY CONTINUES*

年の瀬の小さな依頼は、四人がこの街で歩み始める最初の一歩になった。

明かりを直し、地図に新しい印を書き足した先で、次の冒険が静かに待っている。

[この街で冒険する](次の冒険.md)
`;
}

/**
 * Render DM-only Living Atlas patch plan separating world/ vs dm/ updates
 * per world/underground/README.md v0.3.
 */
export function renderLivingAtlasPatchPlan(outcome, atlasIndex) {
  const worldReportZones = [];
  const dmOnlyZones = [];
  const untouchedZones = [];

  for (const z of outcome.explored_zones || []) {
    if (z.discovery_status === 'not_visited' || z.report_status === 'not_visited') {
      untouchedZones.push(z);
    } else if (z.report_status === 'kept_secret') {
      dmOnlyZones.push(z);
    } else if (z.registration_status === 'propose_report_only' || z.registration_status === 'pending_survey') {
      worldReportZones.push(z);
    } else {
      untouchedZones.push(z);
    }
  }

  const unregPublic = [];
  const unregDmOnly = [];
  const unregUnvisited = [];
  for (const obs of outcome.unregistered_observations || []) {
    if (!obs.visited || obs.report_status === 'not_visited') {
      unregUnvisited.push(obs);
    } else if (obs.report_status === 'kept_secret') {
      unregDmOnly.push(obs);
    } else {
      unregPublic.push(obs);
    }
  }

  const lines = [
    '# Living Atlas 更新パッチ計画（DMレビュー専用・自動適用なし）',
    '',
    `> **セッションID**：\`${outcome.session_id}\` ／ **開催日**：\`${outcome.session_date}\` ／ **基準台帳コミット**：\`${outcome.atlas_commit_ref}\``,
    `> **パーティー**：${outcome.party_name} ／ **PL公開同意**：\`${outcome.pl_publish_consent}\``,
    '> **重要**：本計画は提案ドラフトであり、`world/underground/atlas.json` および `dm/underground/atlas.json` は一切変更されていません。必ず作者確認のうえ専用PRで反映してください。',
    '',
    '## 1. 霧（Fog of War）保持確認',
    '',
  ];

  const s34Zone = getZone(outcome, 'SEGMENT:34');
  if (!s34Zone || s34Zone.discovery_status === 'not_visited' || s34Zone.report_status === 'kept_secret' || s34Zone.report_status === 'not_visited') {
    lines.push(
      '- **`SEGMENT:34` の霧は完全維持**：未訪問または `kept_secret` のため、`world/underground/atlas.json` 側の `SEGMENT:34` は `to: null` のまま無変更とする。'
    );
  } else {
    lines.push(
      `- **\`SEGMENT:34\`（report_status: \`${s34Zone.report_status}\`）**：地図院による現地測量が完了するまで \`SEGMENT:34.to: null\` を維持し、まずは不変の \`REPORT\`（\`certainty: "reported"\`）追記のみを提案する。`
    );
  }

  lines.push('', '## 2. `world/underground/atlas.json` への提案対象（公開報告済みのみ）', '');
  if (worldReportZones.length === 0) {
    lines.push('- 該当なし（既知区間の変更不要、またはすべて未訪問・秘匿）。');
  } else {
    for (const z of worldReportZones) {
      lines.push(
        `- \`${z.atlas_id}\`（${formatAtlasDisplay(z.atlas_id, atlasIndex)}）：\`discovery=${z.discovery_status}\`, \`report=${z.report_status}\`, \`registration=${z.registration_status}\` — 既存レコードは書き換えず、不変 \`REPORT\` 追加または承認済み \`history\` 追記のみ検討。`
      );
    }
    const reportSubjects = worldReportZones.map(z => z.atlas_id);
    const sampleReport = {
      id: `tmp:${outcome.session_id}:report-cartographers`,
      name: null,
      registration: 'pending',
      approval: 'provisional',
      lifecycle: 'active',
      source: 'episodes/ep01-winter-flower/README.md',
      history: [],
      subjects: reportSubjects,
      observer: outcome.party_name,
      observed_at: `${outcome.session_date}（${outcome.in_world_date}）`,
      reported_at: ['reported', 'partial'].includes(outcome.faction_reports.cartographers)
        ? `${outcome.session_date}（帰還後・王立地図院）`
        : null,
      knowledge_holders: ['reported', 'partial'].includes(outcome.faction_reports.cartographers)
        ? [outcome.party_name, '王立地図院']
        : [outcome.party_name],
      certainty: 'reported',
      claim: '第一話実卓での観測報告を受領。地図院による公式測量・正式採番は未実施。',
    };
    lines.push('', '### 提案 `REPORT` JSON雛形（不変レコード・`world/underground/atlas.json` 用）', '', '```json', JSON.stringify(sampleReport, null, 2), '```');
  }

  lines.push('', '## 3. `dm/underground/atlas.json` のみに隔離する秘匿記録（`kept_secret`）', '');
  if (dmOnlyZones.length === 0 && unregDmOnly.length === 0) {
    lines.push('- 秘匿隔離対象なし。');
  } else {
    for (const z of dmOnlyZones) {
      lines.push(`- 既存ID \`${z.atlas_id}\`：\`kept_secret\` のため \`world/\` 側の霧を晴らさず、DMセッション原記録または \`dm/underground/atlas.json\`（\`refines\`）のみに留める。`);
    }
    for (const obs of unregDmOnly) {
      lines.push(
        `- 暫定キー \`${obs.temp_key}\`（起点：\`${obs.anchor_atlas_id}\`／名称：${obs.label}）：\`kept_secret\` のため \`world/underground/atlas.json\` へ絶対に昇格させず、必要時のみ \`dm/underground/atlas.json\` に \`registration: "pending"\`（\`refines: "${obs.anchor_atlas_id}"\` 等）で保持する。`
      );
    }
  }

  lines.push('', '## 4. 未登録新規観測（報告済み・暫定キー候補）', '');
  if (unregPublic.length === 0) {
    lines.push('- 報告済みの未登録観測なし。');
  } else {
    for (const obs of unregPublic) {
      lines.push(
        `- \`${obs.temp_key}\`（起点：\`${obs.anchor_atlas_id}\`／${obs.label}／報告先：${(obs.reported_to || []).join(', ') || '未指定'}）：正式採番は最新 \`main\` 確認と作者承認後に行い、それまでは \`registration: "pending"\`・距離/標高 \`null\` を厳守する。`
      );
    }
  }

  lines.push('', '## 5. 未訪問・無変更レコード（霧を維持）', '');
  if (untouchedZones.length === 0 && unregUnvisited.length === 0) {
    lines.push('- なし。');
  } else {
    for (const z of untouchedZones) {
      lines.push(`- \`${z.atlas_id}\`（\`discovery=${z.discovery_status}\`, \`registration=${z.registration_status}\`）：変更なし。`);
    }
    for (const obs of unregUnvisited) {
      lines.push(`- \`${obs.temp_key}\`（${obs.label}）：未訪問のため台帳へ登録しない。`);
    }
  }

  lines.push(
    '',
    '## 6. 反映時の必須検証コマンド',
    '',
    '```sh',
    'node scripts/verify-underground.mjs',
    'node --test tests/underground.test.mjs',
    'node scripts/verify-underground.mjs --target <TARGET_SHA> --head <HEAD_SHA> --merge-base <MERGE_BASE_SHA>',
    '```',
    ''
  );

  return lines.join('\n');
}

/**
 * Hard safety check ensuring the CLI can NEVER write into repo root or any
 * protected public Pages / canonical world directory.
 */
export function assertSafeOutputDir(outDir, repoRoot = REPO_ROOT) {
  const resolvedOut = path.resolve(outDir);
  const resolvedRoot = path.resolve(repoRoot);

  if (resolvedOut === resolvedRoot) {
    throw new UnsafeOutputPathError(
      `Refusing to write directly into repository root: ${resolvedOut}`
    );
  }
  for (const dir of PROTECTED_DIRS) {
    const protectedPath = path.join(resolvedRoot, dir);
    if (resolvedOut === protectedPath || resolvedOut.startsWith(protectedPath + path.sep)) {
      throw new UnsafeOutputPathError(
        `Refusing to write into protected public/canonical directory "${dir}": ${resolvedOut}`
      );
    }
  }
}

/**
 * Run full validation, in-memory rendering, hard spoiler audit, and write
 * candidate outputs ONLY to a safe staging/dry-run directory.
 */
export function generatePostSessionKit({
  outcome,
  atlasPath = DEFAULT_ATLAS_PATH,
  outDir = null,
  allowNoConsentDmDraft = false,
  repoRoot = REPO_ROOT,
}) {
  const atlasIndex = loadAtlasIndex(atlasPath);
  validateOutcome(outcome, atlasIndex);

  const dmDraftOnly = outcome.pl_publish_consent !== true;
  if (dmDraftOnly && !allowNoConsentDmDraft) {
    throw new ConsentError(
      'pl_publish_consent is false: public candidate generation blocked. Obtain consent from all 4 PLs (pl_publish_consent: true), or pass --allow-no-consent-dm-draft for DM-internal preview only.'
    );
  }

  const kawaraban = renderKawaraban(outcome, atlasIndex, { dmDraftOnly });
  const adventureLog = renderAdventureLog(outcome, atlasIndex, { dmDraftOnly });
  const atlasPatchPlan = renderLivingAtlasPatchPlan(outcome, atlasIndex);

  // Hard spoiler audit IN MEMORY before writing any file to disk
  const kawarabanAudit = auditCandidateText(kawaraban, outcome, 'kawaraban-e01-candidate.md');
  const logAudit = auditCandidateText(adventureLog, outcome, 'adventure-log-e01-candidate.md');
  const allViolations = [...kawarabanAudit.violations, ...logAudit.violations];

  if (allViolations.length > 0) {
    throw new SpoilerViolationError(allViolations);
  }

  const targetDir = outDir
    ? path.resolve(outDir)
    : fs.mkdtempSync(path.join(os.tmpdir(), 'ruosuen-e01-post-session-'));

  assertSafeOutputDir(targetDir, repoRoot);
  fs.mkdirSync(targetDir, { recursive: true });

  const auditReport = {
    schema_version: outcome.schema_version,
    session_id: outcome.session_id,
    generated_at: new Date().toISOString(),
    atlas_version: atlasIndex.version,
    validated_atlas_ids: (outcome.explored_zones || []).map(z => z.atlas_id),
    validated_anchor_ids: (outcome.unregistered_observations || []).map(o => o.anchor_atlas_id),
    pl_publish_consent: outcome.pl_publish_consent,
    publishable: !dmDraftOnly,
    spoiler_audit: {
      ok: true,
      violations: [],
      kawaraban_checks: {
        ep2_rules: kawarabanAudit.checkedEp2Rules,
        dynamic_secret_rules: kawarabanAudit.checkedDynamicRules,
      },
      adventure_log_checks: {
        ep2_rules: logAudit.checkedEp2Rules,
        dynamic_secret_rules: logAudit.checkedDynamicRules,
      },
    },
    files: [
      'kawaraban-e01-candidate.md',
      'adventure-log-e01-candidate.md',
      'living-atlas-patch-plan.md',
      'spoiler-audit-report.json',
    ],
  };

  fs.writeFileSync(path.join(targetDir, 'kawaraban-e01-candidate.md'), kawaraban, 'utf8');
  fs.writeFileSync(path.join(targetDir, 'adventure-log-e01-candidate.md'), adventureLog, 'utf8');
  fs.writeFileSync(path.join(targetDir, 'living-atlas-patch-plan.md'), atlasPatchPlan, 'utf8');
  fs.writeFileSync(
    path.join(targetDir, 'spoiler-audit-report.json'),
    JSON.stringify(auditReport, null, 2) + '\n',
    'utf8'
  );

  return {
    outDir: targetDir,
    kawaraban,
    adventureLog,
    atlasPatchPlan,
    auditReport,
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--outcome') args.outcome = argv[++i];
    else if (token === '--out') args.out = argv[++i];
    else if (token === '--atlas') args.atlas = argv[++i];
    else if (token === '--audit-file') args.auditFile = argv[++i];
    else if (token === '--allow-no-consent-dm-draft') args.allowNoConsentDmDraft = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else throw new Error(`Unknown CLI argument: ${token}`);
  }
  return args;
}

function printUsage() {
  console.log(`Usage:
  node episodes/ep01-winter-flower/post-session/prepare-e01-post-session.mjs --outcome <outcome.json> [--out <staging-dir>] [--atlas <atlas.json>] [--allow-no-consent-dm-draft]
  node episodes/ep01-winter-flower/post-session/prepare-e01-post-session.mjs --outcome <outcome.json> --audit-file <draft.md> [--atlas <atlas.json>]

Safety:
  - Defaults to a temporary dry-run directory in OS tmpdir.
  - Refuses to write into docs/, players/, adventures/, assets/, world/, .github/, or repo root.
  - Hard-blocks Episode 2+ DM secrets and any fact/zone marked kept_secret.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = parseCliArgs(process.argv.slice(2));
    if (args.help || !args.outcome) {
      printUsage();
      process.exit(args.help ? 0 : 2);
    }
    const atlasPath = args.atlas ? path.resolve(args.atlas) : DEFAULT_ATLAS_PATH;
    const outcome = JSON.parse(fs.readFileSync(path.resolve(args.outcome), 'utf8'));

    if (args.auditFile) {
      const atlasIndex = loadAtlasIndex(atlasPath);
      validateOutcome(outcome, atlasIndex);
      const draftPath = path.resolve(args.auditFile);
      const text = fs.readFileSync(draftPath, 'utf8');
      const result = auditCandidateText(text, outcome, path.basename(draftPath));
      if (!result.ok) {
        throw new SpoilerViolationError(result.violations);
      }
      console.log(
        `SPOILER AUDIT PASSED: ${path.basename(draftPath)} (${result.checkedEp2Rules} Ep2+ rules, ${result.checkedDynamicRules} dynamic secret rules)`
      );
      process.exit(0);
    }

    const res = generatePostSessionKit({
      outcome,
      atlasPath,
      outDir: args.out || null,
      allowNoConsentDmDraft: Boolean(args.allowNoConsentDmDraft),
    });
    console.log(`Dry-run post-session kit generated in: ${res.outDir}`);
    console.log(`Publishable: ${res.auditReport.publishable}`);
    console.log(
      `Spoiler audit: OK (kawaraban=${res.auditReport.spoiler_audit.kawaraban_checks.ep2_rules}+${res.auditReport.spoiler_audit.kawaraban_checks.dynamic_secret_rules} rules, log=${res.auditReport.spoiler_audit.adventure_log_checks.ep2_rules}+${res.auditReport.spoiler_audit.adventure_log_checks.dynamic_secret_rules} rules)`
    );
  } catch (err) {
    console.error('ERROR:', err.message);
    process.exit(1);
  }
}
