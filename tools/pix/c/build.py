# -*- coding: utf-8 -*-
"""Bygger all grafik i del C (gränssnitt, ikoner, typsnitt, logotyp, appikon) och assets/manifest-c.json.

    python tools/pix/c/build.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from lib import *  # noqa
import fonts, panels, icons, logo, mock


def main():
    sprites = {}
    font_meta = fonts.build_all()
    for name, (im, d) in panels.build().items():
        sprites[name] = d
    ic = icons.build()
    for n, im in ic.items():
        sprites[n] = {'file': save(im, 'ui/icons/%s.png' % n), 'w': 16, 'h': 16}
    for name, (im, d) in logo.build().items():
        sprites[name] = d
    write_manifest('c', {'sprites': sprites, 'fonts': font_meta})
    mock.all_previews(ic)
    print('del C klar: %d sprites, %d ikoner, 3 typsnitt' % (len(sprites), len(ic)))


if __name__ == '__main__':
    main()
