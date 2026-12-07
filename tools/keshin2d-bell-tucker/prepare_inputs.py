#!/usr/bin/env python3
"""
自由迷宮都市ルオスエン ベル＆タッカー 既存原画・三面図 → Keshin2D 入力パッケージ準備スクリプト

- PR #66 (prototype/vector-avator-bell-tucker) の承認済み正面原画 PNG (1086x1448 RGBA)
- main の 2D 三面図 (Front / Right side / Back)
を改変せず作業ディレクトリへ抽出し、rotejin/Keshin2D (partsgen) へそのまま投入できる形に整える。
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent

AVATAR_BRANCH = "prototype/vector-avator-bell-tucker"
REVIEW_DIR = REPO_ROOT / "dm" / "episode-01" / "opening-mole-inn" / "npc-bell-tucker-3d" / "review"

CHARS = {
    "ruosuen_bell": {
        "short": "bell",
        "front_git_path": "world/npcs/art/avatar-fronts/bell-front.png",
        "turnaround_webp": REVIEW_DIR / "bell-turnaround-reference-comparison.webp",
        "starter_json": SCRIPT_DIR / "chars" / "ruosuen_bell" / "char.json",
        "note": "兎人（ハレンゴン）女性・完全兎顔（人間顔化禁止）・長い垂れ兎耳・青緑ジャケット・山吹色スカーフ・革配達鞄・懐中時計",
    },
    "ruosuen_tucker": {
        "short": "tucker",
        "front_git_path": "world/npcs/art/avatar-fronts/tucker-front.png",
        "turnaround_webp": REVIEW_DIR / "tucker-turnaround-reference-comparison.webp",
        "starter_json": SCRIPT_DIR / "chars" / "ruosuen_tucker" / "char.json",
        "note": "狐人男性・完全狐人顔（人間顔化禁止）・背の高い狐耳と白先尾・葡萄酒色ロングコート・茶ベスト・懐中時計・革鞄",
    },
}

# Top row of *-turnaround-reference-comparison.webp (1320x1782): y=44..593, 3 equal panels of 440px
TURNAROUND_Y0 = 44
TURNAROUND_Y1 = 594
TURNAROUND_VIEWS = ("front", "right_side", "back")


def fetch_git_blob(branch: str, rel_path: str, dest: Path) -> bool:
    for ref in (branch, f"origin/{branch}"):
        proc = subprocess.run(
            ["git", "show", f"{ref}:{rel_path}"],
            cwd=REPO_ROOT,
            capture_output=True,
        )
        if proc.returncode == 0 and proc.stdout:
            dest.write_bytes(proc.stdout)
            return True

    if shutil.which("gh"):
        proc = subprocess.run(
            [
                "gh", "api",
                "-H", "Accept: application/vnd.github.raw+json",
                f"repos/Makeinu1/DaD_Ruosuen/contents/{rel_path}?ref={branch}",
            ],
            cwd=REPO_ROOT,
            capture_output=True,
        )
        if proc.returncode == 0 and proc.stdout:
            dest.write_bytes(proc.stdout)
            return True
    return False


def extract_turnaround_panels(webp_path: Path, out_dir: Path, short: str) -> list[Path]:
    im = Image.open(webp_path).convert("RGB")
    w, _ = im.size
    panel_w = w // 3
    saved: list[Path] = []
    # Save combined 3-view strip
    strip = im.crop((0, TURNAROUND_Y0, w, TURNAROUND_Y1))
    strip_path = out_dir / f"{short}_turnaround_3view.png"
    strip.save(strip_path)
    saved.append(strip_path)

    for idx, view_name in enumerate(TURNAROUND_VIEWS):
        crop = im.crop((idx * panel_w, TURNAROUND_Y0, (idx + 1) * panel_w, TURNAROUND_Y1))
        out_p = out_dir / f"{short}_ref_{view_name}.png"
        crop.save(out_p)
        saved.append(out_p)
    return saved


def sync_char_json(starter_path: Path, keshin_dir: Path, char_id: str) -> Path:
    tpl_path = keshin_dir / "partsgen" / "chars" / "_template" / "char.json"
    dst_dir = keshin_dir / "partsgen" / "chars" / char_id
    dst_dir.mkdir(parents=True, exist_ok=True)
    dst_path = dst_dir / "char.json"

    base = json.loads(tpl_path.read_text(encoding="utf-8")) if tpl_path.exists() else {}
    override = json.loads(starter_path.read_text(encoding="utf-8"))
    base.update(override)
    dst_path.write_text(json.dumps(base, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return dst_path


def main() -> int:
    parser = argparse.ArgumentParser(description="ベル＆タッカー既存原画・三面図を Keshin2D 入力用に整理する")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=REPO_ROOT / "dm" / "episode-01" / "session-console" / "local-assets" / "keshin2d-inputs",
        help="抽出先ディレクトリ（既定: session-console/local-assets/keshin2d-inputs/）",
    )
    parser.add_argument(
        "--keshin2d-dir",
        type=Path,
        default=None,
        help="ローカルの rotejin/Keshin2D リポジトリパス（指定時は partsgen/chars/<id>/char.json も同期）",
    )
    args = parser.parse_args()

    out_root = args.out_dir.resolve()
    out_root.mkdir(parents=True, exist_ok=True)

    for char_id, cfg in CHARS.items():
        char_out = out_root / char_id
        char_out.mkdir(parents=True, exist_ok=True)

        src_png = char_out / "src.png"
        ok = fetch_git_blob(AVATAR_BRANCH, cfg["front_git_path"], src_png)
        if not ok:
            print(f"[WARN] {cfg['front_git_path']} を取得できませんでした（git fetch origin {AVATAR_BRANCH} を実行してください）", file=sys.stderr)
        else:
            im = Image.open(src_png)
            print(f"[OK] {char_id} 正面原画: {src_png} ({im.size[0]}x{im.size[1]} {im.mode})")

        if cfg["turnaround_webp"].exists():
            panels = extract_turnaround_panels(cfg["turnaround_webp"], char_out, cfg["short"])
            print(f"[OK] {char_id} 三面図抽出: {', '.join(p.name for p in panels)}")
        else:
            print(f"[WARN] 三面図が見つかりません: {cfg['turnaround_webp']}", file=sys.stderr)

        if args.keshin2d_dir:
            synced = sync_char_json(cfg["starter_json"], args.keshin2d_dir.resolve(), char_id)
            print(f"[OK] Keshin2D char.json 同期: {synced}")

    print("\n=== Keshin2D MASTER_PROMPT 投入用の指定値 ===")
    for char_id, cfg in CHARS.items():
        print(f"- キャラ名: {char_id}")
        print(f"  元画像  : {out_root / char_id / 'src.png'}")
        print(f"  三面図  : {out_root / char_id / (cfg['short'] + '_turnaround_3view.png')}")
        print(f"  厳守事項: {cfg['note']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
