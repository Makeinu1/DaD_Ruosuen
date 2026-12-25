---
name: ruosuen-episode-director
description: Autonomous Episode 2+ planning and Phase 0-5 production director for DaD_Ruosuen. Use when starting a new episode, drafting brief.md, weaving 4PC hooks into dungeon/free-map exploration, setting stretch tags, running Sakurai-principle self-critique, or closing post-session hooks.
---

# ruosuen-episode-director

## Purpose
Run the complete `guides/production-pipeline.md` (Phase 0–5) autonomously so the author only answers concise Gate decisions (max 3 questions per PR).

## Scope Guardrails
- No new Blender/3D videos and no new Keshin2D rigs beyond existing Episode 1 assets.
- Default format: **compact town intro -> printed free-map/pointcrawl underground exploration -> 2D stills & minimal-diff portraits -> shared BGM library reuse -> post-climax PC reflection beat**.

## Execution Workflow
1. **Phase 0 (Sync)**: Read `campaign/party/roster.md`, `campaign/party/hooks-and-threads.md`, and `world/underground/atlas.json`. Never invent official Institute IDs (`tmp:<scope>:<name>` for unmapped spots).
2. **Phase 1 (Brief)**: Copy `episodes/_template/` to `episodes/epXX-<slug>/`. Fill `brief.md`:
   - Exploration-first loop (players asked for heavy dungeon/free-map exploration).
   - Map all **4 PCs** (Oliver, Rolan, Farseek, Grom) to concrete *discoverable clues/encounters inside the dungeon* rather than long town talks.
   - Assign `estimated_minutes` and `stretch_tag` (`required` / `expandable` / `cuttable`) fitting a ~240–260 min play budget inside a 10:00–17:00 venue window.
   - Include a 1-line "why you can't buy/get this in town" FAQ and price-anchored reward comparison (e.g., nights at inn). Avoid petty tolls/fees.
   - Run **Sakurai Critic self-review** (`.agents/skills/sakurai/SKILL.md`): clear 3-second goal/reward, no dead buttons/choices, player-driven reactions, pacing variety.
   - Open `autonomy:gate` PR (`epXX/brief`) per `guides/issue-pr-workflow.md`.
3. **Phase 2 (Single Source `episode.json`)**: After Gate ①, author `episodes/epXX-<slug>/episode.json` using `ruosuen-script-and-dm-qa`. Run `node scripts/audit-episode.mjs episodes/epXX-<slug>/episode.json --render-review tmp/epXX-review.html` and fix every error/warning before requesting Gate ②.
4. **Phase 3 (Assets)**: Only after script lock, batch-generate 2D stills/portraits/split-area printable maps (NO black-paper cover hiding). Optimize WebP q85 and sync via `ruosuen-r2-media-ops`.
5. **Phase 4 (Console & Pre-flight)**: Verify commit SHA version display, wired audio test, incognito cache check.
6. **Phase 5 (Close)**: Fill `post-session.json` (including player highlight feedback), update `campaign/party/hooks-and-threads.md` and `roster.md`, propose accepted atlas updates via PR.

## Mandatory Self-Check Before Every Gate PR
- Did I accidentally invent canon outside `world/`? Keep proposals tagged `暫定採用` or `未決`.
- Does the PR include <= 3 author questions and an honest audit result?
