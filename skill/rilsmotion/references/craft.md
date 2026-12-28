# Craft rules (story, acting, camera, sets, sound)

## Story
- Sentence 1 = one strange or contradictory fact, spoken in under 6 s. A "why?" within 3 s after it.
- Three clues, shown before they are explained. Reveal at 70-85 % of the runtime (the gate allows 60-88 %), with ~1 s of silence before it.
- The hero's signature gets a close insert. The last sentence echoes the first; the last shot mirrors second 0.
- No greeting, no "subscribe", no one-word sentences (TTS garbles them), numbers in words, dialogue read by the narrator ("..., said Tomo").
- Hedge what is disputed, check facts and list the sources in DESIGN.md; add a safety line when the profile's rule says so.
- Everything the narrator names must be stageable: an action the rig has, a thing the kit has. A different plot engine from the last videos.
- Long: five acts, ~1,080-1,200 words. Short: up to ~320-345 words (150-170 s); shorter is fine.

**PULSE**: *Pattern interrupt* (voice says A, picture shows B; a change every 8-12 s), *Urgency* (question + time pressure), *Layered pacing*
(rising layers, silence before the reveal), *Setup and payoff*, *End echo*.

## Acting (`stage.ts`)
- Every framed character: `seq()` with 3 or more pose / expression steps per shot, each cued on a word: `w('letter')`.
  A cue finds the FIRST match in the shot; pass `k` for a later one.
- Listeners react in turn, about 6 frames apart, not together. People move: walk in, step closer, flee (`lerp` / `ease` over a word span).
- Never switch a position alone inside a shot: cut the camera on that frame or walk there (gate FLICKER).
- A prop somebody uses is in the hand (`reach`) and moves on cues. A prop at rest needs a registered support (`kotaSupports`).
- Seated: `p[1] = sitY(who, seatTop)`. Fast moves: `gait`, `leap`, `fall`, `rise` from the motion lab (`src/engine/lab/motion/README.md`).

```ts
P.push({who: 'nara', p: [-0.5, 0, 4.8],
  ...seq(lf, [[0, 'present', 'happy'], [w('twice.'), 'idle', 'smirk'], [w('always'), 'slump', 'sad']]), gaze: [0.5, 1, 4.6]});
```

## Camera (`takes.ts`)
- One continuous take per beat, a new key every 2-4 s, each with a reason. Push in (MCU, `push` 1.08-1.1) on accusations and punchlines.
- `whip` changes sides, `dolly` goes to one subject, `pullpush` reveals a pair, `arc` stays within one side. Short inserts: a hard cut
  `{smooth: 0, lead: 0, dur: 0}`.
- Experimental, opt-in per key: `shake`, `handheld`, `truck` (parallax), `ramp` (speed ramp on a whip), `pushIn`, `dollyZoom`, `rack` (focus pull). One per beat at most, each with a reason. Numbers and limits: `src/engine/lab/camera/README.md`; showcase: `VIDEO=_cameralab`.
- The rig is flat: see people from between +28 and -26 degrees. Check the head of EVERY character against the frame edge, not only the subject's.
- 9:16: no WS; two people within ~1.5 m or staged in depth; nothing between lens and cast; look down 26-44 degrees into cut-away sets.

```ts
{name: 'tomo', why: 'two-shot, then his proud denial', keys: [
  K(R.tomo, ['nara', 'tomo'], 'FS', -8, 4, 42, {push: 1.04}),
  K(T('tomo', 'always'), 'tomo', 'MS', 12, 2, 38, {move: 'arc', lead: 0.2, dur: 0.8, push: 1.07})]}
```

## Sets
- Near the camera = 3D, far = 2D: a `Ring` backdrop plus dressing; a 2D card within 8 m of the lens fails DEPTH. Rig extras (`kotaExtras`) near.
- Rich beats empty: textured floors, saturated walls, a landmark, dressing at several depths. Tables 0.55-0.7 m high (the cast is ~1.5 m).
- Never two faces in one plane: keep 2 cm between them (z-fighting shimmers). Spin less than 0.15 rad per frame.
- Interiors at night: TOD `'workshop'` with `MOOD` 0.12-0.25. More mood only darkens flat walls.

## Sound (`sound.json` -> `sound.py`)
Mood per shot (`calm mystery tense chaos reveal win silent`), `breaks` before the reveal, an effect on every gag. Voice -14 LUFS / -1.5 dBTP; mix -14 to -15 LUFS.
Cue words must exist in their shot. An agent cannot hear: the user judges the sound.

## Packaging
Title: the odd situation first, search phrase kept. Description: two lines without the spoiler, chapters from the real offsets, facts, an AI-voice note, hashtags.
Thumbnail 1280x720: the strongest expression in the key place + two words, nothing at the bottom right (the duration badge sits there).
