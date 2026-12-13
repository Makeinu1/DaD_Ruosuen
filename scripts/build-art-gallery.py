#!/usr/bin/env python3
"""Build dm/art-gallery/catalog.json from the unified main branch."""

from __future__ import annotations

import json
import re
import subprocess
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

try:
    from PIL import Image
except ImportError:
    Image = None

REPO = "Makeinu1/DaD_Ruosuen"
ROOT = Path(__file__).resolve().parent.parent
IMG_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}

SCENE_TITLES_EXTRA = {
    "007v": "未整備横道の先の洞窟入口（縦構図）",
    "009v": "はぐれ狼の棲む広間（縦構図）",
    "012v": "洞窟の閉じた蕾（縦構図）",
    "027": "年末市場",
    "028": "星路教会",
}


def run_git(args: list[str]) -> str:
    res = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, check=True)
    return res.stdout.decode("utf-8", errors="replace")


def build_git_dates(ref: str = "HEAD") -> dict[str, str]:
    out = run_git(["log", ref, "--format=DATE:%cs", "--name-only"])
    dates: dict[str, str] = {}
    cur_date = ""
    for line in out.splitlines():
        if line.startswith("DATE:"):
            cur_date = line[5:].strip()
        elif line and line not in dates:
            dates[line] = cur_date
    return dates


def get_image_dimensions_file(path: Path) -> tuple[int | None, int | None]:
    if Image is None:
        return None, None
    try:
        with Image.open(path) as im:
            return im.width, im.height
    except Exception:
        return None, None


def extract_scene_id(path: str) -> str | None:
    name = Path(path).name
    m = re.search(r"E01-ST-(\d{3}v?)", name, re.IGNORECASE)
    if m:
        return m.group(1)
    m = re.match(r"^(\d{3}v?)[_\-.]", name)
    if m:
        return m.group(1)
    m = re.search(r"/(0\d{2}v?)/", path)
    if m:
        return m.group(1)
    return None


def raw_url(branch: str, path: str) -> str:
    return f"https://raw.githubusercontent.com/{REPO}/{quote(branch, safe='/')}/{quote(path, safe='/')}"


def blob_url(branch: str, path: str) -> str:
    return f"https://github.com/{REPO}/blob/{quote(branch, safe='/')}/{quote(path, safe='/')}"


def load_scene_titles() -> dict[str, str]:
    titles = dict(SCENE_TITLES_EXTRA)
    reg_path = ROOT / "dm/episode-01/stills/asset-register.json"
    if reg_path.exists():
        data = json.loads(reg_path.read_text(encoding="utf-8"))
        for entry in data.get("entries", []):
            m = re.search(r"E01-ST-(\d{3}v?)", entry.get("id", ""))
            if m:
                titles[m.group(1)] = entry.get("title", "")
    return titles


def load_ref_manifest() -> dict[str, dict]:
    p = ROOT / "dm/episode-01/stills/reference-manifest.json"
    if not p.exists():
        return {}
    data = json.loads(p.read_text(encoding="utf-8"))
    return {a["path"]: a for a in data.get("assets", []) if "path" in a}


def load_living_manifest() -> dict[str, dict]:
    p = ROOT / "dm/episode-01/stills/living/manifest.json"
    if not p.exists():
        return {}
    data = json.loads(p.read_text(encoding="utf-8"))
    return {item["file"]: item for item in data.get("items", []) if "file" in item}


def classify_file(rel: str, ref_manifest: dict[str, dict], living_manifest: dict[str, dict]) -> dict | None:
    parts = rel.split("/")
    name = parts[-1]

    if "responsive" in parts:
        return None
    if rel.startswith("tools/portrait-motion-lab/keshin2d"):
        return None
    if rel.startswith("dm/episode-01/ending/archive/"):
        return None

    # Latest adopted artwork (merged from #135 / #133)
    if rel.startswith("dm/episode-01/stills/living/composition/"):
        return {
            "freshness": "wip",
            "category": "試作・構図案",
            "role": "構図案・比較",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/stills/living/screening/art/"):
        return {
            "freshness": "latest",
            "category": "第1話・生きた絵（上映用）",
            "role": "上映用原画",
            "is_part": False,
        }
    # Superseded by the approved static lake plates in #155; keep for comparison.
    if rel.startswith("dm/episode-01/stills/living/lake/"):
        is_part = name != "010_M.webp"
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（湖の旧演出）",
            "role": "旧湖演出パーツ（未使用）" if is_part else "旧湖原画（未使用）",
            "is_part": is_part,
            "has_newer": True,
            "newer_note": "2026-12-13 #155で作者採用原画の静止画へ切替",
        }
    if rel.startswith("dm/episode-01/stills/living/"):
        m_item = living_manifest.get(rel, {})
        kind = m_item.get("kind", "")
        if not kind:
            if "_M." in name:
                kind = "正本"
            elif "_S_" in name:
                kind = "状態違い"
            elif "_K_" in name:
                kind = "部品"
            elif name.startswith("L_"):
                kind = "光マスク"
            elif "_X_" in name:
                kind = "帯"
        if kind in ("正本", "状態違い"):
            return {
                "freshness": "latest",
                "category": "第1話・生きた絵（採用正本）",
                "role": f"生きた絵・{kind}",
                "is_part": False,
            }
        return {
            "freshness": "latest",
            "category": "第1話・生きた絵（パーツ）",
            "role": f"生きた絵・{kind or 'パーツ'}",
            "is_part": True,
        }
    if rel.startswith("dm/episode-01/stills/approved-lake/"):
        return {
            "freshness": "current",
            "category": "第1話・作者採用原画",
            "role": "編集マスク" if name.endswith(".png") else ("暫定採用原画" if "010-" in name or "013-" in name else "確定採用原画"),
            "is_part": name.endswith(".png"),
        }
    if rel.startswith("dm/episode-01/stills/projection/") and extract_scene_id(rel) in {"010", "011", "012", "013", "015"}:
        provisional = extract_scene_id(rel) in {"010", "013"}
        return {
            "freshness": "latest",
            "category": "第1話・投影版 (v3.4最新)",
            "role": "投影版 v3.4（" + ("暫定" if provisional else "確定") + "採用原画・静止画）",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/stills/projection/"):
        return {
            "freshness": "latest",
            "category": "第1話・投影版 (v3.4最新)",
            "role": "投影版 v3.4",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/session-console/assets/portraits/"):
        return {
            "freshness": "latest",
            "category": "NPC・立ち絵 (v3.4最新)",
            "role": "ADV立ち絵",
            "is_part": False,
        }
    if rel in (
        "dm/episode-01/session-console/assets/title-living/plate.webp",
        "dm/episode-01/session-console/assets/inn-living/plate.webp",
    ):
        return {
            "freshness": "latest",
            "category": "第1話・生きた絵（採用正本）",
            "role": "OPタイトル親絵" if "title-living" in rel else "宿(002)親絵",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/session-console/assets/inn-living/") or rel.startswith(
        "dm/episode-01/session-console/assets/title-living/"
    ):
        return {
            "freshness": "latest",
            "category": "第1話・生きた絵（宿/タイトルパーツ）",
            "role": "演出パーツ",
            "is_part": True,
        }

    if re.fullmatch(r"dm/episode-01/stills/hd-pixel-a2/[0-9]{3}v?\.webp", rel):
        return {
            "freshness": "wip",
            "category": "HDピクセル A2",
            "role": "HDピクセル A2・静止画",
            "is_part": False,
        }

    # Adopted HD pixel masters & living-scene parts (integrated into DM console v3.4)
    adopted_hd_pixel_scenes = {"002", "027"}
    if rel.startswith("dm/episode-01/stills/hd-pixel-b/"):
        sub = rel.removeprefix("dm/episode-01/stills/hd-pixel-b/")
        sub_parts = sub.split("/")
        if len(sub_parts) == 1:
            stem = Path(sub).stem
            if stem in adopted_hd_pixel_scenes:
                return {
                    "freshness": "latest",
                    "category": "第1話・投影版 (v3.4最新)",
                    "role": "投影版 v3.4（HDピクセル採用）",
                    "is_part": False,
                }
        elif sub_parts[0] in adopted_hd_pixel_scenes:
            if "qc_contact_sheet" in name:
                return {
                    "freshness": "wip",
                    "category": "レビュー・比較シート",
                    "role": "HDピクセルQCシート",
                    "is_part": False,
                }
            return {
                "freshness": "latest",
                "category": "第1話・生きた絵（HDピクセルパーツ）",
                "role": "HDピクセル生きた絵パーツ",
                "is_part": True,
            }
        return {
            "freshness": "wip",
            "category": "試作・HDピクセルB",
            "role": "HDピクセル試作B",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/stills/references/"):
        meta = ref_manifest.get(name, {})
        cs = meta.get("creative_status", "")
        if cs == "historical_draft":
            return {
                "freshness": "archive",
                "category": "旧版・アーカイブ",
                "role": "旧ドラフト (historical_draft)",
                "is_part": False,
            }
        if cs == "approved_visual_reference":
            return {
                "freshness": "current",
                "category": "第1話・設定資料（承認済）",
                "role": "承認済リファレンス",
                "is_part": False,
            }
        return {
            "freshness": "current",
            "category": "第1話・設定資料（衣装/職業/種族）",
            "role": "衣装・職業・種族リファレンス",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/stills/reviews/"):
        return {
            "freshness": "wip",
            "category": "レビュー・比較シート",
            "role": "コンタクトシート",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/opening-mole-inn/"):
        return {
            "freshness": "wip",
            "category": "3D・ルックデブ比較",
            "role": "3D比較レビュー",
            "is_part": True,
        }

    # Archives
    if rel.startswith("dm/art-archive/living-replaced-v1/"):
        is_part = ("_K_" in name) or name.startswith("L_")
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（生きた絵・差し替え前）",
            "role": "差し替え前・生きた絵パーツ" if is_part else "差し替え前・生きた絵",
            "is_part": is_part,
        }
    if rel.startswith("dm/art-archive/projection-r01-old/"):
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（旧投影版 r01）",
            "role": "差し替え前投影版 (r01)",
            "is_part": False,
        }
    if rel.startswith("dm/art-archive/mole-inn-3d-review/"):
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（3Dルックデブ比較）",
            "role": "3D比較アーカイブ",
            "is_part": True,
        }
    if rel.startswith("dm/art-archive/ending-previs/"):
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（他ブランチ回収・ED旧プリビズ）",
            "role": "他ブランチ回収アーカイブ",
            "is_part": True,
        }
    if rel.startswith("dm/art-archive/"):
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（他ブランチ回収）",
            "role": "他ブランチ回収アーカイブ",
            "is_part": False,
        }
    if rel.startswith("assets/archive/") or rel.startswith("dm/underground/archive/"):
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ",
            "role": "公開サイト旧版" if rel.startswith("assets/archive/") else "地下設定アーカイブ",
            "is_part": False,
        }

    # Current main assets
    if rel == "assets/npc-bell-tucker-player-20261125.webp":
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（ベル＆タッカー旧立ち絵）",
            "role": "旧立ち絵（作画参照除外・公開ガイド用残置）",
            "is_part": False,
        }
    if rel.startswith("assets/"):
        return {
            "freshness": "current",
            "category": "世界観・公開サイト現行",
            "role": "公開サイト現行",
            "is_part": False,
        }
    if rel.startswith("world/npcs/art/") or rel.startswith("dm/npcs/"):
        return {
            "freshness": "current",
            "category": "NPC・設定画",
            "role": "NPC設定画",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/session-console/assets/op-sprites/"):
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（ベル＆タッカー旧立ち絵）",
            "role": "旧OPスプライト（DMツール参照のため残置）",
            "is_part": False,
        }
    if rel.startswith("notes/maps/") or rel.startswith("world/underground/maps/"):
        return {
            "freshness": "current",
            "category": "地図・マップ",
            "role": "マップ原画",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/ending/production/"):
        return {
            "freshness": "current",
            "category": "エンディング制作",
            "role": "エンディング現行素材",
            "is_part": False,
        }
    return {
        "freshness": "wip",
        "category": "その他",
        "role": "その他画像",
        "is_part": True,
    }


def main() -> None:
    scene_titles = load_scene_titles()
    ref_manifest = load_ref_manifest()
    living_manifest = load_living_manifest()
    dates = build_git_dates("HEAD")

    items: list[dict] = []
    excluded_counts = {
        "assets/responsive & archive/responsive（自動生成サムネ）": 0,
        "dm/episode-01/ending/archive（旧エンディング試作フレーム）": 0,
        "tools/portrait-motion-lab/keshin2d*（立ち絵分割パーツ）": 0,
    }

    tracked_files = run_git(["ls-tree", "-r", "--name-only", "HEAD"]).splitlines()
    for rel in sorted(tracked_files):
        if Path(rel).suffix.lower() not in IMG_EXTS:
            continue
        if "/responsive/" in f"/{rel}/":
            excluded_counts["assets/responsive & archive/responsive（自動生成サムネ）"] += 1
            continue
        if rel.startswith("dm/episode-01/ending/archive/"):
            excluded_counts["dm/episode-01/ending/archive（旧エンディング試作フレーム）"] += 1
            continue
        if rel.startswith("tools/portrait-motion-lab/keshin2d"):
            excluded_counts["tools/portrait-motion-lab/keshin2d*（立ち絵分割パーツ）"] += 1
            continue

        info = classify_file(rel, ref_manifest, living_manifest)
        if not info:
            continue

        abs_path = ROOT / rel
        size_bytes = abs_path.stat().st_size if abs_path.exists() else 0
        w, h = get_image_dimensions_file(abs_path) if abs_path.exists() else (None, None)
        scene_id = extract_scene_id(rel)
        if rel.endswith("/hd-pixel-a2/009v.webp"):
            scene_id = "009"  # 横長の広間。従来の縦構図ラベルを避ける
        scene_title = scene_titles.get(scene_id, "") if scene_id else ""

        items.append(
            {
                "id": f"main:{rel}",
                "name": Path(rel).name,
                "path": rel,
                "branch": "main",
                "pr": None,
                "pr_label": "main",
                "freshness": info["freshness"],
                "category": info["category"],
                "role": info["role"],
                "is_part": info["is_part"],
                "scene": scene_id,
                "scene_title": scene_title,
                "date": dates.get(rel, ""),
                "size_kb": round(size_bytes / 1024, 1),
                "width": w,
                "height": h,
                "img_url": f"../../{quote(rel, safe='/')}",
                "fallback_url": raw_url("main", rel),
                "github_url": blob_url("main", rel),
                "has_newer": info.get("has_newer", rel.startswith("dm/art-archive/projection-r01-old/")),
                "newer_note": info.get("newer_note", "v3.4投影版・生きた絵正本へ差し替え済み" if rel.startswith("dm/art-archive/projection-r01-old/") else ""),
            }
        )

    order_rank = {"latest": 0, "current": 1, "wip": 2, "archive": 3}
    items.sort(key=lambda x: (order_rank.get(x["freshness"], 9), x["is_part"], -(int(x["date"].replace("-", "")) if x["date"] else 0), x["path"]))

    catalog = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "repo": REPO,
        "total_items": len(items),
        "scene_titles": scene_titles,
        "excluded_summary": excluded_counts,
        "items": items,
    }

    out_path = ROOT / "dm/art-gallery/catalog.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {out_path} with {len(items)} items.")
    print("By freshness:", Counter(x["freshness"] for x in items))
    print("By category:", Counter(x["category"] for x in items))


if __name__ == "__main__":
    main()
