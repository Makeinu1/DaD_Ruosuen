#!/usr/bin/env python3
"""
自由迷宮都市ルオスエン 第一話 オフラインセッション用 DM コンソール ローカルサーバー
- 依存ゼロ（Python 3 標準ライブラリのみ）
- 起動時に分割 MP3（dm/music/*/*.mp3.part*）を .audio-cache/ へ自動結合復元
- 静止画（dm/episode-01/stills/projection/*.webp）およびローカル配置の Three.js OP / BGM を自動検出
"""

from __future__ import annotations

import argparse
import http.server
import json
import mimetypes
import os
import re
import socketserver
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse

CONSOLE_DIR = Path(__file__).resolve().parent
EP01_DIR = CONSOLE_DIR.parent
DM_DIR = EP01_DIR.parent
STILLS_DIR = EP01_DIR / "stills" / "projection"
MUSIC_DIR = DM_DIR / "music"
CACHE_DIR = CONSOLE_DIR / ".audio-cache"
LOCAL_ASSETS_DIR = CONSOLE_DIR / "local-assets"
LOCAL_OP3D_DIR = LOCAL_ASSETS_DIR / "op-3d"
LOCAL_OPENING_DIR = LOCAL_ASSETS_DIR / "opening"
LOCAL_KESHIN2D_DIR = LOCAL_ASSETS_DIR / "keshin2d"
# ベルとタッカーの動く立ち絵（main の tools/portrait-motion-lab/keshin2d）。同じ出どころで出し、親ページから表情を直接切り替える。
REPO_KESHIN2D_DIR = DM_DIR.parent / "tools" / "portrait-motion-lab" / "keshin2d"

SPLIT_BGM_SPECS = {
    "city_secrets": (
        MUSIC_DIR / "the-citys-little-secrets" / "audio",
        "city_secrets_R12_96s.mp3.part*",
        "city_secrets_R12_96s.mp3",
    ),
    "quiet_road": (
        MUSIC_DIR / "the-quiet-road" / "audio",
        "A_upright_4min.mp3.part*",
        "A_upright_4min.mp3",
    ),
}

BGM_FILES: dict[str, Path] = {}


def restore_split_audio() -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    for track_id, (src_dir, pattern, out_name) in SPLIT_BGM_SPECS.items():
        out_path = CACHE_DIR / out_name
        parts = sorted(src_dir.glob(pattern))
        if not parts:
            continue
        expected_size = sum(p.stat().st_size for p in parts)
        if not out_path.exists() or out_path.stat().st_size != expected_size:
            with out_path.open("wb") as wf:
                for p in parts:
                    wf.write(p.read_bytes())
            print(f"[audio] 復元完了: {track_id} -> {out_path.name} ({expected_size:,} bytes)")
        BGM_FILES[track_id] = out_path

    # Local overrides: local-assets/bgm/<track id>.<ext> (e.g. m06.mp3, main_theme.mp3, quiet_road.mp3)
    # replace that slot. Only the exact file name selects a slot, so trial tracks can sit side by side.
    bgm_local = LOCAL_ASSETS_DIR / "bgm"
    exts = (".mp3", ".m4a", ".ogg", ".wav")
    if bgm_local.exists():
        for path in sorted(bgm_local.iterdir()):
            if path.suffix.lower() in exts:
                BGM_FILES[path.stem] = path
                print(f"[audio] ローカル検出: {path.stem} -> {path.name}")

    # Legacy location for the Python-made M06 original.
    m06_dir = MUSIC_DIR / "m06-moles-bed"
    if "m06" not in BGM_FILES and m06_dir.exists():
        found = sorted(p for p in m06_dir.iterdir() if p.suffix.lower() in exts)
        if found:
            BGM_FILES["m06"] = found[0]
            print(f"[audio] ローカル検出: m06 -> {found[0]}")


def scan_assets() -> dict:
    stills = {}
    if STILLS_DIR.exists():
        for p in sorted(STILLS_DIR.glob("*.webp")):
            stills[p.name] = f"/media/stills/{p.name}"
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
    return {
        "stills": stills,
        "bgm": bgm,
        "op3dLocalAvailable": op3d_ready,
        "op3dUrl": "/media/op-3d/index.html" if op3d_ready else "/threejs-op-demo.html",
        "openingStageUrl": "/opening-stage.html",
        "openingAssets": opening_assets,
        "keshin2d": {
            "available": k2d_ready and bool(k2d_tucker or k2d_bell),
            "baseUrl": "/media/keshin2d" if k2d_ready else "",
            "tuckerModel": k2d_tucker,
            "bellModel": k2d_bell,
        },
    }


class ConsoleHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        # Keep terminal clean unless error
        if args and str(args[1]).startswith(("4", "5")):
            super().log_message(format, *args)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _serve_file(self, file_path: Path) -> None:
        if not file_path.exists() or not file_path.is_file():
            self.send_error(404, "Not Found")
            return
        ctype, _ = mimetypes.guess_type(str(file_path))
        if file_path.suffix == ".webp":
            ctype = "image/webp"
        elif file_path.suffix == ".mp3":
            ctype = "audio/mpeg"
        elif file_path.suffix == ".m4a":
            ctype = "audio/mp4"
        elif not ctype:
            ctype = "application/octet-stream"

        size = file_path.stat().st_size
        range_hdr = self.headers.get("Range")
        if range_hdr and range_hdr.startswith("bytes="):
            m = re.match(r"bytes=(\d*)-(\d*)", range_hdr)
            if m:
                start = int(m.group(1)) if m.group(1) else 0
                end = int(m.group(2)) if m.group(2) else size - 1
                end = min(end, size - 1)
                if start <= end < size:
                    length = end - start + 1
                    self.send_response(206)
                    self.send_header("Content-Type", ctype)
                    self.send_header("Accept-Ranges", "bytes")
                    self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                    self.send_header("Content-Length", str(length))
                    self.end_headers()
                    with file_path.open("rb") as f:
                        f.seek(start)
                        self.wfile.write(f.read(length))
                    return

        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(size))
        self.end_headers()
        with file_path.open("rb") as f:
            self.wfile.write(f.read())

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        req_path = unquote(parsed.path)

        if req_path in ("/", "/index.html"):
            self._serve_file(CONSOLE_DIR / "dm.html")
            return

        if req_path == "/api/assets":
            payload = json.dumps(scan_assets(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        if req_path.startswith("/media/stills/"):
            rel = Path(req_path.removeprefix("/media/stills/")).name
            self._serve_file(STILLS_DIR / rel)
            return

        if req_path.startswith("/media/bgm/"):
            track_id = req_path.removeprefix("/media/bgm/").strip("/")
            fp = BGM_FILES.get(track_id)
            if fp:
                self._serve_file(fp)
            else:
                self.send_error(404, "BGM track not found")
            return

        if req_path.startswith("/media/opening/"):
            rel = req_path.removeprefix("/media/opening/")
            target = (LOCAL_OPENING_DIR / rel).resolve()
            if str(target).startswith(str(LOCAL_OPENING_DIR.resolve())):
                self._serve_file(target)
            else:
                self.send_error(403, "Forbidden")
            return

        if req_path.startswith("/media/op-3d/"):
            rel = req_path.removeprefix("/media/op-3d/")
            target = (LOCAL_OP3D_DIR / rel).resolve()
            if str(target).startswith(str(LOCAL_OP3D_DIR.resolve())):
                self._serve_file(target)
            else:
                self.send_error(403, "Forbidden")
            return

        if req_path.startswith("/k2d/"):
            rel = req_path.removeprefix("/k2d/")
            target = (REPO_KESHIN2D_DIR / rel).resolve()
            if str(target).startswith(str(REPO_KESHIN2D_DIR.resolve())) and target.is_file():
                self._serve_file(target)
            else:
                self.send_error(404, "Not Found")
            return

        if req_path.startswith("/media/keshin2d/"):
            rel = req_path.removeprefix("/media/keshin2d/")
            target = (LOCAL_KESHIN2D_DIR / rel).resolve()
            if str(target).startswith(str(LOCAL_KESHIN2D_DIR.resolve())):
                self._serve_file(target)
            else:
                self.send_error(403, "Forbidden")
            return

        # Static files under session-console/
        rel_static = req_path.lstrip("/")
        target = (CONSOLE_DIR / rel_static).resolve()
        if str(target).startswith(str(CONSOLE_DIR.resolve())) and target.is_file():
            self._serve_file(target)
            return

        self.send_error(404, "Not Found")


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main() -> None:
    parser = argparse.ArgumentParser(description="ルオスエン第一話 DMコンソール ローカルサーバー")
    parser.add_argument("--host", default="127.0.0.1", help="バインドホスト (既定: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8765, help="ポート番号 (既定: 8765)")
    args = parser.parse_args()

    restore_split_audio()
    assets = scan_assets()
    print("=" * 60)
    print(f" ルオスエン第一話 DMコンソール 起動完了")
    print(f" DM画面        : http://{args.host}:{args.port}/dm.html")
    print(f" プロジェクター: http://{args.host}:{args.port}/projector.html")
    print(f" 静止画検出    : {len(assets['stills'])} 枚")
    print(f" BGM検出       : {', '.join(assets['bgm'].keys()) or 'なし'}")
    print(f" Three.js OP   : {'ローカル本番' if assets['op3dLocalAvailable'] else '同梱テスト演出'}")
    print(" 終了するには Ctrl+C を押してください")
    print("=" * 60)

    with ReusableTCPServer((args.host, args.port), ConsoleHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n停止しました。")


if __name__ == "__main__":
    main()
