# Look lab

Rendering techniques on top of the locked look (`src/style/style.ts`): surface relief, real sun shadows, light through cloth, fog, glowing lamps, ACES tones. ON by default for every act.
The values are the project's: `LOOK_LAB` in `src/style/style.ts`. No colours and no story live in this folder.

## Switches
- One act without it: `export const LOOK_LAB = false` in its `set.tsx` (an act that was approved before the lab keeps its look like this). Its own values: export an object instead.
- One render: `--props='{"looklab":false}'`; only some techniques: `'{"looklab":"bump+rim"}'`; try a value: `'{"looklab":{"rim":{"k":0.6}}}'`.
- With the lab off, the picture equals the plain engine, pixel for pixel.

| Technique | What it does | Start with | Notes |
|---|---|---|---|
| `noise` `bump` `rough` | colour variation, relief, a broken sheen on 3D surfaces | 0.7-0.8 | sticks to moving things |
| `sun` | tighter sun shadows, people cast real ones | `extent` 18 m | wide outdoor shots: raise `extent`, the shadow gets softer |
| `sss` | light through awnings, tarps (`cloth`) and leaves (`hex`: authored colours) | 0.4-0.5 | |
| `rim` | a light edge on 3D things | `k` 0.2 | `people` (an edge on the drawn cast) was tried and rejected |
| `fog` | distance haze in the colour of the horizon | `start` 11 m | |
| `emissive` | bulbs and lit windows go above white and bloom | `gain` 4 | `at` = glowing spots of your own |
| `aces` | filmic tone curve | `{}` | `hue` 0 keeps every hue |
| `mirror` | puddles, polished floors | per shot (`shots`) | renders the scene a second time |
| `ao` | a second, small contact shadow | off | smudges on faces and clothes: tried and rejected |

Every option with its default: `config.ts`.

## Black halo near a wall: `AO`
The look darkens corners and the foot of things (ambient occlusion, `PREMIUM.ao` in the style file: strength 1, radius 0.9 m). The people are flat cards. A card less than about 0.5 m in front of a wall, a door or a counter
looks like a corner to it, and a black halo appears round him. Weaken it for that act, in its `set.tsx`:

```ts
export const AO = {strength: 0.5, radius: 0.16};                                       // the whole act
export const AO = (f: number) => (f >= S.door && f < S.street ? {strength: 0.5, radius: 0.16} : {});   // only the shots at the wall ({} = the style's values)
```

- Left out: nothing changes. It works with the look lab on or off.
- Change it on a cut, never inside a shot: the corners of the set visibly brighten.
- A small radius also takes the soft darkness out of the corners of the set. If a room looks flat then, try radius 0.3.
- Don't write into `PREMIUM` from an act (`Object.assign(PREMIUM.ao, ...)`): that hides a change of the style from everybody who reads the style file. Every act like that at once: change `PREMIUM.ao` in the style file, with the user's approval (style lock).
- Try values without editing: `--props='{"exp":"ao=0.5+aor=0.16"}'` (strength, radius).

## Checks
Labs off = plain engine; `look_check.py` and `flicker.py` on a render; `golden.py compare` when there are golden frames.
