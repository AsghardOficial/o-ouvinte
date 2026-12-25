#!/usr/bin/env python3
"""Tela de carregar (a porta de vidro fosco): junta as imagens desenhadas no Blender
(cena.py) com o HTML/CSS/JS deste arquivo e escreve no index.html, entre as marcas PORTA.
uso: python3 tools/telas/porta/tela.py <pasta com f_base.png f_a.png f_b.png>
As imagens ficam dentro da pagina porque esta tela aparece antes de qualquer outra coisa chegar da internet."""
import base64, io, re, sys, os
import numpy as np
from PIL import Image, ImageFilter
P = sys.argv[1].rstrip('/') + '/'; A = 'index.html'; L = 1920                      # largura da imagem na pagina
PX0, PX1, PY0 = .500, .840, .0602                                                  # pedaco que muda quando ele aparece: a porta e a luz no chao
CLARO = [round(255 * (i / 255) ** .82) for i in range(256)] * 3                    # clareia um pouco o escuro: tela de celular fraco come os detalhes
def abre(n): return Image.open(P + n).convert('RGB').point(CLARO)
def grao(im, forca, semente=3):
    r = np.random.default_rng(semente); a = np.asarray(im).astype(np.float32); g = r.normal(0, forca, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a + g * (0.35 + 0.65 * (a.mean(2, keepdims=True) / 255) ** .5), 0, 255).astype(np.uint8))
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()
def uri(b): return 'data:image/webp;base64,' + base64.b64encode(b).decode()
def limpa(im): # tira os pontinhos claros que sobram do desenho, sem borrar
    a = np.asarray(im).astype(np.int16); m = np.asarray(im.filter(ImageFilter.MedianFilter(3))).astype(np.int16); d = np.abs(a - m).max(2, keepdims=True); return Image.fromarray(np.where(d > 16, m, a).astype(np.uint8))
def sombra(im): # o peito e o alto da cabeca encostam tanto que furam o vidro no desenho (ficam lisos e claros): vira sombra, com a mesma ondulacao do vidro
    a = np.asarray(im).astype(np.float32); H, W = a.shape[:2]; r = np.random.default_rng(5); y, x = np.mgrid[0:H, 0:W].astype(np.float32); e = W / 1920
    n = [np.asarray(Image.fromarray(r.normal(0, 1, (H // 7, W // 7)).astype(np.float32)).resize((W, H), Image.BICUBIC)) for _ in (0, 1)]; x += n[0] * 3.2 * e; y += n[1] * 3.2 * e; k = np.ones((H, W), np.float32)
    for cx, cy, rx, ry in ((1318, 316, 31, 57), (1294, 203, 27, 36), (1296, 250, 11, 30)):
        d = np.sqrt(((x - cx * e) / (rx * e)) ** 2 + ((y - cy * e) / (ry * e)) ** 2); k = np.minimum(k, 1 - np.clip((1.2 - d) / .42, 0, 1))
    k = k[..., None]; luz = 1 + .16 * n[0][..., None]; return Image.fromarray((a * k + np.minimum(a, np.array([15., 19., 26.]) * luz) * (1 - k)).astype(np.uint8))
base = limpa(abre('f_base.png')); H = L * 9 // 16; peq = base.resize((L, H), Image.LANCZOS)
x0, x1, y0 = round(PX0 * L), round(PX1 * L), round(PY0 * H); saida = {}
saida['base'] = webp(grao(peq, 1.6), 80)
w, h = x1 - x0, H - y0; mx = np.minimum(np.arange(w), np.arange(w)[::-1]) / 14.; my = np.minimum(np.arange(h) / 14., 1); masc = np.clip(np.minimum(np.tile(mx, (h, 1)), my[:, None]), 0, 1)[..., None]
bn = np.asarray(peq.crop((x0, y0, x1, H))).astype(np.float32)
for k in 'ab':
    f = limpa(abre('f_%s.png' % k)); f = (sombra(f) if k == 'b' else f).resize((L, H), Image.LANCZOS).crop((x0, y0, x1, H)); m = np.asarray(f).astype(np.float32) * masc + bn * (1 - masc)
    saida[k] = webp(grao(Image.fromarray(m.astype(np.uint8)), 1.6), 74)
for k, v in saida.items(): print(k, len(v) // 1024, 'KB')
aqui = os.path.dirname(os.path.abspath(__file__)) + '/'; t = open(aqui + 'tela.html', encoding='utf-8').read(); t = re.sub(r'<!--.*?-->\n?', '', t, flags=re.S)
s = open(A, encoding='utf-8').read(); textos = sum(len(x) for x in re.findall(r'<script>(.*?)</script>', s, flags=re.S)); t = t.replace('__TAM__', str(textos // 1000 * 1000))
for k in ('base', 'a', 'b'): t = t.replace('__%s__' % k.upper(), uri(saida[k]))
ini, fim = '<!-- PORTA: inicio (gerado por tools/telas/porta/tela.py) -->\n', '<!-- PORTA: fim -->\n'
if ini in s: i = s.index(ini); j = s.index(fim) + len(fim); s = s[:i] + ini + t + fim + s[j:]
else: i = s.index('<div id="carregando"'); j = s.index('<div id="girarCel"'); s = s[:i] + ini + t + fim + s[j:]
open(A, 'w', encoding='utf-8').write(s); print('tela de carregar: %d KB no index.html' % (len(t) // 1024))
