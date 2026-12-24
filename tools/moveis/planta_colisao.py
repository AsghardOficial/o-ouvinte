# planta_colisao.py — gera a tabela COLISAO das pecas usadas em motor/56_cheia.js (planta/mao.json = os acertos feitos a mao)
# uso: PECAS=<pastas dos .npz, separadas por :> python3 tools/moveis/planta_colisao.py
import re, json, os, sys
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = ['x']
from planta import *
import caixotes as C
MAO = json.load(open(Q + '/mao.json'))
usa = sorted({r[0] for r in PEC if r[0] != 'tapete'}); T = {}
for n in usa:
    if n in MAO: T[n] = MAO[n]; continue
    if n.startswith('chao'): T[n] = []; continue
    r, q = C.colisao(C.ler(n, PASTAS)); T[n] = r
s = fonte; i = s.find('/*COLISAO*/'); j = s.find('/*fim COLISAO*/')
linhas = []; at = ''
for n in usa:
    if not T[n]: continue
    p = f'"{n}": {json.dumps(T[n])}'
    if len(at) + len(p) > 190: linhas.append(at); at = ''
    at += p + ', '
linhas.append(at.rstrip(', ')); tx = '\n    '.join(q.rstrip() for q in linhas)
open(SRC, 'w', encoding='utf-8').write(s[:i] + '/*COLISAO*/{\n    ' + tx + '\n  }' + s[j:]); print(len(usa), 'pecas diferentes', len(PEC), 'no total')
