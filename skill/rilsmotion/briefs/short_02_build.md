# Short: build it (one 9:16 act)

You are the animation director and engineer for {{channel}} ({{hero_name}}). Project: {{project_root}}. Report in {{report_language}}; code and comments in English. You wrote this design and script yourself.

TASK: build {{short_code}} as ONE act `src/videos/{{act_id}}/` (start from src/videos/_template, FORMAT '9x16') until `GATES: PASS hard=0` and the stills look good. The script is APPROVED, don't change it: {{video_folder}}/script/{{short_code}}_marked.txt. Design: {{video_folder}}/DESIGN.md. ALREADY THERE, don't regenerate: public/{{act_id}}/voice.wav ({{voice_secs}} s including the 4 s tail) and src/videos/{{act_id}}/timeline.ts ({{shot_count}} shots).

READ FIRST: AGENTS.md; {{skill_dir}}/references/craft.md, gates.md, fix-up-front.md; extras.md if DESIGN.md has extras (never add any yourself); src/engine/lab/motion/README.md. COPY the structure of an approved act: {{quality_bar}}.

FROM THE START
- LIVELOOK exports (GROUND_AT, DOF_MIN 20, MOTION_BLUR); the motion and look labs stay on. SHORTS_UI captions, `PULSE = {reveal: '<shot>', pause: 0.8}` (seconds of real silence in the voice before it), `PACE = {design: '<path of DESIGN.md from the project root>'}`, KEY_PROPS (signature: {{hero_signature}}, plus the key prop), `breaks` before the reveal in sound.json, an effect on every gag (source: {{sfx_source}}), `"power": true` if there is an aura or a power move.
- seq() with 3+ steps per framed character per shot, cued on words; listeners react in turn; a new camera key every 2-4 s; hard cuts for short inserts. A power-up and the action after it are ONE take with a camera move, no hard cut; the aura stays on until the story ends it (`keep`, src/engine/lab/effect/README.md).
- Props and surfaces you draw yourself: declare them in solids.ts (OWN_PROPS / OWN_SUPPORTS, gates.md), so the gates check them.
- Check EVERY character's head against the frame edge. A prop in use is in the hand and moves on cues. Test visible story rules per frame.
- The hero looks exactly like the profile: {{hero_look}}; NEVER: {{hero_never}}.

SCENE mode (`Mode: SCENE` in DESIGN.md, `SPEAK` in timeline.ts): who talks gestures and is in the picture, the one who listens reacts; the wordless beats (`QUIET`) are the big action, with several new things to see and an effect or music in sound.json; `twist: '<beat>'` in PULSE; captions in the speakers' colours (SHORTS_UI).

STILLS: {{stills_how}}. Save them to {{video_folder}}/review/ and LOOK at them; fix until good.

You MAY add files (a new kit in its own folder in src/kits/ (src/engine/kits/README.md), props, effects) and lexicon rows (VERBS / NOUNS in src/cast/cast.ts). Do NOT edit an existing file in src/engine/: put what the engine lacks in the report. Do NOT change a region the STYLE gate locks. Do not render the full video, mix, record a voice, publish, commit, stop processes you did not start, or print secrets.

REPORT (~15 lines): last gate line, tsc, the stills you looked at and your verdict, files added, the reveal shot, open problems.
