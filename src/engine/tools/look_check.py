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
import json, subprocess, sys, os
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')   # full path to ffmpeg when the bare name is not usable (e.g. a Windows render host)
import numpy as np
from episode import probe

W, H = 320, 180

def portrait(path):
    # 9:16 Shorts are measured as 180x320
    r = subprocess.run([probe(), '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path], capture_output=True, text=True)
    try: w, h = map(int, r.stdout.strip().split(',')[:2]); return h > w
    except ValueError: return False

def frames(path):
    still = path.lower().endswith(('.png', '.jpg'))   # a still is one frame: no fps resampling
    w, h = (H, W) if portrait(path) else (W, H)
    p = subprocess.Popen([FFMPEG, '-v', 'error', '-i', path, '-vf', ('' if still else 'fps=1,') + f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).astype(np.float32).reshape(h, w, 3)

def flat_blocks(y, step=8):
    """32x32 windows without detail, slid by 8 px. (A fixed grid has only 50 blocks in a portrait frame: one block = 2 %, so the same picture
    passed at 4 % and failed at 6 % by a hair. The reference numbers keep their meaning: same window, same threshold, finer count.)"""
    h, w = y.shape; r, c = np.arange(0, h - 31, step), np.arange(0, w - 31, step)
    def total(a):
        t = np.pad(a.astype(np.float64).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
        return t[np.ix_(r + 32, c + 32)] - t[np.ix_(r, c + 32)] - t[np.ix_(r + 32, c)] + t[np.ix_(r, c)]
    return total(y.astype(np.float64) ** 2) / 1024 - (total(y) / 1024) ** 2 < 16

def metrics(img):
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    y = 0.299 * r + 0.587 * g + 0.114 * b
    rg, yb = r - g, 0.5 * (r + g) - b
    colour = np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2)
    gx, gy = np.abs(np.diff(y, axis=1))[:-1, :], np.abs(np.diff(y, axis=0))[:, :-1]
    detail = float(((gx + gy) > 24).mean())
    return float(y.std()), float(colour), detail, float(flat_blocks(y).mean())

def measure(path, diag=None):
    paths = path if isinstance(path, list) else [path]   # several stills (png) pool into one sample
    m = []
    for q in paths:
        for f in frames(q):
            m.append(metrics(f))
            if diag is not None:   # where the flat blocks sit: rows of blocks, and brightness of the frame
                fb = flat_blocks(0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2])
                diag.append((fb.mean(axis=1), float(f.mean())))
    if not m: print(f'LOOK: FAIL  no frames decoded from {path}'); sys.exit(1)
    a = np.array(m)
    return {'contrast': float(np.median(a[:, 0])), 'colour': float(np.median(a[:, 1])), 'detail': float(np.median(a[:, 2])), 'flat': float(np.median(a[:, 3])), 'frames': len(m)}

def explain_flat(diag, limit):
    """Says where the flat area is before anyone guesses why: screen band, the seconds over the limit, and whether those
    seconds are dark (an effect dim or night) or normal (an untextured floor, wall or sky that a texture fixes)."""
    rows = np.array([d[0] for d in diag]); luma = np.array([d[1] for d in diag]); flat = rows.mean(axis=1)
    bands = np.array_split(rows, 3, axis=1); names = ('top', 'middle', 'bottom')
    share = [b.mean() for b in bands]; tot = sum(share) or 1
    print('LOOK flat by screen band:', ' '.join(f'{n} {s / tot:.0%}' for n, s in zip(names, share)), f'-> mostly the {names[int(np.argmax(share))]} third')
    over = np.where(flat > limit)[0]
    if not len(over): return
    dark = luma[over] < 0.75 * np.median(luma)
    print(f'LOOK flat over the limit in {len(over)} of {len(flat)} s; {dark.sum()} of them dark (dimmed / night), {len(over) - dark.sum()} at normal brightness')
    worst = over[np.argsort(-flat[over])][:8]
    print('LOOK worst seconds:', ' '.join(f'{s}s {flat[s]:.0%}{" dark" if luma[s] < 0.75 * np.median(luma) else ""}' for s in sorted(worst)))
    if dark.sum() < len(over) / 2: print('LOOK hint: most flat seconds are at normal brightness, so it is a surface (floor, wall, sky) without texture, not the dim: texture the set in that band')
    else: print('LOOK hint: most flat seconds are dark: shorten or soften the dim / night (lower k, shorter f0-f1), or give the dark set texture that survives it')

def main():
    if sys.argv[1] == '--ref':
        r = measure(sys.argv[2]); json.dump(r, open(sys.argv[3], 'w'), indent=1); print('reference', r); return
    diag = []
    v, ref = measure(sys.argv[1:-1] if len(sys.argv) > 3 else sys.argv[1], diag), json.load(open(sys.argv[-1]))
    bad = []
    for k in ('contrast', 'colour', 'detail'):
        if v[k] < 0.85 * ref[k]: bad.append(f'{k} {v[k]:.3g} < 85 % of the reference {ref[k]:.3g}')
    if v['flat'] > 1.15 * ref['flat'] + 0.02: bad.append(f'flat area {v["flat"]:.1%} > limit {1.15 * ref["flat"] + 0.02:.1%} (reference {ref["flat"]:.1%})')
    print(' '.join(f'{k}={v[k]:.3g}' for k in ('contrast', 'colour', 'detail', 'flat')), '| ref', ' '.join(f'{k}={ref[k]:.3g}' for k in ('contrast', 'colour', 'detail', 'flat')))
    for b in bad: print('LOOK', b)
    if v['flat'] > 1.15 * ref['flat'] + 0.02: explain_flat(diag, 1.15 * ref['flat'] + 0.02)
    print(f"LOOK: {'PASS' if not bad else 'FAIL'}")
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
