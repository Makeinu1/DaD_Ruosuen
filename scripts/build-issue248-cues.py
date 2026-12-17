#!/usr/bin/env python3
"""Compile the DM-only performance manuscript into an already shipped offline module."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "dm/episode-01"
SOURCE = ROOT / "session-playback.md"
TARGET = ROOT / "session-console/assets/live-script-cues.js"
MARK = "// BEGIN generated from session-playback.md"
END = "// END generated from session-playback.md"


def read_cues(source):
    cues = {}
    current = None
    for raw in source.split("## 台詞\n", 1)[1].splitlines():
        if not raw.strip():
            continue
        if raw.startswith("### "):
            key, label, title = raw[4:].split(" | ")
            if key in cues:
                raise ValueError("duplicate cue: " + key)
            current = {"id": key, "label": label, "title": title, "paragraphs": []}
            cues[key] = current
        elif current and raw.startswith("! "):
            current["note"] = raw[2:]
        elif current and raw.startswith("? "):
            current["pause"] = raw[2:]
        elif current and raw.startswith("> "):
            speaker, text, *tag = raw[2:].split(" | ")
            if len(tag) > 1:
                raise ValueError(raw)
            current["paragraphs"].append({"speaker": speaker, "text": text, "tag": tag[0] if tag else ""})
        else:
            raise ValueError("not a manuscript line: " + raw)
    assert all(cue["paragraphs"] and cue["pause"] for cue in cues.values())
    return cues


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    original = TARGET.read_text()
    prefix, rest = original.split(MARK + "\n", 1)
    _, tail = rest.split(END, 1)
    table = read_cues(SOURCE.read_text())
    entries = ["  " + json.dumps(k) + ": " + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in table.items()]
    out = prefix + MARK + "\nconst editions = {\n" + ",\n".join(entries) + "\n};\n" + END + tail
    if args.check and original != out:
        raise SystemExit("台本が未同期です。python3 scripts/build-issue248-cues.py を実行してください。")
    if not args.check:
        TARGET.write_text(out)
    print(f"上演台本: {len(table)} キュー、原稿と一致")


if __name__ == "__main__":
    main()
