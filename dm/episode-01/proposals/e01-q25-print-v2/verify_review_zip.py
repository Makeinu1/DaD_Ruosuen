"""Read-only hash, label, and membership check for the Q25 v2 review ZIP."""
import hashlib
import json
import sys
from pathlib import PurePosixPath
from zipfile import ZipFile

ROOT = "Ruosuen-E01-Q25-v2/"
INTEGRITY = {"manifest.json", "SHA256SUMS"}
ROLES = {"review", "dm", "pl", "view-only", "reveal", "ending", "proof", "private", "source", "qa"}
PAPERS = {"A4-P", "A4-L", "A3-P", "A3-L", "A2-P", "A2-L", "custom", None}


def require(rule, message):
    if not rule:
        raise ValueError(message)


def verify(path):
    with ZipFile(path) as archive:
        infos = {item.filename.removeprefix(ROOT): item for item in archive.infolist() if not item.is_dir()}
        require(len(infos) == sum(not item.is_dir() for item in archive.infolist()), "Duplicate file names")
        for name, info in infos.items():
            parts = PurePosixPath(name).parts
            require(
                info.filename.startswith(ROOT) and name == "/".join(parts)
                and parts and not any(part in (".", "..") or "\\" in part for part in parts)
                and not name.startswith("/"), f"Unexpected archive member: {name}",
            )
        require(INTEGRITY <= infos.keys(), "Required manifest/checksums are missing")
        manifest_raw = archive.read(infos["manifest.json"])
        manifest = json.loads(manifest_raw)
        require(manifest.get("schema") == 1 and manifest.get("status") == "author-review-only", "Not an owner review ZIP")
        rows = manifest["files"]
        names = [entry["path"] for entry in rows]
        require(names == sorted(set(names)), "Manifest sorting or duplicates")
        require(set(names) == infos.keys() - INTEGRITY, "Files and manifest do not match")
        checksums = {}
        for line in archive.read(infos["SHA256SUMS"]).decode().splitlines():
            digest, name = line.split("  ", 1)
            require(name not in checksums, f"Duplicate checksum entry: {name}")
            checksums[name] = digest
        require(checksums.get("manifest.json") == hashlib.sha256(manifest_raw).hexdigest(), "Manifest checksum differs")
        require(set(checksums) == set(names) | {"manifest.json"}, "Checksum list does not match file list")
        for entry in rows:
            name, role = entry["path"], entry["role"]
            paper, printable = entry["paper"], entry["printable"]
            require(role in ROLES and paper in PAPERS and type(printable) is bool, f"Invalid mark: {name}")
            if printable:
                require(name.lower().endswith(".pdf") and paper is not None, f"Not a sized PDF: {name}")
                require(role not in {"review", "private", "source"}, f"Comparison or source marked printable: {name}")
            require(entry["bytes"] == infos[name].file_size, f"Length differs: {name}")
            digest = hashlib.sha256()
            with archive.open(infos[name]) as file:
                for block in iter(lambda: file.read(1024 * 1024), b""):
                    digest.update(block)
            require(digest.hexdigest() == entry["sha256"] == checksums[name], f"Checksum differs: {name}")
        return len(rows)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 verify_review_zip.py <owner-review.zip>")
    try:
        count = verify(sys.argv[1])
    except (ValueError, TypeError, KeyError, OSError) as error:
        raise SystemExit(f"Q25 ZIP failed: {error}") from None
    print(f"Q25 ZIP: {count} entries match; this is not artwork approval or a physical print test.")
