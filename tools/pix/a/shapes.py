# -*- coding: utf-8 -*-
"""Husformer i 3/4-vy: sadeltak (långsida eller gavel mot oss), pyramidtak, lådor. Ritar färdigt eller som ruin."""
import math
from lib import *  # noqa


def jagf(seed, depth, step=3):
    if depth <= 0:
        return lambda iu: 0
    return lambda iu: int(hn(seed, int(math.floor(iu)) // step) * (depth + 1))


def dist(a, b):
    return math.sqrt(sum((a[i] - b[i]) ** 2 for i in range(3)))


def roof_ruin(tex, holes, seed, rafter=5):
    """Hål i taket: mörkt inre med kvarvarande takstolar (bjälkar)."""
    def t2(u, v):
        iu, iv = int(math.floor(u)), int(math.floor(v))
        for (hu, hv, rx, ry) in holes:
            d = ((u - hu) / rx) ** 2 + ((v - hv) / ry) ** 2 + (hn(seed, iu, iv, 13) - 0.5) * 0.5
            if d < 1.35 and d >= 1:
                return ('st6' if (iu + iv) % 2 else tex(u, v), 'roof')
            if d < 1:
                if iu % rafter == 2:
                    return ('st4', 'beam')
                if iu % rafter == 3:
                    return ('st6', 'beam')
                return ('ink' if (iu + iv) % 4 else 'st6', 'hole')
        return tex(u, v)
    return t2


def roof_tex(style, ramp, t, seed):
    if style == 'tile':
        return tiles(ramp, t, seed)
    return slates(ramp, t, seed)


def house_side(cv, X, Z, W, D, Hw, Hr, wall=('sa', 1), roof=('r', 1), rstyle='tile', e=1, seed=0,
               fdec=None, sdec=None, fholes=(), sholes=(), rholes=(), wjag=3, rjag=4, ftex=None, stex=None,
               side_dark=1):
    """Långsidan mot oss, nock parallell med framsidan. Ger tillbaka takets nock-höjd."""
    ramp, t = wall
    rr, rt = roof
    ru = cv.ruin
    tf = ftex or ashlar(ramp, t, seed)
    ts = stex or ashlar(ramp, t + side_dark, seed + 1)
    fdec = fdec or Decals(cv)
    sdec = sdec or Decals(cv)
    jf = jagf(seed + 3, wjag if ru else 0)
    js = jagf(seed + 4, wjag if ru else 0)
    gtop = lambda u: Hw + Hr * (1 - abs(u - D / 2.0) / (D / 2.0))
    if ru:
        dk = ashlar('st', 5, seed + 9, light=False)
        cv.front(X, 0, Z + D, W, Hw, dk, 'interior', shade=1)
        j5 = jagf(seed + 5, wjag + 3)
        cv.side(X, 0, Z, D, Hw + Hr, dk, 'interior', inside=lambda u, v: v < gtop(u) - j5(u))
    else:
        cv.quad((X - e, Hw + Hr, Z + D / 2.0), (X + W + e, Hw + Hr, Z + D / 2.0), (X - e, Hw - 0.5, Z + D + e),
                lambda u, v: R(rr, rt + 2), 'roof', shade=1)
    cv.side(X + W, 0, Z, D, Hw + Hr + 1, sdec.wrap(ts, sholes, seed), 'wall', inside=lambda u, v: v < gtop(u) - js(u),
            shade=1)
    cv.front(X, 0, Z, W, Hw, fdec.wrap(tf, fholes, seed), 'wall', inside=lambda u, v: v < Hw - jf(u))
    O = (X - e, Hw - 0.5, Z - e); A = (X + W + e, Hw - 0.5, Z - e); B = (X - e, Hw + Hr, Z + D / 2.0)
    Lv = dist(O, B)
    tx = roof_tex(rstyle, rr, rt, seed)
    ins = None
    if ru:
        tx = roof_ruin(tx, rholes, seed)
        jr = jagf(seed + 6, rjag, 4)
        ins = lambda u, v: v < Lv - 1 - jr(u)
    cv.quad(O, A, B, tx, 'roof', ins)
    return Hw + Hr


def house_front(cv, X, Z, W, D, Hw, Hr, wall=('st', 2), roof=('sl', 1), rstyle='slate', e=1, seed=0,
                fdec=None, sdec=None, fholes=(), sholes=(), rholes=(), wjag=3, rjag=4, gjag=5, ftex=None, stex=None):
    """Gaveln mot oss, nock inåt (längs Z)."""
    ramp, t = wall
    rr, rt = roof
    ru = cv.ruin
    tf = ftex or ashlar(ramp, t, seed)
    ts = stex or ashlar(ramp, t + 1, seed + 1)
    fdec = fdec or Decals(cv)
    sdec = sdec or Decals(cv)
    gtop = lambda u: Hw + Hr * (1 - abs(u - W / 2.0) / (W / 2.0))
    jg = jagf(seed + 3, gjag if ru else 0, 2)
    js = jagf(seed + 4, wjag if ru else 0)
    if ru:
        dk = ashlar('st', 5, seed + 9, light=False)
        j7 = jagf(seed + 7, gjag + 2, 2)
        cv.front(X, 0, Z + D, W, Hw + Hr, dk, 'interior', inside=lambda u, v: v < gtop(u) - j7(u), shade=1)
        cv.side(X, 0, Z, D, Hw, dk, 'interior')
    ye = Hw - e * 2.0 * Hr / W
    # vänster takfall (syns bara som en kant längs vänstra gavelsidan)
    if not ru:
        cv.quad((X - e, ye, Z - e), (X - e, ye, Z + D + e), (X + W / 2.0, Hw + Hr, Z - e), lambda u, v: R(rr, rt + 1),
                'roof')
    cv.side(X + W, 0, Z, D, Hw, sdec.wrap(ts, sholes, seed), 'wall', inside=lambda u, v: v < Hw - js(u), shade=1)
    O = (X + W + e, ye, Z - e); A = (X + W + e, ye, Z + D + e); B = (X + W / 2.0, Hw + Hr, Z - e)
    Lv = dist(O, B)
    tx = roof_tex(rstyle, rr, rt + 1, seed)
    ins = None
    if ru:
        tx = roof_ruin(tx, rholes, seed)
        jr = jagf(seed + 6, rjag, 4)
        ins = lambda u, v: v < Lv - 1 - jr(u)
    cv.quad(O, A, B, tx, 'roof', ins, shade=1)
    cv.front(X, 0, Z, W, Hw + Hr + 1, fdec.wrap(tf, fholes, seed), 'wall', inside=lambda u, v: v < gtop(u) - jg(u))
    return Hw + Hr


def pyramid(cv, X, Z, W, D, Y0, Hr, roof=('sl', 1), rstyle='slate', e=1, seed=0, cut=None):
    """Pyramidtak. cut = andel (0..1) av höjden som finns kvar (ruin)."""
    rr, rt = roof
    apex = (X + W / 2.0, Y0 + Hr, Z + D / 2.0)
    # egen rastrering med normerad höjd v (0..1) för att kunna klippa ruinen
    for (O, A, t_, sh) in (((X + W + e, Y0, Z - e), (X + W + e, Y0, Z + D + e), rt + 1, 1),
                           ((X - e, Y0, Z - e), (X + W + e, Y0, Z - e), rt, 0)):
        L = dist(O, apex)
        base = roof_tex(rstyle, rr, t_, seed + sh)
        cv.quad(O, A, apex, (lambda b, L_: (lambda u, v: b(u, v)))(base, L),
                'roof', (lambda L_: (lambda u, v: True if cut is None else v / L_ < cut - jagf(seed + 8 + sh, 3, 2)(u) * 0.07))(L),
                tri=True, shade=sh, conv=True)
    return apex


def box(cv, X, Y, Z, W, D, H, tf, ts, tt=None, lab='wall', top_lab='top'):
    cv.side(X + W, Y, Z, D, H, ts, lab, shade=1)
    cv.front(X, Y, Z, W, H, tf, lab)
    if tt is not None:
        cv.top(X, Y + H, Z, W, D, tt, top_lab)


def chimney(cv, X, Z, Y0, H, ramp='st', t=2, seed=0, smoke=True):
    """Liten skorsten (låda) med rökpuffar."""
    if cv.ruin:
        H = max(2, H - 3)
    box(cv, X, Y0, Z, 3, 3, H, ashlar(ramp, t, seed, course=3, lens=(3, 3)), ashlar(ramp, t + 1, seed + 1, course=3, lens=(3, 3)),
        flat('ink' if not cv.ruin else 'st6'))
    # krön
    cv.front(X - 0.5, Y0 + H - 1, Z - 0.5, 4, 1, flat(R(ramp, t - 1)), 'wall')
    if smoke and not cv.ruin:
        sx, sy = cv.P(X + 1.5, Y0 + H, Z + 1.5)
        for i, (dx, dy, r) in enumerate(((0.5, -2.5, 1.2), (2.5, -5.5, 1.6))):
            disc(cv, sx + dx, sy + dy, r, ['c1', 'c2', 'm3'], 'smoke')


def bell(pix, u0, v0, ruin=False):
    """Bronsklocka (y3/y4) med blänk, 8 bred; (u0, v0) = nedre vänstra hörnet av läppen."""
    if ruin:
        return
    rows = [  # nerifrån och upp
        '...55...',
        '43333334',
        '.233334.',
        '.233344.',
        '.123344.',
        '..2334..',
        '..2344..',
        '...34...',
    ]
    keys = {'1': 'y1', '2': 'y2', '3': 'y3', '4': 'y4', '5': 'y5'}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                pix[(u0 + i, v0 + j)] = (keys[ch], 'bell')
