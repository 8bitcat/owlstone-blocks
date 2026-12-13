# -*- coding: utf-8 -*-
"""B3. Ugglorna: Abbot Hoo (32x40, fem animationer), sex lärlingsugglor (24x28) och owl_fly (20x16)."""
from pixlib import *

CUTS4 = (0.70, 0.40, 0.12)          # fyra band: blänk, ljus, mellan, skugga
CUTS3 = (0.55, 0.15)


def ramp_ellipse(im, cx, cy, rx, ry, ramp, cuts=CUTS4, mask=None, dither=True):
    shaded_ellipse(im, cx, cy, rx, ry, ramp, cuts=cuts, mask=mask, dither=dither)


# ============================================================
#   Ögon och glasögon
# ============================================================
def eye_round(im, cx, cy, r, look=(0, 0), state='open', iris=None, lid='o4', lid2='o3', pupil='ink2', big=False):
    """Ett ugglöga centrerat i (cx, cy) med radie r. state: open | blink | happy | half."""
    if state == 'blink':
        y = int(cy)
        for x in range(int(cx - r) + 1, int(cx + r)):
            px(im, x, y, lid)
        for x in range(int(cx - r) + 2, int(cx + r) - 1):
            px(im, x, y - 1, lid2)
        return
    if state == 'happy':
        y = int(cy)
        x0 = int(cx - r) + 1; x1 = int(cx + r) - 1
        for x in range(x0 + 1, x1):
            px(im, x, y - 1, lid)
        px(im, x0, y, lid); px(im, x1, y, lid)
        return
    if iris:
        ellipse(im, cx, cy, r - 0.3, r - 0.3, iris[0])
        # mörkare iris nedtill höger
        ellipse(im, cx, cy, r - 0.3, r - 0.3, iris[1], mask=lambda x, y: (x + 0.5 - cx) + (y + 0.5 - cy) > 1.2)
    lx, ly = look
    pr = r * (0.62 if iris else 0.8)
    ellipse(im, cx + lx, cy + ly, pr, pr * 1.08, pupil)
    # blänk uppe till vänster i pupillen
    px(im, int(cx + lx - pr * 0.45), int(cy + ly - pr * 0.5), 'white')
    if state == 'half':
        for x in range(int(cx - r), int(cx + r) + 1):
            for y in range(int(cy - r), int(cy - r * 0.1)):
                if in_ellipse(x, y, cx, cy, r, r):
                    px(im, x, y, lid2)
        hline(im, int(cx - r) + 1, int(cx + r) - 1, int(cy - r * 0.1), lid)


def glasses_lens(im, cx, cy, rx, ry, rim=('y2', 'y3', 'y4')):
    """Rund glasögonbåge: ljus uppe till vänster, mörk nere till höger. Glaset c1/c2."""
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if not in_ellipse(x, y, cx, cy, rx, ry):
                continue
            if in_ellipse(x, y, cx, cy, rx - 1.05, ry - 1.05):
                d = (x + 0.5 - cx) + (y + 0.5 - cy)
                px(im, x, y, 'c1' if d < -1.5 else 'c2')
            else:
                d = (x + 0.5 - cx) / rx + (y + 0.5 - cy) / ry
                px(im, x, y, rim[0] if d < -0.6 else (rim[2] if d > 0.6 else rim[1]))


BEAK = {
    'closed': ["abb", "abc", ".bc", ".c."],
    'open': ["abb", "rrc", ".rc", ".bc", ".c."],
    'wide': ["abb", "rrc", "rrc", ".rc", ".bc", ".c."],
}


def beak(im, x, y, state):
    grid(im, x, y, BEAK[state], {'a': 'c4', 'b': 'o5', 'c': 'o6', 'r': 'r3'})


# ============================================================
#   Abbot Hoo  (32 x 40)
# ============================================================
HOO_W, HOO_H = 32, 40
BODY = ['o2', 'o3', 'o4', 'o5', 'o6']
HEAD = ['o2', 'o3', 'o4', 'o5', 'o6']
WING = ['o3', 'o4', 'o5', 'o6', 'o6']
DISC = ['o1', 'o2', 'o2', 'o3', 'o3']
BEARD = ['m2', 'm3', 'm3', 'm4', 'm5']
APRON = ['e2', 'e3', 'e3', 'e4', 'e5']


def hoo_frame(p):
    """p: hy/hx (huvud), by (hela kroppen, hopp), wings (down|up|mid|chin|out), eyes (open|blink|happy|up),
    beak (closed|open|wide), squash (kroppen trycks ihop 0/1), tilt (huvudet bakåt: ögonen uppåt)."""
    im = new(HOO_W, HOO_H)
    hx, hy = p.get('hx', 0), p.get('hy', 0)
    by = p.get('by', 0)
    sq = p.get('squash', 0)
    wings = p.get('wings', 'down')
    breath = p.get('breath', 0)

    # ---------- vingar bakom kroppen (uppfällda) ----------
    if wings in ('up', 'mid'):
        lift = 11 if wings == 'up' else 6
        for side in (-1, 1):
            sx = 15.5 + side * 8.5
            sy = 25 + by
            tipx = 15.5 + side * (14.5 if wings == 'up' else 15.5)
            tipy = sy - lift - 6
            pts = [(sx - 2.5 * side, sy + 2), (sx + 1.5 * side, sy - 4), (tipx, tipy), (tipx + 1.0 * side, tipy + 3),
                   (sx + 4.5 * side, sy + 4), (sx + 1.0 * side, sy + 6)]
            poly(im, pts, 'o4')
            # fjäderspetsar och ljus framkant
            line(im, int(sx), int(sy - 3), int(tipx - side), int(tipy + 1), 'o3')
            for k in range(3):
                fx_ = int(tipx + side * 0.5 - side * k * 1.5)
                fy_ = int(tipy + 3 + k * 2.4)
                px(im, fx_, fy_, 'o6')
                px(im, fx_ - side, fy_ + 1, 'o5')

    # ---------- fötter (står still om by = 0) ----------
    fy = 37 + by
    for fx0 in (11, 18):
        grid(im, fx0, fy, [".ab.", "abbc", "d.dd"], {'a': 'y2', 'b': 'y3', 'c': 'y4', 'd': 'y5'})

    # ---------- kropp ----------
    bcy = 28 + by + sq * 0.6 - breath * 0.3
    brx = 10 + sq * 0.6 + breath * 0.3
    bry = 9.8 - sq * 0.6 + breath * 0.3
    ramp_ellipse(im, 15.5, bcy, brx, bry, BODY)

    # vikta vingar på sidorna
    if wings in ('down', 'chin', 'out'):
        ramp_ellipse(im, 6.8 - (1 if wings == 'out' else 0), bcy - 0.5, 4.2, 8.3, WING, cuts=CUTS3 + (-0.2,))
        if wings != 'chin':
            ramp_ellipse(im, 24.6 + (1 if wings == 'out' else 0), bcy - 0.2, 3.6, 7.8, WING, cuts=CUTS3 + (-0.2,))
        # fjäderrader på vänstervingen (korta streck)
        for (x, y) in [(5, 28), (6, 31), (5, 34)]:
            px(im, x, int(y + by + sq), 'o5'); px(im, x + 1, int(y + 1 + by + sq), 'o5')

    # ---------- förkläde ----------
    ay = int(round(bcy - 3))
    top = ay
    for y in range(top, int(bcy + bry) + 1):
        t = (y - top)
        half = 6 + min(t, 4) * 0.5
        x0 = int(round(15.8 - half)); x1 = int(round(15.8 + half))
        for x in range(x0, x1 + 1):
            if opaque(im, x, y) and in_ellipse(x, y, 15.5, bcy, brx - 0.6, bry - 0.4):
                d = (x - x0) / max(1, (x1 - x0))
                c = 'e3' if d < 0.2 else ('e5' if d > 0.8 else 'e4')
                if x == x0 or x == x1:
                    c = 'e5'
                if y >= int(bcy + bry) - 1:
                    c = 'e5'
                px(im, x, y, c)
    # förklädets överkant och band om halsen
    hline(im, int(15.8 - 6), int(15.8 + 6), top, 'e3')
    hline(im, int(15.8 - 6), int(15.8 + 6), top - 1, 'e5')
    # ficka med mejsel
    pkx, pky = 17, top + 5
    rect(im, pkx, pky, 6, 4, 'e3')
    hline(im, pkx, pkx + 5, pky, 'e2')
    vline(im, pkx + 5, pky, pky + 3, 'e5')
    hline(im, pkx, pkx + 5, pky + 4, 'e5')
    # mejseln: träskaft och järnhylsa som sticker upp ur fickan
    vline(im, pkx + 2, pky - 4, pky - 1, 'e1'); vline(im, pkx + 3, pky - 4, pky - 1, 'e2')
    px(im, pkx + 2, pky - 5, 'e2'); px(im, pkx + 3, pky - 5, 'e3')
    hline(im, pkx + 2, pkx + 3, pky - 1, 'i2'); px(im, pkx + 2, pky - 1, 'i1')
    # en söm
    for y in range(top + 3, int(bcy + bry) - 1, 2):
        px(im, int(15.8 - 4), y, 'e3')

    # ---------- huvud ----------
    hcx, hcy = 16 + hx, 12.5 + hy
    # örontofsar
    for side, bx in ((-1, 7.5), (1, 24.5)):
        tx = bx + hx + side * 1.5
        pts = [(bx + hx - 3.0, hcy - 6), (tx, hcy - 11.5), (bx + hx + 3.0, hcy - 6.5)]
        poly(im, pts, 'o4')
        px(im, int(tx), int(hcy - 10.5), 'o3' if side < 0 else 'o5')
    ramp_ellipse(im, hcx, hcy, 11.6, 9.6, HEAD)
    # ansiktsskiva (ljusare), förskjuten åt höger (vänd mot ramen)
    dcx = hcx + 1.8
    ellipse(im, dcx, hcy + 0.8, 9.2, 7.4, 'o3')
    ellipse(im, dcx, hcy + 0.8, 8.2, 6.5, 'o2')
    ellipse(im, dcx - 0.8, hcy + 0.2, 6.8, 5.2, 'o1', mask=lambda x, y: y < hcy + 0.5)
    # pannans fjädrar: ett mörkare V ovanför glasögonen (bryn)
    tilt = p.get('tilt', 0)
    # buskiga grå ögonbryn (gammal uggla), ytterändarna pekar uppåt
    for (x, y, c) in [(8, 7, 'm3'), (9, 8, 'm3'), (10, 8, 'm2'), (11, 8, 'm2'), (12, 8, 'm3'), (7, 7, 'm4'),
                      (21, 8, 'm3'), (22, 8, 'm2'), (23, 8, 'm2'), (24, 7, 'm3'), (25, 7, 'm4')]:
        px(im, x + hx, int(y + hy - tilt), c)

    # glasögon
    gy = hcy + 0.5 - tilt
    lx, rx_ = 13.5 + hx, 22.0 + hx
    glasses_lens(im, lx, gy, 4.0, 4.0)
    glasses_lens(im, rx_, gy, 3.6, 4.0)
    hline(im, int(lx + 3), int(rx_ - 3), int(gy) - 1, 'y3')      # bryggan
    px(im, int(lx - 4), int(gy) - 1, 'y4')                       # skalm mot örat
    # ögon i glasen
    eyes = p.get('eyes', 'open')
    look = {'open': (0.4, 0.2), 'up': (0.6, -1.0), 'blink': (0, 0), 'happy': (0, 0), 'half': (0.4, 0.4)}.get(eyes, (0, 0))
    for (ex, er) in ((lx, 2.6), (rx_, 2.3)):
        if eyes in ('blink', 'happy'):
            eye_round(im, ex, gy, er + 0.3, state=eyes, lid='o5', lid2='o3')
        else:
            eye_round(im, ex + 0.1, gy + 0.1, er, look=look, state=eyes, lid='o5', lid2='o2')
    # glasblänk (c1) i övre vänstra kanten av varje glas
    for ex in (lx, rx_):
        px(im, int(ex - 2), int(gy - 2), 'white')

    # näbb (pekar nedåt, mellan och under glasen)
    bx, byy = int(18 + hx), int(gy + 3)
    bstate = p.get('beak', 'closed')

    # skägg: ljusgrå bröstfjädrar under näbben, ned över förklädets överkant
    sk_top = int(hcy + 6.5)
    sk_bot = top + 3
    for y in range(sk_top, sk_bot + 1):
        t = (y - sk_top) / max(1, (sk_bot - sk_top))
        half = 5.0 * (1 - t) + 1.5 + (0.8 if t < 0.3 else 0)
        cx_ = 17.5 + hx * (1 - t)
        for x in range(int(cx_ - half), int(cx_ + half) + 1):
            # tandad underkant
            if y == sk_bot and (x % 2 == 0):
                continue
            d = (x - (cx_ - half)) / (2 * half + 0.01)
            c = 'm2' if d < 0.22 else ('m3' if d < 0.7 else 'm4')
            px(im, x, y, c)
    # tovor nedanför skägget
    for (x, dy) in [(14, 1), (16, 2), (18, 1), (20, 1)]:
        px(im, x + 0, sk_bot + dy, 'm4' if x > 17 else 'm3')
    # skäggets fjäderstreck
    for (x, y) in [(15, 2), (19, 3), (17, 5), (14, 5), (20, 6), (16, 8)]:
        px(im, x + hx, sk_top + y, 'm4')
    # näbben ovanpå skägget
    beak(im, bx - 1, byy, bstate)

    # ---------- vinge mot hakan (think) ----------
    if wings == 'chin':
        tap = p.get('tap', 0)
        wl = new(HOO_W, HOO_H)
        cy_ = int(gy + 6) + tap                 # vingspetsen vid hakan
        pts = [(27.5, 34 + by), (26.5, 25 + by), (23.5, cy_ - 0.5), (20.5, cy_), (20.5, cy_ + 2), (23.0, 31 + by)]
        poly(wl, pts, 'o4')
        line(wl, 26, 26 + by, 23, cy_, 'o3')                      # ljus framkant
        line(wl, 25, 30 + by, 22, cy_ + 2, 'o5')
        for (x, y) in [(21, cy_ + 1), (22, cy_ + 2)]:
            px(wl, x, y, 'o5')
        outline(wl, 'o6')
        im.alpha_composite(wl)
    outline(im, 'inkwarm')
    return im


def hoo_anims():
    f = hoo_frame
    idle = [f({}), f({'hy': -1, 'breath': 1}), f({'hy': -1, 'breath': 1, 'eyes': 'blink'}), f({})]
    talk = [f({'beak': 'open', 'hy': 1}), f({'beak': 'closed'}), f({'beak': 'open', 'hy': 1, 'hx': 0}),
            f({'beak': 'closed', 'hy': 0})]
    cheer = [f({'squash': 1, 'hy': 1, 'wings': 'out'}),
             f({'by': -2, 'wings': 'mid', 'eyes': 'happy', 'beak': 'open', 'hy': -1}),
             f({'by': -3, 'wings': 'up', 'eyes': 'happy', 'beak': 'open', 'hy': -1}),
             f({'by': -2, 'wings': 'up', 'eyes': 'happy', 'beak': 'open', 'hy': -1}),
             f({'squash': 1, 'hy': 1, 'wings': 'mid', 'eyes': 'happy'}),
             f({'wings': 'out', 'eyes': 'happy'})]
    think = [f({'wings': 'chin', 'eyes': 'up', 'hy': -1, 'hx': -1}),
             f({'wings': 'chin', 'eyes': 'up', 'hy': -1, 'hx': -1, 'tap': 1}),
             f({'wings': 'chin', 'eyes': 'up', 'hy': -1, 'hx': -1}),
             f({'wings': 'chin', 'eyes': 'half', 'hy': -1, 'hx': -1, 'tap': 1})]
    hoot = [f({'hy': 0, 'breath': 1}),
            f({'hy': -2, 'hx': -1, 'tilt': 1, 'beak': 'open', 'eyes': 'happy', 'breath': 2}),
            f({'hy': -2, 'hx': -1, 'tilt': 1, 'beak': 'wide', 'eyes': 'happy', 'breath': 2}),
            f({'hy': -1, 'beak': 'closed', 'breath': 1})]
    return {'idle': idle, 'talk': talk, 'cheer': cheer, 'think': think, 'hoot': hoot}


def hoo_build():
    A = hoo_anims()
    order = ['idle', 'talk', 'cheer', 'think', 'hoot']
    fps = {'idle': 4, 'talk': 8, 'cheer': 8, 'think': 4, 'hoot': 8}
    frames = []; anims = {}
    for k in order:
        anims[k] = [len(frames), len(A[k]), fps[k]]
        frames += A[k]
    return frames, anims, A


# ============================================================
#   Lärlingsugglorna (24 x 28)
# ============================================================
SW, SH = 24, 28

SPECIES = {
    'larling': dict(body=['o1', 'o2', 'o3', 'o4', 'o5'], wing=['o2', 'o3', 'o4', 'o5', 'o5'],
                    belly=['c1', 'o1'], disc=['c1', 'o1', 'o2'], iris=None, beak=('y3', 'y4', 'y5'),
                    tufts=None, cap=True, fluff=True, scale=0.92),
    'sno': dict(body=['m1', 'm1', 'm2', 'm3', 'm4'], wing=['m1', 'm2', 'm3', 'm4', 'm4'],
                belly=['m1', 'm1'], disc=['m1', 'm1', 'm2'], iris=('y2', 'y3'), beak=('st4', 'st5', 'st6'),
                spots='sno'),
    'katt': dict(body=['y2', 'y3', 'o3', 'o4', 'o5'], wing=['y3', 'o3', 'o4', 'o5', 'o5'],
                 belly=['c1', 'c2'], disc=['m1', 'm2', 'm3'], iris=None, beak=('c3', 'c4', 'c5'),
                 heart=True, spots='katt'),
    'horn': dict(body=['o2', 'o3', 'o4', 'o5', 'o6'], wing=['o3', 'o4', 'o5', 'o6', 'o6'],
                 belly=['o1', 'o2'], disc=['o2', 'o3', 'o3'], iris=('l4', 'y4'), beak=('i3', 'i4', 'ink'),
                 tufts='long', stripes=True),
    'sparv': dict(body=['o3', 'o4', 'o5', 'o6', 'o6'], wing=['o4', 'o5', 'o6', 'o6', 'o6'],
                  belly=['o1', 'o2'], disc=['o2', 'o3', 'o3'], iris=('y2', 'y3'), beak=('y3', 'y4', 'y5'),
                  scale=0.8, spots='sparv'),
    'mastare': dict(body=['o2', 'o3', 'o4', 'o5', 'o6'], wing=['n1', 'n2', 'n3', 'n3', 'n4'],
                    belly=['o1', 'o2'], disc=['o1', 'o2', 'o3'], iris=('y2', 'y3'), beak=('c4', 'o5', 'o6'),
                    tufts=None, mantle=True),
}


EYE_IRIS = [".aaaa.", "aaPPab", "aPWPPb", "aPPPPb", "bbPPbb", ".bbbb."]
EYE_DARK = [".PPPP.", "PWWPPP", "PWPPPP", "PPPPPP", "PPPPsP", ".PPPP."]


def draw_eye6(im, x, y, iris):
    """Ett tydligt 6x6-öga: iris med pupill och blänk, eller helt mörkt öga med två blänk."""
    if iris:
        grid(im, x, y, EYE_IRIS, {'a': iris[0], 'b': iris[1], 'P': 'ink2', 'W': 'white'})
    else:
        grid(im, x, y, EYE_DARK, {'P': 'ink2', 'W': 'white', 's': 'st4'})


def small_owl(name, p):
    sp = SPECIES[name]
    im = new(SW, SH)
    s = sp.get('scale', 1.0)
    by = p.get('by', 0); hy = p.get('hy', 0); sq = p.get('squash', 0); br = p.get('breath', 0)
    wings = p.get('wings', 'down')
    ground = 27 + by
    cx = 12.0
    # mått (skalas för sparvugglan, fötterna står kvar på marken)
    bry = 7.6 * s - sq * 0.5 + br * 0.25
    brx = 8.4 * s + sq * 0.5 + br * 0.25
    bcy = ground - 1.2 - bry
    hrx, hry = 9.0 * s, 7.4 * s
    hcy = bcy - bry * 0.75 - hry * 0.45 + hy + sq * 0.5
    B = sp['body']; W = sp['wing']

    # vingar upp (bakom kroppen)
    if wings in ('up', 'mid'):
        for side in (-1, 1):
            sx = cx + side * brx * 0.75
            sy = bcy - 1
            lift = (8 if wings == 'up' else 4) * s
            tipx = cx + side * (brx + 3.5 * s)
            tipy = sy - lift - 3 * s
            pts = [(sx - side * 2, sy + 2), (sx, sy - 3 * s), (tipx, tipy), (tipx + side * 0.5, tipy + 2.5),
                   (sx + side * 3, sy + 3)]
            poly(im, pts, W[2])
            line(im, int(sx), int(sy - 2 * s), int(tipx - side * 0.5), int(tipy + 0.5), W[1])
            px(im, int(tipx), int(tipy + 2), W[3]); px(im, int(tipx - side), int(tipy + 3), W[3])

    # fötter
    for fx0 in (int(cx - 4 * s) - 1, int(cx + 2 * s)):
        grid(im, fx0, ground - 1, ["ab.", "abc"] if s < 1 else [".ab", "abbc"], {'a': 'y2', 'b': 'y3', 'c': 'y4'})

    # kropp
    ramp_ellipse(im, cx, bcy, brx, bry, B)
    # mantel (mästarmuraren): täcker axlar och sidor
    if sp.get('mantle'):
        def m_mask(x, y):
            return y >= hcy + 2 and not in_ellipse(x, y, cx, bcy + 2.5, brx * 0.36, bry * 0.9)
        ramp_ellipse(im, cx, bcy - 0.4, brx + 0.6, bry + 0.4, ['n1', 'n1', 'n2', 'n3', 'n4'], mask=m_mask)
    # mage (hos mästarmuraren bara i mantelns öppning)
    bm = (lambda x, y: in_ellipse(x, y, cx, bcy + 2.5, brx * 0.36, bry * 0.9)) if sp.get('mantle') else None
    ellipse(im, cx + 0.3, bcy + 1.0 * s, brx * 0.62, bry * 0.72, sp['belly'][1], mask=bm)
    ellipse(im, cx - 0.4, bcy + 0.5 * s, brx * 0.52, bry * 0.6, sp['belly'][0],
            mask=lambda x, y: (x + 0.5 - cx) + (y + 0.5 - bcy) < 2.5 and (bm is None or bm(x, y)))
    if sp.get('stripes'):
        for k, yy in enumerate(range(int(bcy - bry * 0.3), int(bcy + bry * 0.8), 2)):
            for x in range(int(cx - brx * 0.5), int(cx + brx * 0.55) + 1):
                if getpx(im, x, yy)[:3] in (col(sp['belly'][0])[:3], col(sp['belly'][1])[:3]) and (x + k) % 3 != 0:
                    px(im, x, yy, 'o4')
    # vikta vingar
    if wings in ('down', 'out') and not sp.get('mantle'):
        o = 1 if wings == 'out' else 0
        for side in (-1, 1):
            wx = cx + side * (brx - 1.6 * s + o)
            ramp_ellipse(im, wx, bcy + 0.3, 2.9 * s, 5.6 * s, W, cuts=CUTS3 + (-0.2,))
            px(im, int(wx + side * 0.5), int(bcy + 3 * s), W[3])
    if sp.get('mantle'):
        # guldkant längs mantelns framkant
        blue = [col(k)[:3] for k in ('n1', 'n2', 'n3', 'n4')]
        for y in range(int(hcy + 3), int(bcy + bry) + 1):
            row = [getpx(im, x, y)[:3] for x in range(SW)]
            for x in range(1, SW - 1):
                if row[x] in blue and getpx(im, x, y)[3]:
                    if (row[x + 1] not in blue and getpx(im, x + 1, y)[3]) and x < cx:
                        px(im, x, y, 'y3')
                    if (row[x - 1] not in blue and getpx(im, x - 1, y)[3]) and x > cx:
                        px(im, x, y, 'y4')
        # krage under hakan
        for x in range(int(cx - 5), int(cx + 6)):
            yy = int(hcy + hry - 1.5 + abs(x + 0.5 - cx) * 0.35)
            px(im, x, yy, 'n2'); px(im, x, yy + 1, 'y3' if x < cx + 2 else 'y4')
    # prickar på kropp/vingar
    spots = sp.get('spots')
    if spots == 'sno':
        for (dx, dy) in [(-6, -1), (-5, 2), (-7, 4), (5, -1), (6, 2), (4, 4), (-2, 5), (2, 6), (-3, 2), (3, 1)]:
            x, y = int(cx + dx), int(bcy + dy)
            px(im, x, y, 'st6'); px(im, x + 1, y, 'st5')
    if spots == 'katt':
        for (dx, dy) in [(-6, 0), (-7, 3), (6, 1), (7, 4), (-5, 5), (5, 6)]:
            px(im, int(cx + dx), int(bcy + dy), 'm1')
        for (dx, dy) in [(-2, 3), (2, 4), (0, 6)]:
            px(im, int(cx + dx), int(bcy + dy), 'o3')
    if spots == 'sparv':
        for (dx, dy) in [(-5, -1), (-5, 2), (5, 0), (5, 3), (-4, 4)]:
            px(im, int(cx + dx), int(bcy + dy), 'm1')

    # örontofsar
    tufts = sp.get('tufts')
    if tufts:
        L = 6.0 if tufts == 'long' else 3.2
        for side in (-1, 1):
            bx = cx + side * hrx * 0.62
            pts = [(bx - 2.4, hcy - hry * 0.55), (bx + side * 2.2, hcy - hry * 0.7 - L), (bx + 2.4, hcy - hry * 0.65)]
            poly(im, pts, B[3])
            line(im, int(bx), int(hcy - hry * 0.7), int(bx + side * 1.8), int(hcy - hry * 0.7 - L + 1.5), B[2])
    # huvud
    ramp_ellipse(im, cx, hcy, hrx, hry, B)
    if spots == 'sparv':
        for (dx, dy) in [(-6, -3), (-3, -5), (1, -6), (4, -4), (6, -2), (-1, -3)]:
            px(im, int(cx + dx), int(hcy + dy), 'm1')
    if spots == 'sno':
        for (dx, dy) in [(-4, -5), (3, -5), (-1, -6)]:
            px(im, int(cx + dx), int(hcy + dy), 'st5')
    # huva (mästarmuraren): djupblå med guldkant runt ansiktsöppningen
    if sp.get('mantle'):
        def hood_mask(x, y):
            return not in_ellipse(x, y, cx, hcy + 1.4, hrx * 0.86, hry * 0.74)
        ramp_ellipse(im, cx, hcy - 0.3, hrx + 0.7, hry + 0.6, ['n1', 'n1', 'n2', 'n3', 'n4'], mask=hood_mask)
        for y in range(int(hcy - hry) - 1, int(hcy + hry) + 2):
            for x in range(SW):
                if not hood_mask(x, y) or not in_ellipse(x, y, cx, hcy - 0.3, hrx + 0.7, hry + 0.6):
                    continue
                if any(not hood_mask(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    px(im, x, y, 'y3' if (x + 0.5 - cx) + (y + 0.5 - hcy) < 0 else 'y4')
        # en spetsig huvtopp
        poly(im, [(cx - 2.5, hcy - hry), (cx + 0.5, hcy - hry - 3.2), (cx + 2.5, hcy - hry + 0.2)], 'n1')
    # ansiktsskiva
    D = sp['disc']
    ecx = 4.0 * s
    ey = hcy + 0.8 * s
    if sp.get('heart'):
        # hjärtformat ansikte: två lober uppe, spets ned mot näbben
        for y in range(int(hcy - hry), int(hcy + hry) + 2):
            for x in range(int(cx - hrx), int(cx + hrx) + 1):
                l1 = in_ellipse(x, y, cx - 3.2, hcy - 0.2, 4.6, 5.0)
                l2 = in_ellipse(x, y, cx + 3.2, hcy - 0.2, 4.6, 5.0)
                tip = (y + 0.5 > hcy) and abs(x + 0.5 - cx) < (hcy + 6.8 - (y + 0.5)) * 1.1
                if (l1 or l2 or tip) and in_ellipse(x, y, cx, hcy, hrx - 0.5, hry + 0.6):
                    px(im, x, y, D[2])
        for y in range(int(hcy - hry), int(hcy + hry) + 2):
            for x in range(int(cx - hrx), int(cx + hrx) + 1):
                l1 = in_ellipse(x, y, cx - 3.2, hcy - 0.2, 3.8, 4.3)
                l2 = in_ellipse(x, y, cx + 3.2, hcy - 0.2, 3.8, 4.3)
                tip = (y + 0.5 > hcy) and abs(x + 0.5 - cx) < (hcy + 5.6 - (y + 0.5)) * 1.0
                if l1 or l2 or tip:
                    px(im, x, y, D[0] if (x + 0.5 - cx) + (y + 0.5 - hcy) < 2 else D[1])
        # mörk kant mitt i hjärtat (fåran ned mot näbben)
        px(im, int(cx), int(hcy - 3), D[2]); px(im, int(cx) - 1, int(hcy - 3), D[2])
    else:
        for side in (-1, 1):
            ellipse(im, cx + side * ecx, ey, 4.2 * s, 4.0 * s, D[2])
        for side in (-1, 1):
            ellipse(im, cx + side * ecx, ey, 3.6 * s, 3.5 * s, D[1])
        ellipse(im, cx - ecx, ey - 0.3, 3.0 * s, 2.8 * s, D[0], mask=lambda x, y: (x + 0.5 - (cx - ecx)) + (y + 0.5 - ey) < 0.5)
    # ögon
    eyes = p.get('eyes', 'open')
    er = 2.7 * s
    for side in (-1, 1):
        ex = cx + side * ecx
        if eyes in ('blink', 'happy'):
            eye_round(im, ex, ey + 0.3, er + 0.2, state=eyes, lid=B[4] if name != 'sno' else 'st5', lid2=D[2])
        else:
            draw_eye6(im, int(round(ex - 3)), int(round(ey - 3)), sp['iris'])
    # näbb
    bc = sp['beak']
    bx, byy = int(cx) - 1, int(ey + 2.2 * s)
    if p.get('beak') == 'open':
        grid(im, bx, byy, ["ab", "rc", "b."], {'a': bc[0], 'b': bc[1], 'c': bc[2], 'r': 'r3'})
    else:
        grid(im, bx, byy, ["ab", "bc", ".c"] if s >= 1 else ["ab", ".c"], {'a': bc[0], 'b': bc[1], 'c': bc[2]})

    # mössa (lärlingen): grön tygmössa med en flik som hänger åt höger
    if sp.get('cap'):
        ctop = hcy - hry - 1.5
        def cap_mask(x, y):
            return y + 0.5 < hcy - hry + 3.6
        ramp_ellipse(im, cx - 0.5, hcy - hry + 3.4, 6.2, 4.6, ['g2', 'g3', 'g4', 'g5', 'g6'], mask=cap_mask)
        # flik och tofs
        poly(im, [(cx + 3, ctop + 1), (cx + 8.5, ctop + 3.5), (cx + 7.0, ctop + 5.2), (cx + 3.5, ctop + 4)], 'g5')
        line(im, int(cx + 4), int(ctop + 2), int(cx + 7), int(ctop + 3), 'g4')
        px(im, int(cx + 8), int(ctop + 5), 'c2'); px(im, int(cx + 9), int(ctop + 5), 'c3')
        px(im, int(cx + 8), int(ctop + 6), 'c4'); px(im, int(cx + 9), int(ctop + 6), 'c4')
        # brätte (vikt kant)
        hline(im, int(cx - 6), int(cx + 5), int(hcy - hry + 3.4), 'g5')
    if sp.get('fluff'):
        # dunig: små tovor på kinderna och sidorna
        for (dx, dy) in [(-hrx - 0.6, 0.5), (hrx - 0.2, 1.5), (-brx - 0.4, 0), (brx - 0.4, 1.5)]:
            yy = hcy + dy if abs(dy) < 1 and dx in (-hrx - 0.6,) else (hcy + dy if abs(dx) > hrx - 1 and dy < 2 and dx < brx - 1 else bcy + dy)
            px(im, int(cx + dx), int(yy), B[2])
    # hammare (mästarmuraren): litet guldhuvud på ett skaft, hålls vid sidan
    if sp.get('mantle'):
        hxp = int(cx + brx - 1) + (0 if wings in ('down', 'out') else 1)
        hyp = int(bcy - 1) - (3 if wings in ('up', 'mid') else 0)
        vline(im, hxp, hyp, hyp + 6, 'e3'); vline(im, hxp + 1, hyp + 1, hyp + 6, 'e4')
        grid(im, hxp - 2, hyp - 2, ["abbbc", "bbbcd"], {'a': 'y1', 'b': 'y2', 'c': 'y3', 'd': 'y4'})
        # mantelns spänne under hakan
        px(im, int(cx), int(hcy + hry - 0.5), 'y2'); px(im, int(cx) - 1, int(hcy + hry - 0.5), 'y3')
    outline(im, 'inkwarm')
    return im


def small_anims(name):
    f = lambda p: small_owl(name, p)
    idle = [f({}), f({'hy': -1, 'breath': 1}), f({'hy': -1, 'breath': 1, 'eyes': 'blink'}), f({})]
    cheer = [f({'squash': 1, 'hy': 1, 'wings': 'out'}),
             f({'by': -2, 'wings': 'up', 'eyes': 'happy', 'beak': 'open', 'hy': -1}),
             f({'by': -1, 'wings': 'mid', 'eyes': 'happy', 'beak': 'open'}),
             f({'squash': 1, 'wings': 'out', 'eyes': 'happy'})]
    return {'idle': idle, 'cheer': cheer}


# ============================================================
#   owl_fly (20 x 16): liten brun uggla som flyger åt höger
# ============================================================
FLY_WINGS = [(-3, -7), (-5, -5), (-7, -1), (-5, 4), (-3, 6), (-6, -3)]
FLY_BOB = [1, 0, 0, -1, -1, 0]


def fly_frame(i):
    im = new(20, 16)
    bob = FLY_BOB[i]
    tx, ty = FLY_WINGS[i]
    sx, sy = 9.5, 7.5 + bob
    # bortre vingen (mörkare, lite förskjuten)
    far = [(sx - 0.5, sy - 0.5), (sx + 2.5, sy), (sx + 1.5 + tx * 0.7, sy + ty * 0.85 - 0.5), (sx - 1 + tx * 0.8, sy + ty * 0.8)]
    poly(im, far, 'o5')
    # stjärt
    poly(im, [(5, 8.5 + bob), (1.5, 9 + bob), (1.5, 11.5 + bob), (5.5, 11 + bob)], 'o4')
    px(im, 2, 10 + bob, 'o5')
    # kropp
    ramp_ellipse(im, 9.0, 9.3 + bob, 5.6, 3.6, ['o2', 'o3', 'o4', 'o5', 'o6'])
    ellipse(im, 10.5, 10.6 + bob, 3.2, 1.8, 'o2')
    # fötter indragna
    px(im, 10, 13 + bob, 'y3'); px(im, 11, 13 + bob, 'y4')
    # huvud
    ramp_ellipse(im, 14.2, 7.0 + bob, 4.0, 3.7, ['o2', 'o3', 'o4', 'o5', 'o6'])
    poly(im, [(11.5, 4 + bob), (12.0, 1.8 + bob), (13.5, 3.8 + bob)], 'o4')       # örontofs
    # ansikte åt höger
    ellipse(im, 15.8, 7.5 + bob, 2.6, 2.6, 'o1')
    grid(im, 15, 6 + bob, ["WP", "PP"], {'W': 'white', 'P': 'ink2'})
    grid(im, 18, 8 + bob, ["a", "b"], {'a': 'c4', 'b': 'o6'})
    # närmre vingen: egen bild med egen mörk kant, läggs över kroppen
    wl = new(20, 16)
    near = [(sx - 2.5, sy + 0.5), (sx + 2.0, sy - 0.5), (sx + 1.0 + tx, sy + ty), (sx - 2.5 + tx, sy + ty + (1 if ty < 0 else -1))]
    poly(wl, near, 'o4')
    line(wl, int(sx + 1.5), int(sy - 0.5), int(sx + 1 + tx), int(sy + ty), 'o2')      # ljus framkant
    line(wl, int(sx + 0.5), int(sy), int(sx + tx * 0.8), int(sy + ty * 0.8), 'o3')
    px(wl, int(sx - 2 + tx), int(sy + ty), 'o6')
    px(wl, int(sx - 1 + tx * 0.6), int(sy + ty * 0.6 + (1 if ty < 0 else -1)), 'o5')
    outline(wl, 'o6')
    im.alpha_composite(wl)
    outline(im, 'inkwarm')
    return im


def fly_frames():
    return [fly_frame(i) for i in range(6)]
