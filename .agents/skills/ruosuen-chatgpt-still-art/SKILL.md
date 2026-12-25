---
name: ruosuen-chatgpt-still-art
description: Style-locked ChatGPT (GPT-Image) prompting and pixel QC workflow for Free Labyrinth City Ruosuen Campaign and Episode tabletop projection stills. Use when designing compositions, writing ChatGPT image prompts, locking the FF9-inspired painterly gouache style, preventing generic AI-art sheen, chaining style references across the 16 pruned scenes, or auditing generated Ruosuen stills against VISUAL_BIBLE.md.
---

# ruosuen-chatgpt-still-art

## Summary

Maintain a single consistent FF9-inspired painterly gouache style across all Ruosuen Campaign and Episode tabletop projection stills generated in ChatGPT (GPT-Image) without generic AI sheen, spatial lies, or canon drift.

## When to Use

- Designing composition thumbnails or spatial blockouts for any Episode still in `episodes/epXX/brief.md`.
- Writing or revising ChatGPT (GPT-Image) prompts for Ruosuen stills (`E01-ST-001` through `E01-ST-021`).
- Locking style consistency across sequential scenes using the approved Style Anchor (`E01-ST-001`).
- Running post-generation pixel QC and 1-variable delta fixes against `campaign/visual-bible/VISUAL_BIBLE.md`.

## Steps

### 1. Load Canonical Text Sources First

Read `campaign/visual-bible/VISUAL_BIBLE.md` (v1.2+) and the target scene entry in `episodes/epXX/brief.md` before drafting any prompt. Text canon always overrides older reference images. Do not pull styles from Web Pages briefs (`Makeinu1/DaD_Ruosuen-ep01-archive:notes/作画指示書/`), which use four different styles.

### 2. Design Composition and Spatial Truth Before Prompting

- Define one clear subject and one emotional shift per frame.
- Reserve at least 30 percent of the frame as quiet resting zones (clear winter sky, atmospheric haze, simple shadowed stone wall) to prevent uniform AI clutter.
- For busy street or terminal scenes, apply 3-tier crowd staging: 2 to 3 detailed focus figures in the midground, 5 to 10 faceless midground silhouettes showing multi-species stature and coat color blocks, and tiny distant strokes.
- For complex architecture or underground caverns, prepare a simple 3-value thumbnail or neutral 3D box blockout first so perspective, footing, and scale can stand as real 3D space without visual lies.

### 3. Enforce Sequential Reference Chaining (Never Parallelize Unchained Shots)

Lock `E01-ST-001` first as the series **Style Anchor**. For every subsequent scene, attach references in a fixed order and bind each image's role explicitly in plain prose, stating both what to copy and what to ignore:

- Image 1 (Layout / 3D Blockout, if used): Copy camera angle, perspective, horizon, and footing strictly; ignore grey clay or rough sketch lines.
- Image 2 (Style Anchor `E01-ST-001`): Copy only matte opaque gouache brushwork, restrained brown ink line weight, muted saturation, and shadow color depth; never copy its buildings, layout, or figures.
- Image 3 (Location / Prop Ref, if used): Copy specific architectural or vehicle form only; explicitly exclude known image defects (such as snow in `LOC-01-r04.webp`, cross accessory in `JOB-08-r01.webp`, or daytime lamps in `RACE-07-r01.webp`).

### 4. Compile the 5-Slot ChatGPT Prompt (Double-Lock + Located Imperfections)

Always use the exact 5 labeled blocks below. Keep Slot 4 verbatim across all 16 scenes so wording never drifts. State critical anti-AI and canon rules twice: positively in Slots 1 to 4, and imperatively in Slot 5 (`Constraints:`).

```text
[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: <scene title and single focal subject>.
Emotional read: <one clear mood from SCENE_SPECS_PRUNED.md>.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: <tactile material details with located hand-painted imperfections, e.g. dry-brush wear on the near stone parapet corner, slight uneven sag in the fabric awning>.
Midground focus (2-3 figures max): <multi-species residents performing concrete daily actions in winter wool/leather coats; stylized storybook proportions that blend with 3D characters>.
Background crowd: <5-10 faceless silhouettes showing varied height, horns, ears, or tails in muted coat color masses; tiny distant strokes on far bridges>.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: <human eye level 1.6m, natural 35-50mm perspective, coherent 3D-buildable architecture and grounded footing>.
Resting space: Keep at least 30% of the frame as quiet flat color planes (<clear winter sky / cool cavern mist / simple shadowed wall>) with no micro-detail.
Lighting & Palette: <physical light source, direction, time of day, and HEX anchors from VISUAL_BIBLE.md>. Shadows retain cool slate or muted earth hues with readable midtones and no crushed blacks.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating glow particles.
LIGHTING: <e.g. Clear sunny winter day, all outdoor street lamps strictly OFF>.
ABSENT: <e.g. Zero snow, zero frost, zero modern metal lockers, zero water or sailboats in underground PORT, zero readable text/signage/logos/frames, zero unapproved crests or religious symbols>.
CONTINUITY: <scene-specific immutable anchors from VISUAL_BIBLE.md>.
```

### 5. Run Pixel QC and 1-Variable Iteration

Inspect every generated image at 25 percent scale, grayscale, and 100 percent zoom against `VISUAL_BIBLE.md` Section 7.2 and 7.3:

- Auto-reject immediately if any of the 10 hard triggers appear (surface snow, daytime outdoor lamps lit, water or sailboats in PORT, modern metal lockers, readable text, unapproved crests/crosses, wrong Ukibane blade count, human-faced Bell, ribboned or glowing FL-01 petals, or 3D-impossible perspective).
- Cap in-place edits on the same image at **2 revisions maximum** to avoid GPT-Image plastic sheen degradation. If composition or brushwork drifts, start a fresh chat and change only **one variable** in the prompt.

## Gotchas

- Never include banned AI booster words (`masterpiece`, `4K`, `8K`, `ultra-detailed`, `highly detailed`, `epic`, `cinematic`, `magical`, `stunning`, `sharp focus`, `flawless`). They trigger glossy AI fantasy templates and uniform micro-noise.
- Never write long walls of `no X, no Y` inside the prose slots. Keep Slots 1 to 4 positive and put hard exclusions only in Slot 5 (`Constraints:`).
- Never treat an existing draft image (`E01-ST-024-draft.webp`, `LOC-01-r04.webp`, `npc-bell-tucker-player-20261125.webp`) as clean truth; always filter out documented defects via `ABSENT:`.
- Never store Ruosuen-specific lore or prompts in Notion Skills; keep this skill and all updates inside `Makeinu1/DaD_Ruosuen`.
