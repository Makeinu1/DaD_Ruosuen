---
name: ruosuen-script-and-dm-qa
description: Scriptwriting and automated QA skill for DaD_Ruosuen episode.json single-source scenarios. Enforces the 5 living-dialogue rules, removes unrubied difficult kanji from read-aloud lines, checks portrait/description match, validates combat completeness, and generates the 1-screen vertical full-review HTML.
---

# ruosuen-script-and-dm-qa

## Purpose
Ensure every `episodes/epXX/episode.json` plays smoothly at an offline table with **zero improvisation panic, zero sync drift, and zero 2-screen review fatigue**.

## 5 Living-Dialogue Rules (from `campaign/dm-ux-principles.md`)
1. **Humans, not contracts**: Keep DM rules, exceptions, and optionality in `dm_notes[]` — never make NPCs recite legal disclaimers.
2. **Reward first, 3-second clarity**: Lead with a concrete hook playable by ear.
3. **Question -> Discovery -> Proposal**: Guide choices with 2–3 concrete town/route options rather than blank-slate prompts.
4. **Clear personality & reaction**: Never leave player actions with no reaction (use return-15s echoes where appropriate).
5. **Short, one speaker per line**: Put 1 speaker per `read_aloud[]` entry, no stage directions mixed into spoken lines, pass the ball back quickly.

## Playability Rules (from Episode 1 Retrospective)
- **No difficult kanji in `read_aloud[]`**: Replace or add inline furigana like `背負子（しょいこ）`, `鬱蒼（うっそう）`, `仄か（ほのか）`, `佇む（たたずむ）`.
- **Portrait-text consistency**: Verify every portrait ID matches the NPC's described gender, age, species, and mood in `read_aloud[]`.
- **Combat encounters (`combat_possible: true`)**: Must define `enemies[]` (with HP/AC/special behavior or retreat line), `initial_layout`, `avoidance_condition`, and `estimated_minutes`. Avoid HP sponges; design 2–3 rounds of tactical change. Enter hostile combat with unmistakable aggression so players don't stall guessing if it's non-combat.
- **Encounter tables**: 1–2 random encounters + 1 fixed plot-hook encounter linking to the main destination (`guides/encounter-design-guide.md`).
- **Key item / puzzle cues**: Include staged hints + a safety valve (`safety_valve`) in the same scene so players never stall trying to guess whether to drop a precious item.
- **Post-climax beat**: Always include one scene with `"reflection_beat": true` (5–10 min PC conversation + player highlight prompt).

## Mandatory QA Command
```sh
node scripts/audit-episode.mjs episodes/<ep>/episode.json --render-review tmp/<ep>-review.html
```
Fix all errors (and resolve/document warnings) before opening or updating a PR. Never claim review-ready without running this script.
