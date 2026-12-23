#!/usr/bin/env python3
"""Junta os arquivos de parte2/*.js (em ordem) dentro do index.html, entre os marcadores PARTE2.

O jogo continua sendo um arquivo so (index.html); os fontes da Parte 2 ficam organizados em parte2/.
Uso:  python3 tools/montar_parte2.py
"""
import glob
import json
import os
import sys

sys.dont_write_bytecode = True
from compacta import compacta  # noqa: E402

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INI, FIM = '<!-- PARTE2: inicio (gerado por tools/montar_parte2.py) -->', '<!-- PARTE2: fim -->'


def main():
    arqs = sorted(glob.glob(os.path.join(RAIZ, 'parte2', '*.js')))
    partes = []
    for a in arqs:
        with open(a, encoding='utf-8') as f:
            txt = f.read()
        if '</script' in txt:
            raise SystemExit(f'{a}: nao pode ter </script>')
        partes.append(compacta(os.path.basename(a), txt).rstrip() + '\n')
    info = os.path.join(RAIZ, 'assets', 'p2', 'info.json')
    if os.path.exists(info):  # duracoes das vozes e tempos das fitas (gerado por tools/gerar_vozes_p2.py)
        with open(info, encoding='utf-8') as f:
            partes.append('J.p2.p2info = ' + f.read().strip() + ';\n')
    # pontos de loop dos sons da Parte 2 e dos sons do jogo principal que ela reaproveita
    sons = {}
    for arq, so in ((os.path.join(RAIZ, 'assets', 'som', 'sons.json'), ('chuva', 'vento', 'respiracao', 'tensao')), (os.path.join(RAIZ, 'assets', 'p2', 'som', 'sons.json'), None)):
        if os.path.exists(arq):
            with open(arq, encoding='utf-8') as f:
                for k, v in json.load(f).items():
                    if 'loop' in v and (so is None or k in so):
                        sons[k] = {'loop': v['loop']}
    partes.append('J.p2.p2sons = ' + json.dumps(sons, separators=(',', ':')) + ';\n')
    bloco = INI + '\n<script>\n' + '\n'.join(partes) + '</script>\n' + FIM
    p = os.path.join(RAIZ, 'index.html')
    with open(p, encoding='utf-8') as f:
        html = f.read()
    if INI in html:
        a = html.index(INI)
        b = html.index(FIM) + len(FIM)
        html = html[:a] + bloco + html[b:]
    else:
        i = html.rindex('</body>')
        html = html[:i] + bloco + '\n' + html[i:]
    with open(p, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{len(arqs)} arquivos, {sum(len(x) for x in partes) // 1024} KB')


if __name__ == '__main__':
    main()
