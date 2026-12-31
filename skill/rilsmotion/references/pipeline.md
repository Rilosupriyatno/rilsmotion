# Pipeline commands

Run from the project root = the folder that holds `src/engine` (maybe a subfolder of the repo); `video-profile.md` and `AGENTS.md` lie there too. `<id>` = act id, `<work>` = the video's folder; a path with spaces goes in quotes (`"<work>/words.json"`). Needs ffmpeg / ffprobe and python3 with numpy and Pillow. The python tools call `ffmpeg` and `ffprobe` by name; set `FFMPEG=<full path>` where that name does not work (a Windows render host): `ffprobe` is then taken from the same folder, or from `FFPROBE=<full path>`.

Remotion: `npm install` in the project root first, then the npm scripts (`npm run still`, `npm run render`, `npm run studio`) or `./node_modules/.bin/remotion`, never through npx: where the project has no install of its own yet,
npx silently takes a Remotion from a parent folder's `node_modules`, and that fails with "Version mismatch".

The commands work in bash and zsh. Pasting them at an interactive zsh prompt: run `setopt interactivecomments` once, or leave out the `# ...` remarks (zsh hands them to the command as arguments).
Your own loops: zsh does not split an unquoted `$v` at spaces, so no `set -- $v`; use `name:value` with `${v%%:*}` and `${v##*:}`, or put the loop in a file and run it with `bash`.

## Step 2: narration
```bash
export GEMINI_KEY_FILE=<path of a file with a line GEMINI_API_KEY=...>          # or export GEMINI_API_KEY; never commit or print it
python3 src/engine/tools/tts.py <work>/voice_raw.wav <work>/script/<code>.txt --voice <voice>        # the whole video in ONE call
python3 src/engine/tools/fw_transcribe.py <work>/voice_raw.wav <work>/voice.json --lang <code> [--device cpu --model small]
python3 src/engine/tools/episode.py words <work>/voice.json <work>/words.json
python3 src/engine/tools/episode.py check <work>/voice_raw.wav <work>/words.json <work>/script/<code>.txt --trim      # was only the script read? cuts a spoken style instruction
python3 src/engine/tools/episode.py fix <work>/words.json <work>/script/<code>.txt                     # whisper's mishearings -> the script's words
python3 src/engine/tools/episode.py pause <work>/voice_raw.wav <work>/words.json <work>/script/<code>_marked.txt <reveal beat>      # ~1 s of real silence before the reveal
mkdir -p public/<id> && ffmpeg -y -i <work>/voice_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 public/<id>/voice.wav
python3 src/engine/tools/timeline.py <work>/script/<code>_marked.txt <work>/words.json public/<id>/voice.wav src/videos/<id>/timeline.ts --tail 4
```
- `episode.py pause`: the silence in the design is only a plan; a voice leaves 0.2 s there. This opens it to 1 s (or the seconds you add at the end) and moves the word times along, so do it before `timeline.py`, which prints what is there. Long: on the act with the reveal, after `split`.
- `timeline.py` prints words/s. Compare it with craft.md, Pace, before anything is built on this voice. Too slow: trim pauses in the wav before whisper,
  or record again with a livelier `--style`. Too fast: cut words.
- Any TTS works as long as you end with one wav; `tts.py` speaks with Gemini or ElevenLabs (below). Send only the script text to it.
- `episode.py check --trim`: a TTS model sometimes reads its style instruction aloud first (about 6 s). This compares whisper's words with the script, cuts what comes before it out of the wav and the word times, and fails when words are added or a stretch of the script is missing. Every voice, also from another TTS; `fix` refuses to go on with a spoken instruction.
- Whisper mishears names and writes digits: `episode.py fix` puts the script's words back (the script is right, whisper gives the times). Check its output before `timeline.py`.
- Long: `episode.py split <voice.wav> <words.json> <outdir> <B1_marked.txt> ... <B5_marked.txt>`, then normalise and build a timeline per act; `--tail 4` on the last.

### ElevenLabs instead of Gemini
Only an option: Gemini is the default, and a project without the first line below never needs an ElevenLabs key. Don't switch by yourself. In `video-profile.md` (the user chooses the provider and every voice; it spends their credits):
```
tts_provider: elevenlabs
voice: <elevenlabs-voice-id>
voices: nara=<elevenlabs-voice-id>, tomo=<elevenlabs-voice-id>
```
Optional: `tts_model` (default `eleven_v4`), `tts_language: id` (else taken from `language`), `tts_settings: stability=0.4, similarity_boost=0.8`.
```bash
export ELEVENLABS_API_KEY=<key>                                                                          # set by the user; the environment is the only place it is read from
python3 src/engine/tools/scene.py voices --lang id --search "calm old man"                                      # id, name, description, link to listen. ⏸ The user listens and picks. --mine: the account's own
python3 src/engine/tools/tts.py <work>/voice_raw.wav <work>/script/<code>.txt --words <work>/words.json --dry-run      # NARRATOR: characters and credits, sends nothing. ⏸ OK of the user, then without --dry-run
```
- **NARRATOR**: `--words` writes the word times that come with the sound, so go straight on to `episode.py pause`, loudnorm and `timeline.py`. Whisper + `episode.py check` stay as a check of what was really said.
- **SCENE**: the commands of the next section stay the same; `--dry-run` also prints the credits. The intent goes to the voice as an inline audio tag, as it is written: `TOMO (meremehkan): "..."` is sent as `[meremehkan] ...`.
  The tag is not in the text, the word times or the captions. ElevenLabs' own examples are English (`whispers`, `sarcastic`); if a voice ignores an Indonesian one, write the intent in English.
  Without whisper: `scene.py align <work>/voice --tts-times public/<id>/voice.wav`. It names lines with a long sound before the first word. Only whisper + `align <whisper.json>` finds a tag that was read aloud and cuts it out; the times still come from ElevenLabs then.
- In a NARRATOR text a tag may stand anywhere (`[sighs]`, `[tertawa]`); in a SCENE only in the brackets after the name, because `[word]` is a beat there and `[jeda 2s]` a real silence.
- Nothing is paid twice: a recording is kept by text, voice, model, language and settings (`tts_cache/`, `<work>/voice/lines/`). `--again` (tts.py) and `--redo 3` (scene.py) buy a new take.
- Another language of the same video: `--lang <code>` on both tools. Older models (`eleven_multilingual_v2`, `eleven_flash_v2_5`) know no tags; they are left out.
- HTTP 402: a free plan cannot use Voice Library voices over the API; `--mine` shows what it can use.

### SCENE mode: a voice for each character
For a script with `Mode: SCENE` (`script.md`, section 7) these replace `tts.py`, `episode.py check / fix / pause / split` and loudnorm:
```bash
python3 src/engine/tools/scene.py voice <work>/script/<code>_marked.txt <work>/voice --dry-run                  # who says what with which voice; sends nothing
python3 src/engine/tools/scene.py voice <work>/script/<code>_marked.txt <work>/voice                            # one TTS call per line, then <work>/voice/voice_raw.wav
python3 src/engine/tools/fw_transcribe.py <work>/voice/voice_raw.wav <work>/voice.json --lang <code> [--device cpu --model small]
python3 src/engine/tools/scene.py align <work>/voice <work>/voice.json public/<id>/voice.wav                    # words.json + the finished voice
python3 src/engine/tools/timeline.py <work>/script/<code>_marked.txt <work>/voice/words.json public/<id>/voice.wav src/videos/<id>/timeline.ts --tail 4
```
- **Voices** are set by the user in `video-profile.md`: `voices: nara=Kore, tomo=Puck` (names or ids of cast.ts; with ElevenLabs voice ids) and `voice:` for the narrator. For one video: `--voices "..."`. A speaker without a voice stops the run before anything is sent.
- **One call per line**: a Short of 16 lines is 16 requests. If the free quota runs out in the middle, the lines so far are kept; the same command later goes on. A changed line, voice or intent records only that line. `--redo 3,7` = these again.
- **The intent** (`NARA (whispering): ...`) is sent as the style instruction (ElevenLabs: as an audio tag), never as text. If a voice reads it aloud anyway, `align` finds it and cuts it out of that line; then run whisper and `align` once more to be sure. It also sets the loudness of the line (-4 to +3 dB); a common intent in Indonesian is translated.
- `[silent 5s]` is real silence in the voice; between other lines there is 0.5 s; the pause before the reveal comes from `PULSE = {pause}` in DESIGN.md.
- The voice gets one gain to -14 LUFS and a limiter, not loudnorm, which would make a whisper as loud as a shout. `sound.py` mixes it like any other.
- `timeline.py` also writes who talks (`SPEAK`): with `SHORTS_UI` in set.tsx each speaker's captions have their own colour (`speakers: {nara: '#7fd8ff'}` sets them). Put music or effects into the wordless beats: they are silent otherwise.
- Another TTS: `--cmd '<command>'` with `$TTS_TEXT`, `$TTS_VOICE`, `$TTS_STYLE`, `$TTS_OUT`. A free draft on a Mac, to judge the timing before any quota is spent: `--voices "nara=Samantha, tomo=Daniel" --voice Karen --cmd 'say -v "$TTS_VOICE" --data-format=LEI16@24000 -o "$TTS_OUT" "$TTS_TEXT"'`.

## Engine update: before step 5, and never between the acts of one episode
```bash
git -C <rilsmotion> branch --show-current                                               # the checkout the skill was installed from
git -C <rilsmotion> pull                                                                # only when that says main; otherwise see "Which version"
git -C <rilsmotion> show main:skill/rilsmotion/scripts/run.sh | bash -s <rilsmotion> update_engine.py . --check   # the plan, file by file; changes nothing
git add -A && git commit -m "before the engine update"                                  # or git stash -u: the update refuses a git tree with changes
git -C <rilsmotion> show main:skill/rilsmotion/scripts/run.sh | bash -s <rilsmotion> update_engine.py .           # git diff then shows the update
```
- **Which version**: script and engine are read from the checkout's `main` into a temporary folder (SKILL.md, "Engine commands"; why not to run the files directly is there too). The checkout may be on any
  branch or have uncommitted work: it is not switched, and that work is not used (the run says so). On another branch don't pull or switch; get the newest published version with
  `git -C <rilsmotion> fetch` and add `--ref origin/main`. `--ref <branch|tag|commit>` = any other version, `--ref .` = the files as they lie there (to try out engine work).
- `.` = the folder that holds `src/engine`. A wrong folder is refused with the paths it found nearby.
- The plan: `new`, `overwrite` (an engine file you never edited), `removed` (gone from the engine), `keep` (yours), `conflict` (you edited an engine file: this stops the update).
- "from before rilsmotion": `references/migrate-legacy.md`.
- Showcase acts belong to the engine. Many versions have none; the run prints the list (`showcase acts of this engine version: ...`). A project that lacks one gets it. An act of your own under the same name is left alone (the run says so).
  One the engine no longer has is removed: it was a copy. If you changed it, it stays with a WARNING. If `quality_bar`, `AGENTS.md` or the golden list names an act that went, the run ends with a WARNING: file, line and fix. Do it before the next brief (choose the new `quality_bar` with the user).
- Your cast, style, all other videos, locks, profile and own kits (`src/kits/`) are never touched. A kit of yours in `src/engine/kits/` stays too, but the update ends with a WARNING; `update_engine.py <project> --move-kits` moves it and corrects the imports. `references/engine_version.json` records the version: commit it.
- `STOPPED` = somebody edited an engine file. Nothing was written; the diff is printed. Report it to rilsmotion; `--replace-edits` takes the engine's
  version and keeps a copy of the edited files in `engine-edits-<time>/`.
- The first set of golden frames: right after the user approved the first act, `golden.py propose <act id>` renders three frames and a sheet. ⏸ Show it, ask whether the look stays like this, and only then run the `approve` line it prints. Until then `compare` ends with `GOLDEN: NOT SET UP` (exit 2): nothing is guarded, say so to the user.
- Afterwards, before the next full render: types, gates, `npm run style` and `golden.py compare` (required after every engine update; render the goldens on the
  machine that made the references, or compare there). If STYLE or GOLDEN fails, the engine changed the look: ⏸ show stills, don't approve it yourself.

## Step 5: checks and render
First read `render_host` in `video-profile.md`: only the profile decides this. An older `AGENTS.md` may repeat it under "Machines and publishing", maybe wrongly: replace that section with the one in `scripts/AGENTS.template.md`. Missing (`fill_brief.py` stops on it too): ask the user, don't assume. `local`: everything below runs here. A host name: the full render runs there, in `pc_root`
("A remote render host" below); types, gates, stills, mix and mux stay here unless `AGENTS.md` says otherwise.
```bash
VIDEO=<id> npm run types && VIDEO=<id> npm run gates
python3 src/engine/tools/golden.py render && python3 src/engine/tools/golden.py compare out/golden references/golden_frames   # after engine / kit / style changes
python3 src/engine/tools/sound.py <id> out/<id>_sound                                                   # writes ..._mix.wav; skip and reuse the old mix only if timeline.json and sound.json are unchanged
VIDEO=<id> REMOTION_LOOK=full ./node_modules/.bin/remotion render src/index.ts Video out/<id>_hd.mp4 --codec h264 --concurrency=2
ffmpeg -y -i out/<id>_hd.mp4 -i out/<id>_sound_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -af apad -shortest out/<id>_mux.mp4   # apad: a shorter mix must not cut video frames
python3 src/engine/tools/sheet.py out/<id>_mux.mp4 out/sheet_<id>
python3 src/engine/tools/flicker.py out/<id>_mux.mp4
python3 src/engine/tools/look_check.py out/<id>_mux.mp4 src/style/look_ref.json
```
Open several sheets. `REMOTION_LOOK=full` is the finished look; without it you get the faster lite look. Long: `episode.py join <final.mp4> <act muxes...>`,
then `episode.py srt` and `episode.py chapters` from the offsets file it writes. Set your own LOOK reference from a video the user approved:
`look_check.py --ref <video.mp4> src/style/look_ref.json`.

Switches for one render: `--props='{"looklab":false,"motionlab":false}'`, `--props='{"motionblur":false}'`. For the gates: `MOTIONLAB=0` (checks the camera without the landing kicks). Camera lab: `--props='{"camlab":false}'`; gates `CAMLAB=0` (off) or `CAMLAB=full` (with shake and handheld). Effect lab: `--props='{"effectlab":false}'`; gates `EFFECTLAB=0`.

`Timeout (30000ms) exceeded rendering the component at frame N` with no open `delayRender()` handle: first check whether the computer slept during the render (macOS: `pmset -g log | grep "Entering Sleep"`), then render again. `caffeinate -i npm run render` stops idle sleep; closing the lid on battery still sleeps.

**Sound library.** `sound.json` knows built-in kinds (synthesised, no files) and `file:<name>` = `public/sfx/<name>.wav`. Those files are media, so they are not in git and neither a new project,
a migration nor an update carries them; the update and the migration print `SFX: public/sfx has N of M` when some are missing or outdated. sound.py builds the ones an act plays when it mixes it, once per project and machine;
`python3 src/engine/tools/sound.py --sfx-lib` builds all of them (`--force` = anew; files it did not make are left alone). Both need the program `earshot` (MIT; `uv tool install git+https://github.com/Leonxlnx/earshot`; works offline once installed).
Looking for a sound (door knock, wind)? `sound.py --list knock`. `"power": true` gives auras and power moves, `"hits": true` gives blows their sounds by themselves: src/engine/lab/sound/README.md. No earshot: copy `public/sfx` from a project that has it, or add your own `<name>.wav`. Your own sounds may use any other name.

## A remote render host (`render_host` is not `local`)
`<host>` = `render_host`, `<workspace>` = `pc_root`; both must be in the profile before the first full render. AGENTS.md, "Machines and publishing", has the command that starts a job there. From the project root:
```bash
python3 src/engine/tools/remote.py sync <host> '<workspace>' <id>                 # src, public/<id>, config; without the ._ files a Mac adds to a tar
python3 src/engine/tools/remote.py run  <host> '<workspace>' <id> --wait          # exit 0 only when the job said DONE and the video is there
scp "<host>:<workspace>/out/<id>_hd.mp4" out/
```
- Every job has its own script, log and status file in `out/jobs/` there. `run` waits for the job's own START and fails after 60 s without it: "the task was started" proves nothing (one fixed log file, held open by another program, once
  cost four hours in which nothing rendered). Without `--wait` you must run `remote.py wait <host> '<workspace>' <job>` (printed) before you tell the user anything about the render: exit 1 = FAILED with the end of the log, 3 = silent for 20 minutes.
- Windows (`C:\...`): a program started over ssh does not reach the GPU, so the job runs as a scheduled task in the session of the user who is logged in there. Somebody has to be logged in. Another way to start it: `--start "<command> {cmd}"`; write that into AGENTS.md.
- Golden frames are compared on the machine that rendered the references: `remote.py run <host> '<workspace>' --golden --wait`, fetch `out/golden`, `golden.py compare`.
- By hand: `COPYFILE_DISABLE=1 tar --exclude '._*' -czf - ...` on a Mac, one log per job, START and DONE lines written by the job itself.

## Step 6: subtitles and publishing (optional)
`episode.py srt <out.srt> <offsets.json> <words.json>` (a Short: offsets `{"off": [0.0], "dur": [<secs>]}`). Translate cue by cue, same timings.
Publishing is by hand unless the profile names a tool. ⏸ Ask first, disclose the AI voice where the platform asks, set the audience setting the user chose, and
read the result back from the platform. Never type the user's credentials.
