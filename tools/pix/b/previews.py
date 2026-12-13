# -*- coding: utf-8 -*-
"""Översiktsbilder för granskning: spelplan med blandade nyanser, hyllan med små block."""
from pixlib import *

# En påhittad spelplan: bokstav = ett block, '.' = tom ruta
BOARD = [
    "AABBBCDD",
    "AAB.CCDD",
    "EEE.CF..",
    "GHHHIFFJ",
    "GH.IIKKJ",
    "GLLMMKKJ",
    "NNLMM.OO",
    "NN..PPPO",
]


def color_blocks(board, n=4, seed=0):
    """Ge varje block en nyans 0-3 så att grannblock (oftast) skiljer sig, som i spelet."""
    import random
    rnd = random.Random(seed)
    ids = sorted({c for row in board for c in row if c != '.'})
    nb = {i: set() for i in ids}
    for y in range(8):
        for x in range(8):
            a = board[y][x]
            if a == '.':
                continue
            for dx, dy in ((1, 0), (0, 1)):
                if x + dx < 8 and y + dy < 8:
                    b = board[y + dy][x + dx]
                    if b != '.' and b != a:
                        nb[a].add(b); nb[b].add(a)
    shade = {}
    for i in ids:
        opts = [k for k in range(n) if all(shade.get(j) != k for j in nb[i])]
        shade[i] = rnd.choice(opts or list(range(n)))
    return shade


def bed(x, y):
    """Enkel provisorisk tom ruta (den riktiga 'cell' ritas av grafiker A)."""
    im = new(16, 16, col('c5'))
    for i in range(16):
        px(im, i, 0, 'c4'); px(im, 0, i, 'c4'); px(im, i, 15, 'c6'); px(im, 15, i, 'c6')
    if (x + y) % 3 == 0:
        px(im, 6, 7, 'c6'); px(im, 10, 9, 'c4')
    return im


def board_image(stone_frames, seed=0, board=BOARD):
    shade = color_blocks(board, seed=seed)
    W = 128 + 16
    im = new(W, W, col('e4'))
    rect(im, 0, 0, W, 2, 'e2'); rect(im, 0, 0, 2, W, 'e2'); rect(im, 0, W - 2, W, 2, 'e6'); rect(im, W - 2, 0, 2, W, 'e6')
    for y in range(8):
        for x in range(8):
            b = board[y][x]
            cell = bed(x, y) if b == '.' else stone_frames[shade[b]]
            im.alpha_composite(cell, (8 + x * 16, 8 + y * 16))
    return im


def stone_boards(frames, sorts, extra=None):
    """En spelplan per stensort, sida vid sida (plus guldstenar insprängda i den sista)."""
    imgs = []
    for i, s in enumerate(sorts):
        imgs.append(board_image(frames[s], seed=i + 3))
    return imgs


PIECES = [
    ["XXX", "X..", "..."],
    ["XXX", ".X.", "..."],
    ["XX.", "XX.", "..."],
    ["XXX", "XXX", "XXX"],
    ["X..", "X..", "X.."],
    [".XX", "XX.", "..."],
]


def shelf_image(small_frames):
    im = new(3 * 30 + 6, 30, col('e3'))
    rect(im, 0, 26, im.width, 4, 'e5')
    for k, pc in enumerate(PIECES[:3]):
        v = k % 4
        for y, row in enumerate(pc):
            for x, ch in enumerate(row):
                if ch == 'X':
                    im.alpha_composite(small_frames[v], (4 + k * 30 + x * 8, 2 + y * 8))
    return im
