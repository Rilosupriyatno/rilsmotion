# AGENTS.md (rilsmotion itself)

This repo is the shared engine + recipe; channels live in their own projects (`new_project.sh`, run as SKILL.md "Engine commands" says).
- The project scripts run as `main` has them. To try a change to them or to the engine before it is on `main`: `python3 skill/rilsmotion/scripts/update_engine.py <scratch project> --ref .`
- `src/engine/` must stay free of characters, channel names, people, hosts and keys. Cast: `src/cast/`. Style: `src/style/`.
- The demo stays neutral: Nara and Tomo are examples, not anybody's hero.
- After an engine change: `npm run types`, `npm run gates`, both again with `VIDEO=_template` and `VIDEO=_lineup`, then look at stills.
- Showcase acts (a `src/videos/_*` act that imports `core/showcase`) ship to every project: no cast ids in them, only `LEAD`, `PARTNER`, `CHILD` (`src/engine/core/showcase.ts`). Gate them after a change there. Which lab each belongs to: the lab map.
- With both labs off (`--props='{"looklab":false,"motionlab":false}'`) the picture must equal the plain engine.
- No account data in git: no key, no real voice id, no workspace or flow id, also not as an example (`<elevenlabs-voice-id>`). `python3 skill/rilsmotion/scripts/check_private.py` fails on them. Gemini is the default TTS; ElevenLabs only where a project's profile says so.
- No media in git. Ask before `--approve`, golden approvals or publishing.
- Customer projects (made with new_project.sh) are separate repos that use only the published skill. Never edit them from here: a gap they hit is fixed here, in skill/ or src/engine/, and reaches them through update_engine. Talk to them only the way a user of the skill would.

## Lab map
A lab is an area of the code with its own checks, not a branch. The engine puts the labs together for each story. `python3 skill/rilsmotion/scripts/which_lab.py [base]` prints which labs a change touches and what to run; it holds the same map, so change both together.
Paths are under `src/engine/` unless they start with `skill/`. "May use" is the rule for new imports; every lab may also use `core/clock` and the act's own files (`@story`, `@cast`, `@style`), and a lab's own check may also read camera, staging and the other labs. "Look at" is where the lab shows best; the script also names the acts of the labs that build on it, which have to be gated too.

| Lab | Owns | May use | Look at (test acts) | Checks on top of types + gates |
|---|---|---|---|---|
| characterlab | `chars/`, `chars_full/`, `core/crowd.ts`, `core/seat.ts`, `check/check_extras.ts`, `check/plan.ts`, `skill/rilsmotion/references/extras.md`, `new-hero.md`. Extras are characters too | look, motion (clips) | `_lineup`; extras: `_effectlab` | gate EXTRA; `_lineup` stills front, side, back |
| motionlab | `lab/motion/`, `fx/` | character, look | `_movelab` | labs off = plain engine |
| cameralab | `camera/`, `lab/camera/`, `check/check_camlab.ts` | character, staging, motion (joints, flag) | `_cameralab` | gate CAMLAB; labs off = plain engine |
| kitlab | `kits/*` (sets, props, the asset library `kits/assets/`), `tools/catalogue.py`. Sets are 3D: no painted cards; `layer2d` is only for older projects and the comic balloon | look, character | `_assets` (every piece), `_template`, `demo_short`, plus an act that uses the kit | stills; `flicker.py` on a render; a new or changed piece: `catalogue.py` |
| looklab | `look/`, `lab/look/` | nothing else | `demo_short`, `_lineup` | labs off = plain engine; `look_check.py`, `flicker.py`, `golden.py` |
| effectlab | `lab/effect/`, `check/check_effect.ts` | motion, character, `core/solids.ts` (what a mark is on) | `_effectlab`, `_movelab` | gates EFFECT, MOVE |
| soundlab | `lab/sound/`, `tools/tts.py`, `eleven.py` (ElevenLabs), `scene.py` (voices per character), `test_eleven.py`, `sound.py`, `sfx_lib.json`, `power_cues.ts`, `fw_transcribe.py` | effect (cues), motion (blows), the camera's clock | `demo_short`; power sounds: `_effectlab`; voices per character: `_scene` | `test_eleven.py` (no network); `sound.py` on `demo_short` and `_effectlab`; the user judges by ear |
| scriptlab | `check/check_script.ts`, `check/script_words.json`, `skill/rilsmotion/references/script.md` | nothing else | `demo_short`; SCENE mode: `_scene` | `check_script.ts` on the `script_marked.txt` of both |
| qualitylab | `check/gates.ts` and the checks across areas (`check_story`, `check_framing`, `check_logic`, `check_life`, `check_style`, `check_livelook`, `check_flat2d`, `own`, `solid`, `lexicon`), `core/solids.ts`, `tools/golden.py`, `look_check.py`, `flicker.py`, `sheet.py`, `skill/rilsmotion/references/gates.md` | every lab | all | a changed gate still fails on a bad case |
| engine (assembler) | `render/`, `core/clock.ts`, `core/staging.ts`, `core/showcase.ts`, `tools/episode.py`, `timeline.py`, `remote.py`, `src/index.ts`, `src/Root.tsx` | every lab | all | labs off = plain engine |

Couplings that are there today. Known, not to be fixed in passing; don't add more:
- `core/staging.ts` takes types from character, motion, kits and render, and camera and most checks import it: a new field there touches every lab.
- `core/staging.ts` puts everybody through `lab/effect/strike.ts` (what a beam hits is knocked back), so camera, gates and render agree on where he is. `core/crowd.ts` reads `BEAM_HITS` itself.
- `gates.ts` imports the 2D layer (the size of a comic balloon). Kits describe themselves to the gates through `kits/registry.ts`: a check imports no kit by name. Kota's words stay in `lexicon.ts` and its cats and motorbike in `check_story.ts`, both read from the staging.
- effect builds on motion (clips, joints, flag): gate `_effectlab` after a motion change.
- `chars/` and `chars_full/` are twins: a change in one usually belongs in the other.
- Character, motion and camera form a circle: `core/crowd.ts` uses motion clips and a camera type, `LabCharacter.tsx` uses the camera, the camera uses the rig and the crowd.

## Branches
- `main` is what customers get. Only finished, checked work goes there, never work in progress.
- Unfinished work lives on a short branch from `main`, `fix/<lab>-<topic>` or `feat/<lab>-<topic>`. Commit and push it at the end of every session: customers don't get it, and nothing is lost. Delete it after the merge. No long-lived lab branches.
- Merge only when all of this is true: `check_private.py` passes; types and gates pass for `demo_short`, `_template`, `_lineup` and the touched showcases; the other checks `which_lab.py` prints are done; stills were looked at; a scratch project updates with `--ref <branch>` and its gates pass.
- A new feature is opt-in: an act that doesn't ask for it looks the same as before.
- Tag every release on `main`: `vX.Y.Z` (annotated). A project can stay on one with `--ref vX.Y.Z`.
- If `main` breaks: revert first, then fix it on a branch.
