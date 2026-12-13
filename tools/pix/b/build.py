# -*- coding: utf-8 -*-
"""Grafiker B: bygger om alla stenar, effekter och ugglor + manifest-b.json + översiktsbilder.

    python tools/pix/b/build.py
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..'))
from pixlib import *
import stones, fx, owls, previews


def main():
    sprites = {}

    # ---- B1 stenar ----
    e, sf = stones.build()
    sprites.update(e)
    S = stones.SORTS
    preview('b_stones_all', [f for s in S for f in sf[s]] + sf['gold'], scale=6, cols=4, bg='#704b2d')
    preview('b_stones_small', [f for s in S for f in sf[s + '_s']] + sf['gold_s'], scale=8, cols=4, bg='#704b2d')
    boards = previews.stone_boards(sf, S)
    preview('b_board_1', boards[:3], scale=3, cols=3, bg='#3e2a22')
    preview('b_board_2', boards[3:], scale=3, cols=2, bg='#3e2a22')
    preview('b_shelf_small', [previews.shelf_image(sf[s + '_s']) for s in S], scale=4, cols=2, bg='#3e2a22')
    gb = previews.board_image(sf['granit'], seed=5)
    for (x, y) in [(2, 0), (5, 3), (1, 6), (6, 5)]:
        gb.alpha_composite(sf['gold'][0], (8 + x * 16, 8 + y * 16))
    preview('b_board_gold', [gb], scale=3, cols=1, bg='#3e2a22')

    # ---- B2 effekter ----
    e, ff = fx.build()
    sprites.update(e)
    imgs = []
    for k in ['fx_dust', 'fx_spark', 'fx_mortar', 'fx_feather', 'fx_glow', 'fx_bell']:
        imgs += ff[k] + [new(1, 1)] * ((8 - len(ff[k])) % 8)
    preview('b_fx', imgs, scale=6, cols=8, bg='#6b7a8f')
    for k in ['fx_dust', 'fx_spark', 'fx_mortar', 'fx_feather', 'fx_bell']:
        a = list(e[k]['anims'].values())[0]
        gif(k, ff[k], a[2], scale=6)

    # ---- B3 ugglor ----
    frames, anims, A = owls.hoo_build()
    sprites['owl_hoo'] = {'file': save(strip(frames), 'sprites/owl_hoo.png'), 'w': owls.HOO_W, 'h': owls.HOO_H,
                          'frames': len(frames), 'anims': anims}
    rows = []
    for k in anims:
        rows += A[k] + [new(1, 1)] * (6 - len(A[k]))
        gif('owl_hoo_' + k, A[k], anims[k][2], scale=5)
    preview('b_hoo', rows, scale=5, cols=6, bg='#a07fac')

    small_rows = []
    for name in owls.SPECIES:
        sa = owls.small_anims(name)
        fr = sa['idle'] + sa['cheer']
        sprites['owl_' + name] = {'file': save(strip(fr), 'sprites/owl_%s.png' % name), 'w': owls.SW, 'h': owls.SH,
                                  'frames': len(fr), 'anims': {'idle': [0, 4, 4], 'cheer': [4, 4, 8]}}
        gif('owl_%s_idle' % name, sa['idle'], 4)
        gif('owl_%s_cheer' % name, sa['cheer'], 8)
        small_rows += fr
    preview('b_small_owls', small_rows, scale=5, cols=8, bg='#a07fac')

    fl = owls.fly_frames()
    sprites['owl_fly'] = {'file': save(strip(fl), 'sprites/owl_fly.png'), 'w': 20, 'h': 16, 'frames': 6,
                          'anims': {'fly': [0, 6, 10]}}
    preview('b_fly', fl, scale=8, cols=6, bg='#f6b88c')
    gif('owl_fly', fl, 10, scale=6, bg='#f6b88c')

    # helheten i spelstorlek (x2): Hoo bredvid en spelplan och lärlingarna
    scene = new(300, 170, col('k2'))
    scene.alpha_composite(previews.board_image(sf['granit'], seed=7), (4, 4))
    scene.alpha_composite(A['idle'][0], (156, 100))
    for i, name in enumerate(owls.SPECIES):
        scene.alpha_composite(owls.small_anims(name)['idle'][0], (192 + (i % 3) * 34, 8 + (i // 3) * 34))
    for i, k in enumerate(['fx_spark', 'fx_bell', 'fx_feather', 'fx_mortar']):
        scene.alpha_composite(ff[k][min(2, len(ff[k]) - 1)], (200 + i * 22, 90))
    preview('b_scene', [scene], scale=3, cols=1, bg='#403d6c')

    # ---- kontroller ----
    for name, sp in sprites.items():
        im = Image.open(os.path.join(ASSETS, sp['file']))
        n = sp.get('frames', 1)
        assert im.width == sp['w'] * n and im.height == sp['h'], (name, im.size)
        if 'glow' not in name and 'dust' not in name:
            al = set(im.getchannel('A').tobytes())
            assert al <= {0, 255}, (name, al)
    for k, fr in A.items():
        if k != 'cheer':
            assert {bottom_row(f) for f in fr} == {owls.HOO_H - 1}, k

    write_manifest('b', {'sprites': sprites, 'fonts': {}, 'rooms': {}})
    print('manifest-b.json: %d sprites' % len(sprites))
    for n, sp in sprites.items():
        print(' ', n, sp['w'], sp['h'], sp.get('frames', 1), sp.get('anims', ''))


if __name__ == '__main__':
    main()
