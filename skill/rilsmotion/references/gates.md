# Gates

`VIDEO=<id> npm run gates` must end `GATES: PASS hard=0` before any HD render. A waiver (`GATE_WAIVERS` in solids.ts) needs the user's OK and a reason; without a `why` it is ignored.

| Gate | Fails when |
|---|---|
| LOGIC / SAFE / MOTION | people or things pass through each other; touching things don't move together |
| FLOOR / FLOAT / SEAT / HANG | feet off the floor, a prop on nothing, hips not on a seat, somebody in the air with nothing holding them |
| CAMIN / CAMFACE | camera inside geometry or < 0.5 m from a face |
| MISS | a camera setup names somebody who is not in the staging |
| CROP / OCCL / FGBLOCK | the subject's face cut, hidden, or covered by somebody in front |
| STILL / STIFF | one hold > 20 s; > 30 % of framed time in holds > 8 s |
| TINY / PROP | subject under 15 % (9:16) / 10 % (16:9) of the frame height for 1 s; a KEY_PROP that never reads |
| CARD / DEPTH / CROWD | the flat rig seen too steeply; 2D cards near the lens; painted people big enough to read as people (rule below) |
| EXTRA | an extra without a story reason; too many for the shot, too big, in front of the cast, appearing or vanishing inside a take (`extras.md`) |
| ACTION / SCRIPT | the narrator says it, the picture doesn't show it (`check/lexicon.ts` VERBS, NOUNS; names and your own VERBS / NOUNS rows in `cast.ts`); people he speaks of (PEOPLE, DOES) are not there or do something else |
| FLICKER | somebody jumps > 0.4 m in one frame, acts flip-flop |
| PULSE | no change for 12 s, hook > 6 s, no pause before the reveal, reveal outside 60-88 %, no echo at the end; no `PULSE` in solids.ts (a 16:9 act without the reveal says `PULSE = false`) |
| LIVELOOK | set.tsx lacks `GROUND_AT`, `DOF_MIN` >= 15 or `MOTION_BLUR` |
| STYLE | a region you locked has changed (empty lock = passes), or can no longer be found. Your own files (a kit, a finished act) join the lock through `"files"` in `style_lock.json` (check_style.ts) |

FLOAT, SEAT, HANG, CROWD, DEPTH and the SCRIPT nouns only know the kota kit. (An act on your own version of that kit exports its supports in solids.ts: `export {kotaSupports as SUPPORTS} from '<your kit>'`.) In other sets the run prints `NOT CHECKED for this kit` with the shots:
check those by eye.

CROWD: other people are rigs (`kotaExtras`), never painted rows. A painted row fails when one of its people stands inside the frame at 7.5 % of the frame
height or more (9:16; 5 % in 16:9, half the TINY size) for 10 frames of a shot. Smaller is skyline and allowed; so are the figures painted into a `Ring` backdrop.
Fix: `kota: {scene: 'gang', crowd: 'rig'}`: no painted rows, and nobody else either. If the story needs people, add extras with a reason (`extras.md`). Without `crowd: 'rig'` the town scenes (`pasar`, `stasiun`, `gang`)
still draw the painted rows, so approved acts keep their pixels: such an act gets one waiver per shot (`{key: '<shot>', kind: 'CROWD', why: 'approved before the
gate counted'}`) with the user's OK. An act on your own kota kit (it exports `SUPPORTS`) is not measured unless solids.ts exports `CROWDS`, a function like `kotaCrowdCards`.

Warnings (EDGE and others) don't fail, but look at them. PACE warns about words/s, a late first word, long silences and slow camera changes
(numbers and reasons: craft.md, Pace), and about the script (below). When a review finds a new kind of flaw, add a lexicon row in `cast.ts`; a new gate is an engine change (report it to rilsmotion).

After the render: `flicker.py` (strobing, and z-fighting with a still or a moving camera; `Z-FIGHT` lines give frames and place, open those frames. Fast tumbling or flying counts as motion. It can miss z-fighting that is shorter than 0.8 s, smaller than about 0.5 % of the frame or between two similar colours), `look_check.py` (contrast, colour, detail, flat area against `src/style/look_ref.json`), `golden.py compare`.
When flat fails, look_check says where: the screen band, the worst seconds, and how many of them are dark. Mostly normal brightness means an untextured surface in that band (texture the set); mostly dark means the dim or night is too strong or too long. Fix what it names; don't guess.

**Script test** (`check_script.ts`; rules and command: `script.md`). Before the voice it runs on the marked script and FAILS on no question in the first 30 words, no script test table in DESIGN.md or half of
the sentences without a tag. In `npm run gates` the same test reads the recorded words and only warns (PACE), because the script is approved by then: facts only for > 8 s (16:9: 25 s), a sentence that repeats
an earlier one, filler, a rewind after the hook, a Short over 60 s without a reason, > 15 s after the reveal. `PACE = {design: '<path>/DESIGN.md'}` in solids.ts lets it read the tags and the reason.

## Review checklist (gates are necessary, not sufficient)
Open the contact sheets: hook, every gag, reveal, signature insert, ending. Is the story clear with the sound off? Is every head whole? Does each prop
read as what it is? Do hands hold things? Is any set empty or flat? Does the last shot mirror the first? Fix known flaws before showing the user.
