# -*- coding: utf-8 -*-
"""Sammansatta översiktsbilder av klostret på kullen (som spelet ritar det)."""
from lib import *  # noqa
from roombuild import ORDER

GROUND = 236  # klosterytans nederkant i översikten (som spelets "ground")


def scene(sky, hills, hill_im, rooms, state, half_frac=0.5, cur=None, scaffold=None, hoist=None, night=False):
    W, H = 264, 340
    im = new(W, H, h(P['g5']))
    im.alpha_composite(sky, (0, 0))
    im.alpha_composite(hills, (0, GROUND - hills.height + 30))
    im.alpha_composite(hill_im, (0, GROUND - 14))
    ax, ay = (W - 240) // 2, GROUND - 150
    ids = list(ORDER)
    seq = ['kapell', 'ortagard', 'bibliotek', 'refektorium', 'skriptorium', 'bageri', 'sovsal', 'korsgang', 'bikupa',
           'porthus', 'observatorium', 'klocktorn']
    for rid in ids:
        d = rooms[rid]
        x, y = ax + d['pos'][0], ay + d['pos'][1]
        i = seq.index(rid)
        if state == 'done':
            fr = 1
        elif state == 'ruin':
            fr = 0
        else:
            fr = 1 if i < 6 else (half_frac if i == 6 else 0)
        if fr >= 1:
            im.alpha_composite(d['f0'], (x, y))
            continue
        im.alpha_composite(d['ruin'], (x, y))
        if fr > 0:
            hh = int(round(d['h'] * fr)); top = d['h'] - hh
            part = d['f0'].crop((0, top, d['w'], d['h']))
            im.alpha_composite(part, (x, y + top))
            if scaffold is not None:
                for sx in range(0, d['w'], 16):
                    piece = scaffold.crop((0, 0, min(16, d['w'] - sx), scaffold.height))
                    im.alpha_composite(piece, (x + sx, y + top - 10))
            if hoist is not None:
                im.alpha_composite(hoist, (x + d['w'] - 4, max(y - 6, y + top - 26)))
        if state == 'half' and i == 7:
            sk = d['sketch']
            im.alpha_composite(sk, (x, y))
    return im


def save_scene(name, im, scale=3):
    import os
    os.makedirs(PREV, exist_ok=True)
    im.resize((im.width * scale, im.height * scale), Image.NEAREST).convert('RGB').save(os.path.join(PREV, name + '.png'))
