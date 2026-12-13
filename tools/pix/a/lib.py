# -*- coding: utf-8 -*-
"""Grafiker A: gemensamma verktyg för klostret och miljön (canvas med 3/4-projektion, material, fönster, ruin, skiss)."""
import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from common import *  # noqa
from PIL import Image

# ---------------- ramper (ljus -> mörk) ----------------
RAMPS = {
    'e': ['e1', 'e2', 'e3', 'e4', 'e5', 'e6'],
    'st': ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'inkstone'],
    'sa': ['sa1', 'sa2', 'sa3', 'sa4', 'sa5', 'e5'],
    'r': ['r1', 'r2', 'r3', 'r4', 'inkwarm'],
    'sl': ['sl1', 'sl2', 'sl3', 'sl4', 'sl5'],
    'g': ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'],
    'i': ['i1', 'i2', 'i3', 'i4', 'ink'],
    'y': ['y1', 'y2', 'y3', 'y4', 'y5'],
    'c': ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
    'o': ['o1', 'o2', 'o3', 'o4', 'o5', 'o6'],
    'l': ['l1', 'l2', 'l3', 'l4'],
    'm': ['m1', 'm2', 'm3', 'm4', 'm5'],
    'k': ['k1', 'k2', 'k3', 'k4', 'k5', 'k6'],
    'n': ['n1', 'n2', 'n3', 'n4'],
    'w': ['w1', 'w2', 'w3'],
}
KEY2R = {}
for _r, _ks in RAMPS.items():
    for _i, _k in enumerate(_ks):
        KEY2R.setdefault(_k, (_r, _i))


def tone(key, d):
    if key not in KEY2R or d == 0:
        return key
    r, i = KEY2R[key]
    ks = RAMPS[r]
    return ks[max(0, min(len(ks) - 1, i + d))]


def R(ramp, i):
    ks = RAMPS[ramp]
    return ks[max(0, min(len(ks) - 1, i))]


def hn(*a):
    """Deterministiskt brus 0..1."""
    x = 2166136261
    for v in a:
        x ^= (int(v) * 2654435761 + 0x9e37) & 0xffffffff
        x = (x * 16777619) & 0xffffffff
    x ^= x >> 15
    x = (x * 0x2c1b3c6d) & 0xffffffff
    x ^= x >> 12
    x = (x * 0x297a2d39) & 0xffffffff
    x ^= x >> 15
    return (x & 0xffffff) / float(0x1000000)


BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def lum(key):
    c = col(key)
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


# ---------------- canvas med 3/4-projektion ----------------
class Cv:
    """Pixelyta med färgnyckel, etikett, ytnummer och skuggflagga per pixel.
    3D: X åt höger, Y uppåt, Z inåt (djup). Skärm: sx = ox + X + Z, sy = by - Y - Z/2."""

    def __init__(s, w, h, ox, by, ruin=False, seed=1):
        s.w, s.h, s.ox, s.by, s.ruin, s.seed = w, h, ox, by, ruin, seed
        s.c = [[None] * w for _ in range(h)]
        s.l = [[None] * w for _ in range(h)]
        s.f = [[0] * w for _ in range(h)]
        s.sh = [[0] * w for _ in range(h)]
        s.nf = 0
        s.rng = random.Random(seed)

    def newf(s):
        s.nf += 1
        return s.nf

    def put(s, x, y, c, lab=None, fid=0, shade=0):
        x = int(math.floor(x)); y = int(math.floor(y))
        if 0 <= x < s.w and 0 <= y < s.h:
            if c is None:
                s.c[y][x] = None; s.l[y][x] = None; s.f[y][x] = 0; s.sh[y][x] = 0
            else:
                s.c[y][x] = c; s.l[y][x] = lab; s.f[y][x] = fid; s.sh[y][x] = shade

    def get(s, x, y):
        x = int(math.floor(x)); y = int(math.floor(y))
        if 0 <= x < s.w and 0 <= y < s.h:
            return s.c[y][x]
        return None

    def lab(s, x, y):
        x = int(math.floor(x)); y = int(math.floor(y))
        if 0 <= x < s.w and 0 <= y < s.h:
            return s.l[y][x]
        return None

    def P(s, X, Y, Z):
        return (s.ox + X + Z, s.by - Y - Z / 2.0)

    def quad(s, O, A, B, tex, lab, inside=None, tri=False, shade=0, fid=None, conv=False):
        """Yta O + a(A-O) + b(B-O), a,b i [0,1). tex(u,v) -> färg | (färg, etikett) | (färg, etikett, fid) | None.
        u, v i 3D-längd. tri=True: bara a+b<=1 (triangel). conv=True: u normeras över raden (konvergerande)."""
        U = (A[0] - O[0], A[1] - O[1], A[2] - O[2]); V = (B[0] - O[0], B[1] - O[1], B[2] - O[2])
        Lu = math.sqrt(sum(t * t for t in U)); Lv = math.sqrt(sum(t * t for t in V))
        pu = (U[0] + U[2], -U[1] - U[2] / 2.0); pv = (V[0] + V[2], -V[1] - V[2] / 2.0)
        o = s.P(*O)
        xs = [o[0], o[0] + pu[0], o[0] + pv[0], o[0] + pu[0] + pv[0]]
        ys = [o[1], o[1] + pu[1], o[1] + pv[1], o[1] + pu[1] + pv[1]]
        det = pu[0] * pv[1] - pu[1] * pv[0]
        if abs(det) < 1e-9:
            return 0
        if fid is None:
            fid = s.newf()
        for py in range(max(0, int(math.floor(min(ys))) - 1), min(s.h, int(math.ceil(max(ys))) + 1)):
            for qx in range(max(0, int(math.floor(min(xs))) - 1), min(s.w, int(math.ceil(max(xs))) + 1)):
                dx = qx + 0.5 - o[0]; dy = py + 0.5 - o[1]
                a = (dx * pv[1] - dy * pv[0]) / det
                b = (pu[0] * dy - pu[1] * dx) / det
                if a < 0 or a >= 1 or b < 0 or b >= 1:
                    continue
                if tri and a + b > 1:
                    continue
                if conv and tri:
                    u = (a / (1 - b) if b < 1 else 0.5) * Lu
                else:
                    u = a * Lu
                v = b * Lv
                if inside is not None and not inside(u, v):
                    continue
                r = tex(u, v)
                if r is None:
                    continue
                if isinstance(r, tuple):
                    c = r[0]; lb = r[1]; ff = r[2] if len(r) > 2 else fid
                else:
                    c, lb, ff = r, lab, fid
                if c == 'CLEAR':
                    s.put(qx, py, None)
                else:
                    s.put(qx, py, c, lb, ff, shade)
        return fid

    # rektangulär vägg i planet Z=const (front) eller X=const (sida)
    def front(s, X, Y, Z, W, H, tex, lab='wall', inside=None, shade=0, fid=None):
        return s.quad((X, Y, Z), (X + W, Y, Z), (X, Y + H, Z), tex, lab, inside, shade=shade, fid=fid)

    def side(s, X, Y, Z, D, H, tex, lab='wall', inside=None, shade=1, fid=None):
        return s.quad((X, Y, Z), (X, Y, Z + D), (X, Y + H, Z), tex, lab, inside, shade=shade, fid=fid)

    def top(s, X, Y, Z, W, D, tex, lab='top', inside=None, shade=0, fid=None):
        return s.quad((X, Y, Z), (X + W, Y, Z), (X, Y, Z + D), tex, lab, inside, shade=shade, fid=fid)

    def line(s, x0, y0, x1, y1, c, lab='detail', fid=None):
        if fid is None:
            fid = s.newf()
        x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
        dx = abs(x1 - x0); dy = -abs(y1 - y0); sx = 1 if x0 < x1 else -1; sy = 1 if y0 < y1 else -1
        err = dx + dy
        while True:
            s.put(x0, y0, c, lab, fid)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy; x0 += sx
            if e2 <= dx:
                err += dx; y0 += sy
        return fid

    def grid(s, x, y, rows, legend, lab='detail', fid=None):
        if fid is None:
            fid = s.newf()
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in '. ':
                    continue
                v = legend[ch]
                if isinstance(v, tuple):
                    s.put(x + i, y + j, v[0], v[1], fid)
                else:
                    s.put(x + i, y + j, v, lab, fid)
        return fid

    def opaque(s, x, y):
        return 0 <= x < s.w and 0 <= y < s.h and s.c[y][x] is not None


# ---------------- material (texturer i ytans u,v) ----------------
def ashlar(ramp, t, seed=0, course=4, lens=(6, 7), light=True, mortar=1):
    """Huggen kvadersten: skift med fogar, ljus överkant/vänsterkant, ditherad variation, mejselmärken."""
    def tex(u, v, tt=None):
        T = t if tt is None else tt
        iu = int(math.floor(u)); iv = int(math.floor(v))
        row = iv // course; rv = iv % course
        L = lens[0] if hn(seed, row, 1) < 0.5 else lens[1]
        off = int(hn(seed, row, 2) * L)
        bu = (iu + off) % L; bi = (iu + off) // L
        if rv == course - 1:
            return R(ramp, T + mortar)
        if bu == 0:
            return R(ramp, T + mortar)
        var = hn(seed, row, bi, 3)
        bt = T
        if var < 0.22 and (iu + iv) % 2 == 0:
            bt = T + 1
        elif var > 0.86 and (iu + iv) % 2 == 0:
            bt = T - 1
        if light and rv == course - 2 and bu <= L - 2 and hn(seed, iu, iv, 4) < 0.55:
            bt = T - 1
        elif light and bu == 1 and rv > 0 and hn(seed, iu, iv, 5) < 0.4:
            bt = T - 1
        elif rv == 0 and bu == L - 1:
            bt = T + 1
        if hn(seed, iu, iv, 6) < 0.035:
            bt = T + 1
        return R(ramp, bt)
    return tex


def rubble_stone(ramp, t, seed=0):
    """Oregelbunden bruten sten (för låga murar)."""
    def tex(u, v, tt=None):
        T = t if tt is None else tt
        iu = int(math.floor(u)); iv = int(math.floor(v))
        row = iv // 3; rv = iv % 3
        L = 3 + int(hn(seed, row) * 3)
        off = int(hn(seed, row, 9) * L)
        bu = (iu + off) % L
        if rv == 2 or bu == 0:
            return R(ramp, T + 1)
        if rv == 1 and bu == 1:
            return R(ramp, T - 1)
        return R(ramp, T)
    return tex


def tiles(ramp, t, seed=0, row=3, w=3):
    """Taktegel (kupigt): kolumner med ljus/mörk sida och skuggrad mellan raderna. v=0 vid takfoten."""
    def tex(u, v):
        iu = int(math.floor(u)); iv = int(math.floor(v))
        r = iv // row; rv = iv % row
        cu = (iu + (r % 2) * 1) % w
        if rv == 0:
            return R(ramp, t + 1) if cu != 0 or hn(seed, iu, r) < 0.6 else R(ramp, t + 2)
        if cu == 0:
            return R(ramp, t - 1) if rv == row - 1 else R(ramp, t)
        if cu == w - 1:
            return R(ramp, t + 1)
        if hn(seed, iu, iv) < 0.05:
            return R(ramp, t + 1)
        return R(ramp, t)
    return tex


def slates(ramp, t, seed=0, row=2, L=4):
    """Skiffertak: rader med förskjutna fogar."""
    def tex(u, v):
        iu = int(math.floor(u)); iv = int(math.floor(v))
        r = iv // row; rv = iv % row
        off = (r % 2) * (L // 2) + int(hn(seed, r) * 2)
        bu = (iu + off) % L
        if rv == 0:
            return R(ramp, t + 1)
        if bu == 0:
            return R(ramp, t + 1) if hn(seed, iu, r) < 0.8 else R(ramp, t)
        if bu == 1 and hn(seed, iu, iv, 2) < 0.5:
            return R(ramp, t - 1)
        return R(ramp, t)
    return tex


def planks(ramp, t, seed=0, w=3, vertical=True):
    def tex(u, v):
        iu = int(math.floor(u)); iv = int(math.floor(v))
        a, b = (iu, iv) if vertical else (iv, iu)
        bu = a % w
        if bu == w - 1:
            return R(ramp, t + 1)
        if bu == 0 and hn(seed, a // w, b // 4) < 0.5:
            return R(ramp, t - 1)
        if hn(seed, a // w, b, 7) < 0.08:
            return R(ramp, t + 1)
        return R(ramp, t)
    return tex


def flat(key):
    return lambda u, v: key


def dither2(k1, k2):
    return lambda u, v: k1 if (int(u) + int(v)) % 2 == 0 else k2


# ---------------- detaljer (dekaler i ytans heltalskoordinater, dv uppåt) ----------------
class Decals:
    def __init__(s, cv):
        s.cv = cv
        s.d = {}

    def add(s, u0, v0, pix, fid=None):
        if fid is None:
            fid = s.cv.newf()
        for (du, dv), cl in pix.items():
            if cl is None:
                continue
            c, lb = cl if isinstance(cl, tuple) else (cl, 'detail')
            s.d[(u0 + du, v0 + dv)] = (c, lb, fid)
        return fid

    def wrap(s, base, holes=(), seed=0, hole_in='ink'):
        cv = s.cv

        def tex(u, v):
            iu = int(math.floor(u)); iv = int(math.floor(v))
            if (iu, iv) in s.d:
                return s.d[(iu, iv)]
            if cv.ruin:
                for (hu, hv, rx, ry) in holes:
                    d = ((u - hu) / rx) ** 2 + ((v - hv) / ry) ** 2 + (hn(seed, iu, iv, 11) - 0.5) * 0.6
                    if d < 1:
                        if d > 0.7 and v > hv:
                            return ('st6', 'hole')
                        return (hole_in if (iu + iv) % 3 else 'st6', 'hole')
            return base(u, v)
        return tex


def arch_shape(w, h, kind):
    """Mängd (du,dv) för en öppning w x h med valv. dv=0 nederst."""
    S = set()
    for dv in range(h):
        for du in range(w):
            S.add((du, dv))
    if kind == 'rect':
        return S
    cut = []
    if kind == 'lancet':  # spetsbåge
        if w <= 3:
            cut = [(0, h - 1), (w - 1, h - 1)]
        elif w == 4:
            cut = [(0, h - 1), (3, h - 1), (0, h - 2), (3, h - 2)]
        else:
            k = (w - 1) // 2
            for j in range(k):
                for du in range(w):
                    if abs(du - (w - 1) / 2.0) > (j + 0.5) * (w / 2.0) / k:
                        cut.append((du, h - 1 - (k - 1 - j)))
    elif kind == 'round':
        r = w / 2.0
        for dv in range(h - int(math.ceil(r)), h):
            for du in range(w):
                yy = dv - (h - r) + 0.5
                xx = du + 0.5 - w / 2.0
                if xx * xx + yy * yy > r * r + 0.3:
                    cut.append((du, dv))
    for p in cut:
        S.discard(p)
    return S


def ring(S):
    """Pixlarna runt en mängd (4-grannar)."""
    out = set()
    for (x, y) in S:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1)):
            p = (x + dx, y + dy)
            if p not in S:
                out.add(p)
    return out


def window(cv, w, h, kind='round', frame='st6', sill='st2', mull=False, bar=None, fill='lit', shutters=None, seed=0):
    """Fönster som dekal. fill: 'lit' (levande ljus), 'books', 'stained', 'dark'. Ruin -> mörka hål."""
    S = arch_shape(w, h, kind)
    pix = {}
    ruin = cv.ruin
    for p in ring(S):
        if p[1] < 0:
            continue
        pix[p] = (frame if not (ruin and hn(seed, p[0], p[1], 3) < 0.25) else tone(frame, -1), 'frame')
    if sill:
        for du in range(-1, w + 1):
            if not ruin or hn(seed, du, 9) < 0.6:
                pix[(du, -1)] = (sill, 'sill')
    topv = max(dv for (_, dv) in S)
    for (du, dv) in S:
        if ruin:
            c = 'ink' if (dv > 0 or du % 2) else 'st6'
            if dv == 0 and du == w - 1:
                c = 'st6'
            pix[(du, dv)] = (c, 'hole')
            continue
        if mull and du == w // 2 and w >= 5:
            pix[(du, dv)] = (frame, 'frame'); continue
        if bar is not None and dv == bar:
            pix[(du, dv)] = (frame, 'frame'); continue
        if fill == 'lit':
            if du == 0 or dv == topv or (du, dv + 1) not in S:
                c = 'l3'
            else:
                c = 'l2'
            if dv == 0:
                c = 'l3' if du % 2 else 'l4'
            if du == 1 and dv == topv - 1 and w >= 3:
                c = 'l1'
            pix[(du, dv)] = (c, 'lit')
        elif fill == 'books':
            if dv >= h - 2 or (du, dv + 1) not in S:
                pix[(du, dv)] = ('l2' if du else 'l3', 'lit')
            elif dv == 0:
                pix[(du, dv)] = ('e4', 'detail')
            else:
                bk = ['r2', 'w2', 'y4', 'g4', 'v2', 'r3', 'e3', 'sa3'][int(hn(seed, du, dv // 3) * 8)]
                if dv == h - 3 and hn(seed, du, 5) < 0.4:
                    bk = 'l3'
                pix[(du, dv)] = (bk, 'detail')
        elif fill == 'stained':
            gl = ['w1', 'v1', 'p1', 'l2', 'w1', 'v1'][(du // 2 + dv // 3 + seed) % 6]
            if dv % 3 == 2 and w >= 3:
                gl = frame if (du + dv) % 2 else 'l3'
            pix[(du, dv)] = (gl, 'lit' if gl.startswith('l') else 'glass')
        elif fill == 'dark':
            pix[(du, dv)] = ('st6', 'detail')
    if shutters:
        for dv in range(h):
            for du in (-2, w + 1):
                if ruin:
                    if du == w + 1 or hn(seed, dv, 4) < 0.4:
                        continue
                    pix[(du, dv)] = ('st5', 'wood')
                else:
                    c = shutters if dv % 2 == 0 else tone(shutters, 1)
                    pix[(du, dv)] = (c, 'wood')
    return pix


def door(cv, w, h, kind='round', wood='e3', frame='st6', seed=0, studs=True, open_=False):
    S = arch_shape(w, h, kind)
    pix = {}
    for p in ring(S):
        if p[1] >= 0:
            pix[p] = (frame, 'frame')
    for (du, dv) in S:
        if cv.ruin:
            c = 'ink' if (dv > 1 or du % 3) else 'st6'
            if du == 1 and dv < h - 3:
                c = 'st5'
            pix[(du, dv)] = (c, 'hole')
            continue
        if open_:
            pix[(du, dv)] = ('l3' if dv < h // 2 else 'l2', 'lit')
            continue
        c = wood
        if du % 2 == 1:
            c = tone(wood, 1)
        if du == 0:
            c = tone(wood, -1)
        if dv in (2, h - 4) and studs:
            c = 'i3' if du % 2 == 0 else 'i2'
        if w >= 5 and du == w // 2 and not studs:
            c = tone(wood, 2)
        pix[(du, dv)] = (c, 'wood')
    if not cv.ruin and w >= 5:
        pix[(w // 2 + 1, h // 2)] = ('y3', 'metal')
    return pix


def rose(cv, r=4, frame='st6', seed=0):
    """Rosettfönster (runt, kronbladsmönster utan ekrar)."""
    pix = {}
    for dv in range(-r - 1, r + 2):
        for du in range(-r - 1, r + 2):
            d = math.sqrt((du) ** 2 + (dv) ** 2)
            if d <= r + 0.5:
                if cv.ruin:
                    pix[(du, dv)] = ('ink' if d < r - 0.5 else 'st6', 'hole')
                    continue
                if d < 1.2:
                    c, lb = 'l1', 'lit'
                elif d < 2.0:
                    c, lb = 'y2', 'lit'
                elif d < 2.6:
                    c, lb = frame, 'frame'
                elif d > r - 0.5:
                    c, lb = frame, 'frame'
                else:
                    ang = math.atan2(dv, du) + math.pi / 6
                    sec = int((ang % (2 * math.pi)) / (2 * math.pi) * 6)
                    c = ['p1', 'w1', 'v1', 'p1', 'w1', 'v1'][sec]
                    lb = 'glass'
                    if d > r - 1.3 and sec % 2 == 0:
                        c, lb = 'l2', 'lit'
                pix[(du, dv)] = (c, lb)
            elif d <= r + 1.5:
                pix[(du, dv)] = (tone(frame, -3) if du + dv < 0 else tone(frame, -1), 'frame')
    return pix


# ---------------- runda former i skärmrymd ----------------
def cylinder(cv, Xc, Zc, Y0, r, H, ramp, t, seed=0, decal=None, lab='wall', top_cut=None, holes=(), course=4):
    """Rund mur. decal: dict {(iu,iv): (färg, etikett)} med u = båglängd (framsidans mitt = r*pi/2)."""
    sx, gy = cv.P(Xc, Y0, Zc)
    ry = r * 0.42
    base = ashlar(ramp, t, seed=seed, course=course, lens=(5, 6))
    fid = cv.newf()
    for qx in range(int(math.floor(sx - r)), int(math.ceil(sx + r))):
        n = (qx + 0.5 - sx) / r
        if abs(n) >= 1:
            continue
        bot = gy + ry * math.sqrt(1 - n * n)
        th = math.asin(n)
        u = (th + math.pi / 2) * r
        if n < -0.8:
            tt = t
        elif n < -0.2:
            tt = t - 1
        elif n < 0.3:
            tt = t
        elif n < 0.72:
            tt = t + 1
        else:
            tt = t + 2
        for py in range(int(math.floor(bot - H)) - 1, int(math.ceil(bot)) + 1):
            v = bot - (py + 0.5)
            if v < 0 or v >= H:
                continue
            if top_cut is not None and v >= H - top_cut(int(u)):
                continue
            iu, iv = int(math.floor(u)), int(math.floor(v))
            if decal and (iu, iv) in decal:
                c, lb = decal[(iu, iv)]
                cv.put(qx, py, c, lb, fid + 1 + {'frame': 0, 'sill': 1, 'wall': 2}.get(lb, 3), 1 if n > 0.3 else 0)
                continue
            hole = False
            if cv.ruin:
                for (hu, hv, rx, rry) in holes:
                    d = ((u - hu) / rx) ** 2 + ((v - hv) / rry) ** 2 + (hn(seed, iu, iv, 11) - 0.5) * 0.6
                    if d < 1:
                        cv.put(qx, py, 'ink' if (iu + iv) % 3 else 'st6', 'hole', fid + 9)
                        hole = True
                        break
            if hole:
                continue
            c = base(u, v, tt)
            cv.put(qx, py, c, lab, fid, 1 if n > 0.3 else 0)
    cv.nf += 12
    return (sx, gy - H, ry)


def cone(cv, sx, yb, r, Hc, ramp, t, seed=0, lab='roof', ry=None, cut=None, style='slate'):
    """Koniskt tak: bas-ellips med mitt (sx, yb), radie r, spets Hc ovanför."""
    if ry is None:
        ry = r * 0.42
    apex = yb - Hc
    fid = cv.newf()
    for qx in range(int(math.floor(sx - r)), int(math.ceil(sx + r))):
        n = (qx + 0.5 - sx) / r
        if abs(n) >= 1:
            continue
        bot = yb + ry * math.sqrt(1 - n * n)
        # konens överkant vid denna kolumn
        topy = apex + abs(n) * Hc
        if n < -0.6:
            tt = t
        elif n < -0.1:
            tt = t - 1
        elif n < 0.35:
            tt = t
        elif n < 0.75:
            tt = t + 1
        else:
            tt = t + 2
        for py in range(int(math.floor(topy)), int(math.ceil(bot))):
            yy = py + 0.5
            if yy < topy or yy > bot:
                continue
            # radnummer längs sluttningen (böjer med ellipsen)
            fr = (yy - apex) / (bot - apex) if bot > apex else 0
            rowp = fr * (Hc + ry)
            if cut is not None and not cut(n, fr):
                continue
            ir = int(rowp)
            c = R(ramp, tt)
            if style == 'slate':
                if ir % 3 == 0:
                    c = R(ramp, tt + 1)
                elif (qx + (ir // 3) * 2) % 4 == 0 and ir % 3 == 1:
                    c = R(ramp, tt + 1)
            else:
                if ir % 3 == 0:
                    c = R(ramp, tt + 1)
                elif (qx + ir // 3) % 3 == 0:
                    c = R(ramp, tt - 1) if n < 0.3 else R(ramp, tt)
            cv.put(qx, py, c, lab, fid, 1 if n > 0.3 else 0)
    return apex


def dome(cv, sx, yb, rx, hd, ramp, t, seed=0, lab='roof', ry=None, style='brick', open_slit=None, cut=None):
    """Kupol: halv ellips ovanför yb + framkant (nedre halvellips ry)."""
    if ry is None:
        ry = rx * 0.42
    fid = cv.newf()
    for qx in range(int(math.floor(sx - rx)), int(math.ceil(sx + rx))):
        n = (qx + 0.5 - sx) / rx
        if abs(n) >= 1:
            continue
        hy = hd * math.sqrt(1 - n * n)
        bot = yb + ry * math.sqrt(1 - n * n)
        for py in range(int(math.floor(yb - hy)), int(math.ceil(bot))):
            yy = py + 0.5
            if yy < yb - hy or yy > bot:
                continue
            ny = (yb - yy) / hd if yy < yb else 0
            if cut is not None and not cut(n, ny):
                continue
            # belysning uppifrån vänster
            nz = math.sqrt(max(0, 1 - n * n - ny * ny))
            L = -0.55 * n + 0.55 * ny + 0.62 * nz
            if L > 0.75:
                tt = t - 1
            elif L > 0.45:
                tt = t
            elif L > 0.18:
                tt = t + 1
            else:
                tt = t + 2
            c = R(ramp, tt)
            row = int((yb + ry - yy) / 2.2 + 0.4 * (1 - n * n))
            if style == 'brick':
                if int(yb + ry - yy) % 3 == 0:
                    c = R(ramp, tt + 1)
                elif (qx + (int((yb - yy) // 3) % 2) * 2) % 4 == 0:
                    c = R(ramp, tt + 1)
            elif style == 'slate':
                if row % 2 == 0 and (qx + row) % 3 == 0:
                    c = R(ramp, tt + 1)
            if open_slit and open_slit(qx, py):
                cv.put(qx, py, 'ink' if not cv.ruin else 'ink', 'hole', fid + 1)
                continue
            cv.put(qx, py, c, lab, fid, 1 if L < 0.4 else 0)
    cv.nf += 2


def disc(cv, cx, cy, r, keys, lab='detail', light=(-1, -1)):
    """Liten rund klump (sten, buske, boll). keys = [ljus, mellan, mörk]."""
    fid = cv.newf()
    for py in range(int(math.floor(cy - r)) - 1, int(math.ceil(cy + r)) + 1):
        for qx in range(int(math.floor(cx - r)) - 1, int(math.ceil(cx + r)) + 1):
            dx = qx + 0.5 - cx; dy = py + 0.5 - cy
            d = math.sqrt(dx * dx + dy * dy)
            if d <= r:
                l = (dx * light[0] + dy * light[1]) / (r + 0.01)
                c = keys[0] if l > 0.35 else (keys[1] if l > -0.35 else keys[2])
                cv.put(qx, py, c, lab, fid)
    return fid


def blob(cv, cx, cy, rx, ryy, keys, lab='plant', seed=0, rough=0.35):
    """Oregelbunden buskklump med ljus uppe till vänster."""
    fid = cv.newf()
    for py in range(int(cy - ryy) - 2, int(cy + ryy) + 2):
        for qx in range(int(cx - rx) - 2, int(cx + rx) + 2):
            dx = (qx + 0.5 - cx) / rx; dy = (py + 0.5 - cy) / ryy
            d = dx * dx + dy * dy + (hn(seed, qx // 2, py // 2) - 0.5) * rough
            if d <= 1:
                l = -dx * 0.7 - dy * 0.8
                if l > 0.55:
                    c = keys[0]
                elif l > -0.1:
                    c = keys[1]
                elif l > -0.75:
                    c = keys[2]
                else:
                    c = keys[3] if len(keys) > 3 else keys[2]
                if hn(seed, qx, py, 3) < 0.12:
                    c = keys[min(len(keys) - 1, keys.index(c) + 1)]
                cv.put(qx, py, c, lab, fid)
    return fid


# ---------------- efterbehandling ----------------
WARM = ('r', 'e', 'o', 'y', 'sa', 'c', 'l')


def outline_color(key, ruin):
    if ruin:
        return 'ink'
    if key not in KEY2R:
        return 'ink'
    r = KEY2R[key][0]
    if r in ('r', 'e', 'o', 'y', 'l'):
        return 'inkwarm'
    if r == 'g':
        return 'g6'
    if r in ('st', 'sl', 'i', 'm', 'sa'):
        return 'inkstone'
    return 'ink'


def eave_shadow(cv):
    """Takfotsskugga: väggpixlar direkt under taket blir en ton mörkare."""
    src = [row[:] for row in cv.l]
    for y in range(1, cv.h):
        for x in range(cv.w):
            if src[y][x] in ('wall',) and src[y - 1][x] == 'roof' and cv.c[y][x]:
                cv.c[y][x] = tone(cv.c[y][x], 1)
                if y + 1 < cv.h and src[y + 1][x] == 'wall' and (x + y) % 2 == 0:
                    cv.c[y + 1][x] = tone(cv.c[y + 1][x], 1)


def moss(cv, seed, amount=0.3, roof=0.12):
    """Mossa vid murfoten och lite på takens överkant."""
    for y in range(cv.h):
        for x in range(cv.w):
            lb = cv.l[y][x]
            if lb == 'wall':
                below = cv.l[y + 1][x] if y + 1 < cv.h else None
                below2 = cv.l[y + 2][x] if y + 2 < cv.h else None
                if below is None or below2 is None:
                    if hn(seed, x, y, 21) < amount:
                        cv.c[y][x] = 'g4' if hn(seed, x, y, 22) < 0.5 else 'g5'
                        cv.l[y][x] = 'moss'
            elif lb == 'roof' and roof > 0:
                above = cv.l[y - 1][x] if y > 0 else None
                if above is None and hn(seed, x, y, 23) < roof:
                    cv.c[y][x] = 'g3' if hn(seed, x, 24) < 0.5 else 'g4'
                    cv.l[y][x] = 'moss'
                    if y + 1 < cv.h and cv.l[y + 1][x] == 'roof' and hn(seed, x, y, 25) < 0.4:
                        cv.c[y + 1][x] = 'g5'; cv.l[y + 1][x] = 'moss'


GREY = {}


def grey_of(key):
    """Ruinens gråskala: bara st3–st6, ink (och mossa g5/g6)."""
    if key in ('ink', 'ink2', 'inkstone', 'inkwarm', 'e6', 'sl5', 'o6', 'n4'):
        return 'ink'
    if key in ('g5', 'g6'):
        return key
    L = lum(key)
    if L >= 150:
        return 'st3'
    if L >= 112:
        return 'st4'
    if L >= 84:
        return 'st5'
    if L >= 56:
        return 'st6'
    return 'ink'


def ruinify(cv):
    """Gör allt grått; behåller mossa och mörka hål."""
    for y in range(cv.h):
        for x in range(cv.w):
            k = cv.c[y][x]
            if k is None:
                continue
            lb = cv.l[y][x]
            if lb == 'moss':
                cv.c[y][x] = 'g5' if k in ('g3', 'g4', 'g5') else 'g6'
                continue
            g = grey_of(k)
            if lb == 'interior':
                g = tone(g, 1) if g != 'st6' else 'st6'
            elif lb in ('ground', 'soil'):
                r = hn(5, x, y)
                g = 'st4' if (x + y) % 3 else 'st5'
                if r < 0.22:
                    g, lb = ('g5' if r < 0.14 else 'g6'), 'moss'
                    cv.l[y][x] = 'moss'
            cv.c[y][x] = g


def ruin_moss(cv, seed, amount=0.25):
    """Glesa mossfläckar på ruinens överkanter."""
    for y in range(1, cv.h):
        for x in range(cv.w):
            if cv.c[y][x] is not None and cv.c[y - 1][x] is None and cv.l[y][x] not in ('hole',):
                if hn(seed, x, y, 31) < amount:
                    cv.c[y][x] = 'g5'; cv.l[y][x] = 'moss'
                    if y + 1 < cv.h and cv.c[y + 1][x] is not None and hn(seed, x, y, 32) < 0.5:
                        cv.c[y + 1][x] = 'g6'; cv.l[y + 1][x] = 'moss'


def rubble(cv, x0, x1, ybot, n, seed, maxh=3):
    """Rasmassor (stenar, bjälkar) längs marken mellan x0 och x1 (skärm), nederkant ybot."""
    rng = random.Random(seed)
    for k in range(n):
        x = rng.uniform(x0, x1)
        w = rng.choice([2, 3, 3, 4, 4, 5])
        hh = rng.choice([2, 2, 3]) if maxh >= 3 else 2
        yb = ybot - rng.choice([0, 0, 0, 1])
        fid = cv.newf()
        for j in range(hh):
            for i in range(w):
                if (j == hh - 1 and (i == 0 or i == w - 1)) and w > 2:
                    continue
                c = 'st4'
                if j == hh - 1 or i == 0:
                    c = 'st3'
                if j == 0 and i >= w // 2:
                    c = 'st5'
                cv.put(int(x) + i, int(yb) - 1 - j, c, 'rubble', fid)
    # en nedfallen bjälke
    if n >= 6:
        x = rng.uniform(x0, x1 - 8)
        L = rng.randint(6, 9)
        fid = cv.newf()
        for i in range(L):
            yy = int(ybot - 2 - i * 0.35)
            cv.put(int(x) + i, yy, 'st6', 'beam', fid)
            cv.put(int(x) + i, yy + 1, 'ink', 'beam', fid)


def to_image(cv):
    im = new(cv.w, cv.h)
    pxl = im.load()
    for y in range(cv.h):
        for x in range(cv.w):
            k = cv.c[y][x]
            if k is not None:
                pxl[x, y] = col(k)
    return im


def outline_cv(cv):
    """1 px kontur utanför allt, färgad efter grannen (sten/trä/växt)."""
    add = []
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.c[y][x] is not None:
                continue
            nb = None
            for dx, dy in ((0, 1), (1, 0), (-1, 0), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < cv.w and 0 <= yy < cv.h and cv.c[yy][xx] is not None:
                    nb = cv.c[yy][xx]
                    break
            if nb is not None:
                add.append((x, y, outline_color(nb, cv.ruin)))
    for x, y, c in add:
        cv.c[y][x] = c
        cv.l[y][x] = 'outline'
        cv.f[y][x] = -1


def flicker_frame(cv, seed):
    """Andra bildrutan: några ljuspixlar byter mellan l2 och l3."""
    out = [row[:] for row in cv.c]
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.l[y][x] == 'lit' and hn(seed, x, y, 41) < 0.4:
                k = cv.c[y][x]
                if k == 'l2':
                    out[y][x] = 'l3'
                elif k == 'l3':
                    out[y][x] = 'l2'
                elif k == 'l1' and hn(seed, x, y, 42) < 0.5:
                    out[y][x] = 'l2'
    return out


def sketch_from(cv, seed):
    """Blyertsskiss av den färdiga byggnaden: konturer c6, inre ytgränser c5, skraffering på skuggsidor."""
    w, h = cv.w, cv.h
    out = [[None] * w for _ in range(h)]
    op = lambda x, y: 0 <= x < w and 0 <= y < h and cv.c[y][x] is not None and cv.l[y][x] != 'outline'
    for y in range(h):
        for x in range(w):
            if not op(x, y):
                continue
            edge = False
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if not op(x + dx, y + dy):
                    edge = True
            if edge:
                out[y][x] = 'c6'
                continue
            f = cv.f[y][x]
            lb = cv.l[y][x]
            # inre linjer där ytan byter (uppåt eller åt vänster)
            if (op(x, y - 1) and cv.f[y - 1][x] != f) or (op(x - 1, y) and cv.f[y][x - 1] != f):
                big = lb in ('wall', 'roof', 'top', 'wood') and (cv.l[y - 1][x] in ('wall', 'roof', 'top', 'wood') if y > 0 else False)
                out[y][x] = 'c5' if not big or hn(seed, x, y, 51) < 0.9 else None
                continue
            # skraffering på skuggade ytor
            if cv.sh[y][x] and (x + y) % 4 == 0 and hn(seed, x // 3, y // 5, 52) < 0.8:
                out[y][x] = 'c5'
                continue
            if lb in ('hole', 'lit', 'glass') and (x - y) % 4 == 0:
                out[y][x] = 'c5'
    # förlängda konstruktionslinjer i hörnen (ritarkänsla): markkant
    bottom = max((y for y in range(h) for x in range(w) if out[y][x]), default=h - 1)
    xs = [x for x in range(w) if out[bottom][x]]
    if xs:
        for x in range(max(0, min(xs) - 2), min(w, max(xs) + 3)):
            if out[bottom][x] is None and (x % 2 == 0):
                out[bottom][x] = 'c5'
    return out


def grid_to_image(g):
    h = len(g); w = len(g[0])
    im = new(w, h)
    p = im.load()
    for y in range(h):
        for x in range(w):
            if g[y][x] is not None:
                p[x, y] = col(g[y][x])
    return im
