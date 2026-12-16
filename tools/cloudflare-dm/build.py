#!/usr/bin/env python3
"""Build a static, DM-only Worker asset bundle from the current committed console."""
from pathlib import Path
import hashlib
import importlib.util
import json
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CONSOLE = ROOT / "dm/episode-01/session-console"
DIST = HERE / "dist"
MAX_BYTES = 25 * 1024 * 1024
MAX_FILES = 20000

def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])

def build():
    tracked = {ROOT / p.decode("utf-8") for p in git("ls-files", "-z").split(b"\0") if p}
    # Never package locally supplied PC files, credentials or optional private assets.
    spec = importlib.util.spec_from_file_location("console_serve", CONSOLE / "serve.py")
    serve = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(serve)
    serve.LOCAL_OPENING_DIR = HERE / ".no-local-opening"
    serve.LOCAL_OP3D_DIR = HERE / ".no-local-op3d"
    serve.LOCAL_KESHIN2D_DIR = HERE / ".no-local-keshin2d"
    serve.load_music()
    assets = serve.scan_assets()
    if len(assets["bgm"]) != 6 or len(serve.VER4_FILES) != 18:
        raise RuntimeError("Expected six verified BGM tracks and all 18 Ver.4 voices")
    if len(assets["ver4"]) != 19 or any(not c["src"] for c in assets["ver4"] if c["id"] != "OP-T3"):
        raise RuntimeError("Incomplete Ver.4 score")
    # Build off to the side; only replace the generated directory after validation.
    with tempfile.TemporaryDirectory(dir=HERE, prefix="build-") as tmp:
        out = Path(tmp) / "dist"
        out.mkdir()
        def put(route, src):
            src = Path(src)
            if src not in tracked or not src.is_file() or src.is_symlink():
                raise RuntimeError(f"Missing or untracked source: {src}")
            dest = out / route.lstrip("/")
            if not dest.resolve().is_relative_to(out.resolve()):
                raise RuntimeError(f"Invalid output path: {route}")
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dest)
        def write(route, data):
            dest = out / route.lstrip("/")
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
        def copy_tree(source, prefix, suffixes):
            for p in sorted(tracked):
                if p.is_relative_to(source) and p.suffix.lower() in suffixes:
                    put(prefix + "/" + p.relative_to(source).as_posix(), p)
        web = {".html", ".js", ".mjs", ".css", ".json", ".webp", ".png", ".jpg",
               ".jpeg", ".svg", ".gif", ".mp3", ".m4a", ".wav", ".woff", ".woff2", ".ttf", ".ico", ".wasm"}
        for page in CONSOLE.glob("*.html"):
            if page in tracked:
                put(page.name, page)
        copy_tree(CONSOLE / "assets", "assets", web)
        # Only runtime scenario data, not build inputs or local saves.
        put("data/episode01-data.json", CONSOLE / "data/episode01-data.json")
        put("index.html", CONSOLE / "dm.html")
        for name, source in serve.stills_library().items():
            put("media/stills/" + name, source)
        copy_tree(serve.HD_PIXEL_DIR, "hd-pixel", {".webp", ".png", ".jpg", ".jpeg", ".json"})
        for key, path in serve.PAINTINGS.items():
            put("paint/" + key + ".webp", path)
        write("paint.js", serve.live_module())
        put("media/opening/regional.webp", serve.REGIONAL_VIEW)
        put("media/tower-specimen/bloom.png", serve.EP01_DIR / "ending/production/flower/v09/FL01_v09_bloom.png")
        for key, path in {**serve.VOICES, **serve.VER4_FILES}.items():
            put("media/voice/" + key, path)
        for key, path in serve.BGM_FILES.items():
            put("media/bgm/" + key, path)
        copy_tree(serve.REPO_KESHIN2D_DIR, "k2d", web | {".txt", ".md"})
        for name in ("LICENSE", "THIRD_PARTY_NOTICES.md"):
            path = serve.REPO_KESHIN2D_DIR / name
            if path in tracked:
                put("k2d/" + name, path)
        for model in ("ruosuen_bell", "ruosuen_tucker"):
            if not (out / "k2d/models" / model / "model.json").is_file():
                raise RuntimeError(f"Missing official model: {model}")
        write("api/assets", json.dumps(assets, ensure_ascii=False).encode("utf-8"))
        write("api/version", json.dumps({"commit": git("rev-parse", "HEAD").decode().strip()}).encode())
        # Validate every concrete URL in the same manifest the local server returns.
        def urls(value):
            if isinstance(value, dict):
                for v in value.values():
                    yield from urls(v)
            elif isinstance(value, list):
                for v in value:
                    yield from urls(v)
            elif isinstance(value, str) and value.startswith("/"):
                yield value
        for url in urls(assets):
            if not (out / url.lstrip("/")).is_file():
                raise RuntimeError(f"Missing runtime URL: {url}")
        files = [p for p in out.rglob("*") if p.is_file()]
        if len(files) > MAX_FILES:
            raise RuntimeError("Cloudflare asset-count limit exceeded")
        for p in files:
            if p.stat().st_size > MAX_BYTES:
                raise RuntimeError(f"Cloudflare individual asset limit exceeded: {p}")
        if DIST.exists():
            shutil.rmtree(DIST)
        out.rename(DIST)
        print(f"Built {len(files)} files; source {git('rev-parse', 'HEAD').decode().strip()}")

if __name__ == "__main__":
    build()
