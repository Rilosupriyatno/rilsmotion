#!/bin/bash
# Start a new project from rilsmotion: engine, style defaults, placeholder cast, template + lineup, the showcase acts if the engine has any, skill, rules file, profile.
# usage: new_project.sh <new-dir> [--with-demo]      (--with-demo keeps the demo Short and its cast as a worked example)
# Refuses a folder that is not empty. Does not install packages, does not touch anything outside <new-dir>.
set -euo pipefail
DEST=${1:?usage: new_project.sh <new-dir> [--with-demo]}
DEMO=${2:-}
[ -z "$DEMO" ] || [ "$DEMO" = "--with-demo" ] || { echo "unknown option $DEMO" >&2; exit 1; }
SKILL=$(cd -P "$(dirname "$0")/.." && pwd)
SRC=$(cd -P "$SKILL/../.." && pwd)
[ -d "$SRC/src/engine" ] || { echo "no engine at $SRC/src/engine" >&2; exit 1; }
[ -d "$DEST" ] && [ -n "$(ls -A "$DEST")" ] && { echo "$DEST is not empty; not touching it" >&2; exit 1; }
mkdir -p "$DEST/public" "$DEST/src/videos" "$DEST/references/golden_frames" "$DEST/briefs" "$DEST/videos" "$DEST/skill"
DEST=$(cd "$DEST" && pwd)
cp "$SRC"/{package.json,package-lock.json,tsconfig.json,remotion.config.ts,.gitignore} "$DEST/"
cp -R "$SRC"/src/{engine,style,cast,index.ts,Root.tsx,types.d.ts} "$DEST/src/"
cp -R "$SRC"/src/videos/{_template,_lineup} "$DEST/src/videos/"
ue() { PYTHONPATH="$SKILL/scripts" python3 -B -c "import sys, pathlib, update_engine as ue; $1" "$2"; }
ue 'print("\n".join(ue.showcase(pathlib.Path(sys.argv[1]))))' "$SRC" | while IFS= read -r act; do [ -z "$act" ] || cp -R "$SRC/$act" "$DEST/src/videos/"; done
cp -R "$SKILL" "$DEST/skill/rilsmotion"
touch "$DEST/public/.gitkeep" "$DEST/references/golden_frames/.gitkeep"
echo '{"frames": []}' > "$DEST/references/golden_frames.json"          # your approvals, not the source project's
echo '{"approved": null, "reason": "nothing locked yet", "regions": {}, "history": []}' > "$DEST/references/style_lock.json"
if [ "$DEMO" = "--with-demo" ]; then
  cp -R "$SRC/src/videos/demo_short" "$DEST/src/videos/"
else
  cp "$SRC/src/cast/cast.template.ts" "$DEST/src/cast/cast.ts"
  for f in package.json remotion.config.ts; do sed 's/demo_short/_template/g' "$DEST/$f" > "$DEST/$f.tmp" && mv "$DEST/$f.tmp" "$DEST/$f"; done
fi
cp "$SKILL/scripts/AGENTS.template.md" "$DEST/AGENTS.md"
DEST_SED=$(printf '%s' "$DEST" | sed 's/[\\&#]/\\&/g')   # a path may hold & # or a backslash
BAR=$(ue 'print(ue.first_bar(pathlib.Path(sys.argv[1])))' "$DEST")      # an act that is really there; the user's first approved act replaces it
sed -e "s#^project_root: .*#project_root: $DEST_SED#" -e "s#^quality_bar: .*#quality_bar: $BAR#" "$SKILL/profiles/TEMPLATE.md" > "$DEST/video-profile.md"
python3 "$SKILL/scripts/update_engine.py" "$DEST" --init          # what the engine shipped: update_engine.py tells your edits from old versions by it
echo "created $DEST"
echo "sounds: the built-in kinds need no files; for \"file:<name>\" in sound.json run once: python3 src/engine/tools/sound.py --sfx-lib"
INIT="git init && "; git -C "$DEST" rev-parse --git-dir >/dev/null 2>&1 && INIT=""          # already inside a repo: the project is a subfolder of it
echo "next: cd \"$DEST\" && ${INIT}npm install && npm run gates; then fill video-profile.md and AGENTS.md (both stay in this folder, the project root), and make your character (skill/rilsmotion/references/new-hero.md)"
