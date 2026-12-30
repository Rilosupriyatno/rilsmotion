# Camera lab (experimental)

Opt-in camera options, written on a key in `takes.ts`. A key without them runs exactly as before.
Showcase: `VIDEO=_cameralab`, in every project, played by its own cast. Same act without the lab: `--props='{"camlab":false}'`.

```ts
K(R.hit, 'nara', 'MS', 8, 3, 40, {shake: {t: T('hit', 'bang'), amp: 40}})                  // a hit
K(R.walk, 'nara', 'MS', -10, 2, 40, {handheld: 0.6})                                       // operator noise
K(R.yard, 'nara', 'FS', 0, 7, 40, {truck: 2.2, ease: 'io'})                                // parallax
K(R.turn + 1.6, 'tomo', 'MS', -6, 3, 40, {move: 'whip', ramp: {peak: 2.5, span: 1.6}})     // whip + speed ramp
K(R.oh, 'nara', 'MS', 6, 3, 36, {pushIn: 1.55, ease: 'io'})                                // push-in
K(R.dread, 'nara', 'MS', 0, 4, 40, {dollyZoom: 'in', ease: 'io'})                          // vertigo
K(R.secret, ['nara', 'tomo'], 'MS', 0, 5, 30, {arc: 0, rack: {from: 'nara', to: 'tomo', t: T('secret', 'him')}})
```

| Option | What it does | Start with | Notes |
|---|---|---|---|
| `shake` | a hit that dies away, or a rumble (`hold: true`) | hit `amp` 36-44 px, 0.6 s; rumble 12-16 px, `hz` 8 | px on the 1920-high frame. `KICKS` stays the choice for a small landing bump |
| `handheld` | slow sway, aim correction, a little roll | 0.4-0.6 under dialogue, 1 = clearly hand-held | fades between keys of one take |
| `truck` | travels sideways past the subject, in metres | 1.5-2.5 m over 3 s, `el` 5-8 | needs something near the lens; `lock` 1 pins the subject, 0 never re-aims |
| `ramp` | story runs slow, fast through the whip, slow, and is back in sync | `peak` 2.4 (max 2.7), `span` 1.4-1.6 s | only on `move: 'whip'`; only visible if somebody moves |
| `pushIn` | subject scale at the end of the key | 1.4-1.6 over 2.5-3 s | `push` stays capped at 1.2; from MS, 1.55 ends at about MCU |
| `dollyZoom` | `'in'` = fov 22 to 64, `'out'` = the reverse, or `[from, to]` | 2.5-3.5 s | the solver holds the size; sets `push`, `arc` and `settle` itself |
| `posed` | `true`: people are framed as the motion lab draws them (crouch, lean, the stretched arm from FS on), not as if they stood upright | any key on somebody in a lab move, also a `whip` that lands on him | the solver and the gates otherwise see an upright person, so a head that ducks or a lunge leaves the picture (warning `move`). The frame follows with a short delay: for the fast part of a move (a burst, a leap up) take FS or a `prop:` box |
| `rack` | focus leaves at `t`, lands on `to`; a list for several pulls | `dur` 0.45-0.6 s, 2.5 m or more apart in depth | sets `dof` to 60 for the whole key unless given. The last pull must land 0.5 s or more before a hard cut, so start it about 1 s before (warning `camlab`) |

**Dolly zoom with two people.** `sub` is whoever keeps his size; everybody else changes. The effect needs the second one well behind the first (2 m or more):
```ts
K(R.doubt, 'nara', 'MS', 0, 4, 40, {dollyZoom: 'out', sx: -0.3, ease: 'io'})               // she stays, he behind her grows and closes in ('in': he shrinks away)
K(R.duel, ['nara', 'tomo'], 'MS', 0, 4, 40, {dollyZoom: 'in', ease: 'io'})                 // both side by side stay, the street behind them falls away
```
In the first form place the second one so that he is in the picture at both ends (`sx` moves the held person aside); look at the first and the last frame. Showcase: `vertigo2`.

## Rules
- Time is absolute real seconds, as in the rest of `takes.ts`.
- Noise is hashed from the frame clock: no `Math.random`, no `Date`.
- A ramp stays inside its staging beat. Voice and captions keep real time, so do not ramp over a word that is acted on its frame.
- Do not put anything near the lens in a `dollyZoom` or `whip` beat: it swells or sweeps over the picture.

## Switch and gates
| | `truck` `pushIn` `dollyZoom` `rack` `ramp` `posed` | `shake` `handheld` |
|---|---|---|
| render (default) | on | on |
| gates (default) | on | off |
| gates, `CAMLAB=full` | on | on |
| `camlab: false` / `CAMLAB=0` | off | off |

Unlike the motion lab, the gates do measure the five deliberate moves: they decide what is in the frame, and a checker that skips them would
pass a cropped face. Shake and handheld are left out because CROP and JITTER would report the effect itself; gate CAMLAB checks instead that
they do not push a single framed head out of the picture. Inside a ramp
every per-picture gate (CROP, OCCL, ACTION, FLICKER ...) reads the staging at the ramped story time, the frame the render shows. Only LOGIC walks the plain
story frames: a ramp shows the same story frames, so bodies overlap in the same places. As in any act, framing is not judged while the camera travels between two keys.

CAMLAB also fails a rack whose ends (people, hands, props, carts, cars, meters) are not staged, out of frame or too close in depth to read, and a `ramp`
on a key that is not a whip. It does not see a prop hidden behind something: look at that still.

## Limits
- Truck: the sets are dressed for the action in front; keep to about 2.5 m, and look at the edge of the set on a still.
- Ramp: motion blur is a few pictures averaged. Inside a ramp the shutter closes until they are at most 3 px apart (`shutter.ts`), so a face near the lens
  stays one face; the fastest frames are crisp instead of long smears, and the whip's own `blur` carries the speed.
