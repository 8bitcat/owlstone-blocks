# -*- coding: utf-8 -*-
"""De 12 klosterbyggnaderna. Varje funktion ritar på en Cv (färdig eller ruin, cv.ruin) med 3D-origo = byggnadens
främre vänstra markhörn. build.py lägger till skuggor, mossa, ruin-gråskala, rasmassor och kontur."""
import math
from lib import *  # noqa
from shapes import *  # noqa


def add(dec, u0, v0, pix):
    for (du, dv), cl in pix.items():
        dec[(u0 + du, v0 + dv)] = cl if isinstance(cl, tuple) else (cl, 'detail')


def voussoirs(fd, u0, v0, w, h, kind, light='st1', dark='st2'):
    """Ljusa valvstenar runt en öppning (yttre ring)."""
    S = arch_shape(w, h, kind)
    r1 = ring(S)
    r2 = ring(S | r1)
    pix = {}
    for (du, dv) in r2:
        if dv >= h - w // 2 - 1 and dv >= 0:
            pix[(du, dv)] = (light if (du + dv) % 3 else dark, 'wall')
    fd.add(u0, v0, pix)


def owl_tiny(cv, x, y, body='o4', belly='o2'):
    cv.grid(x, y, ['4..4', '4yy4', '4224', '.44.'],
            {'4': (body, 'owl'), 'y': ('y1', 'owl'), '2': (belly, 'owl')})


# =====================================================================================
def kapell(cv):
    s = 101; ru = cv.ruin
    W, D, Hw, Hr = 24, 16, 24, 13
    fd = Decals(cv); sd = Decals(cv)
    voussoirs(fd, 8, 0, 8, 12, 'lancet')
    fd.add(8, 0, door(cv, 8, 12, 'lancet', wood='e3', seed=s))
    for u in (2, 19):
        fd.add(u, 9, window(cv, 3, 10, 'lancet', fill='stained', sill='st1', seed=u))
    fd.add(12, 29, rose(cv, 4))
    # strävpelare och fönster på långsidan
    for bu in (0, 7, 14):
        pix = {}
        for v in range(0, Hw - 2):
            pix[(bu, v)] = ('st2', 'wall')
            pix[(bu + 1, v)] = ('st4', 'wall')
        pix[(bu + 1, Hw - 3)] = None
        fd2 = sd.add(bu, 0, {k: c for k, c in pix.items() if c})
    for u in (3, 10):
        sd.add(u + 0, 8, window(cv, 3, 10, 'lancet', fill='stained', frame='st6', sill='st2', seed=u + 5))
    # takryttare med spira och guldkula
    bx, bz = 10, 3
    if not ru:
        box(cv, bx, Hw + Hr - 4, bz, 4, 4, 11, ashlar('st', 1, s + 3, course=3, lens=(4, 4)),
            ashlar('st', 2, s + 4, course=3, lens=(4, 4)))
        # öppningar i takryttaren
        for (X, Z) in ((bx + 1, bz),):
            pass
        o = cv.P(bx + 1, Hw + Hr + 3, bz)
        for yy in range(3):
            for xx in range(2):
                cv.put(o[0] + xx, o[1] - yy - 1, 'ink' if yy < 2 else 'st6', 'hole', cv.newf())
        ap = pyramid(cv, bx, bz, 4, 4, Hw + Hr + 7, 15, roof=('sl', 1), e=1, seed=s + 5)
        ax, ay = cv.P(*ap)
        cv.put(ax - 0.5, ay - 1, 'y4', 'gold')
        disc(cv, ax, ay - 3, 1.6, ['y1', 'y3', 'y4'], 'gold')
    else:
        box(cv, bx, Hw + Hr - 4, bz, 4, 4, 5, ashlar('st', 2, s + 3, course=3, lens=(4, 4)),
            ashlar('st', 3, s + 4, course=3, lens=(4, 4)))
    house_front(cv, 0, 0, W, D, Hw, Hr, wall=('st', 1), roof=('sl', 1), rstyle='slate', seed=s, fdec=fd, sdec=sd,
                fholes=((4, 19, 2.5, 3),), sholes=((7, 5, 2.5, 3),), rholes=((10, 9, 5, 4), (4, 15, 3, 2)), gjag=6)
    # trappsten framför dörren
    box(cv, 7, 0, -1.6, 10, 1.6, 1, flat('st2'), flat('st3'), flat('st1'))
    cv.foot = (0, W)


# =====================================================================================
def ortagard(cv):
    s = 202; ru = cv.ruin
    W, D = 38, 18
    gid = cv.newf()

    def ground(u, v):
        iu, iv = int(u), int(v)
        if 16 <= iu <= 21 or iv >= 13:
            c = 'c3' if (iu + iv) % 3 else 'c4'
            if hn(s, iu, iv) < 0.1:
                c = 'c5'
            return (c, 'ground')
        c = 'g3' if (iu * 2 + iv) % 5 else 'g4'
        if hn(s, iu, iv, 2) < 0.08:
            c = 'g2'
        return (c, 'ground')
    cv.top(0, 0, 0, W, D, ground, 'ground', fid=gid)
    # bakre muren
    rs = rubble_stone('st', 2, s)
    box(cv, 0, 0, D - 2, W, 2, 7, rs, rubble_stone('st', 3, s + 1), flat('st1'))
    # vänster och höger sidomur
    box(cv, 0, 0, 0, 2, D - 2, 6, rubble_stone('st', 2, s + 2), rubble_stone('st', 3, s + 3), flat('st1'))
    box(cv, W - 2, 0, 0, 2, D - 2, 6, rubble_stone('st', 2, s + 4), rubble_stone('st', 3, s + 5), flat('st1'))
    # odlingslådor
    beds = [(4, 10, 'lav'), (24, 10, 'kal'), (4, 3, 'blom'), (24, 3, 'ort')]
    for (bx, bz, kind) in beds:
        if ru and kind in ('kal',):
            box(cv, bx, 0, bz, 10, 4, 1, planks('e', 3, s), planks('e', 4, s), flat('e5'))
            continue
        box(cv, bx, 0, bz, 10, 4, 2, planks('e', 2, s, vertical=False), planks('e', 3, s, vertical=False),
            dither2('e5', 'e4'), lab='wood', top_lab='soil')
        if ru:
            for k in range(5):
                px_, py_ = cv.P(bx + 1 + k * 2, 2, bz + 2)
                if hn(s, bx, k) < 0.6:
                    cv.put(px_, py_ - 1, 'g5', 'moss'); cv.put(px_, py_ - 2, 'g6', 'moss')
            continue
        for k in range(5):
            cx_, cy_ = cv.P(bx + 1.5 + k * 1.8, 2, bz + 2)
            if kind == 'lav':
                for j in range(3):
                    cv.put(cx_, cy_ - 1 - j, 'g4' if j == 0 else ('v1' if j == 2 else 'v2'), 'plant')
                cv.put(cx_ + 1, cy_ - 1, 'g5', 'plant')
            elif kind == 'kal':
                disc(cv, cx_ + 0.5, cy_ - 1.5, 1.6, ['g2', 'g3', 'g5'], 'plant')
            elif kind == 'blom':
                blob(cv, cx_ + 0.5, cy_ - 1.5, 1.6, 1.6, ['g3', 'g4', 'g5'], 'plant', seed=k + bx)
                cv.put(cx_, cy_ - 3, ['p1', 'y2', 'c1', 'p1', 'y2'][k], 'flower')
            else:
                for j in range(4):
                    cv.put(cx_, cy_ - 1 - j, 'g3' if j % 2 else 'g4', 'plant')
                cv.put(cx_ - 1, cy_ - 3, 'g3', 'plant'); cv.put(cx_ + 1, cy_ - 2, 'g2', 'plant')
                cv.put(cx_, cy_ - 5, 'c1', 'flower')
    # vattenkar
    box(cv, 17, 0, 13, 4, 2, 3, ashlar('st', 2, s, course=3, lens=(4, 4)), ashlar('st', 3, s, course=3, lens=(4, 4)),
        (lambda u, v: ('w1' if int(u) == 0 else 'w2', 'water')) if not ru else flat('st5'))
    # främre muren med grind
    box(cv, 0, 0, 0, 15, 2, 4, rubble_stone('st', 2, s + 6), rubble_stone('st', 3, s + 7), flat('st1'))
    box(cv, 23, 0, 0, 15, 2, 4, rubble_stone('st', 2, s + 8), rubble_stone('st', 3, s + 9), flat('st1'))
    if not ru:
        cv.front(15, 0, 1, 8, 4, lambda u, v: ('e4' if int(u) in (3, 4) else ('e2' if int(v) == 3 or int(u) % 2 else 'e3'),
                                               'wood'), 'wood')
        cv.front(15, 2, 1, 8, 1, lambda u, v: ('e4', 'wood') if int(u) not in (3, 4) else None, 'wood')
        # rosenbåge över grinden
        p0 = cv.P(15, 0, 1); p1 = cv.P(22, 0, 1)
        for yy in range(12):
            cv.put(p0[0], p0[1] - 1 - yy, 'e3', 'wood'); cv.put(p1[0], p1[1] - 1 - yy, 'e4', 'wood')
        cx = (p0[0] + p1[0]) / 2.0
        for xx in range(int(p0[0]), int(p1[0]) + 1):
            dy = math.sqrt(max(0, 1 - ((xx - cx) / ((p1[0] - p0[0]) / 2.0 + 0.01)) ** 2)) * 3
            cv.put(xx, p0[1] - 13 - int(dy), 'e3', 'wood')
        # rosor
        for k in range(16):
            t = k / 15.0
            ang = math.pi * t
            xx = cx - math.cos(ang) * (p1[0] - p0[0]) / 2.0
            yy = p0[1] - 13 - math.sin(ang) * 3
            blob(cv, xx, yy, 1.3, 1.1, ['g3', 'g4', 'g5'], 'plant', seed=k)
        for k in range(6):
            yy = p0[1] - 3 - k * 2
            for (xx, sd_) in ((p0[0], 1), (p1[0], 2)):
                if (k + sd_) % 2 == 0:
                    cv.put(xx - 1 + sd_ % 2 * 2 - 1, yy, 'g4', 'plant')
        for k, (dx, dy, c) in enumerate(((0, -13, 'p1'), (2, -15, 'r1'), (5, -16, 'p1'), (7, -15, 'p2'), (-1, -9, 'p1'),
                                         (8, -10, 'p1'), (-1, -5, 'r1'), (8, -6, 'p2'), (4, -16, 'c1'))):
            cv.put(p0[0] + dx, p0[1] + dy, c, 'flower')
    else:
        p0 = cv.P(15, 0, 1)
        for yy in range(5):
            cv.put(p0[0], p0[1] - 1 - yy, 'st5', 'wood')
        cv.line(p0[0] + 2, p0[1] - 1, p0[0] + 7, p0[1] - 2, 'st6', 'wood')
    cv.foot = (0, W)


# =====================================================================================
def bibliotek(cv):
    s = 303; ru = cv.ruin
    W, D, Hw, Hr = 16, 12, 46, 11
    fd = Decals(cv); sd = Decals(cv)
    for vv in (13, 25, 37):
        fd.add(0, vv, {(u, 0): ('sa1', 'wall') for u in range(W)})
        fd.add(0, vv - 1, {(u, 0): ('sa3', 'wall') for u in range(W)})
        sd.add(0, vv, {(u, 0): ('sa2', 'wall') for u in range(D)})
        sd.add(0, vv - 1, {(u, 0): ('sa4', 'wall') for u in range(D)})
    for vv in (15, 27, 39):
        for u in (2, 10):
            fd.add(u, vv, window(cv, 4, 7, 'round', frame='sa5', sill='sa1', fill='books', seed=u + vv))
        for u in (2, 7):
            sd.add(u, vv, window(cv, 3, 6, 'round', frame='sa5', sill='sa2', fill='books', seed=u * 3 + vv))
    voussoirs(fd, 6, 0, 4, 8, 'round', 'sa1', 'sa2')
    fd.add(6, 0, door(cv, 4, 8, 'round', wood='e3', frame='sa5', seed=s))
    for u in (1, 12):
        fd.add(u, 3, window(cv, 3, 5, 'round', frame='sa5', sill='sa1', seed=u))
    sd.add(4, 3, window(cv, 3, 5, 'round', frame='sa5', sill='sa2', seed=9))
    chimney(cv, 12, 7, Hw + 4, 10, ramp='sa', t=1, seed=s)
    house_front(cv, 0, 0, W, D, Hw, Hr, wall=('sa', 1), roof=('r', 1), rstyle='tile', seed=s, fdec=fd, sdec=sd,
                fholes=((12, 31, 2, 3),), sholes=((9, 20, 2, 3),), rholes=((6, 7, 5, 4),), gjag=5)
    cv.foot = (0, W)


# =====================================================================================
def refektorium(cv):
    s = 404; ru = cv.ruin
    W, D, Hw, Hr = 44, 14, 15, 10
    fd = Decals(cv); sd = Decals(cv)
    for u in (4, 14, 25, 35):
        voussoirs(fd, u, 3, 5, 8, 'round', 'sa1', 'sa2')
        fd.add(u, 3, window(cv, 5, 8, 'round', frame='sa5', sill='sa1', mull=True, seed=u))
    # strävpelare mellan fönstren
    for u in (11, 21, 32):
        fd.add(u, 0, {(0, v): ('sa1', 'wall') for v in range(Hw - 3)})
        fd.add(u + 1, 0, {(0, v): ('sa3', 'wall') for v in range(Hw - 4)})
    voussoirs(sd, 5, 0, 5, 8, 'round', 'sa2', 'sa3')
    sd.add(5, 0, door(cv, 5, 8, 'round', wood='e3', frame='sa5', seed=s))
    sd.add(6, 16, window(cv, 2, 3, 'rect', frame='sa5', sill=None, seed=3))
    chimney(cv, 30, 5, 21, 9, ramp='sa', t=1, seed=s)
    house_side(cv, 0, 0, W, D, Hw, Hr, wall=('sa', 1), roof=('r', 1), rstyle='tile', seed=s, fdec=fd, sdec=sd,
               fholes=((20, 8, 3, 3), (40, 11, 2, 3)), sholes=((11, 7, 2, 3),), rholes=((12, 6, 7, 4), (33, 8, 5, 4)))
    cv.foot = (0, W)


# =====================================================================================
def timber_tex(Wd, Hw, face):
    base = 'c2' if face == 0 else 'c3'
    beam = 'e4' if face == 0 else 'e5'
    hi = 'e3' if face == 0 else 'e4'

    def tex(u, v):
        iu, iv = int(math.floor(u)), int(math.floor(v))
        if iv == 0 or iv == 6 or iv == Hw - 1:
            return (hi if iv == Hw - 1 else beam, 'wood')
        if iu == 0 or iu == Wd - 1:
            return (beam, 'wood')
        if face == 0 and iu == 5 and iv < Hw:
            return (beam, 'wood')
        if face == 1 and iu == Wd // 2:
            return (beam, 'wood')
        if face == 0 and 1 <= iu <= 4 and 7 <= iv <= Hw - 2 and iu == iv - 7 + 1:
            return (beam, 'wood')
        if iv >= Hw:
            # gavelspets: liggande panel
            return ('e3' if iv % 2 else 'e2', 'wood')
        c = base
        if hn(7, iu, iv) < 0.1:
            c = tone(base, 1)
        if iv == 5 or iv == Hw - 2:
            c = tone(base, 1)
        return (c, 'wall')
    return tex


def skriptorium(cv):
    s = 505; ru = cv.ruin
    W, D, Hw, Hr = 20, 12, 13, 9
    X0 = 0
    fd = Decals(cv); sd = Decals(cv)
    pix = {}
    for dv in range(7):
        for du in range(9):
            if dv == 0 or dv == 6 or du == 0 or du == 8:
                pix[(du, dv)] = ('e5', 'frame')
            elif ru:
                pix[(du, dv)] = ('ink' if (du + dv) % 3 else 'st6', 'hole')
            elif du in (2, 4, 6) and dv in (1, 3, 5) and False:
                pix[(du, dv)] = ('e4', 'frame')
            elif du in (3, 6) or dv == 3:
                pix[(du, dv)] = ('e4', 'frame')
            else:
                c = 'l2'
                if du in (1, 4, 7) or dv == 5:
                    c = 'l3'
                if (du, dv) in ((1, 5), (4, 5)):
                    c = 'l1'
                if dv == 1:
                    c = 'l3' if du % 2 else 'l4'
                pix[(du, dv)] = (c, 'lit')
    for du in range(-1, 10):
        pix[(du, -1)] = ('e2', 'sill')
    # pergament på bordet syns i fönstret
    if not ru:
        pix[(2, 1)] = ('c1', 'detail'); pix[(5, 1)] = ('c1', 'detail')
    fd.add(7, 3, pix)
    sd.add(3, 0, door(cv, 4, 8, 'rect', wood='e3', frame='e5', seed=s))
    sd.add(5, 14, window(cv, 2, 2, 'rect', frame='e5', sill=None, seed=2))
    house_side(cv, X0, 0, W, D, Hw, Hr, wall=('sa', 1), roof=('r', 1), rstyle='tile', seed=s, fdec=fd, sdec=sd,
               ftex=timber_tex(W, Hw, 0), stex=timber_tex(D, Hw, 1),
               fholes=((3, 9, 2, 2),), rholes=((8, 6, 4, 3),))
    # tork-lina med pergament till vänster
    post = cv.P(-8, 0, 2)
    ph = 13 if not ru else 6
    for yy in range(ph):
        cv.put(post[0], post[1] - 1 - yy, ('e3' if not ru else 'st5'), 'wood')
        cv.put(post[0] + 1, post[1] - 1 - yy, ('e4' if not ru else 'st6'), 'wood')
    if not ru:
        cv.put(post[0] - 1, post[1] - 13, 'e3', 'wood'); cv.put(post[0] + 2, post[1] - 13, 'e4', 'wood')
        a = (post[0] + 1, post[1] - 13); b = cv.P(0, 11, 0)
        pts = []
        for i in range(0, 41):
            t = i / 40.0
            x = a[0] + (b[0] - a[0]) * t
            y = a[1] + (b[1] - a[1]) * t + 2.5 * 4 * t * (1 - t)
            pts.append((int(round(x)), int(round(y))))
        f = cv.newf()
        for (x, y) in pts:
            if cv.get(x, y) is None:
                cv.put(x, y, 'c5', 'rope', f)
        for k, t in enumerate((0.22, 0.5, 0.78)):
            i = int(t * 40)
            x, y = pts[i]
            f = cv.newf()
            for yy in range(4):
                for xx in range(3):
                    c = 'c1'
                    if xx == 2 or yy == 3:
                        c = 'c3'
                    if yy == 0:
                        c = 'c2'
                    cv.put(x - 1 + xx, y + 1 + yy, c, 'parch', f)
            cv.put(x, y + 2, 'c5', 'parch', f)
    cv.foot = (-9, W)


# =====================================================================================
def bageri(cv):
    s = 606; ru = cv.ruin
    W, D, Hw, Hr = 16, 11, 11, 8
    fd = Decals(cv); sd = Decals(cv)
    fd.add(2, 0, door(cv, 4, 8, 'rect', wood='e4', frame='e5', seed=s, studs=False))
    if not ru:
        shelf = {}
        for u in range(8, 16):
            shelf[(u - 8, 0)] = ('e1', 'wood'); shelf[(u - 8, -1)] = ('e5', 'wood')
        shelf[(1, -2)] = ('e5', 'wood'); shelf[(6, -2)] = ('e5', 'wood')
        for (lx, rows) in ((8, ['.22.', '3443']), (12, ['.23', '344'])):
            for j, row in enumerate(rows):
                for i, ch in enumerate(row):
                    if ch != '.':
                        shelf[(lx - 8 + i, 2 - j)] = ({'2': 'y2', '3': 'y3', '4': 'y4'}[ch], 'bread')
        fd.add(8, 5, shelf)
    sd.add(4, 12, window(cv, 2, 2, 'rect', frame='e5', sill=None, seed=2))
    house_side(cv, 0, 0, W, D, Hw, Hr, wall=('e', 2), roof=('r', 1), rstyle='tile', seed=s, fdec=fd, sdec=sd,
               ftex=planks('e', 2, s), stex=planks('e', 3, s + 1), fholes=((11, 6, 2, 2),), rholes=((9, 5, 4, 3),))
    # bakugnen: stenfot + tegelkupol (skorstenen först så att kupolen skymmer dess fot)
    Xc, Zc = 27, 6
    r = 9
    if not ru:
        chimney(cv, Xc + 1, Zc + 3, 12, 8, ramp='r', t=2, seed=s)
    sx, top, ry = cylinder(cv, Xc, Zc, 0, r, 9, 'st', 2, seed=s)
    if not ru:
        dome(cv, sx, top + 0.5, r, 10, 'r', 1, seed=s, style='brick')
        # ljus list där kupolen möter stenfoten
        f = cv.newf()
        for qx in range(int(sx - r), int(sx + r)):
            n = (qx + 0.5 - sx) / r
            if abs(n) < 1:
                cv.put(qx, top + 0.5 + ry * math.sqrt(1 - n * n), 'st1' if n < 0.3 else 'st3', 'wall', f)
    else:
        dome(cv, sx, top + 0.5, r, 10, 'r', 1, seed=s, style='brick',
             cut=lambda n, ny: not (ny > 0.4 and -0.55 < n < 0.45) and ny < 0.85 - 0.25 * hn(s, int(n * 6)))
    # ugnsluckan (glöd)
    gy = cv.P(Xc, 0, Zc)[1] + ry
    mx = int(sx) - 3
    S = arch_shape(6, 6, 'round')
    ff = cv.newf()
    for (du, dv) in ring(S):
        if dv >= 0:
            cv.put(mx + du, gy - 1 - dv, 'st6' if dv < 5 else 'st1', 'frame', ff)
    ff2 = cv.newf()
    for (du, dv) in S:
        if ru:
            c = 'ink'
        else:
            c = 'ink' if dv >= 3 else ('l3' if dv == 2 else ('l4' if (du + dv) % 2 else 'y3'))
            if dv == 1 and du in (2, 3):
                c = 'l2'
        cv.put(mx + du, gy - 1 - dv, c, 'lit' if c.startswith('l') else 'hole', ff2)
    # vedtrave
    lx, ly = cv.P(38, 0, 2)
    logs = [(0, 0), (3, 0), (6, 0), (1.5, -3), (4.5, -3)]
    for (dx, dy) in logs:
        if ru and dy < 0:
            continue
        cx_, cy_ = lx + dx + 1, ly + dy - 2
        disc(cv, cx_, cy_, 1.6, ['e1', 'e2', 'e4'], 'wood')
        cv.put(cx_ - 0.5, cy_ - 0.5, 'e3', 'wood')
    cv.foot = (0, 38)


# =====================================================================================
def dormer(cv, X, Y0, Z, W=6, D=5, Hw=5, Hr=4, seed=0):
    ru = cv.ruin
    gtop = lambda u: Hw + Hr * (1 - abs(u - W / 2.0) / (W / 2.0))
    cv.side(X + W, Y0, Z, D, Hw, ashlar('sa', 2, seed, course=3, lens=(4, 4)), 'wall', shade=1)
    O = (X + W + 0.7, Y0 + Hw - 0.6, Z - 0.6); A = (X + W + 0.7, Y0 + Hw - 0.6, Z + D); B = (X + W / 2.0, Y0 + Hw + Hr, Z - 0.6)
    if not ru:
        cv.quad(O, A, B, tiles('r', 2, seed), 'roof', shade=1)
        cv.quad((X - 0.7, Y0 + Hw - 0.6, Z - 0.6), (X - 0.7, Y0 + Hw - 0.6, Z + 1), B, flat('r3'), 'roof')
    dec = Decals(cv)
    dec.add(2, 1, window(cv, 2, 3, 'rect', frame='sa5', sill=None, seed=seed))
    jg = jagf(seed, 3 if ru else 0, 1)
    cv.front(X, Y0, Z, W, Hw + Hr + 1, dec.wrap(ashlar('sa', 1, seed, course=3, lens=(4, 4))), 'wall',
             inside=lambda u, v: v < gtop(u) - jg(u))


def sovsal(cv):
    s = 707; ru = cv.ruin
    W, D, Hw, Hr = 38, 14, 24, 12
    fd = Decals(cv); sd = Decals(cv)
    fd.add(0, 12, {(u, 0): ('sa1', 'wall') for u in range(W)})
    fd.add(0, 11, {(u, 0): ('sa3', 'wall') for u in range(W)})
    for u in (4, 11, 25, 32):
        fd.add(u, 3, window(cv, 3, 5, 'rect', frame='sa5', sill='sa1', shutters='g4', seed=u))
    for u in (4, 11, 18, 25, 32):
        fd.add(u, 15, window(cv, 3, 5, 'rect', frame='sa5', sill='sa1', shutters='g4', seed=u + 40))
    voussoirs(fd, 17, 0, 5, 8, 'round', 'sa1', 'sa2')
    fd.add(17, 0, door(cv, 5, 8, 'round', wood='e3', frame='sa5', seed=s))
    sd.add(0, 12, {(u, 0): ('sa2', 'wall') for u in range(D)})
    for u in (3, 9):
        sd.add(u, 3, window(cv, 2, 5, 'rect', frame='sa5', sill='sa2', seed=u))
        sd.add(u, 15, window(cv, 2, 5, 'rect', frame='sa5', sill='sa2', seed=u + 9))
    sd.add(6, 27, window(cv, 2, 3, 'round', frame='sa5', sill=None, seed=5))
    chimney(cv, 33, 6, 31, 7, ramp='sa', t=1, seed=s)
    house_side(cv, 0, 0, W, D, Hw, Hr, wall=('sa', 1), roof=('r', 1), rstyle='tile', seed=s, fdec=fd, sdec=sd,
               fholes=((8, 9, 2.5, 3), (29, 20, 3, 3)), sholes=((6, 9, 2, 3),), rholes=((13, 7, 8, 5), (31, 9, 4, 4)))
    if not ru:
        dormer(cv, 7, 26, 2.2, seed=s + 1)
        dormer(cv, 25, 26, 2.2, seed=s + 2)
    else:
        dormer(cv, 25, 26, 2.2, seed=s + 2)
    cv.foot = (0, W)


# =====================================================================================
def arcade_tex(Wd, H, period=8, opw=6, spring=8, base=None, wallband=None):
    """Arkadvägg: pelare och rundbågar (öppningarna genomskinliga)."""
    def tex(u, v):
        iu, iv = int(math.floor(u)), int(math.floor(v))
        k = iu % period
        st = iu - k
        if iu < Wd - 2 and 2 <= k < 2 + opw:
            uc = st + 2 + opw / 2.0
            if iv < spring:
                return None
            dx = (u - uc); dy = v - spring
            if dx * dx + dy * dy < (opw / 2.0) ** 2:
                return None
            if dx * dx + dy * dy < (opw / 2.0 + 1.2) ** 2:
                return ('sa1' if (iu + iv) % 3 else 'sa2', 'wall')
        if iv == H - 1:
            return ('sa1', 'wall')
        if iv == 0:
            return ('sa3', 'wall')
        if k == 0 and iv < spring:
            return ('sa1', 'wall')
        if k == 1 and iv < spring:
            return ('sa3', 'wall')
        return base(u, v)
    return tex


def korsgang(cv):
    s = 808; ru = cv.ruin
    W, D = 42, 20
    ws = 13  # bakre längans framkant (Z)
    wj = jagf(s, 4 if ru else 0, 3)

    def ground(u, v):
        iu, iv = int(u), int(v)
        dx = u - 25; dz = (v - 7)
        d = math.sqrt(dx * dx + dz * dz)
        if 5 <= d < 7:
            return ('c3' if (iu + iv) % 3 else 'c4', 'ground')
        c = 'g3' if (iu + 2 * iv) % 5 else 'g4'
        if hn(s, iu, iv) < 0.06:
            c = 'g2'
        return (c, 'ground')
    cv.top(0, 0, 0, W, D, ground, 'ground')
    # bakre längan
    cv.top(0, 0, ws, W, D - ws, dither2('c4', 'c3'), 'ground')
    cv.front(0, 0, D, W, 16, ashlar('sa', 3, s + 1), 'interior', shade=1)
    cv.front(0, 0, ws, W, 13, arcade_tex(W, 13, base=ashlar('sa', 1, s)), 'wall', inside=lambda u, v: v < 13 - wj(u))
    O = (-1, 12.5, ws - 1); A = (W + 1, 12.5, ws - 1); B = (-1, 16.5, D + 1)
    tx = tiles('r', 1, s)
    if ru:
        tx = roof_ruin(tx, ((10, 5, 6, 3), (30, 4, 6, 3)), s)
    cv.quad(O, A, B, tx, 'roof', (lambda u, v: v < 8.5 - jagf(s + 3, 3, 2)(u)) if ru else None)
    # vänstra längan
    cv.side(0, 0, 0, ws, 16, ashlar('sa', 3, s + 2), 'interior', shade=1)
    cv.top(0, 0, 0, 7, ws, dither2('c4', 'c3'), 'ground')
    cv.side(7, 0, 0, ws, 13, arcade_tex(ws, 13, period=7, opw=4, spring=7, base=ashlar('sa', 2, s + 4)), 'wall',
            inside=lambda u, v: v < 13 - wj(u + 50), shade=1)
    O = (7.8, 12.5, -1); A = (7.8, 12.5, ws); B = (-1, 16.5, -1)
    tx = tiles('r', 1, s + 5)
    if ru:
        tx = roof_ruin(tx, ((6, 4, 4, 3),), s)
    cv.quad(O, A, B, tx, 'roof', (lambda u, v: v < 8.5 - jagf(s + 4, 3, 2)(u)) if ru else None)
    # brunnen (ritas på en egen liten yta med kontur och stämplas in)
    wcv = Cv(24, 26, 12, 22, ruin=ru, seed=s)
    wsx, wtop, wry = cylinder(wcv, 0, 0, 0, 5, 5, 'st', 2, seed=s, course=3)
    f = wcv.newf()
    for qx in range(int(wsx - 5), int(wsx + 5)):
        for qy in range(int(wtop - wry) - 1, int(wtop + wry) + 1):
            dx = (qx + 0.5 - wsx) / 5.0; dy = (qy + 0.5 - wtop) / wry
            d = dx * dx + dy * dy
            if d <= 1:
                c = ('st1' if dy < 0.2 else 'st2') if d > 0.42 else ('w3' if not ru else 'ink')
                if d <= 0.42 and dx < -0.1 and dy < 0 and not ru:
                    c = 'w2'
                wcv.put(qx, qy, c, 'water' if c.startswith('w') else 'wall', f)
    p0 = (int(wsx - 5), int(wtop)); p1 = (int(wsx + 4), int(wtop))
    if not ru:
        for yy in range(11):
            wcv.put(p0[0], p0[1] - 1 - yy, 'e2', 'wood'); wcv.put(p1[0], p1[1] - 1 - yy, 'e4', 'wood')
        wcv.line(p0[0] + 1, p0[1] - 8, p1[0] - 1, p1[1] - 8, 'e3', 'wood')
        cx_ = (p0[0] + p1[0]) // 2
        wcv.put(cx_, p0[1] - 7, 'c5', 'rope'); wcv.put(cx_, p0[1] - 6, 'c5', 'rope')
        wcv.grid(cx_ - 1, p0[1] - 5, ['iii', 'eee'], {'i': ('i3', 'metal'), 'e': ('e3', 'wood')})
        for j in range(5):
            hw = j + 1
            for xx in range(cx_ - hw - 1, cx_ + hw + 2):
                c = 'r1' if xx < cx_ else ('r2' if xx == cx_ else 'r3')
                if j == 4:
                    c = 'r4' if xx >= cx_ else 'r3'
                wcv.put(xx, p0[1] - 16 + j, c, 'roof')
    else:
        for yy in range(5):
            wcv.put(p0[0], p0[1] - 1 - yy, 'st5', 'wood')
        wcv.line(p0[0] + 1, p0[1] - 4, p0[0] + 6, p0[1] + 1, 'st6', 'wood')
    outline_cv(wcv)
    ox_, oy_ = cv.P(26, 0, 7)
    fw = cv.newf()
    for y in range(wcv.h):
        for x in range(wcv.w):
            if wcv.c[y][x] is not None:
                lb = wcv.l[y][x]
                c = wcv.c[y][x]
                if lb == 'outline':
                    c = 'inkwarm' if not ru else 'ink'
                cv.put(int(ox_) - 12 + x, int(oy_) - 22 + y, c, lb if lb != 'outline' else 'frame', fw)
    # låg häck framtill med öppning
    for (x0, x1) in ((8, 16), (34, W)):
        if ru:
            box(cv, x0, 0, 0, x1 - x0, 1.5, 2, rubble_stone('st', 3, s), rubble_stone('st', 4, s), flat('st2'))
            continue
        hx0, hy0 = cv.P(x0, 0, 0.7)
        hx1, _ = cv.P(x1, 0, 0.7)
        for qx in range(int(hx0), int(hx1)):
            blob(cv, qx + 0.5, hy0 - 2, 1.8, 2.0, ['g2', 'g3', 'g4', 'g5'], 'plant', seed=qx)
        for k in range(int(hx0) + 2, int(hx1), 5):
            cv.put(k, hy0 - 4, 'p1' if k % 2 else 'c1', 'flower')
    cv.foot = (0, W)


# =====================================================================================
def skep(cv, cx, by_, seed, w=9, h=9):
    """Halmkupa: kupolform med flätade halmvarv, ingång nederst."""
    f = cv.newf()
    ru = cv.ruin
    for j in range(h):
        y = by_ - 1 - j
        t = (j + 0.5) / h
        hw = (w / 2.0) * math.sqrt(max(0, 1 - t ** 2.2))
        if j == 0:
            hw = w / 2.0 - 0.5
        for qx in range(int(cx - w / 2.0) - 1, int(cx + w / 2.0) + 2):
            dx = qx + 0.5 - cx
            if abs(dx) > hw:
                continue
            n = dx / (w / 2.0)
            band = j % 2 == 1
            if n < -0.45:
                c = 'y2' if not band else 'y3'
            elif n < 0.35:
                c = 'y3' if not band else 'y4'
            else:
                c = 'y4' if not band else 'y5'
            if not band and (qx + j) % 3 == 0 and n < 0.35:
                c = tone(c, 1)
            if j <= 1 and abs(dx) < 1.2:
                c = 'ink'
            if ru:
                c = grey_of(c)
            cv.put(qx, y, c, 'skep', f)


def bikupa(cv):
    s = 909; ru = cv.ruin
    W = 34
    Hm = 14
    jw = jagf(s, 5 if ru else 0, 3)
    cv.side(W, 0, 7, 2, Hm, rubble_stone('st', 3, s), 'wall', shade=1, inside=lambda u, v: v < Hm - jw(70))
    cv.front(0, 0, 7, W, Hm, rubble_stone('st', 2, s + 1), 'wall', inside=lambda u, v: v < Hm - jw(u))
    if not ru:
        cv.top(0, Hm, 7, W, 2, lambda u, v: 'st1' if int(u) % 4 else 'st2', 'top')
        for k, (X, hh) in enumerate(((1, 11), (16, 7), (31, 12))):
            bx_, by2 = cv.P(X, 0, 7)
            for j in range(hh):
                blob(cv, bx_ + math.sin(j * 1.3 + k) * 1.5, by2 - 1 - j, 1.4, 1.2, ['g3', 'g4', 'g5'], 'plant', seed=j + k * 9)
                if j % 4 == 3:
                    cv.put(bx_ + math.sin(j * 1.3 + k) * 1.5, by2 - 1 - j, ['p1', 'c1', 'v1'][k], 'flower')
    # skyddstak (pulpettak) mot muren
    if not ru:
        cv.quad((-1, 12.5, -0.8), (W + 1, 12.5, -0.8), (-1, 15, 7), tiles('r', 1, s), 'roof')
        for X in (1, W - 2):
            p = cv.P(X, 0, 0.5)
            for yy in range(12):
                cv.put(p[0], p[1] - 1 - yy, 'e3', 'wood'); cv.put(p[0] + 1, p[1] - 1 - yy, 'e4', 'wood')
    else:
        cv.quad((-1, 12.5, -0.8), (W + 1, 12.5, -0.8), (-1, 15, 7),
                roof_ruin(tiles('r', 1, s), ((14, 4, 9, 5), (33, 4, 5, 4)), s),
                'roof', inside=lambda u, v: v < 5 - jagf(s + 3, 3, 4)(u))
        p = cv.P(1, 0, 0.5)
        for yy in range(12):
            cv.put(p[0], p[1] - 1 - yy, 'st5', 'wood')
    # hyllan
    cv.top(1, 4, 1, W - 2, 5, planks('e', 2, s, w=4, vertical=False), 'wood')
    cv.front(1, 3, 1, W - 2, 1, flat('e4'), 'wood')
    for X in (3, W - 5):
        p = cv.P(X, 0, 1)
        for yy in range(3):
            cv.put(p[0], p[1] - 1 - yy, 'e4', 'wood')
    for i, X in enumerate((4.5, 12.5, 20.5, 28.5)):
        if ru and i == 2:
            p = cv.P(X, 0, -0.5)
            cv.grid(int(p[0]) - 3, int(p[1]) - 3, ['.4444..', '4455555', '.4ii44.'], {'4': ('st4', 'skep'), '5': ('st5', 'skep'), 'i': ('ink', 'skep')})
            continue
        p = cv.P(X, 4.5, 3.5)
        skep(cv, p[0], int(p[1]), s + i)
    if not ru:
        for k in range(11):
            X = 0.5 + k * 3.2
            p = cv.P(X, 0, -0.3)
            blob(cv, p[0], p[1] - 1.5, 1.6, 1.5, ['g2', 'g3', 'g4', 'g5'], 'plant', seed=k + 30)
            cv.put(p[0] + (k % 2), p[1] - 3, ['p1', 'y2', 'v1', 'c1', 'p2', 'y2'][k % 6], 'flower')
            if k % 3 == 0:
                cv.put(p[0] - 1, p[1] - 2, 'y2', 'flower')
        for X in (-1.5, W + 0.5):
            p = cv.P(X, 0, 0)
            for j in range(11):
                cv.put(p[0], p[1] - 1 - j, 'g4' if j % 3 else 'g5', 'plant')
                if j > 4 and j % 2 == 0:
                    cv.put(p[0] - 1, p[1] - 1 - j, 'p1', 'flower'); cv.put(p[0] + 1, p[1] - 1 - j, 'p2', 'flower')
            cv.put(p[0], p[1] - 12, 'p1', 'flower')
        b0 = [(-4, -19), (6, -22), (13, -17), (21, -21), (27, -24), (16, -26)]
        b1 = [(-3, -20), (7, -21), (14, -18), (20, -22), (28, -23), (17, -25)]
        o = cv.P(4, 0, 3)
        cv.bees = ([(int(o[0] + dx), int(o[1] + dy)) for dx, dy in b0], [(int(o[0] + dx), int(o[1] + dy)) for dx, dy in b1])
    else:
        for k in range(8):
            p = cv.P(2 + k * 5, 0, 0)
            cv.put(p[0], p[1] - 1, 'g5', 'moss'); cv.put(p[0] + 1, p[1] - 2, 'g6', 'moss')
    cv.foot = (0, W)


# =====================================================================================
def porthus(cv):
    s = 1010; ru = cv.ruin
    X0, W, D, H = 7, 26, 12, 27
    fd = Decals(cv); sd = Decals(cv)
    voussoirs(fd, 7, 0, 12, 16, 'round', 'st1', 'st2')
    gate = door(cv, 12, 16, 'round', wood='e3', frame='st6', seed=s)
    if not ru:
        for (du, dv), (c, lb) in list(gate.items()):
            if lb == 'wood' and du in (5, 6):
                gate[(du, dv)] = ('e5' if du == 5 else 'e4', 'wood')
            if lb == 'wood' and dv in (4, 9) and du % 2 == 0:
                gate[(du, dv)] = ('i2', 'metal')
    fd.add(7, 0, gate)
    fd.add(11, 20, window(cv, 4, 4, 'round', frame='st6', sill='st1', mull=False, seed=4))
    sd.add(4, 12, window(cv, 2, 4, 'round', frame='st6', sill='st2', seed=5))
    jt = jagf(s + 1, 4 if ru else 0, 3)
    cv.side(X0 + W, 0, 0, D, H, sd.wrap(ashlar('st', 3, s + 1), ((6, 6, 2, 3),), s), 'wall', shade=1,
            inside=lambda u, v: v < H - jt(u + 40))
    cv.front(X0, 0, 0, W, H, fd.wrap(ashlar('st', 2, s), ((21, 21, 2, 2),), s), 'wall', inside=lambda u, v: v < H - jt(u))
    mt = ashlar('st', 1, s, course=3, lens=(3, 3)); ms = ashlar('st', 2, s, course=3, lens=(3, 3))
    if not ru:
        cv.top(X0, H, 0, W, D, flat('st2'), 'top')
        for k in range(1, 3):
            box(cv, X0 + W - 2, H, k * 4, 2, 2, 3, mt, ms, flat('st1'))
        for k in range(5):
            box(cv, X0 + 1.5 + k * 5, H, 0, 3, 2, 3, mt, ms, flat('st1'))
    else:
        box(cv, X0 + 16.5, H - 3, 0, 3, 2, 3, mt, ms, flat('st1'))
    for i, (Xc, tseed) in enumerate(((X0 - 1, s + 7), (X0 + W + 1, s + 8))):
        r = 5.5
        dec = {}
        uc = int(r * math.pi / 2)
        add(dec, uc - 1, 11, window(cv, 2, 4, 'round', frame='st6', sill='st1', seed=i))
        add(dec, uc - 1, 25, window(cv, 2, 4, 'round', frame='st6', sill='st1', seed=i + 2))
        tc = jagf(tseed, 4 if ru else 0, 2)
        sx, top, ry = cylinder(cv, Xc, 4, 0, r, 37, 'st', 2, seed=tseed, decal=dec, top_cut=tc,
                               holes=((uc + 3, 17, 2, 3),) if i == 1 else ())
        f = cv.newf()
        for qx in range(int(sx - r), int(sx + r) + 1):
            n = (qx + 0.5 - sx) / r
            if abs(n) >= 1 or ru:
                continue
            y = top + ry * math.sqrt(max(0, 1 - n * n))
            cv.put(qx, y, 'st1' if n < 0.3 else 'st3', 'wall', f)
            if qx % 2 == 0:
                cv.put(qx, y + 1, 'st5', 'wall', f)
        if not ru:
            ap = cone(cv, sx, top - 0.5, r + 1.5, 15, 'sl', 1, seed=tseed)
            px_ = int(round(sx)) - 1
            for yy in range(6):
                cv.put(px_, ap - 1 - yy, 'i3', 'metal')
            cv.put(px_, ap - 7, 'y3', 'gold')
            cv.grid(px_ + 1, int(ap) - 7, ['1222..', '22333.', '3..4..'] if i == 0 else ['12223.', '2233..', '33....'],
                    {'1': ('r1', 'flag'), '2': ('r2', 'flag'), '3': ('r3', 'flag'), '4': ('r4', 'flag')})
        else:
            # kvarvarande takstolar
            f = cv.newf()
            for k, dx in enumerate((-3, 1, 4)):
                if hn(tseed, k) < 0.7:
                    cv.line(sx + dx, top + 1 - tc(k * 5), sx + dx * 0.5, top - 4 - 3 * hn(tseed, k, 2) - tc(k * 5), 'st6', 'beam', f)
    cv.foot = (X0 - 6, X0 + W + 6)


# =====================================================================================
def observatorium(cv):
    s = 1111; ru = cv.ruin
    r, H = 8, 54
    Xc, Zc = 8, 8
    dec = {}
    uc = int(r * math.pi / 2)
    add(dec, uc - 2, 0, door(cv, 5, 8, 'round', wood='e3', seed=s))
    for (du, v) in ((-1, 15), (3, 27), (-4, 38)):
        add(dec, uc + du, v, window(cv, 3, 5, 'round', frame='st6', sill='st1', seed=v))
    for v in (12, 24, 36, 46):
        for u in range(0, 26):
            if (u, v) not in dec:
                dec[(u, v)] = ('st1' if u < 16 else 'st3', 'wall')
    tc = jagf(s, 6 if ru else 0, 2)
    sx, top, ry = cylinder(cv, Xc, Zc, 0, r, H, 'st', 2, seed=s, decal=dec, top_cut=tc,
                           holes=((uc + 5, 32, 2, 3), (uc - 5, 20, 2, 2)))
    # utkragat galleri
    cylinder(cv, Xc, Zc, H - 2, r + 1.5, 2, 'st', 3, seed=s + 4, course=9, top_cut=(lambda iu: 1 if hn(s, iu, 5) < 0.4 else 0) if ru else None)
    gy_top = top - 2
    if not ru:
        def slit(qx, qy):
            return int(sx) + 1 <= qx <= int(sx) + 2 and qy < gy_top - 5
        dome(cv, sx, gy_top - 1, r - 1, 11, 'sl', 1, seed=s, style='slate', open_slit=slit)
        x0, y0 = int(sx) + 1, int(gy_top) - 9
        f = cv.newf()
        for i in range(13):
            xx = x0 + i; yy = y0 - int(i * 0.75)
            cv.put(xx, yy, 'y3', 'brass', f); cv.put(xx, yy + 1, 'y4', 'brass', f)
            if i % 4 == 0:
                cv.put(xx, yy - 1, 'y2', 'brass', f)
        xe, ye = x0 + 12, y0 - 9
        cv.grid(xe - 1, ye - 2, ['.12', '134', '.45'], {'1': ('y1', 'brass'), '2': ('y2', 'brass'), '3': ('y3', 'brass'),
                                                       '4': ('y4', 'brass'), '5': ('y5', 'brass')})
        disc(cv, sx - 0.5, gy_top - 13, 1.2, ['y1', 'y3', 'y4'], 'gold')
    else:
        dome(cv, sx, gy_top - 1, r - 1, 11, 'sl', 1, seed=s, style='slate',
             cut=lambda n, ny: ny < 0.3 + 0.35 * hn(s, int((n + 1) * 4)) and not (-0.2 < n < 0.3 and ny > 0.15))
    pc = jagf(s + 2, 3 if ru else 0, 2)
    cylinder(cv, Xc, Zc, H, r + 1.5, 4, 'st', 1, seed=s + 3, course=9,
             top_cut=lambda iu: (2 if (iu // 3) % 2 == 0 else 0) + pc(iu))
    if not ru:
        owl = ['k...k', 'k444k', 'yky4y', '4424k', '.222.', '.y.y.']
        cv.grid(int(sx) - 10, int(gy_top) - 9, owl, {'4': ('o4', 'owl'), 'k': ('o5', 'owl'), 'y': ('y2', 'owl'), '2': ('o2', 'owl')})
    cv.foot = (0, 2 * r)


# =====================================================================================
def klocktorn(cv):
    s = 1212; ru = cv.ruin
    W, D = 18, 12
    Hs = 70
    fd = Decals(cv); sd = Decals(cv)
    # kordonggesimser
    for vv in (20, 52, 68):
        fd.add(0, vv, {(u, 0): ('st1', 'wall') for u in range(W)})
        fd.add(0, vv - 1, {(u, 0): ('st4', 'wall') for u in range(W)})
        sd.add(0, vv, {(u, 0): ('st2', 'wall') for u in range(D)})
        sd.add(0, vv - 1, {(u, 0): ('st5', 'wall') for u in range(D)})
    # klockvåningen
    arch = arch_shape(10, 13, 'round')
    pix = {}
    for (du, dv) in ring(arch):
        if dv >= 0:
            pix[(du, dv)] = ('st6', 'frame')
    for (du, dv) in arch:
        pix[(du, dv)] = ('ink' if (du + dv) % 5 else 'st6', 'hole')
    if not ru:
        for du in range(10):
            pix[(du, 10)] = ('e4', 'wood')
        bell(pix, 1, 1)
    fd.add(4, 54, pix)
    voussoirs(fd, 4, 54, 10, 13, 'round', 'st1', 'st2')
    for du in range(-1, 11):
        fd.add(4 + du, 53, {(0, 0): ('st1', 'sill')})
    sarch = arch_shape(6, 12, 'round')
    pix = {}
    for (du, dv) in ring(sarch):
        if dv >= 0:
            pix[(du, dv)] = ('st6', 'frame')
    for (du, dv) in sarch:
        pix[(du, dv)] = ('ink' if (du + dv) % 4 else 'st6', 'hole')
    if not ru:
        pix[(0, 9)] = ('e4', 'wood'); pix[(1, 9)] = ('e5', 'wood')
        pix[(0, 3)] = ('y4', 'bell'); pix[(0, 4)] = ('y4', 'bell'); pix[(0, 5)] = ('y5', 'bell')
    sd.add(3, 54, pix)
    # smala fönster
    for (u, v) in ((8, 10), (8, 26), (8, 40)):
        fd.add(u, v, window(cv, 2, 5, 'round', frame='st6', sill='st1', seed=v))
    for (u, v) in ((5, 32), (5, 44)):
        sd.add(u, v, window(cv, 2, 4, 'round', frame='st6', sill='st2', seed=v + 1))
    voussoirs(fd, 6, 0, 6, 9, 'round', 'st1', 'st2')
    fd.add(6, 0, door(cv, 6, 9, 'round', wood='e3', seed=s))
    jt = jagf(s + 3, 7 if ru else 0, 2)
    cv.side(W, 0, 0, D, Hs, sd.wrap(ashlar('st', 3, s + 1), ((6, 24, 2, 3),), s), 'wall', shade=1,
            inside=lambda u, v: v < Hs - jt(u + 30))
    cv.front(0, 0, 0, W, Hs, fd.wrap(ashlar('st', 2, s), ((4, 33, 2, 3), (14, 46, 2, 2)), s), 'wall',
             inside=lambda u, v: v < Hs - jt(u))
    # gesims (utkragning)
    if not ru:
        cv.side(W + 0.6, Hs - 1, -0.6, D + 1.2, 2, flat('st3'), 'wall', shade=1)
        cv.front(-0.6, Hs - 1, -0.6, W + 1.2, 2, lambda u, v: 'st1' if int(v) == 1 else ('st3' if int(u) % 2 else 'st2'), 'wall')
        ap = pyramid(cv, 0, 0, W, D, Hs + 1, 20, roof=('sl', 1), e=1.5, seed=s)
        ax, ay = cv.P(*ap)
        for yy in range(3):
            cv.put(ax - 0.5, ay - 1 - yy, 'i3', 'metal')
        disc(cv, ax, ay - 5, 1.7, ['y1', 'y3', 'y4'], 'gold')
    else:
        pyramid(cv, 0, 0, W, D, Hs - 3, 20, roof=('sl', 1), e=1.5, seed=s, cut=0.5)
        # nedfallen klocka vid foten
        p = cv.P(W + 3, 0, 0)
        cv.grid(int(p[0]) - 2, int(p[1]) - 6, ['..44..', '.4555.', '.45556', '445566', '4555566'[:6]],
                {'4': ('st4', 'bell'), '5': ('st5', 'bell'), '6': ('st6', 'bell')})
    cv.foot = (0, W)


ROOMS = [
    # id, funktion, frö
    ('kapell', kapell, 101),
    ('ortagard', ortagard, 202),
    ('bibliotek', bibliotek, 303),
    ('refektorium', refektorium, 404),
    ('skriptorium', skriptorium, 505),
    ('bageri', bageri, 606),
    ('sovsal', sovsal, 707),
    ('korsgang', korsgang, 808),
    ('bikupa', bikupa, 909),
    ('porthus', porthus, 1010),
    ('observatorium', observatorium, 1111),
    ('klocktorn', klocktorn, 1212),
]
