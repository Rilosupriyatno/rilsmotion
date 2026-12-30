# Fix up front

Each line cost a re-render once. Put the relevant ones in the brief, and add your own to the project's AGENTS.md (Lessons) after every review.

| Flaw | Do this from the start |
|---|---|
| Flat, low-contrast night interior (LOOK fails) | TOD `'workshop'`, MOOD 0.12-0.25 |
| LOOK flat blamed on an effect `dim` when the floor was bare | read look_check's band and dark/normal split first; a 9:16 floor fills the bottom third, so its texture needs variation at 10-40 px, not fine grain |
| A folded prop read as a white pill | open every close insert on the contact sheet |
| Motion-blur flicker on a slow dolly | hard cut for short inserts |
| Faces slid and snapped on pose changes | solved in the engine; don't blend gaze per act |
| Ending cut right after the last word | `timeline.py ... --tail 4` on a Short and on the last act |
| A second character's head cut by the frame edge | check every head; CROP checks the subject only |
| Eating or writing with no hand and no motion | prop in the hand, three or more cued motions |
| Somebody jumped through a door | read the leap frame by frame against the door |
| A story rule nobody can see | test it per frame and report it |
| black halo round a person close to a wall | `export const AO = {strength: 0.5, radius: 0.16}` in the act's set.tsx (src/engine/lab/look/README.md); never write into `PREMIUM` |
| TTS read its style instruction aloud | `episode.py check ... --trim` finds and cuts it; don't pay for a second call |
| A failed render left the OLD mp4 in place | read the render log before using the file |
| Black frame after adding a hat | give the hat a size in `HATS` |
| Chrome ran out of memory | `--concurrency=2` or 3 |
