# -*- coding: utf-8 -*-
"""Vilka av tecknen som de 15 språken behöver saknas i typsnittens manifest?  python tools/pix/c/teckenkoll.py
Skriver ut de saknade per typsnitt (ska vara tomt) och slutar med kod 1 om något saknas."""
import json, os, sys
BEHOVS = ('àáâãäåæçèéêëìíîïñòóôõöøœùúûüýÿßąćęłńśźżğıİşčďěňřšťůž'
          'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØŒÙÚÛÜÝŸĄĆĘŁŃŚŹŻĞŞČĎĚŇŘŠŤŮŽ'
          '¿¡«»„“”‚‘’…–—·•°€')
rot = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'manifest-c.json')
m = json.load(open(rot, encoding='utf-8'))
fel = 0
for namn, f in m['fonts'].items():
    saknas = [c for c in BEHOVS if c not in f['glyphs']]
    fel += len(saknas)
    print('%s: %d tecken, cap %d, lh %d, saknas: %s' % (namn, len(f['glyphs']), f['cap'], f['lh'], ''.join(saknas) or 'inget'))
sys.exit(1 if fel else 0)
