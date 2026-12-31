# AGENTS.md: <channel>

This file, `video-profile.md` and `src/` lie in the project root = the folder that holds `src/engine/` (maybe a subfolder of the repo). Paths below start there.
Read this before working here; it holds for every model and tool. Order of truth: the user's words, this file, `video-profile.md`, the skill
(`skill/rilsmotion/SKILL.md`), the code.

## Rules
- Approval points (stop and wait): profile / new hero, idea + design, script before TTS, lineup + set stills, the finished video before publishing.
- Never without explicit permission: publish, schedule or delete posts; spend paid credits; delete the user's data; change machine settings; stop
  processes you did not start; waive a gate; approve a style change or golden frames.
- Secrets: never print, log, commit or send keys. The TTS key is read from GEMINI_API_KEY or GEMINI_KEY_FILE; with `tts_provider: elevenlabs` from ELEVENLABS_API_KEY.
- Remotion only through the npm scripts or `./node_modules/.bin/remotion`, never through npx: it can pick up another version from a parent folder ("Version mismatch").
- Gates pass before a render. "Done" means proof: gate line, render checks, contact sheets opened.
- The engine (`src/engine/`) holds no character and no channel names: cast in `src/cast/`, style in `src/style/`.
- Never edit a file that came with `src/engine/` or `skill/rilsmotion/`: report the gap to rilsmotion, then update with
  `git -C <rilsmotion> show main:skill/rilsmotion/scripts/run.sh | bash -s <rilsmotion> update_engine.py .` (never the script file itself: skill, "Engine commands").
  Your own sets, props and effects go in `src/kits/<name>/`, never in `src/engine/kits/`. Update before a full render.

## Map
| Path | What |
|---|---|
| `video-profile.md` | hero, voice, languages, house rules; required and optional keys: `skill/rilsmotion/profiles/TEMPLATE.md` |
| `src/cast/cast.ts`, `src/style/style.ts` | who appears; how it is drawn and lit |
| `src/videos/<id>/` | one Short or one act (`_template` to copy, `_lineup` to review the cast). If the engine ships showcase acts (list: `grep -l core/showcase src/videos/_*/*.ts*`; no output = none), they are updated with it: never edit those |
| `src/kits/<name>/` | your own kits: sets and props the engine doesn't have (how: `src/engine/kits/README.md`) |
| `src/engine/` | rig, camera, look, labs, kits, gates, tools |
| `videos/<title>/` | design, script, metadata, review stills per video |
| `briefs/` | every filled brief that was sent |
| `references/` | style lock, golden frames, engine version |

## Machines and publishing
Where full renders run and how videos are published stands only in `video-profile.md` (`render_host`, `pc_root`, `publishing`); for these the profile wins over this file. Don't repeat the values here.
Here only the how-to, one line each; `none` while the profile says `local` / `by hand`:
- start a render job on `render_host`: none      (another machine: `python3 src/engine/tools/remote.py run <host> <workspace> <id> --wait`, pipeline.md)
- use the publishing tool: none

## Lessons (add one after every review)
