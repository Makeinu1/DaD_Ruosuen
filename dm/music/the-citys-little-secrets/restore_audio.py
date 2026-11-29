#!/usr/bin/env python3
"""Reconstruct the exact compressed distribution MP3, checking each binary part."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def check(data, entry):
    if len(data) != entry["bytes"]:
        raise ValueError("byte count mismatch: " + entry.get("path", entry.get("name", "")))
    if hashlib.sha256(data).hexdigest() != entry["sha256"]:
        raise ValueError("SHA-256 mismatch")
    if hashlib.sha1(("blob %d\0" % len(data)).encode("ascii") + data).hexdigest() != entry["git_blob_sha1"]:
        raise ValueError("Git blob SHA-1 mismatch")

def main():
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    entry = manifest["master_mp3"]
    parts = []
    for part in entry["parts"]:
        data = (ROOT / part["path"]).read_bytes()
        check(data, part)
        parts.append(data)
    data = b"".join(parts)
    check(data, entry)
    target = ROOT / "audio" / entry["name"]
    if target.exists():
        check(target.read_bytes(), entry)
        print("Already verified:", target)
        return
    with target.open("xb") as f:
        f.write(data)
    check(target.read_bytes(), entry)
    print("Restored and verified:", target)

if __name__ == "__main__":
    main()
