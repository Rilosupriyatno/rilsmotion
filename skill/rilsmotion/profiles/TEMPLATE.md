---
# video-profile.md: it belongs in the project root = the folder that holds src/engine (often a subfolder of the repo), next to AGENTS.md.
# One `key: value` per line; comments on their own line. scripts/fill_brief.py reads this file and checks it against the template.
# No secrets here: name the env var or the file that holds a key, never the key.

# REQUIRED: fill every line with the user; `none` is a valid value.
channel: <channel name>
language: <language of the scripts>
report_language: <language of reports to the user>
narrator: <e.g. third person, never "I">
voice: <TTS voice of the narrator: a Gemini voice name, or with tts_provider elevenlabs a voice id>
hero_id: <id in src/cast/cast.ts, or "new" until the rig exists>
hero_name: <how the narrator names the hero>
hero_epithet: <a fixed phrase that describes the hero, word for word>
hero_look: <costume, colours, signature accessory>
hero_signature: <signature prop or gesture that gets a close insert>
hero_never: <words or traits the hero must never be given>
support_cast: <ids + names of recurring characters>
tone: <genre, humour, what draws people in>
banned_topics: <topics never used>
safety_line_rule: <when a video needs a safety line>
# an approved script that sets the voice, or none
canon_reference: <path of an approved script, or none>
# the act builders copy: your best approved act. Before you have one: a showcase act if this engine version has
# any (SKILL.md says how to list them; they have no voice or sound), else src/videos/_template. new_project.sh fills in one that is there
quality_bar: <path of an approved act to match>
# the folder this file is in, as an absolute path
project_root: <absolute path of the project>

# WHERE IT RENDERS: ask the user, don't guess. fill_brief.py stops with the question while this is open.
# This is the only place that says it; AGENTS.md holds just the command that starts a job there.
# local = full renders run on this machine; or the name of the render host as your ssh config has it
render_host: <"local", or the name of another machine that does the full renders>
# the render workspace on that host, as an absolute path there; none when render_host is local
pc_root: <workspace folder on the render host, or none>

# OPTIONAL: a line you delete counts as the value written here. Change what differs for you.
subtitle_languages: none
# fixed hashtags, without #Shorts (the brief adds it)
hashtags: none
# how a builder renders a still
stills_how: VIDEO=<act> npm run still -- --frame=<n> (writes out/still.png), on this machine
# on the render host: where finished videos are kept
pc_storage: none
# none = the built-in synthesis, or a tool / folder of sounds you may use
sfx_source: none (built-in synthesis)
# by hand, or the tool described in AGENTS.md, and the accounts it uses (names or ids, never a password or token)
publishing: by hand
youtube_account: none
postiz_integration: none
# how the scripts are told: NARRATOR, SCENE (dialogue carries it) or this: the writer chooses per video (references/script.md, section 0). For one video: mode=SCENE on the command line of fill_brief.py
mode: the writer chooses
# SCENE mode: a TTS voice for each speaking character, <name or id in cast.ts>=<voice>, comma separated. The narrator keeps `voice`. none = one narrator reads everything
voices: none
# who makes the voices: gemini (the default), or elevenlabs if the user wants that. With elevenlabs `voice` and `voices` hold voice ids (nara=<elevenlabs-voice-id>, ...): `python3 src/engine/tools/scene.py voices --lang <code> --search "<words>"` lists
# some to listen to, the user picks. The key comes from the environment variable ELEVENLABS_API_KEY, never from this file. It spends the user's credits
tts_provider: gemini
# none = the default of the provider (gemini-3.8-flash-tts, eleven_v4)
tts_model: none
# elevenlabs: the two letters of the language, e.g. id. none = taken from `language`
tts_language: none
# elevenlabs: e.g. stability=0.4, similarity_boost=0.8 (lower stability = more feeling, less even). none = the settings saved with the voice
tts_settings: none
# short name of this profile, when you keep several
profile: none
---

House rules in prose: running gags, recurring places, what the audience data says, how titles are written.
