#!/usr/bin/env python3
"""
ルオスエン第一話 DM コンソール 品質ゲート & 正本同期マニフェスト生成ツール
- --build : GitHub正本(Markdown/静止画/OPスプライト/BGM)のハッシュを data/source-manifest.json へ記録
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

TRACKED_SOURCES = [
    "dm/episode-01/e01-03-rewards-economy-v01.md",
    "dm/episode-01/e01-04-town-preparation-v01.md",
    "dm/episode-01/e01-06-whale-rulings-v01.md",
    "dm/episode-01/road-encounters.md",
    "dm/episode-01/cave-dungeon-v01.md",
    "dm/episode-01/lake-exploration-v01.md",
    "dm/episode-01/whale-encounter-v01.md",
    "dm/episode-01/return-journey-v01.md",
    "dm/episode-01/epilogue-v01.md",
    "dm/episode-01/npc-hooks.md",
    "dm/npcs/bell-tucker-roleplay.md",
]

ALLOWED_CONSOLE_FILES = {
    ".gitignore",
    "AGENTS.md",
    "DM_CONSOLE_SPEC.md",
    "OPENING_ART_BRIEF.md",
    "OPENING_SPEC.md",
    "README.md",
    "check_console.py",
    "dm.html",
    "opening-stage.html",
    "portraits.browser.cjs",
    "projector.html",
    "serve.py",
    "threejs-op-demo.html",
    "assets/audio.js",
    "assets/console.css",
    "assets/dm.js",
    "assets/op-director.js",
    "assets/portraits.js",
    "assets/portraits/*.webp",
    "assets/projector.js",
    "assets/op-sprites/bell_rush.webp",
    "assets/op-sprites/tucker_back.webp",
    "assets/op-sprites/tucker_stand.webp",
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

    stills = {}
    if STILLS_DIR.exists():
        for p in sorted(STILLS_DIR.glob("*.webp")):
            stills[p.name] = sha256_file(p)

    sprites = {}
    if OP_SPRITES_DIR.exists():
        for p in sorted(OP_SPRITES_DIR.glob("*.webp")):
            sprites[p.name] = sha256_file(p)

    return {
        "schemaVersion": "1.0",
        "trackedSources": sources,
        "stills": stills,
        "opSprites": sprites,
        "portraits": {p.name: sha256_file(p) for p in sorted(PORTRAITS_DIR.glob("*.webp"))},
    }


def cmd_build() -> int:
    manifest = collect_current_manifest()
    MANIFEST_JSON.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[BUILD OK] {MANIFEST_JSON.relative_to(REPO_ROOT)} を更新しました"
          f"（正本MD: {len(manifest['trackedSources'])}件, 静止画: {len(manifest['stills'])}枚, "
          f"OPスプライト: {len(manifest['opSprites'])}枚, ADV立ち絵: {len(manifest['portraits'])}枚）")
    return 0


def cmd_check() -> int:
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
            fp = STILLS_DIR / m.get("file", "")
            if not fp.exists() and m.get("tier") != 3:
                errors.append(f"mediaItem '{mid}' の静止画が見つかりません: {fp}")
        elif m.get("type") == "webapp":
            fb = m.get("fallbackUrl", "").lstrip("/")
            if fb and not (CONSOLE_DIR / fb).exists():
                errors.append(f"mediaItem '{mid}' の fallbackUrl '{fb}' が存在しません")

    for sc in data.get("scenes", []):
        sid = sc.get("id", "?")
        for rid in sc.get("recMedia", []):
            if rid not in media_ids:
                errors.append(f"scene '{sid}' の recMedia '{rid}' が mediaItems に存在しません")

    current = collect_current_manifest()
    expected_portraits = {
        f"{face}.webp" for actor in data.get("portraits", {}).values() for face in actor["faces"]
    }
    actual_portraits = set(current["portraits"])
    for name in sorted(expected_portraits - actual_portraits):
        errors.append(f"立ち絵が見つかりません: {name}")
    for name in sorted(actual_portraits - expected_portraits):
        errors.append(f"配役・表情に未登録の立ち絵: {name}")
    if MANIFEST_JSON.exists():
        try:
            saved = json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
            if saved.get("portraits") != current["portraits"]:
                errors.append("立ち絵が source-manifest.json と一致しません（--build で同期してください）")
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

    for py_file in (CONSOLE_DIR / "serve.py", CONSOLE_DIR / "check_console.py"):
        try:
            py_compile.compile(str(py_file), doraise=True)
        except py_compile.PyCompileError as e:
            errors.append(f"Python 構文エラー ({py_file.name}): {e}")

    node_bin = shutil.which("node")
    if node_bin:
        for js_rel in ("assets/dm.js", "assets/audio.js", "assets/projector.js", "assets/portraits.js", "portraits.browser.cjs"):
            js_path = CONSOLE_DIR / js_rel
            if not js_path.exists():
                continue
            src = js_path.read_text(encoding="utf-8")
            if re.search(r"^\s*(import|export)\b", src, re.M):
                tmp = Path("/tmp") / f"_chk_{js_path.stem}.mjs"
                tmp.write_text(src, encoding="utf-8")
                res = subprocess.run([node_bin, "--check", str(tmp)], capture_output=True, text=True)
            else:
                res = subprocess.run([node_bin, "--check", str(js_path)], capture_output=True, text=True)
            if res.returncode != 0:
                errors.append(f"JS 構文エラー ({js_rel}): {res.stderr.strip()}")

        op_html = CONSOLE_DIR / "opening-stage.html"
        if op_html.exists():
            m = re.search(r"<script>(.*?)</script>", op_html.read_text(encoding="utf-8"), re.S)
            if m:
                tmp = Path("/tmp/_chk_opening_stage.js")
                tmp.write_text(m.group(1), encoding="utf-8")
                res = subprocess.run([node_bin, "--check", str(tmp)], capture_output=True, text=True)
                if res.returncode != 0:
                    errors.append(f"JS 構文エラー (opening-stage.html): {res.stderr.strip()}")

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
    args = parser.parse_args()
    if args.build:
        return cmd_build()
    return cmd_check()


if __name__ == "__main__":
    sys.exit(main())
