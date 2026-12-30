#!/usr/bin/env python3
"""ENGINE tool: score + SFX for one act, written in code and timed to the narration words.

  python3 sound.py <video id> <outdir>        e.g.  python3 sound.py demo_short out/demo_sound
  python3 sound.py --list [word]              every sound there is: the built-in kinds and the library, with what each one is
  python3 sound.py --sfx-lib [--force]        build the whole library now

Reads src/videos/<id>/timeline.ts (shots and word times) and src/videos/<id>/sound.json, then writes:
  <outdir>_music.wav   the score: every shot is a whole number of bars, so each cut lands on a downbeat
  <outdir>_sfx.wav     the effects, each one on its word
  <outdir>_power.wav   the sounds of auras and power moves, when "power" is on
  <outdir>_hits.wav    the blows: whoosh and contact, when "hits" is on
  <outdir>_mix.wav     voice + music (ducked under the words) + sfx, -14 LUFS: what the act will sound like

sound.json:
  {"key": "D",                                  tonic (minor moods use the minor, "win" the major)
   "bpm": 112,                                  target tempo; each shot flexes it to fit whole bars
   "mood": {"<shot>": "calm|mystery|tense|chaos|reveal|win|silent", ...},
   "breaks": [["<shot>", "<word>", k]],         music drops out for the bar before this word and returns on it
   "sfx": [["<shot>", "<word>", k, "<kind>", gain_db, offset_s], ...],
   "power": true}                               auras, beams, blows ... sound by themselves, on the frames of their effect cues (engine/lab/sound/README.md).
                                                false = silent on purpose; {"db": -3, "off": ["seal"], "swap": {"dash": "file:swishsoft"}} = tuned; left out = off
   "hits": true  (next to "power", same values)  every blow sounds by itself: a whoosh that ends in the contact, and layers of thud and crack on the frame the fist lands, heavier the harder it is
SFX kinds: see SFX below, or 'file:<name>' = public/sfx/<name>.wav from the sound library (sfx_lib.json). The files are not in git:
an act's own sounds are built when it is mixed, `sound.py --sfx-lib` makes all that is missing or outdated (both need the program `earshot`; --force = all of them). Everything is deterministic numpy synthesis (no samples, no network).
The agent cannot listen: it checks loudness and spectrograms, and the user judges by ear.
"""
import json, re, shutil, sys, os, subprocess, wave
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')   # full path to ffmpeg when the bare name is not usable (e.g. a Windows render host)
import numpy as np

SR = 48000
CODE = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
rng = np.random.default_rng(11)
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())

# ---------------- dsp helpers ----------------
def band(x, lo=0.0, hi=None):
    """brick-ish band filter in the frequency domain (fine for one-shot sounds and long noise beds)"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = (f >= lo) & (f <= (hi or SR))
    edge = 1 / (1 + np.exp(-(f - lo) / 30)) if lo else 1
    X = X * m * edge; return np.fft.irfft(X, len(x))
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def fadeio(x, a=0.01, r=0.05):
    n = len(x); t = np.arange(n) / SR; return x * np.minimum(1, t / a) * np.minimum(1, (n / SR - t) / r).clip(0, 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def osc(freqs, kind='sin'):
    ph = np.cumsum(freqs) / SR
    if kind == 'saw': return 2 * (ph % 1) - 1
    if kind == 'sq': return np.sign(np.sin(2 * np.pi * ph))
    return np.sin(2 * np.pi * ph)
N_ = lambda d: int(SR * d)

# ---------------- instruments ----------------
def pluck_bass(m, d):
    n = N_(d); t = np.arange(n) / SR; f = hz(m)
    return (np.sin(2*np.pi*f*t) + .35*np.sin(4*np.pi*f*t) + .12*np.sin(6*np.pi*f*t)) * env(n, .004, .22)
def tuba(m, d):
    n = N_(d); f = np.full(n, hz(m)); x = band(osc(f, 'saw'), 0, 700) * env(n, .02, d * .5)
    return x * 1.4
def vibe(m, d=1.2):
    n = N_(d); t = np.arange(n) / SR; f = hz(m)
    return (np.sin(2*np.pi*f*t) + .25*np.sin(2*np.pi*4*f*t)*np.exp(-t/.05)) * env(n, .002, .45) * (1 + .25*np.sin(2*np.pi*5.5*t))
def pizz(m, d=.3):
    n = N_(d); t = np.arange(n) / SR; f = hz(m)
    return (np.sin(2*np.pi*f*t) + .5*np.sin(4*np.pi*f*t) + .25*np.sin(6*np.pi*f*t)) * env(n, .002, .07)
def brush(d=.18, k=1.0): n = N_(d); return band(rng.standard_normal(n), 1800) * env(n, .01, .06) * k
def hat(d=.06): n = N_(d); return band(rng.standard_normal(n), 6000) * env(n, .001, .02)
def kick():
    n = N_(.25); t = np.arange(n) / SR; f = 55 + 60 * np.exp(-t / .03); return osc(f) * env(n, .002, .09)
def pad(ms, d):
    n = N_(d); t = np.arange(n) / SR
    x = sum(osc(np.full(n, hz(m) * (1 + .003 * k)), 'saw') for m in ms for k in (-1, 1))
    return band(x, 0, 1400) * np.minimum(1, t / .4) * np.minimum(1, (d - t) / .4).clip(0, 1) * .12

# ---------------- SFX ----------------
def s_rumble(d=1.6):
    n = N_(d); t = np.arange(n) / SR; x = band(rng.standard_normal(n), 30, 160) * 6
    wob = .5 + .5 * np.sin(2*np.pi*(3 + 4*t)*t); g = osc(70 + 25*np.sin(2*np.pi*2.3*t)) * (np.sin(2*np.pi*7*t) > .2)
    return fadeio((x * wob + .5 * g), .15, .3)
def s_toot(d=.7, f0=95, bend=-35):
    n = N_(d); t = np.arange(n) / SR; f = f0 + bend * t / d + 6 * np.sin(2*np.pi*22*t)
    return band(osc(f, 'saw'), 0, 900) * env(n, .015, d * .6) * 1.6
def s_chorus():   # five toots, staggered: "seperti paduan suara"
    out = np.zeros(N_(1.6))
    for i in range(5): s = s_toot(.5 + .1 * i, 80 + 23 * i, -30); j = N_(.12 * i); out[j:j + len(s)] += s[:len(out) - j]
    return out * .5
def s_clink(f0=2350):
    n = N_(1.0); t = np.arange(n) / SR
    return sum(np.sin(2*np.pi*f*t)*np.exp(-t/d) for f, d in [(f0, .35), (f0*1.65, .2), (f0*2.26, .12), (f0*2.98, .07)]) * .35
def s_clinks():   # several spoons on glasses
    out = np.zeros(N_(1.7))
    for i in range(6): s = s_clink(2000 + 300 * i); j = N_(.09 * i + .02 * (i % 2)); out[j:j + len(s)] += s[:len(out) - j]
    return out * .5
def s_lock():
    n = N_(.35); t = np.arange(n) / SR
    return band(rng.standard_normal(n) * env(n, .001, .02), 0, 3000) * 1.5 + np.sin(2*np.pi*180*t) * env(n, .001, .05) * .6
def s_whoosh(d=.6, lo=300, hi=3000):
    n = N_(d); t = np.arange(n) / SR; x = band(rng.standard_normal(n), lo, hi); e = np.sin(np.pi * t / d) ** 2
    return x * e * .8
def s_pop():
    n = N_(.12); t = np.arange(n) / SR; return osc(900 - 600 * t / .12) * env(n, .001, .03)
def s_plink(m=88): return pizz(m, .5) * .8
def s_slide(d=.7, up=True):
    n = N_(d); t = np.arange(n) / SR; f = (500 + 900 * (t / d)) if up else (1400 - 900 * (t / d))
    return osc(f) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .08) * .6
def s_sparkle():
    out = np.zeros(N_(1.4))
    for i, m in enumerate([93, 98, 100, 105, 110]): s = vibe(m, .9) * .5; i0 = N_(.07 * i); out[i0:i0 + len(s)] += s[:len(out) - i0]
    return out
def s_applause(d=2.5):
    n = N_(d); out = np.zeros(n)
    for _ in range(int(d * 60)):
        i = rng.integers(0, n - N_(.03)); c = band(rng.standard_normal(N_(.03)), 800, 6000) * env(N_(.03), .001, .006); out[i:i + len(c)] += c
    t = np.arange(n) / SR; return out * np.minimum(1, t / .2) * np.minimum(1, (d - t) / .8).clip(0, 1) * .7
def s_tick(): x = pizz(96, .05) * .3; x[:N_(.04)] += hat(.04) * .9; return x
def s_ticks(n=4, gap=.5):
    out = np.zeros(N_(n * gap + .2))
    for i in range(n): s = s_tick(); out[N_(i*gap):N_(i*gap) + len(s)] += s
    return out
def s_sting(lo=True):   # low brass hit for "sabotase!" / "buktikan!"
    ms = [38, 45, 50, 53] if lo else [62, 65, 69]
    return sum(tuba(m, .9) for m in ms) * .35
def s_snip():
    n = N_(.18); return band(rng.standard_normal(n), 2500, 9000) * env(n, .001, .015) + s_clink(3400)[:n] * .3
def s_creak(d=.9):
    n = N_(d); t = np.arange(n) / SR; f = 180 + 60 * np.sin(2*np.pi*1.3*t); x = osc(f, 'saw') * (np.sin(2*np.pi*31*t) > .6)
    return band(x, 200, 2500) * np.sin(np.pi * t / d) * .5
def s_beads(d=.8):
    n = N_(d); out = np.zeros(n)
    for i in range(14): c = s_clink(3000 + 97*i)[:N_(.08)] * .4; j = N_(i * d / 15); out[j:j + len(c)] += c[:n - j]
    return out
def s_party():   # party popper + kazoo-ish wiggle
    return np.concatenate([s_pop() * 1.5, s_toot(.5, 260, 120) * .5])
def s_crunch(d=.35):
    n = N_(d); out = np.zeros(n)
    for i in range(6): c = band(rng.standard_normal(N_(.03)), 1500, 7000) * env(N_(.03), .001, .01); j = N_(i * .05); out[j:j + len(c)] += c
    return out
def s_stomp(): return kick() * 1.6

SFX = {'rumble': lambda: s_rumble(1.6), 'rumble_long': lambda: s_rumble(2.6), 'rumble_short': lambda: s_rumble(.9),
       'toot': lambda: s_toot(.7, 95, -35), 'toot_small': lambda: s_toot(.35, 150, -40), 'toot_big': lambda: s_toot(1.3, 70, -20),
       'toot_chorus': s_chorus, 'clink': s_clink, 'clinks': s_clinks, 'lock': s_lock, 'whoosh': s_whoosh, 'pop': s_pop,
       'plink': s_plink, 'plink_low': lambda: s_plink(76), 'slide_up': lambda: s_slide(.7, True), 'slide_down': lambda: s_slide(.7, False),
       'sparkle': s_sparkle, 'applause': s_applause, 'tick': s_tick, 'ticks': s_ticks, 'sting': lambda: s_sting(True),
       'sting_hi': lambda: s_sting(False), 'snip': s_snip, 'creak': s_creak, 'beads': s_beads, 'party': s_party, 'crunch': s_crunch,
       'stomp': s_stomp, 'fan': lambda: s_whoosh(1.4, 200, 1500)}

# ---------------- power: auras and power moves, timed by their effect cues (lab/sound/cues.ts) ----------------
def rate(x, k): n = max(1, int(len(x) / k)); return np.interp(np.arange(n) * k, np.arange(len(x)), x)      # faster = higher and shorter
def tile(x, n): return np.tile(x, n // len(x) + 1)[:n]
def fit(x, n): return np.pad(x[:n], (0, max(0, n - len(x))))
def layer(*xs): n = max(len(x) for x in xs); return sum(fit(x, n) for x in xs)
def level(x, db, rms=False): return x / ((np.sqrt((x ** 2).mean()) if rms else np.abs(x).max()) + 1e-9) * 10 ** (db / 20)
def shape(n, a, r): t = np.arange(n) / SR; return np.minimum(1, t / max(a, .01)) * np.minimum(1, (n / SR - t) / max(r, .02)).clip(0, 1)
def drop(f0, f1, d): n = N_(d); t = np.arange(n) / SR; return osc(f1 + (f0 - f1) * np.exp(-t * 9)) * env(n, .003, d * .4)

def p_charge(L, s, lib):   # low rumble + a rush of air that ends exactly with the gathering + a hum that climbs and beats faster and faster; then the breath held
    n = N_(max(.25, L - s.get('still', 0))); u = np.arange(n) / n; air = lib('pw_rise'); air = air[-n:] if len(air) >= n else rate(air, len(air) / n)
    f = 58 * 2 ** (1.6 * u ** 1.6); hum = band(osc(f, 'saw') + .6 * osc(f * 1.5, 'saw'), 0, 1100) * (.65 + .35 * np.sin(2 * np.pi * np.cumsum(5 + 14 * u ** 2) / SR))
    return level((.7 * fit(air, n) / (np.abs(air).max() + 1e-9) + .8 * tile(lib('pw_rumble'), n) * (.25 + .75 * u) + .16 * hum * u ** 1.3) * shape(n, .12, .035), -8)
def p_aura(L, s, lib):   # a steady flame with a body: roar, an engine under it, slow surges
    n = N_(L); t = np.arange(n) / SR; x = 1.0 * band(tile(lib('pw_fire'), n), 70, 3200) / .2 + .5 * tile(lib('pw_hum'), n) + .12 * band(osc(np.full(n, 73.)) + .6 * osc(np.full(n, 110.3)), 0, 400)
    return level(x * (.8 + .2 * np.sin(2 * np.pi * 1.7 * t) * np.sin(2 * np.pi * .43 * t + 1)), -25, True) * shape(n, s['in'], s['out'])
def p_beam(L, s, lib):
    n = N_(L); x = tile(rate(lib('pw_beam'), .6), n) + .5 * tile(lib('pw_fire'), n) + .25 * band(osc(np.full(n, 98.), 'saw'), 0, 700); return level(x, -20, True) * shape(n, s['in'], s['out'])
def p_loop(name, db, lo=0, hi=None):
    def make(L, s, lib): n = N_(L); return level(band(tile(lib(name), n), lo, hi), db, True) * shape(n, s['in'], s['out'])
    return make
def p_hit(db, *parts):   # parts: (library name, gain, rate, seconds or None)
    def make(L, s, lib):
        xs = [];
        for name, g, r, d in parts: x = rate(lib(name), r * (1 + .03 * (s['i'] % 5 - 2) if s['kind'] in ('shot', 'bolt') else 1)); xs.append(g * (x if d is None else x[:N_(d)] * shape(min(len(x), N_(d)), 0, d * .6)))
        return level(layer(*xs), db)
    return make
def p_burst(L, s, lib): return level(layer(.9 * lib('pw_flare'), .9 * lib('pw_thud'), .8 * drop(130, 38, .9)), -5)
def p_seal(L, s, lib): return level(layer(rate(lib('pw_seal'), 1.15 + .05 * s['i']), .7 * rate(lib('pw_tock'), .8 + .06 * s['i'])), -13)   # a flick and a small tock, a little higher with every sign
POWER = {'charge': p_charge, 'gather': p_loop('pw_fire', -30, 70, 1800), 'aura': p_aura, 'beam': p_beam, 'shimmer': p_loop('pw_shimmer', -34), 'burst': p_burst, 'seal': p_seal,
         'boom': p_hit(-4, ('pw_boom', 1, 1, None)), 'shock': p_hit(-9, ('pw_thud', 1, .85, None), ('pw_rush', .5, .9, None)), 'hit': p_hit(-6, ('pw_hit', 1, 1, None)), 'punch': p_hit(-9, ('pw_punch', 1, 1, None)),
         'shot': p_hit(-11, ('pw_shot', 1, .75, None)), 'swing': p_hit(-12, ('pw_swing', 1, 1, None)), 'slash': p_hit(-9, ('pw_slash', 1, .8, None), ('pw_blade', .6, 1, None)),
         'dash': p_hit(-9, ('pw_dash', 1, 1, None), ('pw_gone', .5, 1.2, None)), 'land': p_hit(-14, ('pw_land', 1, 1.1, None)), 'rush': p_hit(-10, ('pw_rush', 1, 1.15, None)),
         'circle': p_hit(-12, ('pw_circle', 1, 1, None)), 'bolt': p_hit(-8, ('pw_bolt', 1, 1.25, 1.4)), 'ice': p_hit(-13, ('pw_ice', 1, 1, None))}
# ---------------- hits: a fist that lands. (sound, samples before the contact): what is heavy in it falls on the contact, whatever swell the recording starts with ----------------
def onset(x):   # the sample where it really hits: the short-time level passes half its peak
    k = N_(.004); e = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, 'same')); return int((e > e.max() * .5).argmax())
def strike(parts, db, drive=1.0):   # parts: (sound, gain, seconds it lasts or None = all of it, seconds late): every one lands together
    xs = [];
    for x, g, d, late in parts: o = onset(x); x = x if d is None else x[:o + N_(d)] * shape(min(len(x), o + N_(d)), 0, d * .7); xs.append((x / (np.abs(x).max() + 1e-9) * g, o - N_(late)))
    lead = max(o for _, o in xs); y = layer(*[np.pad(x, (lead - o, 0)) for x, o in xs]); return level(np.tanh(drive * y / (np.abs(y).max() + 1e-9)), db), lead      # driven a little: thick instead of only loud
def h_whiff(s, lib):   # the fist through the air: loudest just before the contact, cut off by it (against air it runs on)
    k = min(1.3, s['k']); air = s.get('on') == 'air'; x = rate(lib('hit_whoosh' if k < .8 else 'hit_whoosh2'), (1.15 - .3 * k) * (1 + .05 * (s['i'] % 3 - 1))); o = onset(x) + N_(.045); t = (np.arange(len(x)) - o) / SR
    return level(x * (np.exp(-np.maximum(0, t) / (.09 if air else .025))), (-10 if air else -14) + 4 * k), o
def h_impact(s, lib):   # crack on top, body in the middle, weight below; the layers come in with the force
    k = min(1.3, s['k']); j = 1 + .05 * (s['i'] % 3 - 1); on = s.get('on', 'body'); L = lambda n, r=1.0: rate(lib(n), r * j)
    if on == 'air': return strike([(L('hit_slap', .7), .5, .08, 0), (L('hit_drop', 1.1), .8, None, 0)], -17 + 6 * k)      # nothing is hit: the sleeve snaps
    P = [(L('pw_punch', 1.1 - .2 * k), 1, None, 0), (L('hit_slap', .85 - .2 * k), .55, .12, 0), (L('hit_drop', .95), .5, None, 0)]
    if k >= .45: P += [(L('hit_body', 1.05 - .2 * k), .5 + .4 * k, None, .006)]
    if on == 'solid': P += [(L('hit_wall', 1.2 - .3 * k), .35 + .35 * k, None, 0)]
    if k >= .75: P += [(L('pw_hit'), .9, None, .004), (L('pw_thud', .85), .8, None, .01), (drop(120, 36, .5), .7, None, .008)]
    if k >= .75 and on == 'solid': P += [(L('hit_rock'), .6, .7, .03)]      # what breaks comes a moment later
    if s.get('ring'): P += [(L('hit_ring', 1.5), .30 + .2 * k, 1.5, 0), (L('hit_wide', .9), .45 * k, 1.3, .01), (drop(170, 34, .9), .6 * k, None, .01)]      # with an aura on: a deep ring under it
    return strike(P, -11 + 8 * min(1, k), 1.6)
HITS = {'whiff': h_whiff, 'impact': h_impact}
HIT_PARTS = ['hit_whoosh', 'hit_whoosh2', 'hit_slap', 'hit_body', 'hit_drop', 'hit_wall', 'hit_rock', 'hit_ring', 'hit_wide', 'pw_punch', 'pw_hit', 'pw_thud']
def hit_bus(cues, conf, n):
    """(blows at their final level, how far the lasting sounds step back for each of them)"""
    conf = conf if isinstance(conf, dict) else {}; off, swap, gain = conf.get('off', []), conf.get('swap', {}), 10 ** (conf.get('db', 0) / 20); out, give = np.zeros(n), np.ones(n); cache = {}
    for k in [*off, *swap]:
        if k not in HITS: raise SystemExit(f'sound.json: "hits" knows no "{k}" (have: {", ".join(HITS)})')
    def lib(name):
        if name not in cache: x = wav_in(f'{CODE}/public/sfx/{name}.wav'); cache[name] = x / (np.abs(x).max() + 1e-9)
        return cache[name]
    for c in cues:
        if c['kind'] in off: continue
        w = swap.get(c['kind'])
        if w: x = level(lib(w[5:]) if w.startswith('file:') else SFX[w](), -11 + 8 * min(1, c['k'])); lead = onset(x)
        else: x, lead = HITS[c['kind']](c, lib)
        t = N_(c['t0']); i = t - lead; x = x[max(0, -i):]; i = max(0, i); j = min(n, i + len(x))
        if j > i: out[i:j] += x[:j - i] * gain
        if c['kind'] == 'impact' and t < n: m = min(n, t + N_(.6)); give[t:m] = np.minimum(give[t:m], 1 - .55 * min(1, c['k']) * np.exp(-np.arange(m - t) / SR / .14))
    return out, give

LOOPED = ('charge', 'gather', 'aura', 'beam', 'shimmer')
PARTS = {'charge': ['pw_rise', 'pw_rumble'], 'gather': ['pw_fire'], 'aura': ['pw_fire', 'pw_hum'], 'beam': ['pw_beam', 'pw_fire'], 'shimmer': ['pw_shimmer'], 'burst': ['pw_flare', 'pw_thud'], 'seal': ['pw_seal', 'pw_tock'],
         'boom': ['pw_boom'], 'shock': ['pw_thud', 'pw_rush'], 'hit': ['pw_hit'], 'punch': ['pw_punch'], 'shot': ['pw_shot'], 'swing': ['pw_swing'], 'slash': ['pw_slash', 'pw_blade'], 'dash': ['pw_dash', 'pw_gone'], 'land': ['pw_land'],
         'rush': ['pw_rush'], 'circle': ['pw_circle'], 'bolt': ['pw_bolt'], 'ice': ['pw_ice']}

def act_cues(vid, power=True, hits=False):
    """timing, power sounds and blows of the act, read from its own code (tools/power_cues.ts)"""
    tsx = os.path.join(CODE, 'node_modules', '.bin', 'tsx.cmd' if os.name == 'nt' else 'tsx')
    if not os.path.exists(tsx): raise SystemExit(f'{tsx} is missing: run npm install in the project root')
    r = subprocess.run([tsx, '--tsconfig', f'src/videos/{vid}/tsconfig.json', 'src/engine/tools/power_cues.ts'], capture_output=True, text=True, cwd=CODE, env={**os.environ, 'VIDEO': vid, 'POWER': str(int(bool(power))), 'HITS': str(int(bool(hits)))}, encoding='utf-8')
    m = re.search(r'^POWER_CUES (.*)$', r.stdout, re.M)
    if not m: raise SystemExit(f'the effect cues of {vid} could not be read:\n{(r.stderr or r.stdout).strip()[-900:]}')
    return json.loads(m.group(1))

def power_bus(cues, conf, n):
    """(struck sounds, lasting sounds): two tracks at their final level, so nothing here changes the other sounds of the mix"""
    conf = conf if isinstance(conf, dict) else {}; off, swap, gain = conf.get('off', []), conf.get('swap', {}), 10 ** (conf.get('db', 0) / 20); hits, loops = np.zeros(n), np.zeros(n); cache = {}
    for k in [*off, *swap]:
        if k not in POWER: raise SystemExit(f'sound.json: "power" knows no "{k}" (have: {", ".join(POWER)})')
    def lib(name):
        if name not in cache: x = wav_in(f'{CODE}/public/sfx/{name}.wav'); cache[name] = x / (np.abs(x).max() + 1e-9)
        return cache[name]
    for c in cues:
        if c['kind'] in off: continue
        if c['kind'] not in POWER: raise SystemExit(f'effect cue with sound: \'{c["kind"]}\': no such power sound (have: {", ".join(POWER)})')
        w = swap.get(c['kind']); L = c.get('t1', c['t0']) - c['t0']
        if w: x = level(lib(w[5:]) if w.startswith('file:') else SFX[w](), -9); x = tile(x, N_(L)) * shape(N_(L), c['in'], c['out']) if c['kind'] in LOOPED and L > 0 else x
        else: x = POWER[c['kind']](L, c, lib)
        i = N_(c['t0']); j = min(n, i + len(x)); bus = loops if c['kind'] in LOOPED else hits
        if j > i: bus[i:j] += x[:j - i] * c['k'] * gain
    return hits, loops

# ---------------- score ----------------
MOODS = {   # chord roots (semitones above the key tonic) per bar; minor/major; layers
  'calm':    dict(prog=[0, 5, 3, 7], minor=True, bass='walk', drums='brush', top='vibe', pad=False),
  'mystery': dict(prog=[0, 8, 5, 7], minor=True, bass='walk', drums='brush', top='pizz', pad=True),
  'tense':   dict(prog=[0, 1, 0, 7], minor=True, bass='pulse', drums='tick', top=None, pad=True),
  'chaos':   dict(prog=[0, 3, 5, 7], minor=True, bass='eighths', drums='kick', top='tuba', pad=False),
  'reveal':  dict(prog=[0, 5, 8, 7], minor=True, bass='walk', drums='brush', top='arp', pad=True),
  'win':     dict(prog=[0, 5, 7, 0], minor=False, bass='oompah', drums='kick', top='vibe', pad=False),
}
KEYS = {'C': 48, 'D': 50, 'E': 52, 'F': 53, 'G': 43, 'A': 45}
def chord(root, minor): return [root, root + (3 if minor else 4), root + 7]

def score(shots, total, cfg):
    L = np.zeros(N_(total + 3)); tonic = KEYS.get(cfg.get('key', 'D'), 50); target = cfg.get('bpm', 112)
    breaks = cfg.get('_breaks', [])
    def put(sig, t, g):
        i = N_(t); j = min(len(L), i + len(sig))
        if j > i: L[i:j] += sig[:j - i] * g
    for si, (name, t0, t1) in enumerate(shots):
        mood = cfg['mood'].get(name, 'calm')
        if mood == 'silent': continue
        M = MOODS[mood]; dur = t1 - t0; bars = max(1, round(dur / (4 * 60 / target))); beat = dur / (bars * 4)
        for b in range(bars):
            tb = t0 + b * 4 * beat
            if any(tb - 1e-3 <= bk < tb + 4 * beat - 1e-3 for bk in breaks): continue   # the break bar
            root = tonic + M['prog'][b % 4] if b < bars - 1 or bars == 1 else tonic + 7   # last bar walks home to the dominant
            ch = chord(root, M['minor'] and root != tonic + 7)
            if M['bass'] == 'walk':
                for k, m in enumerate([ch[0], ch[1], ch[2], ch[1] + (2 if b % 2 else 1)]): put(pluck_bass(m - 12, beat * .95), tb + k * beat, .55)
            elif M['bass'] == 'pulse':
                for k in (0, 2): put(pluck_bass(ch[0] - 12, beat * .6), tb + k * beat, .55)
            elif M['bass'] == 'eighths':
                for k in range(8): put(pluck_bass((ch[0], ch[2])[k % 2] - 12, beat * .45), tb + k * beat / 2, .5)
            elif M['bass'] == 'oompah':
                for k in range(4): put(tuba(ch[0] - 12, beat * .5) if k % 2 == 0 else pizz(ch[1] + 12, .2), tb + k * beat, .45 if k % 2 == 0 else .3)
            if M['drums'] == 'brush':
                for k in (1, 3): put(brush(), tb + k * beat, .22)
                for k in (0, 2): put(brush(.08, .6), tb + (k + .66) * beat, .12)
            elif M['drums'] == 'tick':
                for k in range(8): put(hat(), tb + k * beat / 2, .18 if k % 2 else .28)
            elif M['drums'] == 'kick':
                for k in range(4): put(kick(), tb + k * beat, .35 if k % 2 == 0 else .22); put(brush(.1), tb + (k + .5) * beat, .12)
            if M['pad']: put(pad([m + 12 for m in ch], 4 * beat), tb, .5)
            top = M['top']
            if top == 'vibe' and b % 2 == 1:
                for o, d in [(0, 7), (.75, 10), (1.5, 9), (2, 7), (3, 2)]: put(vibe(tonic + 24 + d - (0 if M['minor'] else -1)), tb + o * beat, .15)
            elif top == 'pizz':
                for k in range(4): put(pizz(ch[k % 3] + 24, .25), tb + (k + .5) * beat, .2)
            elif top == 'tuba' and b % 2 == 0:
                for k, m in enumerate([ch[0], ch[2], ch[1], ch[0]]): put(tuba(m, beat * .4), tb + k * beat, .3)
            elif top == 'arp':
                for k in range(8): put(vibe(ch[k % 3] + 24 + (12 if k >= 4 else 0), .6), tb + k * beat / 2, .1)
    return L

# ---------------- file output ----------------
def read_ts(vid):
    s = open(f'{CODE}/src/videos/{vid}/timeline.ts', encoding='utf-8').read()
    if not re.search(r'export const SHOT_REAL[^=]*= \{"', s): a = act_cues(vid); return a['shots'], a['words'], a['end']      # written by hand, not by timeline.py
    J = lambda name: json.loads(re.search(rf'export const {name}[^=]*= (.*?);\n', s).group(1))
    return J('SHOT_REAL'), J('WORDS_REAL'), float(re.search(r'END_REAL = ([\d.]+)', s).group(1))
def read_tail(vid):
    m = re.search(r'export const TAIL = ([\d.]+)', open(f'{CODE}/src/videos/{vid}/timeline.ts').read()); return float(m.group(1)) if m else 0.0
def word_time(words, shots_real, ends, shot, word, k=1):
    a, b = shots_real[shot], ends[shot]; n = 0
    for w, s, e in words:
        if a - .01 <= s < b - .01 and norm(w) == norm(word):
            n += 1
            if n == k: return s
    raise SystemExit(f'sound.json: word "{word}"#{k} not found in shot "{shot}"')
def wav_out(path, x, ch=1):
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w: w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
def wav_in(path):
    raw = subprocess.run([FFMPEG, '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, '<i2').astype(np.float64) / 32768
def lufs(path):
    err = subprocess.run([FFMPEG, '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', err); return float(m[-1]) if m else None

def main(vid, out):
    cfg = json.load(open(f'{CODE}/src/videos/{vid}/sound.json'))
    SR_, W, END = read_ts(vid); names = sorted(SR_, key=SR_.get)
    ends = {n: (SR_[names[i + 1]] if i + 1 < len(names) else END) for i, n in enumerate(names)}
    shots = [(n, SR_[n], ends[n]) for n in names]
    cfg['_breaks'] = [word_time(W, SR_, ends, *b) - 4 * 60 / cfg.get('bpm', 112) for b in cfg.get('breaks', [])]
    power, hits = cfg.get('power'), cfg.get('hits'); pc = act_cues(vid, power, hits)['power'] if power or hits else []; hc = [c for c in pc if c['kind'] in HITS]; pc = [c for c in pc if c['kind'] not in HITS]
    if power is None and re.search(r'EFFECTS', open(f'{CODE}/src/videos/{vid}/stage.ts', encoding='utf-8').read()): print('note: this act has effects and no "power" in sound.json: its auras and power moves are silent (true = they sound by themselves, false = meant)')
    need_lib([c[3][5:] for c in cfg.get('sfx', []) if c[3].startswith('file:')] + power_files(pc, power) + hit_files(hc, hits))
    music = score(shots, END, cfg)
    fx = np.zeros_like(music)
    for c in cfg.get('sfx', []):
        shot, word, k, kind = c[0], c[1], c[2], c[3]; g = 10 ** ((c[4] if len(c) > 4 else -6) / 20); off = c[5] if len(c) > 5 else 0
        if kind.startswith('file:'):
            fp = f'{CODE}/public/sfx/{kind[5:]}.wav'
            if not os.path.exists(fp): raise SystemExit(f'missing {fp}, and the library has no "{kind[5:]}" to build it from: put your own wav there, or pick one from sound.py --list')
            make = lambda fp=fp: wav_in(fp) / (np.abs(wav_in(fp)).max() + 1e-9) * .6
        elif kind in SFX: make = SFX[kind]
        elif kind in sfx_state()[0]: raise SystemExit(f'"{kind}" is a library sound: write "file:{kind}"')
        else: raise SystemExit(f'unknown sfx kind "{kind}" (sound.py --list {kind} searches; have: {", ".join(SFX)}, file:<name>)')
        t = word_time(W, SR_, ends, shot, word, k) + off; s = make(); i = N_(max(0, t)); j = min(len(fx), i + len(s)); fx[i:j] += s[:j - i] * g
    # duck the music under the words: -6 dB while a word is spoken, smoothed
    duck = np.ones_like(music)
    for w, s, e in W: duck[N_(s - .05):N_(e + .1)] = .5
    kern = np.ones(N_(.15)) / N_(.15); duck = np.convolve(duck, kern, 'same')
    music = music / (np.abs(music).max() + 1e-9) * .5; fx = fx / (np.abs(fx).max() + 1e-9) * .8
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    wav_out(out + '_music.wav', music); wav_out(out + '_sfx.wav', fx)
    vp = f'{CODE}/public/{vid}/voice.wav'; n = len(music)
    voice = wav_in(vp) if os.path.exists(vp) else np.zeros(n)   # no voice yet: music + effects only
    voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]
    mv, mm, mf = .9, 10 ** (cfg.get('music_db', -13) / 20), 10 ** (cfg.get('sfx_db', -6) / 20)
    mix = voice * mv + music * duck * mm * 2 + fx * mf
    blow, give = hit_bus(hc, hits, n)
    if hc: blow = blow * duck ** .6; blow = np.tanh(blow / .95) * .95 if np.abs(blow).max() > .85 else blow; wav_out(out + '_hits.wav', blow); mix = mix + blow * mv      # under the voice, like the struck powers; an aura steps back for a moment, so the blow is on top
    if pc:   # under the voice: a struck sound gives way a little while a word is spoken, a lasting one a lot
        struck, loops = power_bus(pc, power, n); loops = loops * give; pw = struck * duck ** .6 + loops * duck ** 1.4; pk = np.abs(pw).max(); pw = np.tanh(pw / .9) * .9 if pk > .8 else pw
        wav_out(out + '_power.wav', pw); mix = mix + pw * mv
    tail = read_tail(vid)   # last act: the picture ends at END, so the music fades out over the outro and ends with it
    mix = mix[:N_(END)] if tail else mix[:N_(END + 1.5)]; mix = fadeio(mix, .01, max(2.0, tail * 0.8) if tail else 1.2); wav_out(out + '_mix_raw.wav', mix / (np.abs(mix).max() + 1e-9) * .9)
    subprocess.run([FFMPEG, '-y', '-v', 'error', '-i', out + '_mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), out + '_mix.wav'], check=True)
    os.remove(out + '_mix_raw.wav')
    print(f'{vid}: {len(shots)} shots, {len(cfg.get("sfx", []))} sfx, {len(cfg.get("breaks", []))} breaks, {len(pc)} power sounds, {sum(c["kind"] == "impact" for c in hc)} blows -> {out}_mix.wav ({lufs(out + "_mix.wav")} LUFS)')

def sfx_state():
    """(library, folder, what was built from which row, names to build, names somebody put there himself)"""
    lib = {k: v for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx_lib.json'))).items() if not k.startswith('_')}
    d = f'{CODE}/public/sfx'; made = json.load(open(f'{d}/made.json')) if os.path.exists(f'{d}/made.json') else {}
    there = lambda n: os.path.exists(f'{d}/{n}.wav')
    return lib, d, made, [n for n in lib if not there(n) or (n in made and made[n] != lib[n])], [n for n in lib if there(n) and n not in made]

def power_files(cues, conf):
    conf = conf if isinstance(conf, dict) else {}; kinds = {c['kind'] for c in cues} - set(conf.get('off', [])); swap = conf.get('swap', {})
    return [f for k in kinds for f in ([swap[k][5:]] if swap.get(k, '').startswith('file:') else [] if k in swap else PARTS.get(k, []))]

def hit_files(cues, conf):
    conf = conf if isinstance(conf, dict) else {}; swap = conf.get('swap', {}); kinds = {c['kind'] for c in cues} - set(conf.get('off', []))
    return [v[5:] for k, v in swap.items() if k in kinds and v.startswith('file:')] + (HIT_PARTS if kinds - set(swap) else [])

INSTALL = 'uv tool install git+https://github.com/Leonxlnx/earshot'
def need_lib(names):
    """the library sounds this act plays are built on the spot, when they are not there yet"""
    lib, d, made, todo, foreign = sfx_state(); todo = [n for n in dict.fromkeys(names) if n in todo]
    if todo: print(f'sfx: building {len(todo)} sounds this act plays (once per project and machine): {", ".join(todo)}', flush=True); sfx_lib(only=todo)

def sfx_list(word=''):
    lib, d, made, todo, foreign = sfx_state(); w = word.lower()
    print('built in, no file needed ("<kind>"): ' + ', '.join(k for k in SFX if w in k))
    print('library ("file:<name>"), made with earshot from:'); [print(f'  {k:12s} {v[0]}' + ('' if k not in todo else '   (not built yet)')) for k, v in lib.items() if w in k or w in v[0]]
    print(f'more: earshot sounds --search "{word or "door knock"}" lists its own catalogue; a sound the library lacks: earshot make --sound <id> -o public/sfx/<your name>.wav, then "file:<your name>"')

def sfx_lib(force=False, only=None):
    """build what is missing or outdated in public/sfx with earshot, from sfx_lib.json. A file it did not make itself is left alone (force: made again)"""
    lib, d, made, todo, foreign = sfx_state()
    if force: todo, foreign = list(lib), []
    if only is not None: todo, foreign = only, []
    if foreign: print(f'kept, not made by this command (--force makes them anew): {", ".join(foreign)}')
    if not todo: return print(f'sfx: all {len(lib)} are there')
    if not shutil.which('earshot'):
        raise SystemExit(f'sfx: {len(todo)} of {len(lib)} are not built ({", ".join(todo[:8])}{" ..." if len(todo) > 8 else ""}), and the program that makes them, earshot (free, works offline once installed), is not here:\n  {INSTALL}\nThen run this again. Without it: copy public/sfx from a project or machine\n'
                         f'that has it, put your own <name>.wav files into {d}, or use the built-in kinds, which need no files: {", ".join(SFX)}')
    os.makedirs(d, exist_ok=True)
    for name in todo:
        v = lib[name]; out = f'{d}/{name}.wav'; tmp = f'{d}/{name}_tmp.wav'
        ff = lambda *a: (subprocess.run([FFMPEG, '-y', '-v', 'error', '-i', out, *a, tmp], check=True), os.replace(tmp, out))
        r = subprocess.run(['earshot', 'make', '--sound', v[0], '-o', out] + (['--dur', str(v[1])] if len(v) > 1 and not isinstance(v[1], dict) else []), capture_output=True, text=True)
        if r.returncode: raise SystemExit(f'sfx {name} <- {v[0]}: earshot failed: {(r.stderr or r.stdout).strip()[-400:]}')
        # {"rate": r}: play it r times faster (higher, shorter) or slower: one design at several pitches
        if isinstance(v[-1], dict): ff('-af', f'aresample=48000,asetrate={round(48000 * v[-1]["rate"])},aresample=48000')
        # a sound that rings longer than asked: cut hard at v[1] seconds (e.g. the mosquito goes silent as it lands)
        if v[2:3] == ['cut']: ff('-t', str(v[1]), '-af', f'afade=t=in:d=0.08,afade=t=out:st={v[1] - 0.05}:d=0.05')
        made[name] = v; json.dump(made, open(f'{d}/made.json', 'w'), indent=1); print('sfx', name, '<-', v[0])

if __name__ == '__main__':
    if sys.argv[1:2] == ['--sfx-lib']: sfx_lib('--force' in sys.argv); sys.exit()
    if sys.argv[1:2] == ['--list']: sfx_list(' '.join(sys.argv[2:])); sys.exit()
    if len(sys.argv) < 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
