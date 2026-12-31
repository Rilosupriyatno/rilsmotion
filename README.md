# rilsmotion

Animated story videos in code: 2.5D cut-out characters acting in 3D sets, cued on the words of a narration. Built on Remotion + three.js, with
automatic checks for staging, framing and story, and a production recipe packaged as a Claude skill. Bring your own character and style.
(Extracted from a private channel's engine; the cast that ships here is a neutral demo.)

## Requirements
Node.js 20+, Python 3.9+ with `numpy` and `Pillow`, `ffmpeg` / `ffprobe`. A GPU helps. For narration: any TTS (Gemini is included and the default, ElevenLabs is an option) and `faster-whisper`.

## Quick start: the demo Short
At an interactive zsh prompt (macOS) run `setopt interactivecomments` first, or leave out the `# ...` remarks when you paste.
```bash
npm install
npm run gates                       # GATES: PASS hard=0
npm run still -- --frame=200        # out/still.png
npm run render                      # out/demo_short.mp4 (24 s, 1080x1920, silent: the demo has placeholder timing and no voice)
npm run studio                      # live preview
```
Another act: `VIDEO=<id> npm run gates` (also `types`, `still`, `render`). On Windows use Git Bash or WSL for these scripts.

## Layout
| Path | What |
|---|---|
| `src/cast/cast.ts` | **your characters**: looks, head shapes, own hats and painters, names |
| `src/style/style.ts`, `look_ref.json` | **your style**: ink, light, palette, grade, look-lab config; numbers the LOOK check compares with |
| `src/videos/<id>/` | an act: `timeline` (words), `stage` (acting), `takes` (camera), `set`, `look`, `solids`, `sound.json` |
| `src/engine/` | rig, camera solver, look, kits, gates, tools. Knows no character |
| `src/kits/` | in a project: its own sets and props. No update writes there |
| `references/` | your style lock and golden frames (both start empty) |
| `skill/rilsmotion/` | the recipe: SKILL.md, briefs, guides, scripts |

`@story`, `@cast` and `@style` are path aliases to the current act, the cast and the style.

## Your own project and character
```bash
git show main:skill/rilsmotion/scripts/run.sh | bash -s . new_project.sh ~/my-channel        # --with-demo keeps the example
```
Then follow [new-hero.md](skill/rilsmotion/references/new-hero.md): design, two rows in `cast.ts`, optional own hat, lineup still, approval.

## Update a project's engine
```bash
git pull                                                                                          # here, in rilsmotion, on main
git show main:skill/rilsmotion/scripts/run.sh | bash -s . update_engine.py ~/my-channel --check       # what would change, file by file; without --check it updates (commit first)
```
Run in this checkout, both take script and engine from `main`, whatever branch is checked out, and never switch it (the script files themselves belong to the current branch and may be old). `--ref <branch|tag|commit>` picks another version, `--ref .` the files as they are.
`~/my-channel` = the project root: the folder that holds `src/engine`, also when that is a subfolder of its repo. If the engine version has showcase acts, the update
keeps them current and prints which ones; many versions have none. Your cast, style, own videos, locks and own kits stay as they are. If an engine file was edited in the project it stops, writes nothing and shows the diff:
send that to rilsmotion instead of keeping a private patch.

## Lock your style
Nothing is locked at first. When you like how it looks:
```bash
npx tsx src/engine/check/check_style.ts --approve "why"          # fingerprints the style; the STYLE gate then fails on any change
python3 src/engine/tools/golden.py propose <act id>              # three frames of an act you approved, and the line that makes them the reference
python3 src/engine/tools/golden.py render && python3 src/engine/tools/golden.py compare out/golden references/golden_frames
```

## The labs (on by default)
The **motion lab** adds sprints, sneaks, leaps, falls, dust and speed lines, plus opt-in anime acting (poses, gestures, fight moves; showcase `VIDEO=_movelab`): `src/engine/lab/motion/README.md`. The **look lab** adds surface relief, real sun shadows,
light through cloth, fog and glowing lamps: `src/engine/lab/look/README.md`. Off for an act: `export const MOTION_LAB = false` / `LOOK_LAB = false` in its `set.tsx`. Off for one render:
`--props='{"looklab":false,"motionlab":false}'`.
Opt-in and experimental: the **effect lab**, anime aura and magic, with seven power moves
(`beamMove`, `flashMove`, ...; they need the motion lab, not the look lab): `src/engine/lab/effect/README.md`, showcase `VIDEO=_effectlab`.

## The recipe
Script and design -> ⏸ -> voice and timing -> cast and sets -> ⏸ -> acts until the gates pass -> render checks -> ⏸ -> publish. ⏸ = a person approves first.
A strong model writes and builds from the briefs; the main session produces and checks. Details: [SKILL.md](skill/rilsmotion/SKILL.md),
[gates](skill/rilsmotion/references/gates.md), [commands](skill/rilsmotion/references/pipeline.md).

### Install the skill
```bash
ln -s "$(pwd)/skill/rilsmotion" ~/.claude/skills/rilsmotion
```

The profile says where full renders run (`render_host`: `local` or another machine, with its workspace in `pc_root`); publishing tools are optional entries. Keys are read from the environment, never from the repo.
Remotion has its own licence terms for companies: check them before commercial use.
