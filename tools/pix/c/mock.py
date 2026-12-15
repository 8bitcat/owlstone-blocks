# -*- coding: utf-8 -*-
"""Förhandsvisningar för del C: meny-mock, typsnittsprov, ikonark."""
from lib import *  # noqa
import fonts, panels


def spr(name):
    return panels.SPR[name][0]


def nine_s(name, w, hh):
    im, d = panels.SPR[name]
    return nine(im, d.get('slice', 0), w, hh, d.get('tile', False))


def center_text(dst, font, s, cx, y, color, shadow=None):
    tw, _ = fonts.text_size(font, s)
    fonts.draw_text(dst, font, s, cx - tw // 2, y, color, shadow)


def sky(w, hh):
    im = new(w, hh)
    bands = ['k6', 'k5', 'k4', 'k3', 'k2', 'k1']
    for y in range(hh):
        t = y / hh * (len(bands) - 1)
        i = int(t); f = t - i
        for x in range(w):
            thr = ((x % 2) * 2 + (y % 2) * 3 + (x // 2 % 2)) / 6
            c = bands[min(i + (1 if f > thr + 0.08 else 0), len(bands) - 1)]
            px(im, x, y, c)
    return im


def button_with_text(dst, kind, x, y, w, label, font='med', down=False, color='ink'):
    name = 'btn_' + kind + ('_down' if down else '')
    b = nine_s(name, w, 22)
    dst.alpha_composite(b, (x, y))
    info = fonts.FONTS[font][2]
    face_top = y + (3 if down else 1)
    face_h = 15
    ty = face_top + (face_h - info['cap']) // 2 - (info['base'] - info['cap'])
    center_text(dst, font, label, x + w // 2, ty, color)


def menu_mock(icons=None):
    W, H = 220, 420
    im = sky(W, H)
    # stentavlan
    im.alpha_composite(nine_s('panel_stone', 200, 214), (10, 34))
    # trärubrik med gyllene initial
    im.alpha_composite(nine_s('panel_wood', 150, 24), (35, 20))
    ini = spr('initial').copy()
    bi = fonts.FONTS['big'][2]
    tw, _ = fonts.text_size('big', 'D')
    fonts.draw_text(ini, 'big', 'D', 11 - tw // 2 + 1, 11 - bi['base'] + bi['cap'] // 2 + 1, 'y2', shadow='y5')
    im.alpha_composite(ini, (30, 21))
    fonts.draw_text(im, 'big', 'agens pussel', 54, 21 + 12 - bi['base'] + bi['cap'] // 2 + 1, 'c1', shadow='inkwarm')
    # text i mitten
    center_text(im, 'med', 'Kapellet är 64 % klart', 110, 58, 'ink')
    # mätaren
    im.alpha_composite(nine_s('bar_bg', 150, 10), (35, 74))
    im.alpha_composite(nine_s('bar_fill', int(150 * 0.64), 10), (35, 74))
    center_text(im, 'small', '1 280 / 2 000', 110, 86, 'st5')
    # tre knappar
    button_with_text(im, 'gold', 35, 102, 150, 'Spela', font='big')
    button_with_text(im, 'stone', 35, 130, 150, 'Dagens pussel')
    button_with_text(im, 'moss', 35, 158, 150, 'Återställ köp', down=True)
    button_with_text(im, 'slate', 35, 186, 72, 'Butik', color='c1')
    button_with_text(im, 'parch', 113, 186, 72, 'Kista')
    # rund knapp + fack + prick
    im.alpha_composite(spr('btn_round'), (22, 214))
    im.alpha_composite(spr('btn_round_down'), (48, 214))
    if icons:
        im.alpha_composite(icons['gear'], (26, 217))
        im.alpha_composite(icons['pause'], (52, 218))
    im.alpha_composite(spr('slot'), (120, 216))
    im.alpha_composite(spr('slot_sel'), (142, 216))
    im.alpha_composite(spr('slot'), (164, 216))
    im.alpha_composite(spr('dot'), (178, 213))
    # bricka med siffra
    bd = nine_s('badge', 16, 9)
    im.alpha_composite(bd, (80, 218))
    fonts.draw_text(im, 'small', '12', 83, 218 + 1 - 2 + 1, 'white')
    # gåvokort (sju i rad)
    xs = 3
    kinds = ['card_taken', 'card_taken', 'card_today', 'card', 'card', 'card']
    for i, k in enumerate(kinds):
        im.alpha_composite(spr(k), (xs, 262))
        center_text(im, 'small', str(i + 1), xs + 14, 266, 'ink' if k != 'card_taken' else 'st2')
        if icons and k != 'card_taken':
            im.alpha_composite(icons['mortar' if i % 2 else 'coin'], (xs + 6, 278))
        xs += 30
    im.alpha_composite(spr('card_big'), (xs, 254))
    center_text(im, 'small', '7', xs + 18, 259, 'ink')
    if icons:
        im.alpha_composite(icons['chest'], (xs + 10, 274))
    # vimpel + flikar + pratbubbla
    rb = nine_s('ribbon', 120, 14)
    im.alpha_composite(rb, (50, 306))
    center_text(im, 'med', 'Nytt rekord!', 110, 306, 'c1')
    im.alpha_composite(nine_s('tab_sel', 60, 16), (20, 330))
    im.alpha_composite(nine_s('tab', 60, 16), (82, 330))
    im.alpha_composite(nine_s('panel_parch', 180, 40), (20, 345))
    center_text(im, 'med', 'Stenar', 50, 332, 'ink')
    center_text(im, 'med', 'Ramar', 112, 332, 'st1')
    center_text(im, 'med', 'Mästarmurarens kista', 110, 358, 'ink')
    center_text(im, 'small', 'Återställ köp', 110, 371, 'c6')
    im.alpha_composite(nine_s('bubble', 120, 26), (70, 388))
    im.alpha_composite(spr('bubble_tail'), (82, 411))
    fonts.draw_text(im, 'med', 'Hoo! Bra jobbat.', 78, 393, 'ink')
    im.alpha_composite(nine_s('panel_dark', 50, 20), (10, 392))
    fonts.draw_text(im, 'small', 'Sparat', 18, 397, 'c1')
    return im


def text_ol(dst, font, s, x, y, color, ol='ink'):
    """Text med mörk kontur runt om (så som spelet bör rita guldtext på den ljusa stentavlan)."""
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (1, 1), (-1, 1), (1, -1), (-1, -1), (0, 2), (1, 2), (-1, 2)):
        fonts.draw_text(dst, font, s, x + dx, y + dy, ol)
    fonts.draw_text(dst, font, s, x, y, color)


def font_preview():
    W, H = 250, 300
    im = sky(W, H)
    im.alpha_composite(nine_s('panel_stone', 236, 148), (7, 4))
    y = 13
    text_ol(im, 'big', 'Owlstone Blocks', 18, y, 'y2'); y += 18
    text_ol(im, 'big', 'Dagens pussel', 18, y, 'y2'); y += 18
    text_ol(im, 'big', 'Mästarmurarens kista', 18, y, 'y2'); y += 18
    text_ol(im, 'med', 'Kapellet är 64 % klart', 18, y, 'y2'); y += 12
    text_ol(im, 'med', 'Återställ köp · Play · Daily Puzzle', 18, y, 'y2'); y += 12
    fonts.draw_text(im, 'med', 'Kapellet är 64 % klart (mörk text)', 18, y, 'ink'); y += 11
    text_ol(im, 'small', 'Siffror: 1 280  64 %  0123456789', 18, y, 'y2'); y += 10
    fonts.draw_text(im, 'small', 'Återställ köp  Dagens pussel  ÅÄÖ åäö', 18, y, 'ink'); y += 9
    im.alpha_composite(nine_s('panel_parch', 236, 140), (7, 156))
    y = 166
    fonts.draw_text(im, 'big', 'Owlstone Blocks', 18, y, 'ink'); y += 17
    fonts.draw_text(im, 'big', 'Play  1 280', 18, y, 'ink'); y += 17
    fonts.draw_text(im, 'med', 'Kapellet är 64 % klart', 18, y, 'ink'); y += 11
    fonts.draw_text(im, 'med', 'Dagens pussel · Daily Puzzle', 18, y, 'ink'); y += 11
    fonts.draw_text(im, 'med', 'Mästarmurarens kista', 18, y, 'ink'); y += 11
    fonts.draw_text(im, 'med', 'Återställ köp «Play» – 1 280 €', 18, y, 'inkwarm'); y += 11
    fonts.draw_text(im, 'small', 'Kapellet är 64 % klart · 1 280', 18, y, 'ink'); y += 9
    fonts.draw_text(im, 'small', 'Owlstone Blocks · Play · Daily Puzzle', 18, y, 'c6'); y += 9
    return im


SPRAKPROV = [
    'Größe Straße · Où ça? Garçon, cœur · ¿Qué? ¡Señor!',
    'Zażółć gęślą jaźń · ŁÓDŹ ŻÓŁW · Pijamalı şoför',
    'Příliš žluťoučký kůň úpěl ďábelské ódy · DŮM ŤUK',
    'İSTANBUL ĞÜŞÇ · Ærø Øl · não, maçã · „Hoo“ ‚à‘ 5°',
    'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØŒÙÚÛÜÝŸ',
    'àáâãäåæçèéêëìíîïñòóôõöøœùúûüýÿß',
    'ĄĆĘŁŃŚŹŻĞİŞČĎĚŇŘŠŤŮŽ ąćęłńśźżğışčďěňřšťůž',
]


def sprak_preview():
    """Tecknen för de 15 språken i alla tre typsnitten, på pergament och stentavla (c_fonts_sprak)."""
    W = 440
    rows = []
    for f in ('big', 'med', 'small'):
        for s in SPRAKPROV:
            rows.append((f, s))
    lh = {'big': 17, 'med': 12, 'small': 10}
    H = sum(lh[f] for f, _ in rows) + 20
    im = new(W, H * 2)
    for k, (bg, col, ol) in enumerate((('panel_parch', 'ink', None), ('panel_stone', 'y2', 'ink'))):
        im.alpha_composite(nine_s(bg, W, H), (0, k * H))
        y = k * H + 10
        for f, s in rows:
            if ol:
                text_ol(im, f, s, 10, y, col, ol)
            else:
                fonts.draw_text(im, f, s, 10, y, col)
            y += lh[f]
    return im


def icon_sheet(ic):
    names = list(ic)
    cols = 12
    rows = (len(names) + cols - 1) // cols
    W = cols * 20 + 8
    im = new(W, rows * 20 * 2 + 16)
    im.alpha_composite(nine_s('panel_stone', W, rows * 20 + 8), (0, 0))
    im.alpha_composite(nine_s('panel_parch', W, rows * 20 + 8), (0, rows * 20 + 8))
    for k, n in enumerate(names):
        x = 5 + 20 * (k % cols); y = 4 + 20 * (k // cols)
        im.alpha_composite(ic[n], (x, y))
        im.alpha_composite(ic[n], (x, y + rows * 20 + 8))
    return im


def all_previews(ic):
    save_prev(menu_mock(ic), 'c_menu_mock', 3)
    save_prev(font_preview(), 'c_fonts', 3)
    save_prev(sprak_preview(), 'c_fonts_sprak', 3)
    save_prev(icon_sheet(ic), 'c_icons', 4)
    lg = panels and None
    import logo as L
    bg = sky(220, 90)
    bg.alpha_composite(L.logo(), (15, 10))
    save_prev(bg, 'c_logo', 4)
    preview('c_panels', [v[0] for v in panels.SPR.values()], scale=5, cols=8, bg='#a07fac')
