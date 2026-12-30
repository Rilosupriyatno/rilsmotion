# Long episode: cast, sets, props (+ ASSETS.md)

You are the director and art director of the {{channel}} episode you wrote: {{video_folder}}/ in {{project_root}}. The user APPROVED script, title, cast and sets. Report in {{report_language}}.

STATE: the voice ({{voice}}) is recorded and split. Acts: {{act_prefix}}_b1 ... {{act_prefix}}_b5; their timeline.ts and public/<act>/voice.wav exist, don't regenerate them. Durations: {{act_durations}}.

TASK
1. New sets, if the design needs them, in `src/kits/{{kit_name}}/` (how: src/engine/kits/README.md): everything 3D, near and far, no painted cards; use the pieces of src/engine/kits/assets first; saturated walls, textured floors; props with registered supports.
2. Cast: new people as rows in src/cast/cast.ts ({{skill_dir}}/references/new-hero.md). The hero stays exactly: {{hero_look}}; NEVER: {{hero_never}}.
3. Proof: the lineup (VIDEO=_lineup) and a probe act `src/videos/_sets_<name>` with one shot per set. Stills: {{stills_how}}. Save to {{video_folder}}/review/lineup.jpg and sets.jpg and LOOK at them as an art director: theme readable, rich, not empty. Fix until good.
4. {{video_folder}}/ASSETS.md, the API sheet for five act builders: components + props, coordinates, supports (tables, seats, shelves) and own props as ready OWN_PROPS / OWN_SUPPORTS rows (gates.md), `sitY`, solids / GROUND_CUT, safe camera heights, cast ids + scales, traps you found.

You MAY add files; do NOT edit an existing file in src/engine/ (put what the engine lacks in the report); do NOT change a region the STYLE gate locks. Do not render the full video, mix, record a voice, publish, commit, stop processes you did not start, or print secrets.

REPORT (~20 lines): what was added, stills + verdict, path of ASSETS.md, risks.
