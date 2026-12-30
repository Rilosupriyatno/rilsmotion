#!/usr/bin/env python3
"""GOLDEN frames: approved frames of your approved videos, kept in references/golden_frames/ (PNG, scale 0.3). After any engine, kit,
cast or style change, re-render the same frames ON THE SAME MACHINE and compare: a frame whose mean pixel difference exceeds THR fails.
The list ships EMPTY. When you like a finished act, add its frames to references/golden_frames.json:
  {"frames": [{"video": "<act id>", "frame": 120}, ...]}

  python3 src/engine/tools/golden.py render                     # renders every listed frame to out/golden/
  python3 src/engine/tools/golden.py approve out/golden         # ONLY with the user's OK: these become the reference
  python3 src/engine/tools/golden.py compare out/golden references/golden_frames
  python3 src/engine/tools/golden.py jobcmd > job.cmd           # the same render as a Windows batch file, for a remote render host
Needs numpy and ffmpeg (set FFMPEG=<full path> where the bare name does not work).
"""
import json, os, shutil, subprocess, sys
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')   # full path to ffmpeg when the bare name is not usable (e.g. a Windows render host)
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
LIST = os.path.join(HERE, '..', '..', '..', 'references', 'golden_frames.json')
THR = 1.0   # mean |difference| per channel (0..255); same-code re-renders measured 0.07-0.29 on (~3x headroom)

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

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    cmd = sys.argv[1]
    if cmd == 'render':
        os.makedirs('out/golden', exist_ok=True)
        for f in frames():
            env = {**os.environ, 'REMOTION_LOOK': 'full', 'VIDEO': f['video']}
            subprocess.run([remotion(), 'still', 'src/index.ts', 'Video', f'out/golden/{name(f)}', f"--frame={f['frame']}", '--scale=0.3'], env=env, check=True)
        print(f'rendered {len(frames())} golden frames'); return
    if cmd == 'jobcmd':
        out = ['@echo off', 'set REMOTION_LOOK=full', 'if not exist out\\golden mkdir out\\golden']
        for f in frames():
            out += [f"set VIDEO={f['video']}", f"call node_modules\\.bin\\remotion.cmd still src/index.ts Video out/golden/{name(f)} --frame={f['frame']} --scale=0.3"]
        sys.stdout.write('\r\n'.join(out) + '\r\n'); return
    if cmd == 'compare':
        # the approved PNGs in the reference folder are the list: it works on a render host that has no golden_frames.json
        new, ref = sys.argv[2], sys.argv[3]; bad = 0
        refs = sorted(n for n in os.listdir(ref) if n.endswith('.png') and not n.startswith('.'))
        if not refs: sys.exit(f'GOLDEN: no reference PNGs in {ref}')
        for n in refs:
            a, b = load(os.path.join(new, n)), load(os.path.join(ref, n))
            if a.size == 0 or a.size != b.size:
                print(f'GOLDEN FAIL {n}: missing or size differs'); bad += 1; continue
            d = float(np.abs(a.astype(np.int16) - b.astype(np.int16)).mean())
            ok = d <= THR; bad += 0 if ok else 1
            print(f"{'ok  ' if ok else 'FAIL'} {n:40s} diff {d:.2f} (max {THR})")
        print(f"GOLDEN: {'PASS' if not bad else 'FAIL'}  frames={len(refs)} failed={bad}"); sys.exit(1 if bad else 0)
    if cmd == 'approve':
        src = sys.argv[2]; dst = os.path.join(os.path.dirname(LIST), 'golden_frames'); os.makedirs(dst, exist_ok=True)
        for f in frames(): shutil.copy(os.path.join(src, name(f)), os.path.join(dst, name(f)))
        print(f'golden frames approved: {len(frames())} -> {dst}')

if __name__ == '__main__':
    main()
