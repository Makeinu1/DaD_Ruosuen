import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  DEFAULT_ATLAS_PATH,
  REPO_ROOT,
  ConsentError,
  SpoilerViolationError,
  UnsafeOutputPathError,
  ValidationError,
  auditCandidateText,
  generatePostSessionKit,
  loadAtlasIndex,
  validateOutcome,
} from '../../episodes/ep01-winter-flower/post-session/prepare-e01-post-session.mjs';

const CLI_PATH = path.join(REPO_ROOT, 'episodes', 'ep01-winter-flower', 'post-session', 'prepare-e01-post-session.mjs');
const TEMPLATE_PATH = path.join(
  REPO_ROOT,
  'episodes',
  'ep01-winter-flower',
  'post-session',
  'session-outcome-template.json'
);

function makeTmpDir(prefix = 'ruosuen-kit-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function makeFullDisclosureOutcome() {
  return {
    schema_version: '1.0',
    session_id: 'e01-test-full',
    session_date: '2026-12-28',
    in_world_date: '年の瀬、自由迷宮都市ルオスエン',
    party_name: '白雪の灯火隊',
    pc_names: ['オリバー', 'ロラン', 'セリア', 'カイン'],
    pl_publish_consent: true,
    atlas_commit_ref: '38c70ef',
    explored_zones: [
      {
        atlas_id: 'FACILITY:HOME',
        discovery_status: 'visited_known',
        report_status: 'reported',
        registration_status: 'existing_registered',
        observed_summary: '大昇降機で往復した。',
      },
      {
        atlas_id: 'AREA:1',
        discovery_status: 'visited_known',
        report_status: 'reported',
        registration_status: 'existing_registered',
      },
      {
        atlas_id: 'NODE:GATE',
        discovery_status: 'visited_known',
        report_status: 'reported',
        registration_status: 'existing_registered',
      },
      {
        atlas_id: 'ROUTE:3',
        discovery_status: 'visited_known',
        report_status: 'reported',
        registration_status: 'existing_registered',
      },
      {
        atlas_id: 'ROUTE:65',
        discovery_status: 'visited_known',
        report_status: 'reported',
        registration_status: 'existing_registered',
      },
      {
        atlas_id: 'NODE:108',
        discovery_status: 'visited_known',
        report_status: 'reported',
        registration_status: 'propose_report_only',
      },
      {
        atlas_id: 'SEGMENT:34',
        discovery_status: 'discovered_unregistered',
        report_status: 'reported',
        registration_status: 'pending_survey',
        observed_summary: '奥棚口から先の洞窟へ通じる踏み跡を確認した。',
      },
    ],
    unregistered_observations: [
      {
        temp_key: 'tmp:e01:s34-cave',
        anchor_atlas_id: 'SEGMENT:34',
        label: '奥棚口先の洞窟',
        visited: true,
        report_status: 'reported',
        reported_to: ['cartographers', 'tucker'],
        summary: '岩柱のある広間を経て先へ抜ける洞窟を確認。',
      },
      {
        temp_key: 'tmp:e01:s34-lake',
        anchor_atlas_id: 'SEGMENT:34',
        label: '奥棚口先の地底湖',
        visited: true,
        report_status: 'reported',
        reported_to: ['cartographers', 'tucker', 'garan'],
        summary: '白い花の咲く静かな湖岸を確認。',
      },
    ],
    faction_reports: {
      tucker: 'reported',
      cartographers: 'reported',
      garan: 'reported',
      seiro: 'reported',
      quentha: 'reported',
    },
    whale_seen: true,
    whale_disclosed: 'reported',
    flower_delivered: 'full',
    flower_location_status: 'reported',
    wolf_outcome: 'defeated',
    wolf_report_status: 'reported',
    optional_commemorative_art_path: 'assets/ruosuen-first-adventure-b.webp',
    kawaraban_issue_label: '新春号外',
    public_notes: {
      highlights: ['四人で明かりを絞り、岩柱の陰を活かして見事に連携した。'],
      extra_secret_terms: [],
    },
  };
}

function makeAllSecretOutcome() {
  return {
    schema_version: '1.0',
    session_id: 'e01-test-secret',
    session_date: '2026-12-28',
    in_world_date: '年の瀬、自由迷宮都市ルオスエン',
    party_name: '静かな四つの灯',
    pc_names: ['オリバー', 'ロラン', 'セリア', 'カイン'],
    pl_publish_consent: true,
    atlas_commit_ref: '38c70ef',
    explored_zones: [
      {
        atlas_id: 'NODE:GATE',
        discovery_status: 'visited_known',
        report_status: 'kept_secret',
        registration_status: 'existing_registered',
      },
      {
        atlas_id: 'ROUTE:3',
        discovery_status: 'visited_known',
        report_status: 'kept_secret',
        registration_status: 'existing_registered',
      },
      {
        atlas_id: 'ROUTE:65',
        discovery_status: 'visited_known',
        report_status: 'kept_secret',
        registration_status: 'existing_registered',
      },
      {
        atlas_id: 'SEGMENT:34',
        discovery_status: 'discovered_unregistered',
        report_status: 'kept_secret',
        registration_status: 'unregistered_dm_only',
        observed_summary: '秘密の奥棚口で不思議な苔を見つけた。',
        secret_keywords: ['秘密の抜け道', '奥棚口の刻印'],
      },
    ],
    unregistered_observations: [
      {
        temp_key: 'tmp:e01:s34-cave',
        anchor_atlas_id: 'SEGMENT:34',
        label: '秘匿洞窟X',
        visited: true,
        report_status: 'kept_secret',
        reported_to: [],
        summary: '狼と戦った広間の詳細は誰にも話さない。',
        secret_keywords: ['北西岩棚の秘密'],
      },
      {
        temp_key: 'tmp:e01:s34-lake',
        anchor_atlas_id: 'SEGMENT:34',
        label: '秘匿地底湖Y',
        visited: true,
        report_status: 'kept_secret',
        reported_to: [],
        summary: '湖岸の正確な場所は四人の秘密とした。',
      },
    ],
    faction_reports: {
      tucker: 'kept_secret',
      cartographers: 'kept_secret',
      garan: 'kept_secret',
      seiro: 'kept_secret',
      quentha: 'kept_secret',
    },
    whale_seen: true,
    whale_disclosed: 'kept_secret',
    flower_delivered: 'full',
    flower_location_status: 'kept_secret',
    wolf_outcome: 'defeated',
    wolf_report_status: 'kept_secret',
    optional_commemorative_art_path: null,
    kawaraban_issue_label: '年の瀬号外',
    public_notes: {
      highlights: ['年の瀬の依頼を終え、四人は静かにモグラの寝床で温かい料理を囲んだ。'],
      extra_secret_terms: ['四人の秘密の合言葉'],
    },
  };
}

test('session-outcome-template.json validates cleanly against real world/underground/atlas.json', () => {
  const atlasIndex = loadAtlasIndex(DEFAULT_ATLAS_PATH);
  const template = JSON.parse(fs.readFileSync(TEMPLATE_PATH, 'utf8'));
  assert.doesNotThrow(() => validateOutcome(template, atlasIndex));
  assert.equal(template.pl_publish_consent, false, 'template must default to pl_publish_consent: false');
});

test('full-disclosure branch renders party credit, Seiro pilgrimage, wolf clearance, chapter-door log, and passes audit', () => {
  const outDir = makeTmpDir();
  try {
    const outcome = makeFullDisclosureOutcome();
    const res = generatePostSessionKit({ outcome, outDir });

    assert.equal(res.auditReport.publishable, true);
    assert.equal(res.auditReport.spoiler_audit.ok, true);

    // Kawaraban checks (Sakurai #095 & #104)
    assert.match(res.kawaraban, /白雪の灯火隊/);
    assert.match(res.kawaraban, /2026-12-28/);
    assert.match(res.kawaraban, /SEGMENT:34/);
    assert.match(res.kawaraban, /はぐれ狼/);
    assert.match(res.kawaraban, /星路教会/);
    assert.match(res.kawaraban, /年渡の鯨/);
    assert.match(res.kawaraban, /伽藍の塔/);
    assert.match(res.kawaraban, /タッカー/);

    // Adventure log checks (matches adventures/最初の冒険.md chapter-door structure)
    assert.match(res.adventureLog, /^# 第一話の記録/m);
    assert.match(res.adventureLog, /## 第一話<br>ある年の瀬、<wbr>ルオスエンにて/);
    assert.match(res.adventureLog, /^\*CHAPTER I — PLAYLOG\*$/m);
    assert.match(res.adventureLog, /!\[白雪の灯火隊の第一話記念イラスト\]\(\.\.\/assets\/ruosuen-first-adventure-b\.webp\)/);
    assert.match(res.adventureLog, /## 新しい年へ、<wbr>次の<wbr>冒険へ/);
    assert.match(res.adventureLog, /^\*THE JOURNEY CONTINUES\*$/m);
    assert.match(res.adventureLog.trimEnd(), /\[この街で冒険する\]\(次の冒険\.md\)$/);

    // Atlas patch plan distinguishes discovery vs report vs survey
    assert.match(res.atlasPatchPlan, /"certainty": "reported"/);
    assert.match(res.atlasPatchPlan, /SEGMENT:34\.to: null/);

    // All 4 expected files exist in outDir
    for (const f of res.auditReport.files) {
      assert.equal(fs.existsSync(path.join(outDir, f)), true, `missing output file: ${f}`);
    }
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('all-secret branch guarantees ZERO kept_secret facts leak into Kawaraban or Adventure Log', () => {
  const outDir = makeTmpDir();
  try {
    const outcome = makeAllSecretOutcome();
    const res = generatePostSessionKit({ outcome, outDir });

    const combinedPublic = `${res.kawaraban}\n${res.adventureLog}`;
    const forbiddenInSecretBranch = [
      '年渡の鯨',
      '鯨',
      'クジラ',
      '巨狼',
      'はぐれ狼',
      '狼',
      'SEGMENT:34',
      'S34',
      'ROUTE:65',
      '地底湖',
      '群生地',
      '秘密の抜け道',
      '奥棚口の刻印',
      '秘匿洞窟X',
      '秘匿地底湖Y',
      '北西岩棚の秘密',
      '四人の秘密の合言葉',
      '新春巡礼の灯り支度が早まっ',
    ];

    for (const term of forbiddenInSecretBranch) {
      assert.equal(
        combinedPublic.includes(term),
        false,
        `Secret term leaked into all-secret public output: "${term}"`
      );
    }

    // Living Atlas patch plan must preserve fog of war on SEGMENT:34
    assert.match(res.atlasPatchPlan, /`SEGMENT:34` の霧は完全維持/);
    assert.match(res.atlasPatchPlan, /dm\/underground\/atlas\.json/);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('partial-disclosure branch reflects quiet rumor & wolf caution without claiming Seiro pilgrimage', () => {
  const outDir = makeTmpDir();
  try {
    const outcome = makeFullDisclosureOutcome();
    outcome.faction_reports.seiro = 'not_visited';
    outcome.whale_disclosed = 'partial';
    outcome.wolf_outcome = 'bypassed';
    outcome.wolf_report_status = 'reported';

    const res = generatePostSessionKit({ outcome, outDir });
    assert.match(res.kawaraban, /モグラの寝床の湯気の向こうでは/);
    assert.doesNotMatch(res.kawaraban, /新春巡礼の灯り支度が早まっ/);
    assert.match(res.kawaraban, /注意書きが貼られた/);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('Episode 2+ forbidden terms are hard-blocked in candidate generation and file audit', () => {
  const ep2Terms = [
    'モグラ商館の指輪',
    'Ring of Mind Shielding',
    'ring of mind shielding',
    '精神遮蔽の指輪',
    '九聖獣',
    'リヴ',
    'Liv',
    'クェンサの客分',
    '神核',
    '月の石',
    '月光石',
    'ムーンストーン',
    'moonstone',
    'dm/episode-01/cave-dungeon-v01.md',
  ];

  for (const term of ep2Terms) {
    const outDir = makeTmpDir();
    try {
      const outcome = makeFullDisclosureOutcome();
      outcome.public_notes.highlights = [`テスト記録に禁則語「${term}」が混入した。`];

      assert.throws(
        () => generatePostSessionKit({ outcome, outDir }),
        err => err instanceof SpoilerViolationError && err.violations.some(v => v.category === 'ep2_forbidden'),
        `Expected SpoilerViolationError for Ep2+ term: ${term}`
      );
      // Verify ZERO leaking files were written to disk
      assert.deepEqual(fs.readdirSync(outDir), [], `Leaking files must not be written for term: ${term}`);
    } finally {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  }
});

test('kept_secret fact injected into highlights or manual draft is hard-rejected', () => {
  const secretOutcome = makeAllSecretOutcome();

  // Direct audit of manual draft leaking whale
  const whaleAudit = auditCandidateText('街の人が年渡の鯨の話をしていた。', secretOutcome, 'manual.md');
  assert.equal(whaleAudit.ok, false);
  assert.equal(whaleAudit.violations.some(v => v.category === 'kept_secret_leak'), true);

  // Direct audit of manual draft leaking S34 shorthand
  const s34Audit = auditCandidateText('横道S34の奥を見つけた。', secretOutcome, 'manual.md');
  assert.equal(s34Audit.ok, false);

  // Generator rejects highlights containing kept_secret wolf or custom secret keyword
  const outDir = makeTmpDir();
  try {
    secretOutcome.public_notes.highlights = ['あの夜、秘密の抜け道を通った。'];
    assert.throws(
      () => generatePostSessionKit({ outcome: secretOutcome, outDir }),
      err => err instanceof SpoilerViolationError && err.violations.some(v => v.category === 'kept_secret_leak')
    );
    assert.deepEqual(fs.readdirSync(outDir), []);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('fabricated Institute IDs and invalid temp keys are hard-rejected against world/underground/atlas.json', () => {
  const atlasIndex = loadAtlasIndex(DEFAULT_ATLAS_PATH);

  // Fabricated NODE:999
  const badNode = makeFullDisclosureOutcome();
  badNode.explored_zones.push({
    atlas_id: 'NODE:999',
    discovery_status: 'visited_known',
    report_status: 'reported',
    registration_status: 'existing_registered',
  });
  assert.throws(
    () => validateOutcome(badNode, atlasIndex),
    err => err instanceof ValidationError && err.message.includes('NODE:999')
  );

  // Fabricated formal SEGMENT:99 as temp_key in unregistered_observations
  const badTemp = makeFullDisclosureOutcome();
  badTemp.unregistered_observations[0].temp_key = 'SEGMENT:99';
  assert.throws(
    () => validateOutcome(badTemp, atlasIndex),
    err => err instanceof ValidationError && err.message.includes('tmp:<scope>:<target>')
  );

  // Fabricated anchor_atlas_id
  const badAnchor = makeFullDisclosureOutcome();
  badAnchor.unregistered_observations[0].anchor_atlas_id = 'SEGMENT:999';
  assert.throws(
    () => validateOutcome(badAnchor, atlasIndex),
    err => err instanceof ValidationError && err.message.includes('SEGMENT:999')
  );

  // Contradictory whale disclosure when not seen
  const badWhale = makeFullDisclosureOutcome();
  badWhale.whale_seen = false;
  badWhale.whale_disclosed = 'reported';
  assert.throws(
    () => validateOutcome(badWhale, atlasIndex),
    err => err instanceof ValidationError && err.message.includes('whale_disclosed')
  );
});

test('PL consent gate and protected public directory write guard work as expected', () => {
  const noConsent = makeFullDisclosureOutcome();
  noConsent.pl_publish_consent = false;
  const outDir = makeTmpDir();
  try {
    assert.throws(() => generatePostSessionKit({ outcome: noConsent, outDir }), ConsentError);

    // Explicit DM draft preview flag works and marks publishable: false
    const preview = generatePostSessionKit({
      outcome: noConsent,
      outDir,
      allowNoConsentDmDraft: true,
    });
    assert.equal(preview.auditReport.publishable, false);
    assert.match(preview.kawaraban, /DM-INTERNAL DRAFT ONLY/);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }

  // Attempting to write into protected directories MUST fail
  const valid = makeFullDisclosureOutcome();
  for (const rel of ['site', 'site/adventures', 'site/docs', 'site/players', 'world/underground', '.']) {
    assert.throws(
      () => generatePostSessionKit({ outcome: valid, outDir: path.join(REPO_ROOT, rel) }),
      UnsafeOutputPathError,
      `Expected UnsafeOutputPathError for protected path: ${rel}`
    );
  }
});

test('CLI subprocess runs end-to-end and fails non-zero on spoiler audit violation', () => {
  const workDir = makeTmpDir('ruosuen-cli-');
  try {
    const outcomePath = path.join(workDir, 'outcome.json');
    const outDir = path.join(workDir, 'staging');
    const outcome = makeFullDisclosureOutcome();
    fs.writeFileSync(outcomePath, JSON.stringify(outcome, null, 2), 'utf8');

    const stdout = execFileSync(process.execPath, [CLI_PATH, '--outcome', outcomePath, '--out', outDir], {
      encoding: 'utf8',
    });
    assert.match(stdout, /Spoiler audit: OK/);
    assert.equal(fs.existsSync(path.join(outDir, 'kawaraban-e01-candidate.md')), true);

    // --audit-file passes on clean generated file
    const auditOk = execFileSync(
      process.execPath,
      [CLI_PATH, '--outcome', outcomePath, '--audit-file', path.join(outDir, 'adventure-log-e01-candidate.md')],
      { encoding: 'utf8' }
    );
    assert.match(auditOk, /SPOILER AUDIT PASSED/);

    // --audit-file fails non-zero on tainted manual draft
    const taintedPath = path.join(workDir, 'tainted.md');
    fs.writeFileSync(taintedPath, '# 記録\n\nモグラ商館の指輪を見つけた。\n', 'utf8');
    assert.throws(() => {
      execFileSync(process.execPath, [CLI_PATH, '--outcome', outcomePath, '--audit-file', taintedPath], {
        encoding: 'utf8',
        stdio: 'pipe',
      });
    });
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test('pre-session spoiler boundary: public Pages and world/underground/atlas.json remain 100% untouched', () => {
  // 1. world/underground/atlas.json must keep SEGMENT:34.to === null and zero post-session reports
  const worldAtlas = JSON.parse(fs.readFileSync(DEFAULT_ATLAS_PATH, 'utf8'));
  const seg34 = worldAtlas.segments.find(s => s.id === 'SEGMENT:34');
  assert.ok(seg34, 'SEGMENT:34 must exist in world/underground/atlas.json');
  assert.equal(seg34.to, null, 'SEGMENT:34 must remain foggy (to: null) before Episode 1 is played');
  assert.equal(worldAtlas.reports.length, 0, 'world/underground/atlas.json must not have pre-session play reports');

  // 2. assets/site.js must retain the exact 5 curated pre-session Pages entries (no post-session pages added)
  const siteJs = fs.readFileSync(path.join(REPO_ROOT, 'site', 'assets', 'site.js'), 'utf8');
  const sectionsSlice = siteJs.slice(siteJs.indexOf('const SECTIONS = ['), siteJs.indexOf('const ALL ='));
  const paths = Array.from(sectionsSlice.matchAll(/path:\s*["']([^"']+\.md)["']/g), m => m[1]);
  assert.deepEqual(paths, [
    'docs/04_自由迷宮都市と組織.md',
    'adventures/次の冒険.md',
    'adventures/最初の冒険.md',
    'players/キャラクター作成ガイド.md',
    'docs/01_プレイヤー向け世界観.md',
  ]);

  // 3. No Ep2+ secrets or kawaraban spoilers in adventures/最初の冒険.md
  const ep1Prologue = fs.readFileSync(path.join(REPO_ROOT, 'site', 'adventures', '最初の冒険.md'), 'utf8');
  for (const term of ['空雪花', '年渡の鯨', '巨狼', 'ルオスエン瓦版', '九聖獣', '月の石', '月光石', 'モグラ商館の指輪']) {
    assert.equal(ep1Prologue.includes(term), false, `Pre-session prologue must not contain "${term}"`);
  }
});
