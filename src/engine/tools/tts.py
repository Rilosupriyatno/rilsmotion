#!/usr/bin/env python3
"""ENGINE tool: narration with Google Gemini text-to-speech (the same "Generate speech" voices as AI Studio).

  python3 tts.py <out.wav> <script.txt> --voice <name> [--model gemini-3.8-flash-tts] [--style "..."]

One call per script file. Read the WHOLE video in one call (acts separated by a blank line), then whisper + episode.py split: one take = one consistent voice.
The key is read from GEMINI_API_KEY, or from the file named in GEMINI_KEY_FILE (a line GEMINI_API_KEY=...). Never put the key in the repo.
Cost: use a *flash* TTS model. It is inside the free tier of a project without billing; a 429 error means the free
quota is used up (nothing is charged), so wait and run again. Pro TTS models are not free.
The model sometimes reads the style instruction aloud before the script, also this short English one. So after whisper always run
`episode.py check <out.wav> <words.json> <script.txt> --trim`: it compares what was said with the script and cuts it out. --style "" sends no instruction.
"""
import base64, json, os, sys, time, urllib.request, urllib.error
from shlex import quote
from episode import dur as seconds

# English and short: a long or non-English instruction is read aloud more often. `episode.py check` finds it when it happens.
STYLE = 'Read aloud in a warm, witty storyteller tone at a natural, lively pace:'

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

if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2: sys.exit(__doc__)
    opt = lambda k, d: a[a.index(k) + 1] if k in a else d
    out, src = a[0], a[1]
    voice = opt('--voice', os.environ.get('TTS_VOICE', ''))
    if not voice: sys.exit('pick a voice: --voice <name> or TTS_VOICE (your profile names it)')
    text = open(src, encoding='utf-8').read().strip()
    mime, data = tts(text, voice, opt('--model', 'gemini-3.8-flash-tts'), opt('--style', STYLE))
    write_wav(out, mime, data)
    dur = seconds(out)
    print(f'{out}: {dur:.1f} s, {len(text.split())} words, {len(text.split()) / max(dur, 1e-6):.2f} words/s\nnext: whisper, then episode.py check {quote(out)} <words.json> {quote(src)} --trim (was only the script read?)')
