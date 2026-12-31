#!/usr/bin/env python3
"""ENGINE tool: the voices of a SCENE script (skill/rilsmotion/references/script.md, section 7): every character with a voice of their own, one recording per line.

  voice <marked.txt> <workdir> [--profile video-profile.md] [--voices "nara=Kore, tomo=Puck"] [--voice <narrator>] [--provider ...] [--model ...] [--lang id] [--cmd "..."] [--dry-run]
      Records each line and puts them together with the silences of the script. Writes <workdir>/lines/*.wav (the recordings), <workdir>/lines.json, <workdir>/voice_raw.wav.
      Voices: `voices:` and `voice:` (the narrator) in the profile. A line that was recorded before with the same words, voice and intent is not sent again: after a change, or when the
      free quota ran out in the middle, run the same command again. --redo 3,7 records these lines again. --dry-run: who says what with which voice; nothing is sent.
      Which TTS: `tts_provider:` in the profile, gemini (left out) or elevenlabs (ELEVENLABS_API_KEY, voice ids, see eleven.py); --provider, --model, --lang for one video.
      --cmd: another TTS. A command that reads $TTS_TEXT, $TTS_VOICE, $TTS_STYLE and writes the wav file $TTS_OUT.
  voices [--lang id] [--search "<words>"] [--gender female] [--limit 20] [--mine]
      ElevenLabs: voices to choose from, with id, description and a link to listen. --mine: those of the account instead of the Voice Library. The user picks. Spends no credits.
  align <workdir> --tts-times [<voice.wav>]
      ElevenLabs: the word times that came with the recordings, no whisper. Nobody has listened then: a line with a long sound before its first word is named, the direction may have been read aloud.
  align <workdir> <whisper.json> [<voice.wav>]
      After whisper on voice_raw.wav (fw_transcribe.py or whisper --word_timestamps True --output_format json). Did each voice say its line, and only that? A spoken stage direction is cut
      out of its line. Writes <workdir>/words.json (the script's own words, one timeline, with who and line) for timeline.py, and with <voice.wav> the finished voice: 48 kHz, -14 LUFS, at most -1.5 dBTP.
      Exit 1: a line is not what the script says (the number for --redo is printed).

The intent in the script, `NARA (whispering): "..."`, becomes the style instruction of that line (ElevenLabs: an inline audio tag as it is written, [whispering]) and moves its loudness, by -4 to +3 dB. It is never part of the text that is read.
"""
import difflib, hashlib, json, os, re, subprocess, sys, wave
import numpy as np
import eleven, tts
from shlex import quote as q
from episode import FFMPEG, LINE_GAP, norm, parse_scene, plan_of

LEAD_IN, LAST = 0.1, 0.15      # seconds of silence before the first and after the last line
# intent (English or Indonesian) -> what the voice is told, dB against the other lines. The first hit wins; an unknown intent is passed on as it is written, at 0 dB
INTENTS = [(r'whisper|bisik|lirih', 'whispering', -4), (r'shout|scream|yell|teriak|membentak', 'shouting', 3), (r'angry|furious|marah|geram|murka', 'angry', 2), (r'panic|panik|terrified|ketakutan', 'panicking', 2),
           (r'excited|semangat|girang|triumph|menang', 'excited', 1.5), (r'mock|contempt|scorn|sneer|remeh|mengejek|sinis', 'mocking, with contempt', 0), (r'threat|menace|mengancam|ancam', 'low and threatening', -1),
           (r'proud|boast|sombong|bangga', 'proud', 1), (r'bored|bosan|malas', 'bored', -1.5), (r'flat|deadpan|dry|datar|kering', 'flat and dry', -1), (r'calm|tenang|santai', 'calm', -1),
           (r'curious|penasaran', 'curious', 0), (r'surprise|shock|kaget|terkejut', 'surprised', 1), (r'afraid|scared|nervous|takut|gugup', 'afraid', -1), (r'sad|sedih|kecewa', 'sad', -2), (r'tired|lelah|capek', 'tired', -2),
           (r'laugh|tertawa|geli', 'laughing', 1), (r'serious|serius|tegas|firm', 'serious and firm', 0), (r'quiet|soft|pelan|lembut', 'softly', -2.5)]

def delivery(intent):
    for rx, say, db in INTENTS:
        if re.search(rx, intent, re.I): return say, max(-4, min(3, db))
    return intent, 0.0
def style_of(intent):   # English and short: a long instruction is read aloud more often
    say = delivery(intent)[0]; return f'Say this line in character, {say}:' if say else 'Say this line in character, like real dialogue:'

# ---------------- who has which voice
def pairs(text):
    """'nara=Kore, tomo: Puck' (braces and quotes allowed) -> {'nara': 'Kore', 'tomo': 'Puck'}"""
    out = {}
    for x in re.split(r'[,;]', re.sub(r'[{}"\']', '', text or '')):
        k, sep, v = x.partition('=') if '=' in x else x.partition(':')
        if sep and k.strip() and v.strip(): out[k.strip().lower()] = v.strip()
    return out
def cast_names(cast='src/cast/cast.ts'):
    """NAMES of cast.ts: name -> id"""
    if not os.path.isfile(cast): return {}
    m = re.search(r'export const NAMES[^=]*=\s*\[(.*?)\];', open(cast, encoding='utf-8').read(), re.S)
    return {a.lower(): b.lower() for a, b in re.findall(r"\[\s*['\"]([^'\"]+)['\"]\s*,\s*['\"](\w+)['\"]\s*\]", m[1])} if m else {}
def voice_for(who, voices, names):
    if who in voices: return voices[who]
    i = names.get(who, who); return voices.get(i) or next((voices[n] for n, k in names.items() if k == i and n in voices), None)

# ---------------- sound
def read(path):
    with wave.open(path, 'rb') as w: n, width, r, raw = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.readframes(w.getnframes())
    if width != 2: sys.exit(f'{path} is not 16-bit PCM')
    return np.frombuffer(raw, '<i2').reshape(-1, n).mean(1) / 32768, r
def write(path, x, r):
    with wave.open(path, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(r); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
def loud(x, r):
    """(first, last second that sounds, level in dB of the parts that sound)"""
    n = max(1, int(r * .02)); m = len(x) // n
    if not m: return 0, 0, -90.0
    p = (x[:m * n].reshape(m, n) ** 2).mean(1); on = np.flatnonzero(p > max(p.max() * 10 ** -4, 1e-8))
    if not len(on): return 0, 0, -90.0
    return max(0, on[0] * .02 - .03), min(len(x) / r, (on[-1] + 1) * .02 + .06), 10 * np.log10(p[p > p.max() * 10 ** -2.5].mean() + 1e-12)

def even(y, r, over):
    """the peaks at most `over` dB above the level of the line, so the limiter at the end treats a crisp voice and a soft one alike and the levels between lines stay"""
    n = int(.004 * r); m = -(-len(y) // n)
    for _ in range(4):   # the level sinks with the peaks: again
        top = 10 ** ((loud(y, r)[2] + over) / 20); pk = np.abs(np.pad(y, (0, m * n - len(y)))).reshape(m, n).max(1); g = np.minimum(1, top / np.maximum(pk, 1e-9))
        g = np.min([np.pad(g, 2, mode='edge')[2 + k:2 + k + m] for k in (-2, -1, 0, 1, 2)], axis=0); y = y * np.interp(np.arange(len(y)), (np.arange(m) + .5) * n, np.convolve(np.pad(g, 1, mode='edge'), [.25, .5, .25], 'valid'))
    return y

def build(work):
    """lines/*.wav + the silences -> voice_raw.wav; fills in from (where the line begins in its recording), s and e (in voice_raw.wav)"""
    J = json.load(open(f'{work}/lines.json')); r = 24000; out = [np.zeros(int(LEAD_IN * r))]; t = LEAD_IN
    for x in J['items']:
        if 'quiet' in x: n = int(x['quiet'] * r); out.append(np.zeros(n)); t += n / r; continue
        y, rate = read(f"{work}/{x['file']}")
        if rate != r: sys.exit(f"{x['file']}: {rate} Hz, expected {r}")
        a, b, _ = loud(y[int(x.get('cut', 0) * r):], r); a, b = a + x.get('cut', 0), b + x.get('cut', 0); y = y[int(a * r):int(b * r)]
        if not len(y): sys.exit(f"line {x['n']} is silent: scene.py voice ... --redo {x['n']}")
        y = even(y, r, 11 - max(0, x['db'])); y = y * 10 ** ((-27 + x['db'] - loud(y, r)[2]) / 20); pk = np.abs(y).max(); y = y * min(1, .89 / pk)
        f = min(int(.008 * r), len(y) // 2); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
        x.update({'from': round(a, 3), 's': round(t, 3), 'e': round(t + len(y) / r, 3)}); out.append(y); t += len(y) / r
    out.append(np.zeros(int(LAST * r))); write(f'{work}/voice_raw.wav', np.concatenate(out), r); json.dump(J, open(f'{work}/lines.json', 'w'), ensure_ascii=False, indent=1); return J

def with_gaps(items, reveal, pause):
    """the silences for real: LINE_GAP between two lines, the written ones in its place, at least `pause` before the reveal"""
    out, held, before, said = [], 0.0, None, False
    for x in items:
        if 'quiet' in x: out.append(x); held += x['quiet']; before = x['beat']; continue
        gap = 0 if held or not said else LINE_GAP
        if said and x['beat'] == reveal and before != reveal: gap += max(0, (pause or 0) - (held + gap))
        if gap: out.append({'beat': x['beat'], 'quiet': round(gap, 3), 'gap': True})
        out.append(x); held, before, said = 0.0, x['beat'], True
    return out

def voice(marked, work, opt):
    items = parse_scene(open(marked, encoding='utf-8').read())
    if not items: sys.exit(f'{marked} has no line like  NARA (dry): "..."  : a NARRATOR script is recorded with tts.py')
    P = tts.profile(opt.get('profile', 'video-profile.md')); names = cast_names(opt.get('cast', 'src/cast/cast.ts')); voices = {**pairs(P.get('voices')), **pairs(opt.get('voices'))}
    teller = opt.get('voice') or voices.get('narrator') or voices.get('narator') or P.get('voice') or os.environ.get('TTS_VOICE', ''); lines = [x for x in items if 'text' in x]
    for n, x in enumerate(lines, 1): x['n'] = n; x['voice'] = voice_for(x['who'], voices, names) if x['who'] else teller
    need = list(dict.fromkeys(x['who'] or 'narrator' for x in lines if not x['voice']))
    if need: sys.exit('no voice for: ' + ', '.join(need) + f'. ASK THE USER which TTS voice each of them has, then write it into {opt.get("profile", "video-profile.md")}:\n  voices: ' + ', '.join(f'{w}=<voice>' for w in need if w != 'narrator') + ('\n  voice: <the narrator\'s>' if 'narrator' in need else ''))
    used = {}
    for x in lines: used.setdefault(x['voice'], []).append(x['who'] or 'narrator')
    for v, who in used.items():
        if len(set(who)) > 1: print(f'warning: {" and ".join(dict.fromkeys(who))} have the same voice ({v}): nobody can tell them apart')
    c = tts.choice(P, opt); model = c['model']; el = c['provider'] == 'elevenlabs' and not opt.get('cmd')
    if el:
        wrong = {x['who'] or 'narrator': x['voice'] for x in lines if not eleven.looks_like_id(x['voice'])}; odd = [x['n'] for x in lines if '[' in x['text']]
        if wrong: sys.exit('not an ElevenLabs voice id: ' + ', '.join(f'{k}={v}' for k, v in wrong.items()) + f'. ASK THE USER to pick: python3 src/engine/tools/scene.py voices --lang {c["lang"] or "<code>"} --search "<words>"')
        if odd: sys.exit(f'line {", ".join(map(str, odd))}: a direction inside the words. Put it into the brackets after the name, e.g.  NARA (laughing, out of breath): "..."')
        print(f"elevenlabs {model}, language {c['lang'] or 'not given (tts_language: in the profile)'}" + ('' if eleven.has_tags(model) else f'. {model} knows no audio tags: the intents only set the loudness'))
    plan, reveal, pause = plan_of(marked); redo = {int(x) for x in opt.get('redo', '').split(',') if x}
    os.makedirs(f'{work}/lines', exist_ok=True); sent = 0; seen = {}; todo = []; paid = []
    for x in lines:
        say, x['db'] = delivery(x['intent']); style = eleven.tag_of(x['intent'], model) if el else style_of(x['intent'])
        key = hashlib.sha1(json.dumps([x['text'], x['voice'], style, opt.get('cmd') or model] + ([c['lang'], c['sets']] if el else []), sort_keys=True).encode()).hexdigest()[:10]; seen[key] = k = seen.get(key, 0) + 1
        x.update(style=style, file=f'lines/{key}{f"-{k}" if k > 1 else ""}.wav'); have = os.path.exists(f"{work}/{x['file']}") and x['n'] not in redo
        print(f"{x['n']:3} {(x['who'] or 'narrator'):10} {x['voice']:12} {x['db']:+4.1f} dB  {'have it' if have else 'record '}  {x['text']}   {(style if el else say and f'[{say}]') or '[-]'}")
        if not have: todo.append(x)
    if el: print(f"to record: {len(todo)} of {len(lines)} lines, " + eleven.cost([f"{x['style']} {x['text']}".strip() for x in todo], model))
    if 'dry-run' in opt: print(f'{len(lines)} lines, one call each (nothing sent)'); return
    for x in todo:
        f, style = f"{work}/{x['file']}", x['style']; times_ = None
        tmp = f + '.part.wav'
        try:
            if opt.get('cmd'): subprocess.run(opt['cmd'], shell=True, check=True, env={**os.environ, 'TTS_TEXT': x['text'], 'TTS_VOICE': x['voice'], 'TTS_STYLE': style, 'TTS_OUT': tmp})
            elif el: mime, data, times_, n = eleven.speak(f"{style} {x['text']}".strip(), x['voice'], model, c['lang'], c['sets']); tts.write_wav(tmp, mime, data); paid.append(n)
            else:
                mime, data = tts.tts(x['text'], x['voice'], model, style); tts.write_wav(tmp, mime, data)
        except (SystemExit, subprocess.CalledProcessError) as e: sys.exit(f"{e}\nstopped at line {x['n']} of {len(lines)}. What is recorded is kept: run the same command again to go on")
        subprocess.run([FFMPEG, '-y', '-v', 'error', '-i', tmp, '-ac', '1', '-ar', '24000', '-c:a', 'pcm_s16le', f], check=True); os.remove(tmp); sent += 1
        if el: json.dump(times_, open(f[:-4] + '.json', 'w', encoding='utf-8'), ensure_ascii=False)
    if any(paid): print(f'the server counted {sum(n or 0 for n in paid)} for {len(paid)} lines')
    old = json.load(open(f'{work}/lines.json')) if os.path.exists(f'{work}/lines.json') else {'items': []}
    cut = {x['file']: x['cut'] for x in old['items'] if x.get('cut')}   # a direction that was cut out of a recording stays out
    for x in lines:
        if x['file'] in cut and x['n'] not in redo: x['cut'] = cut[x['file']]
    json.dump({'script': os.path.abspath(marked), 'items': with_gaps(items, reveal, pause)}, open(f'{work}/lines.json', 'w'), ensure_ascii=False); J = build(work); end = [x for x in J['items'] if 'text' in x][-1]['e']
    print(f'{work}/voice_raw.wav: {end:.1f} s, {len(lines)} lines ({sent} recorded now), {sum(len(x["text"].split()) for x in lines) / end:.2f} words/s in all\nnext: '
          + (f'scene.py align {q(work)} --tts-times <voice.wav>, or as a check of what was said: ' if all(own_times(work, x) for x in lines) else '') + f'whisper on it, then  scene.py align {q(work)} <whisper.json> <voice.wav>')

# ---------------- word times
def heard_in(J, H):
    """the heard words of each line, by the middle of the word, in seconds of its recording"""
    out = {}
    L = [x for x in J['items'] if 'text' in x]
    for w, s, e in H:
        m = (s + e) / 2; x = min(L, key=lambda x: 0 if x['s'] <= m <= x['e'] else min(abs(m - x['s']), abs(m - x['e'])))
        if x['s'] - .3 <= m <= x['e'] + .3: out.setdefault(x['n'], []).append((w, s - x['s'] + x['from'], e - x['s'] + x['from']))
    return out

def judge(x, H):
    """((middle of the last word before the line, end of its first word) when something is said before it, or None; complaint or None) for one line. A misheard word is no complaint: short lines are hard to hear"""
    a, b, st = [norm(t) for t in x['text'].split()], [norm(h[0]) for h in H], {norm(t) for t in x['style'].split()}
    if not H: return None, None
    between = lambda k: ((H[k - 1][1] + H[k - 1][2]) / 2, H[k][2] if k + 1 < len(H) else 1e9)   # whisper's times may lie half a second early
    M = [m for m in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks() if m.size]
    direction = sum(w in st and w not in a for w in b)
    if not M and direction >= 3:   # the direction, then a line whisper misheard ("mist" for "Missed."): the line begins after the last word of the direction
        D = [m for m in difflib.SequenceMatcher(a=[norm(t) for t in x['style'].split()], b=b, autojunk=False).get_matching_blocks() if m.size]; head = D[-1].b + D[-1].size
        if D[0].b == 0 and 0 < len(b) - head <= len(a) + 2: return between(head), None
    if not M:   # nothing recognised: whisper's ears, unless it is far too much, or the direction itself
        return None, f'heard "{" ".join(h[0] for h in H[:14])}"' if len(b) > 2 * len(a) + 3 or direction >= 3 else None
    head = max(0, M[0].b - M[0].a); tail = len(b) - (M[-1].b + M[-1].size) - (len(a) - (M[-1].a + M[-1].size)); lead = b[:head]
    if head >= 3 or head and sum(w in st for w in lead) * 2 >= head and len(H) > len(a): return between(head), None
    if tail >= 3: return None, f'says more than the script: "{" ".join(h[0] for h in H[-tail:])}"'
    if len(a) >= 4 and sum(m.size for m in M) < len(a) * .4: return None, f'heard "{" ".join(h[0] for h in H[:14])}"'
    return None, None

def quietest(path, lo, hi):
    """the middle of the last real pause (0.08 s; none: the longest) between two moments of a recording: whisper's word times are too rough to cut on"""
    y, r = read(path); n = int(r * .01); hi = min(hi, len(y) / r - .15); y = y[int(lo * r):int(hi * r)]; m = len(y) // n
    if m < 2: return (lo + hi) / 2
    p = (y[:m * n].reshape(m, n) ** 2).mean(1); low = p <= max(p.max() * 10 ** -3.5, p.min() * 2); best, i = (0, int(p.argmin())), 0
    while i < m:
        j = i
        while j < m and low[j]: j += 1
        if j - i > min(best[0], 7): best = (j - i, (i + j) // 2)
        i = j + 1
    return lo + best[1] * .01

def own_times(work, x):
    """the word times that came with this recording, in its seconds, or None. Only when they are the words of the line, one by one"""
    p = f"{work}/{x['file'][:-4]}.json"; W = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None
    return W if W and [w[0] for w in W] == x['text'].split() else None

def placed(x, W):
    """own_times on the timeline of voice_raw.wav"""
    off, lo, hi, out = x['s'] - x['from'], x['s'], x['e'], []
    for _, s, e in W: s = max(lo, min(s + off, hi - .04)); e = max(s + .04, min(e + off, hi)); out.append((s, e)); lo = s
    return out

def before(work, x, W):
    """seconds of sound before the first word"""
    y, r = read(f"{work}/{x['file']}"); n = int(r * .02); a = int(x['from'] * r); y = y[a:max(a, int(W[0][1] * r))]; m = len(y) // n
    return float((10 * np.log10((y[:m * n].reshape(m, n) ** 2).mean(1) + 1e-12) > loud(*read(f"{work}/{x['file']}"))[2] - 25).sum() * .02) if m else 0

def times(x, H):
    """a time for every word of the script in this line: the heard ones where they match, the others spread between them. Start and end are those of the recording"""
    toks = x['text'].split(); a, b = [norm(t) for t in toks], [norm(h[0]) for h in H]; off = x['s'] - x['from']; at = {}
    for m in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks():
        for k in range(m.size): at[m.a + k] = (H[m.b + k][1] + off, H[m.b + k][2] + off)
    lo, hi = x['s'] + .02, x['e'] - .05; out = [None] * len(toks); t, i = lo, 0
    while i < len(toks):
        if i in at: s, e = max(t, min(at[i][0], hi)), min(hi, at[i][1]); s = lo if i == 0 else s; e = hi if i == len(toks) - 1 else e; out[i] = (s, max(e, s + .04)); t = out[i][1]; i += 1; continue
        j = i
        while j < len(toks) and j not in at: j += 1
        stop = max(t + .06 * (j - i), min(hi, at[j][0]) if j < len(toks) else hi); size = [len(toks[k]) + 2 for k in range(i, j)]; s = t
        for k in range(i, j): e = s + (stop - t) * size[k - i] / sum(size); out[k] = (s, e); s = e
        t, i = stop, j
    return out

def align(work, heard, wav=None):
    """heard: whisper's json, or None = only the times of the TTS"""
    J = json.load(open(f'{work}/lines.json')); src = json.load(open(heard)) if heard else []
    if not heard:
        L = [x for x in J['items'] if 'text' in x]; lack = [x['n'] for x in L if not own_times(work, x)]
        if lack: sys.exit(f'line {", ".join(map(str, lack))}: no word times came with the recording. Run whisper on {q(work)}/voice_raw.wav, then scene.py align {q(work)} <whisper.json> <voice.wav>')
        for x in L:
            t = before(work, x, own_times(work, x)) if x['style'] else 0
            if t > .5: print(f"note: line {x['n']} \"{x['text']}\": {t:.1f} s of sound before the first word. A laugh or a breath is fine; if {x['style']} was read aloud: whisper + align <whisper.json> cuts it out, or --redo {x['n']}")
    H = [(w['word'].strip(), w['start'], w['end']) for g in src['segments'] for w in g.get('words', [])] if isinstance(src, dict) else [(x['w'], x['s'], x['e']) for x in src]
    got = heard_in(J, H); bad = []; cuts = 0
    for x in J['items']:
        if 'text' not in x: continue
        cut, why = judge(x, got.get(x['n'], []))
        if cut: cut = quietest(f"{work}/{x['file']}", *cut); x['cut'] = round(cut, 3); cuts += 1; got[x['n']] = [h for h in got[x['n']] if (h[1] + h[2]) / 2 >= cut]; print(f"line {x['n']}: the voice read its direction aloud first, {cut - x['from']:.1f} s cut out")
        if why: bad.append(x['n']); print(f"line {x['n']} ({x['who'] or 'narrator'}) should be \"{x['text']}\": {why}")
        if heard and not got.get(x['n']): print(f"note: line {x['n']} \"{x['text']}\": whisper heard nothing there; its words get the times of the recording. Listen to it")
    if cuts: json.dump(J, open(f'{work}/lines.json', 'w'), ensure_ascii=False); J = build(work)
    W = [{'w': w, 's': round(s, 3), 'e': round(e, 3), 'who': x['who'] or '', 'line': x['n']} for x in J['items'] if 'text' in x for w, (s, e) in zip(x['text'].split(), placed(x, own_times(work, x)) if own_times(work, x) else times(x, got.get(x['n'], [])))]
    json.dump(W, open(f'{work}/words.json', 'w'), ensure_ascii=False); print(f'{len(W)} words, {len({w["line"] for w in W})} lines -> {work}/words.json')
    if bad: sys.exit(f'FAIL: {len(bad)} line(s) are not the script: scene.py voice <marked.txt> {q(work)} --redo {",".join(map(str, bad))}, then whisper and align again')
    if wav: master(f'{work}/voice_raw.wav', wav)
    if cuts: print('a direction was cut out: whisper on voice_raw.wav and align once more, to hear that nothing of it is left')

def lufs(path, af='anull'):
    err = subprocess.run([FFMPEG, '-hide_banner', '-i', path, '-af', f'{af},ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.rsplit('Summary:', 1)[-1]
    return float(re.search(r'I:\s*(-?[\d.]+)', err)[1]), float(re.search(r'Peak:\s*(-?[\d.]+)', err)[1])
def master(src, out, want=-14.0, top=-1.5):
    """one gain for the whole voice and a limiter: loudnorm would level a whisper with a shout"""
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); g = want - lufs(src)[0]; af = lambda g: f'aresample=192000,volume={g:.2f}dB,alimiter=limit={10 ** ((top - .3) / 20):.4f}:attack=2:release=60:level=disabled,aresample=48000'
    for _ in range(3): i, _pk = lufs(src, af(g)); g += want - i
    subprocess.run([FFMPEG, '-y', '-v', 'error', '-i', src, '-af', af(g), '-ar', '48000', '-c:a', 'pcm_s16le', out], check=True); i, pk = lufs(out)
    print(f'{out}: {i:.1f} LUFS, peak {pk:.1f} dBTP')

if __name__ == '__main__':
    a = sys.argv[1:]; opt, files, i = {}, [], 1
    if len(a) < 3 and a[:1] != ['voices'] or a[0] not in ('voice', 'align', 'voices'): sys.exit(__doc__)
    while i < len(a):
        k = a[i][2:]
        if not a[i].startswith('--'): files.append(a[i])
        elif k in ('dry-run', 'tts-times', 'mine'): opt[k] = '1'
        elif k in ('profile', 'voices', 'voice', 'model', 'cmd', 'redo', 'cast', 'provider', 'lang', 'search', 'gender', 'limit') and i + 1 < len(a): opt[k] = a[i + 1]; i += 1
        else: sys.exit(f'unknown or incomplete option {a[i]}')
        i += 1
    if a[0] == 'voices': eleven.voices(opt); sys.exit()
    if a[0] == 'align' and 'tts-times' in opt: files.insert(1, None)
    if len(files) < 2: sys.exit(__doc__)
    voice(files[0], files[1], opt) if a[0] == 'voice' else align(*files[:3])
