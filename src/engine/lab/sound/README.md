# Sound lab: auras and power moves that are heard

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

`dim`, `light`, `haze`, `burn`, `crack` and `debris` are silent. Of several blows within 5 frames only the strongest is heard.

## Tune it or switch it off
- The act: `"power": false` (meant to be silent), or `{"db": -3, "off": ["seal"], "swap": {"dash": "file:swishsoft", "seal": "tick"}}`. `swap` takes a built-in kind or `file:<name>`.
- One cue: `sound: false` on it, or another kind: `{kind: 'shock', ..., sound: 'boom'}`. On a move: `M.cues.map((c) => ({...c, sound: false}))`.
- A sound you already placed by hand in `sfx` for the same moment is heard twice: delete the hand-placed one.
- Gate warning `effect` "powers without a sound": an aura or power move in a shot without any sound, and no `power` in sound.json.

## Where the sounds come from
`tools/sfx_lib.json` (rows `pw_*`), made offline with `earshot` (MIT): its catalogue is synthesis and CC0 recordings, so free to publish and monetise. Nothing is taken from a show, a game or a sound pack.
The wavs are media and not in git: sound.py builds the ones an act plays, once per project and machine, and says how to install earshot if it is missing.
Other sounds (door knock, wind, ...): `python3 src/engine/tools/sound.py --list knock` searches the kinds and the library.

An agent cannot hear. Check the level of `_power.wav` against the voice, then let the user judge by ear. Showcase: `_effectlab`.
