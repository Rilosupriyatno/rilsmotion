#!/usr/bin/env python3
"""Tests of the ElevenLabs side of tts.py and scene.py. No network, no key, no credits: urlopen is replaced.   python3 src/engine/tools/test_eleven.py   (needs ffmpeg)"""
import base64, contextlib, io, json, os, sys, tempfile, unittest, urllib.error
from unittest import mock
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import eleven, episode, scene, tts

A, B, N = 'AAAAAAAAAAAAAAAAAAAA', 'BBBBBBBBBBBBBBBBBBBB', 'NNNNNNNNNNNNNNNNNNNN'
SCRIPT = '[hook] NARRATOR (dry): "One rule, on this street."\n[dare] LEAD (meremehkan): "Kamu duluan."\n[silent 1s]\nPARTNER: "Gladly."\n'
STEP, TAG_S = .06, .2      # seconds per character, per tag

class Answer(io.BytesIO):
    headers = {'x-character-count': '10'}
def server(sent, **over):
    """answers like the API: a tone per word, character times with the tag in them"""
    def urlopen(req, timeout=0):
        body = json.loads(req.data) if req.data else None; sent.append((req.full_url, body, dict(req.header_items())))
        if not body: return Answer(json.dumps(over['get']).encode())
        t, C, S, E, tag = .1, [], [], [], False
        for c in body['text']:
            tag |= c == '['; d = TAG_S / max(1, body['text'].find(']') + 1) if tag else STEP; C.append(c); S.append(round(t, 4)); E.append(round(t + d, 4)); t += d; tag &= c != ']'
        x = np.zeros(int((t + .2) * 24000)); k = np.arange(len(x)) / 24000
        for c, s, e in zip(C[body['text'].find(']') + 1:], S[body['text'].find(']') + 1:], E[body['text'].find(']') + 1:]):
            if not c.isspace(): x[int(s * 24000):int(e * 24000)] = .3
        d = {'audio_base64': base64.b64encode((x * np.sin(k * 1400) * 32767).astype('<i2').tobytes()).decode(), 'alignment': {'characters': C, 'character_start_times_seconds': S, 'character_end_times_seconds': E}}
        return Answer(json.dumps({**d, **over}).encode())
    return urlopen

class Eleven(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory(); self.d = self.dir.name; self.sent = []; self.addCleanup(self.dir.cleanup)
        self.file('p.md', f'---\nlanguage: Bahasa Indonesia, informal\nvoice: {N}\nvoices: lead={A}, partner={B}\ntts_provider: elevenlabs\ntts_settings: stability=0.4\n---\n'); self.file('s.txt', SCRIPT)
        env = {k: v for k, v in os.environ.items() if k != 'TTS_VOICE'}; self.patch(mock.patch.dict(os.environ, {**env, 'ELEVENLABS_API_KEY': 'k-test'}, clear=True)); self.net()
    def patch(self, p): p.start(); self.addCleanup(p.stop)
    def net(self, **over): self.patch(mock.patch('urllib.request.urlopen', server(self.sent, **over)))
    def file(self, name, text): open(f'{self.d}/{name}', 'w', encoding='utf-8').write(text); return f'{self.d}/{name}'
    def run_(self, f, *a, **k):
        o = io.StringIO()
        with contextlib.redirect_stdout(o): f(*a, **k)
        return o.getvalue()
    def record(self, **opt): return self.run_(scene.voice, f'{self.d}/s.txt', f'{self.d}/w', {'profile': f'{self.d}/p.md', 'cast': '', **opt})
    def words(self): return json.load(open(f'{self.d}/w/words.json', encoding='utf-8'))

    def test_request(self):
        url, b = eleven.request('[marah] Halo', A, lang='id', sets={'stability': .4})
        self.assertEqual(url, f'https://api.elevenlabs.io/v1/text-to-speech/{A}/with-timestamps?output_format=pcm_24000')
        self.assertEqual(b, {'text': '[marah] Halo', 'model_id': 'eleven_v4', 'language_code': 'id', 'voice_settings': {'stability': .4}})
        self.assertEqual(eleven.request('[marah] Halo', A, 'eleven_multilingual_v2', 'id')[1], {'text': 'Halo', 'model_id': 'eleven_multilingual_v2'})      # no tags, no language there
    def test_language(self):
        for t, c in {'id': 'id', 'pt-BR': 'pt', 'Bahasa Indonesia, informal': 'id', 'English': 'en', 'English, some Indonesian': 'en', '': '', 'Klingon': ''}.items(): self.assertEqual(eleven.language(t), c)
    def test_word_times_without_tags(self):
        text = '[low, tired] Ya. [laughs]Dia - pergi!'; al = {'characters': list(text), 'character_start_times_seconds': [i / 10 for i in range(len(text))], 'character_end_times_seconds': [(i + 1) / 10 for i in range(len(text))]}
        W = eleven.word_times(al); self.assertEqual([w[0] for w in W], ['Ya.', 'Dia', '-', 'pergi!']); self.assertEqual(W[0][1:], [1.3, 1.6]); self.assertEqual(' '.join(w[0] for w in W), eleven.spoken(text)); self.assertIsNone(eleven.word_times(None))
    def test_no_key(self):
        with mock.patch.dict(os.environ, {'ELEVENLABS_API_KEY': ''}), self.assertRaises(SystemExit) as e: self.record()
        self.assertIn('export ELEVENLABS_API_KEY', str(e.exception)); self.assertFalse(self.sent)
    def test_errors(self):
        def refuse(req, timeout=0): self.sent.append(1); raise urllib.error.HTTPError(req.full_url, 401, '', {}, io.BytesIO(b'{"detail":{"status":"quota_exceeded"}}'))
        with mock.patch('urllib.request.urlopen', refuse), self.assertRaises(SystemExit) as e: eleven.speak('Halo', A)
        self.assertIn('used up', str(e.exception)); self.assertNotIn('k-test', str(e.exception)); self.assertEqual(len(self.sent), 1)
    def test_scene(self):
        o = self.record(**{'dry-run': '1'}); self.assertFalse(self.sent); self.assertIn('credits', o); self.assertIn('[meremehkan]', o)
        self.record(); self.assertEqual([(u.split('/')[5], b['text'], b['language_code']) for u, b, _ in self.sent], [(N, '[dry] One rule, on this street.', 'id'), (A, '[meremehkan] Kamu duluan.', 'id'), (B, 'Gladly.', 'id')])
        self.assertIn('0 of 3', self.record()); self.assertEqual(len(self.sent), 3)      # nothing is paid twice
        self.run_(scene.align, f'{self.d}/w', None); W = self.words(); self.assertEqual([w['w'] for w in W], ['One', 'rule,', 'on', 'this', 'street.', 'Kamu', 'duluan.', 'Gladly.'])
        L = [x for x in json.load(open(f'{self.d}/w/lines.json'))['items'] if 'text' in x]
        for w in W: x = L[w['line'] - 1]; self.assertTrue(x['s'] <= w['s'] < w['e'] <= x['e'])
        self.assertTrue(all(a['e'] <= b['s'] + .001 for a, b in zip(W, W[1:]))); self.assertAlmostEqual(W[6]['s'] - W[5]['s'], 5 * STEP, delta=.01)      # the voice's own times
        self.record(redo='2'); self.assertEqual(len(self.sent), 4)
        self.file('p.md', open(f'{self.d}/p.md').read().replace('0.4', '0.6')); self.assertIn('3 of 3', self.record(**{'dry-run': '1'}))      # other settings, other sound
    def test_spoken_tag_is_cut(self):
        self.record(); L = [x for x in json.load(open(f'{self.d}/w/lines.json'))['items'] if 'text' in x]; H = []
        for x in L:
            own = [(w, s - x['from'] + x['s'], e - x['from'] + x['s']) for w, s, e in scene.own_times(f'{self.d}/w', x)]
            H += ([('meremehkan', x['s'] - .02, x['s'] + .05)] if x['n'] == 2 else []) + own
        h = self.file('h.json', json.dumps([{'w': w, 's': s, 'e': e} for w, s, e in H])); o = self.run_(scene.align, f'{self.d}/w', h)
        self.assertIn('line 2: the voice read its direction aloud', o); self.assertNotIn('meremehkan', [w['w'] for w in self.words()])
    def test_without_times_whisper_is_needed(self):
        self.net(alignment=None); self.record()
        with self.assertRaises(SystemExit) as e: self.run_(scene.align, f'{self.d}/w', None)
        self.assertIn('whisper', str(e.exception))
    def test_refused_before_sending(self):
        for script, why in ((SCRIPT.replace('Gladly.', 'Glad [low voice] ly.'), 'direction inside'), (SCRIPT, 'not an ElevenLabs voice id')):
            self.file('s.txt', script)
            with self.assertRaises(SystemExit) as e: self.record(**({'voices': 'partner=Kore'} if script == SCRIPT else {}))
            self.assertIn(why, str(e.exception))
        self.assertFalse(self.sent)
    def test_gemini_is_as_before(self):
        self.file('p.md', 'voice: Kore\nvoices: lead=Puck, partner=Zephyr\n'); o = self.record(**{'dry-run': '1'}); self.assertNotIn('credits', o); self.assertNotIn('elevenlabs', o)
        self.assertEqual(tts.choice(tts.profile(f'{self.d}/p.md'), {}), {'provider': 'gemini', 'model': 'gemini-3.8-flash-tts', 'lang': '', 'sets': {}})
    def test_only_when_the_profile_says_so(self):
        """a key in the environment changes nothing (setUp puts one there)"""
        for text in ('', 'tts_provider: none', 'tts_provider: gemini', 'tts_provider: <gemini or elevenlabs>'): self.assertEqual(tts.choice(tts.profile(self.file('d.md', text)), {})['provider'], 'gemini')
    def test_narrator(self):
        out, wj, s = f'{self.d}/v.wav', f'{self.d}/words.json', self.file('n.txt', 'Dia datang. [tertawa] Lalu pergi.'); P = tts.profile(f'{self.d}/p.md'); c = tts.choice(P, {}); text = open(s).read()
        self.run_(tts.narrate_eleven, out, text, N, c, {'dry-run': '1'}); self.assertFalse(self.sent)
        for _ in range(2): self.run_(tts.narrate_eleven, out, text, N, c, {'words': wj})
        self.assertEqual(len(self.sent), 1); self.assertEqual([w['w'] for w in json.load(open(wj))], ['Dia', 'datang.', 'Lalu', 'pergi.']); self.assertEqual(episode.script_words(s), ['Dia', 'datang.', 'Lalu', 'pergi.'])
    def test_voices(self):
        self.net(get={'voices': [{'voice_id': A, 'name': 'Sari', 'description': 'Hangat\ndan  tenang', 'gender': 'female', 'preview_url': 'https://x/y.mp3', 'free_users_allowed': False}], 'has_more': True})
        o = self.run_(eleven.voices, {'lang': 'Indonesia', 'search': 'hangat tenang'}); self.assertIn('/v1/shared-voices?', self.sent[0][0]); self.assertIn('language=id', self.sent[0][0]); self.assertIn('search=hangat+tenang', self.sent[0][0])
        for x in (A, 'Sari', 'Hangat dan tenang', 'https://x/y.mp3', 'paid plans only', 'THE USER'): self.assertIn(x, o)

if __name__ == '__main__': unittest.main(warnings='ignore')
