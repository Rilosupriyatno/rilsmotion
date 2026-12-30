#!/bin/bash
# Start a new project from rilsmotion: engine, style defaults, placeholder cast, template + lineup, the showcase acts if the engine has any, skill, rules file, profile.
# usage: git -C <rilsmotion> show main:skill/rilsmotion/scripts/run.sh | bash -s <rilsmotion> new_project.sh <new-dir> [--with-demo] [--ref <branch|tag|commit>]
#   --with-demo   keeps the demo Short and its cast as a worked example
#   --ref         the version to start from (default: main, whatever branch the rilsmotion checkout is on; it is never switched). --ref . = its files as they are now
# Refuses a folder that is not empty. Does not install packages, does not touch anything outside <new-dir>.
set -euo pipefail
USAGE="usage: new_project.sh <new-dir> [--with-demo] [--ref <branch|tag|commit>]"
ARGS=("$@")
DEST=${1:?$USAGE}; shift
case "$DEST" in -*) echo "$USAGE" >&2; exit 1;; esac
DEMO=""; REF=""
while [ $# -gt 0 ]; do case "$1" in
  --with-demo) DEMO=$1; shift;;
  --ref) REF=${2:?$USAGE}; shift 2;;
  *) echo "unknown option $1. $USAGE" >&2; exit 1;;
esac; done
SCRIPTS=$(cd -P "$(dirname "$0")" && pwd)
CHECKOUT=${RILSMOTION_CHECKOUT:-$(cd -P "$SCRIPTS/../../.." && pwd)}          # run.sh runs this file from a temporary folder and names the checkout
[ -d "$CHECKOUT/src/engine" ] || { echo "no engine at $CHECKOUT/src/engine" >&2; exit 1; }
[ -d "$DEST" ] && [ -n "$(ls -A "$DEST")" ] && { echo "$DEST is not empty; not touching it" >&2; exit 1; }
ue() { PYTHONPATH="$SCRIPTS" python3 -B -c "import sys, pathlib, update_engine as ue; $1" "${@:2}"; }
OTHER=$(ue 'print(ue.other_version("new_project.sh", sys.argv[1] or None) or "")' "$REF")      # this file belongs to another branch than the wanted version: run that one's
if [ -n "$OTHER" ]; then git -C "$CHECKOUT" show "$OTHER:skill/rilsmotion/scripts/run.sh" | bash -s "$CHECKOUT" new_project.sh "${ARGS[@]}"; exit; fi
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
SRC=$(ue 'ue.use_ref(sys.argv[1] or None, sys.argv[2]); print(ue.SRC)' "$REF" "$TMP")      # the engine of that version
SKILL="$SRC/skill/rilsmotion"
mkdir -p "$DEST/public" "$DEST/src/videos" "$DEST/src/kits" "$DEST/references/golden_frames" "$DEST/briefs" "$DEST/videos" "$DEST/skill"
DEST=$(cd "$DEST" && pwd)
cp "$SRC"/{package.json,package-lock.json,tsconfig.json,remotion.config.ts,.gitignore} "$DEST/"
cp -R "$SRC"/src/{engine,style,cast,index.ts,Root.tsx,types.d.ts} "$DEST/src/"
cp -R "$SRC"/src/videos/{_template,_lineup} "$DEST/src/videos/"
ue 'print("\n".join(ue.showcase(pathlib.Path(sys.argv[1]))))' "$SRC" | while IFS= read -r act; do [ -z "$act" ] || cp -R "$SRC/$act" "$DEST/src/videos/"; done
cp -R "$SKILL" "$DEST/skill/rilsmotion"
touch "$DEST/public/.gitkeep" "$DEST/src/kits/.gitkeep" "$DEST/references/golden_frames/.gitkeep"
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
python3 "$SCRIPTS/update_engine.py" "$DEST" --init ${REF:+--ref "$REF"}          # what the engine shipped: update_engine.py tells your edits from old versions by it
echo "created $DEST"
ue 'print("showcase acts of this engine version:", ", ".join(ue.showcase(pathlib.Path(sys.argv[1]))) or "none")' "$SRC"
echo "sounds: the built-in kinds need no files; for \"file:<name>\", \"power\" and \"hits\" in sound.json, sound.py builds what an act plays, with the program earshot ($(command -v earshot >/dev/null && echo "installed" || echo "not installed: uv tool install git+https://github.com/Leonxlnx/earshot"))"
INIT="git init && "; git -C "$DEST" rev-parse --git-dir >/dev/null 2>&1 && INIT=""          # already inside a repo: the project is a subfolder of it
echo "next: cd \"$DEST\" && ${INIT}npm install && npm run gates; then fill video-profile.md (with the user; also render_host: which machine does the full renders) and AGENTS.md (both stay in this folder, the project root), and make your character (skill/rilsmotion/references/new-hero.md)"
