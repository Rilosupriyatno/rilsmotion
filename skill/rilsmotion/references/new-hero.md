# Make your own character, rig and style

Everything lives in two files: `src/cast/cast.ts` (who) and `src/style/style.ts` (how it is drawn and lit). The engine is not edited.
Skeleton, walk, 16 expressions and ~26 acts come with the rig and work for every character. Worked example: the demo cast
(`nara`, `tomo`) in the rilsmotion repo, including a hat of its own and a painted bag.

## 1. Design it with the user (⏸)
Write one line each, then put them in the profile (`hero_look`, `hero_signature`, `hero_never`):
- **Silhouette**: readable as a black shape at thumb size. One big idea (a cap, a bun, a wide body), not five small ones.
- **Three colours**: a main, a light second, a loud accent. The main must differ from your usual walls and from the rest of the cast.
- **One signature accessory** and **one signature prop** that can carry a close-up.
- **What it is not**: words and traits to keep out. Don't copy an existing franchise character.

## 2. The rows
Add the id (lower case letters / digits) to `Who`, set `HERO`, add its name to `NAMES`, then:

`LOOKS`: colours are hex strings.
| Field | Values |
|---|---|
| `hairStyle` | `part` `bob` `bun` `slick` `kid` `wave`; `hair` = colour |
| `hat`, `hatCol`, `hatBand` | built-in: `fedora` `cloche` `cap` `boater` `laurel` `helmet` `diadem` `crown` `wingcap` `feather` `toque` `santa`; or your own name |
| `outfit` | `suit` `vest` `overalls` `dress` `kid` `toga`; `main` `second` `accent` `pants` `shoe` colour it; `apron` `dots` `lace` add detail |
| face | `glasses` `monocle` `mustache` `mustacheK` `beard`; `skin` colours bare arms and ears (heads are near-white: `FACE_COLOUR` in style.ts) |
| size | `scale` (adult 0.95-1.05, child 0.6-0.7 with `headK` 1.1), `wide` (1 = normal, 1.4 = round), `bigArms` |

`SHAPES`: `w`/`h` head width / height (0.95-1.05, keep it a ball), `jaw` (+ wide chin, - egg; -0.05..0.14), `sq` (2 = ellipse, 2.45 = square jaw),
`sk` (lean of the head, ±0.04), `lean` (body, ±0.02), `tilt` (hat, ±0.2 rad). Give no two recurring characters the same row.

## 3. A hat or costume piece of your own
1. Hat: pick a name, add it to `HATS` (`top` = metres from head centre to its top, `w` = half width / head radius; `brim` = where its
   shadow falls). A missing size stops with an error; a wrong one crops the hat in close-ups.
2. Paint it in `paintExtra(key, H)`. The key names the part and view; the frame is metres, y down, origin at the head centre (hat, head, acc2)
   or the hips (body). Fill and outline with `H.fillInk`, `H.inkS`, `H.inkUnder` so the line matches the rest. Handle `front`, `side` and `back`.
3. Need more canvas? Return `up` / `down` / `side` (metres).

## 4. Costumes: the same person, looking different
A hat knocked askew, a wet coat, pyjamas, flour in the face. Not a new character: then the narrator says her name and gate ACTION does not find her. A row in `COSTUMES` in `cast.ts`, with only what changes:
```ts
type Person = 'nara' | 'tomo';
export type Who = Person | 'narahat' | 'narawet';                       // costume ids: lower case letters and digits
export const LOOKS: Record<Person, Look> = {...};                       // rows for people only; SHAPES the same
export const COSTUMES = {
  narahat: {of: 'nara', shape: {tilt: 0.45}},                           // the hat askew
  narawet: {of: 'nara', look: {main: '#14524f', hair: '#1c1218'}},
};
```
- In the staging write the costume: `{who: 'narahat', ...}` from the moment it changes. The camera (`K(..., 'nara', ...)`), ACTION / SCRIPT, FLICKER and effects on her (`onWho('nara')`) take her for the same person; moves (`punchCombo('narahat', ...)`) take the costume id.
- Change it on a cut, behind an effect, or on the frame of a hit. Never have both on stage.
- Your painters in `paintExtra` run for the costume as they do for the person, with the colours of the costume. A piece of its own: ask for the costume's id there, or give it another `hat`.
- Old projects with a second cast row for this: keep the row, add `narahat: {of: 'nara'}` to `COSTUMES`; the row's own look wins.
- `_lineup` shows the costumes at the end of the row. Show them to the user like a new character.

## 5. Expressions and acts
`EXPR` in `engine/chars*/charparts.ts` maps 16 names to eyes + brows + mouth; acts are listed in `ActName` (`engine/chars_full/rig.tsx`). Pick 4-5
expressions that are *this* hero's default range and note them in the profile. A missing expression is an engine gap: report it to rilsmotion; never repurpose one.

## 6. The style
`src/style/style.ts`: ink colour, outline width, brush direction (`RIBBON`), light per time of day, sky, fog, palette swaps, grade, bloom, and the
`LOOK_LAB` config. Change one group at a time and compare the same still before and after.

## 7. The lineup still (⏸)
```bash
for v in front:30 side:90 back:150; do          # name:frame, split with %% and ##: zsh does not split an unquoted $v at spaces
  VIDEO=_lineup REMOTION_LOOK=full ./node_modules/.bin/remotion still src/index.ts Video "out/lineup_${v%%:*}.png" --frame="${v##*:}" --scale=0.5
done
```
Open all three. Check: the silhouettes differ, no accessory disappears in a view, hats sit on heads, line weight is even across the cast, sizes make
sense. Also render a close-up from `_template` (`VIDEO=_template ... --frame=60`). Show the user; repeat until they approve.

## 8. Lock it
After the user's OK, and never before:
```bash
npx tsx src/engine/check/check_style.ts --approve "hero and style approved by the user"
```
Locked: style.ts, the hero's two rows, skeleton, expressions, painters, base poses, look pipeline. New cast, acts, kits and props can still be added.
`paintExtra` painters are protected by golden frames, not by the lock. Once the first act is approved, run
`golden.py propose <act id>`, show the user the sheet, and after his OK the `approve` line it prints (pipeline.md). From then on a visual change is a decision; before that nothing is compared.
