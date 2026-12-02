# Cartoon 3D Short (Antigravity Skill)

The Antigravity skill for creating 55–70 s vertical 3D animated story shorts: 2D characters in a colourful 3D world, with ink outlines (or PBR / paper diorama / Minecraft voxel looks), lens blur, gliding cameras, an original music score and recorded sound effects. Everything renders locally with `three.js` inside [Remotion](https://www.remotion.dev/) on your PC — no AI video generator.

Proven on **The Bridge That Fell for a Song** (67 s, 1831 Broughton bridge) and **Tiga Jenderal yang Menyadap Rajanya** (81 s, palace intrigue).

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill entry: pipeline, user rules, Antigravity workflow, pointers to modules |
| `scripts/init_project.mjs` | One-command project scaffolder (`templates/starter/` + chosen look template) |
| `bible/` | Style, characters, environment, camera, and one file per look mode (painted, PBR/diorama, Minecraft) |
| `references/` | Workflow, rendering, audio, QA, director, lessons |
| `presets/` | Motion presets and the review rubric (pass = 8.5) |
| `templates/` | `starter`, `rail` (default), `bridge`, `palace`, `court`, `diorama`, `audio`, `scripts`, `tsconfig.json` |
| `templates/audio/` | Music, ducked mix, loudness limiter, stems |
| `templates/scripts/` | Stills, side-by-side sheets, FX gate, draft/final renderers, and frame-by-frame QA helpers |
| `bible/style.md` | The script and visual formula measured from 20 reference shorts |
| `references/reports/` | Seven measured reports: motion, depth, textures, characters, lighting, outlines, grade |

## Install & Use in Antigravity
1. **Recommended (Plugin):** Install the parent `antigravity-animation-skills` plugin into `~/.gemini/config/plugins/antigravity-animation-skills/` (or copy this folder into `~/.gemini/config/skills/cartoon-3d-short/` / `<workspace>/.agents/skills/cartoon-3d-short/`).
2. Ensure **Node 20+**, **Python 3.10+** (`pillow`, `numpy`), and **ffmpeg/ffprobe** are on PATH.
3. Scaffold a fresh Remotion project in one command:
   ```bash
   node <SKILL>/scripts/init_project.mjs my-short --template diorama --slug my-story --comp MyStory
   cd my-short && npm install
   ```
4. In Antigravity, ask for example: *"Buat video animasi 3D pendek tentang penemuan rem lift pertama."*

## Notes
- Set `REMOTION_TMP` to a folder on a drive with plenty of free space (`public/` is copied into bundles).
- Story, characters and voice should always be your own. Use references to measure look and pacing, never to copy content.

## License
MIT (see `LICENSE` and repo root `LICENSE`). Originally created by Mr omi and extended in `fahniazz/claude-shorts-skills`, adapted for Antigravity.
