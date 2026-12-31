#!/usr/bin/env python3
"""Which labs does this change touch, and what has to be run before it goes to main?  (rilsmotion itself; the map in words: AGENTS.md, "Lab map")

  python3 skill/rilsmotion/scripts/which_lab.py [base]      changes since the branch left <base> (default: main), uncommitted and new files too
  ... --files <path> ...                                    these paths instead of git's

Prints only; runs nothing.
"""
import argparse, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BASE_ACTS = ['demo_short', '_template', '_lineup']          # gated after every engine change
SHOWCASES = ['_cameralab', '_effectlab', '_movelab', '_assets', '_scene']
PLAIN = """labs off = plain engine: the same stills with --props='{"looklab":false,"motionlab":false}' before and after"""
GOLDEN = 'python3 src/engine/tools/golden.py render, then compare (when golden frames are approved)'
C, E, S, D = 'src/engine/check/', 'src/engine/', 'skill/rilsmotion/', 'src/engine/tools/'

# lab: (paths, acts to gate on top of BASE_ACTS, other checks). The longest matching path wins.
LABS = {
    'characterlab': ([E + 'chars/', E + 'chars_full/', E + 'core/crowd', E + 'core/seat', C + 'check_extras', C + 'plan', S + 'references/extras.md', S + 'references/new-hero.md'],
                     SHOWCASES, ['stills of _lineup: front 30, side 90, back 150', 'chars/ and chars_full/ are twins: make the same change in both']),
    'motionlab': ([E + 'lab/motion/', E + 'fx/'], SHOWCASES, [PLAIN]),
    'cameralab': ([E + 'camera/', E + 'lab/camera/', C + 'check_camlab'], SHOWCASES, [PLAIN]),
    'kitlab': ([E + 'kits/', D + 'catalogue.py'], SHOWCASES, ['stills of every act that uses the kit; flicker.py on a render (z-fighting)', 'a changed or new asset: python3 src/engine/tools/catalogue.py']),
    'looklab': ([E + 'look/', E + 'lab/look/'], SHOWCASES, [PLAIN, 'look_check.py and flicker.py on a render', GOLDEN]),
    'effectlab': ([E + 'lab/effect/', C + 'check_effect'], ['_effectlab', '_movelab'], []),
    'soundlab': ([E + 'lab/sound/', D + 'tts.py', D + 'eleven.py', D + 'test_eleven.py', D + 'scene.py', D + 'sound.py', D + 'sfx_lib.json', D + 'power_cues.ts', D + 'fw_transcribe.py'], ['_effectlab', '_scene'],
                 ['python3 src/engine/tools/test_eleven.py (the voice tools, no network)', 'python3 src/engine/tools/sound.py demo_short out/demo_sound, and _effectlab out/effectlab_sound (power sounds); the user judges by ear']),
    'scriptlab': ([C + 'check_script', C + 'script_words.json', S + 'references/script.md'], ['_scene'],
                  ['npx tsx src/engine/check/check_script.ts src/videos/demo_short/script_marked.txt, and src/videos/_scene/script_marked.txt (SCENE mode): both PASS']),
    'qualitylab': ([C, E + 'core/solids', D + 'golden.py', D + 'look_check.py', D + 'flicker.py', D + 'sheet.py', S + 'references/gates.md', 'references/'], SHOWCASES,
                   ['a changed gate: show that it still fails on a bad case', 'a changed render check: run it on a finished render']),
    'engine': ([E, 'src/index.ts', 'src/Root.tsx', 'src/types.d.ts', 'package.json', 'package-lock.json', 'tsconfig.json', 'remotion.config.ts'],
               SHOWCASES, [PLAIN]),
    # not labs, but they need something too
    'cast / style of the demo': (['src/cast/', 'src/style/'], [], ['npm run style']),
    'acts': (['src/videos/'], [], []),
    'recipe and project scripts': ([S], [], []),
}
DOCS = ('.md',)


def lab_of(path):
    hits = [(len(p), lab) for lab, (paths, _, _) in LABS.items() for p in paths if path.startswith(p)]
    return max(hits)[1] if hits else None


def git(*args):
    r = subprocess.run(['git', '-C', str(ROOT), *args], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr.strip() or f'git {args[0]} failed')
    return r.stdout.strip()


def changed(base):
    fork = git('merge-base', base, 'HEAD')
    out = git('diff', '--name-only', '--no-renames', '-z', fork) + '\0' + git('ls-files', '--others', '--exclude-standard', '-z')
    return sorted({p for p in out.split('\0') if p})


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('base', nargs='?', default='main'); ap.add_argument('--files', nargs='+')
    a = ap.parse_args()
    paths = a.files or changed(a.base)
    if not paths: print(f'nothing changed since {a.base}'); return
    touched = {}
    for p in paths: touched.setdefault(lab_of(p) or 'no lab', []).append(p)
    print('touched:')
    for lab, ps in touched.items(): print(f'  {lab}: ' + ', '.join(ps[:6]) + (f' and {len(ps) - 6} more' if len(ps) > 6 else ''))

    acts, checks = [], []
    for lab, ps in touched.items():
        code = [p for p in ps if not p.endswith(DOCS)]
        if lab not in LABS or not code: continue          # words only: nothing to gate
        if lab == 'acts': acts += [p.split('/')[2] for p in code if p.count('/') > 2]
        elif lab != 'recipe and project scripts': acts += BASE_ACTS + LABS[lab][1]
        checks += LABS[lab][2]
    acts = [x for x in dict.fromkeys(acts) if (ROOT / 'src/videos' / x).is_dir()]
    print('required before main:')
    print('  python3 skill/rilsmotion/scripts/check_private.py --self-test && python3 skill/rilsmotion/scripts/check_private.py (no key, voice id or account id of anybody)')
    for x in acts: print(f'  VIDEO={x} npm run types && VIDEO={x} npm run gates')
    if acts: print('  stills of these acts, looked at')
    for c in dict.fromkeys(checks): print('  ' + c)
    print('  a scratch project updates to this branch (commit first): python3 skill/rilsmotion/scripts/update_engine.py <scratch project> --ref <branch>')


if __name__ == '__main__': main()
