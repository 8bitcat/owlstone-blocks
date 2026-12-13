# -*- coding: utf-8 -*-
"""Grafiker A – bygger om allt: himlen, kullarna, kullen, de 12 rummen (färdig/ruin/skiss), byggnadsställningen,
hissen, ramarna, rutorna, hyllan och guldskenet. Skriver assets/manifest-a.json och översiktsbilder i assets/_preview/.

    python tools/pix/a/build.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from common import *  # noqa
from lib import *  # noqa
import env, board
from roombuild import build_rooms, ORDER
from rooms import ROOMS
from compose import scene, save_scene


def main():
    S = {}

    def spr(name, im, rel, **kw):
        save(im, rel)
        e = {'file': rel, 'w': kw.pop('w', im.width), 'h': kw.pop('h', im.height)}
        e.update(kw)
        S[name] = e

    # ---------- himmel och kullar ----------
    sky = env.bg_sky(); night = env.bg_sky_night(); hills = env.bg_hills(); hill = env.hill()
    spr('bg_sky', sky, 'abbey/bg_sky.png')
    spr('bg_sky_night', night, 'abbey/bg_sky_night.png')
    spr('bg_hills', hills, 'abbey/bg_hills.png')
    spr('hill', hill, 'abbey/hill.png')

    # ---------- byggnadsställning och hiss ----------
    sc = board.scaffold()
    spr('scaffold', sc, 'abbey/scaffold.png')
    hf = [board.hoist_frame(0), board.hoist_frame(1)]
    spr('hoist', strip(hf), 'abbey/hoist.png', w=12, h=28, frames=2, anims={'sway': [0, 2, 2]})

    # ---------- rummen ----------
    rooms = build_rooms()
    pos = {}
    for rid, _, _ in ROOMS:
        d = rooms[rid]
        spr('room_' + rid, d['done'], 'abbey/room_%s.png' % rid, w=d['w'], h=d['h'], frames=2, anims={'lit': [0, 2, 3]})
        spr('room_' + rid + '_ruin', d['ruin'], 'abbey/room_%s_ruin.png' % rid)
        spr('room_' + rid + '_sketch', d['sketch'], 'abbey/room_%s_sketch.png' % rid)
        pos[rid] = d['pos']

    # ---------- ramen, rutorna, hyllan ----------
    for srt in board.SORTS:
        spr('frame_' + srt, board.frame(srt), 'board/frame_%s.png' % srt, slice=12)
    cells = [board.cell(srt, 40 + i) for i, srt in enumerate(board.SORTS)]
    spr('cell', strip(cells), 'board/cell.png', w=16, h=16, frames=5)
    spr('shelf', board.shelf(), 'board/shelf.png', slice=8)
    spr('slot_glow', board.slot_glow(), 'board/slot_glow.png')

    write_manifest('a', {
        'sprites': S,
        'fonts': {},
        'rooms': {'order': ORDER, 'area': [240, 150], 'pos': pos},
    })

    # ---------- översikter ----------
    save_scene('abbey_done', scene(sky, hills, hill, rooms, 'done'), 3)
    save_scene('abbey_ruin', scene(sky, hills, hill, rooms, 'ruin'), 3)
    save_scene('abbey_half', scene(sky, hills, hill, rooms, 'half', 0.55, scaffold=sc, hoist=hf[0]), 3)
    save_scene('abbey_night', scene(night, hills, hill, rooms, 'done'), 3)
    imgs = []
    for rid, _, _ in ROOMS:
        imgs += [rooms[rid]['f0'], rooms[rid]['ruin'], rooms[rid]['sketch']]
    preview('a_rooms', imgs, scale=3, cols=6, bg='#dc8f8d')
    preview('a_env', [sky, night, hills, hill], scale=2, cols=2, bg='#2b2a3a')
    preview('a_board', [board.frame(s_) for s_ in board.SORTS] + cells + [board.shelf(), board.slot_glow(), sc] + hf,
            scale=5, cols=5, bg='#2b2a3a')
    # spelplanen som den ser ut: ram utdragen till 152 + 8x8 rutor, per stensort
    boards = []
    for i, srt in enumerate(board.SORTS):
        boards.append(board_preview(board.frame(srt), cells[i]))
    preview('a_boards', boards, scale=2, cols=3, bg='#403d6c')
    # GIF:ar
    gif('hoist', hf, 6)
    gif('room_bikupa', [rooms['bikupa']['f0'], rooms['bikupa']['f1']], 4)
    gif('room_refektorium', [rooms['refektorium']['f0'], rooms['refektorium']['f1']], 4)
    print('klart:', len(S), 'sprites')


def nine(im, sl, W, H):
    """Rita 9-slice utdragen till W x H (som spelet)."""
    w, h = im.size
    out = new(W, H)
    cw, ch = w - 2 * sl, h - 2 * sl
    tw, th = W - 2 * sl, H - 2 * sl
    parts = [(0, sl, 0, sl), (sl, w - sl, sl, W - sl), (w - sl, w, W - sl, W)]
    partsy = [(0, sl, 0, sl), (sl, h - sl, sl, H - sl), (h - sl, h, H - sl, H)]
    for (sx0, sx1, dx0, dx1) in parts:
        for (sy0, sy1, dy0, dy1) in partsy:
            piece = im.crop((sx0, sy0, sx1, sy1)).resize((dx1 - dx0, dy1 - dy0), Image.NEAREST)
            out.alpha_composite(piece, (dx0, dy0))
    return out


def board_preview(fr, cell):
    W = 128 + 24
    out = new(W, W)
    for j in range(8):
        for i in range(8):
            out.alpha_composite(cell, (12 + i * 16, 12 + j * 16))
    out.alpha_composite(nine(fr, 12, W, W), (0, 0))
    return out


def gif(name, frames, scale):
    os.makedirs(PREV, exist_ok=True)
    fr = []
    for f in frames:
        bg = new(f.width, f.height, h('#dc8f8d'))
        bg.alpha_composite(f)
        fr.append(bg.resize((f.width * scale, f.height * scale), Image.NEAREST).convert('RGB'))
    fr[0].save(os.path.join(PREV, name + '.gif'), save_all=True, append_images=fr[1:], duration=333, loop=0)


if __name__ == '__main__':
    main()
