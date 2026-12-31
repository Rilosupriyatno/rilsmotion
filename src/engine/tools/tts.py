#!/usr/bin/env python3
"""ENGINE tool: narration by one voice, with Google Gemini text-to-speech (the same "Generate speech" voices as AI Studio) or ElevenLabs.

  python3 tts.py <out.wav> <script.txt> [--voice <name or id>] [--model ...] [--style "..."] [--profile video-profile.md] [--provider gemini|elevenlabs] [--dry-run]
  ElevenLabs only: [--words <words.json>] [--lang id] [--again]

Which one: `tts_provider:` in the profile (left out = gemini). Voice: --voice, TTS_VOICE, or `voice:` in the profile.
One call per script file. Read the WHOLE video in one call (acts separated by a blank line), then the word times + episode.py split: one take = one consistent voice.
--dry-run: voice, model, number of characters; nothing is sent.

gemini: the key is read from GEMINI_API_KEY, or from the file named in GEMINI_KEY_FILE (a line GEMINI_API_KEY=...). Never put the key in the repo.
Cost: use a *flash* TTS model. It is inside the free tier of a project without billing; a 429 error means the free
quota is used up (nothing is charged), so wait and run again. Pro TTS models are not free.
The model sometimes reads the style instruction aloud before the script, also this short English one. So after whisper always run
`episode.py check <out.wav> <words.json> <script.txt> --trim`: it compares what was said with the script and cuts it out. --style "" sends no instruction.

elevenlabs: the key is read from ELEVENLABS_API_KEY only. Model eleven_v4 (`tts_model:`), voice = a voice id. The script may hold inline audio tags ([whispers], [tertawa]): they direct the voice and are not spoken; --style "warm" puts one
in front. --words writes the word times that come with the sound, without the tags: whisper is then only a check. A recording is kept in tts_cache/ next to <out.wav>: the same text, voice, model and settings are not paid again (--again = a new take).
"""
import base64, hashlib, json, os, re, shutil, sys, time, urllib.request, urllib.error
from shlex import quote
import eleven
from episode import dur as seconds

# English and short: a long or non-English instruction is read aloud more often. `episode.py check` finds it when it happens.
STYLE = 'Read aloud in a warm, witty storyteller tone at a natural, lively pace:'

MODELS = {'gemini': 'gemini-3.8-flash-tts', 'elevenlabs': eleven.MODEL}

def profile(path):
    """the lines of the profile that are about the voice. Not there, empty, `none` or still <a hint> = ''"""
    v = dict.fromkeys(('voice', 'voices', 'language', 'tts_provider', 'tts_model', 'tts_language', 'tts_settings'), '')
    for l in open(path, encoding='utf-8') if path and os.path.isfile(path) else []:
        m = re.match(r'\s*(\w+)\s*:\s*(.*)$', l)
        if m and m[1] in v: v[m[1]] = '' if m[2].strip().lower() in ('', 'none', '-') or m[2].startswith('<') else m[2].strip()
    return v
def choice(P, opt):
    """which TTS: {'provider', 'model', 'lang', 'sets'}; the command line wins over the profile"""
    p = (opt.get('provider') or P['tts_provider'] or 'gemini').strip('"\'').lower()
    if p not in MODELS: sys.exit(f'tts_provider {p}: this tool knows ' + ' and '.join(MODELS))
    same = p == (P['tts_provider'].strip('"\'').lower() or 'gemini')      # tts_model belongs to the provider of the profile
    c = {'provider': p, 'model': opt.get('model') or same and P['tts_model'] or MODELS[p], 'lang': '', 'sets': {}}
    if p == 'elevenlabs': c.update(lang=eleven.language(opt.get('lang') or P['tts_language'] or P['language']), sets=eleven.settings(P['tts_settings']))
    return c

def key():
    if os.environ.get('GEMINI_API_KEY'): return os.environ['GEMINI_API_KEY']
    p = os.path.expanduser(os.environ.get('GEMINI_KEY_FILE', ''))
    for line in (open(p) if p else []):
        if line.startswith('GEMINI_API_KEY='): return line.split('=', 1)[1].strip()
    sys.exit('no GEMINI_API_KEY (set GEMINI_API_KEY, or GEMINI_KEY_FILE=<path>)')

def tts(text, voice, model, style):
    body = {'contents': [{'parts': [{'text': f'{style}\n\n{text}' if style else text}]}],
            'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voice}}}}}
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
    for attempt in range(6):
        req = urllib.request.Request(url, json.dumps(body).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': key()})
        try:
            with urllib.request.urlopen(req, timeout=600) as r: d = json.load(r)
            part = d['candidates'][0]['content']['parts'][0]['inlineData']
            return part['mimeType'], base64.b64decode(part['data'])
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            if e.code in (429, 500, 503) and attempt < 5: print(f'  HTTP {e.code}, retry in {20 * (attempt + 1)} s: {msg[:120]}'); time.sleep(20 * (attempt + 1)); continue
            sys.exit(f'HTTP {e.code}: {msg}')
        except (KeyError, IndexError) as e:
            if attempt < 5: print('  empty answer, retry'); time.sleep(5); continue
            sys.exit(f'no audio in the answer: {e}')

def write_wav(out, mime, data):
    if data[:4] == b'RIFF': open(out, 'wb').write(data); return
    rate = int(mime.split('rate=')[1].split(';')[0]) if 'rate=' in mime else 24000   # raw L16 PCM, mono
    import wave
    with wave.open(out, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(data)

def narrate_eleven(out, text, voice, c, opt):
    text = ' '.join(x for x in (eleven.tag_of(opt.get('style'), c['model']), text) if x); tags = eleven.TAG.findall(text)
    k = hashlib.sha1(json.dumps([text, voice, c['provider'], c['model'], c['lang'], c['sets']], sort_keys=True).encode()).hexdigest()[:10]
    d = os.path.join(os.path.dirname(os.path.abspath(out)), 'tts_cache'); wav, meta = f'{d}/{k}.wav', f'{d}/{k}.json'; have = os.path.exists(wav) and os.path.exists(meta) and 'again' not in opt
    print(f"elevenlabs {c['model']}, voice {voice}, language {c['lang'] or 'not given'}: {'have it, 0 credits' if have else eleven.cost([eleven.request(text, voice, c['model'])[1]['text']], c['model'])}")
    if tags: print(f"directions, not spoken: {' '.join(dict.fromkeys(tags))}" + ('' if eleven.has_tags(c['model']) else f" (left out: {c['model']} would read them)"))
    if 'dry-run' in opt: print('nothing sent'); return False
    if not have:
        mime, data, W, n = eleven.speak(text, voice, c['model'], c['lang'], c['sets']); os.makedirs(d, exist_ok=True); write_wav(wav, mime, data)
        json.dump({'text': text, 'words': W, 'credits': n}, open(meta, 'w', encoding='utf-8'), ensure_ascii=False)
        if n is not None: print(f'the server counted {n}')
    shutil.copyfile(wav, out); W = json.load(open(meta, encoding='utf-8'))['words']
    if opt.get('words'):
        if W: json.dump([{'w': w, 's': s, 'e': e} for w, s, e in W], open(opt['words'], 'w', encoding='utf-8'), ensure_ascii=False); print(f"{len(W)} words with their times -> {opt['words']}")
        else: print(f"no word times came with the sound: {opt['words']} is not written, use whisper")
    return bool(W and opt.get('words'))

if __name__ == '__main__':
    a = sys.argv[1:]; files, opt, i = [], {}, 0
    while i < len(a):
        k = a[i][2:]
        if not a[i].startswith('--'): files.append(a[i])
        elif k in ('dry-run', 'again'): opt[k] = '1'
        elif k in ('voice', 'model', 'style', 'profile', 'provider', 'words', 'lang') and i + 1 < len(a): opt[k] = a[i + 1]; i += 1
        else: sys.exit(f'unknown or incomplete option {a[i]}')
        i += 1
    if len(files) != 2: sys.exit(__doc__)
    out, src = files; P = profile(opt.get('profile', 'video-profile.md')); c = choice(P, opt)
    voice = opt.get('voice') or os.environ.get('TTS_VOICE', '') or P['voice']
    if not voice: sys.exit('pick a voice: --voice <name>, TTS_VOICE, or `voice:` in the profile (the user chooses it)')
    text = open(src, encoding='utf-8').read().strip(); timed = False
    if c['provider'] == 'elevenlabs':
        if not eleven.looks_like_id(voice): sys.exit(f'"{voice}" is not an ElevenLabs voice id. ASK THE USER to pick one: python3 src/engine/tools/scene.py voices --lang {c["lang"] or "<code>"} --search "<words>"')
        timed = narrate_eleven(out, text, voice, c, opt)
    else:
        if opt.get('words'): sys.exit('--words: Gemini sends no word times, use whisper')
        if 'dry-run' in opt: print(f"gemini {c['model']}, voice {voice}: {len(text)} characters, one call (nothing sent)")
        else: mime, data = tts(text, voice, c['model'], opt.get('style', STYLE)); write_wav(out, mime, data)
    if 'dry-run' in opt: sys.exit()
    dur = seconds(out); n = len(eleven.spoken(text).split())
    print(f'{out}: {dur:.1f} s, {n} words, {n / max(dur, 1e-6):.2f} words/s\nnext: ' + (f'episode.py pause {quote(out)} {quote(opt["words"])} <marked.txt> <reveal beat>. Was a direction read aloud? Listen, or whisper + episode.py check on a copy' if timed
          else f'whisper, then episode.py check {quote(out)} <words.json> {quote(src)} --trim (was only the script read?)'))
