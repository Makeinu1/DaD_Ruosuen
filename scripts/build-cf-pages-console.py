#!/usr/bin/env python3
"""Build a static Cloudflare Pages bundle for the Episode 1 DM console (ruosuen-opening).

Reuses dm/episode-01/session-console/serve.py directly so the bundled routes,
verified BGM/Ver.4 audio, 31 projection stills, living paintings, and keshin2d
models match the local console server 1-to-1. Only git-tracked files are copied.
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONSOLE = ROOT / "dm/episode-01/session-console"
MAX_BYTES = 25 * 1024 * 1024
MAX_FILES = 20000

HEADERS = """/*
  X-Robots-Tag: noindex, nofollow, noarchive
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer

/api/*
  Content-Type: application/json; charset=utf-8
  Cache-Control: no-store

/media/bgm/*
  Content-Type: audio/mpeg
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/media/bgm-stems/*
  Content-Type: audio/mpeg
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/media/voice/*
  Content-Type: audio/mpeg
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/media/stills/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/assets/*
  Cache-Control: no-cache

/assets/thumbs/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/assets/portraits/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/assets/k2d-stills/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/assets/op-sprites/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/assets/fonts/*
  Cache-Control: public, max-age=604800, immutable

/*.html
  Cache-Control: no-cache
"""


def git(*args: str) -> bytes:
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def build(dist: Path) -> None:
    tracked = {ROOT / p.decode("utf-8") for p in git("ls-files", "-z").split(b"\0") if p}
    commit = git("rev-parse", "HEAD").decode("utf-8").strip()

    spec = importlib.util.spec_from_file_location("console_serve", CONSOLE / "serve.py")
    assert spec and spec.loader
    serve = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(serve)

    # Never package optional local-only assets, 64MB local film, or private PC files.
    serve.LOCAL_OPENING_DIR = ROOT / ".no-local-opening"
    serve.LOCAL_OP3D_DIR = ROOT / ".no-local-op3d"
    serve.LOCAL_KESHIN2D_DIR = ROOT / ".no-local-keshin2d"
    serve.LOCAL_FILM_DIR = ROOT / ".no-local-film"
    serve.A10_FILM = ROOT / ".no-local-a10"
    serve.load_music()
    assets = serve.scan_assets()

    if len(assets["stills"]) != 31:
        raise RuntimeError(f"Expected 31 projection stills, got {len(assets['stills'])}")
    if len(assets["bgm"]) != 6 or len(serve.VER4_FILES) != 18:
        raise RuntimeError(f"Expected 6 verified BGM tracks and 18 Ver.4 voices, got {len(assets['bgm'])} / {len(serve.VER4_FILES)}")
    if len(assets["ver4"]) != 19 or any(not c["src"] for c in assets["ver4"] if c["id"] != "OP-T3"):
        raise RuntimeError("Incomplete Ver.4 voice score")

    dist.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dist.parent, prefix="cf-pages-build-") as tmp:
        out = Path(tmp) / "dist"
        out.mkdir()

        def put(route: str, src: Path) -> None:
            src = Path(src)
            if src not in tracked or not src.is_file() or src.is_symlink():
                raise RuntimeError(f"Missing or untracked source: {src}")
            dest = out / route.lstrip("/")
            if not dest.resolve().is_relative_to(out.resolve()):
                raise RuntimeError(f"Invalid output path: {route}")
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dest)

        def write(route: str, data: bytes) -> None:
            dest = out / route.lstrip("/")
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)

        def copy_tree(source: Path, prefix: str, suffixes: set[str]) -> None:
            for p in sorted(tracked):
                if p.is_relative_to(source) and p.suffix.lower() in suffixes:
                    put(prefix + "/" + p.relative_to(source).as_posix(), p)

        web = {
            ".html", ".js", ".mjs", ".css", ".json", ".webp", ".png", ".jpg",
            ".jpeg", ".svg", ".gif", ".mp3", ".m4a", ".wav", ".flac", ".woff", ".woff2",
            ".ttf", ".ico", ".wasm",
        }

        for page in sorted(CONSOLE.glob("*.html")):
            if page in tracked:
                put(page.name, page)
        put("index.html", CONSOLE / "dm.html")
        copy_tree(CONSOLE / "assets", "assets", web)
        # TitleLiving fetches its particle coordinates at runtime. Only this
        # data file is public to the console, not other text notes in assets.
        put("assets/title-living/moss_pts.txt", CONSOLE / "assets/title-living/moss_pts.txt")
        put("data/episode01-data.json", CONSOLE / "data/episode01-data.json")

        for name, source in serve.stills_library().items():
            put("media/stills/" + name, source)
        put("hd-pixel/002.webp", serve.HD_PIXEL_DIR / "002.webp")
        copy_tree(serve.HD_PIXEL_DIR / "002", "hd-pixel/002", {".webp", ".png", ".jpg", ".jpeg", ".json"})
        for key, path in serve.PAINTINGS.items():
            put("paint/" + key + ".webp", path)
        write("paint.js", serve.live_module())
        put("media/opening/regional.webp", serve.REGIONAL_VIEW)
        put("media/maps/west-plaza.webp", serve.TOWN_MAP)
        put("media/tower-specimen/bloom.png", serve.EP01_DIR / "ending/production/flower/v09/FL01_v09_bloom.png")
        put("media/lake-mask/013.png", serve.LAKE_BLOOM_MASK)

        for key, path in {**serve.VOICES, **serve.VER4_FILES}.items():
            put("media/voice/" + key, path)
        for key, path in serve.BGM_FILES.items():
            put("media/bgm/" + key, path)
        for key, path in serve.BGM_STEM_FILES.items():
            put("media/bgm-stems/" + key, path)

        copy_tree(serve.REPO_KESHIN2D_DIR, "k2d", web | {".txt", ".md"})
        for name in ("LICENSE", "THIRD_PARTY_NOTICES.md"):
            path = serve.REPO_KESHIN2D_DIR / name
            if path in tracked:
                put("k2d/" + name, path)
        for model in ("ruosuen_bell", "ruosuen_tucker"):
            if not (out / "k2d/models" / model / "model.json").is_file():
                raise RuntimeError(f"Missing official keshin2d model: {model}")

        write("api/assets", json.dumps(assets, ensure_ascii=False).encode("utf-8"))
        write(
            "api/version",
            json.dumps(
                {
                    "commit": commit,
                    "stills": len(assets["stills"]),
                    "bgm": len(assets["bgm"]),
                    "ver4": len(serve.VER4_FILES),
                },
                ensure_ascii=False,
            ).encode("utf-8"),
        )
        write("_headers", HEADERS.encode("utf-8"))

        def iter_urls(value):
            if isinstance(value, dict):
                for v in value.values():
                    yield from iter_urls(v)
            elif isinstance(value, list):
                for v in value:
                    yield from iter_urls(v)
            elif isinstance(value, str) and value.startswith("/"):
                yield value

        for url in iter_urls(assets):
            if not (out / url.lstrip("/")).is_file():
                raise RuntimeError(f"Missing runtime URL in dist: {url}")

        files = [p for p in out.rglob("*") if p.is_file()]
        if len(files) > MAX_FILES:
            raise RuntimeError(f"Cloudflare asset-count limit exceeded: {len(files)}")
        for p in files:
            if p.stat().st_size > MAX_BYTES:
                raise RuntimeError(f"Cloudflare 25 MiB per-file limit exceeded: {p} ({p.stat().st_size} bytes)")

        if dist.exists():
            shutil.rmtree(dist)
        out.rename(dist)
        print(f"[BUILD OK] {dist} ({len(files)} files, 31 stills, 6 BGM, 18 Ver.4 voices, commit {commit[:7]})")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build Cloudflare Pages dist for ruosuen-opening")
    parser.add_argument("--out", default="/tmp/ruosuen-cf-pages-dist", help="Output directory (outside repo)")
    args = parser.parse_args()
    build(Path(args.out).resolve())


if __name__ == "__main__":
    main()
