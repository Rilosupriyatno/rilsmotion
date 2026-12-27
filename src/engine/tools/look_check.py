#!/usr/bin/env python3
"""Render-side LOOK gate.

Measures a rendered video at 1 frame per second against your reference numbers (src/style/look_ref.json: the shipped values come from an approved long video; replace them once you have your own):
  contrast   std of luminance (lighting with real lights and shadows, not flat fill)
  colour     Hasler-Suesstrunk colourfulness
  detail     share of pixels on an edge (dressing, texture, painted backdrops)
  flat       share of 32x32 blocks with almost no variation (empty walls / floors)
A video passes when its medians reach >= 85 % of the reference (contrast, colour, detail) and its flat share is <= 115 %
of the reference's.
  python3 src/engine/tools/look_check.py --ref "<your best video.mp4>" ref.json      # once: write the reference numbers
  python3 src/engine/tools/look_check.py <video.mp4 | still.png ...> ref.json  # check a render (or a set of stills)
"""
import json, subprocess, sys
import numpy as np

W, H = 320, 180

def portrait(path):
    # 9:16 Shorts are measured as 180x320
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path], capture_output=True, text=True)
    try: w, h = map(int, r.stdout.strip().split(',')[:2]); return h > w
    except ValueError: return False

def frames(path):
    still = path.lower().endswith(('.png', '.jpg'))   # a still is one frame: no fps resampling
    w, h = (H, W) if portrait(path) else (W, H)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', path, '-vf', ('' if still else 'fps=1,') + f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).astype(np.float32).reshape(h, w, 3)

def metrics(img):
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    y = 0.299 * r + 0.587 * g + 0.114 * b
    rg, yb = r - g, 0.5 * (r + g) - b
    colour = np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2)
    gx, gy = np.abs(np.diff(y, axis=1))[:-1, :], np.abs(np.diff(y, axis=0))[:, :-1]
    detail = float(((gx + gy) > 24).mean())
    h, w = y.shape
    blocks = y[:h // 32 * 32, :w // 32 * 32].reshape(h // 32, 32, w // 32, 32).std(axis=(1, 3))
    return float(y.std()), float(colour), detail, float((blocks < 4).mean())

def measure(path):
    paths = path if isinstance(path, list) else [path]   # several stills (png) pool into one sample
    m = [metrics(f) for q in paths for f in frames(q)]
    if not m: print(f'LOOK: FAIL  no frames decoded from {path}'); sys.exit(1)
    a = np.array(m)
    return {'contrast': float(np.median(a[:, 0])), 'colour': float(np.median(a[:, 1])), 'detail': float(np.median(a[:, 2])), 'flat': float(np.median(a[:, 3])), 'frames': len(m)}

def main():
    if sys.argv[1] == '--ref':
        r = measure(sys.argv[2]); json.dump(r, open(sys.argv[3], 'w'), indent=1); print('reference', r); return
    v, ref = measure(sys.argv[1:-1] if len(sys.argv) > 3 else sys.argv[1]), json.load(open(sys.argv[-1]))
    bad = []
    for k in ('contrast', 'colour', 'detail'):
        if v[k] < 0.85 * ref[k]: bad.append(f'{k} {v[k]:.3g} < 85 % of the reference {ref[k]:.3g}')
    if v['flat'] > 1.15 * ref['flat'] + 0.02: bad.append(f'flat area {v["flat"]:.0%} > reference {ref["flat"]:.0%}')
    print(' '.join(f'{k}={v[k]:.3g}' for k in ('contrast', 'colour', 'detail', 'flat')), '| ref', ' '.join(f'{k}={ref[k]:.3g}' for k in ('contrast', 'colour', 'detail', 'flat')))
    for b in bad: print('LOOK', b)
    print(f"LOOK: {'PASS' if not bad else 'FAIL'}")
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
