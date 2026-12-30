# AGENTS.md (rilsmotion itself)

This repo is the shared engine + recipe; channels live in their own projects (`new_project.sh`, run as SKILL.md "Engine commands" says).
- The project scripts run as `main` has them. To try a change to them or to the engine before it is on `main`: `python3 skill/rilsmotion/scripts/update_engine.py <scratch project> --ref .`
- `src/engine/` must stay free of characters, channel names, people, hosts and keys. Cast: `src/cast/`. Style: `src/style/`.
- The demo stays neutral: Nara and Tomo are examples, not anybody's hero.
- After an engine change: `npm run types`, `npm run gates`, both again with `VIDEO=_template` and `VIDEO=_lineup`, then look at stills.
- Showcase acts (a `src/videos/_*` act that imports `core/showcase`) ship to every project: no cast ids in them, only `LEAD`, `PARTNER`, `CHILD` (`src/engine/core/showcase.ts`). Gate them after a change there. On main: `_cameralab` (camera lab), `_effectlab` (effect lab), `_movelab` (motion lab: poses, gestures, fight moves).
- With both labs off (`--props='{"looklab":false,"motionlab":false}'`) the picture must equal the plain engine.
- No media in git. Ask before `--approve`, golden approvals or publishing.
- Customer projects (made with new_project.sh) are separate repos that use only the published skill. Never edit them from here: a gap they hit is fixed here, in skill/ or src/engine/, and reaches them through update_engine. Talk to them only the way a user of the skill would.
