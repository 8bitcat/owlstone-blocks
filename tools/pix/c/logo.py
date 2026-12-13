# -*- coding: utf-8 -*-
"""C4: logotypen (Owlstone Blocks) och appikonen (Abbot Hoo över ett huggen stenblock)."""
from lib import *  # noqa
import fonts


# ---------------------------------------------------------------- Abbot Hoos huvud (parametriskt) --
def owl_head(W, H, detail=1):
    """Abbot Hoo framifrån: brun med örontofsar, ljus ansiktsskiva, runda guldglasögon, grå ögonbryn, näbb."""
    im = new(W, H)
    cx = W / 2.0
    cy = H * 0.60
    rx = W * 0.46
    ry = H * 0.40
    ex = W * 0.215           # ögonens avstånd från mitten
    ey = H * 0.56
    R = W * 0.175            # glasögonglasets radie

    def inhead(x, y):
        X, Y = x + 0.5, y + 0.5
        if ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1:
            return True
        # örontofsar: trianglar uppåt-utåt
        for s in (-1, 1):
            tx = cx + s * rx * 0.92; ty = H * 0.05
            bx0 = cx + s * rx * 0.35; bx1 = cx + s * rx * 0.88
            by = cy - ry * 0.75
            # punkt i triangel (tx,ty),(bx0,by),(bx1,by)
            def sign(p1, p2, p3):
                return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1])
            p = (X, Y); a = (tx, ty); b = (bx0, by); c = (bx1, by + ry * 0.25)
            d1 = sign(p, a, b); d2 = sign(p, b, c); d3 = sign(p, c, a)
            neg = d1 < 0 or d2 < 0 or d3 < 0; pos = d1 > 0 or d2 > 0 or d3 > 0
            if not (neg and pos):
                return True
        return False

    eyes = [(cx - ex, ey), (cx + ex, ey)]
    for y in range(H):
        for x in range(W):
            if not inhead(x, y):
                continue
            X, Y = x + 0.5, y + 0.5
            u = (X - cx) / rx; v = (Y - cy) / ry
            c = 'o4'
            if u + v < -0.55:
                c = 'o3'
            if u * 0.6 + v > 0.75 or u > 0.82:
                c = 'o5'
            # fjäderstreck i pannan
            if detail and -0.35 < u < 0.35 and -0.95 < v < -0.55 and (x + y) % 3 == 0 and x % 2 == 0:
                c = 'o5'
            # ansiktsskiva
            dmin = min(math.hypot(X - e[0], Y - e[1]) for e in eyes)
            if dmin < R * 1.5:
                c = 'o2' if dmin < R * 1.32 else 'o3'
                if Y > ey + R * 0.9 and abs(X - cx) < R * 0.7:
                    c = 'o2'
            px(im, x, y, c)
    # skägg/bröst under näbben (grått)
    for y in range(H):
        for x in range(W):
            X, Y = x + 0.5, y + 0.5
            if Y > ey + R * 1.05 and abs(X - cx) < R * (0.9 + (Y - ey - R) / H * 2.2) and getp(im, x, y)[3]:
                d = abs(X - cx) / R
                px(im, x, y, 'm3' if (x + y // 2) % 3 else 'm4')
                if d > 0.95:
                    px(im, x, y, 'm4')
    # ögonbryn (grå, buskiga, snett uppåt utåt) – ett per öga
    for s_ in (-1, 1):
        bx = cx + s_ * ex
        n = max(3, int(R * 1.5))
        for k in range(n):
            t = k / (n - 1)
            X = bx - s_ * R * 0.35 + s_ * t * R * 1.25
            Y = ey - R * 1.18 - math.sin(math.pi * t) * R * 0.28 - (1 - t) * R * 0.08
            px(im, int(X), int(Y), 'm2' if t < 0.7 else 'm3')
            if R > 5:
                px(im, int(X), int(Y) - 1, 'm1' if t < 0.5 else 'm2')
                px(im, int(X), int(Y) + 1, 'm4')
    # glasögon
    for (ex0, ey0) in eyes:
        for y in range(H):
            for x in range(W):
                X, Y = x + 0.5, y + 0.5
                d = math.hypot(X - ex0, Y - ey0)
                lit = ((ex0 - X) + (ey0 - Y)) / max(d, 0.01)
                if R < d <= R + 1 and getp(im, x, y)[3] and R > 4:
                    px(im, x, y, 'o5')
                elif R - 1.25 < d <= R:
                    px(im, x, y, 'y2' if lit > 0.5 else 'y3' if lit > -0.5 else 'y4')
                elif d <= R - 1.25:
                    # ögat: krämvit med stor mörk pupill
                    pdx = X - (ex0 + (0.35 if ex0 < cx else -0.1) * R * 0.25)
                    pdy = Y - (ey0 + R * 0.08)
                    pr = math.hypot(pdx, pdy)
                    if pr < R * 0.5:
                        c = 'ink'
                    elif pr < R * 0.62:
                        c = 'y4'
                    else:
                        c = 'c1' if Y < ey0 + R * 0.35 else 'c3'
                    px(im, x, y, c)
        # blänk i pupillen och på glaset
        gx = int(ex0 + (0.35 if ex0 < cx else -0.1) * R * 0.25 - R * 0.22)
        gy = int(ey0 + R * 0.08 - R * 0.22)
        px(im, gx, gy, 'white')
        if R > 5:
            px(im, gx + 1, gy, 'white'); px(im, gx, gy + 1, 'white')
        px(im, int(ex0 - R * 0.62), int(ey0 - R * 0.62), 'y1')
    # bryggan mellan glasen
    for x in range(int(cx - ex + R - 1), int(cx + ex - R + 1.5)):
        px(im, x, int(ey - R * 0.35), 'y3')
        if R > 5:
            px(im, x, int(ey - R * 0.35) - 1, 'y2')
    # näbb
    bw = max(2, int(R * 0.55))
    by0 = int(ey + R * 0.55)
    bl = max(3, int(R * 0.85))
    for k in range(bl):
        half = bw * (1 - k / bl)
        for x in range(int(cx - half), int(cx + half + 0.999)):
            px(im, x, by0 + k, 'y3' if x < cx else 'y4')
    px(im, int(cx) - 1, by0, 'y2')
    outline(im, 'inkwarm')
    return im


# ---------------------------------------------------------------- logotyp ------------------------
def word_mask(name, text, scale, extra=0):
    fim, meta, info = fonts.FONTS[name]
    w = sum((meta[c][1] + extra) if c != ' ' else info['space'] for c in text)
    m = [[False] * (w * scale) for _ in range(info['h'] * scale)]
    x0 = 0
    for c in text:
        if c == ' ':
            x0 += info['space']; continue
        gx, gw = meta[c]
        for yy in range(info['h']):
            for xx in range(gw):
                if fim.getpixel((gx + xx, yy))[3]:
                    for sy in range(scale):
                        for sx in range(scale):
                            m[yy * scale + sy][(x0 + xx) * scale + sx] = True
        x0 += gw + extra
    return m, info


def crop_mask(m):
    ys = [y for y in range(len(m)) if any(m[y])]
    xs = [x for x in range(len(m[0])) if any(m[y][x] for y in range(len(m)))]
    return [row[xs[0]:xs[-1] + 1] for row in m[ys[0]:ys[-1] + 1]]


def stone_word(m, seed=3, moss_at=()):
    """Fyll en mask med huggen granit (fas, mejselmärken, mossa), guldkant och mörk kontur. Marginal 3 px."""
    rnd = random.Random(seed)
    hh = len(m); w = len(m[0])
    P = 3
    im = new(w + 2 * P, hh + 2 * P + 1)

    def M(x, y):
        return 0 <= y < hh and 0 <= x < w and m[y][x]
    for y in range(hh):
        for x in range(w):
            if not m[y][x]:
                continue
            t = y / hh
            c = 'st2' if t < 0.3 else 'st3' if t < 0.72 else 'st4'
            if 0.25 < t < 0.35 and (x + y) % 2 == 0:
                c = 'st3'
            if 0.68 < t < 0.78 and (x + y) % 2 == 0:
                c = 'st4' if c == 'st3' else 'st3'
            if not M(x - 1, y) or not M(x, y - 1):
                c = 'st1'
            elif not M(x + 1, y) or not M(x, y + 1):
                c = 'st5'
            elif not M(x + 1, y + 1):
                c = 'st4'
            px(im, x + P, y + P, c)
    # mejselmärken
    for _ in range(int(w * hh / 55)):
        x = rnd.randrange(w); y = rnd.randrange(hh)
        if all(M(x + k, y + k) and M(x + k - 1, y + k) and M(x + k, y + k - 1) and M(x + k + 1, y + k + 1)
               for k in range(2)):
            px(im, x + P, y + P, 'st4'); px(im, x + 1 + P, y + 1 + P, 'st4')
            px(im, x + 1 + P, y + P, 'st1')
    # mossa på ovansidor
    for (mx0, mx1) in moss_at:
        for x in range(mx0, mx1):
            ys = [y for y in range(hh) if M(x, y)]
            if not ys:
                continue
            top = ys[0]
            n = 1 + (rnd.random() < 0.55) + (rnd.random() < 0.25)
            for k in range(n):
                if M(x, top + k):
                    px(im, x + P, top + k + P, ['g3', 'g4', 'g5'][min(k, 2)] if k else ('g2' if rnd.random() < 0.4 else 'g3'))
    # guldkant och kontur
    gold = new(im.width, im.height)
    a = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            if a.getpixel((x, y))[3]:
                continue
            nb = [(dx, dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if getp(a, x + dx, y + dy)[3]]
            if nb:
                # granne till höger/nedan = vi ligger uppe/vänster om stenen = ljus sida
                lit = any(d in ((1, 0), (0, 1)) for d in nb)
                px(gold, x, y, 'y2' if lit else 'y4')
    im.alpha_composite(gold)
    outline(im, 'ink')
    # skugga en pixel nedåt
    sh = new(im.width, im.height)
    for y in range(im.height - 1):
        for x in range(im.width):
            if im.getpixel((x, y))[3] and not im.getpixel((x, y + 1))[3]:
                px(sh, x, y + 1, 'ink2')
    sh.alpha_composite(im)
    return sh


def gold_word(text, extra=1):
    m, info = word_mask('big', text, 1, extra)
    m = crop_mask(m)
    hh = len(m); w = len(m[0])
    im = new(w + 4, hh + 5)
    for y in range(hh):
        for x in range(w):
            if m[y][x]:
                c = 'y2'
                if y <= 1:
                    c = 'y1'
                elif y >= hh - 3:
                    c = 'y3'
                if y == hh - 1:
                    c = 'y4'
                px(im, x + 2, y + 2, c)
    outline(im, 'inkwarm')
    sh = new(im.width, im.height)
    for y in range(im.height - 1):
        for x in range(im.width):
            if im.getpixel((x, y))[3] and not im.getpixel((x, y + 1))[3]:
                px(sh, x, y + 1, 'ink2')
    sh.alpha_composite(im)
    return sh


def logo():
    W, H = 190, 70
    m, info = word_mask('big', 'Owlstone', 2, extra=1)
    m = crop_mask(m)
    o_w = 18  # O:ets bredd i masken
    word = stone_word(m, seed=7, moss_at=[(2, 8), (40, 46), (74, 80), (118, 126)])
    blocks = gold_word('Blocks', extra=1)
    head = owl_head(34, 30)
    TOP = 22
    total_h = TOP + word.height - 2 + blocks.height
    y0 = (H - total_h) // 2
    x0 = (W - word.width) // 2
    im = new(W, H)
    # huvudet bakom O:et
    ox = x0 + 3 + o_w // 2
    im.alpha_composite(head, (ox - head.width // 2, y0))
    im.alpha_composite(word, (x0, y0 + TOP))
    # vingspetsar som håller i O:ets överkant
    for s in (-1, 1):
        wx = ox + s * 8 - (3 if s < 0 else 0)
        wing = matgrid([".oo.", "oooo", "oooo", ".o.o"], fix={'o': 'o4'}, outline_c='inkwarm')
        px(wing, 2, 1, 'o3'); px(wing, 3, 2, 'o3')
        im.alpha_composite(wing, (wx - 1, y0 + TOP))
    bx = x0 + word.width - blocks.width - 2
    im.alpha_composite(blocks, (bx, y0 + TOP + word.height - 2))
    return im


# ---------------------------------------------------------------- appikon -----------------------
def appicon_small():
    S = 64
    im = Image.new('RGBA', (S, S), col('ink'))
    cx, cy = 32, 27
    bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    bands = [(21, 'k2'), (25, 'k3'), (28.5, 'k4'), (32, 'k5'), (37, 'k6'), (99, 'ink')]
    for y in range(S):
        for x in range(S):
            r = math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.05)
            thr = (bayer[y % 4][x % 4] + 0.5) / 16
            c = 'ink'
            for i, (rr, cc) in enumerate(bands):
                if r < rr:
                    prev = bands[i - 1][0] if i else 0
                    f = (r - prev) / (rr - prev)
                    nxt = bands[i + 1][1] if i + 1 < len(bands) else cc
                    c = nxt if f > 0.6 + 0.4 * thr else cc
                    break
            px(im, x, y, c)
    # stenblocket
    bx0, by0, bx1, by1 = 6, 45, 58, 62
    blk = new(S, S)
    rnd = random.Random(11)
    for y in range(by0, by1 + 1):
        for x in range(bx0, bx1 + 1):
            if (x in (bx0, bx1)) and (y in (by0, by1)):
                continue
            c = 'st3'
            if y <= by0 + 1:
                c = 'st1' if y == by0 else 'st2'
            elif y >= by1 - 1:
                c = 'st5'
            elif x == bx0:
                c = 'st2'
            elif x == bx1:
                c = 'st4'
            elif y > by0 + 10:
                c = 'st4' if (x + y) % 2 == 0 and y > by0 + 12 else 'st3'
            px(blk, x, y, c)
    # fogar / mejselmärken
    for (x, y) in [(14, 50), (15, 51), (16, 52), (40, 49), (41, 50), (48, 55), (49, 56), (24, 56), (25, 57),
                   (33, 52), (34, 53)]:
        px(blk, x, y, 'st5'); px(blk, x + 1, y, 'st2')
    # mossa längs ovankanten och i hörnet
    for x in range(bx0, bx1 + 1):
        if rnd.random() < 0.55 or x < bx0 + 9 or x > bx1 - 6:
            px(blk, x, by0, 'g3' if rnd.random() < 0.6 else 'g2')
            if rnd.random() < 0.5 or x < bx0 + 6:
                px(blk, x, by0 + 1, 'g4')
                if rnd.random() < 0.35:
                    px(blk, x, by0 + 2, 'g5')
    for (x, y, c) in [(bx0, 48, 'g4'), (bx0, 49, 'g5'), (bx0 + 1, 48, 'g3'), (bx0, 50, 'g4'), (bx0 + 1, 51, 'g5'),
                      (bx1, 47, 'g4'), (bx1, 48, 'g5')]:
        px(blk, x, y, c)
    outline(blk, 'inkstone')
    # huvudet
    head = owl_head(52, 46)
    im.alpha_composite(head, (6, 2))
    im.alpha_composite(blk)
    # vingspetsar över stenens kant
    for wx in (12, 46):
        wing = matgrid([".oooo.", "oooooo", "oooooo", ".o.o.."], fix={'o': 'o4'}, outline_c='inkwarm')
        im.alpha_composite(wing, (wx - 1, 42))
    return im.convert('RGB')


def build():
    out = {}
    lg = logo()
    out['logo'] = (lg, {'file': save(lg, 'ui/logo.png'), 'w': lg.width, 'h': lg.height})
    small = appicon_small()
    big = small.resize((1024, 1024), Image.NEAREST)
    p = os.path.join(ASSETS, 'ui', 'appicon.png')
    big.save(p)
    out['appicon'] = (small, {'file': 'ui/appicon.png', 'w': 1024, 'h': 1024})
    # förhandsvisning i hemskärmsstorlek: 60 och 120 px (utjämnad nedskalning som iOS gör)
    os.makedirs(PREV, exist_ok=True)
    sheet = Image.new('RGB', (60 + 120 + 64 * 3 + 40, 200), h('#7d8aa0'))
    sheet.paste(big.resize((60, 60), Image.LANCZOS), (10, 10))
    sheet.paste(big.resize((120, 120), Image.LANCZOS), (80, 10))
    sheet.paste(small.resize((192, 192), Image.NEAREST), (210, 4))
    sheet.save(os.path.join(PREV, 'appicon_small.png'))
    return out
