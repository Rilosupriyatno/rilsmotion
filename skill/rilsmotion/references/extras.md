# Extras: the other people in the picture

## 1. Purpose: only when the story needs them, otherwise none
A scene has no extras until somebody writes them in. Ask one question per beat: **what does the story lose if this person is not here?** No answer, no extra.
The answer goes into `why`, and the gate fails without it.

| They are here because | For example |
|---|---|
| their reaction tells how big something is | witnesses of a power move, a street that falls silent |
| the narrator speaks of them | "warga berlarian", "the villagers cheer" |
| the hero wants something from people | a crowd that will not listen, an empty shop with one customer |
| one of them does a small thing that matters | the vendor drops his fruit, a kid points at what nobody saw |
| the place is the point and would be a lie without them | a market rush, a festival, a station at eight |

Not a reason: "the street looks empty", "it adds life", "the last act had some". An empty street is a choice too. Leave them out of intimate and sad beats, of
inserts, and of close-ups, unless being watched is what the beat is about.

**Extras are characters.** Same rig, same `people` list, same floor, light and shadow, their own breath, blink and thoughts. Every gate checks them like the
cast (FLOOR, OCCL, EDGE, FLICKER, STILL, STIFF ...). Only their part differs: they are secondary in the framing. Never painted rows (gate CROWD).
The test for every still: *does the eye go straight to the main action, and does the place still feel alive?* The first half wins.

## 2. Part of the story
Their mood follows the beat. Who decides it:
- **The narrator says how they feel** ("warga menahan napas", "the crowd is afraid"): write it, `mood: [[S.duel + w('menahan'), 'tense']]`, also near a power move. Gate ACTION compares the words with it. `reactTo` round it still makes them flinch and duck.
- **Nobody says it and a power goes off**: leave `mood` out. `reactTo` takes it from the cues: `curious` while it gathers, `afraid` when it hits, `awe` after. Worried stares at a gathering power also count as "tense" for the gate; nothing else is guessed.
- **Neither**: `calm`, or what the beat needs.

| Beat | `mood` | What they do |
|---|---|---|
| nothing has happened yet | `calm` | stand, chat, look about |
| something is coming | `curious`, then `tense` | look at it, stop talking, arms crossed |
| a power goes off | (left out, unless the narrator names the feeling) | stare, flinch, watch in awe |
| real danger | `afraid`, `flee` | a step back and stay; or run off to their own side and be gone |
| a wonder | `awe` | wide eyes, one word to the neighbour |
| the win | `cheer` | one big gesture of about a second, then smiles |
| a loss in public | `sad` | heads down, quiet |
| a sad or intimate beat | no extras | the cut takes them away |

Moods change on story frames: `mood: [[S.duel, 'curious'], [GO + 4, 'flee']]`. Each person turns with his own delay. After `flee` nobody is back before a cut.
**A part** (`named`): one extra the story uses, with a `role` that is the word the narrator says ('vendor', 'pedagang', 'boy'). He may do one small action, cued on its
word like the cast's. One such person in a scene is plenty; if he needs a second beat, he is cast: write him in `cast.ts`.
**What is said must be seen.** If the narrator says people are there or do something, they are and they do: gates SCRIPT and ACTION, section 7.

## 3. How many: a maximum, never a target
Counted in the picture, from how tall the biggest cast member stands in the frame (the size labels of the takes are unreliable: an `FS` of one person is closer than an `MS`).

| cast height in the frame | 9:16 | 16:9 |
|---|---|---|
| over 95 % (CU) | 0 | 1 |
| 70-95 % (MCU) | 1 | 3 |
| 50-70 % (MS) | 2 | 3 (5 under 60 %) |
| 42-50 % (FS, two people) | 3 | 5 |
| 25-42 % (WS) | 5 | 8 |
| under 25 % (EWS) | 7 | 11 |

- One or two is the normal answer, `count` starts at 2. Ask for what the beat needs, not for what the table allows. Where nobody fits well, nobody stands.
- More: only when the number itself is the story (a festival, a market rush, a protest). `times: 2` doubles the maximum; the `why` says so. More than that reads as a concert.
- Zero: emotional close beats, inserts, a hero who is alone.

## 4. Where they stand
`kotaExtras` does this through the real camera of the take; with `at` or `p` it is your job. (The kit scenes `pasar`, `stasiun` and `gang` have areas to stand in; elsewhere they take the kit's few fixed places.)
- **Your own building in a kit scene.** Declare it in solids.ts: `SOLIDS` and `LOGIC_SOLIDS`, a turned one with `turnedBox`, one that is there for a while with `during` (gates.md). The kit's areas then leave it out by themselves:
  nobody stands in it, and nobody behind it where the camera cannot see him. A building that is only in set.tsx is unknown, and people will stand in it.
- **Your own ground.** `zones: [{x: [-6, -2], z: [0, 2.4]}]` in the extras of a beat replaces the kit's areas (`y` = its height, `share` = how much of the crowd it takes): your own yard, or a kit scene that has none.
  `avoid: [[x, z, radius], ...]` keeps them off things that are no box. Exact places: `at: [[x, 0, z], ...]`.
- **Look at the beat from above** before rendering: `VIDEO=<id> npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/check/plan.ts <shot or seconds>` prints a plan (people, solids, what the camera sees) and for everybody where he is in the frame, how big his face is, and whether an edge cuts him or a solid hides him.
- **Depth**: behind the action, at least 1.3 times as far from the lens as the subject, spread over middle and back. Never between the lens and the cast.
- **Sides**: beside the action, with air round every face of the cast. Whole faces: not cut by the edge, not half behind somebody.
- **Empty space stays empty** round the action and where it is going.
- **No line-up**: not on one depth, not one head above the other, not evenly spaced, no steps or stands.
- **Out of the way**: 1.25 m from the path of a beam, a shot or a slash (the gate fails under 0.8 m), and not behind it in the picture either: it would look as if it went through them. With `BEAM_HITS = 'stop'` the crowd is placed that way, and somebody you put there yourself jumps aside. People who will flee need a free way out.
- **Not behind the flame**: a full aura fills a 9:16 frame and hides everybody. A reaction that matters goes beside it, before it, after it, or into a wider shot; or `clear: 0.8` on the move lets them show through. The gate warns (`effect`).
- **One take, one crowd**: they keep their places while the take runs, also across two story beats, and nobody appears or vanishes in it. A cut may move or change
  them; people the story knows keep their side of the hero.

## 5. Acting: small, then a short reaction
- They live there, they do not perform: breath, blink, a glance, a word to the neighbour (mouth and head, no waving arms). Nobody in step with anybody.
- They do not look into the camera, and the cast does not look round at them unless the story says so.
- Near a power move wrap them in `reactTo`. It reads the cues, so nothing is timed by hand:

| What happens | What they do |
|---|---|
| a power gathers (`charge`, `circle`, `crack`, thin `aura`) | stop talking, glance, stare |
| it goes off (`shock`, `sheet`, `bolt`) | flinch, a step back, hands up |
| a standing `beam`, a thick `aura` | wind: lean away, forearm over the eyes, for about a second |
| a flying shot or slash | duck as it passes, the eyes follow it |
| a stretched punch | thrown off balance for a moment |
| a flash step | a double-take: the old place, the new one |
| it is over | they watch in awe, small again |

- **Limits**: a step of at most 0.5 m; 12 frames held, up to 34 in the wind, 20 to let go; everybody starts up to 8 frames apart. Bigger than their everyday acting, smaller than the hero's.
- **Distance**: full to about 3 m from it, fading to nothing at about 8 m. From there on only the face reacts, and it always does.

## 6. Effects on them
- The same lights as on the cast, as a light tint, only within the light's `range` (3-4 m): near ones catch it, far ones hardly.
- Never brighter than the hero: no extra gets more light on his face than the hero's brightest moment in the take. If one does, move him, do not add light to her.
- No cue starts on an extra. No glow, aura or decal of their own: whoever has one is cast.

## 7. The gates
| Gate | Fails when |
|---|---|
| EXTRA | no `why`; more people in the picture than section 3; a face over 85 % of the size of the cast's biggest; together over 15 % of the frame; one in front of the cast; one within 0.8 m of the path of an effect; one brighter than the hero; one who appears, vanishes or jumps inside a take |
| SCRIPT | the narrator speaks of people (warga, penonton, orang-orang, villagers, onlookers ...) and no extra is in the picture |
| ACTION | he says what they do (berlarian, bersorak, ketakutan, watch, cheer ...) and their mood is another; a named part does not do its action |
| `extra` (a warning) | four in one row; a reaction over 2.5 s; one who is never seen (outside the frame, or hidden behind a box of `SOLIDS`); loose words ("people say", "everyone") with nobody there |

Older acts (no `crowd: 'rig'`, no extras) only get warnings from the script rules. Your own words: `PEOPLE` and `DOES` rows in `cast.ts` (shape: `check/lexicon.ts`).
The gate cannot see whether a reason is a good one. Look at the stills.

## 8. In the code
```ts
import {kotaExtras} from '../../engine/kits/kota/kota';
import {reactTo} from '../../engine/lab/effect/react';
const kota: KotaProps = {scene: 'gang', crowd: 'rig'};          // no painted rows; stages nobody by itself
autoGaze(P, []);                                                // first, or the cast looks round at them
const taken = P.map((p) => p.who);
if (n === 'duel') P.push(...reactTo(kotaExtras(kota, f, taken, {
  why: 'witnesses: their fright shows how strong she is', count: 2,
  named: [{role: 'vendor', ...seq(lf, [[0, 'idle', 'neutral'], [w('drops'), 'cling', 'shock']])}],
}), EFFECTS, f));
```
`why` · `count` (2; 0 when somebody is named) · `mood` · `named` · `at` (exact places instead of `count`) · `times`. The project's `EXTRAS` in cast.ts come first, then 28 generated
townsfolk (`chars/folk.ts`); a row `folk3` in cast.ts replaces one. `crowd.ts` holds the numbers of sections 3-5, `check_extras.ts` those of section 7: change them together with this page.
