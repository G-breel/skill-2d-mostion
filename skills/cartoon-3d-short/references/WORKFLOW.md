---
name: cartoon-3d-short-workflow
description: Director mode workflow, token rules, and production stages for cartoon 3D shorts
---

# Workflow & Director Mode

User rules (language, captions, mix, export) are in SKILL.md. Reviews, models, thresholds and the gold loop are in
`QA.md`. This file is the order of work and the token rules.

## Token Rules
1. **Scripts before agents.** Never invoke a review subagent before every script gate passes (`QUALITY_ASSURANCE.md`).
2. **Review subagents inspect images directly (`read_file`), not whole codebases.** Send only a beat or contact sheet at most 512 px wide (`beat_sheet.py`), the frame numbers, and one paragraph of context (deliberate choices: silhouettes, gags).
3. **Subagent output** = compact JSON, ≤ 150 words:
   ```json
   {"score":{"look":0-10,"acting":0-10,"story":0-10},"fixes":[{"frame":123,"file":"cast.ts","issue":"...","fix":"..."}],"pass":true}
   ```
4. **Fix only named frames/files.** Re-render a short clip (±2 s, `render_draft.mjs --range`), never the whole video.
5. **Research/sandbox subagents** (cam / world / mat / char / post) ONLY for a NEW reference style. Save to `gold/ref_cards/<style>.json`; never repeat for the same style.

## Stages Per Video
1. **Script.** Write `SCRIPT.md` and `words.json`. Hook in the first second; facts verified via `search_web` in `sources.md`; key words in CAPS.
   - **Director plan** (main session if `src/director/` is present): `npm run director -- plan stories/<slug>/SCRIPT.md --lean` until exit 0, then review `out/director/<slug>/review.md` (`DIRECTOR.md`). In standalone `templates/starter/` projects, go straight to `THUMBS.md`.
2. **Read first (cheap, mandatory):** `references/lessons-summary.md`, `gold/LESSONS.md`, `gold/ref_cards/<style>.json`.
   Start from gold parameters, never from zero. `references/lessons.md` (the full log) only when a failure needs it.
3. **Build.** Scaffold with `init_project.mjs` and pick the template (below). Order: `story.ts`, `rail / build / paint.ts`, `lights / world / shade / grade.ts`, `toon.ts`, `cast.ts`, `ink / lensblur / Bridge.tsx`, `audio`. Test each aspect on a 10 s clip before any full render.
   Read `references/motion-camera.md` for every shot with a character or an action.
4. **Script gates**, then **subagent review**, then **final audit**: all in `QUALITY_ASSURANCE.md`.

## Template Selection
- **Default: `templates/rail/`** — newest base, has all acting/look upgrades.
- `templates/bridge/` — only to reproduce or adapt the Bridge set (river bridge). `templates/palace/` — indoor/outdoor
  multi-character, night, Javanese. Port upgrades from rail into them when needed.
- `templates/court/` (PBR look) and `templates/diorama/` (our house style): `bible/modes/pbr.md`.
- Minecraft mode: `bible/modes/minecraft.md` (voxel sets and mobs; no template copy).
