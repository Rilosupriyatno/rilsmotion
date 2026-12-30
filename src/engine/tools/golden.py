#!/usr/bin/env python3
"""GOLDEN frames: approved frames of your approved videos, kept in references/golden_frames/ (PNG, scale 0.3). After any engine, kit,
cast or style change, re-render the same frames ON THE SAME MACHINE and compare: a frame whose mean pixel difference exceeds THR fails.
The list ships EMPTY, and until there are references NOTHING IS COMPARED. The first set, from the first act the user has approved:
  python3 src/engine/tools/golden.py propose <act id> [frame ...]           # 3 frames (or yours) -> out/golden_new/ and a sheet: show it to the user
  python3 src/engine/tools/golden.py approve out/golden_new <act id>:<frame> ...     # ONLY with the user's OK: into the list and the references

Later:
  python3 src/engine/tools/golden.py render                     # renders every listed frame to out/golden/
  python3 src/engine/tools/golden.py approve out/golden         # ONLY with the user's OK: these become the reference
  python3 src/engine/tools/golden.py compare out/golden references/golden_frames
  python3 src/engine/tools/golden.py jobcmd > job.cmd           # the same render as a Windows batch file (better: remote.py run <host> <workspace> --golden)
Needs numpy and ffmpeg (set FFMPEG=<full path> where the bare name does not work).
"""
import json, os, re, shutil, subprocess, sys
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')   # full path to ffmpeg when the bare name is not usable (e.g. a Windows render host)
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
LIST = os.path.join(HERE, '..', '..', '..', 'references', 'golden_frames.json')
THR = 1.0   # mean |difference| per channel (0..255); same-code re-renders measured 0.07-0.29 on (~3x headroom)

EMPTY = ('GOLDEN: NOT SET UP. references/golden_frames.json lists no frames, so nothing was rendered or compared: a change of the look would go unnoticed.\n'
         '  When the user has approved an act:  python3 src/engine/tools/golden.py propose <act id>   (it says how to go on)\n'
         '  No approved act yet: go on without, and tell the user that the look is not guarded yet.')

def remotion():
    """this project's own Remotion. Not npx: without a local install npx takes one from a parent folder, and that fails with 'Version mismatch'"""
    p = os.path.abspath(os.path.join('node_modules', '.bin', 'remotion.cmd' if os.name == 'nt' else 'remotion'))
    if not os.path.exists(p): sys.exit(f'{p} is missing: run npm install in the project root, and start this from there')
    return p

def frames():
    return json.load(open(LIST))['frames']

def name(f):
    return f"{f['video']}_{f['frame']}.png"

def load(p):
    """the frame as raw RGB at 320 px wide (both frames of a pair share the aspect, so the arrays line up)"""
    if not os.path.exists(p): return np.zeros(0, np.uint8)
    r = subprocess.run([FFMPEG, '-v', 'error', '-i', p, '-vf', 'scale=320:-2', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True)
    return np.frombuffer(r.stdout, np.uint8)

def still(f, folder):
    env = {**os.environ, 'REMOTION_LOOK': 'full', 'VIDEO': f['video']}
    subprocess.run([remotion(), 'still', 'src/index.ts', 'Video', f'{folder}/{name(f)}', f"--frame={f['frame']}", '--scale=0.3'], env=env, check=True)

def pick(vid):
    """three frames that say most about the look: the opening, the middle, the reveal (else the last beat), each a second into its beat"""
    d = f'src/videos/{vid}'
    if not os.path.isfile(f'{d}/timeline.ts'): sys.exit(f'there is no act {vid} ({d}/timeline.ts)')
    s = open(f'{d}/timeline.ts', encoding='utf-8').read(); m = re.search(r'SHOT_REAL[^=]*=\s*\{(.*?)\}', s, re.S); B = [(k, float(t)) for k, t in re.findall(r'["\']?(\w+)["\']?\s*:\s*([\d.]+)', m.group(1))] if m else []
    if not B: sys.exit(f'{d}/timeline.ts: no SHOT_REAL to choose from. Name the frames: golden.py propose {vid} 60 420 900')
    sol = open(f'{d}/solids.ts', encoding='utf-8').read() if os.path.isfile(f'{d}/solids.ts') else ''; r = re.search(r'^export const PULSE[^\n]*reveal[\'"]?\s*:\s*[\'"](\w+)', sol, re.M)
    want = [B[0], B[len(B) // 2], next((b for b in B if r and b[0] == r.group(1)), B[-1])]; return sorted({round((t + 1) * 30) for _, t in want})

def propose(vid, given):
    from PIL import Image
    F = [{'video': vid, 'frame': n} for n in (given or pick(vid))]; os.makedirs('out/golden_new', exist_ok=True)
    for f in F: still(f, 'out/golden_new')
    I = [Image.open(f'out/golden_new/{name(f)}').convert('RGB') for f in F]; S = Image.new('RGB', (sum(i.width for i in I), max(i.height for i in I))); x = 0
    for i in I: S.paste(i, (x, 0)); x += i.width
    S.save('out/golden_new/sheet.jpg', quality=92); ids = ' '.join(f"{f['video']}:{f['frame']}" for f in F)
    print(f'NOT approved yet. Show the user out/golden_new/sheet.jpg and ask: "Is this how the videos should look from now on? Later changes are compared with these {len(F)} pictures."\n'
          f'  yes:           python3 src/engine/tools/golden.py approve out/golden_new {ids}\n  other frames:  python3 src/engine/tools/golden.py propose {vid} <frame> <frame> ...')

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    cmd = sys.argv[1]
    if cmd == 'propose' and len(sys.argv) > 2: return propose(sys.argv[2], [int(x) for x in sys.argv[3:]])
    if cmd in ('render', 'jobcmd') and not frames(): print(EMPTY, file=sys.stderr); return
    if cmd == 'render':
        os.makedirs('out/golden', exist_ok=True)
        for f in frames(): still(f, 'out/golden')
        print(f'rendered {len(frames())} golden frames'); return
    if cmd == 'jobcmd':
        out = ['@echo off', 'set REMOTION_LOOK=full', 'if not exist out\\golden mkdir out\\golden']
        for f in frames():
            out += [f"set VIDEO={f['video']}", f"call node_modules\\.bin\\remotion.cmd still src/index.ts Video out/golden/{name(f)} --frame={f['frame']} --scale=0.3"]
        sys.stdout.write('\r\n'.join(out) + '\r\n'); return
    if cmd == 'compare':
        # the approved PNGs in the reference folder are the list: it works on a render host that has no golden_frames.json
        new, ref = sys.argv[2], sys.argv[3]; bad = 0
        refs = sorted(n for n in (os.listdir(ref) if os.path.isdir(ref) else []) if n.endswith('.png') and not n.startswith('.'))
        if not refs: print(EMPTY if not frames() else f'GOLDEN: no reference PNGs in {ref}, nothing was compared: golden.py approve is missing', file=sys.stderr); sys.exit(2)
        for n in refs:
            a, b = load(os.path.join(new, n)), load(os.path.join(ref, n))
            if a.size == 0 or a.size != b.size:
                print(f'GOLDEN FAIL {n}: missing or size differs'); bad += 1; continue
            d = float(np.abs(a.astype(np.int16) - b.astype(np.int16)).mean())
            ok = d <= THR; bad += 0 if ok else 1
            print(f"{'ok  ' if ok else 'FAIL'} {n:40s} diff {d:.2f} (max {THR})")
        print(f"GOLDEN: {'PASS' if not bad else 'FAIL'}  frames={len(refs)} failed={bad}"); sys.exit(1 if bad else 0)
    if cmd == 'approve':   # with <act>:<frame> only these, added to the list; without, every listed frame anew
        src, old = sys.argv[2], frames(); new = [{'video': a.rsplit(':', 1)[0], 'frame': int(a.rsplit(':', 1)[1])} for a in sys.argv[3:]] or old
        if not new: sys.exit(EMPTY)
        gone = [name(f) for f in new if not os.path.exists(os.path.join(src, name(f)))]
        if gone: sys.exit(f'not in {src}: {", ".join(gone)}. Nothing was approved')
        dst = os.path.join(os.path.dirname(LIST), 'golden_frames'); os.makedirs(dst, exist_ok=True); json.dump({'frames': old + [f for f in new if f not in old]}, open(LIST, 'w'), indent=1)
        for f in new: shutil.copy(os.path.join(src, name(f)), os.path.join(dst, name(f)))
        print(f'golden frames approved: {len(new)} -> {dst}')

if __name__ == '__main__':
    main()
