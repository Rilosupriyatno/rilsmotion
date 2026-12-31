#!/usr/bin/env python3
"""Fill a brief template with a video profile.

usage: fill_brief.py <brief.md> <video-profile.md> [KEY=VALUE ...]   (prints the filled brief)

The profile lies in the project root = the folder that holds src/engine, the same root as for update_engine.py. In a repo with the project in a
subfolder that is the subfolder, not the top of the repo; a profile anywhere else is refused. You may also name the root itself instead of the file.

`{{key}}` placeholders come from the profile (`key: value` lines, between `---` lines when present) and from KEY=VALUE arguments (arguments win);
`{{skill_dir}}` is filled in automatically. `{{profile_notes}}` = a `profile_notes:` line plus the prose.
Which keys a profile must have is defined by profiles/TEMPLATE.md: a missing REQUIRED key is an error, a missing OPTIONAL one gets the template's
value, a key the template does not know is a warning (it still works as a placeholder). Exits 1 and lists the keys when a required key or a placeholder
is left unfilled, so a half-filled brief is never sent to a subagent. Warnings go to stderr.
"""
import difflib
import os
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True      # no __pycache__ in the project
import update_engine as ue

PROFILE = 'video-profile.md'
SKILL = Path(__file__).resolve().parents[1]
TEMPLATE = SKILL / 'profiles/TEMPLATE.md'
WHERE = ('render_host', 'pc_root')      # where full renders run: no default, ask_where() has the question


def same(a, b):
    return a.exists() and a.samefile(b)


def key_line(line):
    return re.match(r'([a-z_][a-z0-9_]*)\s*:\s*(.*)$', line.strip())


def read_profile(path):
    """`key: value` lines between `---` lines (or, without `---`, every `key: value` line); the rest is prose."""
    text = open(path, encoding='utf-8').read()
    parts = re.split(r'^---[ \t]*$', text, maxsplit=2, flags=re.M)
    head, prose = (parts[1], parts[2]) if len(parts) >= 3 else (text, '')
    vals, rest = {}, []
    for line in head.splitlines():
        s = line.strip()
        m = key_line(s)
        if m:
            vals[m.group(1)] = m.group(2).strip()
        elif s and not s.startswith('#'):
            rest.append(s)
    notes = [vals.pop('profile_notes', ''), prose.strip()] + ([] if len(parts) >= 3 else rest)
    vals['profile_notes'] = '\n'.join(n for n in notes if n) or '-'
    return vals


def template_keys():
    """({required key: hint}, {optional key: default}) as profiles/TEMPLATE.md lists them"""
    required, optional = TEMPLATE.read_text(encoding='utf-8').split('\n# OPTIONAL', 1)
    keys = lambda text: {m.group(1): m.group(2).strip() for m in map(key_line, text.split('\n---')[0].splitlines()) if m}
    req = keys(required.split('---', 1)[1])
    return {k: v for k, v in req.items() if k not in WHERE}, keys(optional)


def ask_where(vals):
    """the question to put to the user while the profile does not say where full renders run, or None. pc_root counts as none on this machine"""
    unset = lambda k: vals.get(k, '').strip('"\'').lower() in ('', 'none', '-', '?') or vals[k].startswith('<')
    host = vals.get('render_host', '')
    if unset('render_host'):
        return (f'ASK THE USER, then run this again: "Where do the full renders run: on this machine, or on another one? If another: what is its name, and which folder there is the render workspace?"\n'
                f'  Write the answer into {PROFILE}. This machine:  render_host: local   and   pc_root: none\n'
                '  Another one:  render_host: <its name>   and   pc_root: <absolute path of the workspace there>\n'
                '  With another one, also put the command that starts a job there into AGENTS.md, "Machines and publishing":  - start a render job on `render_host`: <command>\n'
                '  Do not guess: a full render on the wrong machine is expensive.')
    if host.strip('"\'').lower() == 'local':
        vals.update(render_host='local', pc_root='none' if unset('pc_root') else vals['pc_root'])
    elif unset('pc_root'):
        return (f'ASK THE USER, then run this again: "Full renders run on {host}. Which folder there is the render workspace (absolute path)?"\n'
                f'  Write the answer into {PROFILE}:  pc_root: <that path>')
    return None


def ask_voices(vals, root, brief):
    """(the question to the user while SCENE mode lacks voices or None, stop?). A project with one narrator (no `voices`, no mode=SCENE) is never stopped"""
    val, scene = vals.get('voices', '').strip(), vals.get('mode', '').strip().upper() == 'SCENE'
    if '{{voices}}' not in brief and not scene:
        return None, False
    has = set() if val.lower() in ('', 'none', '-') else {k.strip().lower() for k in re.findall(r'([^,;={}:]+)[=:]', val)}
    cast = root / 'src/cast/cast.ts'
    m = re.search(r'export const NAMES[^=]*=\s*\[(.*?)\];', cast.read_text(encoding='utf-8'), re.S) if cast.is_file() else None
    ids = {}
    for name, who in re.findall(r"\[\s*['\"]([^'\"]+)['\"]\s*,\s*['\"](\w+)['\"]\s*\]", m[1] if m else ''):
        ids.setdefault(who, []).append(name.lower())
    lack = [names[0] for who, names in ids.items() if who.lower() not in has and not has & set(names)]
    if not has and not scene:      # maybe a narrator is all they want: `voices: none` says so and ends the question
        return None if val.lower() == 'none' else f'SCENE mode (characters talk) needs `voices:` in {PROFILE}: ask the user which TTS voice each character has, or write `voices: none` (one narrator)', False
    if not lack and (has or ids):
        return None, False
    who = ', '.join(lack) or 'each character who talks'
    return (f'ASK THE USER, then run this again: "In SCENE mode every character has a voice of their own. Which TTS voice do these have: {who}? (the narrator keeps `voice`)"\n'
            f'  Write the answer into {PROFILE}:  voices: ' + (', '.join(f'{n}=<voice>' for n in lack) or '<name>=<voice>') + (' (after the ones that are there)' if has else '')
            + ('' if vals.get('tts_provider', '').strip('"\'').lower() == 'elevenlabs' else '\n  Voices of the default TTS: https://ai.google.dev/gemini-api/docs/speech-generation#voices')), scene


def ask_elevenlabs(vals, brief):
    """[(question to the user, stop?)] while tts_provider is elevenlabs and a voice id or the key is missing"""
    if vals.get('tts_provider', '').strip('"\'').lower() != 'elevenlabs':
        return []
    out, none = [], lambda v: v.strip('"\' ').lower() in ('', 'none', '-') or v.startswith('<')
    has = {} if none(vals.get('voices', '')) else dict(re.findall(r'([^,;={}:]+)[=:]\s*["\']?([^,;}"\']*)', vals['voices']))
    who = {k.strip(): v.strip() for k, v in has.items()}
    if not none(vals.get('voice', '')) or not who:
        who['the narrator (voice)'] = vals.get('voice', '').strip('"\'')
    lack = [k for k, v in who.items() if not re.fullmatch(r'[A-Za-z0-9]{16,40}', v)]      # an id, not a name like Kore
    if lack:
        out.append((f'ASK THE USER, then run this again: "Which ElevenLabs voice do these have: {", ".join(lack)}?" The profile says tts_provider: elevenlabs, so a voice is a voice id.\n'
                    '  Show them some to listen to (project root):  python3 src/engine/tools/scene.py voices --lang <code> --search "<words that describe the voice>"      (--mine: the voices of their account)\n'
                    f'  Write the ids into {PROFILE}:  voice: <id of the narrator>   and for SCENE mode   voices: <name>=<id>, ...', '{{voice' in brief))
    if not os.environ.get('ELEVENLABS_API_KEY', '').strip():
        out.append(('ELEVENLABS_API_KEY is not set here, and the voices need it: ASK THE USER to make a key at https://elevenlabs.io/app/settings/api-keys and to set it themselves:  export ELEVENLABS_API_KEY=<the key>\n'
                    f'  Never write it into {PROFILE} or another file of the project.', False))
    return out


def find_profile(arg):
    """the profile and its project root, or stop and say where it belongs"""
    p = Path(arg).resolve()
    if p.is_dir():
        p = p / PROFILE
    root = p.parent
    if not ue.has_engine(root):
        there = f'{p} is not in the project root.' if p.is_file() else f'{p} does not exist.'
        sys.exit(f'{there} {PROFILE} belongs in the folder that holds src/engine'
                 + (': move it there, then name it there.' if p.is_file() else '.') + f'\n{ue.not_a_root(root)}')
    if not p.is_file():
        up = next((d / PROFILE for d in list(root.parents)[:6] if (d / PROFILE).is_file()), None)
        sys.exit(f'{p} does not exist. ' + (f'There is one in {up.parent}, but that is not the project root: move it to {root}.' if up
                 else f'Fill one with the user: copy {TEMPLATE} there.'))
    return p, root


def check(vals, args, root):
    """everything wrong with the filled-in values, as lines"""
    required, optional = template_keys()
    bad = [q for q in [ask_where(vals)] if q]
    missing = [k for k in required if not vals.get(k)]
    if missing:
        bad.append(f'{PROFILE} lacks required keys (add the lines; `none` is a valid value):\n' + '\n'.join(f'  {k}: {required[k]}' for k in missing))
    known = {*required, *optional, *WHERE, 'profile_notes'}
    for k in [k for k in vals if k not in known and k not in args and k != 'skill_dir']:
        near = difflib.get_close_matches(k, known - set(vals) | set(missing), 1, 0.75)
        print(f'warning: {PROFILE} has a key the template does not know: {k}' + (f' (did you mean {near[0]}?)' if near else ''), file=sys.stderr)
    templ = [k for k, v in vals.items() if k not in WHERE and v.startswith('<') and v.endswith('>')]
    if templ:
        bad.append('profile still has template values: ' + ', '.join(templ))
    own = vals.get('project_root', '')
    if own and 'project_root' not in args and 'project_root' not in templ and not same(Path(own).expanduser(), root):
        bad.append(f'project_root is {own}, but the project root (the folder that holds src/engine and this profile) is {root}: correct the line (in a git worktree: pass project_root={root})')
    gone = [a for a in ue.named_acts(vals.get('quality_bar', '')) if not (root / a).is_dir()]
    if gone:
        bad.append(f'quality_bar names an act this project does not have: {", ".join(gone)}. Name an approved act of yours, or until you have one {ue.first_bar(root)}')
    bar, best = vals.get('quality_bar', '').rstrip('/'), ue.first_bar(root)
    if bar in ('src/videos/_template', 'src/videos/_lineup') and best != bar and best in ue.showcase(root):      # the engine got its showcase after the profile was filled
        print(f'warning: quality_bar is {bar}, a bare starter act. Until you have an approved act of your own, {best} is a better one to copy', file=sys.stderr)
    return bad, optional


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    brief = open(sys.argv[1], encoding='utf-8').read()
    path, root = find_profile(sys.argv[2])
    args = {}
    for arg in sys.argv[3:]:
        k, sep, v = arg.partition('=')
        if not sep:
            sys.exit(f'bad argument {arg!r}: use KEY=VALUE')
        args[k] = v
    vals = {'skill_dir': str(SKILL), **read_profile(path), **args}
    bad, optional = check(vals, args, root)
    ask, stop = ask_voices(vals, root, brief)
    if ask and stop:
        bad.append(ask)
    elif ask:
        print(f'warning: {ask}', file=sys.stderr)
    for ask, stop in ask_elevenlabs(vals, brief):
        if stop:
            bad.append(ask)
        else:
            print(f'warning: {ask}', file=sys.stderr)
    vals = {**vals, **{k: v for k, v in optional.items() if not vals.get(k)}}
    # A missing required key is reported above, not a second time as a placeholder. Test the brief, not the result: a value may hold braces.
    left = sorted(k for k in set(re.findall(r'\{\{(\w+)\}\}', brief)) if k not in vals and not any(f'  {k}: ' in b for b in bad))
    if left:
        bad.append('unfilled, give them as KEY=VALUE: ' + ', '.join(left))
    agents = root / 'AGENTS.md'
    if agents.exists() and re.search(r'<(channel|fill in)[^>]*>', agents.read_text(encoding='utf-8')):
        bad.append(f'{agents} still has template placeholders (<channel>, <fill in ...>): fill it first')
    if bad:
        sys.exit('\n'.join(bad))
    sys.stdout.write(re.sub(r'\{\{(\w+)\}\}', lambda m: vals[m.group(1)], brief))


if __name__ == '__main__':
    main()
