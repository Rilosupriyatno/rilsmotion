#!/usr/bin/env python3
"""Fill a brief template with a video profile.

usage: fill_brief.py <brief.md> <video-profile.md> [KEY=VALUE ...]   (prints the filled brief)

`{{key}}` placeholders come from the profile (`key: value` lines, between `---` lines when present) and
from KEY=VALUE arguments (arguments win); `{{skill_dir}}` is filled in automatically. `{{profile_notes}}` = a `profile_notes:` line plus the prose. Exits 1 and
lists the keys when any placeholder is left unfilled, so a half-filled brief is never sent to a subagent.
"""
import os
import re
import sys


def read_profile(path):
    """`key: value` lines between `---` lines (or, without `---`, every `key: value` line); the rest is prose."""
    text = open(path, encoding='utf-8').read()
    parts = text.split('---', 2)
    head, prose = (parts[1], parts[2]) if len(parts) >= 3 else (text, '')
    vals, rest = {}, []
    for line in head.splitlines():
        s = line.strip()
        m = re.match(r'([a-z_]+)\s*:\s*(.*)$', s)
        if m:
            vals[m.group(1)] = m.group(2).strip()
        elif s and not s.startswith('#'):
            rest.append(s)
    notes = [vals.pop('profile_notes', ''), prose.strip()] + ([] if len(parts) >= 3 else rest)
    vals['profile_notes'] = '\n'.join(n for n in notes if n) or '-'
    return vals


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    brief = open(sys.argv[1], encoding='utf-8').read()
    vals = {'skill_dir': os.path.dirname(os.path.dirname(os.path.abspath(__file__))), **read_profile(sys.argv[2])}
    for arg in sys.argv[3:]:
        k, sep, v = arg.partition('=')
        if not sep:
            sys.exit(f'bad argument {arg!r}: use KEY=VALUE')
        vals[k] = v
    out = re.sub(r'\{\{(\w+)\}\}', lambda m: vals.get(m.group(1), m.group(0)), brief)
    left = sorted(set(re.findall(r'\{\{(\w+)\}\}', out)))
    if left:
        sys.exit('unfilled: ' + ', '.join(left))
    templ = [k for k, v in vals.items() if re.fullmatch(r'<[^>]*>', v)]
    if templ:
        sys.exit('profile still has template values: ' + ', '.join(templ))
    agents = os.path.join(os.path.dirname(os.path.abspath(sys.argv[2])), 'AGENTS.md')
    if os.path.exists(agents) and re.search(r'<(channel|fill in)[^>]*>', open(agents, encoding='utf-8').read()):
        sys.exit(f'{agents} still has template placeholders (<channel>, <fill in ...>): fill it first')
    sys.stdout.write(out)


if __name__ == '__main__':
    main()
