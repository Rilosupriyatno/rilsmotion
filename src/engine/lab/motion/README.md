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
| `leap(who, from, to, apex, f0)` | crouch, spring, hang, fast fall, squash, small rebound | `antic`, `hang`, `hard` 0..1, `hold`, `exprAir`, `exprHit` |
| `fall(who, at, y0, y1, f0)` | a beat of nothing, then gravity | `style: 'leaf'` + `frames`, `sway`, `swings`; `hard` |
| `rise(who, at, y0, y1, f0, f1)` | dip, pop off the ground, slows into a bobbing hover | `bob`, `exprAir` |

`leap` / `fall` last as long as gravity says: read `clip.impact` (hit frame) and `clip.f1`. Any `PersonP` field (`talk`, `gaze`, `view`,
`dir`, `expr` …) can be passed in the options. When `chain`ing, the end point of a clip must be the start point of the next.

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

## Pose fields for power moves
`LabPose` also has `stL` / `stR` (arm length), `fist` / `fistL` (hand size), `front` (right arm over the head, fist drawn with knuckles), `seal` (both hands as one
sign, `hands.ts`) and `hide`. `joints.ts` tells where head and hands of a pose are (`labPts`); the picture, the cues and the gates share it.
