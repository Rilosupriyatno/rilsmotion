#!/usr/bin/env python3
"""Render-side FLICKER check: finds z-fighting / shimmer in a rendered mp4.

A pixel z-fights when its brightness flips direction >= 4 times over 6 consecutive frames, each step > THR (the GPU
picking a different winner frame after frame). A moving limb or a camera move changes a pixel once or twice, not
back-and-forth four times. A frame is flagged when flipped pixels
form a patch (> MIN_AREA of the frame) and the frame is not a cut (overall change below CUT). Prints the flagged spans;
exit 1 if a span lasts >= 6 frames, or >= 3 frames over >= 1.5 % of the frame.

That test wants a flip on almost every frame and a calm picture. Real z-fighting is irregular and changes with every camera step, so a second
test (zfight) looks at 12 frames at a time, camera moving or not: a compact patch whose pixels hold only two colours and switch between them
>= 3 times (a tumbling body shows many), with a pattern that is found nowhere near in the frame before or after (a waving arm is), or with both
colours there all the time. FAIL when that lasts 5 windows in a row (24 frames).
  python3 src/engine/tools/flicker.py out/<id>_full_hd.mp4 [--every 1]
"""
import subprocess, sys, os
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')   # full path to ffmpeg when the bare name is not usable (e.g. a Windows render host)
import numpy as np

W, H, THR, MIN_AREA, CUT = 180, 320, 18, 0.004, 6.0   # CUT: mean change per frame above this = a cut or a camera move (textured pans fake flips)

def frames(path):
    p = subprocess.Popen([FFMPEG, '-v', 'error', '-i', path, '-vf', f'scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H},format=rgb24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    n = W * H * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).astype(np.int16).reshape(H, W, 3)

def moved(buf, patch, R=14, P=3, most=150):
    """Share of the flagged pixels that are MOTION, not flicker. A thing that tumbles or flies fast also turns pixels light-dark-light, but
    (1) its picture (a 7x7 patch) is found again a few pixels away in the frame before or after, in all four inner frames, and
    (2) the pixel does not come back to the same value every second frame. Flicker does: two surfaces, two values, on the spot."""
    ys, xs = np.nonzero(patch)
    if len(ys) > most: pick = np.linspace(0, len(ys) - 1, most).astype(int); ys, xs = ys[pick], xs[pick]
    o = np.arange(-P, P + 1); pad = [np.pad(b, R + P, mode='edge').astype(np.float32) for b in buf]; ys, xs = ys + R + P, xs + R + P
    cut = lambda f, dy, dx: f[(ys + dy)[:, None, None] + o[:, None], (xs + dx)[:, None, None] + o]
    ok = np.ones(len(ys), bool)
    for j in range(1, 5):
        here = cut(pad[j], 0, 0); still = np.full(len(ys), 1e9, np.float32); best = still.copy()
        for g in (pad[j - 1], pad[j + 1]):
            still = np.minimum(still, np.abs(here - cut(g, 0, 0)).mean((1, 2)))
            for dy in range(-R, R + 1):
                for dx in range(-R, R + 1): best = np.minimum(best, np.abs(here - cut(g, dy, dx)).mean((1, 2)))
        ok &= (best < 0.35 * still) | (best < 6)
    w = np.array([f[ys, xs] for f in pad]); back = np.median(np.abs(w[2:] - w[:-2]), 0) < 0.1 * np.abs(np.diff(w, axis=0)).mean(0)
    return (ok & ~back).mean()

N, HOP, BOX, MINPX, HOPS = 12, 3, 16, 24, 5   # z-fight: window and step (frames), patch box and flagged px in it (24 = 0.04 % of the frame), windows in a row that make a FAIL (24 frames)

def nb3(m):
    k = m.astype(np.int16)
    return m & (sum(np.roll(np.roll(k, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) >= 4)

def two_values(v):
    """v (N, n, 3): pixels that hold only TWO colours over the window (one stray frame allowed) and switch between them >= 3 times."""
    a = v[N // 2]; da = np.abs(v - a).max(2); b = v[da.argmax(0), np.arange(v.shape[1])]; db = np.abs(v - b).max(2)
    gap = np.abs(a - b).max(1); tol = np.maximum(0.2 * gap, 8); lab = np.where(da < tol, 0, np.where(db < tol, 1, -1))
    sw = np.zeros(v.shape[1], int); last = lab[0]
    for l in lab[1:]: sw += (l >= 0) & (last >= 0) & (l != last); last = np.where(l >= 0, l, last)
    return (gap > 24) & ((lab < 0).sum(0) <= 1) & (sw >= 3)

def orphans(win, ys, xs, R=12, P=2):
    """Share of the pixels whose picture (5x5 patch), in some frame of the window, is nowhere near in the frame before NOR in the frame after.
    Whatever moves, or is covered / uncovered, is found in one of the two; a z-fight pattern is new every frame."""
    q, K = R + P, 2 * P + 1; o = np.arange(2 * q + 1); hit = np.zeros(len(ys), bool); near = range(R - 2, R + 3)
    v = np.stack(win)[:, ys, xs]; lim = np.maximum(0.1 * np.abs(v - v[N // 2]).max((0, 2)), 4)   # a match = within a tenth of the two colours' contrast
    cut = [np.pad(f, ((q, q), (q, q), (0, 0)), mode='edge')[ys[:, None, None] + o[:, None], xs[:, None, None] + o].astype(np.float32) for f in win]
    for j in range(1, N - 1):
        c = cut[j][:, q, q]; go = np.nonzero(~hit & (np.abs(c - cut[j - 1][:, q, q]).max(1) > THR) & (np.abs(c - cut[j + 1][:, q, q]).max(1) > THR))[0]
        if not len(go): continue
        for ss in (near, range(2 * R + 1)):   # a near search first: it settles most pixels
            here = cut[j][go][:, R:R + K, R:R + K]; best = np.full(len(go), 1e9, np.float32)
            for g in (cut[j - 1][go], cut[j + 1][go]):
                for y in ss:
                    for x in ss: best = np.minimum(best, np.abs(here - g[:, y:y + K, x:x + K]).mean((1, 2, 3)))
            go = go[best > lim[go]]
            if not len(go): break
        hit[go] = True
    return hit.mean()

def pattern(px, ys, xs):
    """px (N, n, 3) = the patch as two flat colours. -> (share of the rarer colour, mean over the frames; ragged: in some frame the border between
    the colours crosses >= 4 rows / columns twice or more: stripes, tiles. The edge of a body passing by crosses each one once)."""
    n = px.shape[1]; a = px[N // 2]; b = px[np.abs(px - a).max(2).argmax(0), np.arange(n)]
    flat = px.reshape(-1, 3).astype(np.float32); c0, c1 = a[n // 2], b[n // 2]
    for _ in range(6):
        one = np.abs(flat - c0).sum(1) <= np.abs(flat - c1).sum(1)
        if one.all() or not one.any(): return 0.0, False
        c0, c1 = flat[one].mean(0), flat[~one].mean(0)
    one = one.reshape(N, n); g = np.full((N, BOX, BOX), -1); g[:, ys, xs] = one; share = one.mean(1)
    edge = lambda u, v: (u >= 0) & (v >= 0) & (u != v)
    cross = (edge(g[:, :, 1:], g[:, :, :-1]).sum(2) >= 2).sum(1) + (edge(g[:, 1:], g[:, :-1]).sum(1) >= 2).sum(1)
    return np.minimum(share, 1 - share).mean(), cross.max() >= 4

def zfight(win):
    """The densest two-colour patch in a window of N colour frames: (area, y, x, busy, ragged, new, mixed), or None."""
    v = np.stack(win); cand = (np.abs(np.diff(v, axis=0)).max(3) > THR).sum(0) >= 3; ys, xs = np.nonzero(cand)
    if len(ys) < MINPX: return None
    m = np.zeros((H, W), bool); m[ys, xs] = two_values(v[:, ys, xs]); m = nb3(m)
    c = np.pad(m.astype(np.int32), ((1, 0), (1, 0))).cumsum(0).cumsum(1); b = c[BOX:, BOX:] - c[:-BOX, BOX:] - c[BOX:, :-BOX] + c[:-BOX, :-BOX]
    y, x = divmod(int(b.argmax()), b.shape[1]); n = b[y, x]
    if n < MINPX: return None
    ys, xs = np.nonzero(m[y:y + BOX, x:x + BOX]); mix, ragged = pattern(v[:, ys + y, xs + x], ys, xs)
    pick = np.linspace(0, n - 1, min(n, 60)).astype(int)
    new = n * orphans(win, ys[pick] + y, xs[pick] + x) >= MINPX
    mixed = mix >= 0.25 and n >= 0.7 * cand[y:y + BOX, x:x + BOX].sum()
    return (m.mean(), (y + BOX / 2) / H, (x + BOX / 2) / W, cand.mean(), ragged, new, mixed) if new or mixed else None

def zruns(seen):
    """Runs of >= HOPS windows in a row that z-fight. seen: [(first frame, zfight(...))]."""
    out = []
    for kind in (5, 6):
        runs = []
        for t, z in seen:
            if not z[kind]: continue
            if runs and t - runs[-1][-1][0] <= HOP: runs[-1].append((t, *z))
            else: runs.append([(t, *z)])
        for r in runs:
            if len(r) < HOPS: continue
            # half the picture in motion = a big body tumbling: two colours per pixel by chance, so there the pattern must be ragged too
            if kind == 5 and np.median([z[4] for z in r]) > 0.45 and np.mean([z[5] for z in r]) < 0.35: continue
            if not any(r[0][0] <= q[-1][0] and q[0][0] <= r[-1][0] for q in out): out.append(r)
    return out

def main():
    path = sys.argv[1]
    hits, buf = [], []
    win, seen = [], []
    for i, rgb in enumerate(frames(path)):
        win.append(rgb); win = win[-N:]
        if len(win) == N and (i + 1 - N) % HOP == 0:
            z = zfight(win)
            if z: seen.append((i + 1 - N, z))
        f = (rgb @ np.array([77, 150, 29]) >> 8).astype(np.int16)
        buf.append(f); buf = buf[-6:]
        if len(buf) < 6: continue
        d = [buf[j + 1] - buf[j] for j in range(5)]
        if max(np.abs(x).mean() for x in d) >= CUT: continue          # a cut inside the window
        flips = sum((((d[j] > THR) & (d[j + 1] < -THR)) | ((d[j] < -THR) & (d[j + 1] > THR))).astype(np.int8) for j in range(4))
        flip = flips >= 4 - 1                                            # 3 direction changes = 4 alternating steps
        k = flip.astype(np.int8)
        nb = sum(np.roll(np.roll(k, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) - k
        patch = flip & (nb >= 3)
        area = patch.mean()
        if area > MIN_AREA: area *= 1 - moved(buf, patch)
        if area > MIN_AREA:
            ys, xs = np.nonzero(patch)
            hits.append((i - 3, area, int(ys.mean()) / H, int(xs.mean()) / W))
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
    zf = zruns(seen)
    for r in zf:
        a, b = r[0][0], r[-1][0] + N - 1; top = max(r, key=lambda x: x[1])
        print(f"Z-FIGHT f{a}-{b} ({a / 30:.1f}-{b / 30:.1f} s)  area {top[1] * 100:.1f} %  at y {top[2]:.2f} x {top[3]:.2f}: two surfaces in one plane; keep 2 cm between them, or delete the hidden one")
    bad += zf
    print(f"RENDER FLICKER: {'PASS' if not bad else 'FAIL'}  spans={len(bad)}")
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
