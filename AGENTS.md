# AGENTS.md (rilsmotion itself)

This repo is the shared engine + recipe; channels live in their own projects (`skill/rilsmotion/scripts/new_project.sh`).
- `src/engine/` must stay free of characters, channel names, people, hosts and keys. Cast: `src/cast/`. Style: `src/style/`.
- The demo stays neutral: Nara and Tomo are examples, not anybody's hero.
- After an engine change: `npm run types`, `npm run gates`, both again with `VIDEO=_template` and `VIDEO=_lineup`, then look at stills.
- `src/videos/_effectlab` and `_cameralab` ship to every project: no cast ids in them, only `LEAD`, `PARTNER`, `CHILD` (`src/engine/core/showcase.ts`). Gate them after a change there.
- With both labs off (`--props='{"looklab":false,"motionlab":false}'`) the picture must equal the plain engine.
- No media in git. Ask before `--approve`, golden approvals or publishing.
