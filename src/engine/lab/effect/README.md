# Effect lab (experimental)

Anime aura and magic, opt-in. An act exports a list of cues from `stage.ts`; the renderer draws them. An act without `EFFECTS` mounts nothing.
Showcase: `VIDEO=_effectlab` (one beat per effect, all in one move, then one beat per power move). Same act without: `--props='{"effectlab":false}'`; gates: `EFFECTLAB=0`.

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
| shockwave | `shock` | 26 frames, `radius` 3-4.5 m, `amp` 22 (small) / 40 px | bends the picture and draws a torn ring on the ground (`ground: false` = air only). `impact` = 2 two-tone frames, once per scene |
| flipbook | `sheet` | 48 frames `on: 3`, or 24-32 `on: 2`; `size` 1.2-2.1 m | 16 drawings baked from a small curl-noise simulation. Keep `at` y at half of `size` or higher, or the ground cuts it flat. `sheet: 'smoke'` = no fire, no light |
| dynamic light | `light` | `i` 1.2-2, `range` 3-5 m | flat light bands plus a rim on the side of the light. `orb: 0.07` draws the source; `back` = from behind, rim all round. Bolts, auras, charges and bursts light by themselves |
| burn decal | `burn` | `radius` 0.5-0.8 m, `hot` 50, `fade` 26 | glowing cracks cool, the soot stays, then breaks up. `n` = surface normal (default: ground) |
| branching bolts | `bolt` (`at` -> `to`) | 9-18 frames, `branches` 6, new drawing every 3 | strike 2-3 times, uneven gaps. Put a `burn` under it |
| curl noise | `aura`, `flow` | aura 1.7 x 2.3 m, `power` 0-1 (thin) or 1.5-2.5 (thick); flow `n` 12, `radius` 1.1 | flame coat, ribbons, motes. Ribbons go faint where they would cross the face. `power` > 1 is the anime power-up: a steady egg of flame (widest at the shoulders, pointed above the head) with sharp tongues that run up its edge, a second coat behind, cel bands with a white rim and a white-blue core round the person, quick surges, more motes, sparks up the sides and a ring with streaks at the feet. Its light grows slower than the picture, so faces keep their colour |
| refraction | `haze` | `radius` 1.1-1.3 m, `amp` 34-46 px | only bends what is behind `at`; needs lines behind it (houses, poles), invisible on a plain wall |
| frost spread | `frost` | `radius` 1.5-1.9 m, `grow` 50-60 | ice plates freeze one by one, ferns run ahead. Walls: `n: [0, 0, 1]`, `at` on the surface |
| (helper) | `dim` | `k` 0.6-0.8, 0.95 = night | most effects look weak in full daylight without it |
| beam | `beam` (`at` -> `to`) | `width` 0.2 m, `reach` 6, 45 frames | ball at the hands, boiling shaft, coils round it. `tail` 0.6 m = a flying shot instead (`reach` 22 = its flight time) |
| crescent | `slash` | swing: 9 frames, `thick` 0.26; flying: add `to`, 30 frames | without `to` it is the smear of the arm, with `to` the wave that leaves. `tilt` in rad |
| magic circle | `circle` | `radius` 0.95 on the ground, 0.45 at the hand; `grow` 34 / 12 | draws itself, then turns (`spin`). `n` = the way it faces; `[0.75, 0, 0.66]` shows an upright one as an ellipse in a side view |
| cracks | `crack` | `radius` 1.6 m, `grow` 34, `hot` 200 | a decal like `burn`, counts in the same 4 |
| stones | `debris` | `n` 18, `radius` 1.15, `rise` 1.5 m | float up, fall in the last `drop` frames. None in front of the person |
| speed lines | `rush` (`at` -> `to`) | 7-9 frames, `radius` 0.2-0.5 m | start them 0.45 m ahead of the body or they cross the face |
| afterimages | `ghost` (`at` -> `to`) | 20 frames, `n` 3 | plain silhouettes that tear into strips; `h` = body height |

Common: `color` (one per power, saturated: `#3f9dff`, `#a45cff`, `#ff7a1f`), `seed`, `on` (new drawing every n frames, default 2).
Limits per frame: 6 lights (the strongest win), 4 decals, 3 hazes, 3 shock rings.

## Power moves
The body half is in `moves.ts`: one function per move, spread on the person. They pose the whole rig (`lab` of the motion lab), so they replace
`over`, `act` and `view` while they run and give `{}` outside their frames. The light half are cues with the same frame numbers.

```ts
import {castBeam, handOf} from '../../engine/lab/effect/moves';
const body = (f: number) => castBeam(f, GO - 44, GO, GO + 46), P: V3 = [-0.75, 0, 5], palm = handOf(body(GO + 6), P);
// stage(f):  {who, p: P, view: 'side', dir: 1, act: 'idle', ...body(f)}
// EFFECTS:   {kind: 'charge', f0: GO - 38, f1: GO, at: (f) => handOf(body(f), P)}, {kind: 'beam', f0: GO + 2, f1: GO + 48, at: palm, to: [4.2, palm[1], 5]}
```

| Move | Body | Cues | Start with | Notes | In the spirit of |
|---|---|---|---|---|---|
| gather, hold, release | `castBeam` | `charge` at the hand, `beam`, `shock` | 44 frames of gather, beam at `GO + 2` | the charge follows the hand at the hip; the shaft pushes the body back | Dragon Ball |
| power up | `powerUp` | `debris`, `crack`, `aura` 0.8 then 2, `shock` with `impact` | 50 frames, front view | fists down, shaking harder, then arms flung wide. Stones and cracks come before the burst | Dragon Ball |
| flying slash | `castSlash` | `slash` twice (swing, then with `to` from `GO + 3`) | 24 frames | arm back over the head, body falls into the cut. The shortest wind-up of the set | Bleach |
| chant and circle | `castSpell` | `circle` on the ground and at the palm, 3 `beam` with `tail` | 60 frames | eyes closed, calm, no crouch: the opposite of `powerUp`. Shots 7 frames apart | Mushoku Tensei |
| stretch punch | `stretchPunch` | `rush`, `sheet`, `shock` | 26 frames, `len` 2.7 | `len` = arm length (1 = normal), fist grows. Keep the burst 0.25 m behind the fist or it hides it | One Piece |
| flash step | `flashStep` (gives `p` too) | `ghost`, `rush` | `gone` 4 | not drawn for `gone` frames. With a lab off the person walks over instead | Bleach, Naruto |

Frame the ground the move covers, not only the person: `PROPS = {lane: [[0, 0.7, 5], [1, 0.7, 0.2]]}`, `K(t, ['nara', 'prop:lane'], 'FS', ...)`.
`handOf(body, p, 'R' | 'L', scale)` holds for a camera near azimuth 0; `scale` is the `scale` of the character's look.

## How it works
One pass (`pass.ts`) between the lens blur and the tone curve. Effects live in their own transparent layer, hidden by the main depth buffer, so
they get no AO smudges, world ink or background blur, but the same grade as the rest. Decals are projected from depth onto whatever surface is
there. Lights act on the finished picture: no shader recompile, and the unlit 2.5D people are lit like the set.
Simulations (`bake.ts`) are computed once with fixed seeds: no files, no dependencies. Noise is hashed from frame and seed: no `Math.random`, no `Date`.

## Works / does not
- Works: aura, bolts, frost, wind-up + shock + impact frames, scorch, all six power moves on the standard body.
- Weak: refraction alone (support it with dim or an aura); `ghost` is a plain silhouette, not the character's own outline (no hat, no hair).
- Not made: hand seals. Hands are balls of 3 cm without fingers, so a quick row of signs reads as clapping.
- Tried and dropped: bright contour lines in the haze (looked like scratches), ribbons over the face, scene point lights (people are unlit cards, they stayed dark).
- Lights throw no shadows. A face near a strong coloured light takes its hue; skin is back when the light goes.
- Decals need a flat surface within 10 cm of `at`; they do not wrap round an edge or follow a moving prop.
- Effects are drawings: motion-blur layers share one, so an effect never blurs, not even on a fast camera.
- The side-view moves throw to the left or right (`dir`), never at the camera or away from it. `powerUp` is front view only.
- The mouth of the scream is the rig's gritted teeth; there is no wide open one.
- With only the motion lab off the bodies stand still while the cues still play: switch off `effectlab` as well for a clean picture.
- `windUp` replaces `over`: do not combine it with a `flight.ts` move on the same frames. Like the rest of the motion lab, gates see an upright person.

## Gate EFFECT
Fails: a cue that ends before it starts, more decals / hazes / rings than can be drawn, impact frames closer than 10 frames (strobing).
Warns (`effect`): a burst or charge over a framed face, or light that washes it out, for 12 frames or more.
