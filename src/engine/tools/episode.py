#!/usr/bin/env python3
"""ENGINE tool: the long-form episode steps around the per-act videos.

  words  <whisper.json> <out.json>
      Whisper JSON (run with --word_timestamps True) -> [{"w","s","e"}, ...] for timeline.py.
  split  <voice_full.wav> <words.json> <outdir> <B1_marked.txt> <B2_marked.txt> ...
      One long recording -> B1.wav, B2.wav, ... Each act starts at the real silence (silencedetect -38 dB, >= 0.25 s)
      nearest before the act's first word, found by matching the first words of each script to the Whisper words.
      Also writes words_B<n>.json with the act's own word times (re-based to 0).
  join   <out.mp4> <act1.mp4> <act2.mp4> ... [--xfade 0.3] [--bed bed.wav --bed-db -10.8]
      Crossfades the acts (video xfade + audio acrossfade), optionally mixes a music bed under the voice with a
      2 s fade-in and a 3 s fade-out, and writes <out>.offsets.json {"dur": [...], "off": [...]} (act starts in the joined video).
  check  <voice.wav> <words.json> <script.txt> [--trim]
      Did the voice read the script, and only the script? A TTS model sometimes reads its style instruction aloud first. Run it on whisper's own
      words, before `fix`. --trim cuts what was said before the script out of both files. Exit 1: something is said that is not in the script, or
      a stretch of the script is missing (that needs a new take of that part).
  fix    <words.json> <script.txt>
      Replace misheard Whisper words with the script's spelling (where the alignment pairs them one-to-one),
      so stage.ts can cue on the real words (a name whisper misheard). Numbers Whisper wrote as digits ("20") get the script's words.
  pause  <voice.wav> <words.json> <marked.txt> <beat> [seconds]
      The silence before the reveal, for real: a voice hardly ever leaves it by itself. Opens the gap before the first word of [beat] to
      `seconds` (default 1.0) and moves the later words, in both files. Run it before loudnorm and timeline.py. A gap that is long enough stays.
  srt    <out.srt> <offsets.json> <words_B1.json> <words_B2.json> ...
      Sentence subtitles for the joined video (SCENE mode: one speaker per cue). A cue ends at . ? ! (or at , ; : once it has 7+ words, or at 16 words).
  chapters <offsets.json> "Title 1" "Title 2" ...
      YouTube chapter lines from the real act offsets (first chapter 0:00).
"""
import json, re, subprocess, sys, difflib, os
from shlex import quote as q
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')   # full path to ffmpeg when the bare name is not usable (e.g. a Windows render host)

def probe():
    """ffprobe: $FFPROBE, else the one next to $FFMPEG (a render host may have neither on its PATH), else the bare name"""
    if os.environ.get('FFPROBE'): return os.environ['FFPROBE']
    d, n = os.path.split(os.environ.get('FFMPEG', '')); p = os.path.join(d, n.replace('ffmpeg', 'ffprobe'))
    return p if d and os.path.exists(p) else 'ffprobe'

def sh(*a): return subprocess.run(a, check=True, capture_output=True, text=True)
def dur(path): return float(sh(probe(), '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path).stdout)
def load_words(p):
    W = json.load(open(p)); W = W['words'] if isinstance(W, dict) and 'words' in W else W
    return [(x['w'], x['s'], x['e']) if isinstance(x, dict) else tuple(x) for x in W]
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())

def words(src, out):
    J = json.load(open(src)); W = []
    for seg in J['segments']:
        for w in seg.get('words', []): W.append({'w': w['word'].strip(), 's': round(w['start'], 3), 'e': round(w['end'], 3)})
    json.dump(W, open(out, 'w'), ensure_ascii=False); print(len(W), 'words ->', out)

LINE_GAP = 0.5   # SCENE mode: seconds between two lines when the script writes no silence (check_script.ts LINE_GAP)
SILENT = re.compile(r'\[(?:silent|silence|quiet|pause|diam|hening|jeda)\s+(\d+(?:[.,]\d+)?)\s*s?\]', re.I)

def parse_scene(text):
    """The marked script of a SCENE (script.md, section 7), in order: {'beat', 'quiet': seconds} or {'beat', 'who': name as written, lower case; None = narrator, 'intent', 'text'}.
    [] when no line has a speaker: then it is a NARRATOR script. Same reading in TypeScript: check_script.ts parseScene"""
    out, beat, scene = [], 'start', False
    for line in text.split('\n'):
        who, intent = None, ''
        for part in filter(None, (x.strip() for x in re.split(r'(\[[^\]]*\])', line))):
            q, b = SILENT.fullmatch(part), re.fullmatch(r'\[(\w+)\]', part)
            if q: out.append({'beat': beat, 'quiet': float(q[1].replace(',', '.'))}); continue
            if b: beat = b[1]; continue
            m = re.fullmatch(r'([^\W\d_][^:()"“]*?)\s*(?:\(([^)]*)\))?\s*:\s*(.*)', part)
            if m and m[1] == m[1].upper():
                scene = True; intent = (m[2] or '').strip(); who = None if m[1].lower() in ('narrator', 'narator') else m[1].lower(); part = m[3]
            part = part.strip().strip('"“”').strip()
            if re.search(r'\w', part): out.append({'beat': beat, 'who': who, 'intent': intent, 'text': part})
    return out if scene else []

def script_words(p):
    text = open(p, encoding='utf-8').read(); scene = parse_scene(text)
    return [t for x in scene for t in x.get('text', '').split()] if scene else re.sub(r'\[[^\[\]]*\]', ' ', text).split()   # [beat] markers and audio tags are not spoken

def plan_of(script):
    """the DESIGN.md next to a script, or one folder up ('' = none), and its PULSE: (text, reveal beat, pause)"""
    d = os.path.dirname(os.path.abspath(script)); plan = next((open(f, encoding='utf-8').read() for f in (os.path.join(d, 'DESIGN.md'), os.path.join(d, '..', 'DESIGN.md')) if os.path.exists(f)), '')
    m = re.search(r"PULSE[^}]*", plan); p = m and re.search(r"reveal['\"]?\s*:\s*['\"](\w+)", m[0]); w = m and re.search(r"pause['\"]?\s*:\s*([\d.]+)", m[0])
    return plan, p and p[1], float(w[1]) if w else None

def strangers(W, toks):
    """(words before the script starts, [(kind, i, j)] longer stretches inside: 'extra' = i..j of W, 'missing' = i..j of the script)"""
    n = lambda s: re.sub(r"[^\w']", '', s.lower()); a, b = [n(t) for t in toks], [n(w[0]) for w in W]; B = [m for m in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks() if m.size]
    first = next((m for m in B if m.size > 1), None)
    if not first: return len(W), []
    # first.a script words were misheard before the first sure match: as many heard words belong to them, the rest is not from the script
    head = max(0, first.b - first.a); out = []; pa, pb = first.a, first.b
    for m in [m for m in B if m.b >= first.b] + [difflib.Match(len(a), len(b), 0)]:
        ea, eb = m.a - pa, m.b - pb
        if eb - ea >= 4: out.append(('extra', pb, m.b))
        if ea - eb >= 4: out.append(('missing', pa, m.a))
        pa, pb = m.a + m.size, m.b + m.size
    return head, out

def check(wav, wj, script, trim=False):
    import wave
    W = load_words(wj); toks = script_words(script); head, odd = strangers(W, toks); say = lambda ws: '"' + ' '.join(ws[:14]) + (' ...' if len(ws) > 14 else '') + '"'
    if head == len(W): sys.exit(f'FAIL: {wj} and {script} have nothing in common: is it the right script?')
    bad = False
    if head < 3: head = 0
    if head or W[0][1] > 2:   # whisper, told another language, may also leave the instruction out: then nothing is written for the first seconds
        cut = max(0, W[head][1] - .25, min(W[head - 1][2] + .05, W[head][1] - .05) if head else 0)
        print(f'{W[head][1]:.1f} s before the script starts: ' + (say([w[0] for w in W[:head]]) if head else 'whisper heard no words there (a spoken instruction, or silence)'))
        if trim:
            with wave.open(wav, 'rb') as r: P = r.getparams(); r.setpos(int(cut * P.framerate)); raw = r.readframes(P.nframes)
            with wave.open(wav, 'wb') as w: w.setparams(P); w.writeframes(raw)
            json.dump([{'w': w, 's': round(max(0, s - cut), 3), 'e': round(e - cut, 3)} for w, s, e in W[head:]], open(wj, 'w'), ensure_ascii=False); print(f'cut {cut:.2f} s from the start of {wav} and {wj}')
        else: bad = True; print(f'  probably the voice read its style instruction aloud. Cut it out (no second TTS call needed): episode.py check {q(wav)} {q(wj)} {q(script)} --trim')
    for kind, i, j in odd:
        bad = True
        print(f'at {W[i][1]:.1f} s something is said that is not in the script: {say([w[0] for w in W[i:j]])}' if kind == 'extra' else f'not found in the voice: {say(toks[i:j])} (words {i + 1}-{j} of the script)')
    if bad: sys.exit('FAIL: the voice is not the script')
    print(f'voice = script: {len(toks)} words')

def fix(wj, script):
    W = load_words(wj); toks = script_words(script); head, _ = strangers(W, toks)
    if head >= 3 and head < len(W): sys.exit(f'{W[head][1]:.1f} s are said before the script starts ("{" ".join(w[0] for w in W[:min(head, 12)])}"): run episode.py check <voice.wav> {q(wj)} {q(script)} --trim first')
    M = []   # Whisper splits "berlari-lari" into "berlari" + "-lari": glue them back
    for w, s, e in W:
        if M and w.startswith('-'): M[-1] = (M[-1][0] + w, M[-1][1], e)
        else: M.append((w, s, e))
    W = M
    a, b = [norm(t) for t in toks], [norm(w[0]) for w in W]
    out = [list(w) for w in W]; n = 0
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if op == 'equal':   # same word: keep the script's spelling, case and punctuation for the subtitles
            for k in range(i2 - i1):
                if out[j1 + k][0] != toks[i1 + k]: out[j1 + k][0] = toks[i1 + k]; n += 1
        elif op == 'replace' and i2 - i1 == j2 - j1:
            for k in range(i2 - i1): out[j1 + k][0] = toks[i1 + k]; n += 1
        elif op == 'replace' and i2 - i1 == 1:   # several Whisper tokens for one script word ("mon chou" = "Monsieur!"): merge
            out[j1:j2] = [[toks[i1], out[j1][1], out[j2 - 1][2]]]; n += 1
            return _refix(wj, script, out, n)
        elif op == 'replace' and j2 - j1 == 1:   # one Whisper token for several script words ("20" = "dua puluh"): spread its time
            s, e = out[j1][1], out[j1][2]; m = i2 - i1
            out[j1:j1 + 1] = [[toks[i1 + k], round(s + (e - s) * k / m, 3), round(s + (e - s) * (k + 1) / m, 3)] for k in range(m)]; n += m
            # keep later indices valid: rebuild and restart
            return _refix(wj, script, out, n)
        elif op == 'replace':   # m script words heard as k other tokens ("sekotak nastar" = "sekota Kuena Star"): spread over their span
            s, e = out[j1][1], out[j2 - 1][2]; m = i2 - i1
            out[j1:j2] = [[toks[i1 + k], round(s + (e - s) * k / m, 3), round(s + (e - s) * (k + 1) / m, 3)] for k in range(m)]; n += m
            return _refix(wj, script, out, n)
    json.dump([{'w': w, 's': s, 'e': e} for w, s, e in out], open(wj, 'w'), ensure_ascii=False); print(f'{n} words corrected -> {wj}')

def _refix(wj, script, out, n):
    json.dump([{'w': w, 's': s, 'e': e} for w, s, e in out], open(wj, 'w'), ensure_ascii=False); return fix(wj, script)

def beat_word(W, marked, beat):
    """index of the first spoken word of [beat]"""
    toks, at = [], None
    for t in open(marked).read().split():
        if t == f'[{beat}]': at = len(toks)
        elif not re.fullmatch(r'\[\w+\]', t): toks.append(norm(t))
    if at is None: sys.exit(f'{marked} has no beat [{beat}]')
    for m in difflib.SequenceMatcher(a=toks, b=[norm(w[0]) for w in W], autojunk=False).get_matching_blocks():
        if m.size and m.a <= at < m.a + m.size: return m.b + at - m.a
    sys.exit(f'the first word of [{beat}] was not found in the voice: run `episode.py fix` first')

def pause(wav, wj, marked, beat, secs=1.0):
    import wave
    import numpy as np
    W = load_words(wj); i = beat_word(W, marked, beat)
    if not i: sys.exit(f'[{beat}] is the first beat: nothing comes before it')
    a, b = W[i - 1][2], W[i][1]; gap = b - a; add = secs - gap
    if add < 0.05: print(f'{gap:.2f} s before [{beat}]: long enough, nothing changed'); return
    with wave.open(wav, 'rb') as w: P = w.getparams(); raw = w.readframes(P.nframes)
    if P.sampwidth != 2: sys.exit(f'{wav} is not 16-bit PCM: convert it first (ffmpeg -i in.wav -c:a pcm_s16le out.wav)')
    x = np.frombuffer(raw, '<i2').reshape(-1, P.nchannels); r = P.framerate; n = int(r * 0.02)
    # whisper's word ends are a little off: open the quietest 20 ms between the two words, not the middle on paper
    lo, hi = max(0, int((min(a, b) - 0.06) * r)), min(len(x) - n, int((max(a, b) + 0.06) * r))
    at = min(range(lo, max(lo + 1, hi), max(1, n // 4)), key=lambda k: float((x[k:k + n].astype(np.float64) ** 2).mean())) + n // 2
    L, R, f = x[:at].astype(np.float64), x[at:].astype(np.float64), min(int(r * 0.008), at, len(x) - at); ramp = np.linspace(1, 0, f)[:, None]
    L[-f:] *= ramp; R[:f] *= ramp[::-1]
    out = np.concatenate([L, np.zeros((int(add * r), P.nchannels)), R]).astype('<i2')
    with wave.open(wav, 'wb') as w: w.setparams(P); w.writeframes(out.tobytes())
    # a word that whisper lets begin before the cut but that sounds after it still moves: the index decides, not the time
    json.dump([{'w': w, 's': round(s + (add if k >= i else 0), 3), 'e': round(e + (add if k >= i else 0), 3)} for k, (w, s, e) in enumerate(W)], open(wj, 'w'), ensure_ascii=False)
    print(f'{gap:.2f} -> {secs:.2f} s before [{beat}] ("{W[i - 1][0]}" | "{W[i][0]}"): {wav} and {wj} are {add:.2f} s longer')

def silences(wav, db=-38, d=0.25):
    err = subprocess.run([FFMPEG, '-hide_banner', '-i', wav, '-af', f'silencedetect=n={db}dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    return list(zip(st, en))

def split(wav, wj, outdir, scripts):
    os.makedirs(outdir, exist_ok=True)
    W = load_words(wj); b = [norm(w[0]) for w in W]; total = dur(wav); S = silences(wav); starts = []
    for k, sp in enumerate(scripts):
        toks = [norm(t) for t in open(sp).read().split() if not re.fullmatch(r'\[\w+\]', t)][:6]
        best, bi = 0, None
        lo = 0 if not starts else max(0, next(i for i, w in enumerate(W) if w[1] >= starts[-1]))
        for i in range(lo, len(b) - len(toks)):
            r = difflib.SequenceMatcher(a=toks, b=b[i:i + len(toks)]).ratio()
            if r > best: best, bi = r, i
            if r == 1: break
        if bi is None or best < 0.6: sys.exit(f'act {k + 1}: first words of {sp} not found in the recording (best match {best:.2f})')
        t = W[bi][1]
        if k == 0: starts.append(0.0); continue
        # only a silence that ends right before the act's first word (an earlier one cuts words off the previous act)
        gaps = [(s, e) for s, e in S if t - 0.8 <= e <= t + 0.05 and s >= (starts[-1] if starts else 0)]
        starts.append(round((gaps[-1][0] + gaps[-1][1]) / 2, 3) if gaps else max(0, t - 0.15))
    ends = starts[1:] + [total]
    for k, (a, e) in enumerate(zip(starts, ends)):
        o = f'{outdir}/B{k + 1}.wav'
        sh(FFMPEG, '-y', '-v', 'error', '-i', wav, '-ss', f'{a:.3f}', '-to', f'{e:.3f}', '-c:a', 'pcm_s16le', o)
        act = [{'w': w, 's': round(s - a, 3), 'e': round(x - a, 3)} for w, s, x in W if s >= a - 0.01 and s < e - 0.01]
        json.dump(act, open(f'{outdir}/words_B{k + 1}.json', 'w'), ensure_ascii=False)
        print(f'B{k + 1}: {a:8.3f} -> {e:8.3f}  ({e - a:6.2f} s, {len(act)} words)')

def join(out, acts, xf=0.3, bed=None, bed_db=-10.8):
    D = [dur(a) for a in acts]; inp = sum([['-i', a] for a in acts], []); fv, fa, off, acc = [], [], [0.0], D[0]
    lv, la = '[0:v]', '[0:a]'
    for i in range(1, len(acts)):
        o = acc - xf; off.append(round(o, 3))
        fv.append(f'{lv}[{i}:v]xfade=transition=fade:duration={xf}:offset={o:.3f}[v{i}]'); lv = f'[v{i}]'
        fa.append(f'{la}[{i}:a]acrossfade=d={xf}[a{i}]'); la = f'[a{i}]'
        acc = o + D[i]
    filt = fv + fa
    if bed:
        n = len(acts); inp += ['-stream_loop', '-1', '-i', bed]
        filt.append(f'[{n}:a]atrim=0:{acc:.3f},volume={bed_db}dB,afade=t=in:d=2,afade=t=out:st={acc - 3:.3f}:d=3[bed]')
        filt.append(f'{la}[bed]amix=inputs=2:duration=first:normalize=0[mix]'); la = '[mix]'
    sh(FFMPEG, '-y', '-v', 'error', *inp, '-filter_complex', ';'.join(filt), '-map', lv, '-map', la,
       '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', out)
    json.dump({'dur': D, 'off': off}, open(out + '.offsets.json', 'w'))
    print(f'joined {len(acts)} acts -> {out}: {dur(out):.2f} s (expected {acc:.2f}); offsets {off}')

def srt(out, offj, wfiles, soft=7, hard=16):
    off = json.load(open(offj))['off']; cues = []
    for k, wf in enumerate(wfiles):
        cur = []; J = json.load(open(wf)); line = [x.get('line') if isinstance(x, dict) else None for x in J] if isinstance(J, list) else []
        for i, (w, s, e) in enumerate(load_words(wf)):
            if cur and line and line[i] != line[i - 1]: cues.append(cur); cur = []   # SCENE mode: somebody else talks
            cur.append((w, s + off[k], e + off[k]))
            end = re.search(r'[.?!]["”]?$', w) or (re.search(r'[,;:]["”]?$', w) and len(cur) >= soft) or len(cur) >= hard
            if end: cues.append(cur); cur = []
        if cur: cues.append(cur)
    ts = lambda t: f'{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(round(t % 1 * 1000)) % 1000:03d}'
    with open(out, 'w') as f:
        for i, c in enumerate(cues, 1): f.write(f'{i}\n{ts(c[0][1])} --> {ts(c[-1][2])}\n{" ".join(w for w, _, _ in c)}\n\n')
    print(len(cues), 'cues ->', out)

def chapters(offj, titles):
    off = json.load(open(offj))['off']
    for t, name in zip(off, titles): print(f'{int(t // 60)}:{int(t % 60):02d} {name}')

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    cmd, r = a[0], a[1:]
    if cmd == 'words': words(*r)
    elif cmd == 'split': split(r[0], r[1], r[2], r[3:])
    elif cmd == 'join':
        xf = float(r[r.index('--xfade') + 1]) if '--xfade' in r else 0.3
        bed = r[r.index('--bed') + 1] if '--bed' in r else None
        bdb = float(r[r.index('--bed-db') + 1]) if '--bed-db' in r else -10.8
        files = [x for i, x in enumerate(r) if not x.startswith('--') and (i == 0 or not r[i - 1].startswith('--'))]
        join(files[0], files[1:], xf, bed, bdb)
    elif cmd == 'check': check(*[x for x in r if x != '--trim'][:3], trim='--trim' in r)
    elif cmd == 'fix': fix(r[0], r[1])
    elif cmd == 'pause': pause(*r[:4], *(float(x) for x in r[4:5]))
    elif cmd == 'srt': srt(r[0], r[1], r[2:])
    elif cmd == 'chapters': chapters(r[0], r[1:])
    else: sys.exit(__doc__)
