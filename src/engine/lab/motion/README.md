# Motion lab

Tempo gaits (sneak / walk / run), gravity (leap, fall, rise), dust, speed lines and landing kicks. ON by default for every act; `export const MOTION_LAB = false`
in its set.tsx gives the plain rig back, pixel-identical (such an act must not call `LabFx` / `labKicks` either: only the `motionlab` switch below turns those off). The locked rig is not edited; `LabCharacter` re-poses its element tree from outside.

## Use it in an act

```ts
// stage.ts: frames are absolute story frames (S('shot') + W('shot', 'word')); build clips at module level
import {chain, gait, leap, fall, rise} from '../../engine/lab/motion/clips';
export const HERO = chain(
  gait('nara', 'sneak', [-3.6, 0, 4.6], [-1.9, 0, 4.6], 0, 112, {expr: 'smirk', expr2: 'worried'}),
  gait('nara', 'run', [-1.9, 0, 4.6], [2.5, 0, 4.6], 112, 172, {expr: 'shock'}),
  leap('nara', [2.5, 0, 4.6], [4.2, 0, 4.6], 1.45, 180, {exprAir: 'surprised', exprHit: 'shock'}),
);
// in stage(f):  people: [HERO.at(f), ...]
// set.tsx
// nothing to switch on: Video.tsx uses the lab unless the act exports MOTION_LAB = false
// in SetAfter:  <LabFx events={HERO.events} f={f} cam={cam} />    // from lab/motion/fx
// takes.ts
export const KICKS: Kick[] = [...labKicks(HERO)];
```

| Call | What it does | Main options |
|---|---|---|
| `gait(who, 'sneak', from, to, f0, f1)` | crouched tiptoe, each step moves then holds; one stop to listen and look back | `step`, `listen: [step numbers]` (`[]` = none), `expr2` |
| `gait(who, 'walk', …)` | planted-foot walk | `step` |
| `gait(who, 'run', …)` | wind-up 9 f, burst, lean, long stride, skid 11 f, overshoot 16 f | `start: false` (at full speed from the first frame), `stop: false`, `step` |
| `gait(who, 'walk', …, {powered})`, `flash(who, from, to, f0, f1)` | a run or flash steps instead of a walk: "Powered up" below | `powered`, `hop`, `gone` |
| `leap(who, from, to, apex, f0)` | crouch, spring, hang, fast fall, squash, small rebound | `antic`, `hang`, `hard` 0..1, `hold`, `exprAir`, `exprHit` |
| `fall(who, at, y0, y1, f0)` | a beat of nothing, then gravity | `style: 'leaf'` + `frames`, `sway`, `swings`; `hard` |
| `rise(who, at, y0, y1, f0, f1)` | dip, pop off the ground, slows into a bobbing hover | `bob`, `exprAir` |

`leap` / `fall` last as long as gravity says: read `clip.impact` (hit frame) and `clip.f1`. Any `PersonP` field (`talk`, `gaze`, `view`,
`dir`, `expr` …) can be passed in the options. When `chain`ing, the end point of a clip must be the start point of the next.

## Powered up: he does not stroll
Somebody whose aura is on runs, or takes a **flash step** (a dip, gone for 3 frames, there again low and sliding), and the flame goes with him. In an act whose `format.ts` has `export const POWERED_MOVE = 'fast'` (the template has it) this is what `gait(who, 'walk', ...)` does by itself:
```ts
const UP = powerMove({who: HERO, p: A, f0: S.up + 6, go: GO, end: S.door - 16, keep: S.after + 60});   // first the power-up (`keep` = alight until then) ...
const WAY = gait(HERO, 'walk', A, B, S.door + 8, S.door + 46);                                         // ... then the gaits: this one is a flash step (short) or a run (room for one)
export const EFFECTS: Cue[] = [...UP.cues, ...stepCues(WAY)];                                          // afterimages and streaks of the flash steps, in the colour of the aura; nothing when he runs
```
- **Which one:** a run from 1.8 m on when the frames allow 0.32 m/frame or less, else a flash step; more than 2.4 m of flash step is a row of them (`hop`). Early, he stands and waits: give a gait only the frames it needs (a run: metres x 5 + 34; one flash step: 24, each further one 13).
- **Say it yourself:** `powered: 'run' | 'flash'` on the gait (works without an aura and without the switch), `flash(who, from, to, f0, f1, {hop, gone})`. He walks on purpose: `powered: false` on one gait, `travel: 'walk'` on `powerMove` / `sealMove`.
- Your own aura cue: `alight('nara', f0, f1, {color})` (`alight.ts`) before the gaits, and `at: onWho('nara')` on the cue.
- An act without the switch keeps its walk. Gate warning `effect` "walks with the power on" names it, a plain `act: 'walk'` too; "leaves nothing behind" = a flash step without `stepCues`.
- Dust and streaks come with `<LabFx events={WAY.events} .../>` like those of every gait. Camera: a `prop:` box over the whole way for flash steps, or follow him in a run.

## Numbers that work
- Sneak: at least 16 frames per 0.34 m step. Faster is not a sneak and passes the act's MOTION_BLUR speed.
- Run: 0.13 m/frame or more; speed lines start at 0.10. Frame it wide enough (WS or a prop box) or legs and lines are cropped.
- Hold the camera on a `prop:` box for leap / fall / rise. A camera that follows the person hides the height.
- `hard` ≥ 0.6 gives a camera kick; `leaf` defaults to 0.35 (no kick).

## Works / does not
- Works: listening stop, skid and overshoot, hang then fast fall, leaf fall, hover.
- Tried and dropped: toon balls with ink (looked like eggs); depth-writing dust (AO smeared dark on the suit); sliding the face past the
  ear for the look back (eyes landed on the hair), now the pupils do it.
- Limits: gaits are drawn for a side view (camera near az 0 or 180). Front/back works through foreshortened legs but is untested, and so is
  `walk`. `hold`, `basket`, `sit` and `tool` are not supported while a clip has the body. The checkers read `PersonP` (position, act),
  not the lab pose, so CROP / OCCL see an upright person.
- Gate HANG: `leap` / `fall` / `rise` do not set `float`, so they fail it. Flying acts use `flight.ts` below.
- `LabCharacter` depends on the child order of the locked `Character`. If that is ever changed, re-check a gait, a leap and a fall by eye.

## Acts whose people fly or hold things (`flight.ts`)
The clips above replace the whole body, so anything held through `reach` would come loose. `flight.ts` keeps the rig's own pose (`reach`,
`float`, gate FLIGHT) and only returns a height plus an overlay `{sq, dip, piv, vy}` to put on the person as `over`:
`popUp` (wind-up, pop, hover), `bump` (into a ceiling), `drop` (gravity + landing), `landing` (squash after any touchdown), `leafAt`.
- Props pinned with `charPts` must go through `labPoint(person, point)`, or they slip while the body squashes.
- Camera on a fast lift-off: `track: 3`. Descents: a locked `pos:` frame.
- Switch: `labOn()` (`flag.ts`). `--props='{"motionlab":false}'` for renders, `MOTIONLAB=0` for the gates.
  Both also drop `LabFx` and `labKicks`. The gates always measure the plain rig, so `MOTIONLAB=0` only takes the landing kicks out of the checked camera.
- Blur: `labShutter` shortens the shutter on the fastest frames so a face does not show double lines.
- `caption_check.ts` lists captions that sit on a face; `SHORTS_UI.top(f)` moves them.
- Dust must stay near white: the AO pass darkens any other colour in patches.

## Moves: anime acting (`moves.ts`)
Strong poses, dead holds and fast snaps instead of a body that sways all the time. Showcase: `VIDEO=_movelab` (every pose from the side and the front, the gestures, one beat per move), played by the project's own cast.
```ts
import {handAt, punchCombo, gesture} from '../../engine/lab/motion/moves';
const HIT = punchCombo(HERO, [-0.4, 0, 5], S.fight + 6);                    // a clip like a gait: HIT.at(f) in people, chain() with the others
export const EFFECTS: Cue[] = [{kind: 'light', f0: HIT.hit, f1: HIT.hit + 12, at: handAt(HIT, 'R'), i: 1.6, attack: 1}];   // HIT.marks.hit1 ... = more frames to hang things on
// set.tsx: <LabFx events={HIT.events} .../>   takes.ts: KICKS = [...labKicks(HIT)], shake: {t: HIT.hit / 30, amp: 22}
```
| Call | What it does | `marks` |
|---|---|---|
| `punchCombo` | jab, cross, rising uppercut with a late hold. It steps 0.38 m forward and strikes air. Against something solid (door, wall, person): `target: [x, y, z]`, the point that is hit, or metres ahead of `at`: every fist stops on it and the last blow is a straight one. Stand 0.45-0.9 m away (side view) | `hit1`, `hit2`, `hit` |
| `hitReact(who, at, frame, {dir, force})` | taken by a hit on `frame`: snaps back, stumbles, catches himself | `hit` |
| `slashDash` (`dist`) | sword crouch, gone for 2 frames, frozen follow-through, sheathe | `ready`, `slash` |
| `stretchPunch` (`reach`) | the arm winds back, shoots out, snaps home | `hit` |
| `beamMove`, `powerUp`, `sealsCast`, `casting` | gather and thrust; crouch, tremble, scream; five signs and the palm; a floating chant (needs `FLIGHT` in solids.ts) | `charge` `release`; `gather` `burst`; `seals` `release`; `chant` `release` |
| `gesture(who, at, f0, name)` | talking: `point`, `shrug`, `hips`, `facepalm`, `cross`, `beckon`, `rub`. Front view. `point` with `target: [x, y, z]` points at that place (side and height; the arm gets shorter when it points into the picture) | `hit` |
| `pose(who, at, f0, beats)` | your own: each beat goes `to` a pose of `POSES` (or your own shape) with `ease` `snap` / `ease` / `slow` / `cut`, `hold`, `over`, `tremble`, `go` | the beats' `mark` |

All take `view: 'side' | 'front'`, `dir`, `tempo`, `freeze` (frames held), `recover: false` (keep the last pose).
- **When the narrator says it (gate ACTION).** The story gates read `act`, not the pose, and a person in a move has `act: 'idle'`: "she pounds on the door" fails although she does. Say what the move is:
  `punchCombo(HERO, at, f0, {target: DOOR, act: 'push'})`, `gesture(HERO, at, f0, 'point', {act: 'point'})`. For the `*Move` functions of the effect lab: `{who, p, ...M.body(f), act: 'push'}`. Nothing changes in the picture. A verb the gate does not know: `VERBS` in cast.ts.
- **Every blow is seen**: `...impactOf(HIT, {on: DOOR, decal: 'crack'})` gives flash, sparks, streaks and the mark on the door (`../effect/README.md`, "A blow that lands").
- **Every blow is heard** with `"hits": true` in sound.json (`../sound/README.md`). `clip.blows` lists them: frame, force, the fist in the world. Your own beat: `blow: 0.8` (how hard), `blow: false` (only a pose); on a move `against`, `sound: false`.
- **Which one?** A move with its light in one call: the `*Move` functions of `lab/effect/moves.ts`. The bodies here bring no light, they are for fights, talking and moves you light yourself.
  Two names exist in both files (`beamMove`, `stretchPunch`; also `powerUp`): look at the import path.
- Frame the ground a move covers with a `prop:` box, or the stretched arm and the end of a dash leave the picture (warning `move`).
- Warning `move` "... goes into": a hand of a posed person is inside a box of `SOLIDS` (solids.ts) for 3 frames or more. Use `target`, or step back.
  A door that gives way: `during({to: HIT_FRAME}, ...LEAF)` in solids.ts takes the box away from that frame on, and `target: faceOf(LEAF, AT, 1.1)` puts the fists on the same box (both from `check/solid.ts`; gates.md).

## Pose fields for power moves
`LabPose` also has `stL` / `stR` (arm length), `fist` / `fistL` (hand size), `front` (right arm over the head, fist drawn with knuckles), `seal` (both hands as one
sign, `hands.ts`) and `hide`; from `moves.ts` `hL` / `hR` (hand shape of the rig; with `hR`, `front` shows that hand instead of the big fist) and `blade`. `joints.ts` tells where head and hands of a pose are (`labPts`); the picture, the cues and the gates share it.
