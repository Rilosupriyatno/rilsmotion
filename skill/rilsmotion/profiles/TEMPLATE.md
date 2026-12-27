---
# video-profile.md: one `key: value` per line (scripts/fill_brief.py reads them). Fill every line with the user; `none` is a valid value.
# No secrets here: name the env var or the file that holds a key, never the key.
channel: <channel name>
language: <language of the scripts>
report_language: <language of reports to the user>
subtitle_languages: <e.g. English + Spanish>
narrator: <e.g. third person, never "I">
voice: <TTS voice name; the default tool uses Gemini TTS voices>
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
canon_reference: <path of an approved script that sets the voice, or none>
quality_bar: <path of an approved act to match, e.g. src/videos/demo_short>
hashtags: <fixed hashtags, without #Shorts>
project_root: <absolute path of the project>
stills_how: <how a builder renders a still, e.g. VIDEO=<act> npm run still -- --frame=N, on this machine>
render_host: <local, or the name of the remote host described in AGENTS.md>
sfx_source: <none (built-in synthesis), or a tool / folder of sounds you may use>
publishing: <by hand, or the tool and account described in AGENTS.md>
---

House rules in prose: running gags, recurring places, what the audience data says, how titles are written.
