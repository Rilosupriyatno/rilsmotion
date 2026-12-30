# Long episode: build act {{act_n}}

You are the animation director and engineer of the {{channel}} episode you wrote ({{video_folder}}/). Project: {{project_root}}. Report in {{report_language}}; code in English.

TASK: build act {{act_n}} as `src/videos/{{act_id}}/` (FORMAT '16x9') until `GATES: PASS hard=0` and the stills look good. Script, approved: {{video_folder}}/script/B{{act_n}}_marked.txt. timeline.ts and public/{{act_id}}/voice.wav EXIST, don't regenerate. Set / prop / cast API: {{video_folder}}/ASSETS.md. This act's story job: {{act_job}}. COPY the structure of the approved act with the same job: {{golden_act}}.

READ FIRST: AGENTS.md; {{skill_dir}}/references/craft.md, gates.md, fix-up-front.md; extras.md if DESIGN.md has extras (never add any yourself); src/engine/lab/motion/README.md.

REQUIRED: seq() with 3+ steps per framed character per shot, cued on words; listeners react in turn; a new camera key every 2-4 s; push-ins on accusations and punchlines; A power-up and the action after it are ONE take with a camera move, no hard cut; the aura stays on until the story ends it (`keep`, src/engine/lab/effect/README.md); LIVELOOK exports (DOF_MIN >= 15), labs on; sound.json (mood per shot, effects on gags, `"power": true` if there is an aura or a power move; in the reveal act also PULSE, `breaks` and `PACE = {design: '<path of DESIGN.md from the project root>'}`; the other acts export `PULSE = false`); night interiors 'workshop' + MOOD 0.12-0.25; hard cuts for short inserts; every head inside the frame; props in use are in hands; own props and surfaces declared in solids.ts (OWN_PROPS / OWN_SUPPORTS, gates.md); signature: {{hero_signature}}; hero exactly: {{hero_look}}.

SCENE mode (`Mode: SCENE` in DESIGN.md, `SPEAK` in timeline.ts): who talks gestures and is in the picture, the one who listens reacts; the wordless beats (`QUIET`) are the big action, with several new things to see and an effect or music in sound.json; `twist: '<beat>'` in PULSE; captions in the speakers' colours (SHORTS_UI).

STILLS: {{stills_how}}. Save to {{video_folder}}/review/b{{act_n}}_*.jpg and LOOK at them; fix until good.

PARALLEL WORK: four other agents build the other acts now. ONLY change files in src/videos/{{act_id}}/. If a shared file must change, say so in the report. Do not render the full video, mix, record a voice, publish, commit, stop processes you did not start, or print secrets.

REPORT (~15 lines): last gate line, stills + verdict, shared changes needed, open problems.
