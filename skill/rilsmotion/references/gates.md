# Gates

`VIDEO=<id> npm run gates` must end `GATES: PASS hard=0` before any HD render. A waiver (`GATE_WAIVERS` in solids.ts) needs the user's OK and a reason; without a `why` it is ignored.

The report starts with `TO FIX` and `TO LOOK AT`: the kinds and shots. Then every flaw once, with its frames, the longest first; more than five warnings of one kind are summed up in one line (`GATES_ALL=1` lists all).
`warnings=` counts flaws, the frames they last are behind it.

| Gate | Fails when |
|---|---|
| LOGIC / SAFE / MOTION | people or things pass through each other; touching things don't move together |
| FLOOR / FLOAT / SEAT / HANG | feet off the floor, a prop on nothing (also your own, see below), hips not on a seat, somebody in the air with nothing holding them |
| CAMIN / CAMFACE | camera inside geometry or < 0.5 m from a face |
| CAMLAB | experimental camera options: a focus pull (to a person or a prop) that cannot read (soft `camlab`: one that lands under 0.5 s before a cut), a ramp off a whip, a shake that loses the head |
| EFFECT | experimental effects: a cue that cannot run, more at once than can be drawn, strobing impact frames. Soft `effect`: a face covered or washed out, an extra behind the flame, a hard cut that puts out an aura or leaves it behind, a power without sound |
| MISS | a camera setup names somebody who is not in the staging |
| CROP / OCCL / FGBLOCK | the subject's face cut, hidden, or covered by somebody in front |
| STILL / STIFF | one hold > 20 s; > 30 % of framed time in holds > 8 s |
| TINY / PROP | subject under 15 % (9:16) / 10 % (16:9) of the frame height for 1 s; a KEY_PROP that never reads |
| CARD / DEPTH / CROWD | the flat rig seen too steeply; painted 2D cards near the lens; painted people big enough to read as people (rule below) |
| EXTRA | an extra without a story reason; too many for the shot, too big, in front of the cast, in the path of an effect, brighter than the hero, appearing or vanishing inside a take (`extras.md`) |
| ACTION / SCRIPT | the narrator says it, the picture doesn't show it (`check/lexicon.ts` VERBS, NOUNS; names and your own VERBS / NOUNS rows in `cast.ts`); people he speaks of (PEOPLE, DOES) are not there or do something else |
| FLICKER | somebody jumps > 0.4 m in one frame, acts flip-flop |
| PULSE | no change for 12 s, hook > 6 s, no pause before the reveal (with `PULSE = {reveal, pause: 0.8}`: less real silence in the voice than that; without `pause` a music break is enough, and soft `pulse` warns when the voice hardly stops), reveal outside 60-88 %, no echo at the end; no `PULSE` in solids.ts (a 16:9 act without the reveal says `PULSE = false`) |
| LIVELOOK | set.tsx lacks `GROUND_AT`, `DOF_MIN` >= 15 or `MOTION_BLUR` |
| STYLE | a region you locked has changed (empty lock = passes), or can no longer be found. Your own files (a kit, a finished act) join the lock through `"files"` in `style_lock.json` (check_style.ts) |

FLOAT, SEAT, HANG, CROWD and DEPTH know a set through its kit's `surfaces.ts` (`src/engine/kits/registry.ts`). The kota kit has one; a kit of your own gets one too, and the act that uses it says `import '../../kits/<name>/surfaces';` in solids.ts.
A shot without a registered kit is printed as `NOT CHECKED, no registered kit on stage`: check it by eye. The SCRIPT nouns of the engine only know the kota kit; words for yours are `NOUNS` rows in `cast.ts`.
(An act on your own version of the kota kit exports its supports in solids.ts: `export {kotaSupports as SUPPORTS} from '<your kit>'`.)

### Your own props
A prop or surface the act draws itself (a score board, a plate, a bench of your own kit) is invisible to the gates until `solids.ts` declares it. It works in every set, with or without a registered kit:
```ts
import type {OwnProps, OwnSupports} from '../../engine/check/own';
export const OWN_PROPS: OwnProps = (st, f) => [
  {name: 'plate', p: platePos(f), h: [-0.02, 0.03]},                   // platePos: the same function set.tsx draws it with
  {name: 'score board', p: [1.6, 0, 4], h: [0, 1.5], r: 0.4}];         // h = lowest and highest point from p; r = footprint people walk round
export const OWN_SUPPORTS: OwnSupports = () => [{kind: 'top', x: [-0.6, 0.6], z: [4.2, 4.8], y: 0.75}, {kind: 'seat', x: [1, 2], z: [3, 3.5], y: 0.5}];
export const KEY_PROPS = [{name: 'score board', shot: 'final', min: 0.25}];
```
| Declared | Checked by |
|---|---|
| every own prop | FLOAT: rests on the floor, a kit or own surface, a `wall`, or is in a hand; falling is fine; `hangs: 'on two ropes'` says why it is in the air |
| with `r` | SAFE and MOTION: nobody walks through it. Fixed furniture may be a box in `LOGIC_SOLIDS` instead (LOGIC), one that can hide a face also in `SOLIDS` (OCCL, CAMIN) |
| named in `KEY_PROPS` | PROP: reads on screen; it follows the prop when it moves (a name in `PROPS` of takes.ts wins) |
| `OWN_SUPPORTS` | SEAT, FLOAT, and FLOOR (people on a stage or a step); added to the kit's surfaces, unlike `SUPPORTS`, which replaces them |

**A building or a wall of your own** goes into `SOLIDS` (hides faces, the camera stays out, hands stop at it) and `LOGIC_SOLIDS` (nobody walks through, no extra is placed in it), every one of them, not only the one the story plays at.
They are boxes along the axes; one that stands at an angle: `turnedBox('shop', [x, z], [width, depth], ry)` from `src/engine/check/solid.ts` (the same `ry` as the mesh; a wall with a door = two). They count for the whole act, unless you give them a time:

**A solid that is only there for a while** (a door until it opens, a crate that lands, a car of one beat): `during(when, ...boxes)` from the same file. `when` = `{from, to}` in story frames
(`to` not included), `{shots: ['<shot>']}`, both, or a function `(f) => boolean`.
```ts
import {during, surfacesOf, type Solid} from '../../engine/check/solid';
export const LEAF: Solid[] = [[1.2, 1.3, 0, 2, 4, 6, 'door']], OPEN = S('knock') + 40;   // S from core/clock. Frames and boxes the stage needs too go in a file of their own, not in stage.ts
export const SOLIDS = [...WALLS, ...during({to: OPEN}, ...LEAF)], LOGIC_SOLIDS = SOLIDS;
export const OWN_SUPPORTS: OwnSupports = () => surfacesOf(...during({to: OPEN}, ...LEAF));   // only if things hang on it or lie on top (FLOAT)
```
LOGIC, OCCL, CAMIN, the hand in a solid (`move`), FLOAT, `plan.ts` and the placing of extras all see it only then. The blow on it: `punchCombo(HERO, AT, f0, {target: faceOf(LEAF, AT, 1.1)})` (`faceOf`: same file).
Extras stand still for a whole take, so they keep clear of everything that is there at any moment of it. A misspelt shot name stops the gates.

That the narrator's word shows the prop (SCRIPT) is a row in `NOUNS` in `cast.ts`: `{say: 'plate', what: 'the plate', need: (st) => !!st.plate}`.
Not checked: whether it looks right, or whether a hand really closes round it. Look at a still.

CROWD: other people are rigs (`kotaExtras`), never painted rows. A painted row fails when one of its people stands inside the frame at 7.5 % of the frame
height or more (9:16; 5 % in 16:9, half the TINY size) for 10 frames of a shot.
Fix: take the row out. If the story needs people, add extras with a reason (`extras.md`); in kota with `crowd: 'rig'`. An act approved with painted rows of its own gets one waiver per shot
(`{key: '<shot>', kind: 'CROWD', why: 'approved before the gate counted'}`) with the user's OK. An act on your own kota kit (it exports `SUPPORTS`) is not measured unless solids.ts exports `CROWDS`, a function like `kotaCrowdCards`.

Sets are 3D. The engine's kits have no painted rows and no painted cards, so CROWD and DEPTH only speak about art of your own (`crowds`, `cards` in its `surfaces.ts`).
Warning `cast`: a row of `cast.ts` has an id with upper-case letters or signs (older casts). The full look finds faces by the id and leaves that one without its face light: rename the id.

Warning `flat2d`: the act or a kit of yours still imports `Card` or `Ring` from `layer2d`. It works, but it shows: build it from `src/engine/kits/assets` (README of the kits, "Assets").

Warnings (EDGE and others) don't fail, but look at them. PACE warns about words/s, a late first word, long silences and slow camera changes
(numbers and reasons: craft.md, Pace), and about the script (below). When a review finds a new kind of flaw, add a lexicon row in `cast.ts`; a new gate is an engine change (report it to rilsmotion).

After the render: `flicker.py` (strobing, and z-fighting with a still or a moving camera; `Z-FIGHT` lines give frames and place, open those frames. Fast tumbling or flying counts as motion. It can miss z-fighting that is shorter than 0.8 s, smaller than about 0.5 % of the frame or between two similar colours), `look_check.py` (contrast, colour, detail, flat area against `src/style/look_ref.json`), `golden.py compare`.
When flat fails, look_check says where: the screen band, the worst seconds, and how many of them are dark. Mostly normal brightness means an untextured surface in that band (texture the set); mostly dark means the dim or night is too strong or too long. Fix what it names; don't guess.

**Script test** (`check_script.ts`; rules and command: `script.md`). Before the voice it runs on the marked script and FAILS on no question in the first 30 words, no script test table in DESIGN.md or half of
the sentences without a tag. In `npm run gates` the same test reads the recorded words and only warns (PACE), because the script is approved by then: facts only for > 8 s (16:9: 25 s), a sentence that repeats
an earlier one, filler, a rewind after the hook, a Short over 60 s without a reason, > 15 s after the reveal. `PACE = {design: '<path>/DESIGN.md'}` in solids.ts lets it read the tags and the reason.
**SCENE mode** (`Mode: SCENE` in DESIGN.md, `SPEAK` in timeline.ts): the test is another one (`script.md`, section 7 and "The check"). In the gates PACE then expects 0.8-1.6 words/s and accepts the silences written in the script, PULSE asks for no echo of the
first sentence, and `PULSE = {reveal, pause, twist: '<beat>'}` names the picture's own twist. What a character says in quotation marks need not be on screen (SCRIPT); what the narrator says must.

## Review checklist (gates are necessary, not sufficient)
Open the contact sheets: hook, every gag, reveal, signature insert, ending. Is the story clear with the sound off? Is every head whole? Does each prop
read as what it is? Do hands hold things? Is any set empty or flat? Does the last shot mirror the first? Fix known flaws before showing the user.
