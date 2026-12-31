#!/usr/bin/env python3
"""Nothing of anybody's TTS account in what gets published: keys, voice ids, workspace or flow ids, links to their recordings.  (rilsmotion itself; required before every merge to main)

  python3 skill/rilsmotion/scripts/check_private.py [folder or file ...]      default: every file of the repo that git tracks or would add
  ... --self-test                                                             does it still find a made-up one of each kind?

Exit 1 with file and line (never the whole value) when something is found. Docs use placeholders such as <elevenlabs-voice-id>; tests use one repeated letter.
"""
import re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
ANY = [('API key', r'\bsk_[A-Za-z0-9]{16,}'), ('API key', r'\bAIza[\w-]{30,}'),
       ('API key', r'(?i)(?:xi-api-key|ELEVENLABS_API_KEY|GEMINI_API_KEY)["\']?\s*[:=,]\s*["\']?(?=[\w-]*\d)[\w-]{16,}'),
       ('link to a recording', r'(?i)[\w.-]*elevenlabsusercontent\.\w+|storage\.googleapis\.com/eleven-public\S*'),
       ('link into an account', r'(?i)elevenlabs\.io/\S*?[A-Za-z0-9]{20,}')]
VOICE = r'(?<![A-Za-z0-9_])[A-Za-z0-9]{20}(?![A-Za-z0-9_])'      # an ElevenLabs id: 20 letters and digits, mixed
NEAR = re.compile(r'(?i)eleven|voice|workspace|flow_?id')
HASH = r'(?<![A-Za-z0-9])[0-9a-f]{32}(?:[0-9a-f]{32})?(?![A-Za-z0-9])|\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b'


def findings(line, lock=False):
    out = [(kind, m[0]) for kind, rx in ANY for m in re.finditer(rx, line)]
    if lock:      # package-lock.json is full of checksums
        return out
    for m in re.finditer(VOICE, line):
        v = m[0]; mixed = re.search('[a-z]', v) and re.search('[A-Z]', v)
        if mixed and (re.search(r'\d', v) or NEAR.search(line)) and len(set(v)) > 8: out.append(('voice id', v))
    if NEAR.search(line): out += [('account id', m[0]) for m in re.finditer(HASH, line)]
    return out


def self_test():
    v = 'aB3dE5gH' + 'j7Lm9NpQ2sTu'      # made up, and in two pieces: this file is scanned too
    bad = ['sk_' + '0a1b2c3d' * 4, 'AIza' + 'x1Y2z3' * 6, '"xi-api-key": "' + 'k1' * 12 + '"', f'voice: {v}', f'voices: nara={v}', 'https://x.elevenlabs' + 'usercontent.com/a.mp3',
           'https://elevenlabs.io/app/' + f'voice/{v}', 'workspace: ' + '0f' * 16, 'flow_id=' + '1234abcd-12ab-34cd-56ef-' + '1234567890ab']
    good = ['voice: <elevenlabs-voice-id>', "A = 'AAAAAAAAAAAAAAAAAAAA'", 'export ELEVENLABS_API_KEY=<the key>', 'voices: nara=Kore, tomo=Puck', "'ELEVENLABS_API_KEY': 'k-test'"]
    miss = [b for b in bad if not findings(b)] + [g for g in good if findings(g)]
    sys.exit('SELF-TEST FAIL: ' + '; '.join(miss) if miss else 0)


def main():
    a = sys.argv[1:]
    if a == ['--self-test']: self_test()
    r = subprocess.run(['git', '-C', str(ROOT), 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', *(str(Path(x).resolve()) for x in a)], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr.strip())
    files = [ROOT / p for p in r.stdout.split('\0') if p]; bad = 0
    if not files: sys.exit('nothing to scan')
    for f in files:
        if not f.is_file(): continue
        for n, line in enumerate(f.read_bytes().decode('utf-8', 'replace').splitlines(), 1):
            for kind, v in findings(line, f.name == 'package-lock.json'):
                bad += 1; print(f'{f.relative_to(ROOT)}:{n}: {kind} {v[:4]}... ({len(v)} characters)')
    if bad: sys.exit(f'PRIVATE: FAIL, {bad} found. Take them out, also out of the commits of this branch; a key that was committed has to be revoked')
    print(f'PRIVATE: PASS, {len(files)} files')


if __name__ == '__main__': main()
