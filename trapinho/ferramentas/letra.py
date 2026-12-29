#!/usr/bin/env python3
"""Desenha a letra do Trapinho (feita de quadradinhos, com todos os acentos do portugues)
e grava fontes/letra.css, com a fonte embutida.   Precisa: pip install fonttools brotli"""
import base64, io, os, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

AQUI = os.path.dirname(os.path.abspath(__file__)); C = 100          # C = um quadradinho; 8 por "em"
G = {}                                                              # letra -> (linha de cima, linhas)
def m(txt, topo=0):
    for par in txt.strip().split('\n'):
        k, *l = par.split(); G[k] = (topo, l)
m('''
A .###. #...# #...# ##### #...# #...# #...#
B ####. #...# #...# ####. #...# #...# ####.
C .###. #...# #.... #.... #.... #...# .###.
D ####. #...# #...# #...# #...# #...# ####.
E ##### #.... #.... ####. #.... #.... #####
F ##### #.... #.... ####. #.... #.... #....
G .###. #...# #.... #.### #...# #...# .###.
H #...# #...# #...# ##### #...# #...# #...#
I ### .#. .#. .#. .#. .#. ###
J ..### ...#. ...#. ...#. ...#. #..#. .##..
K #...# #..#. #.#.. ##... #.#.. #..#. #...#
L #... #... #... #... #... #... ####
M #...# ##.## #.#.# #.#.# #...# #...# #...#
N #...# ##..# ##..# #.#.# #..## #..## #...#
O .###. #...# #...# #...# #...# #...# .###.
P ####. #...# #...# ####. #.... #.... #....
Q .###. #...# #...# #...# #.#.# #..#. .##.#
R ####. #...# #...# ####. #.#.. #..#. #...#
S .#### #.... #.... .###. ....# ....# ####.
T ##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..
U #...# #...# #...# #...# #...# #...# .###.
V #...# #...# #...# #...# #...# .#.#. ..#..
W #...# #...# #...# #.#.# #.#.# #.#.# .#.#.
X #...# #...# .#.#. ..#.. .#.#. #...# #...#
Y #...# #...# .#.#. ..#.. ..#.. ..#.. ..#..
Z ##### ....# ...#. ..#.. .#... #.... #####
0 .###. #...# #...# #.#.# #...# #...# .###.
1 .#. ##. .#. .#. .#. .#. ###
2 .###. #...# ....# ..##. .#... #.... #####
3 .###. #...# ....# ..##. ....# #...# .###.
4 ...#. ..##. .#.#. #..#. ##### ...#. ...#.
5 ##### #.... ####. ....# ....# #...# .###.
6 .###. #.... #.... ####. #...# #...# .###.
7 ##### ....# ...#. ..#.. ..#.. ..#.. ..#..
8 .###. #...# #...# .###. #...# #...# .###.
9 .###. #...# #...# .#### ....# ....# .###.
b #.... #.... ####. #...# #...# #...# ####.
d ....# ....# .#### #...# #...# #...# .####
f ..# .#. ### .#. .#. .#. .#.
h #.... #.... ####. #...# #...# #...# #...#
i # . # # # # #
j ..# ... ..# ..# ..# ..# ..# ..# ##.
k #... #... #..# #.#. ##.. #.#. #..#
l #. #. #. #. #. #. .#
! # # # # # . #
? .###. #...# ....# ..##. ..#.. ..... ..#..
/ ..# ..# .#. .#. .#. #.. #..
( .# #. #. #. #. #. .#
) #. .# .# .# .# .# #.
% ##..# ##..# ...#. ..#.. .#... #..## #..##
& .##.. #..#. #..#. .##.. #.#.# #..#. .##.#
# .#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.
[ ## #. #. #. #. #. ##
] ## .# .# .# .# .# ##
''')
m('''
t .#. ### .#. .#. .#. ..#
''', 1)
m('''
a .###. ....# .#### #...# .####
c .### #... #... #... .###
e .###. #...# ##### #.... .###.
g .#### #...# #...# #...# .#### ....# .###.
m ##.#. #.#.# #.#.# #.#.# #.#.#
n ####. #...# #...# #...# #...#
o .###. #...# #...# #...# .###.
p ####. #...# #...# #...# ####. #.... #....
q .#### #...# #...# #...# .#### ....# ....#
r #.# ##. #.. #.. #..
s .### #... .##. ...# ###.
u #...# #...# #...# #...# .####
v #...# #...# #...# .#.#. ..#..
w #.#.# #.#.# #.#.# #.#.# .#.#.
x #...# .#.#. ..#.. .#.#. #...#
y #...# #...# #...# #...# .#### ....# .###.
z ##### ...#. ..#.. .#... #####
× #...# .#.#. ..#.. .#.#. #...#
+ ..#.. ..#.. ##### ..#.. ..#..
→ ..#.. ...#. ##### ...#. ..#..
← ..#.. .#... ##### .#... ..#..
↑ ..#.. .###. #.#.# ..#.. ..#..
↓ ..#.. ..#.. #.#.# .###. ..#..
< ..# .#. #.. .#. ..#
> #.. .#. ..# .#. #..
''', 2)
m('''
: # . . #
; .# .. .. .# #.
''', 3)
m('- ###', 4); m('– ####', 4); m('— #####', 4); m('= #### .... ####', 3); m('. #', 6); m(', .# #.', 6); m('… #.#.#', 6); m('· #', 4); m('• .#. ### .#.', 3); m('_ #####', 7)
m("' # #"); m('" #.# #.#'); m('* #.# .#. #.#', 1); m('° .#. #.# .#.'); m('º .#. #.# .#. ... ###'); m('ª .## #.# .## ... ###'); m('“ #.# #.#'); m('” #.# #.#'); m('‘ # #'); m('’ # #')
m('♥ .#.#. ##### ##### .###. ..#..', 1); m('★ ..#.. ..#.. ##### .###. .#.#.', 1)
G['ı'] = (2, ['#'] * 5)
ACENTO = {'´': ['.#', '#.'], '`': ['#.', '.#'], '^': ['.#.', '#.#'], '~': ['.#.#', '#.#.'], '¨': ['#.#']}
def junta(base, ac):
    t, l = G[base]; a = ACENTO[ac]; w = max(len(l[0]), len(a[0])); pad = lambda s, W: '.' * ((W - len(s) + (ac == '´')) // 2) + s + '.' * (W - len(s) - (W - len(s) + (ac == '´')) // 2)
    return (t - len(a) - 1, [pad(s, w) for s in a] + ['.' * w] + [pad(s, w) for s in l])
for novo, (b, a) in {'á': 'a´', 'à': 'a`', 'â': 'a^', 'ã': 'a~', 'é': 'e´', 'ê': 'e^', 'í': 'ı´', 'ó': 'o´', 'ô': 'o^', 'õ': 'o~', 'ú': 'u´', 'ü': 'u¨', 'Á': 'A´', 'À': 'A`', 'Â': 'A^', 'Ã': 'A~', 'É': 'E´', 'Ê': 'E^', 'Í': 'I´', 'Ó': 'O´', 'Ô': 'O^', 'Õ': 'O~', 'Ú': 'U´', 'Ü': 'U¨', 'ñ': 'n~'}.items(): G[novo] = junta(b, a)
for novo, b in (('ç', 'c'), ('Ç', 'C')): t, l = G[b]; w = len(l[0]); G[novo] = (t, l + ['..#' + '.' * (w - 3), '.#.' + '.' * (w - 3)])

def contornos(topo, linhas):
    """bordas do desenho em voltas fechadas (por fora num sentido, furos no outro)"""
    on = {(x, y + topo) for y, l in enumerate(linhas) for x, ch in enumerate(l) if ch == '#'}; segs = {}
    for x, y in on:
        for (dx, dy), a, b in (((0, -1), (x, y), (x + 1, y)), ((1, 0), (x + 1, y), (x + 1, y + 1)), ((0, 1), (x + 1, y + 1), (x, y + 1)), ((-1, 0), (x, y + 1), (x, y))):
            if (x + dx, y + dy) not in on: segs.setdefault(a, []).append(b)
    voltas = []
    while segs:
        ini = min(segs); p = ini; ant = None; v = []
        while True:
            ops = segs[p]; k = 0
            if len(ops) > 1 and ant:                                # quina com quina: vira para o mesmo desenho
                d = (p[0] - ant[0], p[1] - ant[1]); k = next((i for i, o in enumerate(ops) if (o[0] - p[0], o[1] - p[1]) == (-d[1], d[0])), 0)
            q = ops.pop(k)
            if not ops: del segs[p]
            v.append(p); ant, p = p, q
            if p == ini: break
        n = len(v); voltas.append([v[i] for i in range(n) if (v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]) != (v[(i + 1) % n][0] - v[i][0], v[(i + 1) % n][1] - v[i][1])])
    return voltas

nomes = ['.notdef', 'space']; cmap = {32: 'space', 0xA0: 'space'}; desenhos = {}; larg = {'.notdef': (600, 0), 'space': (400, 0)}
def pena(topo, l):
    p = TTGlyphPen(None)
    for v in contornos(topo, l):
        for i, (x, y) in enumerate(v): (p.lineTo if i else p.moveTo)((x * C, (7 - y) * C))
        p.closePath()
    return p.glyph()
desenhos['.notdef'] = pena(0, ['####', '#..#', '#..#', '#..#', '#..#', '#..#', '####']); desenhos['space'] = TTGlyphPen(None).glyph()
for ch, (t, l) in G.items():
    n = 'u%04X' % ord(ch); nomes.append(n); cmap[ord(ch)] = n; desenhos[n] = pena(t, l); larg[n] = ((len(l[0]) + 1) * C, 0)
cmap[0x2212] = cmap[0x2010] = cmap[0xAD] = cmap[ord('-')]
fb = FontBuilder(8 * C, isTTF=True); fb.setupGlyphOrder(nomes); fb.setupCharacterMap(cmap); fb.setupGlyf(desenhos)
fb.setupHorizontalMetrics({n: (larg[n][0], desenhos[n].xMin if getattr(desenhos[n], 'numberOfContours', 0) else 0) for n in nomes}); fb.setupHorizontalHeader(ascent=900, descent=-200)
fb.setupNameTable({'familyName': 'Trapinho', 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=900, sTypoDescender=-200, sTypoLineGap=0, usWinAscent=1000, usWinDescent=200, sxHeight=500, sCapHeight=700); fb.setupPost()
fb.font.flavor = 'woff2'; b = io.BytesIO(); fb.save(b); d = b.getvalue()
with open(os.path.join(AQUI, '..', 'fontes', 'letra.css'), 'w', encoding='utf8') as f:
    f.write('/* feito por ferramentas/letra.py: nao mexa aqui */\n@font-face{font-family:"Trapinho";src:url(data:font/woff2;base64,%s) format("woff2");font-display:block}\n' % base64.b64encode(d).decode())
print(f'{len(nomes)} letras, {len(d)} bytes'); 
