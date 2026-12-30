#!/usr/bin/env python3
"""ENGINE tool: score + SFX for one act, written in code and timed to the narration words.

  python3 sound.py <video id> <outdir>        e.g.  python3 sound.py demo_short out/demo_sound

Reads src/videos/<id>/timeline.ts (shots and word times) and src/videos/<id>/sound.json, then writes:
  <outdir>_music.wav   the score: every shot is a whole number of bars, so each cut lands on a downbeat
  <outdir>_sfx.wav     the effects, each one on its word
  <outdir>_mix.wav     voice + music (ducked under the words) + sfx, -14 LUFS: what the act will sound like

sound.json:
  {"key": "D",                                  tonic (minor moods use the minor, "win" the major)
   "bpm": 112,                                  target tempo; each shot flexes it to fit whole bars
   "mood": {"<shot>": "calm|mystery|tense|chaos|reveal|win|silent", ...},
   "breaks": [["<shot>", "<word>", k]],         music drops out for the bar before this word and returns on it
   "sfx": [["<shot>", "<word>", k, "<kind>", gain_db, offset_s], ...]}
SFX kinds: see SFX below, or 'file:<name>' = public/sfx/<name>.wav from the sound library (sfx_lib.json). The files are not in git:
`sound.py --sfx-lib` makes what is missing or outdated (needs the program `earshot`; --force = all of them), and update_engine.py says when it is due. Everything is deterministic numpy synthesis (no samples, no network).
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
    s = open(f'{CODE}/src/videos/{vid}/timeline.ts').read()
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
    music = score(shots, END, cfg)
    fx = np.zeros_like(music)
    for c in cfg.get('sfx', []):
        shot, word, k, kind = c[0], c[1], c[2], c[3]; g = 10 ** ((c[4] if len(c) > 4 else -6) / 20); off = c[5] if len(c) > 5 else 0
        if kind.startswith('file:'):
            fp = f'{CODE}/public/sfx/{kind[5:]}.wav'
            if not os.path.exists(fp): raise SystemExit(f'missing {fp}: run sound.py --sfx-lib')
            make = lambda fp=fp: wav_in(fp) / (np.abs(wav_in(fp)).max() + 1e-9) * .6
        elif kind in SFX: make = SFX[kind]
        else: raise SystemExit(f'unknown sfx kind "{kind}" (have: {", ".join(SFX)}, file:<name>)')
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
    tail = read_tail(vid)   # last act: the picture ends at END, so the music fades out over the outro and ends with it
    mix = mix[:N_(END)] if tail else mix[:N_(END + 1.5)]; mix = fadeio(mix, .01, max(2.0, tail * 0.8) if tail else 1.2); wav_out(out + '_mix_raw.wav', mix / (np.abs(mix).max() + 1e-9) * .9)
    subprocess.run([FFMPEG, '-y', '-v', 'error', '-i', out + '_mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), out + '_mix.wav'], check=True)
    os.remove(out + '_mix_raw.wav')
    print(f'{vid}: {len(shots)} shots, {len(cfg.get("sfx", []))} sfx, {len(cfg.get("breaks", []))} breaks -> {out}_mix.wav ({lufs(out + "_mix.wav")} LUFS)')

def sfx_state():
    """(library, folder, what was built from which row, names to build, names somebody put there himself)"""
    lib = {k: v for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx_lib.json'))).items() if not k.startswith('_')}
    d = f'{CODE}/public/sfx'; made = json.load(open(f'{d}/made.json')) if os.path.exists(f'{d}/made.json') else {}
    there = lambda n: os.path.exists(f'{d}/{n}.wav')
    return lib, d, made, [n for n in lib if not there(n) or (n in made and made[n] != lib[n])], [n for n in lib if there(n) and n not in made]

def sfx_lib(force=False):
    """build what is missing or outdated in public/sfx with earshot, from sfx_lib.json. A file it did not make itself is left alone (force: made again)"""
    lib, d, made, todo, foreign = sfx_state()
    if force: todo, foreign = list(lib), []
    if foreign: print(f'kept, not made by this command (--force makes them anew): {", ".join(foreign)}')
    if not todo: return print(f'sfx: all {len(lib)} are there')
    if not shutil.which('earshot'):
        raise SystemExit(f'sfx: {len(todo)} of {len(lib)} are not built, and the tool that makes them, earshot (a command line program), is not installed:\n  uv tool install git+https://github.com/Leonxlnx/earshot\nWithout it: copy public/sfx from a project or machine\n'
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
    if len(sys.argv) < 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
