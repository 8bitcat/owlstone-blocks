# -*- coding: utf-8 -*-
"""B1. Stenblocken: fem sorter x fyra nyanser, 16x16 och 8x8, och guldstenen."""
from pixlib import *

SORTS = ['granit', 'sandsten', 'marmor', 'skiffer', 'mossgranit']

ST = ['st1', 'st2', 'st3', 'st4', 'st5', 'st6']
SA = ['sa1', 'sa2', 'sa3', 'sa4', 'sa5']
MA = ['m1', 'm2', 'm3', 'm4', 'm5']
SL = ['sl1', 'sl2', 'sl3', 'sl4', 'sl5']
WARM = ['c2', 'sa2', 'sa3', 'sa4', 'sa5', 'e5']   # värmen som blandas in i varma nyanser
COOL = ['m1', 'st1', 'st2', 'st3', 'st4', 'st5']


def tone5(base, p, tint=None, t=0.0, step=1.0):
    """H, L, F, D, E (blänk, ljus fas, yta, mörk fas, djup) ur en ramp från index p."""
    out = []
    for k in (0.0, 0.5, 1.0, 2.0, 3.0):
        c = ramp_at(base, p + k * step)
        if tint is not None and t:
            c = mix(c, ramp_at(tint, (p + k * step) * (len(tint) - 1) / (len(base) - 1)), t)
        out.append(c)
    return dict(zip('HLFDE', out))


def lum(c):
    c = col(c)
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def tone_for(base, target, tint=None, t=0.0, step=0.8):
    """Hitta startindex så att ytan (F) får ljusheten target, så att nyanserna får jämna ljussteg."""
    best = None
    for i in range(0, 400):
        p = -1.0 + i * 0.0125
        r = tone5(base, p, tint, t, step)
        d = abs(lum(r['F']) - target)
        if best is None or d < best[0]:
            best = (d, r)
    return best[1]


MA_X = ['m1', 'm2', 'm3', 'm4', 'm5', mix('m5', 'sl3', 0.5), 'sl3']
ST_X = ['m1'] + ST + ['inkstone']
SA_X = ['c1'] + SA + ['e5']
SL_X = ['st2'] + SL
MOSSY = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']

# Nyanserna: 0 = ljus kall, 1 = mellan, 2 = varm, 3 = mörk. Ljusheten skiljer (för färgblinda) och värmen.
# Målljusheten för ytan (F) i ordningen v0, v1, v2, v3: ljust > varmt > mellan > mörkt.
RAMPS = {
    'granit': [
        tone_for(ST_X, 206, COOL, 0.2),
        tone_for(ST_X, 146),
        tone_for(ST_X, 176, WARM, 0.55),
        tone_for(ST_X, 110, None, 0, 0.75),
    ],
    'sandsten': [
        tone_for(SA_X, 212, ['m1', 'm2', 'st1', 'st2', 'st3', 'st4', 'st5'], 0.25),
        tone_for(SA_X, 160),
        tone_for(SA_X, 186, ['r1', 'r1', 'r1', 'r2', 'r3', 'r4', 'r4'], 0.30),
        tone_for(SA_X, 124, ['sa3', 'sa4', 'sa5', 'e5', 'e6', 'e6', 'e6'], 0.30, 0.75),
    ],
    'marmor': [
        tone_for(MA_X, 244, ['m1', 'm1', 'st1', 'st2', 'st3', 'st4', 'st5'], 0.25, 0.7),
        tone_for(MA_X, 198, None, 0, 0.7),
        tone_for(MA_X, 220, ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c6'], 0.6, 0.7),
        tone_for(MA_X, 152, ['m4', 'mv', 'mv', 'm5', 'sl2', 'sl3', 'sl4'], 0.3, 0.6),
    ],
    'skiffer': [
        tone_for(SL_X, 157, ['st1', 'st2', 'st3', 'st4', 'st5', 'st6'], 0.35, 0.75),
        tone_for(SL_X, 114, None, 0, 0.75),
        tone_for(SL_X, 137, ['o2', 'o3', 'o4', 'o5', 'o6', 'e6'], 0.40, 0.75),
        tone_for(SL_X, 84, ['sl3', 'sl4', 'sl5', 'ink', 'ink2', 'ink2'], 0.25, 0.7),
    ],
}
RAMPS['mossgranit'] = [
    tone_for(ST_X, 204, COOL, 0.2),
    tone_for(ST_X, 146),
    tone_for(ST_X, 174, WARM, 0.5),
    tone_for(ST_X, 110, None, 0, 0.75),
]

OUT = 'inkstone'

BEVEL16 = [
    ".OOOOOOOOOOOOOO.",
    "OHHHHHHHHHHHHHLO",
    "OHLLLLLLLLLLLLDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OHLFFFFFFFFFFFDO",
    "OLFDDDDDDDDDDDEO",
    "OLDEEEEEEEEEEEEO",
    ".OOOOOOOOOOOOOO.",
]

BEVEL8 = [
    ".OOOOOO.",
    "OHHHHHLO",
    "OHLFFFDO",
    "OHFFFFDO",
    "OHFFFFDO",
    "OLFFFFDO",
    "OLDDDDEO",
    ".OOOOOO.",
]


def base(r, rows):
    n = len(rows)
    im = new(n, n)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            px(im, x, y, OUT if ch == 'O' else r[ch])
    return im


def chisel(im, r, x, y, n=3, d=1):
    """Mejselmärke: kort diagonal fåra, mörk kant med ljus kant under/höger om (ljus uppifrån vänster)."""
    for i in range(n):
        px(im, x + i * d, y + i, r['D'])
    px(im, x + (n - 1) * d + d, y + n - 1, r['L'])


MOSS = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']


def moss_small16(im):
    """Lite mossa i nedre vänstra hörnet (granit: 4 px)."""
    for (x, y, c) in [(1, 12, 'g3'), (1, 13, 'g4'), (2, 13, 'g3'), (2, 14, 'g5')]:
        px(im, x, y, c)


def moss_corner16(im):
    for (x, y, c) in [(1, 11, 'g3'), (1, 12, 'g3'), (2, 12, 'g4'), (1, 13, 'g4'), (2, 13, 'g4'), (3, 13, 'g3'),
                      (2, 14, 'g5'), (3, 14, 'g5'), (1, 14, 'g5'), (4, 14, 'g4')]:
        px(im, x, y, c)


def granit16(r, v):
    im = base(r, BEVEL16)
    marks = [((4, 4), (9, 7), (6, 9)), ((5, 4), (10, 5), (5, 9)), ((4, 5), (9, 4), (8, 9)), ((5, 5), (10, 7), (4, 9))][v]
    for (x, y) in marks:
        chisel(im, r, x, y, 3 if (x + y) % 2 else 2)
    # några korn i granit (lugnt)
    for (x, y) in [((11, 11), (7, 3), (3, 7)), ((3, 11), (11, 9), (8, 3)), ((11, 10), (6, 6), (3, 3)), ((12, 11), (8, 6), (3, 4))][v]:
        px(im, x, y, r['L'] if (x + y) % 2 else r['D'])
    moss_small16(im)
    return im


def sandsten16(r, v):
    im = base(r, BEVEL16)
    # porer: enstaka prickar, ljus kant nedanför (gropar)
    pores = [[(5, 5), (10, 4), (8, 8), (4, 10), (11, 11), (7, 12)],
             [(4, 4), (9, 6), (6, 9), (11, 9), (8, 12)],
             [(6, 4), (11, 5), (4, 8), (9, 10), (6, 12)],
             [(5, 6), (10, 4), (8, 9), (4, 11), (11, 12)]][v]
    for (x, y) in pores:
        px(im, x, y, r['D']); px(im, x, y + 1, r['L'])
    # ett svagt lagerstreck
    yy = [7, 8, 6, 7][v]
    for x in range(3, 13):
        if (x + v) % 5 not in (0,):
            if getpx(im, x, yy) == r['F']:
                px(im, x, yy, mix(r['F'], r['D'], 0.45))
    chisel(im, r, [9, 4, 8, 4][v], [9, 4, 9, 4][v], 2)
    return im


def marmor16(r, v):
    im = base(r, BEVEL16)
    vein = mix('mv', r['D'], 0.25)
    paths = [
        [(3, 5), (4, 6), (5, 6), (6, 7), (7, 8), (8, 8), (9, 9), (10, 10), (11, 10), (12, 11)],
        [(12, 4), (11, 5), (10, 5), (9, 6), (8, 7), (7, 7), (6, 8), (5, 9), (4, 10), (3, 10)],
        [(3, 8), (4, 8), (5, 7), (6, 7), (7, 6), (8, 6), (9, 7), (10, 8), (11, 8), (12, 9)],
        [(4, 3), (5, 4), (5, 5), (6, 6), (7, 7), (7, 8), (8, 9), (9, 10), (10, 11), (10, 12)],
    ][v]
    for (x, y) in paths:
        px(im, x, y, vein)
    # en tunn gren
    br = [[(8, 8), (8, 9), (7, 10)], [(8, 7), (9, 8), (10, 8)], [(7, 6), (7, 5), (6, 4)], [(7, 8), (8, 8), (9, 8)]][v]
    for (x, y) in br[1:]:
        px(im, x, y, mix(vein, r['F'], 0.45))
    # blänk på polerad yta
    px(im, 4, 4, r['H'])
    return im


def skiffer16(r, v):
    im = base(r, BEVEL16)
    # vågräta skikt: mörk spricka med ljus kant under
    layers = [[(5, 3, 9), (9, 6, 12), (12, 3, 7)],
              [(4, 6, 12), (7, 3, 7), (11, 7, 12)],
              [(6, 3, 10), (10, 5, 12), (12, 9, 12)],
              [(4, 3, 6), (7, 6, 12), (11, 3, 9)]][v]
    for (y, x0, x1) in layers:
        for x in range(x0, x1 + 1):
            px(im, x, y, r['D'])
            if getpx(im, x, y + 1) == r['F']:
                px(im, x, y + 1, r['L'])
    return im


def mossgranit16(r, v):
    im = base(r, BEVEL16)
    chisel(im, r, [8, 9, 7, 8][v], [9, 10, 9, 8][v], 3)
    # en mjuk mosskudde över överkanten (jämna djup, inga lösa pixlar)
    top = [
        [4, 4, 4, 3, 3, 3, 4, 4, 3, 3, 2, 2, 2, 2],
        [3, 4, 4, 4, 3, 3, 3, 3, 4, 4, 3, 2, 2, 2],
        [4, 4, 3, 3, 3, 4, 4, 3, 3, 3, 3, 2, 2, 1],
        [3, 3, 4, 4, 4, 3, 3, 3, 3, 4, 3, 3, 2, 2],
    ][v]
    for i, d in enumerate(top):
        x = 1 + i
        for y in range(1, d + 1):
            if y == d:
                c = 'g4'
            elif y == 1:
                c = 'g2' if x < 11 else 'g3'
            else:
                c = 'g3'
            px(im, x, y, c)
        px(im, x, d + 1, r['D'])          # skugga under mossan på stenen
    for x in [(3, 4), (2, 3), (3, 4), (4, 5)][v]:
        px(im, x, 1, 'g1')
    # vänsterkanten: mossan rinner ned och smalnar av
    left = [(2, 8), (2, 7), (2, 9), (2, 7)][v]
    for y in range(4, 4 + left[1]):
        w = 2 if y < 4 + left[1] // 2 else 1
        for x in range(1, 1 + w):
            px(im, x, y, 'g3' if x == 1 else 'g4')
        px(im, 1 + w, y, r['D']) if w == 2 else None
    # högerkanten en bit
    for y in range(3, [5, 5, 4, 6][v]):
        px(im, 14, y, 'g4')
    # tuvor i båda nedre hörnen
    for (x, y, c) in [(1, 12, 'g3'), (1, 13, 'g3'), (2, 13, 'g4'), (1, 14, 'g4'), (2, 14, 'g5'), (3, 14, 'g5'),
                      (13, 14, 'g4'), (14, 14, 'g5'), (14, 13, 'g4')]:
        px(im, x, y, c)
    return im


# ---------- små 8x8 ----------
def small(sort, r, v):
    im = base(r, BEVEL8)
    if sort == 'granit':
        px(im, [3, 4, 3, 4][v], 3, r['D']); px(im, [4, 5, 4, 5][v], 4, r['D']); px(im, [5, 6, 5, 6][v], 4, r['L'])
        px(im, 1, 6, 'g4'); px(im, 1, 5, 'g3'); px(im, 2, 6, 'g5')
    elif sort == 'sandsten':
        px(im, [3, 4, 3, 4][v], 3, r['D']); px(im, [5, 3, 5, 4][v], 5, r['D'])
    elif sort == 'marmor':
        vein = mix('mv', r['D'], 0.25)
        for (x, y) in [[(2, 3), (3, 4), (4, 4), (5, 5)], [(5, 2), (4, 3), (3, 4), (2, 5)],
                       [(2, 4), (3, 4), (4, 3), (5, 3)], [(3, 2), (3, 3), (4, 4), (5, 5)]][v]:
            px(im, x, y, vein)
    elif sort == 'skiffer':
        for (y, x0, x1) in [[(3, 2, 4), (5, 3, 5)], [(4, 2, 5)], [(3, 3, 5), (5, 2, 3)], [(3, 2, 3), (5, 3, 5)]][v]:
            for x in range(x0, x1 + 1):
                px(im, x, y, r['D'])
    elif sort == 'mossgranit':
        tops = [[2, 1, 2, 2, 1, 1], [1, 2, 2, 1, 2, 1], [2, 2, 1, 2, 2, 1], [1, 2, 1, 2, 1, 1]][v]
        for i, d in enumerate(tops):
            for y in range(1, 1 + d):
                px(im, 1 + i, y, 'g2' if y == 1 else 'g3')
            px(im, 1 + i, 1 + d, 'g4')
        px(im, 1, 4, 'g4'); px(im, 1, 5, 'g4'); px(im, 1, 6, 'g5'); px(im, 2, 6, 'g4'); px(im, 6, 6, 'g5')
        px(im, [3, 2, 4, 3][v], 1, 'g1')
    return im


DRAW16 = {'granit': granit16, 'sandsten': sandsten16, 'marmor': marmor16, 'skiffer': skiffer16,
          'mossgranit': mossgranit16}


# ---------- guldstenen ----------
GOLD_R = tone_for(ST_X, 128)
GOLD_RING = dict(GOLD_R, H='y2', L=mix('y3', GOLD_R['F'], 0.35), D=mix('y5', GOLD_R['F'], 0.3), E='y5')

# huvudåder + gren (1 px guld), med ljus översida och mörk undersida där det får plats
VEIN16 = [(3, 5), (4, 6), (5, 6), (6, 7), (7, 8), (8, 8), (9, 9), (10, 10), (11, 10), (12, 11)]
BRANCH16 = [(8, 8), (9, 7), (10, 6), (11, 5), (12, 5)]
TWIG16 = [(6, 7), (6, 8), (5, 9), (5, 10), (4, 11)]


def gold16(frame):
    r = GOLD_RING
    im = base(r, BEVEL16)
    for path in (VEIN16, BRANCH16, TWIG16):
        for (x, y) in path:
            px(im, x, y, 'y3')
    for (x, y) in VEIN16 + BRANCH16:
        if getpx(im, x, y - 1) == r['F']:
            px(im, x, y - 1, mix('y2', r['F'], 0.45))
        if getpx(im, x, y + 1) == r['F']:
            px(im, x, y + 1, 'y4')
    # gyllene korn
    for (x, y) in [(10, 3), (4, 9), (11, 12), (7, 11)]:
        px(im, x, y, 'y2')
    moss_small16(im)
    # blänk (litet stjärnkors) som flyttar sig längs ådern
    cx, cy = [(5, 6), (10, 10)][frame]
    for (dx, dy) in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
        px(im, cx + dx, cy + dy, 'y1')
    px(im, cx, cy, 'white')
    return im


def gold8(frame):
    r = GOLD_RING
    im = base(r, BEVEL8)
    for (x, y) in [(2, 3), (3, 3), (4, 4), (5, 5), (5, 4), (6, 3), (3, 5)]:
        px(im, x, y, 'y3')
    px(im, 4, 5, 'y4'); px(im, 2, 4, 'y4')
    cx, cy = [(3, 3), (5, 5)][frame]
    px(im, cx, cy, 'white')
    px(im, cx - 1, cy, 'y1'); px(im, cx, cy - 1, 'y1')
    return im


def build():
    """Ritar alla stenar, sparar dem och returnerar manifestposter + bildrutor för förhandsvisningen."""
    entries = {}; frames = {}
    for s in SORTS:
        big = [DRAW16[s](RAMPS[s][v], v) for v in range(4)]
        sm = [small(s, RAMPS[s][v], v) for v in range(4)]
        frames[s] = big; frames[s + '_s'] = sm
        entries['stone_' + s] = {'file': save(strip(big), 'sprites/stone_%s.png' % s), 'w': 16, 'h': 16, 'frames': 4}
        entries['stone_%s_s' % s] = {'file': save(strip(sm), 'sprites/stone_%s_s.png' % s), 'w': 8, 'h': 8, 'frames': 4}
    g = [gold16(0), gold16(1)]; gs = [gold8(0), gold8(1)]
    frames['gold'] = g; frames['gold_s'] = gs
    entries['stone_gold'] = {'file': save(strip(g), 'sprites/stone_gold.png'), 'w': 16, 'h': 16, 'frames': 2, 'fps': 2}
    entries['stone_gold_s'] = {'file': save(strip(gs), 'sprites/stone_gold_s.png'), 'w': 8, 'h': 8, 'frames': 2, 'fps': 2}
    return entries, frames
