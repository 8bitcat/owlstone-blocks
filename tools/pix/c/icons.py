# -*- coding: utf-8 -*-
"""C2: ikoner 16 × 16 med kontur. Material skuggas automatiskt (lib.matgrid), konturen läggs runt allt."""
from lib import *  # noqa

ICONS = {}


def G(rows):
    """Fyll ut till 16 rader × 16 kolumner."""
    rows = [r.ljust(16, '.')[:16] for r in rows]
    while len(rows) < 16:
        rows.append('.' * 16)
    return rows


def add(name, rows, **kw):
    im = matgrid(G(rows), **kw)
    ICONS[name] = im
    return im


def procedural(name, fn, extra=None, outline_c='ink'):
    """fn(x, y) -> materialtecken eller '.'"""
    rows = [''.join(fn(x, y) for x in range(16)) for y in range(16)]
    return add(name, rows, extra=extra, outline_c=outline_c)


def r_of(x, y, cx=7.5, cy=7.5):
    return math.hypot(x + 0.5 - cx - 0.5 + 0.5, y + 0.5 - cy - 0.5 + 0.5)


def build():
    # ---------------------------------------------------------------- spel-ikoner
    add('chisel', [
        "................",
        "............ww..",
        "...........wwww.",
        "..........wwwww.",
        ".........wwwww..",
        "........wwwww...",
        ".......gwwww....",
        "......gggww.....",
        ".....iiigg......",
        "....iiiii.......",
        "...iiiiii.......",
        "..iiiiii........",
        ".iiiiii.........",
        ".iiiii..........",
        "..iii...........",
    ])
    add('swap', [
        "................",
        ".sssss..........",
        ".sssss.ggggg....",
        ".sssss.....g....",
        ".sssss.....g....",
        ".sssss...ggggg..",
        "..........ggg...",
        "...g.......g....",
        "..ggg...........",
        ".ggggg...sssss..",
        "...g.....sssss..",
        "...g.....sssss..",
        "...ggggg.sssss..",
        ".........sssss..",
    ])
    add('mortar', [
        "................",
        "............ww..",
        "...........ww...",
        "..........ii....",
        "....ppppp.i.....",
        "...pppppiii.....",
        "..ppppppppppp...",
        ".iiiiiiiiiiiii..",
        "..wwwwwwwwwww...",
        "..wwwwwwwwwww...",
        "..iiiiiiiiiii...",
        "...wwwwwwwww....",
        "...wwwwwwwww....",
        "...iiiiiiiii....",
    ])
    star = [
        "................",
        ".......gg.......",
        ".......gg.......",
        "......gggg......",
        "......gggg......",
        ".gggggggggggggg.",
        "..gggggggggggg..",
        "...gggggggggg...",
        "....gggggggg....",
        "....gggggggg....",
        "...gggggggggg...",
        "...gggg..gggg...",
        "..ggg......ggg..",
        "..gg........gg..",
    ]
    add('star', star, extra=lambda im: (px(im, 7, 2, 'white'), px(im, 6, 4, 'y1')))
    add('star_empty', [r.replace('g', 'S') for r in star])
    add('lock', [
        "................",
        "................",
        ".....iiiiii.....",
        "....iiiiiiii....",
        "....ii....ii....",
        "....ii....ii....",
        "....ii....ii....",
        "..gggggggggggg..",
        "..gggggggggggg..",
        "..gggggKKggggg..",
        "..gggggKKggggg..",
        "..ggggggKggggg..",
        "..ggggggKggggg..",
        "..gggggggggggg..",
    ])

    add('gear', [
        "................",
        "......iiii......",
        "..ii..iiii..ii..",
        "..iiiiiiiiiiii..",
        "...iiiiiiiiii...",
        "...iiiiiiiiii...",
        ".iiiiii..iiiiii.",
        ".iiiii....iiiii.",
        ".iiiii....iiiii.",
        ".iiiiii..iiiiii.",
        "...iiiiiiiiii...",
        "...iiiiiiiiii...",
        "..iiiiiiiiiiii..",
        "..ii..iiii..ii..",
        "......iiii......",
    ])
    add('close', [
        "................",
        "................",
        "..pp.......pp...",
        "..ppp.....ppp...",
        "...ppp...ppp....",
        "....ppp.ppp.....",
        ".....ppppp......",
        "......ppp.......",
        ".....ppppp......",
        "....ppp.ppp.....",
        "...ppp...ppp....",
        "..ppp.....ppp...",
        "..pp.......pp...",
    ])
    add('cross', [
        "................",
        "................",
        "..rr.......rr...",
        "..rrr.....rrr...",
        "...rrr...rrr....",
        "....rrr.rrr.....",
        ".....rrrrr......",
        "......rrr.......",
        ".....rrrrr......",
        "....rrr.rrr.....",
        "...rrr...rrr....",
        "..rrr.....rrr...",
        "..rr.......rr...",
    ])
    add('check', [
        "................",
        "................",
        "................",
        "............mm..",
        "...........mmm..",
        "..........mmm...",
        ".........mmm....",
        "..mm....mmm.....",
        "..mmm..mmm......",
        "...mmmmmm.......",
        "....mmmm........",
        ".....mm.........",
    ])
    add('back', [
        "................",
        "................",
        ".....g..........",
        "....gg..........",
        "...gggggggggg...",
        "..ggggggggggggg.",
        "...gg.......ggg.",
        "....g........gg.",
        ".............gg.",
        ".............gg.",
        "............ggg.",
        "....gggggggggg..",
        "....ggggggggg...",
    ])
    tri = []
    widths = [2, 4, 6, 8, 10, 11, 11, 10, 8, 6, 4, 2]
    tri.append('.' * 16); tri.append('.' * 16)
    for wdt in widths:
        tri.append('...' + 'g' * wdt)
    add('play', tri)
    add('pause', ["................", "................"] + ["...gggg..gggg..."] * 12)
    add('calendar', [
        "................",
        "...ii....ii.....",
        ".rrrrrrrrrrrrr..",
        ".rrrrrrrrrrrrr..",
        ".rrrrrrrrrrrrr..",
        ".ppppppppppppp..",
        ".ppppppppppppp..",
        ".pCCpCCpCCpCCp..",
        ".pCCpCCpCCpCCp..",
        ".ppppppppppppp..",
        ".pCCpCCpRRpCCp..",
        ".pCCpCCpRRpCCp..",
        ".ppppppppppppp..",
        ".ppppppppppppp..",
    ], extra=lambda im: [px(im, x, 1, 'i1') for x in (3, 9)])
    flame = {'4': 'l4', '3': 'l3', '2': 'l2', '1': 'l1', '5': 'r2'}
    add('streak', [
        "................",
        "........5.......",
        ".......45.......",
        ".......434......",
        "......4334......",
        "......43334.....",
        ".....433334.....",
        ".....4332334....",
        "....443222344...",
        "....432212234...",
        "....432111234...",
        "....432111234...",
        ".....4321234....",
        "......43334.....",
        ".......444......",
    ], fix=flame)
    add('gift', [
        "................",
        "...ggg....ggg...",
        "..g...g..g...g..",
        "..g....gg....g..",
        "...gggggggggg...",
        ".rrrrrrggrrrrrr.",
        ".rrrrrrggrrrrrr.",
        ".TTTTTTggTTTTTT.",
        "..rrrrrggrrrrr..",
        "..rrrrrggrrrrr..",
        "..rrrrrggrrrrr..",
        "..rrrrrggrrrrr..",
        "..rrrrrggrrrrr..",
        "..rrrrrggrrrrr..",
    ])
    add('friends', [
        "................",
        "..o....o........",
        "..oo..oo........",
        "..oooooo.o....o.",
        "..ouuuuo.oo..oo.",
        "..uXXuXX.oooooo.",
        "..uXKuXK.ouuuuo.",
        "..ouuYuo.uXXuXX.",
        "..ooovoo.uKXuKX.",
        "...ooooo.ouuYuo.",
        "...oooooooovvoo.",
        "...........vvvv.",
        "..........oooo..",
    ], fix={'X': 'white', 'v': 'o2'})
    add('share', [
        "................",
        ".......gg.......",
        "......gggg......",
        ".....gggggg.....",
        "....gggggggg....",
        ".......gg.......",
        ".......gg.......",
        "..ss...gg...ss..",
        "..ss...gg...ss..",
        "..ss........ss..",
        "..ss........ss..",
        "..ssssssssssss..",
        "..ssssssssssss..",
    ])
    add('shop', [
        "................",
        "....wwwwwwww....",
        ".RRppRRppRRppRR.",
        ".RRppRRppRRppRR.",
        ".RRppRRppRRppRR.",
        ".TTCCTTCCTTCCTT.",
        "..w..........w..",
        "..w..........w..",
        "..w..gg..mm..w..",
        "..wwwwwwwwwwww..",
        "..wwwwwwwwwwww..",
        "..wwwwwwwwwwww..",
        "..ww........ww..",
        "..ww........ww..",
    ], fix={'p': 'c1'})
    add('book', [
        "................",
        "...rrrrrrrrrr...",
        "..Urrrrrrrrrrp..",
        "..Urrggggggrrp..",
        "..Urrg....grrp..",
        "..Urrg....grrp..",
        "..Urrggggggrrp..",
        "..Urrrrrrrrrrp..",
        "..Urrrrrrrrrgg..",
        "..Urrrrrrrrrgg..",
        "..Urrrrrrrrrrp..",
        "..Urrrrrrrrrrp..",
        "..Uppppppppppp..",
        "...UUUUUUUUUU...",
    ], fix={'U': 'r4', 'p': 'c2'},
        extra=lambda im: [px(im, x, 4 + k, 'r3') for k in range(2) for x in range(6, 10)])
    add('music', [
        "................",
        "......ggggggggg.",
        "......ggggggggg.",
        "......g.......g.",
        "......g.......g.",
        "......g.......g.",
        "......g.......g.",
        "......g.......g.",
        "...gggg....gggg.",
        "..ggggg...ggggg.",
        "..ggggg...ggggg.",
        "...ggg.....ggg..",
    ])
    add('sound', [
        "................",
        "................",
        ".......i........",
        "......ii....g...",
        ".....iii.....g..",
        ".iiiiiii.g....g.",
        ".iiiiiii..g...g.",
        ".iiiiiii..g...g.",
        ".iiiiiii..g...g.",
        ".iiiiiii..g...g.",
        ".iiiiiii.g....g.",
        ".....iii.....g..",
        "......ii....g...",
        ".......i........",
    ])
    add('bell', [
        "................",
        ".......GG.......",
        "......GGGG......",
        ".....GGGGGG.....",
        ".....GGGGGG.....",
        "....GGGGGGGG....",
        "....GGGGGGGG....",
        "....GGGGGGGG....",
        "...GGGGGGGGGG...",
        "..GGGGGGGGGGGG..",
        ".GGGGGGGGGGGGGG.",
        ".GGGGGGGGGGGGGG.",
        "......GGGG......",
        ".......GG.......",
    ], extra=lambda im: [px(im, 6, 3, 'y1'), px(im, 5, 5, 'y1'), px(im, 5, 6, 'y1'), px(im, 4, 8, 'y1')])
    add('globe', [
        "................",
        ".....bbbbbb.....",
        "...bbbmmbbbbb...",
        "..bbmmmmmbbbbb..",
        "..bmmmmmbbbmmb..",
        ".bbmmmmbbbmmmbb.",
        ".bbbmmmbbbmmmmb.",
        ".bbbbmmbbbbmmbb.",
        ".bbbbbmmbbbbbbb.",
        ".bbbbbmmmbbbbbb.",
        ".bbbbbmmmmbbmbb.",
        "..bbbbbmmmbbmb..",
        "..bbbbbbmbbbbb..",
        "...bbbbbbbbbb...",
        ".....bbbbbb.....",
    ])

    def restore(x, y):
        dx = x + 0.5 - 8; dy = y + 0.5 - 8.5
        r = math.hypot(dx, dy)
        a = math.degrees(math.atan2(-dy, dx)) % 360
        if 3.7 <= r <= 5.9 and not (100 < a < 185):
            return 'g'
        if (y, x) in {(8, 1), (8, 2), (8, 3), (8, 4), (8, 5), (7, 2), (7, 3), (7, 4), (6, 3), (9, 2), (9, 3), (9, 4)}:
            return 'g'
        return '.'
    procedural('restore', restore)

    def clock(x, y):
        dx = x + 0.5 - 8; dy = y + 0.5 - 8
        r = math.hypot(dx, dy)
        if r <= 5.2:
            return 'p'
        if r <= 7.0:
            return 'g'
        return '.'
    procedural('clock', clock, extra=lambda im: (
        [px(im, 7, y, 'ink') for y in range(4, 8)] + [px(im, x, 7, 'ink') for x in range(8, 11)] +
        [px(im, 7, 7, 'r3')] + [px(im, x, y, 'c4') for (x, y) in [(7, 3), (12, 7), (7, 12), (3, 7)]]))
    add('trophy', [
        "................",
        "...gggggggggg...",
        ".gggggggggggggg.",
        ".g.gggggggggg.g.",
        ".g.gggggggggg.g.",
        "..g.gggggggg.g..",
        "...gggggggggg...",
        ".....gggggg.....",
        "......gggg......",
        ".......gg.......",
        ".......gg.......",
        ".....gggggg.....",
        "....ssssssss....",
        "....ssssssss....",
    ], extra=lambda im: [px(im, 5, 3, 'white'), px(im, 5, 4, 'y1')])
    add('crown', [
        "................",
        "................",
        ".a.....aa.....a.",
        ".g.....gg.....g.",
        ".gg....gg....gg.",
        ".ggg..gggg..ggg.",
        ".gggggggggggggg.",
        ".gggggggggggggg.",
        ".ggggRggggRgggg.",
        ".gggggggggggggg.",
        ".yyyyyyyyyyyyyy.",
        ".yyyyyyyyyyyyyy.",
    ], fix={'a': 'y1', 'y': 'y4'}, extra=lambda im: [px(im, 7, 8, 'r2'), px(im, 8, 8, 'r3')])
    ice = ['.' * 16] + [".bbbbbbbbbbbbbb."] * 14
    ice[1] = "..bbbbbbbbbbbb.."
    ice[14] = "..bbbbbbbbbbbb.."
    flake = ["X...X...X",
             ".X..X..X.",
             "..X.X.X..",
             "...XXX...",
             "XXXXXXXXX",
             "...XXX...",
             "..X.X.X..",
             ".X..X..X.",
             "X...X...X"]
    def fl(im):
        for j, r in enumerate(flake):
            for i, c in enumerate(r):
                if c == 'X':
                    px(im, 3 + i, 3 + j, 'white')
        px(im, 2, 2, 'white'); px(im, 3, 2, 'w1')
    add('snow', ice, extra=fl)
    add('mail', [
        "................",
        "................",
        "................",
        ".pppppppppppppp.",
        ".pCppppppppppCp.",
        ".ppCppppppppCpp.",
        ".pppCppppppCppp.",
        ".ppppCppppCpppp.",
        ".pppppCRRCppppp.",
        ".ppppppRRRRpppp.",
        ".pppppppRRppppp.",
        ".pppppppppppppp.",
        ".pppppppppppppp.",
    ])
    add('plus', [
        "................",
        "................",
        "......gggg......",
        "......gggg......",
        "......gggg......",
        "......gggg......",
        "..gggggggggggg..",
        "..gggggggggggg..",
        "..gggggggggggg..",
        "..gggggggggggg..",
        "......gggg......",
        "......gggg......",
        "......gggg......",
        "......gggg......",
    ])
    add('home', [
        "................",
        ".......rr.......",
        "......rrrr......",
        ".....rrrrrr.....",
        "....rrrrrrrr....",
        "...rrrrrrrrrr...",
        "..rrrrrrrrrrrr..",
        ".rrrrrrrrrrrrrr.",
        "..ssssssssssss..",
        "..s22ssssssss...",
        "..s22sssswwss...",
        "..ssssssswwss...",
        "..ssssssswwss...",
        "..ssssssswwss...",
    ], fix={'2': 'l2'})

    def info(x, y):
        dx = x + 0.5 - 8; dy = y + 0.5 - 8
        return 'b' if math.hypot(dx, dy) <= 6.8 else '.'
    procedural('info', info, extra=lambda im: (
        [px(im, x, y, 'white') for x in (7, 8) for y in (4,)] +
        [px(im, x, y, 'white') for x in (7, 8) for y in range(6, 12)] + [px(im, 6, 6, 'white'), px(im, 6, 11, 'white'),
                                                                        px(im, 9, 11, 'white')]))

    def more(im):
        cards = [(8, 1, 'mv'), (5, 3, 'y3'), (1, 5, 'r2')]
        for (x0, y0, sym) in cards:
            for y in range(y0, y0 + 10):
                for x in range(x0, x0 + 7):
                    edge = x in (x0, x0 + 6) or y in (y0, y0 + 9)
                    corner = (x in (x0, x0 + 6)) and (y in (y0, y0 + 9))
                    if corner:
                        px(im, x, y, CLEAR) if False else px(im, x, y, 'ink')
                    elif edge:
                        px(im, x, y, 'ink')
                    else:
                        c = 'c1' if (y == y0 + 1 or x == x0 + 1) else 'c2'
                        if x == x0 + 5 or y == y0 + 8:
                            c = 'c4'
                        px(im, x, y, c)
            cx, cy = x0 + 3, y0 + 4
            for (dx, dy) in [(0, -1), (-1, 0), (0, 0), (1, 0), (0, 1)]:
                px(im, cx + dx, cy + dy, sym)
        for (x0, y0) in [(1, 5), (5, 3), (8, 1)]:
            for (x, y) in [(x0, y0), (x0 + 6, y0), (x0, y0 + 9), (x0 + 6, y0 + 9)]:
                pass
    m = new(16, 16)
    more(m)
    ICONS['more'] = m
    add('abbey', [
        "................",
        "..gg............",
        "..ss............",
        ".ssss...........",
        ".ssss....rr.....",
        ".ssss...rrrr....",
        ".s22s..rrrrrr...",
        ".s22s.rrrrrrrr..",
        ".ssssrrrrrrrrrr.",
        ".ssssssssssssss.",
        ".sssss2ssss2sss.",
        ".sssss2sswwsss2.",
        ".sssssssswwssss.",
        ".sssssssswwssss.",
    ], fix={'2': 'l2'})
    add('owl', [
        "................",
        "..oo........oo..",
        "..ooo......ooo..",
        "..oooooooooooo..",
        ".oouuuuoouuuuoo.",
        ".ouXXXXuuXXXXuo.",
        ".ouXKKXuuXKKXuo.",
        ".ouXKKXuuXKKXuo.",
        ".ouuXXuYYuXXuuo.",
        ".oouuuuYYuuuuoo.",
        "..oouuuuuuuuoo..",
        "..ooovvvvvvooo..",
        "...oovvvvvvoo...",
        "....oooooooo....",
    ], fix={'X': 'white', 'v': 'o2'}, extra=lambda im: [px(im, 4, 6, 'white'), px(im, 10, 6, 'white')])
    add('scroll', [
        "................",
        "..PPPPPPPPPPPP..",
        ".PPPPPPPPPPPPPP.",
        "..PPPPPPPPPPPP..",
        "...pppppppppp...",
        "...pCCCCCCCCp...",
        "...pppppppppp...",
        "...pCCCCCCppp...",
        "...pppppppppp...",
        "...pCCCCCCCCp...",
        "...pppppppppp...",
        "..PPPPPPPPPPPP..",
        ".PPPPPPPPPPPPPP.",
        "..PPPPPPPPPPPP..",
    ], extra=lambda im: [px(im, 11, 9, 'r2'), px(im, 11, 10, 'r3'), px(im, 10, 10, 'r2')])
    add('key', [
        "................",
        "................",
        "................",
        "................",
        "..gggg..........",
        ".gggggg.........",
        ".gg..gggggggggg.",
        ".gg..gggggggggg.",
        ".gggggg...g.gg..",
        "..gggg....g.gg..",
    ])
    arrow_r = [
        "................",
        "................",
        "........g.......",
        "........gg......",
        "........ggg.....",
        "........gggg....",
        "..gggggggggggg..",
        "..ggggggggggggg.",
        "..ggggggggggggg.",
        "..gggggggggggg..",
        "........gggg....",
        "........ggg.....",
        "........gg......",
        "........g.......",
    ]
    add('arrow_r', arrow_r)
    add('arrow_l', [r[::-1] for r in arrow_r])
    add('arrow_d', [''.join(r[x] for r in arrow_r) for x in range(len(arrow_r[0]))])   # nedåtpil = högerpilen transponerad (spelet: pilen mot hyllan i genomgången)
    add('chest', [
        "................",
        "................",
        "...wwwwwwwwww...",
        "..wiwwwwwwwwiw..",
        ".wwiwwwwwwwwiww.",
        ".iiiiiiggiiiiii.",
        ".wwiwwwggwwwiww.",
        ".wwiwwwwwwwwiww.",
        ".wwiwwwwwwwwiww.",
        ".wwiwwwwwwwwiww.",
        ".wwiwwwwwwwwiww.",
        ".iiiiiiiiiiiiii.",
    ], extra=lambda im: px(im, 7, 6, 'ink'))
    g = [['.'] * 16 for _ in range(16)]

    def ln(x0, y0, x1, y1, ch, th=2):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for k in range(n + 1):
            x = round(x0 + (x1 - x0) * k / n); y = round(y0 + (y1 - y0) * k / n)
            for t in range(th):
                if 0 <= x + t < 16:
                    g[y][x + t] = ch
    ln(6, 6, 12, 12, 'w')          # mejselns skaft
    ln(4, 4, 5, 5, 'g')            # holk
    ln(1, 1, 3, 3, 'i')            # mejselns blad
    ln(9, 6, 2, 13, 'w')           # hammarskaft
    ln(8, 2, 12, 6, 'i', 3)        # hammarhuvud
    ln(9, 1, 13, 5, 'i', 2)
    add('tools', [''.join(r) for r in g])
    add('x2', [
        "................",
        "...g......g.....",
        "..ggg....ggg....",
        ".ggggg..ggggg...",
        "...g......g.....",
        "...g......g.....",
        ".....pppppp.....",
        "...pppppppppp...",
        "..iiiiiiiiiiii..",
        "...wwwwwwwwww...",
        "...iiiiiiiiii...",
        "....wwwwwwww....",
        "....wwwwwwww....",
        "....iiiiiiii....",
    ])

    def coin(x, y):
        dx = x + 0.5 - 8; dy = y + 0.5 - 8
        return 'g' if math.hypot(dx, dy) <= 6.35 else '.'
    def coin_x(im):
        for y in range(16):
            for x in range(16):
                dx = x + 0.5 - 8; dy = y + 0.5 - 8
                r = math.hypot(dx, dy)
                if 4.4 < r <= 5.3:
                    px(im, x, y, 'y3' if (dx + dy) < 0 else 'y1')
        # präglat uggleansikte: två ögon och en näbb
        for (x, y, c) in [(6, 6, 'y4'), (6, 7, 'y4'), (9, 6, 'y4'), (9, 7, 'y4'), (7, 9, 'y4'), (8, 9, 'y4'),
                          (8, 10, 'y4'), (7, 10, 'y3'), (5, 5, 'y3'), (10, 5, 'y3')]:
            px(im, x, y, c)
        px(im, 4, 3, 'white')
    procedural('coin', coin, extra=coin_x)
    add('shelf4', [
        "................",
        ".ssssss.ssssss..",
        ".ssssss.ssssss..",
        ".ssssss.ssssss..",
        ".ssssss.ssssss..",
        ".ssssss.ssssss..",
        ".ssssss.ssssss..",
        "................",
        ".ssssss.gggggg..",
        ".ssssss.gggggg..",
        ".ssssss.gggggg..",
        ".ssssss.gggggg..",
        ".ssssss.gggggg..",
        ".ssssss.gggggg..",
    ], extra=lambda im: [px(im, x, y, 'inkwarm') for (x, y) in
                         [(10, 9), (11, 9), (10, 10), (11, 10), (9, 10), (12, 10), (10, 11), (11, 11)]] and
        [px(im, x, y, 'y5') for (x, y) in [(10, 9), (10, 10), (10, 11), (10, 12), (9, 10), (11, 10), (12, 10),
                                           (9, 11), (11, 11), (12, 11), (11, 9), (11, 12)]])
    add('trowel', [
        "................",
        "............ww..",
        "...........www..",
        "..........www...",
        ".........ww.....",
        "........i.......",
        ".....iiiii......",
        "....iiiiii......",
        "...iiiiiii......",
        "..iiiiiii.......",
        ".iiiiiii........",
        ".iiiii..........",
        ".iii............",
        ".i..............",
    ])
    add('candle', [
        "................",
        ".......3........",
        "......323.......",
        "......313.......",
        ".......K........",
        "......pppp......",
        "......pppp......",
        "......pppp......",
        "......pppp......",
        "......pppp......",
        "......pppp......",
        "...gggggggggg...",
        "..gggggggggggg..",
        "....gggggggg....",
    ], fix={'3': 'l3', '2': 'l2', '1': 'l1'}, extra=lambda im: px(im, 9, 6, 'c3'))
    add('heart', [
        "................",
        "................",
        "...rrr...rrr....",
        "..rrrrr.rrrrr...",
        ".rrrrrrrrrrrrr..",
        ".rrrrrrrrrrrrr..",
        ".rrrrrrrrrrrrr..",
        "..rrrrrrrrrrr...",
        "...rrrrrrrrr....",
        "....rrrrrrr.....",
        ".....rrrrr......",
        "......rrr.......",
        ".......r........",
    ], extra=lambda im: [px(im, 3, 4, 'white'), px(im, 4, 3, 'r1')])
    return ICONS
