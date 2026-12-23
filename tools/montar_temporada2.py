#!/usr/bin/env python3
"""Junta os arquivos de temporada2/*.js (em ordem) dentro do index.html, entre os marcadores TEMPORADA2.

O jogo continua sendo um arquivo so (index.html); os fontes da Temporada 2 (o shopping) ficam em temporada2/.
O bloco entra logo antes do bloco da Temporada 3 (PARTE2), depois do motor do jogo.
Uso:  python3 tools/montar_temporada2.py
"""
import glob
import os
import sys

sys.dont_write_bytecode = True
from compacta import compacta  # noqa: E402

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INI, FIM = '<!-- TEMPORADA2: inicio (gerado por tools/montar_temporada2.py) -->', '<!-- TEMPORADA2: fim -->'
ANTES = '<!-- PARTE2: inicio'


def main():
    arqs = sorted(glob.glob(os.path.join(RAIZ, 'temporada2', '*.js')))
    partes = []
    for a in arqs:
        with open(a, encoding='utf-8') as f:
            txt = f.read()
        if '</script' in txt:
            raise SystemExit(f'{a}: nao pode ter </script>')
        partes.append(compacta(os.path.basename(a), txt).rstrip() + '\n')
    bloco = INI + '\n<script>\n' + '\n'.join(partes) + '</script>\n' + FIM
    p = os.path.join(RAIZ, 'index.html')
    with open(p, encoding='utf-8') as f:
        html = f.read()
    if INI in html:
        a = html.index(INI)
        b = html.index(FIM) + len(FIM)
        html = html[:a] + bloco + html[b:]
    elif ANTES in html:
        i = html.index(ANTES)
        html = html[:i] + bloco + '\n' + html[i:]
    else:
        i = html.rindex('</body>')
        html = html[:i] + bloco + '\n' + html[i:]
    with open(p, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{len(arqs)} arquivos, {sum(len(x) for x in partes) // 1024} KB')


if __name__ == '__main__':
    main()
