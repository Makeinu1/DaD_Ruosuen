"""Rebuild the CC0 one-shots from unmodified packs. Offline, Python 3 + FFmpeg."""

import argparse
from array import array
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile


ROOT = Path(__file__).resolve().parents[1] / "dm/episode-01/session-console/assets/foley"
SOURCES = ROOT / "sources.json"
AUDIO = ROOT / "contacts.flac"
RATE = 24000
GAP_MS = 30


def fingerprint(data):
    return {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def audio_info(ledger, data):
    # Bind the order and boundaries to the audio. A damaged table can have the
    # correct total duration but assign the wrong sound to a cue.
    layout = [[c["group"], *c["trimMs"]] for c in ledger["clips"]]
    packed = json.dumps(layout, ensure_ascii=False, separators=(",", ":")).encode()
    return {"rate": RATE, "gapMs": GAP_MS, **fingerprint(data),
            "layoutSha256": hashlib.sha256(packed).hexdigest()}


def pcm(clip, source):
    """Downmix before panning. Keep the transient, bound both RMS and the sample peak."""
    path = source / clip["pack"] / clip["source"]
    if not path.resolve().is_relative_to(source.resolve()):
        raise ValueError("Source outside the input directory")
    if not fingerprint(path.read_bytes()).items() <= clip.items():
        raise ValueError(f"Source did not match the ledger: {path}")
    start, end = clip["trimMs"]
    speed = clip.get("speed")
    hp = clip.get("hpHz", 55)
    lp = clip.get("lpHz")
    if speed is not None or lp is not None or "hpHz" in clip:
        filters = ["aformat=channel_layouts=mono"]
        if speed is not None:
            if not 0.15 <= speed <= 4.0:
                raise ValueError(f"Invalid speed: {speed}")
            # Resample to 96 kHz before asetrate so 96 kHz field recordings retain ultrasonic detail when pitched down.
            filters.append(f"aresample=96000,asetrate={round(96000 * speed)},aresample={RATE}")
        filters.append(f"highpass=f={hp}")
        if lp is not None:
            filters.append(f"lowpass=f={lp}")
        af = ",".join(filters)
    else:
        af = "pan=mono|c0=0.5*c0+0.5*c1,highpass=f=55"
    raw = subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(path),
        "-af", af,
        "-ar", str(RATE), "-f", "f32le", "-"
    ])
    samples = array("f", raw)
    if sys.byteorder != "little":
        samples.byteswap()
    data = samples[start * RATE // 1000:end * RATE // 1000]
    if len(data) != (end - start) * RATE // 1000 or not any(data):
        raise ValueError(f"Invalid trim: {path}")
    fade_in_ms, fade_out_ms = clip.get("fadeMs", [1, 12])
    fade_in = max(1, RATE * fade_in_ms / 1000)
    fade_out = max(1, RATE * fade_out_ms / 1000)
    for i in range(len(data)):
        data[i] *= min(1, i / fade_in, (len(data) - 1 - i) / fade_out)
    rms = (sum(x * x for x in data) / len(data)) ** .5
    gain = min(.76 / max(map(abs, data)), .10 / rms)
    samples = array("h", (round(32767 * gain * x) for x in data))
    if sys.byteorder != "little":
        samples.byteswap()
    return samples.tobytes()


def rebuild(ledger, source):
    silence = bytes(2 * RATE * GAP_MS // 1000)
    data = b"".join(pcm(clip, source) + silence for clip in ledger["clips"])
    # Use a seekable output so STREAMINFO contains the exact sample count.
    with tempfile.TemporaryDirectory() as tmp:
        dest = Path(tmp) / AUDIO.name
        subprocess.run([
            "ffmpeg", "-nostdin", "-v", "error", "-f", "s16le", "-ar", str(RATE),
            "-ac", "1", "-i", "-", "-map_metadata", "-1", "-bitexact",
            "-compression_level", "8", "-metadata_header_padding", "0", str(dest)
        ], input=data, check=True)
        return dest.read_bytes()


def check(ledger, data):
    seen = set()
    length = 0
    if ledger["license"] != "https://creativecommons.org/publicdomain/zero/1.0/":
        raise ValueError("Unexpected license")
    for clip in ledger["clips"]:
        pack = ledger["packs"][clip["pack"]]
        for record in (pack, clip):
            if not record["bytes"] > 0 or not re.fullmatch("[0-9a-f]{64}", record["sha256"]):
                raise ValueError(f"Invalid fingerprint: {clip['source']}")
        if pack["license"] != "CC0-1.0" or not all(pack.get(k) for k in ("author", "url", "page")):
            raise ValueError(f"Missing permission or credit: {clip['pack']}")
        start, end = clip["trimMs"]
        key = (clip["sha256"], start, end, clip.get("speed"))
        if not 0 <= start < end or not clip["group"] or key in seen:
            raise ValueError(f"Invalid or duplicate sound: {clip['source']}")
        seen.add(key)
        length += end - start + GAP_MS
    info = int.from_bytes(data[18:26], "big")
    fields = (info >> 44, ((info >> 41) & 7) + 1, ((info >> 36) & 31) + 1, info & ((1 << 36) - 1))
    if data[:4] != b"fLaC" or fields != (RATE, 1, 16, length * RATE // 1000):
        raise ValueError("FLAC header, channel count, rate or duration differs from ledger")
    meta = audio_info(ledger, data)
    if ledger.get("audio") != meta:
        raise ValueError("Audio did not match the ledger")
    print(f"CC0: {len(seen)} clips, {length} ms, {len(data)} bytes, {meta['sha256']}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, help="Recreate from extracted packs and compare bytes")
    parser.add_argument("--write", action="store_true", help="Update the audio and its fingerprint")
    args = parser.parse_args()
    ledger = json.loads(SOURCES.read_text(encoding="utf-8"))
    if args.write and not args.source:
        parser.error("--write requires --source")
    data = rebuild(ledger, args.source) if args.source else AUDIO.read_bytes()
    if args.write:
        ledger["audio"] = audio_info(ledger, data)
    check(ledger, data)
    if args.write:
        AUDIO.write_bytes(data)
        SOURCES.write_text(json.dumps(ledger, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    elif args.source and data != AUDIO.read_bytes():
        raise ValueError("The committed audio differs from the rebuilt audio")


if __name__ == "__main__":
    main()
