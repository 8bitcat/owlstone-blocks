# -*- coding: utf-8 -*-
"""Vinterljus i klostret (händelsen 18 dec–6 jan, bonus 11): snö, istappar, lyktor, isstenar, Vinterugglan och ikoner.
Egen mapp och eget manifest (assets/manifest-v.json, bilder i assets/vinter/) så att grafikerna a/b/c inte påverkas.
Snön på klostret och kullen räknas fram ur grafiker A:s bilder (assets/abbey/), Vinterugglan ritas med grafiker B:s
ugglor (tools/pix/b/owls.py) i en ny fjäderdräkt med mössa och halsduk.

    python tools/pix/v/vinter.py
"""
import os, sys, json, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'b'))
sys.path.insert(0, os.path.join(HERE, '..'))
from pixlib import *  # noqa  (common + mix, line, poly, ellipse …)
import owls

OUT = 'vinter'
SNOW = ['white', 'm1', 'st1', 'st2', 'st3']      # snö: blänk, ljus, mellan, skugga, kant
ICE = ['white', 'st1', 'w1', mix('w1', 'w2', 0.5), 'w2', 'w3']


def man_a():
    return json.load(open(os.path.join(ASSETS, 'manifest-a.json'), encoding='utf-8'))


def load(rel, frame=0, w=None):
    im = Image.open(os.path.join(ASSETS, rel)).convert('RGBA')
    if w:
        im = im.crop((frame * w, 0, frame * w + w, im.height))
    return im


# ------------------------------------------------------------------ isstenen (Vinterpusslets målsten)
def ice_stone(frame):
    im = new(16, 16)
    for y in range(16):
        for x in range(16):
            if (x in (0, 15) and y in (0, 15)):
                continue
            d = (x + y) / 30.0                       # 0 uppe till vänster .. 1 nere till höger
            c = ICE[1] if d < 0.28 else ICE[2] if d < 0.55 else ICE[3] if d < 0.8 else ICE[4]
            # ordnad dither mellan banden
            if 0.5 < d < 0.6 and (x + y) % 2:
                c = ICE[2]
            px(im, x, y, c)
    # fas: ljus överkant och vänsterkant, mörk under- och högerkant
    hline(im, 1, 14, 1, 'white'); vline(im, 1, 1, 13, 'white')
    hline(im, 2, 14, 14, ICE[4]); vline(im, 14, 2, 14, ICE[4])
    # spricka och isblänk
    for (x, y) in [(4, 11), (5, 10), (6, 10), (7, 9), (8, 8), (8, 7), (9, 6), (7, 11), (10, 9), (11, 9)]:
        px(im, x, y, ICE[4])
    for (x, y) in [(5, 11), (9, 7), (6, 11)]:
        px(im, x, y, ICE[2])
    for (x, y) in [(3, 3), (4, 3), (3, 4), (6, 3), (3, 6)]:
        px(im, x, y, 'white')
    # en frusen bubbla
    px(im, 11, 4, 'white'); px(im, 12, 4, ICE[2]); px(im, 11, 5, ICE[2])
    # glittret flyttar sig i bildruta 2
    sx, sy = (11, 11) if frame else (12, 3)
    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
        px(im, sx + dx, sy + dy, 'white')
    # kontur i mörkt isblått (aldrig svart)
    a = im.load()
    for y in range(16):
        for x in range(16):
            if a[x, y][3] and (x in (0, 15) or y in (0, 15)):
                a[x, y] = col('w3')
    return im


# ------------------------------------------------------------------ snö och istappar längs ramens överkant
def snow_strip_tile():
    """16 x 10, sömlös i sidled: snödriva (rad 0–4) och istappar som hänger ned över ramens trä."""
    im = new(16, 10)
    tops = [2, 1, 1, 0, 0, 0, 1, 1, 2, 2, 1, 1, 1, 0, 1, 1]
    for x, t in enumerate(tops):
        for y in range(t, 5):
            c = SNOW[1] if y == t else SNOW[2] if y < 3 else SNOW[3]
            px(im, x, y, c)
        px(im, x, t, 'white' if x % 5 == 3 else SNOW[1])
    # istappar: (x, längd)
    for x, L in [(2, 4), (3, 2), (7, 5), (11, 3), (14, 2)]:
        for k in range(L):
            px(im, x, 5 + k, ICE[2] if k < L - 1 else ICE[1])
        px(im, x, 5, ICE[1])
        if L >= 4:
            px(im, x + 1, 5, ICE[3]); px(im, x + 1, 6, ICE[3])
    return im


def snow_strip_end():
    """5 x 10, vänster ände av snödrivan (högra änden = spegelvänd)."""
    im = new(5, 10)
    tops = [4, 3, 2, 1, 1]
    for x, t in enumerate(tops):
        for y in range(t, 5):
            px(im, x, y, SNOW[1] if y == t else SNOW[2] if y < 3 else SNOW[3])
    px(im, 3, 5, ICE[2]); px(im, 3, 6, ICE[1])
    return im


def outline_snow(im):
    return outline(im, 'st4')


# ------------------------------------------------------------------ lyktor
def lantern(lit_frame, post=False):
    """9 x 15 lykta (järn och glas med ljus i), eller 9 x 34 på en trästolpe. Snö på taket."""
    H = 34 if post else 15
    im = new(9, H)
    # krok/ring
    px(im, 4, 0, 'i3'); px(im, 3, 1, 'i3'); px(im, 5, 1, 'i3')
    # tak (snötäckt)
    hline(im, 2, 6, 2, SNOW[1]); hline(im, 1, 7, 3, SNOW[2]); hline(im, 1, 7, 4, 'i3')
    px(im, 3, 2, 'white')
    # glaset med ljuset
    g1, g2 = ('l2', 'l3') if lit_frame >= 0 else ('st3', 'st4')
    if lit_frame == 1:
        g1, g2 = 'l1', 'l2'
    for y in range(5, 11):
        for x in range(1, 8):
            px(im, x, y, g1 if (x < 4 and y < 9) else g2)
    vline(im, 1, 5, 10, 'i3'); vline(im, 7, 5, 10, 'i4'); vline(im, 4, 5, 10, 'i3')
    if lit_frame >= 0:
        px(im, 3, 7, 'l1'); px(im, 3, 8, 'l1'); px(im, 5, 7, 'l1')       # lågan syns i båda rutorna
        px(im, 5, 6 if lit_frame else 7, 'white')
    # botten
    hline(im, 1, 7, 11, 'i3'); hline(im, 2, 6, 12, 'i4')
    if post:
        for y in range(13, H - 1):
            px(im, 3, y, 'e3'); px(im, 4, y, 'e4'); px(im, 5, y, 'e5')
        px(im, 3, 13, 'e2')
        hline(im, 2, 6, H - 1, 'e5')
        # snö på foten
        hline(im, 1, 7, H - 2, SNOW[1]); px(im, 2, H - 3, SNOW[1]); px(im, 6, H - 3, SNOW[2])
    else:
        px(im, 4, 13, 'i3')
    return outline(im, 'inkstone')


# ------------------------------------------------------------------ snöflingor (partiklar) 5 x 5, 3 storlekar
def flakes():
    out = []
    a = new(5, 5); px(a, 2, 2, 'm1'); out.append(a)
    b = new(5, 5)
    for x, y in ((2, 1), (1, 2), (2, 2), (3, 2), (2, 3)):
        px(b, x, y, 'm1' if (x, y) != (2, 2) else 'white')
    out.append(b)
    c = new(5, 5)
    for x, y in ((2, 0), (2, 1), (0, 2), (1, 2), (3, 2), (4, 2), (2, 3), (2, 4), (1, 1), (3, 3), (1, 3), (3, 1)):
        px(c, x, y, 'st1' if abs(x - 2) + abs(y - 2) > 1 else 'm1')
    px(c, 2, 2, 'white')
    out.append(c)
    return out


# ------------------------------------------------------------------ ikoner 16 x 16
def icon_lantern(lit):
    im = new(16, 16)
    L = lantern(0 if lit else -1)
    im.alpha_composite(L, (3, 0))
    if lit:   # ljussken runt (rena pixlar i ett rutmönster)
        for (x, y) in [(1, 7), (14, 7), (2, 5), (13, 5), (1, 10), (14, 10)]:
            px(im, x, y, 'l2')
    return im


def icon_snowflake():
    im = new(16, 16)
    grid(im, 0, 0, [
        "................",
        ".......a........",
        ".....a.a.a......",
        "......aaa.......",
        "..a....a....a...",
        "...a...a...a....",
        "..aaa..a..aaa...",
        "....aaaWaaa.....",
        ".aaaaaaWWaaaaaa.",
        "....aaaWaaa.....",
        "..aaa..a..aaa...",
        "...a...a...a....",
        "..a....a....a...",
        "......aaa.......",
        ".....a.a.a......",
        ".......a........",
    ], {'a': 'w1', 'W': 'white'})
    return outline(im, 'w3')
    im = new(16, 16)
    pts = set()
    for k in range(6):
        a = k * math.pi / 3
        for r in range(1, 7):
            pts.add((int(round(7.5 + math.cos(a) * r)), int(round(7.5 + math.sin(a) * r))))
        # små grenar
        for s in (-1, 1):
            b = a + s * 0.7
            bx, by = 7.5 + math.cos(a) * 4, 7.5 + math.sin(a) * 4
            pts.add((int(round(bx + math.cos(b) * 1.6)), int(round(by + math.sin(b) * 1.6))))
    for (x, y) in pts:
        px(im, x, y, 'w1')
    px(im, 7, 7, 'white'); px(im, 8, 8, 'white'); px(im, 7, 8, 'm1'); px(im, 8, 7, 'm1')
    return outline(im, 'w3')


# ------------------------------------------------------------------ Vinterugglan (24 x 28): frostgrå, röd mössa och halsduk
owls.SPECIES['vinter'] = dict(
    body=['m1', 'st1', 'st2', 'st3', 'st4'], wing=['st1', 'st2', 'st3', 'st4', 'st4'],
    belly=['m1', 'm2'], disc=['m1', 'm1', 'm2'], iris=('w1', 'w2'), beak=('y2', 'y3', 'y4'),
    tufts=None, cap=True)
CAPMAP = {'g2': 'r1', 'g3': 'r2', 'g4': 'r2', 'g5': 'r3', 'g6': 'r4'}


def winter_owl(p):
    im = owls.small_owl('vinter', p)
    a = im.load()
    cm = {col(k)[:3]: col(v) for k, v in CAPMAP.items()}
    for y in range(im.height):
        for x in range(im.width):
            if a[x, y][3] and a[x, y][:3] in cm:
                a[x, y] = cm[a[x, y][:3]]
    # halsduken: samma mått som small_owl räknar med (s = 1)
    by = p.get('by', 0); hy = p.get('hy', 0); sq = p.get('squash', 0); br = p.get('breath', 0)
    ground = 27 + by
    bry = 7.6 - sq * 0.5 + br * 0.25
    bcy = ground - 1.2 - bry
    hry = 7.4
    hcy = bcy - bry * 0.75 - hry * 0.45 + hy + sq * 0.5
    y0 = int(round(hcy + hry - 1.4))
    ink = col('inkwarm')[:3]
    for dy, c in ((0, 'r2'), (1, 'r3')):
        for x in range(4, 20):
            if a[x, y0 + dy][3] and a[x, y0 + dy][:3] != ink:
                a[x, y0 + dy] = col('r1' if (x + dy) % 4 == 0 and dy == 0 else c)
    # den hängande änden (spelarens höger, åt vänster i bilden) med frans
    ex = 15
    for k in range(4):
        px(im, ex, y0 + 2 + k, 'r2' if k % 2 == 0 else 'r1'); px(im, ex + 1, y0 + 2 + k, 'r3')
    px(im, ex, y0 + 6, 'c2'); px(im, ex + 1, y0 + 6, 'c3')
    # kontur runt den nya änden
    tmp = new(im.width, im.height)
    for k in range(5):
        for xx in (ex, ex + 1):
            tmp.putpixel((xx, y0 + 2 + k), im.getpixel((xx, y0 + 2 + k)))
    for yy in range(y0 + 2, y0 + 8):
        for xx in (ex - 1, ex + 2):
            if not a[xx, yy][3]:
                a[xx, yy] = col('inkwarm')
    if not a[ex, y0 + 7][3]:
        a[ex, y0 + 7] = col('inkwarm')
    if not a[ex + 1, y0 + 7][3]:
        a[ex + 1, y0 + 7] = col('inkwarm')
    return im


def winter_owl_frames():
    f = winter_owl
    idle = [f({}), f({'hy': -1, 'breath': 1}), f({'hy': -1, 'breath': 1, 'eyes': 'blink'}), f({})]
    cheer = [f({'squash': 1, 'hy': 1, 'wings': 'out'}),
             f({'by': -2, 'wings': 'up', 'eyes': 'happy', 'beak': 'open', 'hy': -1}),
             f({'by': -1, 'wings': 'mid', 'eyes': 'happy', 'beak': 'open'}),
             f({'squash': 1, 'wings': 'out', 'eyes': 'happy'})]
    return idle, cheer


# ------------------------------------------------------------------ snö på klostrets rum (räknas ur A:s bilder)
def snow_overlay(src):
    """Snötäcke på allt som vetter uppåt: en bild 2 px högre än källan (ritas 2 px högre upp)."""
    w, hh = src.size
    a = src.load()
    ov = new(w, hh + 2)
    op = lambda x, y: 0 <= x < w and 0 <= y < hh and a[x, y][3] > 0
    tops = {}
    for x in range(w):
        for y in range(hh - 3):
            if op(x, y) and not op(x, y - 1):
                tops.setdefault(x, []).append(y)
    for x, ys in tops.items():
        for y in ys:
            flat = (y in tops.get(x - 1, []) or y in tops.get(x + 1, []))
            # snön lägger sig på kanten (ersätter konturen) och en rad under på plana ytor
            px(ov, x, y + 2, SNOW[1])
            if op(x, y + 1):
                px(ov, x, y + 3, SNOW[2] if flat else SNOW[3])
            if flat and op(x, y + 2) and (x * 5 + y) % 4:
                px(ov, x, y + 4, SNOW[3])
            # en liten driva ovanpå breda plana ytor
            if flat and y in tops.get(x - 1, []) and y in tops.get(x + 1, []) and (x * 7 + y) % 5 < 3:
                px(ov, x, y + 1, SNOW[1])
    # blänk och kant: kontur runt snön där den sticker upp
    o = ov.load()
    for y in range(hh + 2):
        for x in range(w):
            if o[x, y][3] and (y == 0 or not o[x, y - 1][3]) and (x + y) % 4 == 0:
                o[x, y] = col('white')
    ed = new(w, hh + 2)
    e = ed.load()
    for y in range(hh + 2):
        for x in range(w):
            if o[x, y][3]:
                continue
            below = y + 1 < hh + 2 and o[x, y + 1][3]
            # bara ovanför drivorna (inte ovanpå byggnaden)
            if below and not op(x, y - 2):
                e[x, y] = col('st3')
    ov.alpha_composite(ed)
    return ov


def winterize(src, mapping):
    im = src.copy()
    a = im.load()
    m = {col(k)[:3]: col(v) for k, v in mapping.items()}
    for y in range(im.height):
        for x in range(im.width):
            p = a[x, y]
            if p[3] and p[:3] in m:
                q = m[p[:3]]
                a[x, y] = (q[0], q[1], q[2], p[3])
    return im


HILL_W = {'g1': 'white', 'g2': 'm1', 'g3': 'st1', 'g4': 'st2', 'g5': 'st3', 'g6': 'st4',
          'y2': 'm1', 'p1': 'm1', 'c1': 'white', 'p2': 'st1'}
HILLS_W = {'g1': 'm1', 'g2': 'st1', 'g3': 'st1', 'g4': 'st2', 'g5': 'st3', 'g6': 'st4', 'k1': 'w1'}


def nearest_map(src, base_map):
    """Gräsets färger i A:s kulle är palettens g-ramp, men några mellantoner finns: närmaste g-ton avgör."""
    greens = {k: col(k)[:3] for k in ('g1', 'g2', 'g3', 'g4', 'g5', 'g6')}
    im = src.copy()
    a = im.load()
    m = {col(k)[:3]: col(v) for k, v in base_map.items()}
    for y in range(im.height):
        for x in range(im.width):
            p = a[x, y]
            if not p[3]:
                continue
            if p[:3] in m:
                q = m[p[:3]]
            else:
                r, g, b = p[:3]
                if g > r + 12 and g > b + 8:          # grönt: närmaste ton i g-rampen
                    k = min(greens, key=lambda k: sum((greens[k][i] - p[i]) ** 2 for i in range(3)))
                    q = m[col(k)[:3]]
                else:
                    continue
            a[x, y] = (q[0], q[1], q[2], p[3])
    return im


def build():
    sprites = {}

    def put(name, frames, **kw):
        im = strip(frames) if isinstance(frames, list) else frames
        n = len(frames) if isinstance(frames, list) else 1
        w = frames[0].width if isinstance(frames, list) else frames.width
        sprites[name] = {'file': save(im, '%s/%s.png' % (OUT, name)), 'w': w, 'h': im.height, 'frames': n, **kw}

    st = [ice_stone(0), ice_stone(1)]
    put('stone_ice', st)
    put('frame_snow', outline_snow(snow_strip_tile()))
    put('frame_snow_end', outline_snow(snow_strip_end()))
    put('lantern', [lantern(0), lantern(1)], anims={'lit': [0, 2, 3]})
    put('lantern_post', [lantern(0, True), lantern(1, True)], anims={'lit': [0, 2, 3]})
    put('flake', flakes())
    put('lantern_on', icon_lantern(True))
    put('lantern_off', icon_lantern(False))
    put('snowflake', icon_snowflake())
    idle, cheer = winter_owl_frames()
    put('owl_vinter', idle + cheer, anims={'idle': [0, 4, 4], 'cheer': [4, 4, 8]})

    # vinterkullen och de bortre kullarna
    A = man_a()['sprites']
    hill = load(A['hill']['file'])
    put('hill_w', nearest_map(hill, HILL_W))
    put('bg_hills_w', nearest_map(load(A['bg_hills']['file']), HILLS_W))
    # snö på rummen (färdiga och ruiner)
    for k, v in A.items():
        if not k.startswith('room_') or k.endswith('_sketch'):
            continue
        src = load(v['file'], 0, v.get('w'))
        put(k + '_snow', snow_overlay(src))

    # ---------- översiktsbilder ----------
    preview('v_bits', st + [snow_strip_tile(), snow_strip_end(), lantern(0), lantern(1), lantern(0, True)] + flakes()
            + [icon_lantern(True), icon_lantern(False), icon_snowflake()], scale=6, cols=8, bg='#403d6c')
    preview('v_owl', idle + cheer, scale=6, cols=8, bg='#a07fac')
    gif('v_owl_idle', idle, 4, scale=6, bg='#a07fac')
    gif('v_owl_cheer', cheer, 8, scale=6, bg='#a07fac')
    preview('v_abbey', [abbey_scene(True), abbey_scene(False)], scale=3, cols=1, bg='#403d6c')
    frame = new(160, 40, col('k5'))
    fr = load(man_a()['sprites']['frame_granit']['file'])
    frame.alpha_composite(fr.crop((0, 0, 40, 14)).resize((152, 14), Image.NEAREST), (4, 20))
    strip_on(frame, 4, 152, 20 - 4)
    preview('v_frame', [frame], scale=5, cols=1, bg='#403d6c')

    # ---------- kontroller ----------
    for name, sp in sprites.items():
        im = Image.open(os.path.join(ASSETS, sp['file']))
        assert im.width == sp['w'] * sp['frames'] and im.height == sp['h'], (name, im.size)
        al = set(im.getchannel('A').tobytes())
        assert al <= {0, 255}, (name, al)
    write_manifest('v', {'sprites': sprites, 'fonts': {}, 'rooms': {}})
    print('manifest-v.json: %d sprites' % len(sprites))


def strip_on(im, x0, w, y):
    """Snödrivan längs en kant (som spelet ritar den): ändarna och 16 px-bitar däremellan, klippt."""
    t = outline_snow(snow_strip_tile()); e = outline_snow(snow_strip_end())
    band = new(w, t.height)
    for x in range(0, w, 16):
        band.alpha_composite(t, (x, 0))
    band.alpha_composite(e, (0, 0))
    band.alpha_composite(e.transpose(Image.FLIP_LEFT_RIGHT), (w - e.width, 0))
    im.alpha_composite(band, (x0, y))


def abbey_scene(done=True, W=264, H=260):
    """Klostret i vinterskrud på kullen (som startskärmen ritar det), för granskningen och eventbilderna."""
    A = man_a()
    S, R = A['sprites'], A['rooms']
    im = new(W, H, col('k3'))
    sky = load(S['bg_sky']['file'])
    im.alpha_composite(sky, (0, 0))
    ground = 196
    hills = nearest_map(load(S['bg_hills']['file']), HILLS_W)
    im.alpha_composite(hills, ((W - hills.width) // 2, ground - hills.height + 30))
    hill = nearest_map(load(S['hill']['file']), HILL_W)
    im.alpha_composite(hill, ((W - hill.width) // 2, ground - 14))
    ax, ay = (W - 240) // 2, ground - 150
    for k, rid in enumerate(R['order']):
        v = S['room_' + rid]
        x, y = ax + R['pos'][rid][0], ay + R['pos'][rid][1]
        name = 'room_' + rid if done or k % 2 else 'room_' + rid + '_ruin'
        src = load(S[name]['file'], 0, S[name].get('w'))
        im.alpha_composite(src, (x, y))
        im.alpha_composite(snow_overlay(src), (x, y - 2))
    for x in (24, W - 33):
        im.alpha_composite(lantern(0, True), (x, ground + 4))
    return im


if __name__ == '__main__':
    build()
