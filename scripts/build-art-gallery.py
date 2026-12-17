#!/usr/bin/env python3
"""Build dm/art-gallery/catalog.json from the unified main branch."""

from __future__ import annotations

import json
import re
import subprocess
import sys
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
    "007v": "洞窟の入口",
    "009v": "岩柱の広間",
    "012v": "湖への通路",
    "016": "西の広場・夜（地上への帰還）",
    "027": "年末市場",
    "028": "星路教会",
    "029": "西の広場・昼（大昇降機の乗車前）",
    "010b": "地底湖 全景（右岸寄りの月光）",
    "011a": "岸辺の閉蕾（B初回・枯草？）",
    "011b": "最初の一輪（A・自然光）",
    "011c": "若齢5輪の群生（C・採集）",
    "012b": "閉蕾に月光の縁が触れる（L3→L4）",
    "tower-flower-sketch": "伽藍の塔 空雪花スケッチ（閲覧用）",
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
    if path.startswith("dm/episode-01/stills/hd-pixel-a2/"):
        for scene, filename in A2_SCENE_FILE_MAP.items():
            if name == filename:
                return scene
    if "E01-ST-tower-flower-sketch" in name:
        return "tower-flower-sketch"
    m = re.search(r"E01-ST-(\d{3}(?:v|[a-c])?)", name, re.IGNORECASE)
    if m:
        return m.group(1)
    m = re.match(r"^(\d{3}(?:v|[a-c])?)[_\-.]", name)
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
    a2_adopted_scenes = {
        "001", "002", "003", "004", "005", "006", "007", "007v", "008",
        "009", "009v", "010", "011", "012", "013", "015", "016", "017",
        "019", "021", "023", "024", "027", "028", "029",
    }
    if rel.startswith("dm/episode-01/stills/projection/"):
        sid = extract_scene_id(rel)
        if sid in a2_adopted_scenes:
            return {
                "freshness": "archive",
                "category": "旧版・アーカイブ（旧投影版 v3.4）",
                "role": "旧投影版 v3.4（HDピクセル A2 へ更新済）",
                "is_part": False,
                "has_newer": True,
                "newer_note": "HDピクセル A2（23枚）へ一括更新済み",
            }
        role = "任意投影・閲覧スケッチ" if sid == "tower-flower-sketch" else (
            "投影差分（確定採用）" if sid in {"010b", "011a", "011b", "011c", "012b"} else "投影版 v3.4"
        )
        return {
            "freshness": "latest",
            "category": "第1話・投影版 (v3.4最新)",
            "role": role,
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/session-console/assets/portraits/"):
        return {
            "freshness": "latest",
            "category": "NPC・立ち絵 (v3.4最新)",
            "role": "ADV立ち絵",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/session-console/assets/k2d-stills/"):
        return {
            "freshness": "latest",
            "category": "NPC・立ち絵 (v3.4最新)",
            "role": "OP Ver.4 立ち絵静止画",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/session-console/assets/workshop/"):
        return {
            "freshness": "latest",
            "category": "第1話・終幕工房（採用C案）",
            "role": "工房C案背景" if "E01-ST-017" in name else "ラウル立ち絵（工房C案）",
            "is_part": False,
        }
    if rel == "dm/episode-01/session-console/assets/regional-meadow.webp":
        return {
            "freshness": "latest",
            "category": "第1話・開幕演出素材",
            "role": "OP Ver.4 広域背景",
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
            "freshness": "latest",
            "category": "第1話・投影版 (v3.4最新)",
            "role": "投影版 v3.4（HDピクセル A2 採用）",
            "is_part": False,
        }

    # HD pixel B masters & living-scene parts (superseded by A2 21-scene adoption)
    adopted_hd_pixel_scenes = {"002", "027"}
    if rel.startswith("dm/episode-01/stills/hd-pixel-b/"):
        sub = rel.removeprefix("dm/episode-01/stills/hd-pixel-b/")
        sub_parts = sub.split("/")
        if len(sub_parts) == 1:
            stem = Path(sub).stem
            if stem in adopted_hd_pixel_scenes:
                return {
                    "freshness": "wip",
                    "category": "試作・HDピクセルB",
                    "role": "HDピクセル試作B（A2へ更新済）",
                    "is_part": False,
                    "has_newer": True,
                    "newer_note": "HDピクセル A2（21枚）へ一括更新済み",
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
    if rel.startswith("dm/episode-01/maps/"):
        return {
            "freshness": "latest",
            "category": "地図・マップ",
            "role": "洞窟案C＋広間 A2統合絵地図ベース r01",
            "is_part": False,
        }
    if rel == "world/underground/maps/area-1/area-1-institute-ja-r03.png":
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（旧地図）",
            "role": "AREA 1 携行図 旧版 改訂03",
            "is_part": False,
            "has_newer": True,
            "newer_note": "改訂04（GATE 1・手描き淡彩 r04）へ更新済み",
        }
    if rel == "world/underground/maps/area-1/area-1-institute-ja-r04.webp":
        return {
            "freshness": "latest",
            "category": "地図・マップ",
            "role": "AREA 1 携行図 改訂04（GATE 1）",
            "is_part": False,
        }
    if rel == "notes/maps/ruosuen-regional-map-20261122-v1.webp":
        return {
            "freshness": "archive",
            "category": "旧版・アーカイブ（旧地図）",
            "role": "旧広域図 v1",
            "is_part": False,
            "has_newer": True,
            "newer_note": "ruosuen-regional-map-20261214-v2.webp へ更新済み",
        }
    if rel in (
        "notes/maps/ruosuen-episode01-player-town-map.webp",
        "notes/maps/ruosuen-regional-map-20261214-v2.webp",
    ):
        return {
            "freshness": "latest",
            "category": "地図・マップ",
            "role": "西広場プレイヤー地図" if "player-town-map" in rel else "広域図 v2（OP背景併用）",
            "is_part": False,
        }
    if rel.startswith("notes/maps/") or rel.startswith("world/underground/maps/"):
        return {
            "freshness": "current",
            "category": "地図・マップ",
            "role": "マップ原画",
            "is_part": False,
        }
    if rel == "dm/episode-01/ending/production/flower/v09/FL01_v09_bloom_clean_r02.png":
        return {
            "freshness": "current",
            "category": "エンディング制作",
            "role": "空雪花クリーンシート r02（採用改訂版）",
            "is_part": False,
        }
    if rel.startswith("dm/episode-01/ending/production/"):
        return {
            "freshness": "current",
            "category": "エンディング制作",
            "role": "エンディング現行素材",
            "is_part": False,
        }
    if rel.startswith("tools/portrait-motion-lab/"):
        return {
            "freshness": "wip",
            "category": "試作・立ち絵モーション検証",
            "role": "立ち絵モーション比較・サンプル",
            "is_part": True,
        }
    return {
        "freshness": "wip",
        "category": "その他",
        "role": "その他画像",
        "is_part": True,
    }




A2_SCENE_FILE_MAP = {
    "007v": "007.webp",
    "009v": "009v.webp",
}


def _resolve_catalog_item(media: dict, items: list[dict]) -> dict | None:
    if media.get("type") != "image":
        return None
    mid = media.get("id", "")
    mfile = media.get("file", "")
    scene = mid.replace("E01-ST-", "") if mid.startswith("E01-ST-") else ""
    if scene:
        a2_name = A2_SCENE_FILE_MAP.get(scene, f"{scene}.webp")
        a2_path = f"dm/episode-01/stills/hd-pixel-a2/{a2_name}"
        for it in items:
            if it.get("path") == a2_path:
                return it
    cands = [
        it for it in items
        if scene and it.get("scene") == scene and it.get("category") == "第1話・投影版 (v3.4最新)"
    ]
    if not cands and mfile:
        cands = [it for it in items if it.get("name") == mfile]
    if not cands and scene:
        cands = [it for it in items if it.get("scene") == scene and not it.get("is_part")]
    return cands[0] if cands else None


def _media_status(media: dict, cat_item: dict | None) -> tuple[str, str]:
    if media.get("type") == "webapp":
        return "webapp", "OP演出 (WebApp)"
    mid = media.get("id", "")
    scene = mid.replace("E01-ST-", "") if mid.startswith("E01-ST-") else ""
    path = (cat_item or {}).get("path", "")
    if "/hd-pixel-a2/" in path:
        return "hd_pixel", "HDピクセル A2 採用"
    if "/hd-pixel-b/" in path:
        return "hd_pixel", "HDピクセル採用"
    if scene == "tower-flower-sketch":
        return "approved_static", "任意投影・閲覧スケッチ"
    if scene in {"010b", "011a", "011b", "011c", "012b"}:
        return "approved_static", "確定採用・投影差分"
    if scene in {"010", "013"}:
        return "approved_static", "暫定採用・静止画"
    if scene in {"011", "012", "015"}:
        return "approved_static", "確定採用・静止画"
    if scene == "024":
        return "v3_living", "美術設定候補・動き"
    return "v3_living", "第三稿・動き切替"


def build_dm_flow(catalog_items: list[dict]) -> dict:
    """Build dm/art-gallery/dm-flow.json from episode01-data.json and catalog items."""
    ep_path = ROOT / "dm/episode-01/session-console/data/episode01-data.json"
    ep = json.loads(ep_path.read_text(encoding="utf-8"))
    media_by_id = {m["id"]: m for m in ep.get("mediaItems", [])}

    acts = [
        {
            "id": s["id"],
            "num": s.get("num", ""),
            "label": s.get("short", s.get("title", "")),
            "title": s.get("title", ""),
            "timeEst": s.get("timeEst", ""),
            "branch": s.get("branch", ""),
        }
        for s in ep.get("scenes", [])
    ]

    def media_node(node_id: str, media_id: str, route_tag: str = "本線", note_override: str | None = None, title_override: str | None = None) -> dict:
        m = media_by_id.get(media_id, {})
        cat_item = _resolve_catalog_item(m, catalog_items)
        status, status_label = _media_status(m, cat_item)
        scene = media_id.replace("E01-ST-", "") if media_id.startswith("E01-ST-") else ""
        return {
            "id": node_id,
            "mediaId": media_id,
            "scene": scene,
            "catalogId": cat_item["id"] if cat_item else "",
            "title": title_override or m.get("name", media_id),
            "nodeType": "webapp" if m.get("type") == "webapp" else "still",
            "status": status,
            "statusLabel": status_label,
            "routeTag": route_tag,
            "bgm": m.get("bgm", ""),
            "note": note_override if note_override is not None else m.get("note", ""),
            "isCustom": False,
        }

    def special_node(node_id: str, title: str, node_type: str, status: str, status_label: str, route_tag: str, note: str, media_id: str = "") -> dict:
        return {
            "id": node_id,
            "mediaId": media_id,
            "scene": "",
            "catalogId": "",
            "title": title,
            "nodeType": node_type,
            "status": status,
            "statusLabel": status_label,
            "routeTag": route_tag,
            "bgm": "",
            "note": note,
            "isCustom": False,
        }

    columns = [
        {
            "id": "col-01-001",
            "act": "intro",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-001-start", "E01-ST-001", "本線")],
        },
        {
            "id": "col-01-op",
            "act": "intro",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-op-stage", "E01-OP-STAGE", "演出")],
        },
        {
            "id": "col-01-030",
            "act": "intro",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-030", "E01-ST-030", "OP-02")],
        },
        {
            "id": "col-01-inn",
            "act": "intro",
            "kind": "branch",
            "branchLabel": "モグラの寝床・依頼導入（通常 / 3D OP）",
            "nodes": [
                media_node("n-002-intro", "E01-ST-002", "本線"),
                media_node("n-op-3d", "E01-OP-3D", "任意演出"),
            ],
        },
        {
            "id": "col-01-detour",
            "act": "intro",
            "kind": "branch",
            "branchLabel": "任意寄り道（複数選択可・直行可）",
            "nodes": [
                special_node("n-skip-home", "寄り道せず HOME へ直行", "skip", "skip", "スキップ可", "直行", "準備不要ならそのまま地下昇降路へ進む"),
                media_node("n-019", "E01-ST-019", "任意寄り道"),
                media_node("n-021", "E01-ST-021", "任意寄り道"),
                media_node("n-tower-flower-sketch", "E01-ST-tower-flower-sketch", "任意投影（塔）"),
                media_node("n-027", "E01-ST-027", "任意寄り道"),
                media_node("n-028", "E01-ST-028", "任意寄り道"),
            ],
        },
        {
            "id": "col-02-029",
            "act": "home",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-029", "E01-ST-029", "本線")],
        },
        {
            "id": "col-02-003",
            "act": "home",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-003", "E01-ST-003", "本線")],
        },
        {
            "id": "col-02-023",
            "act": "home",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-023", "E01-ST-023", "本線")],
        },
        {
            "id": "col-02-024",
            "act": "home",
            "kind": "branch",
            "branchLabel": "任意立ち寄り（大空洞→GATEの間）",
            "nodes": [
                special_node("n-skip-024", "そのまま NODE:GATE へ直行", "skip", "skip", "スキップ可", "直行", "足を止めなければ中央広場は投影せずGATEへ"),
                media_node("n-024", "E01-ST-024", "任意寄り道"),
            ],
        },
        {
            "id": "col-02-004",
            "act": "home",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-004", "E01-ST-004", "本線")],
        },
        {
            "id": "col-03-005",
            "act": "road",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-005", "E01-ST-005", "本線")],
        },
        {
            "id": "col-03-006",
            "act": "road",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-006", "E01-ST-006", "本線")],
        },
        {
            "id": "col-04-007v",
            "act": "cave",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-007v", "E01-ST-007v", "本線")],
        },
        {
            "id": "col-04-008",
            "act": "cave",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-008", "E01-ST-008", "本線")],
        },
        {
            "id": "col-04-009v",
            "act": "cave",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [
                media_node(
                    "n-009v",
                    "E01-ST-009v",
                    "本線",
                    note_override="はぐれ巨狼と遭遇（戦闘 or 回避3種＋特殊解／物理バトルマップ併用）",
                )
            ],
        },
        {
            "id": "col-04-012v",
            "act": "cave",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-012v", "E01-ST-012v", "本線")],
        },
        {
            "id": "col-05-010",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-010", "E01-ST-010", "本線")],
        },
        {
            "id": "col-05-011a",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-011a", "E01-ST-011a", "本線（L1・B初回）")],
        },
        {
            "id": "col-05-011b",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-011b", "E01-ST-011b", "本線（L1・A単輪）")],
        },
        {
            "id": "col-05-011",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-011", "E01-ST-011", "本線（L2・B開花）")],
        },
        {
            "id": "col-05-010b",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-010b", "E01-ST-010b", "本線（L0経過）")],
        },
        {
            "id": "col-05-011c",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-011c", "E01-ST-011c", "本線（C群生）")],
        },
        {
            "id": "col-05-012",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-012", "E01-ST-012", "本線（L3）")],
        },
        {
            "id": "col-05-012b",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-012b", "E01-ST-012b", "本線（L3→L4）")],
        },
        {
            "id": "col-05-013",
            "act": "lake",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-013", "E01-ST-013", "本線（L4開花）")],
        },
        {
            "id": "col-06-vlc",
            "act": "whale",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [
                special_node(
                    "n-vlc-snow",
                    "『空に降る雪』全編上映（外部VLC）",
                    "video",
                    "video",
                    "外部VLC上映",
                    "演出",
                    "20秒即応 → 黒画面 [B]（BGM自動フェードアウト）→ 外部VLCで全編上映（81.25秒）",
                    media_id="E01-VLC-SNOW",
                )
            ],
        },
        {
            "id": "col-06-after",
            "act": "whale",
            "kind": "branch",
            "branchLabel": "上映接続の分岐（A/B 現地散布 vs C/D 過去上映）",
            "nodes": [
                media_node("n-015", "E01-ST-015", "条件分岐 (A/B)"),
                special_node(
                    "n-skip-015",
                    "015 を使わず帰還へ（過去上映 C/D）",
                    "skip",
                    "skip",
                    "条件分岐 (C/D)",
                    "条件分岐 (C/D)",
                    "過去上映 C/D ルートでは 015（鯨退場後の静寂）は投影しない",
                ),
            ],
        },
        {
            "id": "col-07-016",
            "act": "epilogue",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [
                media_node(
                    "n-016-return",
                    "E01-ST-016",
                    "本線",
                    note_override="帰還：夜の西広場、右街灯の下でベルと再会 → ラウルの工房へ",
                )
            ],
        },
        {
            "id": "col-07-017",
            "act": "epilogue",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [media_node("n-017", "E01-ST-017", "本線")],
        },
        {
            "id": "col-07-001",
            "act": "epilogue",
            "kind": "linear",
            "branchLabel": "",
            "nodes": [
                media_node(
                    "n-001-end",
                    "E01-ST-001",
                    "再登場",
                    note_override="終幕：ラウルの工房を出て年の瀬の夜気へ（実物カード手渡し・精算）",
                )
            ],
        },
    ]

    return {
        "version": 1,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "title": "第1話 DM進行フロー",
        "source": "dm/episode-01/session-console/data/episode01-data.json",
        "acts": acts,
        "columns": columns,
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

    flow = build_dm_flow(items)
    flow_path = ROOT / "dm/art-gallery/dm-flow.json"
    flow_path.write_text(json.dumps(flow, ensure_ascii=False, indent=2), encoding="utf-8")
    total_nodes = sum(len(c["nodes"]) for c in flow["columns"])
    print(f"Wrote {flow_path} with {len(flow['columns'])} columns / {total_nodes} nodes.")


if __name__ == "__main__":
    if "--flow-only" in sys.argv:
        cat_path = ROOT / "dm/art-gallery/catalog.json"
        cat_items = json.loads(cat_path.read_text(encoding="utf-8")).get("items", [])
        flow = build_dm_flow(cat_items)
        flow_path = ROOT / "dm/art-gallery/dm-flow.json"
        flow_path.write_text(json.dumps(flow, ensure_ascii=False, indent=2), encoding="utf-8")
        total_nodes = sum(len(c["nodes"]) for c in flow["columns"])
        print(f"Wrote {flow_path} with {len(flow['columns'])} columns / {total_nodes} nodes.")
    else:
        main()
