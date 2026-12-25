#!/usr/bin/env python3
"""Fotos das telas de capitulo e de vitoria.

Uso: python3 tools/telas/exportar.py <pasta das fotos>
Le <id>.png/.jpg (16:9), grava assets/telas/<id>.webp (1600 px) e as miniaturas (480 px) dentro de
motor/44_telas_dados.js (J.FOTOS_TELA), que ja vao no index.html e aparecem na hora, ate sem internet.
"""
import base64, io, os, re, sys
from PIL import Image, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
IDS = ['c1', 'c2', 'c3', 'c4', 't2c1', 't3', 'solo', 'colecao', 'colecao2']
pasta = sys.argv[1]; destino = os.path.join(RAIZ, 'assets', 'telas'); os.makedirs(destino, exist_ok=True)


def cabe(im, alvo, q0, q1):
    """maior qualidade (webp) que cabe em `alvo` bytes"""
    melhor = None
    while q0 <= q1:
        q = (q0 + q1) // 2; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); d = b.getvalue()
        if len(d) <= alvo or melhor is None: melhor = (q, d)
        if len(d) <= alvo: q0 = q + 1
        else: q1 = q - 1
    return melhor


linhas = []; ARQ = os.path.join(RAIZ, 'motor', '44_telas_dados.js'); tem = dict(re.findall(r"^  (\w+): '([^']+)'", open(ARQ, encoding='utf-8').read(), re.M)) if os.path.exists(ARQ) else {} # foto que nao veio na pasta: fica a que ja estava
for i in IDS:
    f = next((os.path.join(pasta, i + e) for e in ('.png', '.jpg') if os.path.exists(os.path.join(pasta, i + e))), None)
    if not f:
        if i in tem: linhas.append("  %s: '%s'" % (i, tem[i]))
        print('fica a de antes' if i in tem else 'falta', i); continue
    im = Image.open(f).convert('RGB'); w, h = im.size; a = round(w * 9 / 16)
    if abs(a - h) > 2: y = (h - a) // 2; im = im.crop((0, y, w, y + a))
    g = im.resize((1600, 900), Image.LANCZOS); q, d = cabe(g, 165000, 40, 88); open(os.path.join(destino, i + '.webp'), 'wb').write(d)
    p = im.resize((480, 270), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.35)); q2, d2 = cabe(p, 8800, 20, 80)
    linhas.append("  %s: 'data:image/webp;base64,%s'" % (i, base64.b64encode(d2).decode())); print(i, im.size, 'grande', len(d), 'q', q, '| mini', len(d2), 'q', q2)
open(os.path.join(RAIZ, 'motor', '44_telas_dados.js'), 'w').write('// motor/44_telas_dados.js — miniaturas das fotos das telas (gerado por tools/telas/exportar.py; nao editar a mao)\nwindow.J = window.J || {};\nJ.FOTOS_TELA = {\n' + ',\n'.join(linhas) + '\n};\n')
