# -*- coding: utf-8 -*-
"""Grafiker L: stenarna i 24 px (ramen) och 12 px (hyllan), apprapporten 19 dec (u1).

Samma pixelstorlek som allt annat (1 spelpixel), bara fler pixlar per sten: ramen fyller bredden och rutorna blir
ca 40 pt. Stenarna ritas om i storleken N, inget skalas: kanterna har samma 1 px-fas som 16 px-stenarna, och
mejselmärken, porer, ådror och skikt läggs ut över den större ytan som hela 1 px-linjer.
Ger stone_<sort>_l / _m, stone_gold_l / _m, stone_ice_l / _m, cell_l och slot_glow_l i manifest-l.json.

    python tools/pix/l/build.py
"""
import os, sys, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
PIX = os.path.join(HERE, '..')
sys.path.insert(0, os.path.join(PIX, 'b'))
sys.path.insert(0, PIX)
from pixlib import *          # noqa  (b/pixlib → common)
import stones as S16          # b/stones.py: RAMPS, GOLD_RING, MOSS-färger


def _mod(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


sys.path.insert(0, os.path.join(PIX, 'a'))
sys.modules.pop('lib', None)
BOARD = _mod(os.path.join(PIX, 'a', 'board.py'), 'board_a')
sys.path.pop(0)
ICE = ['white', 'st1', 'w1', mix('w1', 'w2', 0.5), 'w2', 'w3']
OUT = S16.OUT


# ---------------------------------------------------------------- hjälp: koordinater från 16-rutnätet till N
def m(v, N):
    """Lägg en punkt från 16 px-stenen på N px-stenen. Kantnära punkter (fasen, mossan i hörnen) följer kanten."""
    if v <= 2:
        return v
    if v >= 13:
        return N - 16 + v
    return int(round(3 + (v - 3) * (N - 7) / 9.0))   # 3..12 → 3..N-4


def mp(p, N):
    return (m(p[0], N), m(p[1], N))


def path(im, pts, c, N):
    """En sammanhängande 1 px-linje genom punkterna (efter flytten till N)."""
    q = [mp(p, N) for p in pts]
    for a, b in zip(q, q[1:]):
        line(im, a[0], a[1], b[0], b[1], c)
    if len(q) == 1:
        px(im, q[0][0], q[0][1], c)
    return q


def bevel(N):
    rows = ['.' + 'O' * (N - 2) + '.', 'O' + 'H' * (N - 3) + 'LO', 'OH' + 'L' * (N - 4) + 'DO']
    rows += ['OHL' + 'F' * (N - 5) + 'DO'] * (N - 6)
    rows += ['OLF' + 'D' * (N - 5) + 'EO', 'OLD' + 'E' * (N - 4) + 'O', '.' + 'O' * (N - 2) + '.']
    return rows


def base(r, N):
    im = new(N, N)
    for y, row in enumerate(bevel(N)):
        for x, ch in enumerate(row):
            if ch != '.':
                px(im, x, y, OUT if ch == 'O' else r[ch])
    return im


def chisel(im, r, x, y, n, N):
    x, y = m(x, N), m(y, N)
    n = max(2, int(round(n * (N + 4) / 20.0)))
    for i in range(n):
        px(im, x + i, y + i, r['D'])
    px(im, x + n, y + n - 1, r['L'])


def moss_small(im, N):
    for (x, y, c) in [(1, 12, 'g3'), (1, 13, 'g4'), (2, 13, 'g3'), (2, 14, 'g5')]:
        px(im, m(x, N), m(y, N), c)
    if N >= 20:
        px(im, 1, N - 5, 'g3'); px(im, 3, N - 2, 'g4')


# ---------------------------------------------------------------- de fem sorterna
def granit(r, v, N):
    im = base(r, N)
    marks = [((4, 4), (9, 7), (6, 9)), ((5, 4), (10, 5), (5, 9)), ((4, 5), (9, 4), (8, 9)), ((5, 5), (10, 7), (4, 9))][v]
    for (x, y) in marks:
        chisel(im, r, x, y, 3 if (x + y) % 2 else 2, N)
    grains = [((11, 11), (7, 3), (3, 7)), ((3, 11), (11, 9), (8, 3)), ((11, 10), (6, 6), (3, 3)), ((12, 11), (8, 6), (3, 4))][v]
    if N >= 20:
        grains = grains + [((6, 12), (12, 4), (9, 11)), ((7, 7), (12, 12), (4, 6)), ((9, 12), (12, 5), (7, 4)), ((10, 3), (6, 12), (12, 8))][v]
    for (x, y) in grains:
        px(im, m(x, N), m(y, N), r['L'] if (x + y) % 2 else r['D'])
    moss_small(im, N)
    return im


def sandsten(r, v, N):
    im = base(r, N)
    pores = [[(5, 5), (10, 4), (8, 8), (4, 10), (11, 11), (7, 12)], [(4, 4), (9, 6), (6, 9), (11, 9), (8, 12)],
             [(6, 4), (11, 5), (4, 8), (9, 10), (6, 12)], [(5, 6), (10, 4), (8, 9), (4, 11), (11, 12)]][v]
    if N >= 20:
        pores = pores + [[(9, 11), (6, 7)], [(5, 6), (10, 11), (12, 4)], [(8, 6), (11, 11)], [(6, 8), (12, 7), (7, 4)]][v]
    for (x, y) in pores:
        X, Y = m(x, N), m(y, N)
        if Y + 1 < N - 3:
            px(im, X, Y, r['D']); px(im, X, Y + 1, r['L'])
    yy = m([7, 8, 6, 7][v], N)
    for x in range(3, N - 3):
        if (x + v) % 5 and getpx(im, x, yy) == col(r['F']):
            px(im, x, yy, mix(r['F'], r['D'], 0.45))
    chisel(im, r, [9, 4, 8, 4][v], [9, 4, 9, 4][v], 2, N)
    return im


def marmor(r, v, N):
    im = base(r, N)
    vein = mix('mv', r['D'], 0.25)
    paths = [[(3, 5), (6, 7), (8, 8), (10, 10), (12, 11)], [(12, 4), (10, 5), (8, 7), (5, 9), (3, 10)],
             [(3, 8), (5, 7), (7, 6), (9, 7), (12, 9)], [(4, 3), (5, 5), (7, 7), (8, 9), (10, 11), (10, 12)]][v]
    q = path(im, paths, vein, N)
    br = [[(8, 8), (8, 9), (7, 10)], [(8, 7), (9, 8), (10, 8)], [(7, 6), (7, 5), (6, 4)], [(7, 8), (8, 8), (9, 8)]][v]
    path(im, br[1:], mix(vein, r['F'], 0.45), N)
    px(im, m(4, N), m(4, N), r['H'])
    if N >= 20:
        px(im, m(4, N) + 1, m(4, N), r['H']); px(im, m(4, N), m(4, N) + 1, r['L'])
    return im


def skiffer(r, v, N):
    im = base(r, N)
    layers = [[(5, 3, 9), (9, 6, 12), (12, 3, 7)], [(4, 6, 12), (7, 3, 7), (11, 7, 12)],
              [(6, 3, 10), (10, 5, 12), (12, 9, 12)], [(4, 3, 6), (7, 6, 12), (11, 3, 9)]][v]
    for (y, x0, x1) in layers:
        Y = m(y, N)
        if Y >= N - 3:
            Y = N - 4
        for x in range(m(x0, N), m(x1, N) + 1):
            px(im, x, Y, r['D'])
            if getpx(im, x, Y + 1) == col(r['F']):
                px(im, x, Y + 1, r['L'])
    return im


def mossgranit(r, v, N):
    im = base(r, N)
    chisel(im, r, [8, 9, 7, 8][v], [9, 10, 9, 8][v], 3, N)
    top = [[4, 4, 4, 3, 3, 3, 4, 4, 3, 3, 2, 2, 2, 2], [3, 4, 4, 4, 3, 3, 3, 3, 4, 4, 3, 2, 2, 2],
           [4, 4, 3, 3, 3, 4, 4, 3, 3, 3, 3, 2, 2, 1], [3, 3, 4, 4, 4, 3, 3, 3, 3, 4, 3, 3, 2, 2]][v]
    deep = 1 if N >= 20 else 0
    for i in range(N - 2):
        d = top[min(13, int(round(i * 13 / max(1, N - 3))))] + (deep if 3 < i < N - 7 else 0)
        d = max(1, min(d, (N - 4) // 3))
        x = 1 + i
        for y in range(1, d + 1):
            c = 'g4' if y == d else ('g2' if x < (N * 11) // 16 else 'g3') if y == 1 else 'g3'
            px(im, x, y, c)
        px(im, x, d + 1, r['D'])
    for x in [(3, 4), (2, 3), (3, 4), (4, 5)][v]:
        px(im, m(x, N), 1, 'g1')
    left = [(2, 8), (2, 7), (2, 9), (2, 7)][v]
    ln = int(round(left[1] * (N - 4) / 12.0))
    for y in range(m(4, N), min(N - 4, m(4, N) + ln)):
        w = 2 if y < m(4, N) + ln // 2 else 1
        for x in range(1, 1 + w):
            px(im, x, y, 'g3' if x == 1 else 'g4')
        if w == 2:
            px(im, 1 + w, y, r['D'])
    for y in range(3, m([5, 5, 4, 6][v], N)):
        px(im, N - 2, y, 'g4')
    for (x, y, c) in [(1, 12, 'g3'), (1, 13, 'g3'), (2, 13, 'g4'), (1, 14, 'g4'), (2, 14, 'g5'), (3, 14, 'g5'),
                      (13, 14, 'g4'), (14, 14, 'g5'), (14, 13, 'g4')]:
        px(im, m(x, N), m(y, N), c)
    return im


DRAW = {'granit': granit, 'sandsten': sandsten, 'marmor': marmor, 'skiffer': skiffer, 'mossgranit': mossgranit}


# ---------------------------------------------------------------- guldstenen (Dagens pussel)
def gold(frame, N):
    r = S16.GOLD_RING
    im = base(r, N)
    vein = [(3, 5), (5, 6), (7, 8), (8, 8), (10, 10), (12, 11)]
    branch = [(8, 8), (10, 6), (12, 5)]
    twig = [(6, 7), (5, 9), (4, 11)]
    pts = []
    for p in (vein, branch, twig):
        q = [mp(a, N) for a in p]
        for a, b in zip(q, q[1:]):
            line(im, a[0], a[1], b[0], b[1], 'y3')
        pts += q
    # ljus översida och mörk undersida längs huvudådern och grenen
    for y in range(N):
        for x in range(N):
            if getpx(im, x, y) == col('y3'):
                if getpx(im, x, y - 1) == col(r['F']):
                    px(im, x, y - 1, mix('y2', r['F'], 0.45))
                if getpx(im, x, y + 1) == col(r['F']):
                    px(im, x, y + 1, 'y4')
    for (x, y) in [(10, 3), (4, 9), (11, 12), (7, 11)] + ([(5, 4), (12, 8)] if N >= 20 else []):
        px(im, m(x, N), m(y, N), 'y2')
    moss_small(im, N)
    cx, cy = mp([(5, 6), (10, 10)][frame], N)
    for (dx, dy) in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
        px(im, cx + dx, cy + dy, 'y1')
    if N >= 20:
        for (dx, dy) in [(0, -2), (-2, 0), (2, 0), (0, 2)]:
            px(im, cx + dx, cy + dy, mix('y1', r['F'], 0.5))
    px(im, cx, cy, 'white')
    return im


# ---------------------------------------------------------------- isstenen (Vinterpusslet)
def ice(frame, N):
    im = new(N, N)
    E = N - 1
    for y in range(N):
        for x in range(N):
            if x in (0, E) and y in (0, E):
                continue
            d = (x + y) / (2.0 * E)
            c = ICE[1] if d < 0.28 else ICE[2] if d < 0.55 else ICE[3] if d < 0.8 else ICE[4]
            if 0.5 < d < 0.6 and (x + y) % 2:
                c = ICE[2]
            px(im, x, y, c)
    hline(im, 1, N - 2, 1, 'white'); vline(im, 1, 1, N - 3, 'white')
    hline(im, 2, N - 2, N - 2, ICE[4]); vline(im, N - 2, 2, N - 2, ICE[4])
    q = [mp(p, N) for p in [(4, 11), (6, 10), (8, 8), (9, 6)]]
    for a, b in zip(q, q[1:]):
        line(im, a[0], a[1], b[0], b[1], ICE[4])
    a, b = mp((7, 11), N), mp((11, 9), N); line(im, a[0], a[1], b[0], b[1], ICE[4])
    for (x, y) in [(5, 11), (9, 7)]:
        X, Y = mp((x, y), N); px(im, X + 1, Y, ICE[2])
    for (x, y) in [(3, 3), (4, 3), (3, 4), (6, 3), (3, 6)]:
        px(im, m(x, N), m(y, N), 'white')
    X, Y = mp((11, 4), N); px(im, X, Y, 'white'); px(im, X + 1, Y, ICE[2]); px(im, X, Y + 1, ICE[2])
    sx, sy = mp((11, 11) if frame else (12, 3), N)
    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
        px(im, sx + dx, sy + dy, 'white')
    return im


# ---------------------------------------------------------------- rutan i ramen och skuggan där blocket hamnar
def cell(sort, seed, N):
    jl, jd, sh, bed, p1, p2 = BOARD.CELL[sort]
    im = new(N, N)
    p = im.load()
    E = N - 1
    for y in range(N):
        for x in range(N):
            if y == 0 or x == 0:
                k = jl
            elif y == E or x == E:
                k = jd
            elif y == 1 or x == 1:
                k = sh
            else:
                k = bed
                rr = BOARD.hn(seed, x, y)
                if rr < 0.07:
                    k = p1
                elif rr < 0.13:
                    k = p2
                if y == E - 1 or x == E - 1:
                    k = bed if rr < 0.5 else p1
            p[x, y] = col(k)
    if sort == 'mossgranit':
        for (x, y) in ((0, 3), (0, 4), (1, 4), (6, 0), (7, 0), (0, 11), (12, 0)):
            X, Y = m(x, N) if x else 0, m(y, N) if y else 0
            p[X, Y] = col('g4' if (x + y) % 2 else 'g3')
    return im


def slot_glow(N):
    im = new(N, N)
    p = im.load()
    c = col('y2'); E = N - 1
    for y in range(N):
        for x in range(N):
            d = min(x, y, E - x, E - y)
            a = 120 if d == 0 else 100 if d == 1 else 90
            if x in (0, E) and y in (0, E):
                a = 60
            p[x, y] = (c[0], c[1], c[2], a)
    return im


def main():
    sprites = {}
    prev = []
    for N, suf in ((24, '_l'), (12, '_m')):
        for s in S16.SORTS:
            fr = [DRAW[s](S16.RAMPS[s][v], v, N) for v in range(4)]
            sprites['stone_%s%s' % (s, suf)] = {'file': save(strip(fr), 'sprites/stone_%s%s.png' % (s, suf)), 'w': N, 'h': N, 'frames': 4}
            prev += fr
        g = [gold(0, N), gold(1, N)]
        sprites['stone_gold' + suf] = {'file': save(strip(g), 'sprites/stone_gold%s.png' % suf), 'w': N, 'h': N, 'frames': 2, 'fps': 2}
        ic = [ice(0, N), ice(1, N)]
        sprites['stone_ice' + suf] = {'file': save(strip(ic), 'sprites/stone_ice%s.png' % suf), 'w': N, 'h': N, 'frames': 2, 'fps': 2}
        prev += g + ic
    cells = [cell(srt, 40 + i, 24) for i, srt in enumerate(BOARD.SORTS)]
    sprites['cell_l'] = {'file': save(strip(cells), 'board/cell_l.png'), 'w': 24, 'h': 24, 'frames': 5}
    sprites['slot_glow_l'] = {'file': save(slot_glow(24), 'board/slot_glow_l.png'), 'w': 24, 'h': 24}
    write_manifest('l', {'sprites': sprites})
    preview('l_stenar', prev + cells, scale=4, cols=10, bg='#704b2d')
    print(len(sprites), 'bilder i manifest-l.json')


if __name__ == '__main__':
    main()
