#!/usr/bin/env python3
"""Bring a project's engine to the version on this rilsmotion checkout's main branch.

  git -C <rilsmotion> show main:skill/rilsmotion/scripts/run.sh | bash -s <rilsmotion> update_engine.py <project>      update (run.sh says why this form)
  ... update_engine.py <project> --check           change nothing, print what would happen to every file; exit 1 when the engine is behind or was edited
  ... update_engine.py <project> --replace-edits   save edited engine files to engine-edits-<time>/, then take the engine's version
  ... update_engine.py <project> --move-kits       no update: move your own kits from src/engine/kits/ to src/kits/ and correct the imports
  ... --ref <branch|tag|commit>                            another version than main; --ref . = the checkout's files as they are now, uncommitted ones too

The checkout may have any branch checked out: the version is read from git into a temporary folder, and the checkout itself is never switched or changed.
Started as a file of the checkout (python3 .../update_engine.py), this script first compares itself with the wanted version and hands over to that one if it differs.
(A copy of rilsmotion without git, e.g. an unpacked zip, is used as it is: python3 <rilsmotion>/skill/rilsmotion/scripts/update_engine.py <project>.)

<project> is the folder that holds src/engine (often not the top of the repo; a wrong folder gets a suggestion). COMMIT OR STASH FIRST: apart
from --check it only runs on a clean git tree, so that git diff shows the update and git can undo it.
A project from before rilsmotion (its cast inside src/engine/chars/charparts.ts) is moved over once with migrate_legacy.py, next to this script.

ENGINE  owns src/engine, src/index.ts, src/Root.tsx, src/types.d.ts, skill/rilsmotion. An edited one stops the update before anything is written.
        Also the showcase acts this engine version has (src/videos/_* that play with engine/core/showcase.ts; maybe none), unless the project
        already had an act of its own under that name: that one stays. A showcase act this version no longer has is removed; with a change of yours in
        it, it stays and the run warns.
SHARED  package.json, package-lock.json, tsconfig.json, remotion.config.ts: updated while you have not edited them, otherwise kept and reported.
PROJECT owns everything else (cast, style, src/kits = your own kits, all other videos, public, references, profile, AGENTS.md) and every file it ADDED
        under src/engine. Those are never written or deleted; a kit of yours under src/engine/kits gets a WARNING; --move-kits moves it to src/kits.

references/engine_version.json holds the fingerprint of every file as the engine shipped it; that is how an edit is told from an old version.
A project made before that file existed is compared with the git history of the rilsmotion checkout instead.
"""
import argparse, atexit, difflib, hashlib, json, os, re, shlex, shutil, subprocess, sys, tempfile, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPTS = 'skill/rilsmotion/scripts'
CHECKOUT = Path(os.environ.get('RILSMOTION_CHECKOUT') or HERE.parents[2]).resolve()      # where git is asked; run.sh names it
SRC, REF = CHECKOUT, None      # the engine files that are copied, and the commit they come from (None = the checkout's files as they are): use_ref()


def showcase(root):
    """the showcase acts that exist in root: they cast themselves from src/engine/core/showcase.ts, so they play with any project's cast"""
    return [f'src/videos/{d.name}' for d in sorted((root / 'src/videos').glob('_*'))
            if any('core/showcase' in f.read_text(encoding='utf-8') for f in d.glob('*.ts*'))]


def first_bar(root):
    """the act to match while the project has no approved act of its own: a showcase act, else the plain template"""
    acts = sorted(showcase(root), key=lambda a: not a.endswith('/_effectlab')) + ['src/videos/_template', 'src/videos/_lineup']
    return next((a for a in acts if (root / a).is_dir()), 'none')


OWNED = ['src/engine', 'src/index.ts', 'src/Root.tsx', 'src/types.d.ts', 'skill/rilsmotion']
SHOWCASE = showcase(SRC)
ENGINE = [*OWNED, *SHOWCASE]
SHARED = ['package.json', 'package-lock.json', 'tsconfig.json', 'remotion.config.ts']
STARTER = {'package.json', 'remotion.config.ts'}      # new_project.sh points these at _template when the demo is left out
VERSION = 'references/engine_version.json'
JUNK = {'__pycache__', '.DS_Store', 'node_modules'}


def canon(path, data):
    data = data.replace(b'\r\n', b'\n')               # a Windows checkout is not an edit
    return data.replace(b'demo_short', b'_template') if path in STARTER else data


def sha(path, data):
    """git's blob id, so a fingerprint can also be looked up in the checkout's history"""
    data = canon(path, data)
    return hashlib.sha1(b'blob %d\0' % len(data) + data).hexdigest()


def git(*args):
    r = subprocess.run(['git', '-C', str(CHECKOUT), *args], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    return r.stdout if r.returncode == 0 else b''


def files(root):
    out = set()
    for m in ENGINE + SHARED:
        p = root / m
        if p.is_file(): out.add(m)
        for d, dirs, names in os.walk(p):
            dirs[:] = [x for x in dirs if x not in JUNK]
            out.update((Path(d) / n).relative_to(root).as_posix() for n in names if n not in JUNK and not n.endswith('.pyc'))
    return out


def fingerprints(root):
    return {f: sha(f, (root / f).read_bytes()) for f in sorted(files(root))}


def has_git():
    top = git('rev-parse', '--show-toplevel').decode().strip()
    return bool(top) and Path(top).resolve() == CHECKOUT


def halt(msg):
    print(msg, file=sys.stderr); sys.exit(2)          # 1 = --check says behind


def command(script, *args):
    """the command line that runs main's version of a script, whatever is checked out"""
    at = shlex.quote(str(CHECKOUT)) if has_git() else '<rilsmotion>'
    return f'git -C {at} show main:{SCRIPTS}/run.sh | bash -s {at} {script} ' + ' '.join(args)


def other_version(script, ref=None):
    """the version whose scripts have to run instead of these ones, or None: these lie in the checkout and may belong to another branch than the wanted version"""
    if ref == '.' or HERE != CHECKOUT / SCRIPTS or not has_git(): return None
    name = next((r for r in (ref, 'main', 'origin/main') if r and git('rev-parse', '--verify', '-q', f'{r}:{SCRIPTS}/run.sh')), None)
    if not name or subprocess.run(['git', '-C', str(CHECKOUT), 'diff', '--quiet', name, '--', SCRIPTS]).returncode == 0: return None
    print(f'note: the scripts lying in {CHECKOUT} are not those of {name}; running {script} from {name} instead (--ref . keeps these)', file=sys.stderr)
    return name


def hand_over(script, ref, argv):
    """run the wanted version of this script instead, if this is another one"""
    name = other_version(script, ref)
    if name: sys.exit(subprocess.run(['bash', '-s', str(CHECKOUT), script, *argv], input=git('show', f'{name}:{SCRIPTS}/run.sh')).returncode)


def use_ref(ref=None, into=None, quiet=False):
    """take the engine from a branch, tag or commit of the checkout (default: main) instead of from the files lying there; '.' = those files"""
    global SRC, REF, SHOWCASE, ENGINE
    note = lambda msg: quiet or print('note: ' + msg, file=sys.stderr)
    if not has_git():
        if ref not in (None, '.'): halt(f'STOPPED: nothing was changed. --ref {ref}: {CHECKOUT} is not a git checkout, so it has only the version that lies there.')
        return
    on = git('symbolic-ref', '--short', '-q', 'HEAD').decode().strip()
    here = f'has branch {on} checked out' if on else 'has no branch checked out'
    if ref == '.': return note(f'taking the files of {CHECKOUT} as they are; it {here}')
    find = lambda r: git('rev-parse', '--verify', '-q', r + '^{commit}').decode().strip()
    name = ref or next((r for r in ('main', 'origin/main') if find(r)), 'main')
    commit = find(name)
    if not commit:
        halt(f'STOPPED: nothing was changed. {CHECKOUT} {here} and knows no {name}. Name a version: --ref <branch, tag or commit>, or --ref . for the files as they are.')
    if not into:
        into = tempfile.mkdtemp(prefix='rilsmotion-engine-')
        atexit.register(shutil.rmtree, into, ignore_errors=True)
    into = Path(into)
    if not quiet and on != name: note(f'{CHECKOUT} {here}; the engine is taken from {name}, and the checkout stays as it is')
    if git('status', '--porcelain', '--', *ENGINE, *SHARED).strip(): note('the checkout has uncommitted changes; they are not part of this (--ref . takes them)')
    behind = git('rev-list', '--count', 'main..origin/main').decode().strip() if name == 'main' else ''
    if behind not in ('', '0'): note(f'main is {behind} commits behind origin/main: git pull on main, or --ref origin/main')
    if subprocess.run(['tar', 'xf', '-', '-C', str(into)], input=git('archive', commit)).returncode: halt(f'STOPPED: nothing was changed. Cannot read {name} from {CHECKOUT}.')
    gone = [m for m in OWNED + SHARED if not (into / m).exists()]
    if gone: halt(f'STOPPED: nothing was changed. {name} is no rilsmotion engine version: it lacks {", ".join(gone)}.')
    SRC, REF, SHOWCASE = into, commit, showcase(into)
    ENGINE = [*OWNED, *SHOWCASE]


def version():
    if not has_git(): return 'unknown'
    if REF: return git('rev-parse', '--short=10', REF).decode().strip()
    return git('rev-parse', '--short=10', 'HEAD').decode().strip() + ('-dirty' if git('status', '--porcelain', '--', *ENGINE, *SHARED).strip() else '')


def history():
    """path -> {fingerprint: blob id} of every version the checkout's git history knows"""
    out = {}
    if not has_git(): return out
    for line in git('-c', 'core.quotepath=off', 'log', '--all', '-m', '--raw', '--no-renames', '--no-abbrev', '--format=', '--', *ENGINE, *SHARED).decode().splitlines():
        meta, path = line.split('\t', 1)
        for blob in meta.split()[2:4]:
            if set(blob) != {'0'} and blob not in out.setdefault(path, {}).values():
                out[path][sha(path, git('cat-file', 'blob', blob)) if path in STARTER else blob] = blob
    return out


def has_engine(p):
    return (p / 'src/engine').is_dir()


def old_showcase(root, base):
    """showcase acts in the project that this engine version does not have (base: the recorded fingerprints; they hold no other acts)"""
    acts = {*showcase(root), *('/'.join(f.split('/')[:3]) for f in base if f.startswith('src/videos/'))}
    return [a for a in sorted(acts - set(SHOWCASE)) if (root / a).is_dir()]


def named_acts(value):
    """the acts a quality_bar value names, as src/videos/<id>"""
    return list(dict.fromkeys('src/videos/' + a for a in re.findall(r'(?:src/videos/|(?<![\w./-])(?=_))(\w[\w-]*)', value)))


def dangling(root, gone):
    """the WARNING that closes a run while the project's own files name an act that is not there (gone: the acts this update removes), or None.
    A quality_bar without its act is reported on every run, whoever removed the act"""
    there = sorted({f'src/videos/{d.name}' for d in (root / 'src/videos').glob('*') if d.is_dir()} - set(gone) | set(SHOWCASE))
    starters = [a for a in ('src/videos/_template', 'src/videos/_lineup') if a in there]
    own = [a for a in there if a not in starters and a not in SHOWCASE]
    out = []
    for f in ('video-profile.md', 'AGENTS.md', 'references/golden_frames.json'):
        if not (root / f).is_file(): continue
        for n, line in enumerate((root / f).read_text(encoding='utf-8').splitlines(), 1):
            if f == 'video-profile.md' and line.lstrip().startswith('#'): continue
            bar = re.match(r'\s*quality_bar\s*:(.*)', line) if f == 'video-profile.md' else None
            acts = [a for a in named_acts(bar[1]) if a not in there] if bar else [a for a in gone if re.search(rf'\b{a.split("/")[-1]}\b', line)]
            if not acts: continue
            fix = ('fill_brief.py stops on it. Set it to an act that is there (choose with the user):\n'
                   + ''.join(f'        {what}: {", ".join(x[-12:])}{" (the last 12)" if len(x) > 12 else ""}\n' for what, x in
                             [('your own acts, if approved', own), ('showcase acts of the engine', SHOWCASE), ('starter acts', starters)] if x)
                   + f'      e.g.  quality_bar: {next(iter([*SHOWCASE, *starters, *own]), "none")}' if bar
                   else 'take that frame out of the list (ask the user: it was approved)' if f.endswith('.json') else 'take the name out of that line')
            out.append(f'  {f}, line {n}{" (quality_bar)" if bar else ""} names {", ".join(acts)}: {fix}')
    return '\nWARNING: this project names acts that are not there' + (' after this update' if gone else '') + '. The update does not write in these files; change them yourself:\n' + '\n'.join(out) if out else None


KITS = 'src/engine/kits/'


def own_kits(root, own):
    """the project's own kits inside src/engine/kits: (their names, files that lie loose or inside a kit of the engine). own: the files the project added"""
    mine = [f[len(KITS):] for f in own if f.startswith(KITS)]
    shipped = {d.name for d in (SRC / KITS).iterdir() if d.is_dir()}
    names = sorted({f.split('/')[0] for f in mine if '/' in f} - shipped)
    return names, [KITS + f for f in mine if f.split('/')[0] not in names]


def locked_kits(root, names):
    lock = root / 'references/style_lock.json'
    return lock.is_file() and any(re.search(rf'"kits/{re.escape(k)}/', lock.read_text(encoding='utf-8')) for k in names)


def stray_kits(root, own):
    """the WARNING about the project's own kits inside src/engine/kits, with the way out, or None"""
    names, loose = own_kits(root, own)
    if not names and not loose: return None
    out = ['\nWARNING: ' + ', '.join([KITS + k + '/' for k in names] + loose) + ' is yours but lies in the engine\'s folder. Nothing was touched and it keeps working, but an engine '
           'version that ships a kit of that name would stop the update on it. Own kits belong in src/kits/<name>/, where no update writes.']
    if names: out.append(f'  Move {", ".join(names)} (needs a clean git tree; it also corrects the imports; then types and gates of the acts that use it):\n'
                         f'    {command("update_engine.py", shlex.quote(str(root)), "--move-kits")}')
    if locked_kits(root, names): out.append('  references/style_lock.json locks a file of it: after the move its path there becomes ../kits/<name>/..., and the lock needs the user\'s OK again (--approve)')
    if loose: out.append(f'  By hand, because it lies beside or inside a kit of the engine: {", ".join(loose)} -> src/kits/<name>/, and correct the imports')
    return '\n'.join(out)


def flat_cards(root):
    """the WARNING about sets of the project that are built with painted 2D cards (Card, Ring of layer2d), or None. Same rule as src/engine/check/check_flat2d.ts"""
    ours = [f for d in ('src/videos', 'src/kits', 'src/engine/kits') for f in (root / d).rglob('*.ts*') if f.is_file()]
    hit = [f.relative_to(root).as_posix() for f in ours if not (SRC / f.relative_to(root)).is_file()
           and any(re.search(r'\b(Card|Ring)\b|\*', n) and not n.startswith('type ') for n in
                   re.findall(r"""^[ \t]*(?:import|export)\s+([^'";]*?)\s*from\s*['"][^'"]*layer2d/layer2d['"]""", f.read_text(encoding='utf-8', errors='replace'), re.M))]
    if not hit: return None
    return ('\nWARNING: ' + ', '.join(sorted(hit)) + ' builds a set with painted 2D cards (Card / Ring of layer2d). It keeps working, but the flat cards show next to the 3D cast, and the '
            'engine\'s own kits have none any more.\n  Replace them with 3D pieces from src/engine/kits/assets (list and how: src/engine/kits/README.md, "Assets"), then types, gates and stills of the acts that use them')


def move_kits(root, own):
    """move the project's own kits from src/engine/kits to src/kits and correct every relative import from or to them"""
    names, loose = own_kits(root, own)
    if not names: print('no kit of your own in ' + KITS + (f'; by hand: {", ".join(loose)}' if loose else '')); return 0
    if not_clean(root): halt('STOPPED: nothing was changed. ' + not_clean(root))
    there = [f'src/kits/{k}' for k in names if (root / 'src/kits' / k).exists()]
    if there: halt(f'STOPPED: nothing was changed. {", ".join(there)} exists already.')
    new_place = lambda p: next((root / 'src/kits' / k / p.relative_to(root / KITS / k)
                                for k in names if p == root / KITS / k or root / KITS / k in p.parents), p)
    edits = {}
    for p in sorted((root / 'src').rglob('*')):
        if p.suffix not in ('.ts', '.tsx', '.js', '.jsx', '.json') or not p.is_file(): continue
        text, to = p.read_text(encoding='utf-8'), new_place(p)
        def fix(m):
            target = Path(os.path.normpath(p.parent / m[2])); moved = new_place(target)
            if to == p and moved == target: return m[0]
            rel = Path(os.path.relpath(moved, to.parent)).as_posix()
            return m[1] + (rel if rel.startswith('.') else './' + rel) + m[1]
        changed = re.sub(r"""(['"])(\.\.?/[^'"\n]*)\1""", fix, text)
        if changed != text: edits[to] = changed
    (root / 'src/kits').mkdir(exist_ok=True)
    for k in names:
        shutil.move(root / KITS / k, root / 'src/kits' / k); print(f'moved   {KITS}{k}/ -> src/kits/{k}/')
    for p, text in edits.items(): p.write_text(text, encoding='utf-8'); print(f'imports {p.relative_to(root)}')
    print('DONE. Next: types and gates of the acts that use it, look at git diff, commit.'
          + ('\nreferences/style_lock.json names a file of it: the path there becomes ../kits/<name>/..., and the lock needs the user\'s OK again (--approve)' if locked_kits(root, names) else ''))
    return 0


def not_checkout(root):
    """why this copy of the scripts cannot update anything, or None"""
    if root == CHECKOUT or (CHECKOUT / VERSION).is_file() or not all((CHECKOUT / m).exists() for m in ENGINE + SHARED):
        return ('This copy of the script is not in a rilsmotion checkout (it is in a project, or the skill folder was copied alone). Run the checkout\'s:\n'
                f'  git -C <rilsmotion> show main:{SCRIPTS}/run.sh | bash -s <rilsmotion> {Path(sys.argv[0]).name} <project>')


def is_legacy(root):
    """the layout before rilsmotion: the cast sits inside the engine"""
    f = root / 'src/engine/chars/charparts.ts'
    return not (root / 'src/cast/cast.ts').is_file() and f.is_file() and 'export const LOOKS: Record<Who, Look> = {' in f.read_text(encoding='utf-8')


def not_a_root(p):
    """why p is no project root, and which folder probably is"""
    if not p.is_dir(): return f'{p} does not exist or is not a folder.'
    down = [d.parents[1] for pat in ('*/src/engine', '*/*/src/engine', '*/*/*/src/engine') for d in sorted(p.glob(pat)) if d.is_dir()]
    down = [d for d in down if not any(x.startswith(('.', 'engine-edits-')) or x in JUNK for x in d.relative_to(p).parts)]
    near = down + [d for d in list(p.parents)[:6] if has_engine(d)]
    return (f'{p} is not a project root: the root is the folder that holds src/engine (and src/cast/cast.ts, package.json).\n'
            + ('Found nearby, run it again with:\n' + '\n'.join(f'  {d}' + ('   (layout from before rilsmotion)' if is_legacy(d) else '') for d in near) if near
               else 'None found in it (3 levels down) or above it.'))


def tracked_modules(root):
    """node_modules in git (often a symlink: the ignore rule `node_modules/` only covers a folder), or None"""
    r = subprocess.run(['git', '-C', str(root), 'ls-files', '-s', '--', 'node_modules'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    n = r.stdout.decode('utf-8', 'replace').splitlines() if r.returncode == 0 else []
    if not n: return None
    p = root / 'node_modules'
    what = ('a symlink' + ('' if p.exists() else ', and it is broken') if n[0].startswith('120000') else f'{len(n)} files')
    return (f'node_modules is tracked by git in {root} ({what}). Untrack it, then install:\n'
            f'  cd {shlex.quote(str(root))} && git rm -r -q --cached node_modules' + (' && rm node_modules' if p.is_symlink() and not p.exists() else '') + '\n'
            '  echo node_modules >> .gitignore          (without a slash: node_modules/ does not match a symlink)\n'
            '  git add .gitignore && git commit -m "Untrack node_modules" && npm install')


def not_clean(root):
    """why it is not safe to write here, or None"""
    r = subprocess.run(['git', '-C', str(root), 'status', '--porcelain', '--', '.', ':(exclude)node_modules'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    if r.returncode: return f'{root} is not in a git repository, so this could not be undone. First: git init && git add -A && git commit -m "before the engine update"'
    if tracked_modules(root): return tracked_modules(root)
    n = r.stdout.decode('utf-8', 'replace').splitlines()
    if n: return (f'{root} has uncommitted changes ({len(n)}):\n' + '\n'.join('  ' + x for x in n[:10]) + ('\n  ...' if len(n) > 10 else '')
                  + '\nCommit or stash them first (git add -A && git commit, or git stash -u), then run this again. --check works without that.')


def sfx_note(root):
    """what is missing or outdated in the project's sound library (public/sfx is not in git, so an update cannot bring it), or None"""
    lib = {k: v for k, v in json.loads((SRC / 'src/engine/tools/sfx_lib.json').read_text(encoding='utf-8')).items() if not k.startswith('_')}
    d = root / 'public/sfx'
    made = json.loads((d / 'made.json').read_text(encoding='utf-8')) if (d / 'made.json').is_file() else {}
    gone = [n for n in lib if not (d / f'{n}.wav').is_file()]
    stale = [n for n in lib if n not in gone and n in made and made[n] != lib[n]]
    if not gone and not stale: return None
    used = {}                                         # act -> the missing sounds it plays
    for f in sorted((root / 'src/videos').glob('*/sound.json')):
        names = sorted(set(re.findall(r'"file:([^"]+)"', f.read_text(encoding='utf-8'))) & set(gone))
        if names: used[f.parent.name] = names
    tool = '' if shutil.which('earshot') else '  first the program that makes them, once per machine (free, offline): uv tool install git+https://github.com/Leonxlnx/earshot\n'
    return (f'SFX: public/sfx has {len(lib) - len(gone)} of the {len(lib)} library sounds' + (f', {len(stale)} outdated' if stale else '') + '. That is normal after an update (media is not in git) and nothing is broken:\n' + tool
            + '  python3 src/engine/tools/sound.py <act> <out>     builds the ones that act plays by itself\n'
            '  python3 src/engine/tools/sound.py --sfx-lib       builds them all now (a few minutes)\n'
            + (f'  played by {len(used)} acts: ' + ', '.join(list(used)[-6:]) + (', ...' if len(used) > 6 else '') if used else '  no act plays one yet; the built-in kinds need no files'))


def write_version(root, new):
    p = root / VERSION
    p.parent.mkdir(exist_ok=True)
    p.write_text(json.dumps({'note': 'written by update_engine.py; do not edit', 'version': version(), 'files': new}, indent=1) + '\n')


def diff(a, b, a_name, b_name):
    lines = lambda x: x.decode('utf-8', 'replace').splitlines()
    return list(difflib.unified_diff(lines(a), lines(b), a_name, b_name, lineterm=''))


def main(argv=None, migrating=False):
    """migrating: called by migrate_legacy.py, which has checked the git tree itself and is replacing the old engine"""
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('project', type=Path)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--replace-edits', action='store_true')
    mode.add_argument('--move-kits', action='store_true')
    mode.add_argument('--init', action='store_true', help='used by new_project.sh: record the version of a fresh copy')
    ap.add_argument('--ref', help='branch, tag or commit of the checkout to take the engine from (default: main); . = its files as they are')
    a = ap.parse_args(argv)
    if not migrating and not a.init: hand_over('update_engine.py', a.ref, sys.argv[1:] if argv is None else argv)
    root = a.project.resolve()
    if not_checkout(root): halt(not_checkout(root))
    if not has_engine(root): halt(not_a_root(root))
    global ENGINE
    if not migrating: use_ref(a.ref, quiet=a.init)      # migrate_legacy.py has chosen it already
    legacy = is_legacy(root)
    if not legacy and not (root / 'src/cast/cast.ts').is_file(): halt(f'{root} has src/engine but no src/cast/cast.ts: restore the project\'s cast first.')
    vfile = root / VERSION
    recorded = json.loads(vfile.read_text()) if vfile.is_file() else {}
    base, old = recorded.get('files', {}), recorded.get('version', 'not recorded')
    gone_acts = [] if a.init else old_showcase(root, base)
    ENGINE = [*OWNED, *SHOWCASE, *gone_acts]
    links = [m for m in ['src', 'src/videos', 'skill', *ENGINE] if (root / m).is_symlink()]
    if links: halt(f'{", ".join(links)} is a symlink: updating would write outside the project. Replace it with a real copy first.')

    new = fingerprints(SRC)
    if a.init: return write_version(root, new)
    if a.move_kits and legacy: halt('This project is from before rilsmotion: first migrate_legacy.py.')
    dirty = None if a.check or migrating else not_clean(root)
    mine, hist = fingerprints(root), history()
    shipped = lambda f: mine[f] == base.get(f) or mine[f] in hist.get(f, {})      # exactly as some engine version shipped it
    theirs = [d for d in SHOWCASE if (fs := [f for f in mine if f.startswith(d + '/')])      # the project's own act under a showcase name
              and not any(f in base for f in fs) and not all(mine[f] == new.get(f) or shipped(f) for f in fs)]
    changed = {}                                      # an old showcase act with files no engine version shipped -> those files
    for d in list(gone_acts):
        fs = [f for f in mine if f.startswith(d + '/')]
        odd = [f for f in fs if not shipped(f)]
        if not odd: continue
        gone_acts.remove(d)
        if any(f in base or f in hist for f in fs): changed[d] = odd      # else the act was never the engine's: yours, nothing to say
        mine = {f: h for f, h in mine.items() if f not in fs}
    for d in theirs: new, mine = ({f: h for f, h in x.items() if not f.startswith(d + '/')} for x in (new, mine))

    add, update, remove, edited, kept, own = [], [], [], [], [], []
    for f in sorted(set(new) | set(mine)):
        m, n = mine.get(f), new.get(f)
        if m == n: continue
        elif m is None: add.append(f)
        elif shipped(f): (update if n else remove).append(f)
        elif f in SHARED: kept.append(f)
        elif n or f in base or f in hist: edited.append(f)
        else: own.append(f)

    if a.move_kits: return move_kits(root, own)

    def explain(f):
        """the project's edit as a diff against the version it was made on (or the nearest one known)"""
        now = canon(f, (root / f).read_bytes())
        blobs = [b for b in ([hist.get(f, {}).get(base[f], base[f])] if f in base else hist.get(f, {}).values())]
        olds = [canon(f, t) for t in (git('cat-file', 'blob', b) for b in blobs) if t]
        if olds: return min((diff(t, now, f'engine/{f}', f'project/{f}') for t in olds), key=len)
        return diff(canon(f, (SRC / f).read_bytes()) if f in new else b'', now, f'current engine/{f}', f'project/{f}')

    ver = version()
    print(f'engine: {old} -> {ver}')
    print(f'showcase acts of this engine version: {", ".join(SHOWCASE) or "none"}')
    for d in theirs: print(f'note: {d} is an act of your own, so it is left alone. To get the engine\'s showcase act, rename yours and run this again')
    for d, odd in changed.items():
        print(f'WARNING: {d} is a showcase act this engine version no longer has, but it is not as the engine shipped it ({", ".join(odd)}), so it stays. '
              'It may stop working. Yours? Move it to src/videos/<your id>/. Not needed? Delete the folder')
    for d in gone_acts:
        print(f'note: {d} is a showcase act this engine version does not have; it goes (an engine copy, no work of yours in it)')
    if ver.endswith('-dirty'): print('note: the rilsmotion checkout has uncommitted changes; they are part of this update')
    if old not in ('not recorded', 'unknown') and has_git() and subprocess.run(
            ['git', '-C', str(CHECKOUT), 'merge-base', '--is-ancestor', old.replace('-dirty', ''), REF or 'HEAD'], stderr=subprocess.DEVNULL).returncode:
        print(f'WARNING: {ver} does not contain {old}: it may be OLDER than the project. Bring main up to date in {CHECKOUT} (git pull there, on main), or name the right version with --ref.')

    if edited and not legacy and not migrating:
        for f in edited: print('\n'.join(['', *explain(f)]))
        print()
    for f in [] if legacy or migrating else kept:
        if new.get(f) != base.get(f) and f != 'package-lock.json' and f in new:      # you edited it and the engine's version differs
            print('\n'.join(diff(canon(f, (root / f).read_bytes()), canon(f, (SRC / f).read_bytes()), f'project/{f}', f'engine/{f}')))

    replace = a.replace_edits and not legacy
    plan = {f: w for w, fs in [('new', add), ('overwrite', update), ('removed', remove), ('keep', own + kept),
                               ('overwrite' if replace else 'conflict', edited)] for f in fs}
    why = {**{f: 'yours' for f in own}, **{f: 'you edited it' + ('; merge what you need from the diff above' if new.get(f) != base.get(f) and not legacy and not migrating else '') for f in kept},
           **{f: ('your edit is saved first' if replace else 'edited here, the update would lose it') if f in new else 'edited here, gone from the engine' for f in edited}}
    if plan: print(f'PLAN{" (nothing is written)" if a.check else ""}, file by file; {len(set(new) & set(mine)) - len(set(plan) & set(new) & set(mine))} more are identical. Cast, style, your videos, public and references are never touched:')
    for f, w in sorted(plan.items(), key=lambda x: (['conflict', 'removed', 'overwrite', 'new', 'keep'].index(x[1]), x[0])):
        print(f'  {w:10}{f}' + (f'   ({why[f]})' if f in why else ''))
    if plan: print('  ' + ', '.join(f'{list(plan.values()).count(w)} {w}' for w in ['conflict', 'removed', 'overwrite', 'new', 'keep']))

    if legacy:
        print(f'STOPPED: nothing was changed. This project is from before rilsmotion: its cast is inside src/engine/chars*/charparts.ts and an update would wipe it.\n'
              f'Move it over once (a dry run; add --apply to write):\n  {command("migrate_legacy.py", shlex.quote(str(root)))}')
        return 1
    if edited and not replace:
        print('STOPPED: nothing was changed. The diffs above (conflict) are not in the engine, and an update would lose them.\n'
              '  - The engine lacks something: report the diff to rilsmotion, and update once it is in there.\n'
              '  - Words for the story gates: move them to VERBS / NOUNS in src/cast/cast.ts. A new kit: its own folder in src/kits/.\n'
              '  - A showcase act you changed: copy it to src/videos/<your id>/, then --replace-edits.\n'
              '  - Not needed any more, or already fixed upstream: run again with --replace-edits (keeps a copy of your files).')
        return 1

    done = {'added': add, 'updated': [f for f in update + edited if f in new], 'removed': remove + [f for f in edited if f not in new]}
    changes = any(done.values())
    if sfx_note(root) and not migrating: print(sfx_note(root))
    warning = None if migrating else '\n'.join(x for x in (stray_kits(root, own), flat_cards(root), dangling(root, gone_acts)) if x)      # printed last: above the plan nobody sees it
    if a.check:
        print('BEHIND: commit or stash your work, then run the update before the next full render' if changes else 'UP TO DATE')
        if warning: print(warning)
        return 1 if changes else 0
    if dirty and changes: halt('STOPPED: nothing was changed. ' + dirty)

    if edited:
        keep = root / time.strftime('engine-edits-%Y%m%d-%H%M%S')
        for f in edited:
            (keep / f).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(root / f, keep / f)
        (keep / 'edits.patch').write_text('\n'.join(l for f in edited for l in explain(f)) + '\n', encoding='utf-8')
        print(f'your edited files are saved in {keep}')
    starter = b'demo_short' not in (root / 'package.json').read_bytes() if (root / 'package.json').is_file() else True
    for f in done['added'] + done['updated']:
        data = (SRC / f).read_bytes()
        (root / f).parent.mkdir(parents=True, exist_ok=True)
        (root / f).write_bytes(canon(f, data) if starter else data)
        shutil.copymode(SRC / f, root / f)
    for f in done['removed']:
        (root / f).unlink()
        for d in (root / f).parents:                  # no empty folders left behind
            if d == root or any(d.iterdir()): break
            d.rmdir()
    for d in gone_acts: shutil.rmtree(root / d, ignore_errors=True)      # what is left there is junk (.DS_Store)
    write_version(root, new)                          # last: an interrupted update can simply be run again
    if migrating: return 0
    if not changes:
        print('UP TO DATE')
        if warning: print(warning)
        return 0
    print('UPDATED. Next:' + (' npm install;' if {'package.json', 'package-lock.json'} & set(done['added'] + done['updated']) else '')
          + ' types, gates and npm run style of the act you are working on, then golden.py compare: required before the next full render (references/pipeline.md).\n'
          'A STYLE failure now means the engine changed a locked part of the look: show the user stills before any --approve.')
    gold = root / 'references/golden_frames.json'
    if gold.is_file() and not json.loads(gold.read_text(encoding='utf-8')).get('frames'): print('GOLDEN: no reference frames yet, so nothing can tell whether this update changed the look. Is there an act the user approved? python3 src/engine/tools/golden.py propose <act id>')
    if warning: print(warning)
    return 0


if __name__ == '__main__':
    sys.exit(main())
