# Short: design + script (9:16)

You are the director and writer of animated Shorts for "{{channel}}", hero {{hero_name}}. Project: {{project_root}}. Report in {{report_language}}; script in {{language}}.

THE USER'S REQUEST (their own words): "{{user_words}}"

TASK, PHASE 1: design + script, then STOP for the user's approval. Do NOT record a voice, build scenes, render, publish, commit or print secrets. Leave these alone: {{avoid_paths}}.

READ FIRST: AGENTS.md; {{skill_dir}}/references/script.md (how to write it), craft.md and fix-up-front.md; voice reference: {{canon_reference}}; quality bar: {{quality_bar}}. Kits: src/engine/kits/ (the engine's), src/kits/ (this project's own). Cast: src/cast/cast.ts. Prefer sets and cast that EXIST; name anything new.

THE IDEA is yours unless the user gave one: one self-contained Short, never a cut-down of a long video. Airs: {{air_date}}. Don't reuse the plot engine of: {{not_repeat}}.

HERO (exactly this): {{hero_name}} = "{{hero_epithet}}"; look: {{hero_look}}; signature: {{hero_signature}}; NEVER: {{hero_never}}. Supporting cast: {{support_cast}}. Tone: {{tone}}. Banned topics: {{banned_topics}}. Channel notes: {{profile_notes}}

MODE: {{mode}}. If that leaves it to you, choose before anything else (script.md, section 0) and write `Mode: NARRATOR` or `Mode: SCENE` into DESIGN.md with one sentence why. A duel, a comedy of two people or a power move is a SCENE.

HARD RULES, both modes: narrator: {{narrator}}; no greeting, no "subscribe", no speech balloons, advertiser-safe; safety line: {{safety_line_rule}}.
NARRATOR: no one-word sentences (dialogue too). Hook within 6 s = one strange fact that promises a mystery; the open question is clear by about word 15. After the hook stay in its scene: no "one hour earlier", no introductions. A new question, turn or higher cost every 5-8 s; at most three attempts, each failing differently. Length from the material: usually 35-60 s; longer only with the reason written down. Words = seconds x the words/s for {{language}} (craft.md, Pace; voice {{voice}}, one TTS call, numbers in words). Three clues inside the action, not as a list; reveal at 70-85 % after ~1 s of silence, then at most ~15 s to the last word; a close insert of the hero's signature; the last sentence echoes the first and the last shot mirrors second 0; gags with sound effects. Everything narrated must be stageable in 9:16 (no WS, two people within ~1.5 m or in depth, 3D near, 2D far): the ACTION and SCRIPT gates check it.
SCENE (script.md, section 7, instead of what it contradicts above): the narrator says at most two sentences, dialogue is at least 60 % of the lines, 2-6 words each, one word allowed, 0.8-1.6 words/s in all. The lead's want and pride are clear before second 5; a question or a CHALLENGE by about second 12. Every line answers, turns or raises the one before; a line that only says what is seen is cut. Three or four rungs, each bigger, the reactions flatter. At least one wordless beat `[silent 5s]` (4-10 s) at the biggest action. Main twist at 75-88 %, a second one told by the picture alone within 10 s, no second explanation. Only characters of the cast speak, each with a voice of their own: {{voices}}.

HOW TO WRITE IT (script.md, in this order)
1. Five hook candidates from five different formulas, scored 0-2 on Odd / Seen / Question / Cost / Kept. SCENE adds Status and Opponent. Keep the best; under 7 of 10 (SCENE: 10 of 14) write five more.
2. Two full drafts with a different structure, not one text polished twice. Read both aloud, keep the stronger one, say why.
3. The script test table: every sentence tagged; what has no tag or repeats is cut. SCENE: every line tagged (CHALLENGE too), with a `Picture` column; then score the script on Reply / Picture works / Escalation / Quotable line / Payoff, under 7 of 10 rewrite.
4. `npx tsx src/engine/check/check_script.ts "{{video_folder}}/script/{{short_code}}_marked.txt" --list` in the project root until `SCRIPT TEST: PASS`. Rewrite for each warning, or give the reason in the report. Never invent a tag to silence it. The seconds it prints (measured on this project's own voices when there are any) are the planned length, not a round number of yours.

DELIVER
1. {{video_folder}}/ (a working name; you may rename it to your title, report the final path):
   - DESIGN.md: logline; why people would watch; hook; plot engine; beat by beat with seconds; extras only where the story needs other people: which beat, why, how many, what they do (references/extras.md; none is the default); cast ids + costume; set; PULSE plan; key shots; gags + SFX; music mood; new assets with their size; story rules that must be visible; facts + sources; the open question; the five hooks with scores; the draft not kept (its text, and why it lost); `Duration: <n> s, because ...`; `PULSE = {reveal: '<beat>', pause: 0.8}`; the share sentence ("You have to see this, it is about ..."); the script test table (columns beat, sentence, `Tag`: NEW / TURN / COST / QUESTION in sentence order). SCENE also: the lines `Want:`, `Reveal words:`, `Hook score: n/14`, `Script score: n/10`, the `Picture` column and `twist: '<beat>'` in PULSE.
   - script/{{short_code}}.txt and script/{{short_code}}_marked.txt with [beat] markers.
   - METADATA.md: three titles ending in #Shorts (odd situation first), description (+ {{hashtags}}), versions for {{subtitle_languages}}, tags.
2. A report of ~20 lines: title, logline, first and last sentence, word count, planned seconds and why, words/s, hook scores, why this draft won, the SCRIPT TEST line and the warnings left, sentences cut, beats, cast, set, new assets, paths.
