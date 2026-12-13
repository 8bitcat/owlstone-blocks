# -*- coding: utf-8 -*-
"""C1: paneler, knappar, fack, mätare, gåvokort, flikar, vimpel och gyllene initialram."""
from lib import *  # noqa

SPR = {}  # namn -> (bild, manifestpost)


def reg(name, im, **kw):
    rel = save(im, 'ui/%s.png' % name)
    d = {'file': rel, 'w': kw.pop('w', im.width), 'h': kw.pop('h', im.height)}
    d.update(kw)
    SPR[name] = (im, d)
    return im


def in_corner(x, y, w, hh, s):
    return (x < s or x >= w - s) and (y < s or y >= hh - s)


# ---------------------------------------------------------------- stentavla (panel och kort) -----
def chisel_marks(im, w, hh, s, marks, dark, light, okfn):
    """Korta diagonala mejselmärken – bara i hörnrutorna (så att 9-slice kan sträcka kanterna)."""
    for (x, y, n, d) in marks:
        for k in range(n):
            xx, yy = x + k * d, y + k
            if 0 <= xx < w and 0 <= yy < hh and in_corner(xx, yy, w, hh, s) and okfn(xx, yy):
                px(im, xx, yy, dark)
                if k == n - 1 and okfn(xx, yy + 1) and in_corner(xx, yy + 1, w, hh, s):
                    px(im, xx, yy + 1, light)



def slab(w, hh, s, band, ring, center, out='inkstone', ins=(2, 1), thick=2, groove=True, marks=None,
         moss=None):
    """Huggen stenplatta. band=(blänk, bas, skugga, mörk) för kantbandet; ring = antal px kantband;
    center = mittfärgen. Returnerar (bild, avståndskarta)."""
    m = rr_mask(w, hh, ins)
    d = mask_edge_dist(m)
    im = new(w, hh)
    hi, base, lo, dk = band
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            dd = d[y][x]
            db = hh - 1 - y; dr = w - 1 - x
            if dd == 0:
                c = out
            elif db <= thick:              # plattans tjocklek nedtill
                c = lo if db == thick else dk
            elif dd == 1:
                c = hi if (y == 1 or x == 1) and dr != 1 else lo
            elif dd < ring:
                c = base
            elif groove and dd == ring:    # huggen fåra: skugga uppe/vänster, ljus nere/höger
                c = hi if (db == ring or dr == ring) else lo
            else:
                c = center
            px(im, x, y, c)
    if marks:
        chisel_marks(im, w, hh, s, marks, lo, hi,
                     lambda xx, yy: 0 <= xx < w and 0 <= yy < hh and m[yy][xx] and 2 <= d[yy][xx] < ring)
    if moss:
        for (x, y, c) in moss:
            px(im, x, y, c)
    return im, d


STONE_BAND = ('st1', 'st3', 'st4', 'st5')


def panel_stone():
    w = hh = 32
    marks = [(2, 3, 3, 1), (6, 2, 3, 1), (2, 7, 2, 1), (27, 2, 3, -1), (29, 6, 2, -1), (23, 2, 2, 1),
             (28, 22, 3, -1), (24, 25, 2, -1), (5, 25, 2, 1), (8, 26, 1, 1)]
    moss = [
        # nedre vänstra hörnet: mossa som kryper upp över kanten
        (1, 22, 'g4'), (1, 23, 'g3'), (1, 24, 'g4'), (1, 25, 'g5'), (1, 26, 'g4'), (1, 27, 'g5'),
        (2, 24, 'g3'), (2, 25, 'g2'), (2, 26, 'g3'), (2, 27, 'g4'), (2, 28, 'g5'), (3, 27, 'g3'),
        (3, 28, 'g4'), (4, 28, 'g5'), (3, 26, 'g4'), (2, 23, 'g5'), (0, 24, 'g6'), (0, 25, 'g5'),
        (0, 26, 'g6'), (5, 29, 'g5'), (4, 29, 'g4'), (3, 29, 'g5'), (6, 29, 'g6'),
        # lite i övre högra
        (29, 2, 'g4'), (30, 3, 'g5'), (29, 3, 'g3'), (28, 1, 'g4'), (27, 1, 'g5'), (30, 4, 'g6'),
    ]
    im, _ = slab(w, hh, 10, STONE_BAND, 6, 'st2', marks=marks, moss=moss, thick=2)
    return reg('panel_stone', im, slice=10)


# ---------------------------------------------------------------- pergament ----------------------
def parch_tex(x, y):
    """Sömlös struktur med period 12 (för tile)."""
    xx = (x - 10) % 12; yy = (y - 10) % 12
    spots = {(2, 3): 'c3', (8, 1): 'c3', (5, 8): 'c3', (10, 6): 'c1', (1, 10): 'c3', (7, 5): 'c1',
             (3, 6): 'c1', (11, 10): 'c3', (6, 11): 'c1', (9, 9): 'c3'}
    return spots.get((xx, yy), 'c2')


def panel_parch():
    w = hh = 32
    im = new(w, hh)
    # kropp (mellan rullarna)
    for y in range(6, 26):
        for x in range(2, 30):
            if x in (2, 29):
                c = 'c6'
            elif x == 3:
                c = 'c1'
            elif x == 28:
                c = 'c4'
            elif x == 27:
                c = 'c3'
            else:
                c = parch_tex(x, y)
            px(im, x, y, c)
    # rullarna uppe och nere (cylinder, ljus uppifrån)
    def roll(y0, flip):
        shades = ['c6', 'c2', 'c1', 'c2', 'c3', 'c4', 'c6']
        for i, c in enumerate(shades):
            y = y0 + i
            for x in range(1, 31):
                px(im, x, y, c)
            px(im, 0, y, 'c6' if 0 < i < 6 else CLEAR)
            px(im, 31, y, 'c6' if 0 < i < 6 else CLEAR)
        # rullens ändar: spiral
        for (x, yy, c) in [(1, 2, 'c4'), (1, 3, 'c5'), (1, 4, 'c4'), (2, 3, 'c6'), (30, 2, 'c3'), (30, 3, 'c5'),
                           (30, 4, 'c4'), (29, 3, 'c6'), (1, 1, 'c3'), (30, 1, 'c3'), (1, 5, 'c5'), (30, 5, 'c5')]:
            px(im, x, y0 + yy, c)
        px(im, 0, y0, CLEAR); px(im, 31, y0, CLEAR)
        px(im, 0, y0 + 6, CLEAR); px(im, 31, y0 + 6, CLEAR)
        px(im, 1, y0, CLEAR); px(im, 30, y0, CLEAR)
        px(im, 1, y0 + 6, CLEAR); px(im, 30, y0 + 6, CLEAR)
        px(im, 1, y0 + 1, 'c6'); px(im, 30, y0 + 1, 'c6'); px(im, 1, y0 + 5, 'c6'); px(im, 30, y0 + 5, 'c6')
    roll(0, False)
    roll(25, True)
    # skugga under övre rullen
    for x in range(3, 29):
        px(im, x, 7, 'c3')
    # bläck-kontur? pergament har varm brun kant (c6) – räcker
    return reg('panel_parch', im, slice=10, tile=True)


# ---------------------------------------------------------------- trä ----------------------------
def panel_wood():
    w, hh = 32, 24
    m = rr_mask(w, hh, (2, 1)); d = mask_edge_dist(m)
    im = new(w, hh)
    grain = {3: 'e3', 7: 'e3', 12: 'e3', 16: 'e3'}
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            dd = d[y][x]
            if dd == 0:
                c = 'inkwarm'
            elif y >= hh - 3:
                c = 'e4' if y == hh - 3 else 'e5'
            elif y == 1 or (x == 1):
                c = 'e1'
            elif x == w - 2:
                c = 'e4'
            else:
                c = grain.get(y, 'e2')
            px(im, x, y, c)
    # ändträ: små kvistar i hörnen
    for (x, y, c) in [(4, 4, 'e4'), (5, 4, 'e3'), (26, 14, 'e4'), (27, 14, 'e3'), (5, 17, 'e3'), (25, 5, 'e3'),
                      (3, 9, 'e1'), (28, 9, 'e3')]:
        px(im, x, y, c)
    # två järnnitar
    for cx in (4, 27):
        for (dx, dy, c) in [(0, 0, 'i1'), (1, 0, 'i2'), (0, 1, 'i2'), (1, 1, 'i3'), (-1, 0, 'i4'), (2, 0, 'i4'),
                            (0, -1, 'i4'), (1, -1, 'i4'), (-1, 1, 'i4'), (2, 1, 'i4'), (0, 2, 'i4'), (1, 2, 'i4')]:
            px(im, cx + dx, 10 + dy, c)
        px(im, cx, 13, 'e3'); px(im, cx + 1, 13, 'e3')
    return reg('panel_wood', im, slice=8)


def panel_dark():
    w = hh = 24
    m = rr_mask(w, hh, (2, 1)); d = mask_edge_dist(m)
    im = new(w, hh)
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            dd = d[y][x]
            if dd == 0:
                c = rgba('ink2', 235)
            elif dd == 1:
                c = rgba('st6', 225) if (y == 1 or x == 1) else rgba('ink2', 225)
            else:
                c = rgba('ink', 220)
            px(im, x, y, c)
    return reg('panel_dark', im, slice=8)


def bubble():
    w = hh = 24
    m = rr_mask(w, hh, (3, 1, 1)); d = mask_edge_dist(m)
    im = new(w, hh)
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            dd = d[y][x]
            if dd == 0:
                c = 'c6'
            elif y >= hh - 3 or x >= w - 2:
                c = 'c3' if (y == hh - 2 or x == w - 2) else 'c2'
            else:
                c = 'c1'
            px(im, x, y, c)
    reg('bubble', im, slice=8)
    t2 = new(8, 6)
    grid(t2, 0, 0, [
        "o33333o.",
        ".o222o..",
        ".o22o...",
        "o22o....",
        "o2o.....",
        "oo......"], {'o': 'c6', '2': 'c2', '3': 'c3'})
    reg('bubble_tail', t2)


# ---------------------------------------------------------------- knappar ------------------------
BTN = {
    'stone': dict(out='inkstone', hi='st1', face='st2', lo='st3', side='st4', sdk='st5'),
    'gold':  dict(out='inkwarm', hi='y1', face='y2', lo='y3', side='y4', sdk='y5'),
    'moss':  dict(out='ink', hi='g2', face='g3', lo='g4', side='g5', sdk='g6'),
    'parch': dict(out='inkwarm', hi='c1', face='c2', lo='c3', side='c4', sdk='c5'),
    'slate': dict(out='ink', hi='sl1', face='sl2', lo='sl3', side='sl4', sdk='sl5'),
}
BTN_DECO = {
    'stone': [(2, 3, 'st3'), (3, 4, 'st3'), (20, 3, 'st3'), (19, 14, 'st3'), (20, 13, 'st3'), (3, 13, 'st1'),
              (4, 14, 'st3')],
    'gold':  [(3, 3, 'white'), (2, 4, 'y1'), (4, 2, 'y1'), (20, 14, 'y3'), (19, 15, 'y3')],
    'moss':  [(3, 3, 'g2'), (4, 4, 'g2'), (19, 13, 'g4'), (20, 4, 'g2'), (4, 14, 'g4')],
    'parch': [(3, 4, 'c3'), (19, 14, 'c3'), (20, 4, 'c1'), (5, 13, 'c3')],
    'slate': [(2, 5, 'sl3'), (3, 5, 'sl3'), (4, 5, 'sl3'), (19, 12, 'sl3'), (20, 12, 'sl3'), (21, 12, 'sl3'),
              (3, 3, 'sl1')],
}


def button(kind, down=False):
    W, H = 24, 22
    k = BTN[kind]
    im = new(W, H)
    top = 2 if down else 0
    th = 2 if down else 4             # tjocklek
    face_h = 16                        # ytans höjd inkl. överkontur
    m = rr_mask(W, H - top, (2, 1))
    for yy in range(H - top):
        y = yy + top
        for x in range(W):
            if not m[yy][x]:
                continue
            edge = (yy == 0 or yy == H - top - 1 or x == 0 or x == W - 1 or
                    not m[yy - 1][x] or not m[yy + 1 if yy + 1 < H - top else yy][x] or
                    not m[yy][x - 1] or not m[yy][x + 1])
            if edge:
                c = k['out']
            elif yy >= face_h + 1:     # sidan (tjockleken)
                c = k['sdk'] if yy == H - top - 2 else k['side']
                if yy == face_h + 1:
                    c = k['side']
            elif yy == face_h:
                c = k['lo']
            elif yy == 1 or x == 1:
                c = k['hi']
            elif x == W - 2:
                c = k['lo']
            else:
                c = k['face']
            px(im, x, y, c)
    # ytans hörn: ett blänk uppe till vänster och struktur i hörnrutorna
    for (x, y, c) in BTN_DECO[kind]:
        yy = y + top
        if in_corner(x, yy, W, H, 8) and 1 < x < W - 2 and top + 1 < yy < top + face_h:
            px(im, x, yy, c)
    # tjocklekens kant: en mörk linje mellan yta och sida
    for x in range(1, W - 1):
        if im.getpixel((x, top + face_h + 1))[3]:
            pass
    # sidans nederkant blir mörkare i hörnen
    return im


def buttons():
    for kind in BTN:
        reg('btn_' + kind, button(kind), slice=8)
        reg('btn_' + kind + '_down', button(kind, True), slice=8)


def btn_round(down=False):
    im = new(24, 24)
    cx = 11.5
    cy = 10.5 + (1 if down else 0)
    sides = [cy + 1] if down else [cy + 1, cy + 2]
    inside = lambda x, y, c: (x + 0.5 - cx) ** 2 + (y + 0.5 - c) ** 2 <= 10.2 ** 2
    for sc in sides:
        for y in range(24):
            for x in range(24):
                if inside(x, y, sc):
                    px(im, x, y, 'y5' if sc == sides[-1] else 'y4')
    for y in range(24):
        for x in range(24):
            if not inside(x, y, cy):
                continue
            dx = x + 0.5 - cx; dy = y + 0.5 - cy
            r = math.hypot(dx, dy)
            lit = (-dx - dy) / max(r, 0.01)   # >0 uppe till vänster
            if r > 8.4:                       # guldkant
                c = 'y1' if lit > 0.55 else 'y2' if lit > -0.2 else 'y3' if lit > -0.7 else 'y4'
            elif r > 7.4:
                c = 'y4' if lit > 0 else 'y3'  # inre fals
            else:
                c = 'st2'
                if r > 6.2:
                    c = 'st3' if lit > 0.2 else 'st1' if lit < -0.4 else 'st2'
                elif lit > 0.85 and r > 4.5:
                    c = 'st1'
            px(im, x, y, c)
    # små mejselprickar och en mosstuss i nedre vänstra kanten av stenen
    for (x, y, c) in [(8, 15, 'st3'), (9, 16, 'st3'), (15, 6, 'st3'), (14, 5, 'st1')]:
        px(im, x, y + (1 if down else 0), c)
    outline(im, 'inkwarm')
    return im


# ---------------------------------------------------------------- fack ---------------------------
def slot(sel=False):
    w = hh = 20
    m = rr_mask(w, hh, (1,)); d = mask_edge_dist(m)
    im = new(w, hh)
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            dd = d[y][x]
            db = hh - 1 - y; dr = w - 1 - x
            if dd == 0:
                c = 'inkwarm'
            elif dd == 1:
                if sel:
                    c = 'y1' if (y == 1 or x == 1) and not (db == 1 or dr == 1) else 'y3'
                else:
                    c = 'e2' if (y == 1 or x == 1) and not (db == 1 or dr == 1) else 'e3'
            elif dd == 2:
                if sel:
                    c = 'y2' if (y == 2 or x == 2) and not (db == 2 or dr == 2) else 'y4'
                else:
                    c = 'e5' if (y == 2 or x == 2) and not (db == 2 or dr == 2) else 'e3'
            elif dd == 3:
                # försänkt: skugga uppe/vänster, ljus nere/höger
                c = 'e6' if (y == 3 or x == 3) and not (db == 3 or dr == 3) else 'e3'
                if sel and not ((y == 3 or x == 3) and not (db == 3 or dr == 3)):
                    c = 'e3'
            else:
                c = 'e5' if (y == 4 or x == 4) else 'e4'
            px(im, x, y, c)
    if sel:
        for (x, y) in [(2, 2), (17, 2), (2, 17), (17, 17)]:
            px(im, x, y, 'y1' if (x, y) == (2, 2) else 'y3')
        px(im, 1, 1, 'white')
    return im


# ---------------------------------------------------------------- småsaker -----------------------
def dot():
    im = new(7, 7)
    grid(im, 0, 0, [
        ".ooooo.",
        "o12223o",
        "o12223o",
        "o22233o",
        "o22333o",
        "o33334o",
        ".ooooo."], {'o': 'r4', '1': 'r1', '2': 'r2', '3': 'r3', '4': 'r4'})
    for (x, y) in [(0, 0), (6, 0), (0, 6), (6, 6)]:
        px(im, x, y, CLEAR)
    px(im, 1, 1, 'r1'); px(im, 2, 1, 'white')
    # vaxkant lite ojämn
    im2 = new(7, 7)
    grid(im2, 0, 0, [
        "..ooo..",
        ".o122o.",
        "o12223o",
        "o22223o",
        "o22233o",
        ".o333o.",
        "..ooo.."], {'o': 'r4', '1': 'r1', '2': 'r2', '3': 'r3'})
    px(im2, 2, 1, 'white')
    return im2


def badge():
    w, hh = 12, 9
    m = rr_mask(w, hh, (1,)); d = mask_edge_dist(m)
    im = new(w, hh)
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            if d[y][x] == 0:
                c = 'r4'
            elif y == 1:
                c = 'r1'
            elif y == hh - 2:
                c = 'r3'
            else:
                c = 'r2'
            px(im, x, y, c)
    return im


def bar(kind):
    w, hh = 16, 10
    im = new(w, hh)
    if kind == 'bg':
        m = rr_mask(w, hh, (1,)); d = mask_edge_dist(m)
        for y in range(hh):
            for x in range(w):
                if not m[y][x]:
                    continue
                dd = d[y][x]
                if dd == 0:
                    c = 'inkwarm'
                elif dd == 1:
                    c = 'e1' if y == 1 else 'e4' if y == hh - 2 else 'e2' if x == 1 else 'e3'
                elif y == 2:
                    c = 'e6'
                elif x == 2:
                    c = 'e6'
                else:
                    c = 'e5'
                px(im, x, y, c)
        # träets ändar: liten spik
        px(im, 1, 4, 'i2'); px(im, w - 2, 4, 'i3')
        return im
    ramp = {'fill': ('c1', 'c2', 'c3', 'c4', 'c5'), 'gold': ('white', 'y1', 'y2', 'y3', 'y4')}[kind]
    for y in range(2, 8):
        for x in range(2, 14):
            c = {2: ramp[1], 3: ramp[2], 4: ramp[2], 5: ramp[2], 6: ramp[3], 7: ramp[3]}[y]
            if x == 13:
                c = ramp[3] if y < 7 else ramp[4]
            if y == 7 and x < 13:
                c = ramp[3]
            px(im, x, y, c)
    # blänk och små klumpar i ändarna
    px(im, 3, 2, ramp[0]); px(im, 4, 2, ramp[0]); px(im, 2, 3, ramp[1])
    px(im, 12, 3, ramp[1]); px(im, 3, 6, ramp[3]); px(im, 12, 6, ramp[4])
    return im


# ---------------------------------------------------------------- kort ---------------------------
def card(kind):
    if kind == 'big':
        w, hh, s, ring = 36, 44, 10, 5
    else:
        w, hh, s, ring = 28, 36, 8, 4
    marks = [(3, 3, 2, 1), (w - 5, 2, 2, -1), (3, hh - 6, 2, 1), (w - 4, hh - 7, 2, -1)]
    if kind == 'card':
        im, d = slab(w, hh, s, STONE_BAND, ring, 'st2', marks=marks, thick=2, ins=(2, 1))
        px(im, 2, hh - 4, 'g4'); px(im, 1, hh - 5, 'g4'); px(im, 1, hh - 4, 'g3'); px(im, 2, hh - 5, 'g3')
        px(im, 1, hh - 6, 'g5'); px(im, 3, hh - 4, 'g5')
        return im
    if kind == 'taken':
        im, d = slab(w, hh, s, ('st3', 'st4', 'st5', 'st6'), ring, 'st4', marks=marks, thick=2, ins=(2, 1),
                     out='inkstone')
        # bock i nedre högra hörnet (inom hörnrutan, så den sträcks aldrig)
        ck = matgrid([
            ".......",
            ".....mm",
            "....mm.",
            "m..mm..",
            "mmmm...",
            ".mm....",
        ])
        im.alpha_composite(ck, (w - 10, hh - 10))
        return im
    gold = ('y1', 'y2', 'y3', 'y4')
    im, d = slab(w, hh, s, gold, ring, 'l1', marks=None, thick=2, ins=(2, 1), out='inkwarm')
    # glöd innanför ramen
    for y in range(hh):
        for x in range(w):
            if d[y][x] == ring + 1 and y < hh - 3:
                px(im, x, y, 'l2')
    # guldglitter
    for (x, y, c) in [(2, 2, 'white'), (3, 2, 'y1'), (2, 3, 'y1'), (w - 3, hh - 6, 'y4')]:
        px(im, x, y, c)
    if kind == 'big':
        # rankor/ornament i hörnen: små röda stenar och guldvolut
        for (cx, cy) in [(ring + 2, ring + 2), (w - ring - 3, ring + 2), (ring + 2, hh - ring - 5),
                         (w - ring - 3, hh - ring - 5)]:
            for (dx, dy, c) in [(0, 0, 'r2'), (1, 0, 'r3'), (0, 1, 'r3'), (1, 1, 'r4'), (-1, 0, 'y3'), (2, 1, 'y3'),
                                (0, -1, 'y3'), (1, 2, 'y3')]:
                px(im, cx + dx, cy + dy, c)
        px(im, 3, 2, 'white'); px(im, 2, 4, 'y1')
    return im


def ribbon():
    w, hh = 40, 14
    im = new(w, hh)
    L = {'k': 'ink', '1': 'r1', '2': 'r2', '3': 'r3', '4': 'r4'}
    left = [
        "....kkk",
        "....k11",
        "....k22",
        "....k22",
        "kkkkk22",
        "k333k22",
        ".k33k22",
        "..k3k22",
        "...kk22",
        "..k3k22",
        ".k33k33",
        "k3334kk",
        "kkkkkk.",
        ".......",
    ]
    center = ['k', '1', '2', '2', '2', '2', '2', '2', '2', '2', '3', 'k', '.', '.']
    grid(im, 0, 0, left, L)
    for x in range(7, w - 7):
        for y, c in enumerate(center):
            if c != '.':
                px(im, x, y, L[c])
    right = [r[::-1] for r in left]
    grid(im, w - 7, 0, right, L)
    return im


def tab(sel=False):
    w, hh = 24, 16
    im = new(w, hh)
    m = rr_mask(w, hh + 4, (2, 1))
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            edge = (y == 0 or x == 0 or x == w - 1 or not m[y - 1][x] or not m[y][x - 1] or not m[y][x + 1])
            if edge:
                c = 'inkstone'
            elif sel:
                c = 'y2' if y == 1 else 'st1' if (y == 2 or x == 1) else 'st3' if x == w - 2 else 'st2'
            else:
                c = 'st3' if (y == 1 or x == 1) else 'st5' if x == w - 2 else 'st4'
            if not sel and y == hh - 1:
                c = 'inkstone'
            px(im, x, y, c)
    if sel:
        px(im, 2, 1, 'y1'); px(im, w - 3, 1, 'y3')
    return im


def initial():
    im = new(22, 22)
    for y in range(22):
        for x in range(22):
            d = min(x, y, 21 - x, 21 - y)
            far = (x == 21 - d or y == 21 - d)   # nedre/högra sidan av ringen
            if d == 0:
                c = 'inkwarm'
            elif d == 1:
                c = 'y3' if far else 'y1'
            elif d == 2:
                c = 'y4' if far else 'y2'
            elif d == 3:
                c = 'y5'
            else:
                c = 'ink'
            px(im, x, y, c)
    px(im, 1, 1, 'white')
    # rankor: L-formad guldvolut med ett litet blad i varje inre hörn
    orn = ["ccd",
           "ch.",
           "d.."]
    L = {'c': 'y3', 'd': 'y4', 'g': 'g3', 'h': 'g4'}
    for j, r in enumerate(orn):
        for i, ch in enumerate(r):
            if ch == '.':
                continue
            for (xx, yy) in [(4 + i, 4 + j), (17 - i, 4 + j), (4 + i, 17 - j), (17 - i, 17 - j)]:
                px(im, xx, yy, L[ch])
    # små röda stenar mitt på ramens sidor
    for (x, y) in [(10, 1), (11, 1), (1, 10), (1, 11)]:
        px(im, x, y, 'r1')
    for (x, y) in [(10, 2), (11, 2), (2, 10), (2, 11)]:
        px(im, x, y, 'r3')
    for (x, y) in [(10, 19), (11, 19), (19, 10), (19, 11)]:
        px(im, x, y, 'r2')
    for (x, y) in [(10, 20), (11, 20), (20, 10), (20, 11)]:
        px(im, x, y, 'r4')
    return im


def build():
    panel_stone(); panel_parch(); panel_wood(); panel_dark(); bubble()
    buttons()
    reg('btn_round', btn_round()); reg('btn_round_down', btn_round(True))
    reg('slot', slot(), slice=6); reg('slot_sel', slot(True), slice=6)
    reg('dot', dot()); reg('badge', badge(), slice=3)
    reg('bar_bg', bar('bg'), slice=4); reg('bar_fill', bar('fill'), slice=4); reg('bar_fill_gold', bar('gold'), slice=4)
    reg('card', card('card'), slice=8); reg('card_today', card('today'), slice=8); reg('card_taken', card('taken'), slice=8)
    reg('card_big', card('big'), slice=10)
    reg('ribbon', ribbon(), slice=7)
    reg('tab', tab(), slice=6); reg('tab_sel', tab(True), slice=6)
    reg('initial', initial())
    return SPR
