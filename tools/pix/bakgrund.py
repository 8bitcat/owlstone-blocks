# -*- coding: utf-8 -*-
"""AI-himlar -> pixlar i spelets palett.

Tar en bild ur ai-ljud/ut-ob/bilder (kvall-*, natt-*; gjorda av ob_bilder.mjs på grafikkortet),
skalar ned till 264x300 (samma mått som bg_sky), kvantiserar till himmelsfärgerna i paletten P
med ordnad dither och skriver assets/abbey/ai_sky.png + ai_sky_night.png och manifest-ai.json.

    python tools/pix/bakgrund.py              # väljer första bilden av varje sort
    python tools/pix/bakgrund.py --val kvall=2 natt=1   # välj index (sorterat på filnamn)
    python tools/pix/bakgrund.py --av         # tar bort AI-himlarna (spelet faller tillbaka på bg_sky)
"""
import os, sys, glob, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
from common import *  # noqa
from PIL import Image

SRC = 'D:/GamesProjects/ai-ljud/ut-ob/bilder'
W, H = 264, 300
# färgerna himlen får använda (kvällshimmel, natt, lite moln/ljus)
PAL = {
    'kvall': ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'y1', 'y2', 'c1', 'c2', 'n1', 'n2', 'st2', 'st3', 'st4', 'mv', 'v1'],
    'natt': ['n1', 'n2', 'n3', 'n4', 'ink', 'ink2', 'k4', 'k5', 'k6', 'st2', 'st3', 'st4', 'y1', 'l1', 'w2', 'w3', 'white'],
}
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def quant(im, keys, amp=18):
    cols = [C[k][:3] for k in keys]
    im = im.convert('RGB')
    out = Image.new('RGBA', im.size)
    src, dst = im.load(), out.load()
    for y in range(im.height):
        for x in range(im.width):
            d = (BAYER[y % 4][x % 4] / 16 - 0.5) * amp
            r, g, b = (v + d for v in src[x, y])
            best = min(cols, key=lambda c: (c[0] - r) ** 2 * 0.3 + (c[1] - g) ** 2 * 0.59 + (c[2] - b) ** 2 * 0.11)
            dst[x, y] = best + (255,)
    return out


def fit(p):
    im = Image.open(p).convert('RGB')
    sc = max(W / im.width, H / im.height)
    im = im.resize((max(W, round(im.width * sc)), max(H, round(im.height * sc))), Image.LANCZOS)
    x = (im.width - W) // 2
    return im.crop((x, 0, x + W, H))   # behåll överkanten: himlen ritas från y=0


def main(argv):
    man = os.path.join(ASSETS, 'manifest-ai.json')
    if '--av' in argv:
        for n in ('ai_sky', 'ai_sky_night'):
            p = os.path.join(ASSETS, 'abbey', n + '.png')
            if os.path.exists(p): os.remove(p)
        json.dump({'sprites': {}}, open(man, 'w', encoding='utf-8'), indent=1)
        print('AI-himlar avstängda'); return 0
    val = dict(a.split('=') for a in argv if '=' in a)
    sprites, prev = {}, []
    for kind, name in (('kvall', 'ai_sky'), ('natt', 'ai_sky_night')):
        files = sorted(glob.glob(os.path.join(SRC, kind + '*.png')))
        if not files:
            print('saknas:', kind); continue
        f = files[min(int(val.get(kind, 0)), len(files) - 1)]
        im = quant(fit(f), PAL[kind])
        rel = save(im, 'abbey/%s.png' % name)
        sprites[name] = {'file': rel, 'w': W, 'h': H}
        prev.append(im)
        print(name, '<-', os.path.basename(f))
    json.dump({'sprites': sprites}, open(man, 'w', encoding='utf-8'), indent=1)
    if prev: print('förhandsvisning:', preview('ai_sky', prev, scale=2, cols=2))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
