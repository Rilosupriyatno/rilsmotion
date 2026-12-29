#!/usr/bin/env python3
"""Move a project from before rilsmotion (its cast inside src/engine/chars*/charparts.ts) to the current layout, once. Then it updates the engine.

  python3 <rilsmotion>/skill/rilsmotion/scripts/migrate_legacy.py <project>            dry run: builds the result in a temporary folder to look at
  python3 .../migrate_legacy.py <project> --apply                                      write it (COMMIT OR STASH FIRST: needs a clean git tree)
  --hero <id>     who the STYLE lock protects, when the old check_style.ts does not say

  cast        Who, LOOKS, SHAPES, own hats, own painters, NAMES and own VERBS / NOUNS rows go, unchanged, to src/cast/cast.ts
  style       ink, line, brush and face values go to src/style/style.ts; the light and colour values are compared with it
  kits        src/engine/kits -> src/engine/kits_legacy: all your sets, exactly as they are, yours from now on; the acts' imports follow.
              The engine's current kits arrive in src/engine/kits
  acts        tsconfig.json learns @cast and @style; set.tsx turns the look lab and the motion lab off, so finished acts keep their look;
              solids.ts tells the gates what your kota kit lets people sit on
  engine      everything else becomes the current engine. Your version of each replaced file is kept in engine-edits-<time>/
"""
import argparse, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path
import update_engine as ue

SRC = ue.SRC
CP = 'src/engine/{}/charparts.ts'
SUPPORTS = "export {kotaSupports as SUPPORTS} from '../../engine/kits_legacy/kota/kota';   // what props may stand on and people sit on in this act's kit (gates FLOAT, SEAT)\n"
LABS_OFF = 'export const LOOK_LAB = false, MOTION_LAB = false;   // made before the labs existed: remove this line to turn them on for this act\n'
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
    engine = dict(re.findall(r'(\w+): (\{top: [^{}]*(?:\{[^}]*\})?\})', read(SRC / 'src/engine/chars/hats.ts')))
    hats = {k: v for k, v in own.items() if engine.get(k) != v}

    # the painters added over a part
    m = re.search(r'const xt = (\w+)\(key, XH\)', full)
    paint, imp = "export const paintExtra = (_key: string, _H: PaintKit): ExtraPaint | null => null;", ''
    if m:
        frm = grab(full, rf"^import \{{[^}}]*\b{m.group(1)}\b[^}}]*\}} from '(\.[^']*)'", f'the import of {m.group(1)}')
        path = (root / 'src/engine/chars_full' / frm).resolve().relative_to(root.resolve() / 'src').as_posix()
        imp = f"import {{{m.group(1)}}} from '../{path}';\n"
        paint = f"export const paintExtra = (key: string, H: PaintKit): ExtraPaint | null => {m.group(1)}(key, H);"

    lex, now = read(root / 'src/engine/check/lexicon.ts'), read(SRC / 'src/engine/check/lexicon.ts')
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
    out, style = [], read(SRC / 'src/style/style.ts')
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
    """run the old look.ts and the new style.ts side by side; needs node_modules"""
    if not act or not (root / 'node_modules').exists():
        return print('light   not compared with style.ts (no node_modules): look at stills before you go on')
    js = (f"import * as A from {json.dumps(str(root / 'src/engine/look/look.ts'))}; import * as B from {json.dumps(str(SRC / 'src/style/style.ts'))};\n"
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


def migrate(root, cast, style):
    write(root / 'src/cast/cast.ts', cast)
    write(root / 'src/style/style.ts', style)
    old_ref = root / 'src/engine/tools/look_ref.json'
    shutil.copy2(old_ref if old_ref.is_file() else SRC / 'src/style/look_ref.json', root / 'src/style/look_ref.json')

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
        s = a / 'solids.ts'
        if s.is_file() and any('kits_legacy/kota/kota' in read(f) for f in a.glob('*.ts*')) and 'export function kotaSupports' in read(root / 'src/engine/kits_legacy/kota/kota.tsx'):
            write(s, read(s).rstrip('\n') + '\n' + SUPPORTS)

    saved = root / 'references/before_rilsmotion'
    for f in ('tsconfig.json', 'remotion.config.ts', 'package.json'):
        if (root / f).is_file(): write(saved / f, read(root / f))
        if f != 'package.json': write(root / f, ue.canon(f, (SRC / f).read_bytes()).decode())
    new = json.loads(ue.canon('package.json', (SRC / 'package.json').read_bytes()))
    pkg = json.loads(read(root / 'package.json')) if (root / 'package.json').is_file() else {'name': root.name, 'private': True}
    for k in ('scripts', 'dependencies', 'devDependencies'): pkg[k] = {**pkg.get(k, {}), **new[k]}
    write(root / 'package.json', json.dumps(pkg, indent=2, ensure_ascii=False) + '\n')

    lock = root / 'references/style_lock.json'
    if lock.is_file(): lock.rename(saved / 'style_lock.json')          # its regions do not exist any more
    write(lock, '{"approved": null, "reason": "nothing locked yet", "regions": {}, "history": []}\n')
    if not (root / 'references/golden_frames.json').is_file(): write(root / 'references/golden_frames.json', '{"frames": []}\n')
    print(f'kits    src/engine/kits -> src/engine/kits_legacy (yours); acts: {len(acts)} updated; package.json merged; the old config files are in references/before_rilsmotion/')
    ue.main([str(root), '--replace-edits'], migrating=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('project', type=Path)
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--hero', default='')
    a = ap.parse_args()
    root = a.project.resolve()
    if ue.not_checkout(root): stop(ue.not_checkout(root))
    if not ue.has_engine(root): stop(ue.not_a_root(root))
    if (root / 'src/cast/cast.ts').is_file(): stop(f'{root} already has src/cast/cast.ts: nothing to move. Use update_engine.py.')
    if not ue.is_legacy(root): stop(f'{root} has no src/cast/cast.ts, and no LOOKS in src/engine/chars/charparts.ts either: not a layout this script knows.')
    if (root / 'src/engine/kits_legacy').exists(): stop('src/engine/kits_legacy exists already: a migration was interrupted. Undo it with git first.')
    links = [m for m in ('src', 'src/engine', 'src/videos', 'references', 'skill') if (root / m).is_symlink()]
    if links: stop(f'{", ".join(links)} is a symlink: this would write outside the project. Replace it with a real copy first.')
    dirty = ue.not_clean(root)
    if a.apply and dirty: stop('STOPPED: nothing was changed. ' + dirty)

    cast, style = make_cast(root, a.hero), make_style(root)
    compare_look(root, next((p.parent for p in sorted((root / 'src/videos').glob('*/tsconfig.json'))), None))
    if a.apply: target = root
    else:                                             # the same steps on a copy
        target = Path(tempfile.mkdtemp(prefix='rilsmotion-migration-')) / root.name
        shutil.copytree(root, target, ignore=lambda d, names: [n for n in names if n in ue.JUNK or n == '.git' or (Path(d) == root and n in ('out', 'public'))])
        if (root / 'node_modules').exists(): (target / 'node_modules').symlink_to((root / 'node_modules').resolve())
    migrate(target, cast, style)
    lock = next((p for p in (root.parent / 'references/style_lock.json', target / 'references/before_rilsmotion/style_lock.json') if p.is_file()), None)
    if lock: print(f'NOTE: your STYLE lock ({lock}) cannot be compared with the current engine, so STYLE is unlocked now. Lock it again after you have seen the stills.')
    if a.apply:
        print('MIGRATED. Next, before you commit (undo everything: git stash -u):\n'
              '  VIDEO=<act> npm run types && VIDEO=<act> npm run gates          for a finished act and your lineup act\n'
              '  VIDEO=<act> npm run still -- --frame=<n>                        compare with the same frame of the finished video\n'
              '  engine-edits-<time>/edits.patch: what you had changed in engine files; report what is still missing to rilsmotion\n'
              '  the user approves the stills, then: npx tsx src/engine/check/check_style.ts --approve "<reason>"')
    else:
        print(f'DRY RUN: the project was not touched. The result to look at: {target}\n  (start with src/cast/cast.ts; types and gates run there too)\n'
              + (f'Before --apply: {dirty}\n' if dirty else '') + 'Then run the same command with --apply.')


if __name__ == '__main__':
    main()
