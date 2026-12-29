# A project from before rilsmotion

Signs: `src/engine/` exists, `src/cast/cast.ts` does not, and the characters (`LOOKS`, `SHAPES`) sit in `src/engine/chars/charparts.ts` and `chars_full/`.
`update_engine.py --check` recognises it and stops: an update would wipe the cast. Move it over once, on a branch, between two videos:

```bash
cd <project>                                                    # the folder that holds src/engine
git switch -c rilsmotion && git status                          # must be clean: commit, or git stash -u
python3 <rilsmotion>/skill/rilsmotion/scripts/migrate_legacy.py .            # dry run: builds the result in a temporary folder and prints the plan
python3 <rilsmotion>/skill/rilsmotion/scripts/migrate_legacy.py . --apply    # writes it, and updates the engine in the same run
```
Before `--apply`, render a few "before" stills: the lineup act from the front and the side, the hero in a real act, everybody with a painted costume or own hat.

## What goes where
| Was | Becomes |
|---|---|
| cast rows, own hats, own painters, `NAMES`, own gate words | `src/cast/cast.ts`, the rows copied as they were |
| ink, line, brush, face values | `src/style/style.ts`. Light and colour are only compared: `DIFFERENT` = copy those values over by hand |
| `src/engine/kits/` | `src/engine/kits_legacy/`, unchanged and yours. The acts import from there, so old sets look the same; new acts can use the current `src/engine/kits/` |
| acts | same files; `tsconfig.json` gets the new aliases, `set.tsx` one line that turns the look and motion labs off. Remove the line in a new act to get them. `solids.ts` of acts on the kota kit exports that kit's `SUPPORTS` for the FLOAT and SEAT gates |
| other edits in engine files | replaced by the engine; yours are in `engine-edits-<time>/` |
| STYLE lock, golden frames | copied to `references/`, wherever the old project kept them; the originals stay. See "Approvals" |
| root config | the engine's, with your extra scripts and packages; the old files are in `references/before_rilsmotion/` |

## Afterwards, before you commit
1. `VIDEO=<act> npm run types` and `npm run gates` for the lineup, the newest act and one act per own kit. The gates are newer and stricter than the project's old ones:
   compare with what the act gave before, and don't rebuild a published video for them. Types errors that were there before stay.
2. Render the same stills and compare. Film grain differs by a hair; lines, colours, hats and costumes must not.
3. Read `engine-edits-<time>/edits.patch`. Something you need that the engine lacks: report it to rilsmotion. Gates that knew your own kits' props are gone from the
   engine: words go into `VERBS` / `NOUNS` in `cast.ts`, the rest you check by eye.
4. Prove the rest of the STYLE lock (below), then ⏸ show the user the stills. `--approve` only for what is still listed as open, and only after their OK.
5. Missing `AGENTS.md` rules or `video-profile.md`: take them from `scripts/AGENTS.template.md` and `profiles/TEMPLATE.md`.

## Approvals
- A locked region whose code is the same (comments aside) stays approved under its new name: the hero's rows are now the hero rows in `cast.ts`, own kits and finished acts are
  `files` in `style_lock.json`. The script needs `node_modules` for this.
- A region whose code changed is listed and not locked. `migrate_legacy.py . --prove --frames <act>:<frame>,...` renders the golden frames plus yours with the engine from
  before the migration and with the current one, on this machine, full and lite (about 15 s per frame). Same pixels = locked without a new approval; the lock's history says so.
  It proves what the frames show: name frames from the act the user approved last, the lineup, and unusual faces and hats.
- Listed as `changed since their approval` or `no counterpart`: only the user can approve those.
- The lock now lives in `references/` next to `src/`; the old one is no longer read.

Undo before the commit: `git stash -u`. The script stops without writing when it does not recognise the layout; then move the cast by hand with `new-hero.md`.
