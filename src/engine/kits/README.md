# Kits: sets and props

## The engine's kits and yours
| Where | Whose | Updates |
|---|---|---|
| `src/engine/kits/<name>/` | the engine: `kota`, `downtown`, `grocery`, `manor`, `tropical`, the asset library `assets`, and `layer2d` (old, see below) | `update_engine.py` writes here. Never edit or add a file |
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

## Sets are 3D
Everything in a set is 3D, near and far: walls, roofs, trees, hills, the skyline, the sky. No painted cards, no painted backdrop, no painted people.
A flat painting next to the 3D cast has no side, no shadow and the wrong perspective, and it shows.
- Far away, use few and simple solids (`Row`, `Skyline`, `Grove`, `Hills`, `Clouds`) and let the fog soften them. They cast no shadow, so a low sun does not lay them over the action.
- The floor runs to the horizon (`FarGround`), with something standing on its edge.
- Scale: the cast is about 1.45 m tall. A door is 1.9 m, eaves 2.7-3 m, a table 0.6 m, a seat 0.42 m.
- A picture on a 3D thing is fine: a label, a sign, a painting in its frame, a floor or wall pattern.
- People are always rigs (`kotaExtras`, extras.md; gate CROWD). They keep clear of your own buildings once these are in solids.ts; ground of your own: `zones` (extras.md, section 4).

`layer2d` is deprecated for sets: `Card`, `Ring` and the painters stay so that older projects compile and keep their picture, but no engine kit uses them. The gates
(warning `flat2d`) and `update_engine.py` name the files of a project that still do. Its comic balloon (`Bubble`) is lettering and stays in use.

## Assets
`assets/` is the library the kits are built from. Every piece has its real size in metres, the look's toon materials (light, night mood, fog, ink) and its options. Origin on the ground, front toward +z.
**See them all:** `python3 src/engine/tools/catalogue.py` writes `out/catalogue.png`, each piece beside a person and a 1.45 m post (act `_assets`).

| File | Pieces |
|---|---|
| `buildings.tsx` | `House` `Shop` `TownHouse` `Hall` `Warehouse` `Tower` `Monument` `Row` (a street front) `Skyline` (a city all round) |
| `nature.tsx` | `Tree` `Palm` `Cypress` `Bush` `PotPlant` `Grove` `Hills` `Cloud` `Clouds` `FarGround` `SkyDome` |
| `street.tsx` | `StreetLamp` `Pole` `Wires` `Lights` `Pennants` `Fence` `Arch` `Gate` `Billboard` `Bench` `Stall` `Crates` `Boat` `Horse` |
| `interior.tsx` | `Room` `Wall` `Door` (swing, slide, push; open 0..1; locked; sign) `Table` `LowTable` `Shelf` `Cabinet` `Tin` and `LidBox` (lid open 0..1) `WallSign` `Picture` `Sconce` `Fireplace` `Pedestal` `Rope` `FloorLamp` `Rug` |

The options of each are in `assets/catalogue.ts` (short) and in its type. All take `p`, `ry`, `s`; `cast={false}` = no shadow; `haze={false}` = no fog on it (a night view through the window of a lit room).

**In an act, as a list.** The gates then know the seats and tops too:
```ts
// stage.ts: a field `assets: AssetP[]` in the Stage type and in what stage(f) returns
import type {AssetP} from '../../engine/kits/assets';
const PROPS3D: AssetP[] = [{kind: 'bench', p: [1.5, 0, 3]}, {kind: 'door', p: [-2, 0, 0], style: 'slide', open: 0.4, sign: 'OFFICE'}];
// set.tsx, in SetBefore
<Assets list={st.assets} f={f} />
```
The list only describes its own pieces: a shot without a registered kit still says `NOT CHECKED`.

**In a kit, as components:** `<Bench p={[1.5, 0, 3]} />`, and in the kit's `surfaces.ts` `supports: () => assetSupports([{kind: 'bench', p: [1.5, 0, 3]}])` (`assets/surfaces.ts`).

**A piece of your own** goes in `src/kits/<name>/`, made the same way. Solids of one material become one mesh, so many pieces stay cheap:
```tsx
import {asset} from '../../engine/kits/assets';
export const Kiosk = asset<{w?: number; col?: string}>('kiosk', (b, {w = 2, col = '#c8352c'}) => {
  b.box(col, [0, 0.5, 0], [w, 1, 0.8]); b.box('#f4ead8', [0, 2.2, 0.1], [w + 0.4, 0.08, 1.4]);      // colour, middle, size
  for (const x of [-1, 1]) b.box('#6a4a2c', [x * w / 2, 1.1, 0.4], [0.08, 2.2, 0.08]);
  b.sign('KIOSK', [0, 2, 0.5], w * 0.7, 0.3);
});
```
A piece that other projects could use too belongs in the engine's library: report it to rilsmotion. There it needs an entry in `catalogue.ts`, `BY_KIND` (index.tsx) and, if things rest on it, `surfaces.ts`; no names of channels or customers.

## Build a set
1. Look first: `kota` has 15 scenes (list at the top of `kota/kota.tsx`), and a new prop in one of them is less work than a new set.
2. `src/kits/<name>/geo.ts`: the places as plain numbers (door, counter, seat). Picture, staging, camera and gates all read them, so they cannot drift apart.
3. `src/kits/<name>/<name>.tsx`: one component that takes the kit's props. `kota/prims.tsx` has shared shapes, `paint` (canvas texture) and `Me` (mesh).
   - Same world as kota: the action at x -5..5, z 4..9, the camera on +z, the ground at y = 0. Metres.
   - Materials at module level, made once, and only when there is a DOM (`DOC`): the gates load the file in node.
   - Take what the asset library has, and make your own pieces with `asset()` (above).
   - `lookToon` for everything lit; `MeshBasicMaterial` only for what glows or has its own light. Texture floors and big walls: flat ones read as empty (LOOK `flat`).
   - Seeded random only (`rnd`), and motion only from the frame `f`: every render has to be the same.
   - No two faces in one plane: keep them 5 mm apart or they flicker.
   - `castShadow` on things, `receiveShadow` on floors and walls.
4. In the act: a field for the kit's props in the `Stage` type and in what `stage(f)` returns, the component in `SetBefore` of set.tsx, `GROUND_AT` if the floor has steps.
5. Walls and furniture people must not enter: boxes in `LOGIC_SOLIDS`; what can hide a face also in `SOLIDS` (solids.ts). Only there for a while (a door until it opens): `during({to: OPEN}, ...boxes)` (gates.md, "A solid that is only there for a while").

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
| `supports` | FLOAT, SEAT; FLOOR for extras. Gets `(props, stage)`; a surface that is only there for a while has `when: [{from, to, shots}]` |
| `props` | FLOAT |
| `crowds`, `cards` | CROWD, DEPTH: painted people and cards of an older set. Left out = the kit says it has none |
| `partial` | true = the kit describes some pieces, not the whole set: the shot still says `NOT CHECKED` without another kit |
| `carries` | HANG: true while something in the set holds up people in the air |

Without it the run says `NOT CHECKED, no registered kit on stage`, and you check those shots by eye. `OWN_SUPPORTS` in solids.ts still adds surfaces for one act.
An engine kit is also listed in `index.ts`; all of them are. The gates find a kit by the field of the stage that holds its props:

| Kit | Field in what `stage(f)` returns |
|---|---|
| `kota` | `kota: KotaProps` |
| `manor` | `manor: ManorProps` |
| `tropical` | `beach: BeachProps` |
| `downtown` | `downtown: true` (`<Town/>` has no props); the card table is read from `things` |
| `grocery` | `grocery: true` (`<Set/>` has no props) |

An act that keeps its manor or beach props under another name, or uses the street or the shop without the flag, still reads `NOT CHECKED`. What a kit does not describe is written at the top of its `surfaces.ts`.

## Test
1. A probe act with one shot per scene, each from the front and from about 35 degrees: `src/videos/_sets_<name>/`, copied from `_template`.
2. `VIDEO=_sets_<name> npm run types` and `npm run gates`. The run must not say `NOT CHECKED` for your shots.
3. Stills: `VIDEO=_sets_<name> npm run still -- --frame=<n>`. Look at the horizon (no gap), the scale next to a person, shadows, and that nothing floats.
4. After a render: `flicker.py` (two faces in one plane) and `look_check.py` (flat, empty surfaces); commands in pipeline.md.
5. In rilsmotion itself: `python3 skill/rilsmotion/scripts/which_lab.py` prints the acts to gate.
