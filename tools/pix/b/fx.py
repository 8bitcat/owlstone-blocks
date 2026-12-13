# -*- coding: utf-8 -*-
"""B2. Effekterna: damm, gnista, murbruk, fjäder, ljussken, klocka."""
from pixlib import *
import stones

R = stones.RAMPS['granit'][1]


# ---------- fx_dust: en sten som smulas sönder ----------
DUST1 = mix('c3', 'st2', 0.5)
DUST2 = mix('c4', 'st3', 0.5)


def chunk(im, x, y, w, hh, r=None):
    """Ett stenstycke: rundade hörn, ljus överkant/vänsterkant, mörk under/höger, kontur inkstone."""
    r = r or R
    for yy in range(hh):
        for xx in range(w):
            corner = (xx in (0, w - 1)) and (yy in (0, hh - 1))
            if corner:
                continue
            edge = xx in (0, w - 1) or yy in (0, hh - 1)
            if edge:
                c = 'inkstone'
            elif yy == 1 or xx == 1:
                c = r['H'] if not (yy == hh - 2 or xx == w - 2) else r['F']
            elif yy == hh - 2:
                c = r['E']
            elif xx == w - 2:
                c = r['D']
            else:
                c = r['F']
            px(im, x + xx, y + yy, c)


def pebble(im, x, y, kind):
    shapes = {'mid': [".HF.", "HFFD", ".DO."], 'sm': ["HF", "DO"], 'dot': ["D"], 'two': ["HD", ".O"]}
    grid(im, x, y, shapes[kind], {'O': 'inkstone', 'H': R['H'], 'F': R['F'], 'D': R['D']})


def puff(im, cx, cy, r, c, a=255, skip=None):
    for y in range(int(cy - r) - 1, int(cy + r) + 2):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            if in_ellipse(x, y, cx, cy, r, r * 0.8) and getpx(im, x, y)[3] == 0:
                if skip and skip(x, y):
                    continue
                px(im, x, y, alpha(c, a))


def fx_dust():
    st = stones.granit16(R, 1)
    fr = []
    # 1: sprickor
    f = st.copy()
    for (x, y) in [(7, 1), (7, 2), (8, 3), (8, 4), (7, 5), (7, 6), (7, 7), (8, 8), (8, 9), (7, 10), (7, 11), (6, 12), (6, 13), (6, 14)]:
        px(f, x, y, 'inkstone')
    for (x, y) in [(1, 8), (2, 7), (3, 7), (4, 8), (5, 8), (6, 8), (7, 8), (9, 8), (10, 9), (11, 9), (12, 8), (13, 8), (14, 8)]:
        px(f, x, y, 'inkstone')
    for (x, y) in [(10, 3), (3, 12)]:
        px(f, x, y, R['E'])
    fr.append(f)
    # 2: fyra stycken glider isär
    f = new(16, 16)
    chunk(f, 0, 0, 8, 8); chunk(f, 8, 1, 8, 7); chunk(f, 0, 9, 7, 7); chunk(f, 8, 9, 8, 7)
    fr.append(f)
    # 3: styckena faller och delar sig
    f = new(16, 16)
    chunk(f, 0, 3, 6, 6); chunk(f, 10, 4, 6, 5); chunk(f, 1, 10, 5, 5); chunk(f, 9, 10, 6, 6)
    pebble(f, 6, 1, 'sm'); pebble(f, 7, 12, 'mid')
    puff(f, 8, 8, 2.0, DUST1)
    fr.append(f)
    # 4: småsten och damm
    f = new(16, 16)
    for (x, y, k) in [(0, 11, 'mid'), (11, 11, 'mid'), (6, 13, 'mid'), (12, 6, 'sm'), (2, 6, 'sm'), (9, 14, 'two'), (15, 13, 'dot')]:
        pebble(f, x, y, k)
    for (cx, cy, r, c) in [(4, 9, 3.0, DUST2), (11, 9, 3.2, DUST2), (8, 6, 2.6, DUST1)]:
        puff(f, cx, cy, r, c)
    fr.append(f)
    # 5: stenarna har lagt sig, dammet växer
    f = new(16, 16)
    for (x, y, k) in [(1, 13, 'mid'), (11, 13, 'mid'), (7, 14, 'two'), (15, 15, 'dot'), (5, 15, 'dot')]:
        pebble(f, x, y, k)
    for (cx, cy, r, c) in [(3, 8, 3.6, DUST2), (13, 8, 3.4, DUST2), (8, 5, 3.4, DUST1), (8, 10, 2.6, DUST1)]:
        puff(f, cx, cy, r, c)
    fr.append(f)
    # 6: dammet skingras (halvgenomskinligt)
    f = new(16, 16)
    for (cx, cy, r, c, a) in [(3, 6, 4.0, DUST2, 80), (13, 6, 4.0, DUST2, 80), (8, 3, 3.6, DUST1, 100), (8, 9, 3.0, DUST1, 60)]:
        puff(f, cx, cy, r, c, a)
    fr.append(f)
    return fr


# ---------- fx_spark ----------
def fx_spark():
    fr = []
    specs = [
        # (armlängd, diagonaler, färger inifrån och ut)
        (1, 0, ['y1', 'y2']),
        (2, 1, ['white', 'y1', 'y2']),
        (4, 1, ['white', 'y1', 'y2', 'y3', 'y3']),
        (2, 0, ['y1', 'y2', 'y3']),
    ]
    for (arm, diag, cs) in specs:
        f = new(9, 9)
        for d in range(arm, 0, -1):
            c = cs[min(d, len(cs) - 1)]
            for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                px(f, 4 + dx * d, 4 + dy * d, c)
        if diag:
            for (dx, dy) in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
                px(f, 4 + dx, 4 + dy, 'y2' if arm > 2 else 'y3')
        px(f, 4, 4, cs[0])
        fr.append(f)
    return fr


# ---------- fx_mortar ----------
def fx_mortar():
    a = new(8, 8); b = new(8, 8)
    grid(a, 0, 0, [
        "..OOO...",
        ".OcCCOO.",
        "OcCCCCcO",
        "OCCCCCdO",
        "OCCCCddO",
        ".OddddO.",
        "..OOOO..",
        "........",
    ], {'O': 'c6', 'c': 'c2', 'C': 'c3', 'd': 'c4'})
    grid(b, 0, 0, [
        "........",
        "..OOOO..",
        ".OcCCCO.",
        "OcCCCCdO",
        "OCCCCCdO",
        "OdCCddO.",
        ".OddOO..",
        "..OO....",
    ], {'O': 'c6', 'c': 'c2', 'C': 'c3', 'd': 'c4'})
    px(a, 5, 4, 'c5'); px(b, 3, 5, 'c5')
    return [a, b]


# ---------- fx_feather ----------
def _feather(ang):
    """En fjäder som lutar ang grader från lodrätt (spetsen uppåt)."""
    f = new(8, 8)
    a = math.radians(ang)
    ax, ay = math.sin(a), -math.cos(a)        # längs fjädern, mot spetsen
    nx, ny = -ay, ax                          # tvärs över
    L = 8.6
    base = (4.0 - ax * L / 2, 4.0 - ay * L / 2)
    for y in range(8):
        for x in range(8):
            dx, dy = x + 0.5 - base[0], y + 0.5 - base[1]
            u = dx * ax + dy * ay
            v = dx * nx + dy * ny
            if u < 0 or u > L:
                continue
            if u < 1.6:
                if abs(v) < 0.55:
                    px(f, x, y, 'o4')
                continue
            t = (u - 1.6) / (L - 1.6)
            hw = 1.45 * math.sin(math.pi * min(1.0, t * 0.92 + 0.08)) ** 0.7
            if abs(v) <= hw:
                if abs(v) < 0.45:
                    c = 'o1'
                elif v < 0:
                    c = 'o2'
                else:
                    c = 'o3'
                px(f, x, y, c)
    return f


def fx_feather():
    out = [_feather(a) for a in (40, 15, -25, 15)]
    return [outline(f, 'inkwarm') for f in out]


# ---------- fx_glow ----------
def fx_glow():
    f = new(24, 24)
    steps = [(4.5, 'l2', 175), (7.0, 'l2', 125), (9.5, 'l3', 78), (12.0, 'l3', 34)]
    for y in range(24):
        for x in range(24):
            d = math.hypot(x + 0.5 - 12, y + 0.5 - 12)
            for (r, c, a) in steps:
                if d <= r:
                    px(f, x, y, alpha(c, a)); break
    return f


# ---------- fx_bell ----------
BELL = [
    "................",
    ".......ii.......",
    "......i..i......",
    "......abbc......",
    ".....abbbcc.....",
    ".....abbbcc.....",
    "....abbbbccd....",
    "....abbbbccd....",
    "....abbbbccd....",
    "...abbbbbcccd...",
    "..aabbbbbbcccd..",
    "..aaaabbbbbccd..",
    "..ccccccccccdd..",
    "................",
    "................",
    "................",
]


def _bell_frame(lean):
    """lean = hur många pixlar klockans nederkant svänger åt sidan (skjuvning från upphängningen)."""
    f = new(16, 16)
    leg = {'a': 'y2', 'b': 'y3', 'c': 'y4', 'd': 'y5', 'i': 'i2'}
    for y, row in enumerate(BELL):
        sh = int(round(lean * max(0, y - 2) / 10.0))
        for x, ch in enumerate(row):
            if ch != '.':
                px(f, x + sh, y, leg[ch])
    # kläppen hänger kvar lite efter
    k = int(round(lean * 0.4))
    for (x, y, c) in [(7 + k, 13, 'i3'), (8 + k, 13, 'i3'), (7 + k, 14, 'i4'), (8 + k, 14, 'i4')]:
        px(f, x, y, c)
    outline(f, 'inkwarm')
    # blänk
    sh = int(round(lean * 3 / 10.0))
    px(f, 6 + sh, 5, 'y1')
    return f


def fx_bell():
    return [_bell_frame(l) for l in (0, 3, 0, -3)]


def build():
    entries = {}; frames = {}
    defs = [
        ('fx_dust', fx_dust(), 16, 16, {'anims': {'crumble': [0, 6, 14]}}),
        ('fx_spark', fx_spark(), 9, 9, {'anims': {'twinkle': [0, 4, 10]}}),
        ('fx_mortar', fx_mortar(), 8, 8, {'anims': {'fly': [0, 2, 8]}}),
        ('fx_feather', fx_feather(), 8, 8, {'anims': {'fall': [0, 4, 6]}}),
        ('fx_glow', [fx_glow()], 24, 24, {}),
        ('fx_bell', fx_bell(), 16, 16, {'anims': {'swing': [0, 4, 8]}}),
    ]
    for (name, fr, w, hh, extra) in defs:
        frames[name] = fr
        e = {'file': save(strip(fr), 'sprites/%s.png' % name), 'w': w, 'h': hh}
        if len(fr) > 1:
            e['frames'] = len(fr)
        e.update(extra)
        entries[name] = e
    return entries, frames
