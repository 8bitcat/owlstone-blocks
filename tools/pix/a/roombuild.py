# -*- coding: utf-8 -*-
"""Renderar de 12 rummen (färdig 2 rutor, ruin, skiss), beskär dem lika och räknar ut positionerna i klosterytan."""
from lib import *  # noqa
from rooms import ROOMS

CW, CH, OX, BY = 160, 150, 30, 140

# Placering i klosterytan 240 x 150: (vänsterkant x, markkant y). Byggnaderna längre bak har markkanten högre upp
# (den skyms av raden framför). Alla byggnader inom x = 17..223 (smala iPhones klipper kanterna).
PLACE = {
    'sovsal': (17, 130),
    'bibliotek': (66, 128),
    'klocktorn': (102, 124),
    'refektorium': (134, 128),
    'observatorium': (195, 126),
    'skriptorium': (146, 138),
    'bageri': (17, 140),
    'korsgang': (58, 147),
    'ortagard': (17, 150),
    'bikupa': (141, 150),
    'porthus': (177, 150),
    'kapell': (98, 150),
}
ORDER = sorted(PLACE, key=lambda k: (PLACE[k][1], k == 'kapell'))


def render(fn, seed, ruin):
    cv = Cv(CW, CH, OX, BY, ruin=ruin, seed=seed)
    cv.bees = None
    fn(cv)
    if not ruin:
        eave_shadow(cv)
        moss(cv, seed, 0.28, 0.06)
    else:
        ruinify(cv)
        # rasmassor längs framkanten
        xs = [x for x in range(cv.w) for y in range(BY - 3, BY) if cv.c[y][x] is not None]
        if xs:
            x0, x1 = min(xs), max(xs)
            rubble(cv, x0 - 1, x1 - 2, BY, max(4, (x1 - x0) // 5), seed)
        ruin_moss(cv, seed, 0.18)
    return cv


def bbox(grids):
    x0, y0, x1, y1 = 10 ** 9, 10 ** 9, -1, -1
    for g in grids:
        for y in range(len(g)):
            for x in range(len(g[0])):
                if g[y][x] is not None:
                    x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y)
    return x0, y0, x1 + 1, y1 + 1


def build_rooms(only=None):
    out = {}
    for rid, fn, seed in ROOMS:
        if only and rid not in only:
            continue
        done = render(fn, seed, False)
        sk = sketch_from(done, seed)
        for y in range(done.h):
            for x in range(done.w):
                if done.l[y][x] == 'smoke' and sk[y][x]:
                    sk[y][x] = None
        outline_cv(done)
        f1 = flicker_frame(done, seed)
        f0 = [row[:] for row in done.c]
        if done.bees:
            for (x, y) in done.bees[0]:
                if 0 <= x < done.w and 0 <= y < done.h and f0[y][x] is None:
                    f0[y][x] = 'y2'
            for (x, y) in done.bees[1]:
                if 0 <= x < done.w and 0 <= y < done.h and f1[y][x] is None:
                    f1[y][x] = 'y2'
        ruin = render(fn, seed, True)
        outline_cv(ruin)
        x0, y0, x1, y1 = bbox([f0, f1, ruin.c, sk])
        crop = lambda g: [row[x0:x1] for row in g[y0:y1]]
        f0c, f1c, rc, skc = crop(f0), crop(f1), crop(ruin.c), crop(sk)
        w, h = x1 - x0, y1 - y0
        img0 = grid_to_image(f0c); img1 = grid_to_image(f1c)
        full = new(w * 2, h); full.alpha_composite(img0, (0, 0)); full.alpha_composite(img1, (w, 0))
        lx, gy = PLACE[rid]
        pos = [lx, gy - (BY - y0)]
        if pos[1] + h > 150:  # konturen/trappstenen under markkanten får inte gå utanför klosterytan
            pos[1] = 150 - h
        out[rid] = {'w': w, 'h': h, 'done': full, 'f0': img0, 'f1': img1, 'ruin': grid_to_image(rc),
                    'sketch': grid_to_image(skc), 'pos': pos}
    return out
