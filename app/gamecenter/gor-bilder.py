# -*- coding: utf-8 -*-
"""Prestationsbilderna till Game Center: python app/gamecenter/gor-bilder.py
Varje bild är en liten scen ur spelet, ritad med spelets egna bilder (assets/: stenar, ikoner, ugglor, rum) och
paletten i tools/pix/common.py, och förstoras med ett heltal utan utjämning till 1024×1024 PNG utan alfa (Apple:
512 eller 1024, kvadratisk). Inom en bild är bildpunkten lika stor överallt: ikonbilder ritas i 32×32 (×32),
ugglebilder i 64×64 (×16) och rumsbilder i 128×128 (×8). Game Center visar bilden i en cirkel, så motivet står i mitten.
Skriver app/gamecenter/bilder/<id>.png och översikten _oversikt.png. (Mallen är Tipsy Tugs/Greenhouse Grid Logics.)"""
import json, os, sys
from PIL import Image
HAR = os.path.dirname(os.path.abspath(__file__))
ROT = os.path.abspath(os.path.join(HAR, '..', '..'))
sys.path.insert(0, os.path.join(ROT, 'tools', 'pix'))
from common import C  # noqa: E402

MAN = {}
for l in 'abcv':
    f = os.path.join(ROT, 'assets', f'manifest-{l}.json')
    if os.path.exists(f):
        MAN.update(json.load(open(f, encoding='utf-8')).get('sprites', {}))

def spr(namn, fr=0):
    m = MAN[namn]
    im = Image.open(os.path.join(ROT, 'assets', m['file'])).convert('RGBA')
    return im.crop((fr * m['w'], 0, fr * m['w'] + m['w'], m['h']))

# himlar och mark (platta band uppifrån och ned, sista bandet = marken)
TEMA = {
    'kvall': (['k6', 'k5', 'k4', 'k3', 'k2'], 'g4', 'g5'),
    'natt':  (['n4', 'n3', 'n2', 'n1'], 'g5', 'g6'),
    'guld':  (['y5', 'y4', 'y3', 'y2'], 'e3', 'e4'),
    'sten':  (['st6', 'st5', 'st4', 'st3'], 'st5', 'st6'),
    'mossa': (['g6', 'g5', 'g4', 'g3'], 'e3', 'e4'),
    'pergament': (['c5', 'c4', 'c3', 'c2'], 'e3', 'e4'),
    'vinter': (['n4', 'n3', 'n2', 'n1'], 'st1', 'st2'),
}

def bas(n, tema):
    himmel, mark, kant = TEMA[tema]
    im = Image.new('RGBA', (n, n), C[himmel[0]])
    p = im.load()
    mark_y = n * 3 // 4
    band = max(1, mark_y // len(himmel))
    for y in range(n):
        for x in range(n):
            if y >= mark_y: p[x, y] = C[mark]
            elif y == mark_y - 1: p[x, y] = C[kant] if False else p[x, y]
            else: p[x, y] = C[himmel[min(len(himmel) - 1, y // band)]]
    for x in range(n): p[x, mark_y] = C[kant]
    return im, mark_y

def skugga(im, cx, y, w):
    """markskugga: mörkare mark under motivet, 1 bildpunkt hög"""
    p = im.load()
    for x in range(cx - w // 2, cx + w // 2):
        if 0 <= x < im.width and 0 <= y < im.height:
            r, g, b, a = p[x, y]; p[x, y] = (int(r * .7), int(g * .7), int(b * .7), 255)

def stjarnor(im, mark_y, punkter):
    p = im.load()
    for x, y in punkter:
        if 0 <= x < im.width and 0 <= y < mark_y: p[x, y] = C['y1']

# id: (storlek, tema, [(sprite, ruta, x, y)], stjärnor)
#   x/y = övre vänstra hörnet; 'S' = stående på marken (y räknas så att foten står på markkanten)
B = {
 'first_line':   (32, 'kvall', [('stone_granit_s', 0, 4, 'S'), ('stone_granit_s', 1, 12, 'S'), ('stone_granit_s', 2, 20, 'S'), ('fx_spark', 0, 12, 6)], []),
 'combo_3':      (32, 'kvall', [('fx_bell', 0, 8, 4)], [(4, 4), (27, 6), (25, 15)]),
 'lines_3':      (32, 'sten',  [('stone_granit_s', k % 4, 4 + (k % 3) * 8, 6 + (k // 3) * 6) for k in range(9)], []),
 'score_1000':   (32, 'guld',  [('trophy', 0, 8, 'S')], [(5, 5), (26, 4), (24, 12)]),
 'score_3000':   (32, 'guld',  [('crown', 0, 8, 'S')], [(4, 6), (27, 5), (6, 15), (25, 13)]),
 'room_1':       (128, 'kvall', [('room_kapell', 1, 41, 'S'), ('owl', 0, 92, 'S')], [(14, 10), (100, 14), (112, 30), (24, 34)]),
 'room_6':       (128, 'kvall', [('room_bibliotek', 1, 18, 'S'), ('room_bageri', 1, 56, 'S')], [(14, 10), (100, 14), (112, 30), (60, 8)]),
 'room_12':      (128, 'natt',  [('room_klocktorn', 1, 45, 'S'), ('crown', 0, 90, 18)], [(14, 10), (100, 40), (112, 60), (24, 34), (30, 60), (96, 12)]),
 'stones':       (32, 'pergament', [('stone_granit_s', 0, 4, 6), ('stone_sandsten_s', 0, 12, 6), ('stone_marmor_s', 0, 20, 6), ('stone_skiffer_s', 0, 8, 14), ('stone_mossgranit_s', 0, 16, 14)], []),
 'daily_1':      (32, 'kvall', [('stone_gold', 0, 0, 'S'), ('calendar', 0, 16, 'S')], [(28, 3), (5, 5), (14, 9)]),
 'daily_master': (64, 'kvall', [('owl_hoo', 8, 10, 'S'), ('star', 0, 42, 8)], [(6, 6), (56, 30), (40, 4)]),
 'daily_7':      (32, 'mossa', [('calendar', 0, 4, 'S'), ('check', 0, 14, 4)], []),
 'streak_7':     (32, 'kvall', [('streak', 0, 8, 'S')], [(4, 4), (27, 6), (6, 16)]),
 'streak_30':    (64, 'natt',  [('owl_sparv', 4, 20, 'S'), ('streak', 0, 40, 6)], [(6, 6), (56, 34), (30, 4), (10, 30)]),
 'friend':       (32, 'kvall', [('friends', 0, 8, 'S')], [(4, 4), (27, 6)]),
 'winter':       (64, 'vinter', [('owl_vinter', 4, 12, 'S'), ('lantern_post', 1, 42, 'S')], [(6, 6), (56, 8), (30, 4), (12, 26), (50, 24)]),
}
UT = os.path.join(HAR, 'bilder'); os.makedirs(UT, exist_ok=True)
alla = []
for pid, (n, tema, saker, st) in B.items():
    im, mark_y = bas(n, tema)
    stjarnor(im, mark_y, st)
    for namn, fr, x, y in saker:
        s = spr(namn, fr)
        bb = s.getbbox() or (0, 0, s.width, s.height)
        if y == 'S':
            y = mark_y + 1 - bb[3]
            skugga(im, x + (bb[0] + bb[2]) // 2, mark_y + 1, max(4, (bb[2] - bb[0]) * 3 // 4))
        im.alpha_composite(s, (x, y))
    stor = im.resize((1024, 1024), Image.NEAREST).convert('RGB')
    stor.save(os.path.join(UT, pid + '.png'), optimize=True)
    alla.append(im.resize((256, 256), Image.NEAREST).convert('RGB'))
ov = Image.new('RGB', (4 * 264, 4 * 264), (40, 40, 40))
for i, a in enumerate(alla): ov.paste(a, (4 + (i % 4) * 264, 4 + (i // 4) * 264))
ov.save(os.path.join(UT, '_oversikt.png'))
print('klart:', len(alla), 'bilder')
