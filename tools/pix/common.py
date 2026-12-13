# -*- coding: utf-8 -*-
"""Gemensamma hjälpmedel för pixelgrafiken i Owlstone Blocks (alla tre grafiker importerar den här).
ÄNDRA INTE filen (den delas) – lägg egna hjälpfunktioner i din egen mapp (tools/pix/a|b|c).

    import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    from common import *
"""
import os, json
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ASSETS = os.path.join(ROOT, 'assets')
PREV = os.path.join(ASSETS, '_preview')


def h(s, a=255):
    s = s.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


# ---------- paletten (håll dig till den; enstaka mellantoner får läggas till) ----------
# Konceptets fem: #2b2a3a (bläck), #6b7a8f (huggen sten), #e8dcc0 (pergament), #e0a43c (guld/ljus), #5f8f4e (mossa)
P = {
    # konturer (aldrig ren svart)
    'ink': '#2b2a3a', 'ink2': '#1d1c28', 'inkwarm': '#3e2a22', 'inkstone': '#2f3542',
    # huggen sten, gråblå (granit, grundstenen)
    'st1': '#dfe4ea', 'st2': '#b4bdca', 'st3': '#8f9bad', 'st4': '#6b7a8f', 'st5': '#515e72', 'st6': '#3b4556',
    # pergament / kräm
    'c1': '#fdf8ea', 'c2': '#f3ead4', 'c3': '#e8dcc0', 'c4': '#cfbf9a', 'c5': '#a99872', 'c6': '#7c6c4e',
    # guld / ljus / förgyllning
    'y1': '#fff3bf', 'y2': '#f7d57f', 'y3': '#e0a43c', 'y4': '#b97c27', 'y5': '#87541c',
    # mossa / gräs
    'g1': '#d8e9a6', 'g2': '#acca7c', 'g3': '#83ad61', 'g4': '#5f8f4e', 'g5': '#456c3b', 'g6': '#2f4b2c',
    # trä (ramen, bjälkar, hyllor)
    'e1': '#dcb88c', 'e2': '#bb8f63', 'e3': '#956a40', 'e4': '#704b2d', 'e5': '#50341f', 'e6': '#37241a',
    # järn (beslag, gångjärn, nitar)
    'i1': '#b9bec6', 'i2': '#8a909a', 'i3': '#5f6470', 'i4': '#3d414b',
    # sandsten
    'sa1': '#f3dfb8', 'sa2': '#dfbf8f', 'sa3': '#c49a6b', 'sa4': '#9c7352', 'sa5': '#6f503a',
    # marmor (ådrorna i mv)
    'm1': '#ffffff', 'm2': '#f2efea', 'm3': '#ddd8d0', 'm4': '#bdb5ab', 'm5': '#958c82', 'mv': '#9a93ac',
    # skiffer
    'sl1': '#8e9aab', 'sl2': '#6d7889', 'sl3': '#525b6c', 'sl4': '#3c4351', 'sl5': '#292e39',
    # tegel / tak / röda vimplar
    'r1': '#ec8a70', 'r2': '#cc5f48', 'r3': '#9c4035', 'r4': '#6c2b27',
    # kvällshimmel
    'k1': '#ffdca6', 'k2': '#f6b88c', 'k3': '#dc8f8d', 'k4': '#a07fac', 'k5': '#665f92', 'k6': '#403d6c',
    # natthimmel
    'n1': '#52639a', 'n2': '#38466f', 'n3': '#262f50', 'n4': '#171c33',
    # ugglefjädrar (bruna)
    'o1': '#f5e6c8', 'o2': '#dcbd90', 'o3': '#b48e60', 'o4': '#8c6743', 'o5': '#65452b', 'o6': '#442a1b',
    # levande ljus
    'l1': '#fffbe3', 'l2': '#ffe7a3', 'l3': '#ffc561', 'l4': '#f0913a',
    # blyinfattat glas (fönster)
    'w1': '#9cc6e6', 'w2': '#5b8cbf', 'w3': '#3a5f91', 'v1': '#c2a6de', 'v2': '#8364b0', 'p1': '#f4b1c0', 'p2': '#d1758d',
    'white': '#ffffff',
}
C = {k: h(v) for k, v in P.items()}
CLEAR = (0, 0, 0, 0)


def new(w, hh, fill=CLEAR):
    return Image.new('RGBA', (w, hh), fill)


def px(im, x, y, c):
    """Sätt en pixel (c = färgnamn ur P, hexsträng eller tuple). Utanför bilden = ingenting."""
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), col(c))


def col(c):
    if isinstance(c, tuple):
        return c
    if c in C:
        return C[c]
    return h(c)


def rect(im, x, y, w, hh, c):
    c = col(c)
    for yy in range(max(0, y), min(im.height, y + hh)):
        for xx in range(max(0, x), min(im.width, x + w)):
            im.putpixel((xx, yy), c)


def grid(im, x, y, rows, legend):
    """Rita ett teckenrutnät: rows = lista av strängar, legend = {tecken: färg}; '.' och ' ' = genomskinligt."""
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch in '. ':
                continue
            px(im, x + i, y + j, legend[ch])


def outline(im, c='ink', diagonal=False):
    """Lägg en 1 px kontur runt allt som inte är genomskinligt (ritar bara på genomskinliga pixlar)."""
    c = col(c)
    src = im.copy(); w, hh = im.size; a = src.load(); out = im.load()
    nb = [(1, 0), (-1, 0), (0, 1), (0, -1)] + ([(1, 1), (-1, 1), (1, -1), (-1, -1)] if diagonal else [])
    for y in range(hh):
        for x in range(w):
            if a[x, y][3] != 0:
                continue
            for dx, dy in nb:
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < hh and a[xx, yy][3] != 0:
                    out[x, y] = c
                    break
    return im


def strip(frames):
    """Sätt ihop lika stora bildrutor till en vågrät remsa."""
    w, hh = frames[0].size
    out = new(w * len(frames), hh)
    for i, f in enumerate(frames):
        out.alpha_composite(f, (i * w, 0))
    return out


def save(im, rel):
    """Spara under assets/<rel> (skapar mappen)."""
    p = os.path.join(ASSETS, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p)
    return rel.replace('\\', '/')


def preview(name, images, scale=4, cols=8, bg='#5f8f4e', pad=4):
    """Översiktsbild assets/_preview/<name>.png: bilderna i ett rutnät, förstorade (titta på den med Read!)."""
    os.makedirs(PREV, exist_ok=True)
    cw = max(i.width for i in images) + pad; ch = max(i.height for i in images) + pad
    rows = (len(images) + cols - 1) // cols
    sheet = Image.new('RGBA', (cw * min(cols, len(images)) + pad, ch * rows + pad), h(bg))
    for n, im in enumerate(images):
        sheet.alpha_composite(im, (pad + (n % cols) * cw, pad + (n // cols) * ch))
    sheet = sheet.resize((sheet.width * scale, sheet.height * scale), Image.NEAREST)
    p = os.path.join(PREV, name + '.png')
    sheet.convert('RGB').save(p)
    return p


def write_manifest(letter, data):
    """assets/manifest-<letter>.json (a = miljö, b = figurer, c = gränssnitt)."""
    p = os.path.join(ASSETS, 'manifest-%s.json' % letter)
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    return p
