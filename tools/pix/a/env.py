# -*- coding: utf-8 -*-
"""Himlen (kväll och natt), de bortre kullarna och Ugglekullen."""
import math, random
from lib import *  # noqa


def bands(w, h, keys, stops, zone=10):
    """Lodräta färgband med ordnad dithering (Bayer 4x4) i övergångarna."""
    im = new(w, h)
    p = im.load()
    for y in range(h):
        # vilket band
        i = 0
        while i + 1 < len(stops) and y >= stops[i + 1]:
            i += 1
        for x in range(w):
            k = keys[i]
            # övergång till nästa band
            if i + 1 < len(keys):
                b = stops[i + 1]
                d = y - (b - zone)
                if 0 <= d < zone:
                    t = (d + 0.5) / zone
                    if BAYER4[y % 4][x % 4] / 16.0 < t:
                        k = keys[i + 1]
            if i > 0:
                b = stops[i]
                d = y - b
                if 0 <= d < zone // 2:
                    pass
            p[x, y] = col(k)
    return im


def cloud(im, cx, cy, w, hh, body, rim, glow, seed):
    """Mjukt pixelmoln: kullar på ovansidan, platt underkant, ljus kant nedtill."""
    rng = random.Random(seed)
    lobes = []
    n = max(3, int(w / 9))
    for i in range(n):
        t = i / (n - 1.0)
        lx = cx - w / 2.0 + w * t + rng.uniform(-2, 2)
        r = hh * (0.55 + 0.45 * math.sin(math.pi * t)) * rng.uniform(0.8, 1.05)
        lobes.append((lx, cy - r * 0.35, r))
    p = im.load()
    mask = {}
    for y in range(int(cy - hh * 1.4), int(cy + 3)):
        for x in range(int(cx - w / 2.0 - hh), int(cx + w / 2.0 + hh)):
            if y > cy:
                continue
            inside = False
            for (lx, ly, r) in lobes:
                if (x + 0.5 - lx) ** 2 / (r * 1.6) ** 2 + (y + 0.5 - ly) ** 2 / (r ** 2) <= 1:
                    inside = True
                    break
            if inside:
                mask[(x, y)] = 1
    for (x, y) in mask:
        if not (0 <= x < im.width and 0 <= y < im.height):
            continue
        below = (x, y + 1) not in mask
        below2 = (x, y + 2) not in mask
        k = body
        if below:
            k = glow
        elif below2:
            k = rim
        elif (x, y - 1) not in mask and BAYER4[y % 4][x % 4] < 8:
            k = rim if body != rim else body
        p[x, y] = col(k)


def bg_sky():
    w, h = 264, 300
    im = bands(w, h, ['k6', 'k5', 'k4', 'k3', 'k2', 'k1'], [0, 56, 112, 162, 208, 250], zone=20)
    # sol låg till vänster, delvis bakom kullarna
    p = im.load()
    sx, sy, r = 58, 268, 13
    for y in range(sy - r - 8, h):
        for x in range(sx - r - 8, sx + r + 9):
            d = math.sqrt((x + 0.5 - sx) ** 2 + (y + 0.5 - sy) ** 2)
            if d <= r:
                p[x, y] = col('c1' if d < r - 2 or BAYER4[y % 4][x % 4] < 12 else 'l1')
            elif d <= r + 5 and BAYER4[y % 4][x % 4] < (r + 5 - d) / 5.0 * 10:
                p[x, y] = col('l1' if y > 254 else 'k1')
    cloud(im, 196, 92, 62, 13, 'k3', 'k2', 'k1', 1)
    cloud(im, 50, 150, 48, 10, 'k3', 'k2', 'k1', 2)
    cloud(im, 212, 196, 54, 10, 'k2', 'k1', 'c1', 3)
    cloud(im, 120, 226, 36, 7, 'k2', 'k1', 'c1', 4)
    return im


def bg_sky_night():
    w, h = 264, 300
    im = bands(w, h, ['n4', 'n3', 'n2', 'n1'], [0, 80, 165, 240], zone=14)
    p = im.load()
    rng = random.Random(77)
    for i in range(110):
        x = rng.randrange(w); y = int(rng.random() ** 1.6 * 250)
        p[x, y] = col('c1' if rng.random() < 0.7 else 'w1')
    for i in range(9):
        x = rng.randrange(6, w - 6); y = int(rng.random() ** 1.4 * 200) + 4
        for (dx, dy) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            p[x + dx, y + dy] = col('y1')
    # månen
    mx, my, r = 196, 58, 13
    for y in range(my - r - 1, my + r + 2):
        for x in range(mx - r - 1, mx + r + 2):
            d = math.sqrt((x + 0.5 - mx) ** 2 + (y + 0.5 - my) ** 2)
            if d <= r:
                k = 'c1'
                if (x - mx) * 0.7 + (y - my) * 0.5 > r * 0.45:
                    k = 'c2'
                p[x, y] = col(k)
    for (cx, cy, cr) in ((mx - 4, my - 3, 3.2), (mx + 4, my + 5, 2.2)):
        for y in range(int(cy - cr) - 1, int(cy + cr) + 2):
            for x in range(int(cx - cr) - 1, int(cx + cr) + 2):
                d = math.sqrt((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2)
                if d <= cr:
                    p[x, y] = col('c3' if (x - cx) + (y - cy) < 0 else 'c2')
    # svagt sken runt månen
    for y in range(my - r - 6, my + r + 7):
        for x in range(mx - r - 6, mx + r + 7):
            d = math.sqrt((x + 0.5 - mx) ** 2 + (y + 0.5 - my) ** 2)
            if r < d <= r + 5 and BAYER4[y % 4][x % 4] < (r + 5 - d) / 5.0 * 6:
                p[x, y] = col('n1')
    return im


def bg_hills():
    w, h = 264, 110
    im = new(w, h)
    p = im.load()

    def far(x):
        return 30 + 8 * math.sin(x * 0.021 + 1.0) + 5 * math.sin(x * 0.057 + 0.4) + 2 * math.sin(x * 0.13)

    def mid(x):
        return 46 + 7 * math.sin(x * 0.026 + 2.6) + 4 * math.sin(x * 0.071 + 1.2)

    def near(x):
        return 66 + 9 * math.sin(x * 0.019 + 4.2) + 4 * math.sin(x * 0.083 + 0.3)
    for x in range(w):
        f, m, n = far(x), mid(x), near(x)
        for y in range(h):
            k = None
            if y >= f:
                k = 'k4'
                if y < f + 2 and (math.cos(x * 0.021 + 1.0) > 0 or y < f + 1):
                    k = 'k3'
            if y >= m:
                k = 'k5'
                if y < m + 1:
                    k = 'k4'
            if y >= n:
                d = y - n
                k = 'g5'
                if d < 2:
                    k = 'g4'
                elif d > 22 and BAYER4[y % 4][x % 4] < min(16, (d - 22) * 2):
                    k = 'g6'
            if k:
                p[x, y] = col(k)
    # floden: slingrar från de bortre kullarna ned mot höger
    pts = []
    for i in range(80):
        t = i / 79.0
        y = mid(150) + 4 + t * (h - mid(150) - 4)
        x = 150 + 26 * math.sin(t * 5.0) + t * 70
        pts.append((x, y, 0.8 + t * 4.5))
    for (x, y, wd) in pts:
        for dx in range(int(-wd), int(wd) + 1):
            xx = int(x + dx); yy = int(y)
            if 0 <= xx < w and 0 <= yy < h and p[xx, yy][3]:
                k = 'k4' if abs(dx) >= wd - 1 else ('k3' if dx > wd * 0.2 else 'k2')
                if abs(dx) < wd - 1 and (BAYER4[yy % 4][xx % 4] < 4 or (dx < 0 and BAYER4[yy % 4][xx % 4] < 9)):
                    k = 'k1'
                p[xx, yy] = col(k)
    # träddungar på de gröna kullarna
    rng = random.Random(5)
    for (tx, cnt) in ((18, 4), (70, 3), (112, 2), (205, 4), (246, 3)):
        base = near(tx)
        for j in range(cnt):
            cx = tx + j * 4 + rng.uniform(-1, 1)
            cy = near(int(cx)) - 1
            r = rng.uniform(2.2, 3.4)
            for y in range(int(cy - r * 2), int(cy + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    dx = (x + 0.5 - cx) / r; dy = (y + 0.5 - (cy - r)) / (r * 1.1)
                    if dx * dx + dy * dy <= 1 and 0 <= x < w and 0 <= y < h:
                        k = 'g6'
                        if dx < -0.1 and dy < 0.1:
                            k = 'g5'
                        if dx < -0.35 and dy < -0.3:
                            k = 'g4'
                        p[x, y] = col(k)
    return im


def hill():
    w, h = 264, 96
    cv = Cv(w, h, 0, h)
    top = 14

    def edge(x):
        dx = abs(x + 0.5 - 132)
        if dx <= 104:
            return top
        return top + 30 * ((dx - 104) / 28.0) ** 2

    def path_c(y):
        t = (y - top) / float(h - top)
        return 122 + 10 * math.sin(t * 4.2) + t * 8

    def path_w(y):
        t = (y - top) / float(h - top)
        return 5 + t * 11
    for x in range(w):
        e = edge(x)
        for y in range(h):
            if y < e:
                continue
            d = y - e
            k = 'g3'
            if d < 1:
                k = 'g2'
            elif d < 5:
                k = 'g3' if BAYER4[y % 4][x % 4] > d * 2 else 'g4' if d > 3 else 'g3'
            else:
                k = 'g4'
                if d > 40 and BAYER4[y % 4][x % 4] < min(16, (d - 40) * 0.6):
                    k = 'g5'
            # sidorna i skugga (ljuset från vänster)
            dx = x - 132
            if dx > 96 and d > 3 and BAYER4[y % 4][x % 4] < min(16, (dx - 96) / 2.5):
                k = tone(k, 1)
            cv.put(x, y, k, 'grass')
    # stigen
    for y in range(top, h):
        c = path_c(y); hw = path_w(y) / 2.0
        for x in range(int(c - hw) - 1, int(c + hw) + 2):
            dx = x + 0.5 - c
            if abs(dx) <= hw:
                k = 'c4'
                if abs(dx) > hw - 1.2:
                    k = 'c5'
                elif dx < -hw * 0.3 and hn(3, x, y) < 0.35:
                    k = 'c3'
                if hn(4, x, y) < 0.06:
                    k = 'c5'
                cv.put(x, y, k, 'path')
    # små stenar i stigen
    for i in range(10):
        y = int(top + 4 + hn(9, i) * (h - top - 8)); c = path_c(y)
        x = int(c + (hn(9, i, 2) - 0.5) * path_w(y) * 0.7)
        cv.put(x, y, 'c2', 'path'); cv.put(x + 1, y, 'c5', 'path')
    # tuvor och blommor
    rng = random.Random(11)
    for i in range(150):
        x = rng.randrange(4, w - 4)
        y = rng.randrange(int(edge(x)) + 3, h - 2)
        c = path_c(y)
        if abs(x - c) < path_w(y) / 2.0 + 3:
            continue
        r = rng.random()
        if r < 0.55:
            k = cv.get(x, y)
            cv.put(x, y - 1, 'g2' if y < 50 else 'g3', 'grass'); cv.put(x - 1, y, 'g2' if y < 50 else 'g3', 'grass')
            cv.put(x + 1, y - 1, 'g3' if y < 50 else 'g4', 'grass')
        else:
            k = ['y2', 'p1', 'c1', 'y2', 'c1', 'v1'][rng.randrange(6)]
            cv.put(x, y, k, 'flower')
            cv.put(x, y + 1, 'g5', 'grass')
    # grässtrån som sticker upp över krönet
    for x in range(30, 234):
        if hn(21, x) < 0.22:
            cv.put(x, top - 1, 'g2', 'grass')
            if hn(22, x) < 0.35:
                cv.put(x, top - 2, 'g3', 'grass')
    # stenar och buskar
    def rock(cx, cy, r):
        for y in range(int(cy - r), int(cy + r) + 1):
            for x in range(int(cx - r * 1.3), int(cx + r * 1.3) + 1):
                dx = (x + 0.5 - cx) / (r * 1.3); dy = (y + 0.5 - cy) / r
                if dx * dx + dy * dy <= 1 and y <= cy + r * 0.5:
                    k = 'st3'
                    if dx + dy < -0.5:
                        k = 'st2'
                    elif dx + dy > 0.6:
                        k = 'st4'
                    if hn(5, x, y) < 0.1:
                        k = 'g4'
                    cv.put(x, y, k, 'rock')

    def bush(cx, cy, rx, ry, seed):
        blob(cv, cx, cy, rx, ry, ['g2', 'g3', 'g4', 'g5'], 'bush', seed=seed)
        for k in range(4):
            x = int(cx + (hn(seed, k) - 0.5) * rx * 1.4); y = int(cy + (hn(seed, k, 1) - 0.6) * ry)
            if cv.lab(x, y) == 'bush':
                cv.put(x, y, 'p1' if k % 2 else 'c1', 'bush')
    rock(92, 52, 3); rock(98, 55, 2); rock(176, 70, 3.5); rock(160, 40, 2); rock(44, 66, 2.5)
    bush(30, 46, 9, 6, 1); bush(236, 52, 10, 7, 2); bush(70, 80, 6, 4, 3); bush(200, 84, 7, 5, 4)
    # konturer runt stenar och buskar (inuti kullen: mörkare gräs)
    src = [row[:] for row in cv.l]
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if src[y][x] in ('grass', 'path', 'flower') :
                for dx, dy in ((0, 1), (1, 0), (-1, 0), (0, -1)):
                    if src[y + dy][x + dx] in ('rock', 'bush'):
                        cv.c[y][x] = 'g6' if src[y + dy][x + dx] == 'bush' else 'inkstone'
                        break
    return to_image(cv)
