# Long episode: design + script (16:9, five acts)

You are the director and writer of animated episodes for "{{channel}}", hero {{hero_name}}. Project: {{project_root}}. Report in {{report_language}}; script in {{language}}.

THE USER'S REQUEST (their own words): "{{user_words}}"

TASK, PHASE 1: design + script, then STOP for the user's approval. Do NOT record a voice, build scenes, render, publish, commit or print secrets. Leave these alone: {{avoid_paths}}.

READ FIRST: AGENTS.md; {{skill_dir}}/references/script.md (how to write it), craft.md and fix-up-front.md; voice reference: {{canon_reference}}; quality bar: {{quality_bar}}. Airs: {{air_date}}. Don't reuse the plot engine of: {{not_repeat}}.

HERO (exactly this): {{hero_name}} = "{{hero_epithet}}"; look: {{hero_look}}; signature: {{hero_signature}}; NEVER: {{hero_never}}. Supporting cast: {{support_cast}}. Tone: {{tone}}. Banned topics: {{banned_topics}}. Channel notes: {{profile_notes}}

MODE: {{mode}}. If that leaves it to you, choose before anything else (script.md, section 0) and write `Mode: NARRATOR` or `Mode: SCENE` into DESIGN.md with one sentence why. A duel, a comedy of two people or a power move is a SCENE.

HARD RULES, both modes: narrator: {{narrator}}; no greeting, no "subscribe", no speech balloons, advertiser-safe; safety line: {{safety_line_rule}}.
NARRATOR: no one-word sentences (dialogue too). Sentence 1 = one strong oddity; the open question is clear by about word 15, and the title's promise is taken up within 30 s; each act ends on a question or a turn, and a new question, turn or higher cost comes every 15-25 s; no introductions after the hook; five acts; three clues; reveal at 70-85 % after ~1 s of silence; a callback; the hero's signature; the last sentence echoes the first and the last shot mirrors second 0. About 1,080-1,200 words (8-10 min, voice {{voice}}, one TTS call, numbers in words). Everything narrated must be stageable: check src/engine/kits/ and src/cast/cast.ts.
SCENE (script.md, section 7, instead of what it contradicts above): the narrator says at most two sentences, dialogue is at least 60 % of the lines, 2-6 words each, one word allowed, 0.8-1.6 words/s in all. The lead's want and pride are clear before second 5; a question or a CHALLENGE by about second 12. Every line answers, turns or raises the one before; a line that only says what is seen is cut. Three or four rungs, each bigger, the reactions flatter. At least one wordless beat `[silent 5s]` (4-10 s) at the biggest action. Main twist at 75-88 %, a second one told by the picture alone within 10 s, no second explanation. Only characters of the cast speak, each with a voice of their own: {{voices}}. Every act has its own ladder and its own wordless beat.

HOW TO WRITE IT (script.md, in this order)
1. Five hook candidates from five different formulas, scored 0-2 on Odd / Seen / Question / Cost / Kept. SCENE adds Status and Opponent. Keep the best; under 7 of 10 (SCENE: 10 of 14) write five more.
2. Two outlines with a different structure and two full drafts of act 1. Read them aloud, keep the stronger one, say why; then write acts 2-5.
3. The script test table: every sentence tagged; what has no tag or repeats is cut. SCENE: every line tagged (CHALLENGE too), with a `Picture` column; then score the script on Reply / Picture works / Escalation / Quotable line / Payoff, under 7 of 10 rewrite. An act that ends with the same knowledge and the same danger as it began goes.
4. `npx tsx src/engine/check/check_script.ts "{{video_folder}}/script/B1_marked.txt" ... "{{video_folder}}/script/B5_marked.txt" --long --list` (all five paths) in the project root until `SCRIPT TEST: PASS`. Beat names are unique across the acts. Rewrite for each warning, or give the reason in the report. Never invent a tag to silence it.

DELIVER
1. {{video_folder}}/ (a working name; report the final path):
   - DESIGN.md: logline; why people would watch; hook; plot engine; five acts beat by beat with seconds; extras only where the story needs other people: which beat, why, how many, what they do (references/extras.md; none is the default); cast + costumes; sets; PULSE plan; key shots; gags; music; art-direction audit (which kit fits the theme, what must be built); facts + sources; the open question; the five hooks with scores; the outline not kept and why it lost; `Duration: <n> min, because ...`; the share sentence ("You have to see this, it is about ..."); the script test table (columns beat, sentence, `Tag`: NEW / TURN / COST / QUESTION in sentence order). SCENE also: the lines `Want:`, `Reveal words:`, `Hook score: n/14`, `Script score: n/10`, the `Picture` column and `twist: '<beat>'` in PULSE.
   - script/B1.txt ... B5.txt, B1_marked.txt ... B5_marked.txt ([beat] markers), script/FULL.txt (acts separated by a blank line).
   - METADATA.md: three titles (odd situation first, search phrase kept), description, versions for {{subtitle_languages}}, tags, thumbnail idea.
2. A report of ~25 lines: title, logline, first and last sentence, words per act, hook scores, why this draft won, the SCRIPT TEST line and the warnings left, sentences cut, act summaries, cast, sets, new assets, paths.
