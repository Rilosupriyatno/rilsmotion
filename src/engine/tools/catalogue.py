#!/usr/bin/env python3
"""ENGINE tool: every piece of the asset library (src/engine/kits/assets) on one sheet, beside a person and a post that is 1.45 m high.
usage, in the project folder: python3 src/engine/tools/catalogue.py [out=out/catalogue.png] [act=_assets]
Renders the act (one second per piece, one frame of each) and puts the frames together with their names. For pieces of your own: copy
src/videos/_assets under another name, put your list in it, and give that name as act. The names come from the act's SHOT_START."""
import json, os, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
out, act = Path(sys.argv[1] if len(sys.argv) > 1 else 'out/catalogue.png'), sys.argv[2] if len(sys.argv) > 2 else '_assets'
COLS, W, H, TXT = 6, 480, 270, 46
bin_ = Path('node_modules/.bin')
js = f"""import {{SHOT_START}} from './src/videos/{act}/timeline'; import {{CATALOGUE}} from './src/engine/kits/assets/catalogue';
console.log(JSON.stringify(Object.entries(SHOT_START).sort((a, b) => a[1] - b[1]).map(([n]) => [n, CATALOGUE.find((e) => e.id === n)?.what ?? ''])));"""
r = subprocess.run([str(bin_ / 'tsx'), '-e', js], capture_output=True, text=True)
if r.returncode: sys.exit(r.stderr)
names = json.loads(r.stdout.strip().splitlines()[-1])
with tempfile.TemporaryDirectory() as d:
    r = subprocess.run([str(bin_ / 'remotion'), 'render', 'src/index.ts', 'Video', d, '--sequence', '--image-format=png', '--every-nth-frame=30', '--scale=0.5', '--log=error'], env={**os.environ, 'VIDEO': act, 'REMOTION_LOOK': 'full'})
    if r.returncode: sys.exit('the render failed')
    pics = [Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS) for p in sorted(Path(d).glob('*.png'))]
if len(pics) != len(names): sys.exit(f'{len(pics)} pictures for {len(names)} pieces')
def font(size):
    for f in ('/System/Library/Fonts/Helvetica.ttc', 'C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, size)
    return ImageFont.load_default()
F, G = font(18), font(11)
im = Image.new('RGB', (COLS * W, -(-len(pics) // COLS) * (H + TXT)), '#f4f0e8'); d = ImageDraw.Draw(im)
for i, (p, (n, what)) in enumerate(zip(pics, names)):
    x, y = i % COLS * W, i // COLS * (H + TXT); im.paste(p, (x, y)); d.text((x + 8, y + H + 5), n, fill='#241726', font=F)
    while what and d.textlength(what, G) > W - 16: what = what[:-2]
    d.text((x + 8, y + H + 28), what, fill='#5a5058', font=G)
out.parent.mkdir(parents=True, exist_ok=True); im.save(out); print(out)
