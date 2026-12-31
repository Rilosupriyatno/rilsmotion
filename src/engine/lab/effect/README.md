# Effect lab (experimental)

Anime aura and magic, opt-in. An act exports a list of cues from `stage.ts`; the renderer draws them. An act without `EFFECTS` mounts nothing.
Showcase: `VIDEO=_effectlab`, in every project, played by its own cast (one beat per effect, all in one move, then one beat per power move, then a run into a flash step and an aura that lasts through flash steps, cuts and a run, blows and their marks). Same act without: `--props='{"effectlab":false}'`; gates: `EFFECTLAB=0`.

```ts
// stage.ts: frames are absolute story frames, like everything else here; `at` is a point or (f) => point
import {type Cue, windUp} from '../../engine/lab/effect/cues';
const GO = S.power + 70;                                                                        // the release
export const EFFECTS: Cue[] = [
  {kind: 'dim', f0: GO - 60, f1: GO + 60, at: [0, 0, 5], k: 0.75, attack: 40},                  // the world goes dark, so light reads
  {kind: 'charge', f0: GO - 60, f1: GO, at: [0, 0.5, 5.35], still: 9},                          // 1 anticipation
  {kind: 'shock', f0: GO, f1: GO + 26, at: [0, 0.5, 5], radius: 4.5, amp: 40, impact: true},    // 2 shockwave
  {kind: 'aura', f0: GO, f1: GO + 70, at: [0, 0, 5], attack: 3},                                // 7 curl noise
];
// in stage(f), on the person:  over: windUp(f, GO - 60, GO)        (crouch, tremble, still, stretch; needs the motion lab)
// takes.ts, on the key:        shake: {t: GO / 30, amp: 40}        (camera lab; t is REAL seconds)
```

| Effect | Cue | Start with | Notes |
|---|---|---|---|
| anticipation | `charge` + `windUp` | 55-65 frames, `still` 8-9 | lines fall in faster and faster, then nothing moves. The stillness sells the hit: do not cut it below 6. Keep `at` at the belly, 0.35 m in front |
| shockwave | `shock` | 26 frames, `radius` 3-4.5 m, `amp` 22 (small) / 40 px | bends the picture and draws a torn ring on the ground (`ground: false` = air only). `n: [-1, 0, 0]` stands the ring up in the air at `at`, facing that way: a fist on a door, a blade on a shield (below). `impact` = 2 two-tone frames, once per scene |
| flipbook | `sheet` | 48 frames `on: 3`, or 24-32 `on: 2`; `size` 1.2-2.1 m | 16 drawings baked from a small curl-noise simulation. Keep `at` y at half of `size` or higher, or the ground cuts it flat. `sheet: 'smoke'` = no fire, no light |
| dynamic light | `light` | `i` 1.2-2, `range` 3-5 m | flat light bands plus a rim on the side of the light. `orb: 0.07` draws the source; `back` = from behind, rim all round. Bolts, auras, charges and bursts light by themselves |
| burn decal | `burn` | `radius` 0.5-0.8 m, `hot` 50, `fade` 26 | glowing cracks cool, the soot stays, then breaks up. `n` = surface normal (default: ground) |
| branching bolts | `bolt` (`at` -> `to`) | 9-18 frames, `branches` 6, new drawing every 3 | strike 2-3 times, uneven gaps. Put a `burn` under it |
| curl noise | `aura`, `flow` | aura 1.7 x 2.3 m, `power` 0-1 (thin) or 1.5-2.5 (thick); flow `n` 12, `radius` 1.1 | flame coat, ribbons, motes. Ribbons go faint where they would cross the face. `power` > 1 is the anime power-up: a steady egg of flame (widest at the shoulders, pointed above the head) with sharp tongues that run up its edge, a second coat behind, cel bands with a white rim and a white-blue core round the person, quick surges, more motes, sparks up the sides and a ring with streaks at the feet. Its light grows slower than the picture, so faces keep their colour. **At `power` 2 the size is the egg of flame itself** (about 1.15 `w` wide and 1.05 `h` tall), not a thin glow round the person, and the tongues reach higher. On 9:16 stay at or under `w` 1.9, `h` 2.5 for a person of scale 1 (w 2.4, h 3.2 swallowed the top half of the frame); bigger needs a wider shot |
| refraction | `haze` | `radius` 1.1-1.3 m, `amp` 34-46 px | only bends what is behind `at`; needs lines behind it (houses, poles), invisible on a plain wall |
| frost spread | `frost` | `radius` 1.5-1.9 m, `grow` 50-60 | ice plates freeze one by one, ferns run ahead. Walls: `n: [0, 0, 1]`, `at` on the surface |
| (helper) | `dim` | `k` 0.6-0.8, 0.95 = night | most effects look weak in full daylight without it |
| beam | `beam` (`at` -> `to`) | `width` 0.2 m, `reach` 6, 45 frames | ball at the hands, boiling shaft, coils round it. `tail` 0.6 m = a flying shot instead (`reach` 22 = its flight time). `light` 1 = how much it lights people and set |
| crescent | `slash` | swing: 9 frames, `thick` 0.26; flying: add `to`, 30 frames | without `to` it is the smear of the arm, with `to` the wave that leaves. `tilt` in rad |
| magic circle | `circle` | `radius` 0.95 on the ground, 0.45 at the hand; `grow` 34 / 12 | draws itself, then turns (`spin`). `n` = the way it faces; `[0.75, 0, 0.66]` shows an upright one as an ellipse in a side view |
| cracks | `crack` | `radius` 1.6 m, `grow` 34, `hot` 200 | a decal like `burn`, counts in the same 8 |
| soot | `scorch` | `radius` 0.4-0.9 m, `hot` 60 | blown soot with long rays and a few embers; no glowing cracks. Marks of a blow: "A blow that lands" |
| contact | `hit`, `sparks`, `streaks` | made by `impact()` | flash with a double ring; thick sparks and chips; lines from the edge of the picture |
| stones | `debris` | `n` 18, `radius` 1.15, `rise` 1.5 m | float up, fall in the last `drop` frames. None in front of the person |
| speed lines | `rush` (`at` -> `to`) | 7-9 frames, `radius` 0.2-0.5 m | start them 0.45 m ahead of the body or they cross the face |
| afterimages | `ghost` (`at` -> `to`, `who`, `pose`, `view`) | 20 frames, `n` 3 | the person's own drawing (hat, hair, clothes) in one pose and three tones of the colour, tearing into strips. No face |

Common: `cut: 'ok'` (a camera cut may break this one, see "Through a cut"), `sound` (`false` or a kind; how powers are heard: `../sound/README.md`), `color` (one per power, saturated: `#3f9dff`, `#a45cff`, `#ff7a1f`), `seed`, `on` (new drawing every n frames, default 2).
`force` (0.5 a jab, 1 heavy) = a blow lands here: only heard, `"hits"` in `../sound/README.md`.
Limits per frame: 6 lights (the strongest win), 8 decals, 3 hazes, 3 shock rings.

## Power moves
**An act calls the `*Move` functions**: `beamMove`, `powerMove`, `slashMove`, `spellMove`, `punchMove`, `flashMove`, `sealMove`. They need the motion lab, not the look lab: an approved
act from before the labs keeps `LOOK_LAB = false` in its `set.tsx` (its look stays) and drops only `MOTION_LAB = false`.

`moves.ts` (this folder's; `lab/motion/moves.ts` has bodies without light: fights, gestures, a pose library) gives both halves of a move: the body (a pose of the whole rig, so it replaces `over`, `act` and `view` while it runs) and the cues, scaled to
whoever makes it.

```ts
import {beamMove} from '../../engine/lab/effect/moves';
const P: V3 = [-0.75, 0, 5], M = beamMove({who: HERO, p: P, f0: GO - 44, go: GO, view: 'side', dir: 1, color: '#3f9dff'});
export const EFFECTS: Cue[] = [...M.cues];
// stage(f):  {who: HERO, p: P, view: 'side', dir: 1, act: 'idle', ...M.body(f)}
```

`view: 'side'` throws to the left or right (`dir`). `view: 'front'` comes at the camera, turned three-quarter toward `dir`; `turn: 0` = straight.
`aim` = where it flies, in metres from the hand. `light` (beam only) = how much it lights the caster and
the target; the default 1 keeps a face under the gate's limit, with a thick aura too.
Only for an act that writes its own cues: the bodies alone, without any light (`castBeam`, `powerUp`, `castSlash`, `castSpell`, `stretchPunch`, `flashStep`, `handSeals`). So `flashStep` is just
the body of `flashMove`. `handOf` says where the hand of a body is.

| Move | Call | Start with | Side | Front | In the spirit of |
|---|---|---|---|---|---|
| gather, hold, release | `beamMove` | 40-44 frames to `go` | hands to the hip, then a shaft across the picture | the shaft comes past the lens | Dragon Ball |
| power up | `powerMove` (needs `end`) | 50 frames; front and `turn: 0` unless told otherwise | chest out, head back, arms flung behind | fists down, shaking harder, then arms wide. Stones and cracks come before the burst | Dragon Ball |
| flying slash | `slashMove` | 24 frames, the shortest wind-up | arm back over the head, the body falls into the cut | cut across the body, the crescent grows toward the lens | Bleach |
| chant and circle | `spellMove` | 50-60 frames, calm, no crouch | circle at the palm seen as an ellipse, 3 shots through it | circle flat to the camera, the shots are balls | Mushoku Tensei |
| stretch punch | `punchMove` | 26 frames | `len` 2.7 = arm length | `len` 9 = size of the fist, drawn with knuckles | One Piece |
| flash step | `flashMove` (`from`, `to`; the body gives `p`) | `gone` 4 | low and sliding to a stop | `to` may be nearer to the camera: far away, then right here | Bleach, Naruto |
| hand seals | `sealMove` (`seals`: any row of `SEALS`) | 9-10 frames per sign, `still` 8 | same signs in front of the body | medium shot, then cut wide for the burst | Naruto |

- Hand seals: `ball`, `spire`, `fan`, `cross`, `window`, `horns`, `slab`, `claws` (`engine/lab/motion/hands.ts`). Each is one drawing of both hands with its own
  outline. Below 7 frames per sign the row turns into flicker. Put neighbours with different outlines next to each other; `sealAt` gives the sign for a sound cue.
- Expression `shout` (a wide open mouth, any act: `expr: 'shout'`) is peak-only, like `rage`.
- Stretch punch: the burst starts two frames after the fist arrives and stays behind it. Keep that order in your own cues or the fist drowns in light.
- **At the point of contact**: the ring lies on the ground unless `n` says how it faces. `at: handAt(HIT, 'R')` (`lab/motion/moves.ts`) is where the fist is; with `n` the ring stays where it struck when the hand leaves:
  (ready-made, with everything else of a heavy hit: "A blow that lands")
  `{kind: 'shock', f0: HIT.hit, f1: HIT.hit + 24, at: handAt(HIT, 'R'), n: [-1, 0, 0.35], radius: 0.9, amp: 26}`. A little toward the camera (z), or a ring in profile is a line.
- **Run into a flash step**: the run ends where the step begins, at full speed, and hands its last pose over. `ante` = frames of dip before he is gone:
  ```ts
  const RUN = gait(HERO, 'run', [-2.6, 0, 5], FROM, S.dash, GO - 4, {start: false, stop: false}), STEP = flashMove({who: HERO, from: FROM, to: [0.75, 0, 5], go: GO, ante: 4, lead: RUN});
  // stage(f):  f < RUN.f1 ? RUN.at(f) : {who: HERO, act: 'idle', ...STEP.body(f)}
  ```
- Frame the ground the move covers, not only the person: `PROPS = {lane: [[0, 0.7, 5], [1, 0.7, 0.2]]}`, `K(t, [HERO, 'prop:lane'], 'FS', ...)`.
- Gates: `MOVE` (hard) = a beam or charge that starts away from every hand; `move` (soft) = head or hand of a posed person off screen for 6 frames. The camera
  solver and the other gates still see the act's own pose: they do not know that somebody crouches or reaches.

What is left when something is switched off:

| Off | Body | Light |
|---|---|---|
| effect lab | the act's own pose; a flash step walks | none |
| motion lab | same; `powerMove` plays the rig's own `flex` and `cheer` | cues marked `body: true` (all moves but `powerMove`) are not drawn; everything else plays |
| look lab | unchanged | unchanged |

An act that exports `MOTION_LAB = false` from its set must not use moves: the cues only look at the `motionlab` switch, so the light would play round somebody who stands still.

## A blow that lands
One call gives a hit its weight and the mark it leaves (`impact.ts`): flash and double ring, sparks and chips, streaks, a burst and its smoke, light, a push of the picture, all scaled by `force`. Showcase: `door`, `after` (wall), `marks` (ground).
```ts
import {impact, impactKicks, impactOf} from '../../engine/lab/effect/impact';
const HIT = punchCombo(HERO, AT, S.door + 6, {target: faceOf([DOOR], AT, 0.7)});                      // DOOR: its box in solids.ts, also a `during` one
export const EFFECTS: Cue[] = [
  ...impactOf(HIT, {on: DOOR, decal: 'crack', stay: TOTAL}),                                            // every blow of the clip: frame, place and force come from it
  ...impact({f: LANDS, at: [0.4, 0, 5], on: 'ground', force: 1.4, decal: 'scorch', color: BLUE})];      // anything else that hits: a landing, a stone, a shot
// takes.ts:  export const KICKS = impactKicks(EFFECTS);                                                // a short bump per blow, as hard as it is (instead of labKicks of the same clip)
```
| Option | |
|---|---|
| `force` | 0.5 a jab, 1 heavy, 1.4 the last one. From 0.7 streaks, from 0.8 burst and smoke |
| `decal` | `'crack'` (default with `on`), `'burn'` glowing cracks that cool to soot, `'scorch'` blown soot, `false` none. `radius` in m |
| `on` | the solid that is hit, or `'ground'`. The mark is painted on that box only (never on the arm in front of it), goes round its corners, and disappears with it when it is `during` something. Without `on`: `n` = the way the surface faces, and no mark unless you name one |
| `stay`, `fade` | the story frame until which the mark stays (default 6 s, `TOTAL` = for good, through cuts), then `fade` frames (60; 1 = gone at once) |
| `streaks`, `freeze` | without the lines; with the 2 two-tone frames (once per scene) |

- `impactOf(..., {each: (b, i) => ({decal: ['scorch', 'burn', 'crack'][i]})})` changes single blows, `false` drops one. `punchMove({..., impact: {on: DOOR}})` puts it in place of the stretch punch's own burst.
- **Show the mark.** Struck from the side, a wall turns its edge to the camera, and a thick aura covers it: cut or move to it when he has stepped back, 40-55 degrees round (`az`), or let him strike within half a radius of the front edge. Light walls show soot, dark ones cracks and `burn`.
- By hand: a decal cue takes `solid: DOOR` as well; `faceNear(DOOR, at)` gives the point and `n`.
- Heard by itself with `"hits": true` (`../sound/README.md`).

## What a beam hits
In an act whose `format.ts` has `export const BEAM_HITS = 'stop'` (the template has it; an act without it keeps its picture) a beam and a flying shot end at the first body of the cast, box of `SOLIDS` or
ground on their way (`strike.ts`). Nothing to time: at the frame the head arrives come the flash, rings, sparks and light of `impact()`, as hard as the beam is wide, then it keeps splashing until it ends.
```ts
const M = beamMove({who: HERO, p: P, f0: GO - 44, go: GO, dir: 1});                      // whoever stands in the way is thrown back and slides; the end of the beam stays on him
beamMove({..., hit: {react: 'hold'}});                                                   // he braces himself and keeps his place
beamMove({..., hit: {decal: 'crack', stay: TOTAL, force: 1.3}});                         // on a wall or the ground: the mark ('burn' by default, false = none) and how long it stays
beamMove({..., pierce: true});                                                           // it goes through on purpose
```
- `hit: {react: false}`, or a lab pose of the act on him at that moment (`hitReact`, a guard): the act plays it. The beam still ends at him.
- He stays where he was pushed until the next take, and not further than the next wall or person. Frame that ground (about 0.6 m) with a prop.
- Same options on `spellMove` and on a `beam` cue. Own cue: `by: HERO` = who throws it, `at` in front of the hands: `handAt(CLIP, 'both', [0.2, 0, 0.04])`.
- An extra on the line jumps out of the way just before; the crowd finds places the beam is not drawn across. No target in the way: as long as `aim` says.
- Heard as a contact with `"hits": true`. Camera: `shake` on the key as before.
- A target at 1.4 m or more shows some shaft; nearer it is a ball between two people.

## Through a cut: the flame belongs to him
Somebody who powers up stays alight until the story puts it out. An aura that goes dark because the picture changes looks like a mistake, and it is one: the move ends with its pose, `go + 40` or `end + 20`, and stays where he stood.
1. **Better no cut.** The power-up and what he does with it are one take: leave the next beat out of `TAKES` and move the camera with a key at its start. Follow (`move: 'dolly'` to him and his goal), orbit (`'arc'`), `truck`, `pushIn`, a whip with a `ramp`.
2. **`keep: <story frame>`** on `powerMove` and `sealMove`: the flame and the dark last until then and go with him, through walks, beats and hard cuts. It is one cue, so strength and phase run on. End it where the story does: when he lets go, gets hit, or it has done its work.
3. **He does not walk while he burns**: he runs or flash-steps, by itself in an act with `POWERED_MOVE = 'fast'` (format.ts); the flash steps get their light from `...stepCues(<clip>)`. How, and how to let him walk: `../motion/README.md`, "Powered up".
4. Your own cues: `at: onWho('nara')` (`follow.ts`; second argument = metres off his feet) instead of a point, `f1` = the real end.
```ts
const UP = powerMove({who: HERO, p: P0, f0: S.up + 6, go: GO, end: S.door - 16, keep: S.after + 60});          // stage.ts: he is at the door in the beat `door`, alight
{name: 'up', keys: [K(R.up, HERO, 'WS', 0, 7, 40), K(R.door, 'prop:path', 'FS', -6, 5, 40, {move: 'dolly', lead: 0.1, dur: 1.2})]},      // takes.ts: `door` has no take of its own
```
Gate `effect` (a warning) names every hard cut that puts out a flame while he is still in the picture, or leaves it behind at the old place. `cut: 'ok'` on the cue = meant.

## Bystanders
Only when the story needs witnesses, and few: the rules are in the skill, `references/extras.md`. They are rigs from `kotaExtras`; `reactTo` makes them react:
```ts
import {reactTo} from '../../engine/lab/effect/react';
const kota: KotaProps = {scene: 'gang', crowd: 'rig'};                                 // no painted rows
const WITNESS = {why: 'witnesses: their fright shows how strong it is', count: 2};
if (n === 'duel') P.push(...reactTo(kotaExtras(kota, f, P.map((p) => p.who), WITNESS), EFFECTS, f));   // after autoGaze(P, []), or the cast looks round at them
```
The reaction is read from the cues, nothing to time. They stare while a power gathers (`charge`, `circle`, `crack`, thin `aura`), then react, each kind of cue in its own way
(forearm over the eyes in the wind of a beam, ducking under a shot, a double-take at a flash step), and watch in awe when it is over. A `mood` in the extras replaces that
last part, and people who `flee` are left alone:

| cue | when it reaches him |
|---|---|
| `shock`, `sheet` (burst), `bolt`, thick `aura` (`power` > 1), standing `beam` | at once, a little later the further off he is; a beam and a thick aura keep blowing on him for about a second |
| flying shot (`beam` with `tail`), flying `slash` | as it passes him; his eyes follow it |
| `rush` (stretched punch, flash step), `ghost` (flash step) | with the wind; after a flash step they look from the old place to the new one |

Full force up to about 3 m, gone at about 8; further off only the face reacts. Everybody has his own delay (up to `delay` 8 frames) and his own pose. Short, then they are background again. Options: `strength` 0.85, `back` 0.35 m, `delay`, `seed`.
- The colour on them comes from the same lights as on the cast, as far as the light's `range` (about 3-4 m): the front row takes it, the back rows hardly.
- `power` 2 fills a 9:16 frame and hides whoever stands behind it (warning `effect`). Beside the flame (`at`), a wider shot, or `clear: 0.8` on `powerMove` / `sealMove` / the aura: its inside turns to glass, the rim stays. In the showcase: `power2`.
- Needs the motion lab. With `effectlab` or `motionlab` off they stand and chat as usual.

## How it works
One pass (`pass.ts`) between the lens blur and the tone curve. Effects live in their own transparent layer, hidden by the main depth buffer, so
they get no AO smudges, world ink or background blur, but the same grade as the rest. Decals are projected from depth onto whatever surface is
there. Lights act on the finished picture: no shader recompile, and the unlit 2.5D people are lit like the set.
Simulations (`bake.ts`) are computed once with fixed seeds: no files, no dependencies. Noise is hashed from frame and seed: no `Math.random`, no `Date`.

## Works / does not
- Works: aura, bolts, frost, wind-up + shock + impact frames, scorch, all seven power moves.
- **Tested body scale: 0.66 to 1.05**, which is the smallest and the largest of the demo cast and the townsfolk (`chars/folk.ts`), so children, short adults and tall ones. Every `*Move` from the side and
  the front with gates and stills, on 0.66 / 0.68 and 1.04 / 1.05. Below 0.9 `beamMove` makes the ball smaller and holds it further out, clear of the big head; flight paths drop less. Outside the range, or with a big `wide`,
  hat or `headK`: look first. `REMOTION_SHOWCASE=<id>,<id> VIDEO=_effectlab npm run gates` (stills and renders too) plays the showcase with any two bodies.
- Beside a caster under about 0.85, grown-up witnesses are too big for gate EXTRA: leave them out or put them far back.
- Weak: refraction alone (support it with dim or an aura); front view of `flashMove` with a short distance (the afterimages overlap).
- Own cues on a small body: scale `width`, `radius` and heights by `LOOKS[who].scale`, and keep a beam's ball clear of the mouth.
- `windUp` replaces `over`: do not combine it with a `flight.ts` move on the same frames. Like the rest of the motion lab, gates see an upright person.

## Gate EFFECT
Fails: a cue that ends before it starts, more decals / hazes / rings than can be drawn, impact frames closer than 10 frames (strobing), a mark with `solid` that is not on that solid or when it is not there.
Also fails: a beam past the middle of somebody of the cast, or through a solid, for more than 2 frames without `pierce: true` (only a warning without `BEAM_HITS`).
`MOVE` / `move`: see Power moves.
Warns (`effect`): a burst or charge over a framed face, or light that washes it out, for 12 frames or more; an extra behind a thick aura, or with a beam drawn across him; a beam that starts inside the one who throws it; a hard cut that breaks an effect ("Through a cut"); a power in a shot without any sound (`../sound/README.md`); somebody who walks with the power on, a flash step without afterimages; a mark on no surface the gates know, or on a side the camera never sees.
