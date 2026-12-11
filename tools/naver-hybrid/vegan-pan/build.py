# 비건 사진 패닝 GIF: render.mjs 프레임(1720폭 사진)을 조각 JPG에 붙여 848폭으로 줄이고 GIF로 — 첫 프레임 0.6s · 끝(E안) 2.5s 멈춤
import sys, glob, os, subprocess
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__))
piece, off, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
base = Image.open(piece).convert('RGB'); H = round(base.height * 848 / 1720)
cd = os.path.join(S, 'c'); os.makedirs(cd, exist_ok=True)
for f in glob.glob(cd + '/*.png'): os.remove(f)
fs = sorted(glob.glob(S + '/f*.png'))
for i, f in enumerate(fs):
    b = base.copy(); b.paste(Image.open(f).convert('RGB'), (0, off)); b.resize((848, H), Image.LANCZOS).save(f'{cd}/c{i:03d}.png')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '10', '-i', f'{cd}/c%03d.png', '-vf', 'palettegen=max_colors=192:stats_mode=full', f'{S}/pal.png'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '10', '-i', f'{cd}/c%03d.png', '-i', f'{S}/pal.png', '-lavfi', 'paletteuse=dither=sierra2_4a', out], check=True)
b = bytearray(open(out, 'rb').read()); i = 13
if b[10] & 0x80: i += 3 * (2 ** ((b[10] & 7) + 1))
g = []
while b[i] != 0x3B:
    if b[i] == 0x21:
        if b[i + 1] == 0xF9: g.append(i)
        j = i + 2
    else:
        j = i + 10 + (3 * (2 ** ((b[i + 9] & 7) + 1)) if b[i + 9] & 0x80 else 0) + 1
    while b[j]: j += b[j] + 1
    i = j + 1
for k, p in enumerate(g):
    d = 60 if k == 0 else 250 if k == len(g) - 1 else 10
    b[p + 4], b[p + 5] = d & 255, d >> 8
open(out, 'wb').write(b); print(out, len(g), 'frames', round(len(b) / 1e6, 2), 'MB')
