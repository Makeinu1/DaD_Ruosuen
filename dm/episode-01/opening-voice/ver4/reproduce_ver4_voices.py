#!/usr/bin/env python3
"""Reproduce Ruosuen Episode 1 Ver.4 Opening Voices (18 cues) with Irodori-TTS v5.

Usage:
  python reproduce_ver4_voices.py \
    --inputs dm/episode-01/opening-voice/ver4/ver4_tts_inputs.json \
    --anchors-dir /path/to/anchors_wav \
    --out-dir /path/to/output_wavs \
    [--only ver4_b5_bell]

Notes:
  - Uses fixed voice anchors (`goddess_narrator_anchor.wav`, `bell_anchor.wav`,
    `tucker_anchor_primary.wav`, `tucker_anchor_secondary.wav`; falls back to `.mp3`
    in `--anchors-dir` if WAV originals are absent).
  - Never combines `voice_caption` with `ref_wav` / `ref_wavs`.
  - Requires `Aratako/Irodori-TTS` (tested at commit `671c62b`) and
    `Aratako/Irodori-TTS-v5-Small` + `Aratako/Semantic-DACVAE-Japanese-32dim`.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from irodori_tts.inference_runtime import (
    InferenceRuntime,
    RuntimeKey,
    SamplingRequest,
    download_hf_checkpoint,
    save_wav,
)


def resolve_anchor(anchors_dir: Path, stem: str) -> str:
    for ext in (".wav", ".mp3"):
        cand = anchors_dir / f"{stem}{ext}"
        if cand.exists():
            return str(cand)
    raise FileNotFoundError(f"Anchor not found for {stem} in {anchors_dir}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Reproduce Ruosuen Ep.1 Ver.4 opening voices.")
    parser.add_argument("--inputs", type=Path, default=Path(__file__).with_name("ver4_tts_inputs.json"))
    parser.add_argument("--anchors-dir", type=Path, required=True, help="Directory with fixed voice anchors (WAV preferred)")
    parser.add_argument("--out-dir", type=Path, required=True, help="Output directory for raw candidate WAVs")
    parser.add_argument("--only", nargs="*", default=None, help="Optional cue IDs to synthesize (e.g. ver4_b5_bell)")
    parser.add_argument("--device", default="cuda", help="Inference device (default: cuda)")
    args = parser.parse_args()

    data = json.loads(args.inputs.read_text(encoding="utf-8"))
    args.out_dir.mkdir(parents=True, exist_ok=True)

    checkpoint = download_hf_checkpoint(data["model"])
    runtime = InferenceRuntime.from_key(
        RuntimeKey(checkpoint=str(checkpoint), model_device=args.device, codec_device=args.device)
    )

    anchor_map = {
        "narrator": [resolve_anchor(args.anchors_dir, "goddess_narrator_anchor")],
        "bell": [resolve_anchor(args.anchors_dir, "bell_anchor")],
        "tucker": [
            resolve_anchor(args.anchors_dir, "tucker_anchor_primary"),
            resolve_anchor(args.anchors_dir, "tucker_anchor_secondary"),
        ],
    }

    target_ids = set(args.only) if args.only else None
    for cue in data["cues"]:
        if target_ids and cue["id"] not in target_ids:
            continue
        refs = anchor_map[cue["speaker"]]
        req_kwargs = dict(
            text=cue["tts_input_text"],
            style_caption=cue["style_caption"],
            cfg_scale_speaker=cue["cfg_scale_speaker"],
            cfg_scale_style=cue["cfg_scale_style"],
            cfg_scale_tag=cue["cfg_scale_tag"],
            duration_scale=cue["duration_scale"],
            seed=cue["seed"],
            num_candidates=cue["num_candidates"],
        )
        if len(refs) == 1:
            req_kwargs["ref_wav"] = refs[0]
        else:
            req_kwargs["ref_wavs"] = refs

        res = runtime.synthesize(SamplingRequest(**req_kwargs), log_fn=None)
        for idx, audio in enumerate(res.audios, start=1):
            out_path = args.out_dir / f"{cue['id']}_t{idx}.wav"
            save_wav(str(out_path), audio, res.sample_rate)
        print(f"[ok] {cue['id']} ({cue['design_id']}): {len(res.audios)} takes -> {args.out_dir}")


if __name__ == "__main__":
    main()
