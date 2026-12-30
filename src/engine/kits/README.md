# Kits: sets and props

## The engine's kits and yours
| Where | Whose | Updates |
|---|---|---|
| `src/engine/kits/<name>/` | the engine: `kota`, `downtown`, `grocery`, `manor`, `tropical`, `layer2d` | `update_engine.py` writes here. Never edit or add a file |
| `src/kits/<name>/` | your project | no update writes here |

A kit of your own needs no setup: the act imports it with a relative path, like an engine kit.
```ts
import {Warung} from '../../kits/warung/warung';              // in src/videos/<id>/set.tsx
import {lookToon} from '../../engine/look/look';              // in src/kits/warung/warung.tsx
import {box, cyl, Me} from '../../engine/kits/kota/prims';
```
Need an engine kit to be different? Don't edit it: copy its folder to `src/kits/<name>/`, correct the imports, and use the copy.

**A kit of yours that lies in `src/engine/kits/`** (older projects): it keeps working and an update never deletes it, but the update warns. Move it with
`update_engine.py <project> --move-kits` (how to call it: SKILL.md, "Engine commands"); that also corrects the imports. Then types and gates of the acts that use it.

## 3D or 2D
| What | How |
|---|---|
| Anything the cast touches, stands on or walks round, and anything within about 8 m of the camera | 3D: boxes, cylinders and spheres with `lookToon` |
| A wall, skyline or street far behind the action | `Ring` with a painter (`layer2d/paint2d.ts`, `paintKota.ts`) |
| Far dressing that nobody passes | `Card`. Close to the lens it reads as a paper cut-out (gate DEPTH) |
| People | always rigs (`kotaExtras`, extras.md), never painted (gate CROWD) |

What gives a painted backdrop away, in the order you notice it, and what `layer2d/blend.tsx` does about it (on by default):
| Give-away | Fix |
|---|---|
| The floor stops before the Ring: a strip of empty background between them | Yours: `<Ground m={...} w={60} d={40} to={c[2] - r - 0.5} />`, the floor runs on to the Ring and its tiles stay where they were |
| Wrong scale | Yours, in the painter: the cast is about 1.45 m tall, a door 1.9 m, eaves 2.7-3 m. A Ring of 10 m height on 1024 px has 102 px per metre; across it is `repeat * 4096 / (r * (a1 - a0))`. Example: `kampungRow` in paintKota.ts |
| As strong as the foreground | `air={0.5..0.8}` on a far outdoor Ring by day: haze and less colour with distance, and the top edge melts into the sky. Not indoors, not at night |
| Black outlines at 25 m, where the ink of 3D things has faded | automatic: painted ink fades with distance too |
| No shadow under a Card | automatic: sun shadow and contact shadow; `shadow={false}` for a picture on a wall or a cloud |

An act that has to keep its approved picture: `export const BLEND_2D = false;` in its look.ts (one render: `--props='{"blend2d":false}'`). Then every pixel is as before.

## Build a set
1. Look first: `kota` has 15 scenes (list at the top of `kota/kota.tsx`), and a new prop in one of them is less work than a new set.
2. `src/kits/<name>/geo.ts`: the places as plain numbers (door, counter, seat). Picture, staging, camera and gates all read them, so they cannot drift apart.
3. `src/kits/<name>/<name>.tsx`: one component that takes the kit's props. `kota/prims.tsx` has shared shapes, `paint` (canvas texture) and `Me` (mesh).
   - Same world as kota: the action at x -5..5, z 4..9, the camera on +z, the ground at y = 0. Metres.
   - Materials at module level, made once, and only when there is a DOM (`DOC`): the gates load the file in node.
   - `lookToon` for everything lit; `MeshBasicMaterial` only for what glows or has its own light. Texture floors and big walls: flat ones read as empty (LOOK `flat`).
   - Seeded random only (`rnd`), and motion only from the frame `f`: every render has to be the same.
   - No two faces in one plane: keep them 5 mm apart or they flicker.
   - `castShadow` on things, `receiveShadow` on floors and walls.
4. In the act: a field for the kit's props in the `Stage` type and in what `stage(f)` returns, the component in `SetBefore` of set.tsx, `GROUND_AT` if the floor has steps.
5. Walls and furniture people must not enter: boxes in `LOGIC_SOLIDS`; what can hide a face also in `SOLIDS` (solids.ts).

A prop that only one act uses needs no kit: draw it in set.tsx and declare it in `OWN_PROPS` (gates.md, "Your own props").

## Tell the gates: surfaces.ts
The gates know no kit by name. A kit describes its set in `surfaces.ts` and registers it (`registry.ts` has the types):
```ts
// src/kits/warung/surfaces.ts
import {registerKit} from '../../engine/kits/registry';
import type {WarungP} from './warung';
registerKit<WarungP>({
  id: 'warung', key: 'warung',                                             // key: the field of the stage that holds the kit's props
  supports: () => [{kind: 'seat', x: [-1, 1], z: [3, 3.4], y: 0.45}, {kind: 'top', x: [-1.2, 1.2], z: [2, 2.6], y: 0.8}],
  props: (k) => [{name: 'plate', p: k.plate, below: 0.02, vis: 1}],        // loose props the kit draws
});
```
```ts
// src/videos/<id>/solids.ts
import '../../kits/warung/surfaces';
```
| Field | Gate |
|---|---|
| `supports` | FLOAT, SEAT; FLOOR for extras |
| `props` | FLOAT |
| `crowds`, `cards` | CROWD, DEPTH: painted people and near cards. Left out = the kit says it has none |
| `carries` | HANG: true while something in the set holds up people in the air |

Without it the run says `NOT CHECKED, no registered kit on stage`, and you check those shots by eye. `OWN_SUPPORTS` in solids.ts still adds surfaces for one act.
An engine kit is also listed in `index.ts`. Today only `kota` is; `downtown`, `grocery`, `manor` and `tropical` are not checked.

## Test
1. A probe act with one shot per scene, each from the front and from about 35 degrees: `src/videos/_sets_<name>/`, copied from `_template`.
2. `VIDEO=_sets_<name> npm run types` and `npm run gates`. The run must not say `NOT CHECKED` for your shots.
3. Stills: `VIDEO=_sets_<name> npm run still -- --frame=<n>`. Look at the foot of the backdrop, its top edge, the scale next to a person, and shadows.
4. After a render: `flicker.py` (two faces in one plane) and `look_check.py` (flat, empty surfaces); commands in pipeline.md.
5. In rilsmotion itself: `python3 skill/rilsmotion/scripts/which_lab.py` prints the acts to gate.
