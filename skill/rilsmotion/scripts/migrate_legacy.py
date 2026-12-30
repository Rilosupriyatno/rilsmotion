#!/usr/bin/env python3
"""Move a project from before rilsmotion (its cast inside src/engine/chars*/charparts.ts) to the current layout, once. Then it updates the engine.

  git -C <rilsmotion> show main:skill/rilsmotion/scripts/run.sh | bash -s <rilsmotion> migrate_legacy.py <project>
                                                                                       dry run: builds the result in a temporary folder to look at
  ... migrate_legacy.py <project> --apply                                              write it (COMMIT OR STASH FIRST: needs a clean git tree)
  ... migrate_legacy.py <project> --prove [--frames <act>:<frame>,<frame>,...] after --apply: renders the golden frames (and yours) with the old and the
                                                                                       new engine on this machine; same pixels = the rest of the STYLE lock is valid again
  --hero <id>     who the STYLE lock protects, when the old check_style.ts does not say
  --ref <ref>     the engine version to move to: a branch, tag or commit of the rilsmotion checkout (default: main, whatever is checked out there); . = its files
                  as they are
  --frames        <act>:<frame>, separated by commas; a number alone belongs to the act before it: 02_harbour:600,1400,_lineup:15

Every run needs the project's node_modules (npm install or npm ci): the old and the new code are run to compare them.

  cast        Who, LOOKS, SHAPES, own hats, own painters, NAMES and own VERBS / NOUNS rows go, unchanged, to src/cast/cast.ts
  style       ink, line, brush and face values go to src/style/style.ts; the light and colour values are compared with it
  kits        src/engine/kits -> src/engine/kits_legacy: all your sets, exactly as they are, yours from now on; the acts' imports follow.
              The engine's current kits arrive in src/engine/kits
  acts        tsconfig.json learns @cast and @style; set.tsx gets one line per lab (look, motion) that turns it off, so finished acts keep
              their look; solids.ts tells the gates what your kota kit lets people sit on; stage.ts declares the engine fields it returns
  approvals   the STYLE lock and the golden frames are copied to references/ (the originals stay). A locked region whose code is the same stays
              approved under its new name; one whose code changed waits for --prove or the user's OK, and is listed
  engine      everything else becomes the current engine. Your version of each replaced file is kept in engine-edits-<time>/
"""
import argparse, datetime, hashlib, json, os, re, shlex, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import update_engine as ue

CP = 'src/engine/{}/charparts.ts'
SUPPORTS = "export {kotaSupports as SUPPORTS} from '../../engine/kits_legacy/kota/kota';   // what props may stand on and people sit on in this act's kit (gates FLOAT, SEAT)\n"
LABS_OFF = ('export const LOOK_LAB = false;     // made before the look lab existed: keeps the approved look. Remove this line to turn it on for this act\n'
            'export const MOTION_LAB = false;   // made before the motion lab existed. Remove only this line to use its gaits and the power moves (*Move)\n')
STAGE = ('export type Stage = {', "export type Stage = import('../../engine/core/staging').StageExtras & {")
EXTRAS = ('movers', 'floaters', 'hud', 'ui')          # StageExtras in src/engine/core/staging.ts
# old look.ts export -> src/style/style.ts export
LOOK = {'LOOK_LIGHT': 'LIGHT', 'LOOK_FOG': 'FOG', 'LOOK_SKY': 'SKY', 'LOOK_BG': 'BACKGROUND', 'LOOK_CHAR_TINT': 'CHAR_TINT', 'LOOK_HALO': 'HALO', 'LOOK_PALETTE': 'PALETTE',
        'LOOK_GRADE': 'GRADE', 'LOOK_COLOUR': 'VIBRANCE', 'LOOK_BLACK': 'BLACK', 'LOOK_BLOOM': 'BLOOM', 'LOOK_NOISE': 'GRAIN', 'LOOK_PREM': 'PREMIUM'}


def stop(msg):
    print(msg, file=sys.stderr); sys.exit(2)


def read(p):
    return p.read_text(encoding='utf-8').replace('\r\n', '\n')


def write(p, text):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(text.encode('utf-8'))


def grab(text, pattern, what):
    m = re.search(pattern, text, re.S | re.M)
    if not m: stop(f'STOPPED: nothing was changed. Cannot find {what}: this project is laid out differently from what this script knows. Move its cast by hand (skill/rilsmotion/references/new-hero.md).')
    return m.group(1)


def block(text, name):
    return grab(text, rf'^(export const {name}\b[^\n]*= [{{\[].*?^[}}\]];)', name)


def rows(text):
    """the {say: ...} rows of a lexicon table, each with its text"""
    out = []
    for m in re.finditer(r"\{say: (['\"])(.*?)\1", text):
        depth = 0
        for i in range(m.start(), len(text)):
            depth += {'{': 1, '}': -1}.get(text[i], 0)
            if not depth: break
        out.append((m.group(2), text[m.start():i + 1]))
    return out


def table(text, name):
    """a one-line {kind: number} table"""
    m = re.search(rf'^const {name}\b[^=\n]*= (\{{.*\}});', text, re.M)
    return {k: v for k, v in re.findall(r'(\w+): (\{[^}]*\}|[\d.]+)', m.group(1)[1:-1])} if m else {}


def make_cast(root, hero):
    full, lite = (read(root / CP.format(d)) if (root / CP.format(d)).is_file() else None for d in ('chars_full', 'chars'))
    full = full or lite
    parts = {n: block(full, n) for n in ('LOOKS', 'SHAPES')}
    who = grab(full, r'^(export type Who = .*?;)$', 'the Who type')
    ids = re.findall(r"'(\w+)'", who)
    for n, p in parts.items():
        if block(lite, n) != p: stop(f'STOPPED: nothing was changed. {n} differs between {CP.format("chars")} and {CP.format("chars_full")}: make them equal first (the full look and the lite look now share one cast).')
    if not hero:
        m = re.search(r'\\?\^  (\w+): \\\{skin', read(root / 'src/engine/check/check_style.ts')) if (root / 'src/engine/check/check_style.ts').is_file() else None
        hero = m.group(1) if m else ''
    if hero not in ids: stop(f'STOPPED: nothing was changed. Who is the hero? Run again with --hero <id>. Ids: {" ".join(ids)}')

    # hats the engine does not have, or has in another size
    camera, rig = read(root / 'src/engine/camera/camera.ts'), read(root / 'src/engine/chars_full/rig.tsx') if (root / 'src/engine/chars_full/rig.tsx').is_file() else ''
    top, w, brim = table(camera, 'HAT_TOP'), table(camera, 'HAT_W'), table(rig, 'BRIM')
    own = {k: '{top: %s, w: %s%s}' % (top[k], w.get(k, '1.2'), f', brim: {brim[k]}' if k in brim else '') for k in top}
    engine = dict(re.findall(r'(\w+): (\{top: [^{}]*(?:\{[^}]*\})?\})', read(ue.SRC / 'src/engine/chars/hats.ts')))
    hats = {k: v for k, v in own.items() if engine.get(k) != v}

    # the painters added over a part
    m = re.search(r'const xt = (\w+)\(key, XH\)', full)
    paint, imp = "export const paintExtra = (_key: string, _H: PaintKit): ExtraPaint | null => null;", ''
    if m:
        frm = grab(full, rf"^import \{{[^}}]*\b{m.group(1)}\b[^}}]*\}} from '(\.[^']*)'", f'the import of {m.group(1)}')
        path = (root / 'src/engine/chars_full' / frm).resolve().relative_to(root.resolve() / 'src').as_posix()
        imp = f"import {{{m.group(1)}}} from '../{path}';\n"
        paint = f"export const paintExtra = (key: string, H: PaintKit): ExtraPaint | null => {m.group(1)}(key, H);"

    lex, now = read(root / 'src/engine/check/lexicon.ts'), read(ue.SRC / 'src/engine/check/lexicon.ts')
    names = block(lex, 'NAMES')
    verbs, nouns = block(lex, 'VERBS'), block(lex, 'NOUNS')
    helpers = lex[lex.index(verbs) + len(verbs):lex.index(nouns)].strip()
    helpers = re.sub(r'\n?/\*\*[^\n]*\*/$', '', helpers)
    known = {n: {s: t for s, t in rows(block(now, n))} for n in ('VERBS', 'NOUNS')}
    mine = {'VERBS': [t for s, t in rows(verbs) if s not in known['VERBS']], 'NOUNS': [t for s, t in rows(nouns) if s not in known['NOUNS']]}
    dropped = [s for n, t in (('VERBS', verbs), ('NOUNS', nouns)) for s, x in rows(t) if s in known[n] and x != known[n][s]]

    kota = root / 'src/engine/kits/kota/kota.tsx'
    extras = [x for x in dict.fromkeys(re.findall(r"\['(\w+)', \[-?\d", read(kota) if kota.is_file() else '')) if x in ids]
    q = lambda xs: ', '.join(f"'{x}'" for x in xs)
    text = f"""// THE PROJECT'S CAST. The engine knows no character: everything about who appears is in this file (alias @cast).
// Moved here from src/engine/chars*/charparts.ts by migrate_legacy.py. Guide: skill/rilsmotion/references/new-hero.md. New ids: lower case letters
// and digits only (the face light reads them out of texture keys). Every id needs a LOOKS row and a SHAPES row.
import type {{ExtraPaint, HatSize, Look, PaintKit, Shape}} from '../engine/chars/types';
{imp}
{who}
/** the project's hero: the STYLE lock fingerprints this character's rows once you approve them */
export const HERO: Who = '{hero}';
/** who fills the background of a kit scene (kotaExtras), in order. Never list somebody the act itself uses */
export const EXTRAS: Who[] = [{q(extras)}];

{parts['LOOKS']}

{parts['SHAPES']}

/** sizes of hats the engine does not have (built-in kinds: engine/chars/types.ts BuiltinHat) */
export const HATS: Record<string, HatSize> = {{
{''.join(f'  {k}: {v},{chr(10)}' for k, v in hats.items())}}};

/** narration names -> cast id (lower case); the ACTION gate uses them to know who a narrated verb belongs to */
{names}

/** YOUR OWN PAINTERS: runs after the engine painted a part, once per part; null = leave it alone */
{paint}

// ---------- words for the story gates, added to the engine's rows (engine/check/lexicon.ts) ----------
{helpers}
export const VERBS: {{say: string; acts: string[]; expr?: string[]; tool?: string}}[] = [
{''.join(f'  {t},{chr(10)}' for t in mine['VERBS'])}];
export const NOUNS: {{say: string; need: (st: any) => boolean; what: string; kit?: 'kota'}}[] = [
{''.join(f'  {t},{chr(10)}' for t in mine['NOUNS'])}];
"""
    print(f'cast    {len(ids)} characters, hero {hero}, {len(hats)} own hats ({", ".join(hats) or "-"}), own painters: {m.group(1) if m else "none"}, '
          f'{len(mine["VERBS"])} verbs + {len(mine["NOUNS"])} nouns -> src/cast/cast.ts')
    if dropped: print(f'        gate words the engine already has, with its own rule (yours is not used): {", ".join(dropped)}')
    return text


def make_style(root):
    """the engine's default style with this project's drawn-line values"""
    out, style = [], read(ue.SRC / 'src/style/style.ts')
    full, lite = read(root / CP.format('chars_full')), read(root / CP.format('chars'))
    val = lambda text, name: (re.search(rf"^(?:export )?const (?:[^\n]*, )?{name} = ('[^']*'|-?[\d.]+)", text, re.M) or [None, None])[1]
    def put(pattern, new, name):
        nonlocal style
        if new is None: return out.append(f'{name}: not found, the default is used')
        m = re.search(pattern, style, re.M | re.S)
        if m.group(2) != new and not (m.group(2)[0] != "'" and float(m.group(2)) == float(new)):
            out.append(f'{name} {m.group(2)} -> {new}'); style = style[:m.start(2)] + new + style[m.end(2):]
    v = r"('[^']*'|-?[\d.]+)"
    put(rf'^(export const INK_COLOUR = \{{full: ){v}', val(full, 'INK'), 'ink (full)')
    put(rf'^(export const INK_COLOUR = .*? lite: ){v}', val(lite, 'INK'), 'ink (lite)')
    put(rf'^(export const FACE_COLOUR = ){v}', val(full, 'FACE'), 'face')
    for key, name in (('outline', 'OUT'), ('brushDx', 'INK_DX'), ('brushDy', 'INK_DY'), ('limbColour', 'LIMB'), ('limbOutline', 'LIMB_INK')):
        put(rf'^(export const LINE = \{{.*?\b{key}: ){v}', val(full, name), key)
    ribbon = re.search(r'^export const INK_W = \{(.*?)^\};', full, re.M | re.S)
    for key in ('ang', 'min', 'max', 'c0', 'p', 'inner', 'under', 'strLo', 'strHi'):
        m = ribbon and re.search(rf'\b{key}: (-?[\d.]+)', re.sub(r'//.*', '', ribbon.group(1)))
        put(rf'^(export const RIBBON = \{{.*?\b{key}: ){v}', m and m.group(1), f'ribbon {key}')
    print(f'style   {"changed from the default: " + "; ".join(out) if out else "ink, line, brush and face equal the default"} -> src/style/style.ts')
    return style


def compare_look(root, act):
    """run the old look.ts and the new style.ts side by side"""
    if not act: return print('light   not compared with style.ts (no act): look at stills before you go on')
    js = (f"import * as A from {json.dumps(str(root / 'src/engine/look/look.ts'))}; import * as B from {json.dumps(str(ue.SRC / 'src/style/style.ts'))};\n"
          "const s = (x: any): any => Array.isArray(x) ? x.map(s) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, s(x[k])])) : x;\n"
          f"const M = {json.dumps(LOOK)}; const d: string[] = [];\n"
          "for (const [a, b] of Object.entries(M)) if (JSON.stringify(s((A as any)[a])) !== JSON.stringify(s((B as any)[b]))) d.push(b);\n"
          "if ((A as any).LOOK_DOF?.cInfScale !== B.DOF_SCALE) d.push('DOF_SCALE');\nconsole.log('DIFF:' + d.join(', '));\n")
    with tempfile.TemporaryDirectory() as t:
        p = Path(t) / 'probe.ts'; write(p, js)
        r = subprocess.run(['npx', '--no-install', 'tsx', '--tsconfig', str(act / 'tsconfig.json'), str(p)], cwd=root, capture_output=True, text=True)
    m = re.search(r'^DIFF:(.*)$', r.stdout, re.M)
    if not m: print('light   could not be compared with style.ts: ' + (r.stderr.strip().splitlines() or ['?'])[-1])
    elif m.group(1): print(f'light   DIFFERENT from the default style: {m.group(1)}. Copy your values from the old src/engine/look/look.ts into src/style/style.ts, or the picture changes')
    else: print('light   light, sky, palette, grade and post equal the default style')


TOKEN = re.compile(r"""('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|//[^\n]*|/\*.*?\*/""", re.S)
BEFORE = 'references/before_rilsmotion'
STYLE_KEY = '../style/style.ts :: whole file'


def code(text):
    """the text without comments and layout"""
    return re.sub(r'\s+', ' ', TOKEN.sub(lambda m: m.group(1) or ' ', text)).strip()


def fingerprint(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()[:16]          # as check_style.ts does it


def regions(root):
    """the text of every region this project's own check_style.ts looks at: {'<file> :: <name>': text}; None = it cannot run"""
    js = ("const [,, mod, out] = process.argv; const {REGIONS} = require(mod), fs = require('fs'), path = require('path'); const o: any = {};\n"
          "for (const r of REGIONS) { const f = path.join(path.dirname(mod), '..', r.file); o[r.file + ' :: ' + r.name] = fs.existsSync(f) ? r.get(fs.readFileSync(f, 'utf8')) : null; }\n"
          "fs.writeFileSync(out, JSON.stringify(o));\n")
    with tempfile.TemporaryDirectory() as t:
        write(Path(t) / 'probe.ts', js); out = Path(t) / 'out.json'
        r = subprocess.run(['npx', '--no-install', 'tsx', f'{t}/probe.ts', str(root / 'src/engine/check/check_style.ts'), str(out)], cwd=root, capture_output=True, text=True)
        if out.is_file(): return json.loads(read(out))
    print('lock    check_style.ts could not be read: ' + (r.stderr.strip().splitlines() or ['?'])[-1])
    return None


def approvals(root):
    """the approved lock and golden frames of the old project, wherever its check_style.ts looks for them"""
    f = root / 'src/engine/check/check_style.ts'
    m = re.search(r"path\.resolve\(ENGINE, '([^']*)/style_lock\.json'\)", read(f)) if f.is_file() else None
    refs = (root / 'src/engine' / m.group(1)).resolve() if m else root / 'references'
    lock = json.loads(read(refs / 'style_lock.json')) if (refs / 'style_lock.json').is_file() else {}
    return {'refs': refs, 'lock': lock, 'old': regions(root) if lock.get('regions') else None}


def history(lock, reason):
    return [*lock.get('history', []), {'date': datetime.date.today().isoformat(), 'reason': reason}]


def carry(root, src, hero, commit):
    """write references/style_lock.json: the approved regions that are still the same code, under their new names"""
    refs, lock, old = src['refs'], src['lock'], src['old']
    write(root / BEFORE / 'migration.json', json.dumps({'commit': commit, 'pending': {}}, indent=1) + '\n')
    dst = root / 'references'
    if (refs / 'golden_frames.json').is_file():
        if refs.resolve() != dst.resolve():
            shutil.copy2(refs / 'golden_frames.json', dst / 'golden_frames.json')
            if (refs / 'golden_frames').is_dir(): shutil.copytree(refs / 'golden_frames', dst / 'golden_frames', dirs_exist_ok=True)
        print(f'golden  {len(json.loads(read(dst / "golden_frames.json"))["frames"])} approved frames: {refs} -> references/ (copied, the originals stay)')
    elif not (dst / 'golden_frames.json').is_file(): write(dst / 'golden_frames.json', '{"frames": []}\n')
    empty = {'approved': None, 'reason': 'nothing locked yet', 'regions': {}, 'history': []}
    if not lock.get('regions'):
        print('lock    the old project had no STYLE lock: it starts empty')
        return write(dst / 'style_lock.json', json.dumps(empty, indent=1) + '\n')
    write(root / BEFORE / 'style_lock.json', json.dumps(lock, indent=1) + '\n')
    if old is None:
        print(f'lock    NOT CARRIED: without check_style.ts the {len(lock["regions"])} approved regions cannot be compared. Undo, make it run, and migrate again, or all of them need a new approval')
        return write(dst / 'style_lock.json', json.dumps({**empty, 'history': lock.get('history', [])}, indent=1) + '\n')

    own = []                                          # your files the current engine does not lock by itself
    for key in lock['regions']:
        f, t = key.split(' :: ')[0], old.get(key)
        p = root / 'src/engine' / f.replace('kits/', 'kits_legacy/', 1) if f.startswith('kits/') else root / 'src/engine' / f
        if t and p.is_file() and (f.startswith(('kits/', '../videos/')) or not (ue.SRC / 'src/engine' / f).is_file()):
            now = plain(read(p)); whole = now.rstrip('\n') == plain(t).rstrip('\n')
            if whole or now.startswith(plain(t)):
                own.append((key, {'file': os.path.relpath(p, root / 'src/engine').replace(os.sep, '/'), **({} if whole else {'lines': t.count('\n') + 1})}))
    write(dst / 'style_lock.json', json.dumps({**empty, 'files': [e for _, e in own]}, indent=1) + '\n')
    new = regions(root)
    if new is None: stop('STOPPED while carrying the STYLE lock: the new check_style.ts does not run. Undo with git stash -u.')

    good, wait, lapsed, lost = {}, {}, [], []
    for key, h in lock['regions'].items():
        t = old.get(key); f, name = key.split(' :: ')
        if t is None or fingerprint(t) != h: lapsed.append(key); continue
        to = [f'{e["file"]} :: project file' for k, e in own if k == key]
        good.update({k: key for k in to})
        if key in new:
            if code(t) == code(new[key] or ''): good[key] = key
            else: wait.setdefault(key, []).append(key)
        elif name in ('INK', 'INK_DX'): wait.setdefault(STYLE_KEY, []).append(key)
        elif t.startswith(f'  {hero}:'):
            k = '../cast/cast.ts :: hero ' + ('look' if '{skin' in t else 'shape')
            if new.get(k) == t: good[k] = key
            else: wait.setdefault(k, []).append(key)
        elif not to: lost.append(key)
    regs = {k: fingerprint(new[k]) for k in good if k not in wait}
    write(dst / 'style_lock.json', json.dumps({**lock, 'regions': regs, 'files': [e for _, e in own],
          'history': history(lock, f'carried over by migrate_legacy.py, no new approval: {len(regs)} regions whose code did not change')}, indent=1, ensure_ascii=False) + '\n')
    write(root / BEFORE / 'migration.json', json.dumps({'commit': commit, 'pending': wait}, indent=1) + '\n')
    print(f'lock    {refs / "style_lock.json"} -> references/ (copied, the original stays): approved {lock.get("approved")}, {len(lock["regions"])} old regions; {len(regs)} regions still approved and locked')
    if wait: print(f'        {len(wait)} regions have different code, NOT locked yet: --prove (same pixels) or the user\'s OK:\n' + '\n'.join('          ' + k for k in wait))
    if lapsed: print('        changed since their approval, before this migration; they need the user\'s OK:\n' + '\n'.join('          ' + k for k in lapsed))
    if lost: print('        no counterpart in the current engine; the user has to approve anew:\n' + '\n'.join('          ' + k for k in lost))


def plain(text):
    """a file without the lines this script adds and with the old kit paths"""
    return text.replace(LABS_OFF, '').replace(SUPPORTS, '').replace(STAGE[1], STAGE[0]).replace('kits_legacy/', 'kits/')


def parse_frames(root, text):
    """'a:600,1400,b:15' -> [('a', 600), ('a', 1400), ('b', 15)]"""
    out, act, acts = [], None, sorted(p.parent.name for p in (root / 'src/videos').glob('*/stage.ts'))
    for part in filter(None, (x.strip() for x in text.split(','))):
        name, colon, n = part.rpartition(':')
        act = name.strip() if colon else act
        why = ('no frame number after it' if not colon and not n.isdigit() and n in acts else 'no act before it' if not act else f'no act {act} in src/videos ({", ".join(acts)})' if act not in acts
               else 'the frame is not a whole number' if not re.fullmatch(r'[0-9]+', n.strip()) else '')
        if why: stop(f'--frames: "{part}": {why}.\nUsage: --frames <act>:<frame>,<frame>,<act>:<frame>   for example  --frames 02_harbour:600,1400,_lineup:15')
        out.append((act, int(n)))
    return out


def no_modules(root):
    """why the project's packages cannot be used, or None"""
    if ue.tracked_modules(root): return ue.tracked_modules(root)
    d = root / 'node_modules'
    if d.is_symlink() and not d.exists(): return f'{d} is a broken symlink (to {os.readlink(d)}). Remove it (rm node_modules), then run npm install (or npm ci) first.'
    if not (d / '.bin/tsx').exists(): return f'{d} {"has no tsx" if d.is_dir() else "is missing"}: run npm install (or npm ci) in {root} first. The approved STYLE lock and the light can only be compared by running the code.'
    return None


def declare_extras(text):
    """a stage.ts that returns fields the engine reads (movers, ...) without declaring them gets StageExtras in its Stage type"""
    a = text.find(STAGE[0])
    if a < 0: return text
    b, depth = a + len(STAGE[0]), 1
    while b < len(text) and depth: depth += {'{': 1, '}': -1}.get(text[b], 0); b += 1
    missing = [k for k in EXTRAS if re.search(rf'\b{k}\s*[:,}}]', text[b:]) and not re.search(rf'\b{k}\??:', text[a:b])]
    return text.replace(*STAGE, 1) if missing else text


def prove(root, frames):
    mig = root / BEFORE / 'migration.json'
    if not mig.is_file(): stop(f'No {BEFORE}/migration.json: --prove comes after --apply.')
    info = json.loads(read(mig)); wait = info['pending']
    if not info['commit']: stop('The commit from before the migration is not recorded.')
    todo = [(f['video'], int(f['frame'])) for f in json.loads(read(root / 'references/golden_frames.json'))['frames']]
    todo = list(dict.fromkeys(todo + frames))
    if not todo: stop('No golden frames: name some with --frames <act>:<frame>,<frame>,...')
    sys.path.insert(0, str(root / 'src/engine/tools'))
    import golden, numpy as np
    out, bad = root / 'out/prove', []
    with tempfile.TemporaryDirectory(prefix='rilsmotion-old-') as t:
        tar = subprocess.run(['git', '-C', str(root), 'archive', info['commit']], capture_output=True)
        if tar.returncode or subprocess.run(['tar', 'xf', '-', '-C', t], input=tar.stdout).returncode: stop(f'cannot read the old engine from commit {info["commit"]}: {tar.stderr.decode()}')
        if not (Path(t) / 'node_modules').exists(): (Path(t) / 'node_modules').symlink_to((root / 'node_modules').resolve())
        def still(job):
            cwd, look, act, n, png = job
            if png.exists(): png.unlink()
            r = subprocess.run([str(Path(cwd) / 'node_modules/.bin' / ('remotion.cmd' if os.name == 'nt' else 'remotion')), 'still', 'src/index.ts', 'Video', str(png), f'--frame={n}', '--scale=0.3', f'--public-dir={root / "public"}'],
                               cwd=cwd, env={**os.environ, 'VIDEO': act, 'REMOTION_LOOK': look}, capture_output=True, text=True)
            if not png.is_file(): print(f'{act} {n} ({look}) did not render: ' + (r.stderr or r.stdout).strip()[-300:])
        with ThreadPoolExecutor(2) as pool:
            for look in ('full', 'lite'):
                for act, n in todo:
                    pair = [out / f'{side}_{look}' / f'{act}_{n}.png' for side in ('old', 'new')]
                    for p in pair: p.parent.mkdir(parents=True, exist_ok=True)
                    list(pool.map(still, [(t, look, act, n, pair[0]), (str(root), look, act, n, pair[1])]))
                    a, b = (golden.load(str(p)).astype(np.int16) for p in pair)
                    if not a.size or a.size != b.size: bad.append(act); continue
                    d = np.abs(a - b); same = d.mean() <= golden.THR and (d > 12).mean() < 0.0005      # grain alone: mean ~0.3, max 3
                    if not same: bad.append(act)
                    print(f'{"same" if same else "DIFFERENT"}  {act} {n} {look}: mean {d.mean():.2f}, max {d.max()}', flush=True)
    if bad: print(f'NOT PROVEN, the lock is unchanged: {", ".join(dict.fromkeys(bad))}. Show the user {out}.'); return 1
    lock = json.loads(read(root / 'references/style_lock.json')); now = regions(root) or stop('check_style.ts does not run')
    names = [k for k in wait if now.get(k)]
    lock['regions'].update({k: fingerprint(now[k]) for k in names})
    lock['history'] = history(lock, f'migrate_legacy.py --prove, no new approval: same pixels before and after in {len(todo)} frames (full and lite), so {len(names)} more regions stay approved: ' + ', '.join(names))
    write(root / 'references/style_lock.json', json.dumps(lock, indent=1, ensure_ascii=False) + '\n')
    write(mig, json.dumps({**info, 'pending': {k: v for k, v in wait.items() if k not in names}}, indent=1) + '\n')
    print(f'PROVEN: same pixels in {len(todo)} frames, full and lite. {len(names)} more regions are locked, {len(lock["regions"])} in all.\nStills: {out}')
    return 0


def migrate(root, cast, style):
    write(root / 'src/cast/cast.ts', cast)
    write(root / 'src/style/style.ts', style)
    old_ref = root / 'src/engine/tools/look_ref.json'
    shutil.copy2(old_ref if old_ref.is_file() else ue.SRC / 'src/style/look_ref.json', root / 'src/style/look_ref.json')

    if (root / 'src/engine/kits').is_dir(): (root / 'src/engine/kits').rename(root / 'src/engine/kits_legacy')
    for p in [*(root / 'src/videos').rglob('*.ts*'), *(root / 'src/engine').rglob('*.ts*')]:
        if p.name == 'tsconfig.json': continue
        t = read(p); n = re.sub(r"""(['"](?:\.\.?/)+(?:engine/)?)kits/""", r'\1kits_legacy/', t)
        if 'kits_legacy' in p.parts or 'videos' in p.parts:          # the A/B switches of the old look.ts (V4, V5) are gone: always off
            for v in ('V4', 'V5'):
                n = re.sub(rf"^(import \{{[^}}\n]*?)(?:, {v}\b|\b{v}, )([^}}\n]*\}} from '[^']*look/look';[^\n]*)$", rf'\1\2\nconst {v} = false;   // old look.ts switch', n, flags=re.M)
        if n != t: write(p, n)

    acts = sorted(p.parent for p in (root / 'src/videos').glob('*/tsconfig.json'))
    for a in acts:
        c = json.loads(read(a / 'tsconfig.json')); o = c.setdefault('compilerOptions', {})
        o['paths'] = {**o.get('paths', {}), '@cast/*': ['../../cast/*'], '@style/*': ['../../style/*']}
        c['include'] = list(dict.fromkeys(c.get('include', []) + ['../../cast/**/*', '../../style/**/*', '../../types.d.ts']))
        write(a / 'tsconfig.json', json.dumps(c) + '\n')
        s = a / 'set.tsx'
        if s.is_file() and 'LOOK_LAB' not in read(s) and 'MOTION_LAB' not in read(s): write(s, read(s).rstrip('\n') + '\n' + LABS_OFF)
        s = a / 'stage.ts'
        if s.is_file() and declare_extras(read(s)) != read(s): write(s, declare_extras(read(s)))
        s = a / 'solids.ts'
        if s.is_file() and any('kits_legacy/kota/kota' in read(f) for f in a.glob('*.ts*')) and 'export function kotaSupports' in read(root / 'src/engine/kits_legacy/kota/kota.tsx'):
            write(s, read(s).rstrip('\n') + '\n' + SUPPORTS)

    saved = root / 'references/before_rilsmotion'
    for f in ('tsconfig.json', 'remotion.config.ts', 'package.json'):
        if (root / f).is_file(): write(saved / f, read(root / f))
        if f != 'package.json': write(root / f, ue.canon(f, (ue.SRC / f).read_bytes()).decode())
    new = json.loads(ue.canon('package.json', (ue.SRC / 'package.json').read_bytes()))
    pkg = json.loads(read(root / 'package.json')) if (root / 'package.json').is_file() else {'name': root.name, 'private': True}
    for k in ('scripts', 'dependencies', 'devDependencies'): pkg[k] = {**pkg.get(k, {}), **new[k]}
    write(root / 'package.json', json.dumps(pkg, indent=2, ensure_ascii=False) + '\n')

    print(f'kits    src/engine/kits -> src/engine/kits_legacy (yours); acts: {len(acts)} updated; package.json merged; the old config files are in references/before_rilsmotion/')
    ue.main([str(root), '--replace-edits'], migrating=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('project', type=Path)
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--hero', default='')
    ap.add_argument('--prove', action='store_true')
    ap.add_argument('--frames', default='')
    ap.add_argument('--ref')
    a = ap.parse_args()
    ue.hand_over('migrate_legacy.py', a.ref, sys.argv[1:])
    root = a.project.resolve()
    if ue.not_checkout(root): stop(ue.not_checkout(root))
    if not ue.has_engine(root): stop(ue.not_a_root(root))
    if a.frames and not a.prove: stop('--frames goes with --prove.')
    if a.prove:
        frames = parse_frames(root, a.frames)
        if no_modules(root): stop('STOPPED: ' + no_modules(root))
        sys.exit(prove(root, frames))
    if (root / 'src/cast/cast.ts').is_file(): stop(f'{root} already has src/cast/cast.ts: nothing to move. Use {ue.command("update_engine.py", shlex.quote(str(root)))}')
    if not ue.is_legacy(root): stop(f'{root} has no src/cast/cast.ts, and no LOOKS in src/engine/chars/charparts.ts either: not a layout this script knows.')
    if (root / 'src/engine/kits_legacy').exists(): stop('src/engine/kits_legacy exists already: a migration was interrupted. Undo it with git first.')
    links = [m for m in ('src', 'src/engine', 'src/videos', 'references', 'skill') if (root / m).is_symlink()]
    if links: stop(f'{", ".join(links)} is a symlink: this would write outside the project. Replace it with a real copy first.')
    if no_modules(root): stop('STOPPED: nothing was changed. ' + no_modules(root))
    dirty = ue.not_clean(root)
    if a.apply and dirty: stop('STOPPED: nothing was changed. ' + dirty)

    ue.use_ref(a.ref)
    cast, style = make_cast(root, a.hero), make_style(root)
    compare_look(root, next((p.parent for p in sorted((root / 'src/videos').glob('*/tsconfig.json'))), None))
    old = approvals(root)
    commit = subprocess.run(['git', '-C', str(root), 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
    if a.apply: target = root
    else:                                             # the same steps on a copy
        target = Path(tempfile.mkdtemp(prefix='rilsmotion-migration-')) / root.name
        shutil.copytree(root, target, ignore=lambda d, names: [n for n in names if n in ue.JUNK or n == '.git' or (Path(d) == root and n in ('out', 'public'))])
        (target / 'node_modules').symlink_to((root / 'node_modules').resolve())
    migrate(target, cast, style)
    carry(target, old, re.search(r"^export const HERO: Who = '(\w+)'", cast, re.M).group(1), commit)
    if ue.sfx_note(root): print(ue.sfx_note(root))
    if a.apply:
        print('MIGRATED. Next, before you commit (undo everything: git stash -u):\n'
              '  VIDEO=<act> npm run types && VIDEO=<act> npm run gates          for a finished act and your lineup act\n'
              '  VIDEO=<act> npm run still -- --frame=<n>                        compare with the same frame of the finished video\n'
              '  engine-edits-<time>/edits.patch: what you had changed in engine files; report what is still missing to rilsmotion\n'
              f'  {ue.command("migrate_legacy.py", shlex.quote(str(root)))} --prove --frames "<act>:<n>,<n>,..."\n'
              '                                                                  same pixels with the old and the new engine: the listed regions stay approved\n'
              '  what is still open then needs the user: npx tsx src/engine/check/check_style.ts --approve "<reason>"')
    else:
        print(f'DRY RUN: the project was not touched. The result to look at: {target}\n  (start with src/cast/cast.ts; types and gates run there too)\n'
              + (f'Before --apply: {dirty}\n' if dirty else '') + 'Then run the same command with --apply.')


if __name__ == '__main__':
    main()
