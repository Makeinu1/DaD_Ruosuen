---
name: ruosuen-music-loop-direction
description: Tabletop BGM selection, loop design, mixing, and quality-check rules for DaD_Ruosuen (consolidates legacy Notion music skills and Episode 1 S14/R12/table-mix retrospectives into GitHub). Use when selecting existing campaign audio, briefing a new 1-2 track addition, or auditing loop seams and conversation headroom.
---

# ruosuen-music-loop-direction

## Core Policy (Reuse First)
1. Always check `campaign/audio-library/README.md` and `campaign/media-manifest.json` first. **Reuse the 6 core tracks (+ 3 tracks with 4-stems) and 2 bonus tracks before creating new music.**
2. Add at most **1–2 new tracks per episode** (only for a genuinely new major biome or signature boss). Never block an episode on Suno/external AI generation.

## Lessons Learned (S14 & R12 Retrospectives)
- **Less is richer**: In Episode 1's M06 -> S14 revision, cutting from 415 notes/8 instruments to 273 notes/5 instruments (-34%) while keeping the 89-note melody received top praise ("超良いよ"). Prioritize foreground clarity over note density.
- **Audit arrangement BEFORE timbre/articulation**: Check competing parts, range collisions, and unnecessary accents on MIDI/score first. Use mute/solo comparisons.
- **One foreground lead**: State each part's role explicitly (melody / harmony / pulse / bass / response). Even distant-range counter-melodies can steal focus.
- **Respect rests**: Do not mechanically fill silences; cadence decay and handoffs create atmosphere.
- **Emotion via harmony, not clichés**: Minor key != sad. Design warmth/tension using harmonic cradle, leading tones, dynamic arc, and register. Keep darkness and propulsion independent.
- **Separate Listening vs Table mixes**: Conversation-safe BGM requires headroom in **500 Hz – 4 kHz** (reference Episode 1 ducking: −11.4 to −15.7 dB in speech band when `[D]` ducking or stem `s3_melody` dip is active).

## Loop & Delivery Specification
- **Seamless loop contract**: Write explicit `loopStartFrame` and `loopEndFrame` (or exact bar-aligned duration). Keep reverb tails periodic across the splice boundary; pick splice points within ±50 ms of matching waveform energy to avoid clicks.
- **Target levels (reference, adjust by listening)**:
  - Town/Talk (`plaza`-class): ~−23 LUFS, True Peak ≤ −1.5 dBTP
  - Exploration (`underfield`/`dungeon`-class): ~−22 LUFS, True Peak ≤ −1.5 dBTP
  - Combat (`duel`-class): ~−21 LUFS, True Peak ≤ −1.5 dBTP
- **Storage**: Masters (WAV) are NOT committed to GitHub. Compress delivery tracks from WAV to MP3 VBR (`-q:a 3` stereo / `-q:a 5` phase-locked stems), store delivery files per `guides/storage-and-r2.md` under `campaign/audio/` or `episodes/epXX/audio/`, and record SHA-256/bytes/loop frames in `media-manifest.json`.
- **Verification**: Distinguish technical measurements (LUFS, dBTP, decode frame count, splice amplitude) from human listening approval and live room speaker testing. Never claim a track is "good for the table" from metrics alone.
