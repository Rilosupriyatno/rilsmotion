# Craft rules (story, acting, camera, sets, sound)

## Story
How to write the script (mode, hooks, open loops, density, length, ending): `script.md`. **Choose the mode first**: NARRATOR (mystery, facts) or SCENE (duel, comedy, power move). The rules below are for NARRATOR; what SCENE changes stands under "Dialogue".
- Sentence 1 = one strange or contradictory fact, spoken in under 6 s. A "why?" within 3 s after it.
- Three clues, shown before they are explained. Reveal at 70-85 % of the runtime (the gate allows 60-88 %), with ~1 s of silence before it.
- The hero's signature gets a close insert. The last sentence echoes the first; the last shot mirrors second 0.
- No greeting, no "subscribe", no one-word sentences (TTS garbles them), numbers in words, dialogue read by the narrator ("..., said Tomo").
- Hedge what is disputed, check facts and list the sources in DESIGN.md; add a safety line when the profile's rule says so.
- Everything the narrator names must be stageable: an action the rig has, a thing the kit has. A different plot engine from the last videos.
- Long: five acts, ~1,080-1,200 words. Short: usually 35-60 s, longer only with a reason (`script.md`, Length); budget = seconds x words/s (table below).

**PULSE**: *Pattern interrupt* (voice says A, picture shows B; a change every 8-12 s), *Urgency* (question + time pressure), *Layered pacing*
(rising layers, silence before the reveal), *Setup and payoff*, *End echo*.

## Dialogue (SCENE mode, `script.md` section 7)
- The people carry it: at least 60 % of the lines, the narrator two sentences at most. Each character has a voice of their own (`voices` in the profile, pipeline.md step 2).
- Every line answers, turns or raises the one before. 2-6 words; one-word lines are allowed here, because every line is its own recording.
- 0.8-1.6 words/s over the whole Short. One wordless beat of 4-10 s at the biggest action, marked `[silent 5s]`: real silence in the voice, so the picture, the camera and the sound effects have to fill it.
- Reactions get flatter as the damage grows. The one who listens acts too: a look, a half step, dust on a sleeve.
- Twist in words at 75-88 %, then within 10 s one that only the picture tells. The echo is a picture here; the last line need not repeat the first.

## Pace: dense, not rushed
Speed does not separate hits from flops (evidence below). Cut words that do nothing; do not speed up the voice.

| Short in | normal words/s, pauses included | aim | 60 s | 120 s |
|---|---|---|---|---|
| English | 2.6-3.6 | 3.0 | ~180 words | ~345 |
| Indonesian | 2.2-2.8 | 2.5 | ~150 words | ~300 |

SCENE mode: 0.8-1.6 words/s in any language, wordless beats included; spoken lines themselves at the normal speed. Check: `check_script.ts`.
Long, English: 2.4-3.3, middle 2.8; Indonesian long videos were not measured. Other languages: measure three channels your viewers watch, then set `PACE = {wps: [min, max]}` in solids.ts.

**Script test, before the voice** (command and rewrites: `script.md`)
1. *Hook*: the first word within 0.5 s, sentence 1 done within 6 s; it contains the title's oddity. No greeting, date or background first.
2. *Reason to stay*: by about word 15 the viewer can say which question is open. Write that question in DESIGN.md.
3. *Every sentence earns its place*: tag each one NEW (fact), TURN, COST (consequence) or QUESTION. No tag, or it repeats what the picture shows: cut it.
4. *Open loops*: one main question from the hook to the reveal; a new question, turn or cost every 5-8 s (long: 15-25 s); each beat before the reveal ends on a smaller question or a turn. Answer every one.
5. *Chain*: beats join with "but" or "so", not "and then".
6. *Room to feel*: one new idea per sentence. ~1 s of silence before the reveal; slow down on the reveal and the sad beat. Young children: the low end
   of the range, fewer scene changes, name who acts.
7. *Ending*: payoff, echo, stop. No summary, no moral after it, no goodbye. The last shot leads back into second 0.

Warning PACE measures the voice: words/s, a late first word, silence > 1.6 s outside the reveal pause, 9:16 without a new camera key for > 6 s; and the script test once more on the recorded words.

**Evidence** (associations, not proof of cause; the script test 3-5 and 7 are craft judgement, not measured)
- Own sample, Dec 2026: auto-captions of 185 Shorts from 11 animated channels (hand-picked, not random), views compared within each channel. Median 2.98 words/s
  English (105 Shorts), 2.46 Indonesian (80). Speed against views: rank correlation +0.04 and -0.16, neither significant; 69 long English videos: -0.19,
  not significant. The ranges above are 10th-90th percentiles.
- 349 long videos, 36 talking channels: hits 181 words/min, flops 180. Hits more often took up the title's promise and gave a reason to stay early:
  https://prepublish.ai/blog/youtube-hook-study
- 28 Shorts over 1 M views: median 3.4 s between cuts, middle half 2.4-4.2 s; no flops compared: https://www.viibeo.com/research/viral-shorts-pacing
- 160 school children: slow-changing shows were recalled better than fast ones (Wright et al. 1984, scene pace, not speech):
  https://cdmc.georgetown.edu/wp-content/uploads/2015/03/Wright-Huston-Ross-Calvert-Rollandeli-Weeks-Raessi-Potts-1984.pdf

## Acting (`stage.ts`)
- Every framed character: `seq()` with 3 or more pose / expression steps per shot, each cued on a word: `w('letter')`.
  A cue finds the FIRST match in the shot; pass `k` for a later one.
- Listeners react in turn, about 6 frames apart, not together. People move: walk in, step closer, flee (`lerp` / `ease` over a word span).
- Never switch a position alone inside a shot: cut the camera on that frame or walk there (gate FLICKER).
- A prop somebody uses is in the hand (`reach`) and moves on cues. A prop at rest needs a registered support (`kotaSupports`).
- Seated: `p[1] = sitY(who, seatTop)`. Fast moves: `gait`, `leap`, `fall`, `rise` from the motion lab (`src/engine/lab/motion/README.md`).
- Acting with strong poses and dead holds (experimental, opt-in): fights (`punchCombo`, `hitReact`, `slashDash`), talking gestures (`gesture`), your own row of poses (`pose`): same README, "Moves"; showcase `VIDEO=_movelab`.
- Magic and power moves (experimental, opt-in): `EFFECTS` in `stage.ts`: wind-up, shockwave, burst, light, scorch, bolts, aura, haze, frost (`src/engine/lab/effect/README.md`). Seven ready power moves, body and light in one call, in `moves.ts`: `beamMove`, `powerMove` (power up), `slashMove` (flying slash), `spellMove` (magic circle), `punchMove` (stretch punch), `flashMove` (flash step), `sealMove` (hand seals). They need the motion lab only. Vary them; do not give two fighters the same one.
  A blow that lands gets weight and leaves a mark with `impact` / `impactOf` (burn, crack or scorch on the wall, the door, the ground): same README, "A blow that lands".

```ts
P.push({who: 'nara', p: [-0.5, 0, 4.8],
  ...seq(lf, [[0, 'present', 'happy'], [w('twice.'), 'idle', 'smirk'], [w('always'), 'slump', 'sad']]), gaze: [0.5, 1, 4.6]});
```

## Camera (`takes.ts`)
- One continuous take per beat, a new key every 2-4 s, each with a reason. Push in (MCU, `push` 1.08-1.1) on accusations and punchlines.
- **Power-up and the action after it = one take.** While somebody is alight, prefer a camera move to a hard cut: follow him, orbit, `truck`, `pushIn`, a whip with a `ramp`. A take may run over several story beats: leave the next beat out of `TAKES` and give
  this one a key at its start. If it must cut, the aura goes on in the next shot (`keep`, `src/engine/lab/effect/README.md`, "Through a cut"). Gate `effect` names a cut that puts it out.
  While alight he runs or flash-steps, he does not walk (`POWERED_MOVE = 'fast'` in format.ts; `src/engine/lab/motion/README.md`, "Powered up").
  A beam ends at what it hits and throws him back (`BEAM_HITS = 'stop'` in format.ts; `hit: {react: 'hold'}` = he stands it, `pierce: true` = through on purpose; effect README, "What a beam hits").
- `whip` changes sides, `dolly` goes to one subject, `pullpush` reveals a pair, `arc` stays within one side. Short inserts: a hard cut
  `{smooth: 0, lead: 0, dur: 0}`.
- Experimental, opt-in per key: `shake`, `handheld`, `truck` (parallax), `ramp` (speed ramp on a whip), `pushIn`, `dollyZoom`, `rack` (focus pull). One per beat at most, each with a reason. Numbers and limits: `src/engine/lab/camera/README.md`; showcase: `VIDEO=_cameralab`.
- A thing your set draws itself (kit creature, wheel, thrown prop) is invisible to the motion blur until stage() returns it: `movers: [{p, rx?, ry?, rz?, r?}]`, same order every frame, r = pivot to rim in metres. People, `floaters` and `float.roll` are counted already. Blurred frames of a fast spin draw up to 12 pictures, so they render slower.
- The rig is flat: see people from between +28 and -26 degrees. Check the head of EVERY character against the frame edge, not only the subject's.
- 9:16: no WS; two people within ~1.5 m or staged in depth; nothing between lens and cast; look down 26-44 degrees into cut-away sets.

```ts
{name: 'tomo', why: 'two-shot, then his proud denial', keys: [
  K(R.tomo, ['nara', 'tomo'], 'FS', -8, 4, 42, {push: 1.04}),
  K(T('tomo', 'always'), 'tomo', 'MS', 12, 2, 38, {move: 'arc', lead: 0.2, dur: 0.8, push: 1.07})]}
```

## Sets
- Sets are 3D, near and far: no painted cards or backdrops. Far things are simple 3D pieces (`Row`, `Skyline`, `Grove`, `Hills`, `SkyDome`) and the fog makes them soft; the floor runs to the horizon.
  Ready pieces: `src/engine/kits/assets` (README of the kits, "Assets").
- Other people in the picture are extras: characters with a part in the story, rigs like the cast, never painted crowds. None unless the beat needs them; how many at most,
  where, how they act and react: `extras.md`.
- Rich beats empty: textured floors, saturated walls, a landmark, dressing at several depths. Tables 0.55-0.7 m high (the cast is ~1.5 m).
- Never two faces in one plane: keep 2 cm between them (z-fighting shimmers). Spin less than 0.15 rad per frame.
- Somebody stands or leans within about 0.5 m of a wall: `export const AO = {strength: 0.5, radius: 0.16}` in set.tsx, or he gets a black halo (src/engine/lab/look/README.md).
- Interiors at night: TOD `'workshop'` with `MOOD` 0.12-0.25. More mood only darkens flat walls.

## Sound (`sound.json` -> `sound.py`)
Mood per shot (`calm mystery tense chaos reveal win silent`), `breaks` before the reveal, an effect on every gag. Voice -14 LUFS / -1.5 dBTP; mix -14 to -15 LUFS.
`"power": true` when the act has an aura or a power move: they sound on their own frames (src/engine/lab/sound/README.md); don't place those by hand. `"hits": true` when somebody strikes or is struck: whoosh and contact on the frame, heavier with the force. `sound.py --list <word>` finds a sound.
Cue words must exist in their shot. An agent cannot hear: the user judges the sound.

## Packaging
Title: the odd situation first, search phrase kept. Description: two lines without the spoiler, chapters from the real offsets, facts, an AI-voice note, hashtags.
Thumbnail 1280x720: the strongest expression in the key place + two words, nothing at the bottom right (the duration badge sits there).
