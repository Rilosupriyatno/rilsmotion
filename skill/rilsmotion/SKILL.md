---
name: rilsmotion
description: Make animated story videos (9:16 Shorts and long 16:9 episodes) with your own 2.5D cut-out characters in 3D sets, using the rilsmotion engine (Remotion + three.js) and its locked production recipe - script, cast, sets, acts, automatic gates, render checks. Use it whenever the user wants to plan, script, build, check or render an animated Short or episode on rilsmotion, create their own character / rig / drawing style for it, or start a new rilsmotion project, even if they don't name the skill.
---

# rilsmotion: the production recipe

One method, any channel. What changes per project is the **profile** (hero, voice, languages, house rules), the **cast**
(`src/cast/cast.ts`) and the **style** (`src/style/style.ts`). Talk to the user in the profile's `report_language`; code and
engine docs stay in English. `<skill>` below = this folder; the engine is two levels up from it when the skill is a symlink.

## Engine commands
`new_project.sh`, `update_engine.py` and `migrate_legacy.py` are always run like this (bash and zsh), written `<run>` below:
```bash
git -C <rilsmotion> show main:skill/rilsmotion/scripts/run.sh | bash -s <rilsmotion> <script> <arguments>
```
`<rilsmotion>` = the rilsmotion checkout (when this skill is a symlink, the repo it points into), never the project. The command takes script and engine from the checkout's `main`, whatever branch is
checked out there; it switches nothing. Don't run the files in `<rilsmotion>/skill/` directly: they belong to the checked-out branch, may be old, and an old one installs that branch's engine.
Other version: add `--ref <branch|tag|commit>`. Only a git error and nothing else = nothing ran (no local `main`: `git -C <rilsmotion> fetch origin main:main`).

## Step 0: project, profile, hero
**Project root** = the folder that holds `src/engine/` (the same root as for `update_engine.py`). In a repo it is often a subfolder: then everything called "root" here is
that subfolder, never the top of the repo. Run every command from it.
1. **Project.** Ready when the project root has `src/engine/`, `src/cast/cast.ts` and `AGENTS.md`. `src/engine/` without `cast.ts`: an old project, `references/migrate-legacy.md`. Nothing there:
   `<run> new_project.sh <dir>` (engine + placeholder cast + rules file; `--with-demo` adds the demo act and its cast).
2. **Profile.** `video-profile.md` in the project root, next to `src/`. One at the top of the repo instead: move it. Missing or still full of `<…>`: ask the user and fill it
   from `profiles/TEMPLATE.md`, which says which keys are required and which are optional (with their defaults), then get their OK. Always ask where full renders run
   (`render_host`: this machine or another one; then also `pc_root`, its workspace, and in `AGENTS.md` the command that starts a job there); `fill_brief.py` stops with that question while it is open: pass it on, don't answer it yourself. Never invent a hero for them and never borrow the demo cast.
3. **Own hero?** If `cast.ts` still holds the placeholder or the demo cast, the first job is the user's character, rig and style:
   `references/new-hero.md`, up to the approved lineup, the style lock and the first golden frames. A script may be written before
   the rig exists; no act is built before it.
4. Read the project's `AGENTS.md` (its rules win over this skill; where full renders run and how to publish is the profile's alone) and `references/fix-up-front.md`.

## The engine is not yours to patch
In a channel project, never edit a file that came with `src/engine/` or `skill/rilsmotion/`: the next update stops on it, and no other project gets the fix.
Yours: `src/cast/` (also lexicon rows), `src/style/`, `src/videos/`, your own kits (sets, props) in `src/kits/<name>/`, not in `src/engine/kits/` (how: `src/engine/kits/README.md`). If the engine lacks something or has
a bug, tell the user and report the gap (what, where, a proposed diff) to rilsmotion; then update.
**Before every full render** update the engine, so nothing is rendered twice: `<run> update_engine.py <project>`
(`<run>`: "Engine commands" above). Never run `git switch` in the user's checkout for this. `<project>` = the folder that holds `src/engine`, often a subfolder of the repo. Commit or stash first: it
needs a clean git tree; `--check` does not, and prints what would happen to every file. Some engine versions also ship showcase acts, which play with
the project's cast (don't edit them, copy them); many ship none. The update and `new_project.sh` print which ones there are; in a project: `grep -l core/showcase src/videos/_*/*.ts*` (no output = none). It never touches the project's files, and stops with a diff if an engine
file was edited. Details: `references/pipeline.md`.
**Project from before rilsmotion** (`src/engine/` but no `src/cast/cast.ts`; its cast sits in `src/engine/chars*/charparts.ts`): never force the update, it would wipe the
cast. Move it over once with `<run> migrate_legacy.py <project>` (`npm install`, then a dry run first; it carries approved locks over; ⏸ stills approved): `references/migrate-legacy.md`.
**Extras** (other people in the picture) are characters and part of the story: none unless a beat needs them, each with a reason (`kotaExtras(..., {why, ...})`, gate EXTRA), never painted crowds. Read `references/extras.md` before you write one in.
**Power moves** (anime beam, aura, flash step, ...): call the `*Move` functions, `src/engine/lab/effect/README.md`. They need only the motion lab. An approved act from before the labs keeps
`export const LOOK_LAB = false` in its `set.tsx`, so its look stays, and drops only `export const MOTION_LAB = false`.

## The pipeline
The *director* is a strong subagent (Opus) that writes and builds; the *producer* is you: briefs, voice, renders, checks, delivery.

| # | Who | Long episode (16:9, 8-10 min, 5 acts) | Short (9:16, usually 35-60 s, 1 act) | Done when |
|---|---|---|---|---|
| 1 | director | `briefs/long_01_design_script.md` | `briefs/short_01_design_script.md` | `SCRIPT TEST: PASS`, ⏸ user approves script + design |
| 2 | producer | one TTS call, whisper, align, split per act, timeline. SCENE: `scene.py` per act | one TTS call, whisper, align, timeline `--tail 4`. SCENE: `scene.py`, one call per line, each character's own voice | timeline.ts written |
| 3 | director | `briefs/long_02_cast_sets_props.md` -> ASSETS.md | (inside step 4) | ⏸ lineup + set stills approved |
| 4 | director | `briefs/long_03_act.md` x5, in parallel | `briefs/short_02_build.md` | `GATES: PASS hard=0`, stills looked at |
| 5 | producer | engine update, golden, mix, HD render, mux, sheet, flicker, LOOK; join; srt + chapters; thumbnail | same, one act | all PASS, sheets opened |
| 6 | producer | ⏸ user reviews, then publish / schedule | same | read back from the platform |

Commands: `references/pipeline.md`. Writing the script: `references/script.md`; it starts with the **mode**: NARRATOR (mystery, facts) or SCENE (duel, comedy, power move: the characters talk, the narrator hardly). Rules of the craft: `references/craft.md`. Gates: `references/gates.md`.

**Filling a brief:** `python3 <skill>/scripts/fill_brief.py <brief> video-profile.md KEY=VALUE ... > briefs/<code>_<brief>.md`. Run it in the
project root. It fails on a missing required profile key, a key left open, a profile outside the project root, an open `render_host` / `pc_root` or a `quality_bar` act that is not there, so a half-filled brief is never
sent; a key the template does not know is only a warning (typo?). Start the subagent with "Read and carry out your full brief at <path>
exactly as written, then return its report." `mode=SCENE` (or `NARRATOR`) as an argument decides the mode for this video; with SCENE it stops until every character in `NAMES` has a TTS voice (`voices:` in the profile): ask the user, don't pick them yourself. With `tts_provider: elevenlabs` it also asks for missing voice ids and the key (pipeline.md, "ElevenLabs instead of Gemini"). `voices: none` = one narrator, no question.
Keys on top of the profile:
- `short_01`: `user_words` (verbatim), `video_folder`, `short_code`, `air_date`, `not_repeat`, `avoid_paths`
- `short_02`: `act_id`, `video_folder`, `short_code`, `voice_secs`, `shot_count`
- `long_01`: `user_words`, `video_folder`, `air_date`, `not_repeat`, `avoid_paths`
- `long_02`: `video_folder`, `act_prefix`, `act_durations`, `kit_name`
- `long_03` (per act): `act_n`, `act_id`, `video_folder`, `act_job`, `golden_act`

## Why it works (keep these)
- The user's own words go into brief 1 verbatim, with the bar to match and the recent plots NOT to repeat.
- One director carries script, art direction and acts. ASSETS.md gives parallel act builders one API sheet.
- Each builder copies an approved act with the same story job, passes the gates and looks at its own stills.
- The producer reviews every report; flaws go back to the same agent instead of being shipped.

## Approval points (⏸): stop and wait
Profile / new hero, design or idea, script (before TTS), lineup + set stills, the finished video before publishing. Never without an
explicit OK: publish, schedule or delete posts; spend paid credits; delete the user's data; change machine settings; stop
processes you did not start; waive a gate; `--approve` a style change; approve golden frames.

## Done means proof
Report the gate line, the GOLDEN / FLICKER / LOOK lines, loudness, and which contact sheets you opened. Name what is still open.
