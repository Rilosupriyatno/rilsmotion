"""ENGINE module: ElevenLabs as text-to-speech, for tts.py (one narrator) and scene.py (a voice per character). Chosen in the profile: `tts_provider: elevenlabs`.

The key is read from the environment variable ELEVENLABS_API_KEY and from nowhere else: never put it in the profile, a script or git.
Voices are voice ids (scene.py voices ... lists them; the user picks). Every request spends credits of the account, so every recording is kept and never asked for twice.
The answer comes with a time for every character, so whisper is not needed for the word times. API: https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps
"""
import base64, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

API = 'https://api.elevenlabs.io'
MODEL = 'eleven_v4'
RATE = 24000        # pcm_24000: every plan has it, and scene.py works at this rate
TAG = re.compile(r'\[[^\[\]]*\]')      # an inline audio tag: [whispers], [meremehkan]. A direction, never spoken
NO_KEY = '''no ELEVENLABS_API_KEY in the environment (the profile says tts_provider: elevenlabs).
ASK THE USER to make a key at https://elevenlabs.io/app/settings/api-keys and to set it themselves in the shell this runs in:
  export ELEVENLABS_API_KEY=<the key>          (to keep it: that line in ~/.zshrc or ~/.bashrc, then a new shell)
Never write it into the profile, a script or a file of the project.'''
LANGS = {'indonesia': 'id', 'english': 'en', 'inggris': 'en', 'malay': 'ms', 'melayu': 'ms', 'javanese': 'jv', 'jawa': 'jv', 'spanish': 'es', 'español': 'es', 'portuguese': 'pt', 'french': 'fr', 'français': 'fr',
         'german': 'de', 'deutsch': 'de', 'italian': 'it', 'dutch': 'nl', 'japanese': 'ja', 'jepang': 'ja', 'korean': 'ko', 'korea': 'ko', 'chinese': 'zh', 'mandarin': 'zh', 'hindi': 'hi', 'arabic': 'ar', 'arab': 'ar',
         'turkish': 'tr', 'russian': 'ru', 'polish': 'pl', 'vietnamese': 'vi', 'thai': 'th', 'filipino': 'fil', 'tagalog': 'fil', 'swedish': 'sv', 'ukrainian': 'uk'}

def key():
    k = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    return k or sys.exit(NO_KEY)

def language(text):
    """'id' or 'Bahasa Indonesia, informal' -> 'id'; '' when it is not clear (then no language is sent and the model listens to the text)"""
    t = (text or '').strip().lower()
    if re.fullmatch(r'[a-z]{2,3}(-[a-z]{2})?', t): return t.split('-')[0]
    at = [(t.index(n), c) for n, c in LANGS.items() if n in t]
    return min(at)[1] if at else ''

def has_tags(model): return bool(re.search(r'_v[34]', model))      # older models read a tag aloud
def tag_of(intent, model=MODEL):
    """the intent of a script line, as it is written, as an inline tag: 'meremehkan' -> '[meremehkan]'"""
    t = ' '.join(re.sub(r'[\[\]]', ' ', intent or '').split())
    return f'[{t}]' if t and has_tags(model) else ''
def spoken(text): return ' '.join(TAG.sub(' ', text).split())
def looks_like_id(voice): return bool(re.fullmatch(r'[A-Za-z0-9]{16,40}', voice or ''))

def settings(text):
    """'stability=0.4, similarity_boost=0.8' -> numbers for voice_settings; {} = the settings saved with the voice"""
    out = {}
    for x in filter(None, (x.strip() for x in re.split(r'[,;]', re.sub(r'[{}"\']', '', text or '')))):
        k, _, v = (y.strip() for y in (x.partition('=') if '=' in x else x.partition(':')))
        if k == 'use_speaker_boost' and v.lower() in ('true', 'false'): out[k] = v.lower() == 'true'; continue
        try: out[k] = float(v)
        except ValueError: sys.exit(f'tts_settings: "{x}" is not <name>=<number> (stability, similarity_boost; older models also style, speed)')
        if k not in ('stability', 'similarity_boost', 'style', 'speed', 'clone_strength'): sys.exit(f'tts_settings: ElevenLabs has no setting "{k}"')
    return out

def request(text, voice, model=MODEL, lang='', sets=None):
    """(url, body) of one recording"""
    body = {'text': text if has_tags(model) else spoken(text), 'model_id': model}
    if lang and 'multilingual_v2' not in model: body['language_code'] = lang      # that model refuses it
    if sets: body['voice_settings'] = sets
    return f'{API}/v1/text-to-speech/{urllib.parse.quote(voice, safe="")}/with-timestamps?output_format=pcm_{RATE}', body

HINTS = [('quota_exceeded', 'the credits of the account are used up'), ('paid_plan_required', 'a free plan cannot use Voice Library voices over the API: choose one of `scene.py voices --mine`, or a paid plan'),
         ('voice_not_found', 'no such voice for this account: is it an id (scene.py voices), and was a library voice added to "My Voices"?'), ('invalid_api_key', 'ELEVENLABS_API_KEY is wrong or was revoked'),
         ('missing_permissions', 'the key lacks a permission: allow "Text to Speech" and "Voices: read" where it was made')]
def call(url, body=None):
    """(answer, headers). Only what was certainly not carried out is sent again: anything else could be paid twice"""
    for attempt in range(5):
        req = urllib.request.Request(url, json.dumps(body).encode() if body else None, {'xi-api-key': key(), 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=600) as r: return json.load(r), r.headers
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:500]
            if e.code in (429, 503) and attempt < 4: print(f'  HTTP {e.code}, again in {10 * (attempt + 1)} s: {msg[:120]}'); time.sleep(10 * (attempt + 1)); continue
            hint = next((h for k, h in HINTS if k in msg), 'the key was refused' if e.code == 401 else 'the plan does not allow this' if e.code == 402 else '')
            sys.exit(f'ElevenLabs HTTP {e.code}{": " + hint if hint else ""}\n{msg}')
        except (urllib.error.URLError, TimeoutError) as e: sys.exit(f'ElevenLabs cannot be reached: {getattr(e, "reason", e)}')

def word_times(al):
    """the character times of the answer -> [[word, start, end], ...] without the tags; None when there are none"""
    if not al or not al.get('characters'): return None
    C = list(zip(al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']))
    C = [(c, s, e) for x, s, e in C for c in x]      # one position per character, so a match in the text is a place in C
    text = ''.join(c for c, _, _ in C); gone = {i for m in TAG.finditer(text) for i in range(*m.span())}; out, open_ = [], False
    for i, (c, s, e) in enumerate(C):
        if i in gone or c.isspace(): open_ = False; continue
        if open_: out[-1][0] += c; out[-1][2] = round(e, 3)
        else: out.append([c, round(s, 3), round(e, 3)]); open_ = True
    return out or None

def speak(text, voice, model=MODEL, lang='', sets=None):
    """(mime, sound, words with times or None, credits the server counted or None)"""
    d, head = call(*request(text, voice, model, lang, sets))
    if not d.get('audio_base64'): sys.exit('ElevenLabs sent no sound')
    n = head.get('character-cost') or head.get('x-character-count')
    return f'audio/L16;rate={RATE}', base64.b64decode(d['audio_base64']), word_times(d.get('alignment')), int(n) if n and str(n).isdigit() else None

def cost(texts, model=MODEL):
    n = sum(map(len, texts)); per = .5 if re.search('flash|turbo|conversational', model) else 1
    return f'{n} characters with their tags = about {round(n * per)} credits ({model}: {per:g} per character; a library voice with a rate of its own costs more)'

# ---------------- choosing a voice
def voices(opt):
    """scene.py voices: prints what the user can choose from"""
    lang, limit = language(opt.get('lang', '')), int(opt.get('limit', 20)); q = {'page_size': max(1, min(100, limit)), 'search': opt.get('search'), 'language': lang, 'gender': opt.get('gender')}
    if opt.get('lang') and not lang: sys.exit(f'--lang {opt["lang"]}: write the two letters, e.g. id')
    if 'mine' in opt: q.pop('language'); path = '/v2/voices'      # its language label is often missing: the search words do it
    else: q['sort'] = 'usage_character_count_1y'; path = '/v1/shared-voices'
    d, _ = call(f'{API}{path}?' + urllib.parse.urlencode({k: v for k, v in q.items() if v})); L = d.get('voices', [])[:limit]; one = lambda t, n=200: ' '.join(str(t or '').split())[:n]
    for v in L:
        lab = {**(v.get('labels') or {}), **{k: v[k] for k in ('gender', 'age', 'accent', 'descriptive', 'use_case', 'language') if v.get(k)}}
        extra = [x for x in ('paid plans only' if v.get('free_users_allowed') is False else '', f'costs x{v["rate"]:g}' if (v.get('rate') or 1) != 1 else '') if x]
        print(f"{v['voice_id']}  {one(v.get('name'), 60)}  ({', '.join(one(x, 30) for x in dict.fromkeys(lab.values()) if x)}){'  ' + ', '.join(extra) if extra else ''}\n    {one(v.get('description')) or '-'}\n    listen: {v.get('preview_url') or '-'}")
    print(f'{len(L)} voices{" (there are more: --limit, other --search words)" if d.get("has_more") else ""}. THE USER listens and picks, then into video-profile.md:  voices: <name>=<voice id>, ...   voice: <the narrator\'s id>'
          + ('' if 'mine' in opt else '\nThese are Voice Library voices: paid plans only over the API. If one is refused, the user adds it to "My Voices" on elevenlabs.io first. --mine = the voices of the account'))
