#!/usr/bin/env python3
"""
ルオスエン第一話 DM コンソール 品質ゲート & 正本同期マニフェスト生成ツール
- --build : GitHub正本(Markdown/静止画/OPスプライト/ADV立ち絵)のハッシュを data/source-manifest.json へ記録
- --check : 1) 正本同期ズレ検知  2) 参照整合性チェック  3) 孤立ファイル(ゴミ)検知  4) 構文検証
"""

from __future__ import annotations

import argparse
import hashlib
import json
import py_compile
import re
import shutil
import subprocess
import sys
from pathlib import Path

CONSOLE_DIR = Path(__file__).resolve().parent
EP01_DIR = CONSOLE_DIR.parent
DM_DIR = EP01_DIR.parent
REPO_ROOT = DM_DIR.parent

DATA_JSON = CONSOLE_DIR / "data" / "episode01-data.json"
MANIFEST_JSON = CONSOLE_DIR / "data" / "source-manifest.json"
STILLS_DIR = EP01_DIR / "stills" / "projection"
OP_SPRITES_DIR = CONSOLE_DIR / "assets" / "op-sprites"
PORTRAITS_DIR = CONSOLE_DIR / "assets" / "portraits"
WORKSHOP_ASSETS = (
    "assets/workshop/E01-ST-017-C.webp",
    "assets/workshop/raul-ensemble-normal.webp",
    "assets/workshop/raul-ensemble-smile.webp",
)
TOWER_SPECIMEN = EP01_DIR / "ending/production/flower/v09/FL01_v09_bloom.png"

TRACKED_SOURCES = [
    "dm/episode-01/stills/SCENE_SPECS_PRUNED.md",
    "dm/episode-01/stills/VISUAL_BIBLE.md",
    "dm/episode-01/e01-03-rewards-economy-v01.md",
    "dm/episode-01/e01-04-town-preparation-v01.md",
    "dm/episode-01/e01-06-whale-rulings-v01.md",
    "dm/episode-01/road-encounters.md",
    "dm/episode-01/session-playback.md",
    "dm/episode-01/portrait-cast.md",
    "dm/episode-01/cave-dungeon-v01.md",
    "dm/episode-01/contingencies/README.md",
    "dm/npcs/liv-v01.md",
    "dm/episode-01/lake-exploration-v01.md",
    "dm/episode-01/whale-encounter-v01.md",
    "dm/episode-01/return-journey-v01.md",
    "dm/episode-01/epilogue-v01.md",
    "dm/episode-01/npc-hooks.md",
    "dm/episode-01/npc-information-matrix-v01.md",
    "dm/npcs/bell-tucker-roleplay.md",
]

JS_FILES = (
    "assets/ambience.js",
    "assets/foley.js",
    "assets/audio.js",
    "assets/perf-profile.js",
    "assets/cave-light.js",
    "assets/cast-motion.js",
    "assets/dm.js",
    "assets/live-stage.js",
    "assets/session.js",
    "assets/rescue.js",
    "assets/live-script-cues.js",
    "assets/live-script-reader.js",
    "assets/home-descent.js",
    "assets/home-gear.js",
    "assets/port-traffic.js",
    "assets/living-bg.js",
    "assets/portraits.js",
    "assets/projector.js",
    "assets/title-living/title-living.js",
    "assets/inn-living/inn-living.js",
    "assets/inn-guests.js",
    "assets/inn-notice.js",
    "assets/opening-voice.js",
    "assets/opening-ver4.js",
    "assets/opening-se.js",
    "assets/inn-living/inn-a2.js",
)

CJS_FILES = (
    "portraits.browser.cjs",
)

ALLOWED_CONSOLE_FILES = {
    ".gitignore",
    "AGENTS.md",
    "DM_CONSOLE_SPEC.md",
    "DM_UX_PRINCIPLES.md",
    "FULL_SESSION_DIRECTION_BLUEPRINT.md",
    "E01_ASSET_MAP.md",
    "V3_HD2D_PRODUCTION_PLAN.md",
    "HD2D_PIXELCORE_WORKFLOW.md",
    "OPENING_ART_BRIEF.md",
    "OPENING_SPEC.md",
    "README.md",
    "check_console.py",
    "dm.html",
    "opening-stage.html",
    "projector.html",
    "tower-study.html",
    "serve.py",
    "start.bat",
    "start.command",
    "start.py",
    "threejs-op-demo.html",
    *JS_FILES,
    "assets/foley/contacts.flac",
    "assets/foley/sources.json",
    *CJS_FILES,
    "assets/console.css",
    "assets/session.css",
    "assets/live-script-reader.css",
    "field-guide.html",
    "title-living.html",
    "assets/fonts/kaisei-decol-title.woff2",
    "assets/fonts/OFL-KaiseiDecol.txt",
    "assets/regional-meadow.webp",
    *WORKSHOP_ASSETS,
    "assets/title-living/plate.webp",
    "assets/title-living/camp-empty.webp",
    "assets/title-living/cels-oliver.webp",
    "assets/title-living/cels-priest.webp",
    "assets/title-living/cels-rolan.webp",
    "assets/title-living/cels-farseek.webp",
    "assets/title-living/camp-4pc-v01.webp",
    "assets/title-living/mana_glow.webp",
    "assets/title-living/dragon_Body.webp",
    "assets/title-living/dragon_FW.webp",
    "assets/title-living/dragon_NW.webp",
    "assets/title-living/parts.json",
    "assets/title-living/girl.webp",
    "assets/title-living/kenku.webp",
    "assets/title-living/dwarf.webp",
    "assets/title-living/ear.webp",
    "assets/title-living/map.webp",
    "assets/title-living/legA.webp",
    "assets/title-living/legB.webp",
    "assets/title-living/tail.webp",
    "assets/title-living/moss_pts.txt",
    "inn-living.html",
    "assets/inn-living/bellsil.webp",
    "assets/inn-living/board.webp",
    "assets/inn-living/chatL.webp",
    "assets/inn-living/chatLean.webp",
    "assets/inn-living/chatR.webp",
    "assets/inn-living/chatTalk.webp",
    "assets/inn-living/gear.webp",
    "assets/inn-living/gearbed.webp",
    "assets/inn-living/door.webp",
    "assets/inn-living/left1.webp",
    "assets/inn-living/left2.webp",
    "assets/inn-living/parts.json",
    "assets/inn-living/plate.webp",
    "assets/inn-living/right1.webp",
    "assets/inn-living/right2.webp",
    "assets/inn-living/slip_s1.webp",
    "assets/inn-living/slip_s10.webp",
    "assets/inn-living/slip_s11.webp",
    "assets/inn-living/slip_s12.webp",
    "assets/inn-living/slip_s13.webp",
    "assets/inn-living/slip_s2.webp",
    "assets/inn-living/slip_s3.webp",
    "assets/inn-living/slip_s4.webp",
    "assets/inn-living/slip_s5.webp",
    "assets/inn-living/slip_s6.webp",
    "assets/inn-living/slip_s7.webp",
    "assets/inn-living/slip_s8.webp",
    "assets/inn-living/slip_s9.webp",
    "assets/inn-living/tortle1.webp",
    "assets/inn-living/tortle2.webp",
    "assets/inn-living/tuckerT0.webp",
    "assets/inn-living/tuckerT1.webp",
    "assets/inn-living/tuckerT2.webp",
    "assets/inn-living/tuckerT3.webp",
    "assets/inn-living/tuckerT5.webp",
    "assets/op-sprites/bell_rush.webp",
    "assets/op-sprites/tucker_back.webp",
    "assets/op-sprites/tucker_stand.webp",
    "assets/portraits/*.webp",
    "assets/k2d-stills/*.webp",
    "assets/thumbs/*.webp",
    "data/episode01-data.json",
    "data/source-manifest.json",
}

IGNORED_DIRS = {".audio-cache", "local-assets", "__pycache__"}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def collect_current_manifest() -> dict:
    sources = {}
    for rel in TRACKED_SOURCES:
        p = REPO_ROOT / rel
        if p.exists():
            sources[rel] = {"sha256": sha256_file(p), "size": p.stat().st_size}

    import serve
    stills = {name: sha256_file(p) for name, p in sorted(serve.stills_library().items())}

    sprites = {}
    if OP_SPRITES_DIR.exists():
        for p in sorted(OP_SPRITES_DIR.glob("*.webp")):
            sprites[p.name] = sha256_file(p)

    portraits = {}
    if PORTRAITS_DIR.exists():
        for p in sorted(PORTRAITS_DIR.glob("*.webp")):
            portraits[p.name] = sha256_file(p)

    ver4_voices = {
        key.removeprefix("ver4/"): sha256_file(path)
        for key, path in sorted(serve.VER4_FILES.items())
        if path.is_file()
    }
    stem_files, _, _, _ = serve.inspect_stems()
    bgm_stems = {key: sha256_file(path) for key, path in sorted(stem_files.items()) if path.is_file()}
    return {
        "schemaVersion": "1.0",
        "trackedSources": sources,
        "stills": stills,
        "opSprites": sprites,
        "portraits": portraits,
        "foley": {name: sha256_file(CONSOLE_DIR / "assets/foley" / name)
                  for name in ("sources.json", "contacts.flac") if (CONSOLE_DIR / "assets/foley" / name).is_file()},
        "workshop": {rel: sha256_file(CONSOLE_DIR / rel) for rel in WORKSHOP_ASSETS if (CONSOLE_DIR / rel).is_file()},
        "k2dStills": {p.name: sha256_file(p) for p in sorted((CONSOLE_DIR / "assets/k2d-stills").glob("*.webp"))},
        "ver4Voices": ver4_voices,
        "bgmStems": bgm_stems,
        "regionalView": sha256_file(serve.REGIONAL_VIEW) if serve.REGIONAL_VIEW.is_file() else None,
        "towerSpecimen": sha256_file(TOWER_SPECIMEN) if TOWER_SPECIMEN.is_file() else None,
    }


def cmd_build() -> int:
    manifest = collect_current_manifest()
    MANIFEST_JSON.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[BUILD OK] {MANIFEST_JSON.relative_to(REPO_ROOT)} を更新しました"
          f"（正本MD: {len(manifest['trackedSources'])}件, 静止画: {len(manifest['stills'])}枚, "
          f"OPスプライト: {len(manifest['opSprites'])}枚, ADV立ち絵: {len(manifest['portraits'])}枚）")
    return 0


def cmd_check(strict: bool = False) -> int:
    errors: list[str] = []
    warnings: list[str] = []

    if not DATA_JSON.exists():
        errors.append(f"データファイルが見つかりません: {DATA_JSON}")
        data = {}
    else:
        try:
            data = json.loads(DATA_JSON.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"episode01-data.json の JSON 構文エラー: {e}")
            data = {}

    media_ids = set()
    bgm_ids = set(data.get("bgmTracks", {}).keys()) | {"keep", "silent"}
    for m in data.get("mediaItems", []):
        mid = m.get("id")
        if not mid:
            errors.append("mediaItems に id 欠落エントリがあります")
            continue
        media_ids.add(mid)
        if m.get("bgm") and m["bgm"] not in bgm_ids:
            errors.append(f"mediaItem '{mid}' が未定義の BGM '{m['bgm']}' を参照しています")
        if m.get("type") == "image":
            import serve
            fname = m.get("file", "")
            fp = serve.stills_library().get(fname)
            if not fp or not fp.is_file():
                errors.append(f"mediaItem '{mid}' の静止画が見つかりません: {STILLS_DIR / fname}")
        elif m.get("type") == "webapp":
            fb = m.get("fallbackUrl", "").lstrip("/")
            if fb and not (CONSOLE_DIR / fb).exists():
                errors.append(f"mediaItem '{mid}' の fallbackUrl '{fb}' が存在しません")

    try:
        import serve
        registered = {m["file"] for m in data["mediaItems"] if m["type"] == "image"}
        stills_files = set(serve.stills_library())
        if len(registered) != 31 or registered != stills_files:
            errors.append(f"投影画{len(stills_files)}枚（想定31枚）と登録ファイル（{len(registered)}枚）の一致を確認")
        for rel in serve.HD_PIXEL_REQUIRED_ASSETS:
            if not (serve.HD_PIXEL_DIR / rel).is_file():
                errors.append(f"HDピクセル生きた絵アセット欠落: {rel}")
        for name,path in serve.PAINTINGS.items():
            if not path.is_file():errors.append(f"演出レイヤー欠落 {name}")
        # The ship is isolated by comparing a registered pair, not by replacing A2.
        layers = json.loads((serve.LIVING / "manifest.json").read_text(encoding="utf-8"))["items"]
        registered_layers = {item["file"]: item["webp_sha256"] for item in layers if "webp_sha256" in item}
        for name in ("023_M", "023_S_ship"):
            plate = serve.PAINTINGS.get(name)
            if not plate or not plate.is_file() or sha256_file(plate) != registered_layers.get(plate.relative_to(REPO_ROOT).as_posix()):
                errors.append(f"大空洞の船の切出し用素材が未登録または不一致: {name}")
        serve.live_module()
        mix=json.loads((serve.MIX_DIR/"mix.json").read_text(encoding="utf-8"))
        if set(mix)!=set(data["bgmTracks"]) or len(mix)!=6:
            errors.append("6曲のBGM登録を確認")
        for cue in ("plaza", "underfield", "dungeon", "duel"):
            serve.loop_points(mix[cue])
        for name,item in mix.items():
            if sha256_file(serve.MIX_DIR/(name+".mp3")) != item["sha256"]:
                errors.append(f"BGMのハッシュ不一致 {name}")
        if not serve.STEMS_MANIFEST.is_file():
            errors.append(f"4ステム台帳が見つかりません: {serve.STEMS_MANIFEST}")
        else:
            stem_files, stem_meta, stem_issues, stem_expected = serve.inspect_stems(mix)
            errors.extend(stem_issues)
            if set(stem_meta) != {"plaza", "underfield", "duel"} or len(stem_files) != 12 or stem_expected != 12:
                errors.append(f"4ステム資産の登録数を確認（期待: 3曲12本, 実際: {len(stem_meta)}曲{len(stem_files)}本）")
            stems_root = serve.MIX_DIR / "stems"
            if stems_root.is_dir():
                registered_stem_paths = {p.resolve() for p in stem_files.values()}
                for p in sorted(stems_root.rglob("*")):
                    if p.is_file() and p.resolve() not in registered_stem_paths:
                        errors.append(f"未登録の孤立ステムファイルを検出: {p.relative_to(REPO_ROOT)}")
        ver4_ledger = serve.VOICE_DIR / "ver4" / "ver4_tts_inputs.json"
        if not ver4_ledger.is_file():
            errors.append(f"Ver.4 音声台帳が見つかりません: {ver4_ledger}")
        else:
            ver4_data = json.loads(ver4_ledger.read_text(encoding="utf-8"))
            by_id = {c["design_id"]: c for c in ver4_data.get("cues", [])}
            expected_audio_ids = [f"OP-{k}" for k in serve.VER4_ORDER if k != "T3"]
            if len(expected_audio_ids) != 18 or len(serve.VER4) != 19 or len(serve.VER4_FILES) != 18:
                errors.append(f"Ver.4 音声の登録件数を確認（期待: 台本19/音声18, 実際: {len(serve.VER4)}/{len(serve.VER4_FILES)}）")
            score_by_id = {c["id"]: c for c in serve.VER4}
            for design_id in expected_audio_ids:
                cue = by_id.get(design_id)
                fp = serve.VER4_FILES.get("ver4/" + design_id)
                if not cue or not fp or not fp.is_file():
                    errors.append(f"Ver.4 音声ファイル欠落: {design_id}")
                elif sha256_file(fp) != cue.get("mp3_sha256"):
                    errors.append(f"Ver.4 音声の SHA-256 不一致: {design_id}")
                if not score_by_id.get(design_id, {}).get("src"):
                    errors.append(f"Ver.4 音声の配信URL未設定: {design_id}")
        if not serve.REGIONAL_VIEW.is_file() or serve.REGIONAL_VIEW.stat().st_size == 0:
            errors.append(f"OP遠景（REGIONAL_VIEW）が見つかりません: {serve.REGIONAL_VIEW}")
        if not serve.TOWN_MAP.is_file() or serve.TOWN_MAP.stat().st_size == 0:
            errors.append(f"街マップ（TOWN_MAP）が見つかりません: {serve.TOWN_MAP}")
        if not TOWER_SPECIMEN.is_file() or TOWER_SPECIMEN.stat().st_size == 0:
            errors.append(f"塔標本配信アセットが見つかりません: {TOWER_SPECIMEN}")
        tower_html = CONSOLE_DIR / "tower-study.html"
        if not tower_html.is_file() or "/media/tower-specimen/bloom.png" not in tower_html.read_text(encoding="utf-8"):
            errors.append("tower-study.html の塔標本配信パス（/media/tower-specimen/bloom.png）の整合を確認")
    except Exception as exc:
        errors.append(f"投影レイヤーまたはBGMの検証失敗 {exc}")

    for sc in data.get("scenes", []):
        sid = sc.get("id", "?")
        for rid in sc.get("recMedia", []):
            if rid not in media_ids:
                errors.append(f"scene '{sid}' の recMedia '{rid}' が mediaItems に存在しません")

    current = collect_current_manifest()
    expected_portraits = {
        f"{face}.webp" for actor in data.get("portraits", {}).values() for face in actor["faces"]
    }
    frames = {f for f in expected_portraits if f.startswith(("bell_", "tucker_"))}
    frames.update({"tucker_surprise.webp", "tucker_smile.webp"})
    if frames != set(current["k2dStills"]):
        errors.append("Keshin2D 静止フレームの不足または未登録ファイル")
    if set(current["workshop"]) != set(WORKSHOP_ASSETS):
        errors.append("作者採用の工房C素材が不足しています")
    actual_portraits = set(current["portraits"])
    for name in sorted(expected_portraits - actual_portraits):
        errors.append(f"立ち絵が見つかりません: {name}")
    for name in sorted(actual_portraits - expected_portraits):
        errors.append(f"配役・表情に未登録の立ち絵: {name}")

    result = subprocess.run([sys.executable, str(REPO_ROOT / "scripts/build-e01-foley.py")],
                            capture_output=True, text=True)
    if result.returncode:
        errors.append(f"効果音台帳の照合に失敗: {result.stderr.strip()}")
    for rel in sorted(set(TRACKED_SOURCES) - current["trackedSources"].keys()):
        warnings.append(f"正本 '{rel}' が見つかりません")
    if MANIFEST_JSON.exists():
        try:
            saved = json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
            if saved.get("portraits") != current["portraits"]:
                errors.append("立ち絵が source-manifest.json と一致しません（--build で同期してください）")
            if saved.get("foley") != current["foley"]:
                errors.append("効果音が source-manifest.json と一致しません（--build で同期してください）")
            if saved.get("workshop") != current["workshop"]:
                errors.append("工房C素材が source-manifest.json と一致しません（--build で同期してください）")
            if saved.get("bgmStems") != current["bgmStems"]:
                errors.append("4ステムBGM資産が source-manifest.json と一致しません（--build で同期してください）")
            for section in ("stills", "opSprites", "k2dStills", "ver4Voices", "regionalView", "towerSpecimen"):
                if saved.get(section) != current[section]:
                    warnings.append(f"{section} のファイル一覧またはハッシュが source-manifest.json と異なります")
            for rel, meta in current["trackedSources"].items():
                prev = saved.get("trackedSources", {}).get(rel)
                if not prev:
                    warnings.append(f"正本 '{rel}' が source-manifest.json に未登録です（--build で同期してください）")
                elif prev.get("sha256") != meta["sha256"]:
                    warnings.append(
                        f"正本 '{rel}' が更新されています。DMツール側へ変更内容を反映したうえで `check_console.py --build` を実行してください。"
                    )
        except Exception as e:
            errors.append(f"source-manifest.json の読み込みエラー: {e}")
    else:
        warnings.append("data/source-manifest.json が未生成です（初回は `python3 check_console.py --build` を実行してください）")

    allowed_paths = {p for pattern in ALLOWED_CONSOLE_FILES for p in CONSOLE_DIR.glob(pattern)}
    for path in sorted(CONSOLE_DIR.rglob("*")):
        if path.is_dir():
            continue
        rel_parts = path.relative_to(CONSOLE_DIR).parts
        if any(part in IGNORED_DIRS for part in rel_parts):
            continue
        rel_str = "/".join(rel_parts)
        if path not in allowed_paths:
            errors.append(f"未登録の孤立ファイル（ゴミ候補）を検出: dm/episode-01/session-console/{rel_str}")

    for py_file in (CONSOLE_DIR / "serve.py", CONSOLE_DIR / "start.py", CONSOLE_DIR / "check_console.py"):
        try:
            py_compile.compile(str(py_file), doraise=True)
        except py_compile.PyCompileError as e:
            errors.append(f"Python 構文エラー ({py_file.name}): {e}")

    node_bin = shutil.which("node")
    if node_bin:
        for js_rel in JS_FILES:
            js_path = CONSOLE_DIR / js_rel
            if not js_path.is_file():
                errors.append(f"JS ファイルが見つかりません: {js_rel}")
                continue
            src = js_path.read_text(encoding="utf-8")
            res = subprocess.run([node_bin, "--input-type=module", "--check"], input=src, capture_output=True, text=True)
            if res.returncode != 0:
                errors.append(f"JS 構文エラー ({js_rel}): {res.stderr.strip()}")

        for cjs_rel in CJS_FILES:
            cjs_path = CONSOLE_DIR / cjs_rel
            if not cjs_path.is_file():
                errors.append(f"CJS ファイルが見つかりません: {cjs_rel}")
                continue
            res = subprocess.run([node_bin, "--check", str(cjs_path)], capture_output=True, text=True)
            if res.returncode != 0:
                errors.append(f"JS 構文エラー ({cjs_rel}): {res.stderr.strip()}")

        # A rebuilt hash alone cannot detect stale or overlapping D100 rows.
        road_test = REPO_ROOT / "tests" / "road-encounters.test.cjs"
        playback_test = REPO_ROOT / "tests" / "issue248-read-and-rule.test.cjs"
        questions = REPO_ROOT / "tests" / "dm-question-coverage.test.cjs"
        contingencies = REPO_ROOT / "tests" / "contingencies.test.cjs"
        result = subprocess.run([node_bin, "--test", str(road_test), str(playback_test),
                                 str(questions), str(contingencies)], capture_output=True, text=True)
        if result.returncode:
            errors.append(f"街道D100・台本・想定問答・例外処理の照合に失敗: {result.stdout.strip()} {result.stderr.strip()}")

        op_html = CONSOLE_DIR / "opening-stage.html"
        if op_html.exists():
            m = re.search(r"<script>(.*?)</script>", op_html.read_text(encoding="utf-8"), re.S)
            if m:
                res = subprocess.run([node_bin, "--check"], input=m.group(1), capture_output=True, text=True)
                if res.returncode != 0:
                    errors.append(f"JS 構文エラー (opening-stage.html): {res.stderr.strip()}")
    else:
        warnings.append("Node.js が見つからず JS 構文と街道D100を検証できません")

    if strict:
        errors.extend(warnings)
        warnings.clear()
    for w in warnings:
        print(f"[WARN] {w}")
    for e in errors:
        print(f"[ERROR] {e}", file=sys.stderr)

    if errors:
        print(f"\n[FAIL] {len(errors)} 件のエラーを検出しました。", file=sys.stderr)
        return 1
    print(f"[PASS] DMコンソール品質ゲート通過（警告: {len(warnings)} 件 / エラー: 0 件）")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="DMコンソール 品質ゲート & 正本同期チェック")
    parser.add_argument("--build", action="store_true", help="正本ソースハッシュを data/source-manifest.json へ記録")
    parser.add_argument("--check", action="store_true", help="整合性・ゴミ・構文を検証（既定）")
    parser.add_argument("--strict", action="store_true", help="検証時の警告もエラーとして扱う")
    args = parser.parse_args()
    if args.build:
        return cmd_build()
    return cmd_check(strict=args.strict)


if __name__ == "__main__":
    sys.exit(main())
