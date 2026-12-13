# -*- coding: utf-8 -*-
"""Egna hjälpmedel för gränssnittsgrafiken (del C). Bygger på ../common.py (som inte ändras)."""
import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from common import *  # noqa
from PIL import Image

UI = 'ui'


def rgba(c, a=None):
    t = col(c)
    if a is not None:
        t = (t[0], t[1], t[2], a)
    return t


def getp(im, x, y):
    if 0 <= x < im.width and 0 <= y < im.height:
        return im.getpixel((x, y))
    return CLEAR


def solid(im, x, y):
    return getp(im, x, y)[3] != 0


# ---------- former och masker ----------

def rr_mask(w, hh, ins=(2, 1)):
    """Rundad rektangel: ins = indrag per rad från hörnet (t.ex. (2,1) = två rader med 2 och 1 px indrag)."""
    m = [[True] * w for _ in range(hh)]
    for i, d in enumerate(ins):
        for x in range(d):
            for y in (i, hh - 1 - i):
                if 0 <= y < hh:
                    m[y][x] = False
                    m[y][w - 1 - x] = False
    return m


def mask_edge_dist(m):
    """Avstånd (4-grannar, i steg) från maskens kant för varje pixel i masken (0 = kantpixel)."""
    hh = len(m); w = len(m[0])
    INF = 999
    d = [[INF if m[y][x] else -1 for x in range(w)] for y in range(hh)]
    from collections import deque
    q = deque()
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if not (0 <= xx < w and 0 <= yy < hh) or not m[yy][xx]:
                    d[y][x] = 0; q.append((x, y)); break
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            xx, yy = x + dx, y + dy
            if 0 <= xx < w and 0 <= yy < hh and d[yy][xx] == INF:
                d[yy][xx] = d[y][x] + 1; q.append((xx, yy))
    return d


def disk(cx, cy, r):
    return lambda x, y: (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r


# ---------- materialrutnät med automatisk skuggning ----------
# Varje material: (blänk, bas, skugga, mörk) – blänk uppe/vänster, skugga nere/höger.
MAT = {
    'g': ('y1', 'y2', 'y3', 'y4'),      # guld
    'G': ('y2', 'y3', 'y4', 'y5'),      # brons / mörkare guld
    's': ('st1', 'st2', 'st4', 'st5'),  # sten
    'S': ('st3', 'st4', 'st5', 'st6'),  # mörk sten (tom stjärna)
    'w': ('e1', 'e2', 'e4', 'e5'),      # trä
    'W': ('e2', 'e3', 'e5', 'e6'),      # mörkt trä
    'i': ('i1', 'i2', 'i3', 'i4'),      # järn/stål
    'p': ('c1', 'c2', 'c4', 'c5'),      # pergament / murbruk
    'P': ('c2', 'c3', 'c5', 'c6'),      # mörkare pergament (rullar)
    'r': ('r1', 'r2', 'r3', 'r4'),      # rött
    'm': ('g2', 'g3', 'g5', 'g6'),      # grönt
    'b': ('w1', 'w2', 'w3', 'w3'),      # blått
    'o': ('o3', 'o4', 'o5', 'o6'),      # ugglebrun
    'u': ('o1', 'o2', 'o3', 'o4'),      # ljus ugglefjäder
    'l': ('l1', 'l2', 'l3', 'l4'),      # ljus
    'n': ('white', 'm2', 'm4', 'm5'),   # vitt (marmor/snö)
    'v': ('v1', 'v1', 'v2', 'v2'),      # lila
}
# Fasta färger (ingen skuggning)
FIX = {
    'K': 'ink', 'Z': 'ink2', 'X': 'white', 'Y': 'y3', 'y': 'y4', 'a': 'y1',
    'R': 'r2', 'T': 'r3', 'U': 'r4', 'Q': 'r1', 'C': 'c4', 'c': 'c5', 'E': 'e4', 'e': 'e3',
    '1': 'l1', '2': 'l2', '3': 'l3', '4': 'l4', 'O': 'o5', 'k': 'inkwarm', 'B': 'w2', 'H': 'g4',
    'D': 'st4', 'd': 'st5', 'A': 'st2', 'I': 'i3', 'h': 'g2', 'j': 'mv', 'q': 'e5', 'F': 'st6',
}


def matgrid(rows, extra=None, outline_c='ink', fix=None, shade=True):
    """Rita ett rutnät där gemener/vissa versaler = material (skuggas automatiskt) och FIX = fasta färger.
    Lägger sedan en kontur runt allt. Returnerar bilden."""
    fx = dict(FIX)
    user = fix or {}
    if fix:
        fx.update(fix)
    hh = len(rows); w = max(len(r) for r in rows)
    rows = [r.ljust(w, '.') for r in rows]
    im = new(w, hh)

    def same(x, y, ch):
        return 0 <= x < w and 0 <= y < hh and rows[y][x] == ch

    for y in range(hh):
        for x in range(w):
            ch = rows[y][x]
            if ch in '. ':
                continue
            if ch in user or (ch in fx and ch not in MAT):
                px(im, x, y, fx[ch]); continue
            ramp = MAT[ch]
            if not shade:
                px(im, x, y, ramp[1]); continue
            up = same(x, y - 1, ch); lf = same(x - 1, y, ch)
            dn = same(x, y + 1, ch); rt = same(x + 1, y, ch)
            if not up or not lf:
                c = ramp[0]
                if not dn and not rt:
                    c = ramp[1]
            elif not dn and not rt:
                c = ramp[3]
            elif not dn or not rt:
                c = ramp[2]
            else:
                c = ramp[1]
            px(im, x, y, c)
    if extra:
        extra(im)
    if outline_c:
        outline(im, outline_c)
    return im


def recolor(im, mapping):
    out = im.copy(); p = out.load()
    m = {col(a)[:3]: col(b) for a, b in mapping.items()}
    for y in range(out.height):
        for x in range(out.width):
            c = p[x, y]
            if c[3] and c[:3] in m:
                p[x, y] = m[c[:3]]
    return out


def mirror(im):
    return im.transpose(Image.FLIP_LEFT_RIGHT)


# ---------- 9-slice (för förhandsvisningar: sträcker som spelet, eller lägger plattor om tile) ----------

def nine(src, s, w, hh, tile=False):
    sw, sh = src.size
    out = new(w, hh)
    xs = [(0, s, 0, s), (s, sw - s, s, w - s), (sw - s, sw, w - s, w)]
    ys = [(0, s, 0, s), (s, sh - s, s, hh - s), (sh - s, sh, hh - s, hh)]
    for (sx0, sx1, dx0, dx1) in xs:
        for (sy0, sy1, dy0, dy1) in ys:
            if sx1 <= sx0 or sy1 <= sy0 or dx1 <= dx0 or dy1 <= dy0:
                continue
            piece = src.crop((sx0, sy0, sx1, sy1))
            tw, th = dx1 - dx0, dy1 - dy0
            if tile:
                part = new(tw, th)
                for yy in range(0, th, piece.height):
                    for xx in range(0, tw, piece.width):
                        part.alpha_composite(piece, (xx, yy))
            else:
                part = piece.resize((tw, th), Image.NEAREST)
            out.alpha_composite(part, (dx0, dy0))
    return out


def bigger(im, k):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)


def save_prev(im, name, scale=4):
    os.makedirs(PREV, exist_ok=True)
    p = os.path.join(PREV, name + '.png')
    big = bigger(im, scale)
    if big.mode == 'RGBA':
        bg = Image.new('RGBA', big.size, h('#5f8f4e'))
        bg.alpha_composite(big)
        big = bg
    big.convert('RGB').save(p)
    return p
