#!/bin/bash
# Run update_engine.py, new_project.sh or migrate_legacy.py as they are on main, whatever branch the rilsmotion checkout is on. This is the command to use:
#
#   git -C <rilsmotion> show main:skill/rilsmotion/scripts/run.sh | bash -s <rilsmotion> <script> <its arguments>
#
# git hands over main's copy of this file, and this file runs main's copy of the script: the copies lying in the checkout belong to its current branch and may be old.
# The checkout is only read. With --ref <branch|tag|commit> among the arguments the script comes from there (from main if that version has no run.sh yet);
# --ref . runs the files as they lie in the checkout.
main() {
  set -euo pipefail
  local repo script ref="" prev="" a from="" r dir=skill/rilsmotion/scripts
  [ $# -ge 2 ] || { echo "usage: run.sh <rilsmotion checkout> update_engine.py|new_project.sh|migrate_legacy.py <arguments>" >&2; exit 2; }
  repo=$(git -C "$1" rev-parse --show-toplevel) || exit 2
  script=$2; shift 2
  case "$script" in update_engine.py|new_project.sh|migrate_legacy.py) ;; *) echo "run.sh: unknown script $script" >&2; exit 2;; esac
  [ ! -f "$repo/references/engine_version.json" ] || { echo "$repo is a project, not the rilsmotion checkout" >&2; exit 2; }
  for a in "$@"; do
    [ "$prev" != --ref ] || ref=$a
    case "$a" in --ref=*) ref=${a#--ref=};; esac
    prev=$a
  done
  if [ "$ref" = . ]; then
    dir=$repo/$dir
  else
    for r in ${ref:+"$ref"} main origin/main; do
      if git -C "$repo" cat-file -e "$r:$dir/run.sh" 2>/dev/null; then from=$r; break; fi
    done
    [ -n "$from" ] || { echo "STOPPED: nothing was changed. No $dir/run.sh on ${ref:+$ref, }main or origin/main in $repo" >&2; exit 2; }
    TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
    git -C "$repo" archive "$from:$dir" | tar xf - -C "$TMP"
    dir=$TMP
  fi
  export RILSMOTION_CHECKOUT="$repo"          # the scripts run from a temporary folder: this is where they ask git
  case "$script" in                           # stdin is this file, when it comes through a pipe: not for the script
    *.sh) bash "$dir/$script" "$@" </dev/null;;
    *) python3 -B "$dir/$script" "$@" </dev/null;;
  esac
}
main "$@"
exit
