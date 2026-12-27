"""Word-timestamped transcript with faster-whisper, written in openai-whisper's JSON shape.

  python fw_transcribe.py <audio.wav> <out.json> [--model medium] [--device cuda|cpu] [--lang en]

Output: {"text": ..., "segments": [{"start", "end", "text", "words": [{"word", "start", "end"}]}]},
so `episode.py words <out.json> <words.json>` works unchanged.
On a GPU use its own venv (Python 3.12; faster-whisper, nvidia-cublas-cu12, nvidia-cudnn-cu12==9.*, av<16). No GPU: --device cpu --model small.
"""
import glob, json, os, sys
if os.name == 'nt':   # pip's nvidia-cublas-cu12 / nvidia-cudnn-cu12 put their DLLs in site-packages/nvidia/*/bin
    import site
    for b in glob.glob(os.path.join(site.getsitepackages()[-1], 'nvidia', '*', 'bin')):
        os.add_dll_directory(b); os.environ['PATH'] = b + os.pathsep + os.environ['PATH']
from faster_whisper import WhisperModel

a = sys.argv[1:]
if len(a) < 2: sys.exit(__doc__)
opt = lambda k, d: a[a.index(k) + 1] if k in a else d
device = opt('--device', 'cuda')
model = WhisperModel(opt('--model', 'medium'), device=device, compute_type='float16' if device == 'cuda' else 'int8')
segs, _ = model.transcribe(a[0], language=opt('--lang', 'en'), word_timestamps=True)
out = []
for s in segs:
    out.append({'start': s.start, 'end': s.end, 'text': s.text,
                'words': [{'word': w.word, 'start': w.start, 'end': w.end} for w in (s.words or [])]})
json.dump({'text': ''.join(s['text'] for s in out), 'segments': out}, open(a[1], 'w', encoding='utf-8'), ensure_ascii=False)
print(f"{a[1]}: {len(out)} segments, {sum(len(s['words']) for s in out)} words")
