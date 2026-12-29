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
  fix    <words.json> <script.txt>
      Replace misheard Whisper words with the script's spelling (where the alignment pairs them one-to-one),
      so stage.ts can cue on the real words (a name whisper misheard). Numbers Whisper wrote as digits ("20") get the script's words.
  srt    <out.srt> <offsets.json> <words_B1.json> <words_B2.json> ...
      Sentence subtitles for the joined video. A cue ends at . ? ! (or at , ; : once it has 7+ words, or at 16 words).
  chapters <offsets.json> "Title 1" "Title 2" ...
      YouTube chapter lines from the real act offsets (first chapter 0:00).
"""
import json, re, subprocess, sys, difflib, os
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')   # full path to ffmpeg when the bare name is not usable (e.g. a Windows render host)

def sh(*a): return subprocess.run(a, check=True, capture_output=True, text=True)
def dur(path): return float(sh('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path).stdout)
def load_words(p):
    W = json.load(open(p)); W = W['words'] if isinstance(W, dict) and 'words' in W else W
    return [(x['w'], x['s'], x['e']) if isinstance(x, dict) else tuple(x) for x in W]
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())

def words(src, out):
    J = json.load(open(src)); W = []
    for seg in J['segments']:
        for w in seg.get('words', []): W.append({'w': w['word'].strip(), 's': round(w['start'], 3), 'e': round(w['end'], 3)})
    json.dump(W, open(out, 'w'), ensure_ascii=False); print(len(W), 'words ->', out)

def fix(wj, script):
    W = load_words(wj); toks = [t for t in open(script).read().split() if not re.fullmatch(r'\[\w+\]', t)]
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
        cur = []
        for w, s, e in load_words(wf):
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
    elif cmd == 'fix': fix(r[0], r[1])
    elif cmd == 'srt': srt(r[0], r[1], r[2:])
    elif cmd == 'chapters': chapters(r[0], r[1:])
    else: sys.exit(__doc__)
