# -*- coding: utf-8 -*-
"""Ramarna (9-slice), rutorna, hyllan, guldskenet, byggnadsställningen och hissen."""
import math
from lib import *  # noqa

SORTS = ['granit', 'sandsten', 'marmor', 'skiffer', 'mossgranit']

# trä (ramp + ton) och beslag (ljus, mellan, mörk, kontur) per stensort
FRAME = {
    'granit': dict(w=('e', 2), ol='inkwarm', met=('i1', 'i2', 'i3', 'i4')),
    'sandsten': dict(w=('e', 1), ol='inkwarm', met=('y2', 'y3', 'y4', 'y5')),
    'marmor': dict(w=('e', 3), ol='inkwarm', met=('y1', 'y2', 'y3', 'y4')),
    'skiffer': dict(w=('e', 4), ol='ink', met=('m2', 'i1', 'i2', 'i3')),
    'mossgranit': dict(w=('e', 2), ol='inkwarm', met=('i1', 'i2', 'i3', 'i4'), moss=True, rust=True),
}


def frame(sort):
    cfg = FRAME[sort]
    ramp, t = cfg['w']
    S, B = 40, 12
    im = new(S, S)
    p = im.load()

    def wood(k):
        if sort == 'skiffer':
            return ['e4', 'e5', 'e6', 'ink'][max(0, min(3, k - 3))] if k >= 3 else R('e', k)
        return R(ramp, k)

    for y in range(S):
        for x in range(S):
            # avstånd till ytterkanten per sida
            dl, dr, dt, db = x, S - 1 - x, y, S - 1 - y
            d = min(dl, dr, dt, db)
            if d >= B:
                continue  # mitten: genomskinlig (rutorna syns)
            # vilken sida (geringen i hörnen följer diagonalen)
            side = min((dt, 't'), (db, 'b'), (dl, 'l'), (dr, 'r'))[1]
            # längs-koordinat (konstant längs sidan i mitten för 9-slice)
            if d == 0:
                k = cfg['ol']
                p[x, y] = col(k)
                continue
            lit = side in ('t', 'l')
            if d == 1:
                k = wood(t - 1) if lit else wood(t + 1)
            elif d == B - 1:
                k = wood(t + 3) if lit else wood(t - 1)   # innerkantens fas
            elif d == B - 2:
                k = wood(t + 2) if lit else wood(t)
            elif d == B - 3:
                k = wood(t + 2) if lit else wood(t + 1)   # fog/spår
            else:
                k = wood(t)
                if d in (4, 7):
                    k = wood(t + 1)
                if d == 2 and lit:
                    k = wood(t - 1)
            # geringsfogen i hörnen
            if 1 <= d < B - 3 and (abs(dl - dt) == 0 or abs(dr - dt) == 0 or abs(dl - db) == 0 or abs(dr - db) == 0):
                k = wood(t + 2)
            p[x, y] = col(k)
    # beslag i hörnen (vinkeljärn med nitar)
    ml, mm, md, mo = cfg['met']
    plate = set()
    for a in range(1, 11):
        for b in range(1, 6):
            plate.add((a, b)); plate.add((b, a))
    corners = [(0, 0, 1, 1), (S - 1, 0, -1, 1), (0, S - 1, 1, -1), (S - 1, S - 1, -1, -1)]
    for (cx, cy, sx, sy) in corners:
        pts = {(cx + sx * a, cy + sy * b) for (a, b) in plate}
        for (x, y) in pts:
            # kontur runt plåten
            edge = any((x + dx, y + dy) not in pts for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if edge:
                inner_edge = [(x + dx, y + dy) not in pts for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                k = mo
                # ljus kant uppe/vänster på plåten
                if not ((x - 1, y) in pts) or not ((x, y - 1) in pts):
                    k = mo
            else:
                k = mm
                if (x - 1, y) not in pts or (x, y - 1) not in pts or ((x - 2, y) not in pts and (x, y - 2) not in pts):
                    k = ml
                elif (x + 1, y) not in pts or (x, y + 1) not in pts:
                    k = md
                if (x + y) % 5 == 0 and cfg.get('rust') and hn(3, x, y) < 0.5:
                    k = 'e3'
            p[x, y] = col(k)
        # nitar
        for (a, b) in ((3, 3), (8, 3), (3, 8)):
            x, y = cx + sx * a, cy + sy * b
            for (dx, dy, k) in ((0, 0, ml), (1, 0, mm), (0, 1, mm), (1, 1, md)):
                xx = x + (dx if sx > 0 else dx - 1); yy = y + (dy if sy > 0 else dy - 1)
                p[xx, yy] = col(k)
            # skugga under niten
            xx = x + (2 if sx > 0 else 1); yy = y + (2 if sy > 0 else 1)
            if 0 <= xx < S and 0 <= yy < S and (xx * sx, yy * sy):
                pass
    if cfg.get('moss'):
        for (cx, cy, sx, sy) in corners:
            for i in range(26):
                a = int(hn(7, cx, cy, i) * 11) + 1
                b = int(hn(7, cx, cy, i, 2) * 4) + 1
                if hn(7, i, 9) < 0.5:
                    a, b = b, a
                x, y = cx + sx * a, cy + sy * b
                if hn(7, x, y) < 0.8:
                    k = 'g3' if (sy < 0 or hn(7, x, y, 1) < 0.4) else 'g4'
                    if (x + y) % 3 == 0:
                        k = 'g5'
                    p[x, y] = col(k)
            # mossa som kryper in längs ytterkanten
            for i in range(10):
                a = 11 + int(hn(7, cx, i, 5) * 4)
                x, y = cx + sx * a, cy + sy * 1
                p[x, y] = col('g4' if i % 2 else 'g3')
    return im


CELL = {
    #            ljus fog, mörk fog, skugga, bädd, prick1, prick2
    'granit': ('st4', 'st6', 'st6', 'st5', 'st4', 'st6'),
    'sandsten': ('sa3', 'e5', 'sa5', 'sa4', 'sa3', 'sa5'),
    'marmor': ('m4', 'mv', 'mv', 'm5', 'm4', 'mv'),
    'skiffer': ('sl3', 'sl5', 'sl5', 'sl4', 'sl3', 'sl5'),
    'mossgranit': ('st4', 'st6', 'st6', 'st5', 'g5', 'st6'),
}


def cell(sort, seed):
    jl, jd, sh, bed, p1, p2 = CELL[sort]
    im = new(16, 16)
    p = im.load()
    for y in range(16):
        for x in range(16):
            if y == 0 or x == 0:
                k = jl
            elif y == 15 or x == 15:
                k = jd
            elif y == 1 or x == 1:
                k = sh
            else:
                k = bed
                r = hn(seed, x, y)
                if r < 0.07:
                    k = p1
                elif r < 0.13:
                    k = p2
                if y == 14 or x == 14:
                    k = bed if r < 0.5 else p1
            p[x, y] = col(k)
    if sort == 'mossgranit':
        for (x, y) in ((0, 3), (0, 4), (1, 4), (6, 0), (7, 0), (0, 11), (12, 0)):
            p[x, y] = col('g4' if (x + y) % 2 else 'g3')
    return im


def shelf():
    W, H = 32, 24
    cv = Cv(W, H, 0, H)
    for x in range(W):
        end = x in (0, W - 1)
        for y in range(0, 16):
            if y == 0 or y == 15:
                k = 'inkwarm'
            elif y == 1:
                k = 'e1'
            elif y in (2, 3):
                k = 'e2'
            elif y == 4:
                k = 'e5'
            elif y == 5:
                k = 'e2'
            elif y == 14:
                k = 'e4'
            elif y in (8, 11):
                k = 'e4' if not (x % 9 == 4) else 'e3'
            else:
                k = 'e3'
            if end and 0 < y < 15:
                k = 'inkwarm'
            if x in (1, W - 2) and 0 < y < 15 and k not in ('inkwarm',):
                k = 'e4' if x == W - 2 else ('e2' if y > 4 else k)
            cv.put(x, y, k, 'wood')
    # järnkonsoler
    for x0, sx in ((3, 1), (W - 4, -1)):
        for j in range(8):
            y = 16 + j
            L = 6 - int(j * 0.75)
            for i in range(max(1, L)):
                x = x0 + sx * i
                k = 'i2'
                if i == 0:
                    k = 'i1' if sx > 0 else 'i3'
                if i == max(1, L) - 1:
                    k = 'i3'
                if j == 0:
                    k = 'i1' if i < L - 1 else 'i3'
                cv.put(x, y, k, 'metal')
        cv.put(x0 + sx * 1, 18, 'i4', 'metal'); cv.put(x0 + sx * 1, 21, 'i4', 'metal')
    im = to_image(cv)
    # kontur runt konsolerna
    p = im.load()
    add = []
    for y in range(16, H):
        for x in range(W):
            if p[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < W and 0 <= yy < H and p[xx, yy][3] and yy >= 16:
                        add.append((x, y)); break
    for (x, y) in add:
        p[x, y] = col('i4')
    return im


def slot_glow():
    im = new(16, 16)
    p = im.load()
    c = col('y2')
    for y in range(16):
        for x in range(16):
            d = min(x, y, 15 - x, 15 - y)
            corner = (x in (0, 15)) and (y in (0, 15))
            a = 90
            if d == 0:
                a = 120
            if d == 1:
                a = 100
            if corner:
                a = 60
            p[x, y] = (c[0], c[1], c[2], a)
    return im


def scaffold():
    W, H = 16, 12
    cv = Cv(W, H, 0, H)
    # stolpar
    for x0 in (3, 11):
        for y in range(3, H):
            cv.put(x0 - 1, y, 'inkwarm', 'out')
            cv.put(x0, y, 'e2', 'wood'); cv.put(x0 + 1, y, 'e4', 'wood')
            cv.put(x0 + 2, y, 'inkwarm', 'out')
    # snedsträva
    for i in range(5):
        x = 5 + i; y = 10 - i
        cv.put(x, y, 'e3', 'wood'); cv.put(x, y + 1, 'inkwarm', 'out')
    # plankan (sömlös i sidled)
    for x in range(W):
        cv.put(x, 0, 'inkwarm', 'out')
        cv.put(x, 1, 'e1', 'wood')
        cv.put(x, 2, 'e2' if x % 16 != 15 else 'e4', 'wood')
        cv.put(x, 3, 'e4', 'wood')
        cv.put(x, 4, 'inkwarm', 'out')
    # repsurrningar
    for x0 in (3, 11):
        for (dx, dy, k) in ((0, 5, 'c3'), (1, 5, 'c4'), (0, 6, 'c4'), (1, 6, 'c5')):
            cv.put(x0 + dx, dy, k, 'rope')
    return to_image(cv)


def hoist_frame(sway):
    W, H = 12, 28
    cv = Cv(W, H, 0, H)
    # bom och blockhjul
    for x in range(0, 7):
        cv.put(x, 2, 'e2', 'wood'); cv.put(x, 3, 'e4', 'wood')
    cx, cy, r = 7.5, 4.5, 3.6
    for y in range(0, 10):
        for x in range(3, 12):
            d = math.sqrt((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2)
            if d <= r:
                k = 'e3'
                if d > r - 1.1:
                    k = 'e2' if (x + 0.5 - cx) + (y + 0.5 - cy) < 0 else 'e4'
                elif d < 1.2:
                    k = 'i3'
                elif (int(x) - int(cx)) == 0 or (int(y) - int(cy)) == 0:
                    k = 'e4'
                cv.put(x, y, k, 'wood')
    cv.put(7, 4, 'i2', 'metal')
    # repet och korgen
    top = (10, 6)
    bx = 6 + sway
    by = 21
    steps = by - top[1]
    for i in range(steps):
        t = i / float(steps)
        x = int(round(top[0] + (bx + 3 - top[0]) * t))
        cv.put(x, top[1] + i, 'c4', 'rope')
    # bärlinor
    cv.put(bx + 1, by - 1, 'c5', 'rope'); cv.put(bx + 5, by - 1, 'c5', 'rope')
    cv.put(bx + 2, by - 2, 'c5', 'rope'); cv.put(bx + 4, by - 2, 'c5', 'rope')
    rows = ['.sSs.s.', 'eeeeeee', 'e3e3e3e', '3e3e3e3', '.eeeee.']
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.':
                continue
            k = {'e': 'e3', '3': 'e2', 's': 'st2', 'S': 'st3'}[ch]
            cv.put(bx + i - 0 - 0, by + j, k, 'basket')
    # repet från vänster ned (håller balansen)
    outline_cv(cv)
    # konturen ska vara varm
    for y in range(H):
        for x in range(W):
            if cv.l[y][x] == 'outline':
                cv.c[y][x] = 'inkwarm'
    return to_image(cv)
