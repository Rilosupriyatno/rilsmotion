# Sound lab: auras, power moves and blows that are heard

`"power": true` in `src/videos/<id>/sound.json`, and every aura, beam, blow and hand sign of the act sounds on the frames it is drawn on. Nobody times them by hand.
Left out = off, so an act mixed before this stays as it was. New acts: switch it on.

```json
{"key": "D", "bpm": 112, "mood": {"...": "tense"}, "sfx": [], "power": true}
```

`python3 src/engine/tools/sound.py <id> out/<id>_sound` reads the effect cues (`EFFECTS` in stage.ts) and the clips (`CLIPS`), builds the sounds that are not in `public/sfx` yet, writes them as their own track
`..._power.wav` and mixes them in. The mix stays at -14 LUFS. While a word is spoken a blow gives way a little and an aura a lot, so the voice stays in front.

| Kind | Comes from | Sounds like | Made of (earshot id) |
|---|---|---|---|
| `charge` | `charge`, or a thin aura that grows into a thick one | rises for exactly as long as the gathering, holds its breath in `still`, gone at the release | `rise/air`, `rumble/quake` + a climbing hum (synthesis) |
| `aura` | `aura` with `power` > 1 | a roar with a body under it, as long as the flame, through walks and cuts (`keep`) | `fire/large`, `space_hum/ship` |
| `gather` | a thin `aura` | a soft flame | `fire/large` |
| `burst` | the first frame of a thick aura or a beam | the release | `fire/whoosh`, `boom/deep` + a falling tone (synthesis) |
| `beam`, `shot` | `beam`; with `tail` a shot | a held ray; one zap per shot | `laser/beam`, `fire/large`; `laser/pulse` |
| `boom`, `hit`, `shock` | `shock` with `impact`; with `n` (at the contact); else, and `sheet` | the big impact; a hard contact; a pressure wave | `explosion/big`; `hit/crit`; `boom/deep`, `whoosh/heavy` |
| `punch`, `swing`, `land` | clips: `hit` marks, `slash` marks, an impact without marks | a blow, a blade through the air, feet on the ground | `hit/punch`, `sword/swing`, `land/heavy` |
| `slash` | `slash` with `to` | the wave that leaves the blade | `whoosh/blade`, `shine/blade` |
| `dash`, `rush` | `ghost`; `rush` without afterimages | a flash step and the landing; speed lines | `dash/air`, `teleport/out`; `whoosh/heavy` |
| `seal` | hand signs of `sealMove` | a flick and a small tock per sign, a little higher each time | `paper/card`, `tock/wood` |
| `circle`, `bolt`, `ice`, `shimmer` | `circle`, `bolt`, `frost`, `flow` | | `magic/cast`, `thunder/crack`, `ice/crack`, `sparkle/magic` |

`dim`, `light`, `haze`, the marks (`burn`, `crack`, `scorch`), `debris`, `hit`, `sparks` and `streaks` are silent (a blow is heard by its `shock`). Of several blows within 5 frames only the strongest is heard.

## Blows: `"hits": true`
Every fist and foot that lands: a whoosh that ends in the contact, then thud and crack in layers on the very frame of the contact. Its own key next to `"power"`, with the same values (`true`, `false`, or an object), and off when left out,
so an act mixed before it stays as it was. New acts with a fight: switch both on.
```json
{"power": true, "hits": true}
```
| Kind | Comes from | Sounds like | Made of (earshot id) |
|---|---|---|---|
| `whiff` | every blow | the fist through the air, loudest 45 ms before the contact and cut off by it; louder and longer when nothing is hit | `whoosh/fast`, heavy: `whoosh_fast/crisp` |
| `impact` | the contact | force 0.5 (jab): thud and slap. From 0.75: a deep crack and a sub drop too. Against something solid: the slam, and what breaks a moment later. In the air: only the sleeve. **With an aura on: a deep ring under it** | `hit/punch`, `hit/slap`, `hit/drop`, `punch/body`, `hit/crit`, `boom/deep`, `impact/slam`, `break/rock`, `gong/hit`, `boom/wide` |

- Found by themselves, exported or not: `punchCombo` (0.5, 0.6, 1), `stretchPunch`, `hitReact` (0.8 x `force`), your own `pose` beats `punch`, `punch2`, `uppercut`, `kick`, `slamDown`, `punchMove`, and any cue with `force` or shock ring with `n`.
  A blow and the ring or the `hitReact` that belong to it (within 5 frames) are one sound. A clip that is made but not played is silent.
- What it lands on is found out: a box of `SOLIDS` within 16 cm of the fist, somebody who stands there, else the air. Say it yourself: `against: 'solid' | 'body' | 'air'` on the move.
- How hard: `blow: 0.8` on a `pose` beat (`false` = only a pose), `force: 0.8` on a cue.
- Silent: `sound: false` on the move or the cue. For the act: `"hits": {"db": -3, "off": ["whiff"], "swap": {"impact": "file:thud"}}`.
- With `hits` on, the plain `punch`, `hit` and `shock` of `power` are left out where a blow lands, and the aura steps back for a moment. Track of its own: `..._hits.wav`; under the voice like every struck sound.
- Gate warning `effect` "blows without a sound": a blow in a shot without any sound, and no `hits` in sound.json.

## Tune it or switch it off
- The act: `"power": false` (meant to be silent), or `{"db": -3, "off": ["seal"], "swap": {"dash": "file:swishsoft", "seal": "tick"}}`. `swap` takes a built-in kind or `file:<name>`.
- One cue: `sound: false` on it, or another kind: `{kind: 'shock', ..., sound: 'boom'}`. On a move: `M.cues.map((c) => ({...c, sound: false}))`.
- A sound you already placed by hand in `sfx` for the same moment is heard twice: delete the hand-placed one.
- Gate warning `effect` "powers without a sound": an aura or power move in a shot without any sound, and no `power` in sound.json.

## Voices: Gemini or ElevenLabs
`tools/tts.py` (one narrator) and `tools/scene.py` (a voice per character) speak with the provider the profile names: `tts_provider: gemini` (left out = this) or `elevenlabs`.
ElevenLabs (`tools/eleven.py`): voice ids in `voice` and `voices`, the key only from `ELEVENLABS_API_KEY`, model `eleven_v4`, any language it knows. The intent of a line becomes an audio tag, `(meremehkan)` -> `[meremehkan]`,
which is neither spoken nor in the word times. Its character times replace whisper's, whisper stays as the check. Every recording is kept, so it is paid once; `--dry-run` says what a run would cost.
`scene.py voices --lang id --search "<words>"` lists voices with a link to listen: **the user picks**, an agent cannot hear. All commands: skill/rilsmotion/references/pipeline.md, "ElevenLabs instead of Gemini".

## Where the sounds come from
`tools/sfx_lib.json` (rows `pw_*`, `hit_*`), made offline with `earshot` (MIT): its catalogue is synthesis and CC0 recordings, so free to publish and monetise. Nothing is taken from a show, a game or a sound pack.
The wavs are media and not in git: sound.py builds the ones an act plays, once per project and machine, and says how to install earshot if it is missing.
Other sounds (door knock, wind, ...): `python3 src/engine/tools/sound.py --list knock` searches the kinds and the library.

An agent cannot hear. Check the level of `_power.wav` and `_hits.wav` against the voice, then let the user judge by ear. Showcase: `_effectlab`.
