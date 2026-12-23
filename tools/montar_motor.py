#!/usr/bin/env python3
"""Junta os arquivos de motor/*.js (em ordem) dentro do index.html, entre os marcadores MOTOR.

O jogo continua sendo um arquivo so (index.html); os modulos novos do motor (video, luz, mao, loja...) ficam em motor/.
O bloco entra logo depois do bloco efeitos.js: assim todos os modulos do jogo ja podem usar o que esta aqui.
Uso:  python3 tools/montar_motor.py
"""
import glob
import os
import sys

sys.dont_write_bytecode = True
from compacta import compacta  # noqa: E402

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INI, FIM = '<!-- MOTOR: inicio (gerado por tools/montar_motor.py) -->', '<!-- MOTOR: fim -->'
DEPOIS = '// efeitos.js —'


def main():
    arqs = sorted(glob.glob(os.path.join(RAIZ, 'motor', '*.js')))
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
    else:
        i = html.index('</script>', html.index(DEPOIS)) + len('</script>')
        html = html[:i] + '\n' + bloco + html[i:]
    with open(p, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{len(arqs)} arquivos, {sum(len(x) for x in partes) // 1024} KB')


if __name__ == '__main__':
    main()
