#!/usr/bin/env python3
"""Render-side FLICKER check: finds z-fighting / shimmer in a rendered mp4.

A pixel z-fights when its brightness flips direction >= 4 times over 6 consecutive frames, each step > THR (the GPU
picking a different winner frame after frame). A moving limb or a camera move changes a pixel once or twice, not
back-and-forth four times. A frame is flagged when flipped pixels
form a patch (> MIN_AREA of the frame) and the frame is not a cut (overall change below CUT). Prints the flagged spans;
exit 1 if a span lasts >= 6 frames, or >= 3 frames over >= 1.5 % of the frame.
  python3 src/engine/tools/flicker.py out/<id>_full_hd.mp4 [--every 1]
"""
import subprocess, sys
import numpy as np

W, H, THR, MIN_AREA, CUT = 180, 320, 18, 0.004, 6.0   # CUT: mean change per frame above this = a cut or a camera move (textured pans fake flips)

def frames(path):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H},format=gray', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    n = W * H
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).astype(np.int16).reshape(H, W)

def main():
    path = sys.argv[1]
    hits, buf = [], []
    for i, f in enumerate(frames(path)):
        buf.append(f); buf = buf[-6:]
        if len(buf) < 6: continue
        d = [buf[j + 1] - buf[j] for j in range(5)]
        if max(np.abs(x).mean() for x in d) >= CUT: continue          # a cut inside the window
        flips = sum((((d[j] > THR) & (d[j + 1] < -THR)) | ((d[j] < -THR) & (d[j + 1] > THR))).astype(np.int8) for j in range(4))
        flip = flips >= 4 - 1                                            # 3 direction changes = 4 alternating steps
        k = flip.astype(np.int8)
        nb = sum(np.roll(np.roll(k, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) - k
        patch = flip & (nb >= 3)
        if patch.mean() > MIN_AREA:
            ys, xs = np.nonzero(patch)
            hits.append((i - 3, patch.mean(), int(ys.mean()) / H, int(xs.mean()) / W))
    if len(buf) < 6:   # nothing (or almost nothing) decoded: a missing or broken file must never pass
        print(f'RENDER FLICKER: FAIL  no frames decoded from {path}'); sys.exit(1)
    spans, cur = [], []
    for h in hits:
        if cur and h[0] - cur[-1][0] > 2: spans.append(cur); cur = []
        cur.append(h)
    if cur: spans.append(cur)
    # a talking mouth / a blink flips a small patch for 2-3 frames; z-fighting lasts
    isbad = lambda s: len(s) >= 6 or (len(s) >= 3 and max(x[1] for x in s) >= 0.015)
    bad = [s for s in spans if isbad(s)]
    for s in spans:
        a, b = s[0][0], s[-1][0]
        print(f"{'FLICKER' if isbad(s) else 'flick  '} f{a}-{b} ({a / 30:.1f}-{b / 30:.1f} s)  {len(s)} frames  area {max(x[1] for x in s) * 100:.1f} %  at y {s[0][2]:.2f} x {s[0][3]:.2f}")
    print(f"RENDER FLICKER: {'PASS' if not bad else 'FAIL'}  spans={len(bad)}")
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
