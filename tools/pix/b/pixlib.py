# -*- coding: utf-8 -*-
"""Egna hjälpmedel för grafiker B (stenar, effekter, ugglor). Bygger på common.py."""
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from common import *  # noqa
from PIL import Image


def mix(a, b, t):
    """Blanda två färger (namn eller tuple), t = 0 -> a, 1 -> b. Ger en mellanton (alfa 255)."""
    a = col(a); b = col(b)
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3)) + (255,)


def alpha(c, a):
    c = col(c)
    return (c[0], c[1], c[2], a)


def ramp_at(base, p):
    """Läs en ton på en ramp (lista av färger ljus->mörk) vid ett decimalindex p."""
    p = max(0.0, min(len(base) - 1.0, p))
    i = int(math.floor(p)); f = p - i
    if i >= len(base) - 1:
        return col(base[-1])
    if f < 1e-6:
        return col(base[i])
    return mix(base[i], base[i + 1], f)


def getpx(im, x, y):
    if 0 <= x < im.width and 0 <= y < im.height:
        return im.getpixel((x, y))
    return (0, 0, 0, 0)


def opaque(im, x, y):
    return getpx(im, x, y)[3] != 0


def hline(im, x0, x1, y, c):
    for x in range(min(x0, x1), max(x0, x1) + 1):
        px(im, x, y, c)


def vline(im, x, y0, y1, c):
    for y in range(min(y0, y1), max(y0, y1) + 1):
        px(im, x, y, c)


def line(im, x0, y0, x1, y1, c):
    dx = abs(x1 - x0); dy = -abs(y1 - y0)
    sx = 1 if x0 < x1 else -1; sy = 1 if y0 < y1 else -1
    err = dx + dy
    while True:
        px(im, x0, y0, c)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy; x0 += sx
        if e2 <= dx:
            err += dx; y0 += sy


def in_ellipse(x, y, cx, cy, rx, ry):
    dx = (x + 0.5 - cx) / rx; dy = (y + 0.5 - cy) / ry
    return dx * dx + dy * dy <= 1.0


def ellipse(im, cx, cy, rx, ry, c, mask=None):
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if in_ellipse(x, y, cx, cy, rx, ry) and (mask is None or mask(x, y)):
                px(im, x, y, c)


LIGHT = (-0.55, -0.62, 0.56)


def shaded_ellipse(im, cx, cy, rx, ry, ramp, cuts=(0.78, 0.55, 0.30, 0.08), light=LIGHT, mask=None, dither=False):
    """Rund yta skuggad som en kula med ljus uppifrån vänster. ramp = färger ljus->mörk (len(cuts)+1)."""
    ln = math.sqrt(sum(v * v for v in light)); L = [v / ln for v in light]
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            nx = (x + 0.5 - cx) / rx; ny = (y + 0.5 - cy) / ry
            d = nx * nx + ny * ny
            if d > 1.0 or (mask is not None and not mask(x, y)):
                continue
            nz = math.sqrt(max(0.0, 1 - d))
            I = nx * L[0] + ny * L[1] + nz * L[2]
            k = len(cuts)
            for i, ct in enumerate(cuts):
                if I >= ct:
                    k = i; break
            if dither and k < len(cuts) and k > 0:
                # lite ordnad dithering vid bandgränsen
                hi = cuts[k - 1]
                if I > hi - 0.04 and (x + y) % 2 == 0:
                    k -= 1
            px(im, x, y, ramp[min(k, len(ramp) - 1)])


def poly(im, pts, c):
    """Fyll en polygon (heltalskoordinater) med pixelcenter-test."""
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    for y in range(int(min(ys)) - 1, int(max(ys)) + 2):
        for x in range(int(min(xs)) - 1, int(max(xs)) + 2):
            if point_in_poly(x + 0.5, y + 0.5, pts):
                px(im, x, y, c)


def point_in_poly(x, y, pts):
    inside = False; n = len(pts); j = n - 1
    for i in range(n):
        xi, yi = pts[i]; xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi:
            inside = not inside
        j = i
    return inside


def shift(im, dx, dy):
    out = new(im.width, im.height)
    out.alpha_composite(im, (0, 0)) if (dx, dy) == (0, 0) else out.paste(im, (dx, dy), im)
    return out


def paste(dst, src, x, y):
    """Lägg src på dst (bara opaka pixlar), klipps i kanten."""
    for yy in range(src.height):
        for xx in range(src.width):
            p = src.getpixel((xx, yy))
            if p[3]:
                px(dst, x + xx, y + yy, p)


def flip(im):
    return im.transpose(Image.FLIP_LEFT_RIGHT)


def bottom_row(im):
    """Lägsta raden med en opak pixel (för fotpunkts-kontroll)."""
    for y in range(im.height - 1, -1, -1):
        for x in range(im.width):
            if im.getpixel((x, y))[3]:
                return y
    return -1


def gif(name, frames, fps, scale=5, bg='#8f9bad'):
    """assets/_preview/<name>.gif: bildrutorna förstorade på en bakgrund, i spelets takt."""
    os.makedirs(PREV, exist_ok=True)
    out = []
    for f in frames:
        b = Image.new('RGBA', f.size, col(bg))
        b.alpha_composite(f)
        b = b.resize((f.width * scale, f.height * scale), Image.NEAREST).convert('RGB')
        out.append(b.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
    p = os.path.join(PREV, name + '.gif')
    out[0].save(p, save_all=True, append_images=out[1:], duration=int(1000 / fps), loop=0, disposal=1)
    return p


def frames_of(strip_im, w):
    return [strip_im.crop((i * w, 0, (i + 1) * w, strip_im.height)) for i in range(strip_im.width // w)]


def clean_alpha(im):
    """Alfa till 0 eller 255 (för bilder som inte ska vara halvgenomskinliga)."""
    a = im.load()
    for y in range(im.height):
        for x in range(im.width):
            p = a[x, y]
            if p[3] and p[3] != 255:
                a[x, y] = (p[0], p[1], p[2], 255 if p[3] >= 128 else 0)
                if p[3] < 128:
                    a[x, y] = (0, 0, 0, 0)
    return im
