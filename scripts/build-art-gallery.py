#!/usr/bin/env python3
"""Build dm/art-gallery/catalog.json by scanning main and open prototype PR branches."""

from __future__ import annotations

import io
import json
import re
import subprocess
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

# Open prototype PR branches (newer than main; #60/#109/#110/#133 archived/closed)
PR_SOURCES = [
    {
        "pr": 135,
        "branch": "feat/e01-dm-console-v34",
        "label": "PR #135 DMツール v3.4",
        "prefixes": [
            "dm/episode-01/stills/projection/",
            "dm/episode-01/stills/living/",
            "dm/episode-01/session-console/assets/portraits/",
            "dm/episode-01/session-console/assets/inn-living/",
            "dm/episode-01/session-console/assets/title-living/",
        ],
    },
    {
        "pr": 136,
        "branch": "feat/e01-hd-pixel-b",
        "label": "PR #136 HDピクセル試作B",
        "prefixes": ["dm/episode-01/stills/hd-pixel-b/"],
    },
    {
        "pr": 131,
        "branch": "claude/beautiful-pasteur-oqw3yf",
        "label": "PR #131 構図案",
        "prefixes": ["dm/episode-01/stills/living/composition/"],
    },
]

SCENE_TITLES_EXTRA = {
    "007v": "未整備横道の先の洞窟入口（縦構図）",
    "009v": "はぐれ狼の棲む広間（縦構図）",
    "012v": "洞窟の閉じた蕾（縦構図）",
    "027": "年末市場",
    "028": "星路教会",
}


def run_git(args: list[str], binary: bool = False):
    res = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, check=True)
    return res.stdout if binary else res.stdout.decode("utf-8", errors="replace")


def build_git_dates(ref: str) -> dict[str, str]:
    """Return {path: YYYY-MM-DD} for the latest commit touching each path on ref."""
    out = run_git(["log", ref, "--format=DATE:%cs", "--name-only"])
    dates: dict[str, str] = {}
    cur_date = ""
    for line in out.splitlines():
        if line.startswith("DATE:"):
            cur_date = line[5:].strip()
        elif line and line not in dates:
            dates[line] = cur_date
    return dates


def get_image_dimensions_bytes(data: bytes) -> tuple[int | None, int | None]:
    if Image is None:
        return None, None
    try:
        with Image.open(io.BytesIO(data)) as im:
            return im.width, im.height
    except Exception:
        return None, None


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


def load_living_manifest(ref: str) -> dict[str, dict]:
    try:
        raw = run_git(["show", f"{ref}:dm/episode-01/stills/living/manifest.json"])
        data = json.loads(raw)
        return {item["file"]: item for item in data.get("items", []) if "file" in item}
    except Exception:
        return {}


def classify_main_file(rel: str, ref_manifest: dict[str, dict]) -> dict | None:
    parts = rel.split("/")
    name = parts[-1]

    if "responsive" in parts:
        return None
    if rel.startswith("tools/portrait-motion-lab/keshin2d"):
        return None
    if rel.startswith("dm/episode-01/ending/archive/"):
        return None

    if rel.startswith("dm/episode-01/stills/projection/"):
        return {
            "freshness": "current",
            "category": "第1話・投影版 (main)",
            "role": "投影原画 (r01)",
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
            "freshness": "wip",
            "category": "第1話・設定資料（作業中）",
            "role": cs or "作業用リファレンス",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/stills/reviews/"):
        return {
            "freshness": "wip",
            "category": "レビュー・比較シート",
            "role": "コンタクトシート",
            "is_part": False,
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
    if rel.startswith("assets/archive/"):
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ",
            "role": "公開サイト旧版",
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
            "category": "NPC・立ち絵",
            "role": "NPC設定画",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/session-console/assets/op-sprites/"):
        return {
            "freshness": "current",
            "category": "NPC・立ち絵",
            "role": "OPスプライト",
            "is_part": True,
        }
    if rel.startswith("notes/maps/") or rel.startswith("world/underground/maps/"):
        return {
            "freshness": "current",
            "category": "地図・マップ",
            "role": "マップ原画",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/opening-mole-inn/"):
        return {
            "freshness": "wip",
            "category": "3D・ルックデブ比較",
            "role": "3D比較レビュー",
            "is_part": True,
        }
    if rel.startswith("dm/episode-01/ending/production/"):
        return {
            "freshness": "current",
            "category": "エンディング制作",
            "role": "エンディング現行素材",
            "is_part": False,
        }
    if rel.startswith("dm/underground/archive/"):
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ",
            "role": "地下設定アーカイブ",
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
    main_dates = build_git_dates("HEAD")

    items: list[dict] = []
    excluded_counts = {
        "assets/responsive & archive/responsive（自動生成サムネ）": 0,
        "dm/episode-01/ending/archive（旧エンディング試作フレーム）": 0,
        "tools/portrait-motion-lab/keshin2d*（立ち絵分割パーツ）": 0,
    }

    # 1. Scan main branch tracked images
    main_files = run_git(["ls-tree", "-r", "--name-only", "HEAD"]).splitlines()
    for rel in sorted(main_files):
        ext = Path(rel).suffix.lower()
        if ext not in IMG_EXTS:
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

        info = classify_main_file(rel, ref_manifest)
        if not info:
            continue

        abs_path = ROOT / rel
        size_bytes = abs_path.stat().st_size if abs_path.exists() else 0
        w, h = get_image_dimensions_file(abs_path) if abs_path.exists() else (None, None)
        scene_id = extract_scene_id(rel)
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
                "date": main_dates.get(rel, ""),
                "size_kb": round(size_bytes / 1024, 1),
                "width": w,
                "height": h,
                "img_url": f"../../{quote(rel, safe='/')}",
                "fallback_url": raw_url("main", rel),
                "github_url": blob_url("main", rel),
                "has_newer": False,
                "newer_note": "",
            }
        )

    # 2. Scan open prototype PR branches (#135, #136, #131)
    scenes_with_living_master: set[str] = set()
    projection_updated_in_135: set[str] = set()

    for src in PR_SOURCES:
        branch = src["branch"]
        ref = f"origin/{branch}"
        subprocess.run(
            ["git", "fetch", "origin", f"{branch}:refs/remotes/origin/{branch}"],
            cwd=ROOT,
            capture_output=True,
        )
        try:
            diff_out = run_git(["diff", "--name-status", f"main...{ref}"])
        except subprocess.CalledProcessError:
            continue

        pr_dates = build_git_dates(ref)
        living_manifest = load_living_manifest(ref) if src["pr"] == 135 else {}

        for line in diff_out.splitlines():
            if "\t" not in line:
                continue
            status, rel = line.split("\t", 1)
            if status.startswith("D"):
                continue
            if Path(rel).suffix.lower() not in IMG_EXTS:
                continue
            if not any(rel.startswith(p) for p in src["prefixes"]):
                continue

            scene_id = extract_scene_id(rel)
            freshness = "latest"  # UI label: 試作PR
            is_part = False
            role = src["label"]
            category = src["label"]

            if src["pr"] == 135:
                if rel.startswith("dm/episode-01/stills/projection/"):
                    category = "試作PR#135・投影版 (v3.4)"
                    role = "投影版 v3.4（上書き更新）" if status == "M" else "投影版 v3.4（新規追加）"
                    projection_updated_in_135.add(rel)
                elif rel.startswith("dm/episode-01/session-console/assets/portraits/"):
                    category = "試作PR#135・立ち絵 (v3.4)"
                    role = "ADV立ち絵"
                elif rel.startswith("dm/episode-01/stills/living/screening/art/"):
                    category = "試作PR#135・生きた絵（上映用）"
                    role = "上映用原画"
                elif rel.startswith("dm/episode-01/stills/living/"):
                    m_item = living_manifest.get(rel, {})
                    kind = m_item.get("kind", "")
                    if not kind:
                        fname = Path(rel).name
                        if "_M." in fname:
                            kind = "正本"
                        elif "_S_" in fname:
                            kind = "状態違い"
                        elif "_K_" in fname:
                            kind = "部品"
                        elif fname.startswith("L_"):
                            kind = "光マスク"
                        elif "_X_" in fname:
                            kind = "帯"
                    role = f"生きた絵・{kind}" if kind else "生きた絵"
                    if kind in ("正本", "状態違い"):
                        category = "試作PR#135・生きた絵（正本/状態違い）"
                        is_part = False
                        if kind == "正本" and scene_id:
                            scenes_with_living_master.add(scene_id)
                    else:
                        category = "試作PR#135・生きた絵（パーツ）"
                        is_part = True
                else:
                    category = "試作PR#135・宿/タイトルパーツ"
                    role = "演出パーツ"
                    is_part = True
            elif src["pr"] == 136:
                category = "試作PR#136・HDピクセル試作B"
                role = "HDピクセル試作B"
            elif src["pr"] == 131:
                category = "試作PR#131・構図案"
                role = "構図案・比較"

            try:
                blob_bytes = run_git(["show", f"{ref}:{rel}"], binary=True)
                size_bytes = len(blob_bytes)
                w, h = get_image_dimensions_bytes(blob_bytes)
            except Exception:
                size_bytes = 0
                w, h = None, None

            scene_title = scene_titles.get(scene_id, "") if scene_id else ""
            u = raw_url(branch, rel)

            items.append(
                {
                    "id": f"pr{src['pr']}:{rel}",
                    "name": Path(rel).name,
                    "path": rel,
                    "branch": branch,
                    "pr": src["pr"],
                    "pr_label": f"PR #{src['pr']}",
                    "freshness": freshness,
                    "category": category,
                    "role": role,
                    "is_part": is_part,
                    "scene": scene_id,
                    "scene_title": scene_title,
                    "date": pr_dates.get(rel, ""),
                    "size_kb": round(size_bytes / 1024, 1),
                    "width": w,
                    "height": h,
                    "img_url": u,
                    "fallback_url": u,
                    "github_url": blob_url(branch, rel),
                    "has_newer": False,
                    "newer_note": "",
                }
            )

    # 3. Cross-reference: flag older main projection stills that have newer versions in PR #135
    for it in items:
        if it["branch"] == "main" and it["path"].startswith("dm/episode-01/stills/projection/"):
            notes = []
            if it["path"] in projection_updated_in_135:
                notes.append("PR #135で投影版が更新済")
            if it["scene"] and it["scene"] in scenes_with_living_master:
                notes.append("PR #135に生きた絵正本(_M)あり")
            if notes:
                it["has_newer"] = True
                it["newer_note"] = " / ".join(notes)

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
    from collections import Counter
    print("By freshness:", Counter(x["freshness"] for x in items))
    print("By category:", Counter(x["category"] for x in items))


if __name__ == "__main__":
    main()
