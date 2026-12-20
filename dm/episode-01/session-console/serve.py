#!/usr/bin/env python3
"""
自由迷宮都市ルオスエン 第一話 オフラインセッション用 DM コンソール ローカルサーバー
- 依存ゼロ（Python 3 標準ライブラリのみ）
- 起動時に卓用6曲の SHA-256 を照合
- 静止画（dm/episode-01/stills/projection/*.webp）およびローカル配置の Three.js OP / BGM を自動検出
"""

from __future__ import annotations

import argparse
import hashlib
import http.server
import json
import mimetypes
import os
import re
import socket
import socketserver
import sys
import threading
import webbrowser
from pathlib import Path
from urllib.parse import unquote, urlparse

CONSOLE_DIR = Path(__file__).resolve().parent
EP01_DIR = CONSOLE_DIR.parent
DM_DIR = EP01_DIR.parent
REGIONAL_VIEW = DM_DIR.parent / "notes" / "maps" / "ruosuen-regional-map-20261220-v3-clean.webp"
TOWN_MAP = DM_DIR.parent / "notes" / "maps" / "ruosuen-episode01-player-town-map.webp"
STILLS_DIR = EP01_DIR / "stills" / "projection"
HD_PIXEL_DIR = EP01_DIR / "stills" / "hd-pixel-b"
HD_PIXEL_A2_DIR = EP01_DIR / "stills" / "hd-pixel-a2"
HD_PIXEL_STILLS = {
    "E01-ST-030-r01.webp": HD_PIXEL_A2_DIR / "030.webp",
    "E01-ST-029-r01.webp": HD_PIXEL_A2_DIR / "029.webp",
    "E01-ST-016-r01.webp": HD_PIXEL_A2_DIR / "016.webp",
    "E01-ST-001-r01.webp": HD_PIXEL_A2_DIR / "001.webp",
    "E01-ST-002-r01.webp": HD_PIXEL_A2_DIR / "002.webp",
    "E01-ST-003-r01.webp": HD_PIXEL_A2_DIR / "003.webp",
    "E01-ST-004-r01.webp": HD_PIXEL_A2_DIR / "004.webp",
    "E01-ST-005-r01.webp": HD_PIXEL_A2_DIR / "005.webp",
    "E01-ST-006-r01.webp": HD_PIXEL_A2_DIR / "006.webp",
    "E01-ST-007v-r01.webp": HD_PIXEL_A2_DIR / "007.webp",
    "E01-ST-008-r01.webp": HD_PIXEL_A2_DIR / "008.webp",
    "E01-ST-009v-r01.webp": HD_PIXEL_A2_DIR / "009v.webp",
    "E01-ST-010-r01.webp": HD_PIXEL_A2_DIR / "010.webp",
    "E01-ST-011-r01.webp": HD_PIXEL_A2_DIR / "011.webp",
    "E01-ST-012-r01.webp": HD_PIXEL_A2_DIR / "012.webp",
    "E01-ST-013-r01.webp": HD_PIXEL_A2_DIR / "013.webp",
    "E01-ST-015-r01.webp": HD_PIXEL_A2_DIR / "015.webp",
    "E01-ST-017-r01.webp": HD_PIXEL_A2_DIR / "017.webp",
    "E01-ST-019-r01.webp": HD_PIXEL_A2_DIR / "019.webp",
    "E01-ST-021-r01.webp": HD_PIXEL_A2_DIR / "021.webp",
    "E01-ST-023-r01.webp": HD_PIXEL_A2_DIR / "023.webp",
    "E01-ST-024-draft.webp": HD_PIXEL_A2_DIR / "024.webp",
    "E01-ST-027-r01.webp": HD_PIXEL_A2_DIR / "027.webp",
    "E01-ST-028-r01.webp": HD_PIXEL_A2_DIR / "028.webp",
}
HD_PIXEL_REQUIRED_ASSETS = (
    "002.webp",
    "002/wind_hearth_fire_W_low.webp",
    "002/wind_hearth_fire_M.webp",
    "002/wind_hearth_fire_W_mid.webp",
    "002/wind_hearth_fire_W_peak.webp",
    "002/official_tuckerT0.webp",
    "002/official_tuckerT1.webp",
    "002/official_tuckerT2.webp",
    "002/official_tuckerT3.webp",
    "002/official_tuckerT5.webp",
    *(f"002/slip_erase_{i}.webp" for i in (2, 3, 4, 5, 6, 8)),
    *(f"002/{a}_f{f}.webp" for a in ("dragonborn", "elf_woman", "bearded_man") for f in range(1, 6)),
)
# Only individual DM-triggered lines. Never serve the combined master or voice anchors.
VOICE_DIR = EP01_DIR / "opening-voice"
VOICES = {
    key: VOICE_DIR / f"cue{key}_{actor}.mp3"
    for key, actor in [("01","narration"),("06","tucker"),("07","bell"),("08","tucker"),
                       ("09","bell"),("10","tucker"),("10b","bell")]
}


# The score contains no URLs other than IDs in this fixed list. No preview, anchor,
# alternate take or legacy master is reachable via the new audio endpoint.
VER4_ORDER = "01 02 03 04 05 06 T1 T2 B1 T3 B2 T4 B3 T5 B4 T6 T7 B5 T8".split()
VER4_EXPECTED_AUDIO = len([k for k in VER4_ORDER if k != "T3"])
VER4_FILES: dict[str, Path] = {}
VER4_ISSUES: list[str] = []
TOWER_SPECIMEN = EP01_DIR / "ending/production/flower/v09/FL01_v09_bloom.png"
LAKE_BLOOM_MASK = EP01_DIR / "stills/approved-lake/E01-ST-013-change-mask.png"


def inspect_ver4() -> tuple[list[dict], dict[str, Path], list[str]]:
    root = VOICE_DIR / "ver4"
    manifest_path = root / "ver4_tts_inputs.json"
    issues: list[str] = []
    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        by_id = {c["design_id"]: c for c in data["cues"]}
    except (OSError, KeyError, ValueError, TypeError) as exc:
        issues.append(f"Ver.4 台帳を読めません ({manifest_path.name}): {exc}")
        return [], {}, issues

    score: list[dict] = []
    paths: dict[str, Path] = {}
    for key in VER4_ORDER:
        design = "OP-" + key
        if key == "T3":
            score.append(dict(id=design, actor="", speaker="", text="", src=None))
            continue
        actor = {"B": "bell", "T": "tucker"}.get(key[0], "narrator")
        name = "n" + key if key.isnumeric() else key.lower()
        filename = f"ver4_{name}_{actor}"
        cue = by_id.get(design)
        if not cue:
            issues.append(f"{design}: 台帳エントリが欠損しています")
            continue
        if cue.get("id") != filename or cue.get("speaker") != actor:
            issues.append(f"{design}: 話者またはID定義が一致しません ({cue.get('id')}/{cue.get('speaker')})")
            continue
        path = root / (filename + ".mp3")
        src = None
        if not path.is_file():
            issues.append(f"{design}: 音声ファイル未配置 ({filename}.mp3)")
        else:
            actual_sha = hashlib.sha256(path.read_bytes()).hexdigest()
            if actual_sha != cue.get("mp3_sha256"):
                issues.append(f"{design}: SHA-256不一致 ({filename}.mp3)")
            else:
                paths["ver4/" + design] = path
                src = "/media/voice/ver4/" + design
        score.append(dict(id=design, actor=actor, speaker=cue["speaker_jp"],
                          text=cue["canon_script"], src=src))
    return score, paths, issues


def read_ver4():
    score, paths, issues = inspect_ver4()
    VER4_FILES.clear()
    VER4_FILES.update(paths)
    VER4_ISSUES.clear()
    VER4_ISSUES.extend(issues)
    for msg in issues:
        print(f"[WARN] Ver.4: {msg}", file=sys.stderr)
    return score


VER4 = read_ver4()

MUSIC_DIR = DM_DIR / "music"
CACHE_DIR = CONSOLE_DIR / ".audio-cache"
LOCAL_ASSETS_DIR = CONSOLE_DIR / "local-assets"
LOCAL_OP3D_DIR = LOCAL_ASSETS_DIR / "op-3d"
LOCAL_OPENING_DIR = LOCAL_ASSETS_DIR / "opening"
LOCAL_KESHIN2D_DIR = LOCAL_ASSETS_DIR / "keshin2d"
LOCAL_FILM_DIR = LOCAL_ASSETS_DIR / "film"
A10_FILM = EP01_DIR / "ending" / "current" / "Ruosuen-E01-A10-1080p-screening.mp4"
# ベルとタッカーの動く立ち絵（main の tools/portrait-motion-lab/keshin2d）。同じ出どころで出し、親ページから表情を直接切り替える。
REPO_KESHIN2D_DIR = DM_DIR.parent / "tools" / "portrait-motion-lab" / "keshin2d"

MIX_DIR = MUSIC_DIR / "table-mix"
STEMS_MANIFEST = MIX_DIR / "stems-manifest.json"
STEM_NAMES = ("s1_pad", "s2_pulse", "s3_melody", "s4_tension")
LIVING = EP01_DIR / "stills/living"
SCREENING = LIVING / "screening"
BGM_FILES: dict[str, Path] = {}
BGM_LOOPS = {}
BGM_STEM_FILES: dict[str, Path] = {}
BGM_STEMS: dict[str, dict] = {}


def loop_points(info):
    rate = info["sampleRate"]
    a, b = info["loopStartFrame"], info["loopEndFrame"]
    if rate != 48000 or not (0 <= a < b <= rate * info["seconds"]):
        raise ValueError("invalid BGM loop range")
    return {"start": a / rate, "end": b / rate}


def inspect_stems(mix_data: dict | None = None) -> tuple[dict[str, Path], dict[str, dict], list[str], int]:
    files: dict[str, Path] = {}
    meta: dict[str, dict] = {}
    issues: list[str] = []
    if not STEMS_MANIFEST.is_file():
        return files, meta, [], 0
    try:
        if mix_data is None:
            mix_data = json.loads((MIX_DIR / "mix.json").read_text(encoding="utf-8"))
        manifest = json.loads(STEMS_MANIFEST.read_text(encoding="utf-8"))
        tracks = manifest.get("tracks", {})
    except (OSError, ValueError, TypeError) as exc:
        return files, meta, [f"4ステム台帳を読めません (stems-manifest.json): {exc}"], 0

    expected = len(tracks) * len(STEM_NAMES)
    for track_id, tinfo in tracks.items():
        track_issues: list[str] = []
        mix_info = mix_data.get(track_id)
        if not mix_info or tinfo.get("sourceMasterSha256") != mix_info.get("sha256"):
            track_issues.append(f"BGMステム {track_id}: mix.json のマスター SHA-256 と不一致")
        try:
            rate = int(tinfo["sampleRate"])
            ls = int(tinfo["loopStartFrame"])
            le = int(tinfo["loopEndFrame"])
            bar_dur = float(tinfo["barDurationSec"])
            if rate != 48000 or not (0 <= ls < le) or bar_dur <= 0:
                raise ValueError("invalid stem timing")
        except (KeyError, ValueError, TypeError):
            track_issues.append(f"BGMステム {track_id}: ループ・小節メタデータ不正")
            issues.extend(track_issues)
            continue

        track_files: dict[str, Path] = {}
        stems_spec = tinfo.get("stems", {})
        for sname in STEM_NAMES:
            sinfo = stems_spec.get(sname)
            if not sinfo or "file" not in sinfo or "sha256" not in sinfo:
                track_issues.append(f"BGMステム {track_id}/{sname}: 台帳エントリ欠損")
                continue
            fp = (MIX_DIR / sinfo["file"]).resolve()
            if not fp.is_relative_to(MIX_DIR.resolve()) or not fp.is_file():
                track_issues.append(f"BGMステム {track_id}/{sname}: 未配置 ({sinfo['file']})")
                continue
            if hashlib.sha256(fp.read_bytes()).hexdigest() != sinfo["sha256"]:
                track_issues.append(f"BGMステム {track_id}/{sname}: SHA-256不一致")
                continue
            track_files[f"{track_id}/{sname}.mp3"] = fp

        if track_issues:
            issues.extend(track_issues)
            continue
        files.update(track_files)
        meta[track_id] = {
            "sampleRate": tinfo["sampleRate"],
            "loopStartFrame": tinfo["loopStartFrame"],
            "loopEndFrame": tinfo["loopEndFrame"],
            "bpm": tinfo["bpm"],
            "beatsPerBar": tinfo["beatsPerBar"],
            "barsInLoop": tinfo["barsInLoop"],
            "barDurationSec": tinfo["barDurationSec"],
            "barOffsetSec": tinfo.get("barOffsetSec", 0),
            "stems": {
                sname: f"/media/bgm-stems/{track_id}/{sname}.mp3"
                for sname in STEM_NAMES
            },
        }
    return files, meta, issues, expected


def load_music() -> None:
    BGM_FILES.clear()
    BGM_LOOPS.clear()
    BGM_STEM_FILES.clear()
    BGM_STEMS.clear()
    mix_data = json.loads((MIX_DIR / "mix.json").read_text(encoding="utf-8"))
    for name, info in mix_data.items():
        path = MIX_DIR / (name + ".mp3")
        if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == info["sha256"]:
            if "loopStartFrame" in info:
                BGM_LOOPS[name] = loop_points(info)
            BGM_FILES[name] = path
        else:
            print("音源が未配置または破損", name)
    stem_files, stem_meta, stem_issues, _ = inspect_stems(mix_data)
    BGM_STEM_FILES.update(stem_files)
    BGM_STEMS.update(stem_meta)
    for msg in stem_issues:
        print(f"[WARN] {msg}", file=sys.stderr)


def stills_library() -> dict[str, Path]:
    files: dict[str, Path] = {}
    if STILLS_DIR.exists():
        for p in sorted(STILLS_DIR.glob("*.webp")):
            files[p.name] = p
    for name, path in HD_PIXEL_STILLS.items():
        if path.is_file():
            files[name] = path
    return files


def painting_library():
    data = json.loads((LIVING/"manifest.json").read_text())
    # The old cave and 027 entries are grouped under "cave" and "new".
    # Their replacement layers come from screening/art below.
    files = {Path(i['file']).stem: DM_DIR.parent/i['file'] for i in data['items']
             if i['scene'] not in ('017','027','007v','008','009v','012v','cave')
             and not Path(i['file']).stem.startswith('027_')}
    for i in json.loads((SCREENING/'art/manifest.json').read_text()):
        files[i["id"]] = SCREENING/'art'/(i["id"]+'.webp')
    files['017_reference'] = DM_DIR/'npcs/raul/raul-reference-20261130.webp'
    files['024_M'] = STILLS_DIR / 'E01-ST-024-draft.webp'
    return files


PAINTINGS = painting_library()


def live_module():
    urls = {k:'/paint/'+k+'.webp' for k in PAINTINGS}
    code = "const images=" + json.dumps(urls) + ";\n"
    for name in ['paint.js','hoist.js','living.js','moss.js','stage.js']:
        code += (SCREENING/name).read_text() + "\n"
    return (code+(CONSOLE_DIR/'assets/live-stage.js').read_text()).encode()


def a10_film_path() -> Path | None:
    for candidate in (
        LOCAL_FILM_DIR / "Ruosuen-E01-A10-1080p-screening.mp4",
        LOCAL_FILM_DIR / "a10.mp4",
        A10_FILM,
    ):
        if candidate.is_file():
            return candidate
    return None


def scan_assets() -> dict:
    stills = {name: f"/media/stills/{name}" for name in sorted(stills_library())}
    thumbs_dir = CONSOLE_DIR / "assets" / "thumbs"
    thumbs = {
        name: f"/assets/thumbs/{name}"
        for name in stills
        if (thumbs_dir / name).is_file()
    }
    bgm = {k: f"/media/bgm/{k}" for k, v in BGM_FILES.items() if v.exists()}
    op3d_ready = (LOCAL_OP3D_DIR / "index.html").exists()
    def pick_opening(stem: str, fallback: str) -> str:
        if LOCAL_OPENING_DIR.exists():
            for ext in (".webp", ".png", ".jpg", ".jpeg"):
                cand = LOCAL_OPENING_DIR / f"{stem}{ext}"
                if cand.exists():
                    return f"/media/opening/{cand.name}"
        return fallback

    opening_assets = {
        "regionalBg": "/media/opening/regional.webp" if REGIONAL_VIEW.is_file() else None,
        "titleBg": pick_opening("OP-00", "/media/stills/E01-ST-001-r01.webp"),
        "innBg": pick_opening("OP-INN", "/media/stills/E01-ST-002-r01.webp"),
        "tuckerStand": pick_opening("tucker_stand", "/assets/op-sprites/tucker_stand.webp"),
        "tuckerBack": pick_opening("tucker_back", "/assets/op-sprites/tucker_back.webp"),
        "bellRush": pick_opening("bell_rush", "/assets/op-sprites/bell_rush.webp"),
    }
    k2d_ready = (LOCAL_KESHIN2D_DIR / "index.html").exists()
    k2d_models_dir = LOCAL_KESHIN2D_DIR / "models"
    k2d_tucker = "ruosuen_tucker" if (k2d_models_dir / "ruosuen_tucker" / "model.json").exists() else ""
    k2d_bell = "ruosuen_bell" if (k2d_models_dir / "ruosuen_bell" / "model.json").exists() else ""
    film = a10_film_path()
    return {
        "stills": stills,
        "thumbs": thumbs,
        "townMapUrl": "/media/maps/west-plaza.webp" if TOWN_MAP.is_file() else None,
        "townMapThumbUrl": "/assets/thumbs/town-map.webp" if (thumbs_dir / "town-map.webp").is_file() else None,
        "regionalThumbUrl": "/assets/thumbs/regional.webp" if (thumbs_dir / "regional.webp").is_file() else None,
        "bgm": bgm,
        "bgmLoops": BGM_LOOPS,
        "bgmStems": BGM_STEMS,
        "op3dLocalAvailable": op3d_ready,
        "op3dUrl": "/media/op-3d/index.html" if op3d_ready else "/threejs-op-demo.html",
        "openingStageUrl": "/opening-stage.html",
        "openingAssets": opening_assets,
        "ver4": VER4,
        "ver4Issues": list(VER4_ISSUES),
        "voices": {k: f"/media/voice/{k}" for k, path in VOICES.items() if path.is_file()},
        "a10Film": {
            "available": film is not None,
            "url": "/media/film/a10.mp4" if film is not None else None,
            "bytes": film.stat().st_size if film is not None else 0,
            "durationSec": 81.25,
            "file": film.name if film is not None else None,
        },
        "keshin2d": {
            "available": k2d_ready and bool(k2d_tucker or k2d_bell),
            "baseUrl": "/media/keshin2d" if k2d_ready else "",
            "tuckerModel": k2d_tucker,
            "bellModel": k2d_bell,
        },
    }



def check_health() -> dict:
    # 1) Ver.4 18 MP3 SHA-256 check
    _, ver4_paths, ver4_issues = inspect_ver4()
    ver4_ready = len(ver4_paths)
    ver4_ok = ver4_ready == VER4_EXPECTED_AUDIO and not ver4_issues

    # 2) BGM 6 tracks SHA-256 check
    bgm_issues: list[str] = []
    bgm_ready = 0
    bgm_expected = 0
    mix_manifest = MIX_DIR / "mix.json"
    try:
        mix_data = json.loads(mix_manifest.read_text(encoding="utf-8"))
        bgm_expected = len(mix_data)
        for name, info in mix_data.items():
            path = MIX_DIR / f"{name}.mp3"
            if not path.is_file():
                bgm_issues.append(f"BGM {name}: 未配置 ({path.name})")
            elif hashlib.sha256(path.read_bytes()).hexdigest() != info.get("sha256"):
                bgm_issues.append(f"BGM {name}: SHA-256不一致 ({path.name})")
            else:
                bgm_ready += 1
    except (OSError, ValueError, TypeError) as exc:
        bgm_issues.append(f"BGM 台帳を読めません (mix.json): {exc}")
    bgm_ok = bgm_expected > 0 and bgm_ready == bgm_expected and not bgm_issues

    # 2b) Dynamic 4-stem assets SHA-256 check
    stem_files, _, stem_issues, stem_expected = inspect_stems()
    stem_ready = len(stem_files)
    stems_ok = (stem_expected == 0) or (stem_ready == stem_expected and not stem_issues)

    # 3) Projection stills check
    stills_issues: list[str] = []
    available_stills = stills_library()
    required_stills: set[str] = set()
    data_json = CONSOLE_DIR / "data" / "episode01-data.json"
    try:
        data_obj = json.loads(data_json.read_text(encoding="utf-8"))
        for item in (data_obj.get("mediaItems") or []):
            fname = item.get("file")
            if fname:
                required_stills.add(fname)
                if fname not in available_stills:
                    stills_issues.append(f"静止画 {item.get('id', fname)}: 未配置 ({fname})")
    except (OSError, ValueError, TypeError) as exc:
        stills_issues.append(f"episode01-data.json を読めません: {exc}")
    stills_expected = len(required_stills)
    stills_ready = sum(1 for f in required_stills if f in available_stills)
    stills_ok = stills_expected > 0 and stills_ready == stills_expected and not stills_issues

    # 4) Tower bloom specimen check
    specimen_ok = TOWER_SPECIMEN.is_file()
    specimen_issues = [] if specimen_ok else [f"塔の標本が未配置 ({TOWER_SPECIMEN.name})"]

    # 5) Optional local A10 screening film (informational; VLC fallback handles absence)
    film = a10_film_path()

    all_issues = [*ver4_issues, *bgm_issues, *stem_issues, *stills_issues, *specimen_issues]
    return {
        "ok": ver4_ok and bgm_ok and stems_ok and stills_ok and specimen_ok,
        "ver4": {
            "ok": ver4_ok,
            "ready": ver4_ready,
            "expected": VER4_EXPECTED_AUDIO,
            "issues": ver4_issues,
        },
        "bgm": {
            "ok": bgm_ok,
            "ready": bgm_ready,
            "expected": bgm_expected,
            "issues": bgm_issues,
        },
        "bgmStems": {
            "ok": stems_ok,
            "ready": stem_ready,
            "expected": stem_expected,
            "issues": stem_issues,
        },
        "stills": {
            "ok": stills_ok,
            "ready": stills_ready,
            "expected": stills_expected,
            "total": len(available_stills),
            "issues": stills_issues,
        },
        "specimen": {
            "ok": specimen_ok,
            "issues": specimen_issues,
        },
        "a10Film": {
            "available": film is not None,
            "bytes": film.stat().st_size if film is not None else 0,
            "file": film.name if film is not None else None,
        },
        "issues": all_issues,
    }


CACHEABLE_ASSET_SUFFIXES = frozenset({
    ".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg",
    ".mp3", ".flac", ".wav", ".m4a", ".ogg", ".mp4", ".webm",
    ".woff2", ".woff", ".ttf", ".js", ".css",
})


class ConsoleHandler(http.server.SimpleHTTPRequestHandler):
    _cache_control_sent: bool = False

    def log_message(self, format: str, *args) -> None:
        # Keep terminal clean unless error
        if args and str(args[1]).startswith(("4", "5")):
            super().log_message(format, *args)

    def send_response(self, code: int, message: str | None = None) -> None:
        self._cache_control_sent = False
        super().send_response(code, message)

    def send_header(self, keyword: str, value: str) -> None:
        if keyword.lower() == "cache-control":
            self._cache_control_sent = True
        super().send_header(keyword, value)

    def end_headers(self) -> None:
        if not self._cache_control_sent:
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _serve_file(self, file_path: Path, head_only: bool = False) -> None:
        if not file_path.exists() or not file_path.is_file():
            self.send_error(404, "Not Found")
            return
        ctype, _ = mimetypes.guess_type(str(file_path))
        if file_path.suffix == ".js":
            ctype = "text/javascript; charset=utf-8"
        elif file_path.suffix == ".webp":
            ctype = "image/webp"
        elif file_path.suffix == ".mp3":
            ctype = "audio/mpeg"
        elif file_path.suffix == ".flac":
            ctype = "audio/flac"
        elif file_path.suffix == ".m4a":
            ctype = "audio/mp4"
        elif file_path.suffix == ".mp4":
            ctype = "video/mp4"
        elif file_path.suffix == ".webm":
            ctype = "video/webm"
        elif not ctype:
            ctype = "application/octet-stream"

        st = file_path.stat()
        size = st.st_size
        suffix = file_path.suffix.lower()
        cacheable = suffix in CACHEABLE_ASSET_SUFFIXES
        etag = f'"{st.st_mtime_ns:x}-{size:x}"' if cacheable else None
        range_hdr = self.headers.get("Range")
        if cacheable and not range_hdr:
            inm = (self.headers.get("If-None-Match") or "").strip()
            if inm and (inm == etag or inm == "*"):
                self.send_response(304)
                self.send_header("ETag", etag)
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                return
        start = 0
        end = size - 1
        status = 200
        if range_hdr:
            m = re.fullmatch(r"bytes=(\d*)-(\d*)", range_hdr.strip())
            if not m or (not m.group(1) and not m.group(2)) or size == 0:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if m.group(1):
                start = int(m.group(1))
                end = int(m.group(2)) if m.group(2) else size - 1
            else:
                suffix = int(m.group(2))
                if suffix <= 0:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                start = max(0, size - suffix)
                end = size - 1
            if start >= size or start > end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            end = min(end, size - 1)
            status = 206

        length = max(0, end - start + 1) if size else 0
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        if etag:
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(length))
        self.end_headers()
        if head_only or length == 0:
            return
        try:
            with file_path.open("rb") as f:
                f.seek(start)
                remaining = length
                while remaining > 0:
                    chunk = f.read(min(65536, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_HEAD(self) -> None:
        self._handle_request(head_only=True)

    def do_GET(self) -> None:
        self._handle_request(head_only=False)

    def _handle_request(self, head_only: bool = False) -> None:
        parsed = urlparse(self.path)
        req_path = unquote(parsed.path)

        if req_path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        if req_path == "/paint.js":
            data = live_module()
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            if not head_only:
                self.wfile.write(data)
            return
        if req_path.startswith("/paint/"):
            path = PAINTINGS.get(Path(req_path).stem)
            if path:
                self._serve_file(path, head_only=head_only)
            else:
                self.send_error(404)
            return
        if req_path in ("/", "/index.html"):
            self._serve_file(CONSOLE_DIR / "dm.html", head_only=head_only)
            return

        if req_path == "/api/assets":
            payload = json.dumps(scan_assets(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if not head_only:
                self.wfile.write(payload)
            return

        if req_path == "/api/health":
            payload = json.dumps(check_health(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if not head_only:
                self.wfile.write(payload)
            return

        if req_path == "/media/film/a10.mp4":
            film = a10_film_path()
            if film:
                self._serve_file(film, head_only=head_only)
            else:
                self.send_error(404, "A10 film not found")
            return

        if req_path.startswith("/media/stills/"):
            rel = Path(req_path.removeprefix("/media/stills/")).name
            target = stills_library().get(rel)
            if target:
                self._serve_file(target, head_only=head_only)
            else:
                self.send_error(404, "Not Found")
            return

        if req_path.startswith("/hd-pixel/"):
            rel = req_path.removeprefix("/hd-pixel/")
            target = (HD_PIXEL_DIR / rel).resolve()
            if target.is_relative_to(HD_PIXEL_DIR.resolve()) and target.is_file():
                self._serve_file(target, head_only=head_only)
            else:
                self.send_error(404, "Not Found")
            return

        if req_path == "/media/tower-specimen/bloom.png":
            specimen = TOWER_SPECIMEN
            if specimen.is_file():
                self._serve_file(specimen, head_only=head_only)
            else:
                self.send_error(404, "Specimen not found")
            return

        if req_path == "/media/lake-mask/013.png":
            if LAKE_BLOOM_MASK.is_file():
                self._serve_file(LAKE_BLOOM_MASK)
            else:
                self.send_error(404, "Lake mask not found")
            return

        if req_path.startswith("/media/voice/"):
            key = req_path.removeprefix("/media/voice/")
            fp = VER4_FILES.get(key) or VOICES.get(key)
            if fp and fp.is_file():
                self._serve_file(fp, head_only=head_only)
            else:
                self.send_error(404, "Voice not found")
            return

        if req_path.startswith("/media/bgm-stems/"):
            stem_key = req_path.removeprefix("/media/bgm-stems/").strip("/")
            fp = BGM_STEM_FILES.get(stem_key)
            if fp:
                self._serve_file(fp)
            else:
                self.send_error(404, "BGM stem not found")
            return

        if req_path.startswith("/media/bgm/"):
            track_id = req_path.removeprefix("/media/bgm/").strip("/")
            fp = BGM_FILES.get(track_id)
            if fp:
                self._serve_file(fp, head_only=head_only)
            else:
                self.send_error(404, "BGM track not found")
            return

        if req_path == "/media/maps/west-plaza.webp":
            self._serve_file(TOWN_MAP, head_only=head_only)
            return

        if req_path == "/media/opening/regional.webp":
            self._serve_file(REGIONAL_VIEW, head_only=head_only)
            return

        if req_path.startswith("/media/opening/"):
            rel = req_path.removeprefix("/media/opening/")
            target = (LOCAL_OPENING_DIR / rel).resolve()
            if target.is_relative_to(LOCAL_OPENING_DIR.resolve()):
                self._serve_file(target, head_only=head_only)
            else:
                self.send_error(403, "Forbidden")
            return

        if req_path.startswith("/media/op-3d/"):
            rel = req_path.removeprefix("/media/op-3d/")
            target = (LOCAL_OP3D_DIR / rel).resolve()
            if target.is_relative_to(LOCAL_OP3D_DIR.resolve()):
                self._serve_file(target, head_only=head_only)
            else:
                self.send_error(403, "Forbidden")
            return

        if req_path.startswith("/k2d/"):
            rel = req_path.removeprefix("/k2d/")
            target = (REPO_KESHIN2D_DIR / rel).resolve()
            if target.is_relative_to(REPO_KESHIN2D_DIR.resolve()) and target.is_file():
                self._serve_file(target, head_only=head_only)
            else:
                self.send_error(404, "Not Found")
            return

        if req_path.startswith("/media/keshin2d/"):
            rel = req_path.removeprefix("/media/keshin2d/")
            target = (LOCAL_KESHIN2D_DIR / rel).resolve()
            if target.is_relative_to(LOCAL_KESHIN2D_DIR.resolve()):
                self._serve_file(target, head_only=head_only)
            else:
                self.send_error(403, "Forbidden")
            return

        # Static files under session-console/
        rel_static = req_path.lstrip("/")
        target = (CONSOLE_DIR / rel_static).resolve()
        if target.is_relative_to(CONSOLE_DIR.resolve()) and target.is_file():
            self._serve_file(target, head_only=head_only)
            return

        self.send_error(404, "Not Found")


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = sys.platform != "win32"
    daemon_threads = True

    def server_bind(self) -> None:
        # Prevent two listeners on the same port under Winsock semantics.
        exclusive = getattr(socket, "SO_EXCLUSIVEADDRUSE", None)
        if sys.platform == "win32" and exclusive is not None:
            self.socket.setsockopt(socket.SOL_SOCKET, exclusive, 1)
        super().server_bind()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="ルオスエン第一話 DMコンソール ローカルサーバー")
    parser.add_argument("--host", default="127.0.0.1", help="バインドホスト (既定: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8765, help="ポート番号 (既定: 8765)")
    parser.add_argument("--open", action="store_true", help="起動後に既定ブラウザでDM画面を開く")
    return parser


def main(argv: list[str] | None = None) -> None:
    parser = build_parser()
    args = parser.parse_args(argv)

    if not 0 <= args.port <= 65535:
        parser.error("--port は 0〜65535 を指定してください。")
    try:
        server = ReusableTCPServer((args.host, args.port), ConsoleHandler)
    except OSError as error:
        parser.exit(
            1,
            f"DMコンソールを起動できません（{args.host}:{args.port}）。\n"
            "以前の起動が残っている場合はその端末で停止してから再試行してください。\n"
            f" OS: {error}\n",
        )

    with server as httpd:
        load_music()
        assets = scan_assets()
        _, port = httpd.server_address
        print("=" * 60)
        print(" ルオスエン第一話 DMコンソール 起動完了")
        dm_url = f"http://{args.host}:{port}/dm.html"
        health = check_health()
        print(f" DM画面        : {dm_url}")
        print(f" プロジェクター: http://{args.host}:{port}/projector.html")
        print(f" 静止画検出    : {len(assets['stills'])} 枚")
        print(f" BGM検出       : {', '.join(assets['bgm'].keys()) or 'なし'}")
        print(f" Ver.4音声     : {health['ver4']['ready']}/{health['ver4']['expected']}")
        a10_info = assets.get("a10Film") or {}
        if a10_info.get("available"):
            print(f" A10本編映像   : 直接再生可 ({a10_info['bytes'] / (1024 * 1024):.1f} MB / {a10_info['file']})")
        else:
            print(" A10本編映像   : 未配置（外部VLC予備モード）")
        if not health["ok"]:
            print(f" [WARN] 資産点検に異常あり ({len(health['issues'])} 件)", file=sys.stderr)
        if args.open:
            timer = threading.Timer(0.35, webbrowser.open, args=(dm_url,))
            timer.daemon = True
            timer.start()
        print(f" 追加OP (任意)   : {'ローカル本番' if assets['op3dLocalAvailable'] else '同梱テスト演出'}")
        print(" 終了するには Ctrl+C を押してください")
        print("=" * 60, flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n停止しました。")


if __name__ == "__main__":
    main()
