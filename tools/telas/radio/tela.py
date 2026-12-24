#!/usr/bin/env python3
"""Tela de carregar (o radio na mesa) e o mostrador da tela de entrar no capitulo: junta as imagens desenhadas no Blender
(cena.py) com o HTML/CSS/JS deste arquivo e escreve no index.html, entre as marcas RADIO.
uso: python3 tools/telas/radio/tela.py <pasta com f_base.png f_a.png f_b.png f_dial.png>
As imagens ficam dentro da pagina porque esta tela aparece antes de qualquer outra coisa chegar da internet."""
import base64, io, re, sys, os
import numpy as np
from PIL import Image, ImageFilter
P = sys.argv[1].rstrip('/') + '/'; A = 'index.html'; L = 1920                      # largura da imagem na pagina
PX0, PX1 = .642, .984                                                             # onde fica a porta na imagem (fracoes da largura)
def abre(n): return Image.open(P + n).convert('RGB')
def grao(im, forca, semente=3):
    r = np.random.default_rng(semente); a = np.asarray(im).astype(np.float32); g = r.normal(0, forca, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a + g * (0.35 + 0.65 * (a.mean(2, keepdims=True) / 255) ** .5), 0, 255).astype(np.uint8))
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()
def uri(b): return 'data:image/webp;base64,' + base64.b64encode(b).decode()
def limpa(im): # tira os pontinhos claros que sobram do desenho, sem borrar
    a = np.asarray(im).astype(np.int16); m = np.asarray(im.filter(ImageFilter.MedianFilter(3))).astype(np.int16); d = np.abs(a - m).max(2, keepdims=True); return Image.fromarray(np.where(d > 16, m, a).astype(np.uint8))
base = limpa(abre('f_base.png')); H = L * 9 // 16; peq = base.resize((L, H), Image.LANCZOS)
x0, x1 = round(PX0 * L), round(PX1 * L); saida = {}
def tom(im): return im
saida["base"] = webp(peq, 80)
# ele na porta: so o pedaco da porta, com as bordas iguais as da imagem de base (sem emenda)
w, h = x1 - x0, H; mx = np.minimum(np.arange(w), np.arange(w)[::-1]) / 14.; masc = np.clip(np.tile(mx, (h, 1)), 0, 1)[..., None]
bn = np.asarray(peq.crop((x0, 0, x1, H))).astype(np.float32)
for k in 'ab':
    f = limpa(abre('f_%s.png' % k)).resize((L, H), Image.LANCZOS).crop((x0, 0, x1, H)); m = np.asarray(f).astype(np.float32) * masc + bn * (1 - masc)
    saida[k] = webp(Image.fromarray(m.astype(np.uint8)).resize((w * 3 // 4, h * 3 // 4), Image.LANCZOS), 72)
d = limpa(abre('f_dial.png')); W, HH = d.size; ox, oy = int(W * .150), int(HH * (1 - .552)); saida['dial'] = webp(d.crop((ox + 66, oy + 44, ox + 1474, oy + 349)).resize((1040, 225), Image.LANCZOS), 72)
for k, v in saida.items(): print(k, len(v) // 1024, 'KB')
aqui = os.path.dirname(os.path.abspath(__file__)) + '/'; t = open(aqui + 'tela.html', encoding='utf-8').read(); t = re.sub(r'<!--.*?-->\n?', '', t, flags=re.S)
s = open(A, encoding='utf-8').read(); textos = sum(len(x) for x in re.findall(r'<script>(.*?)</script>', s, flags=re.S)); t = t.replace('__TAM__', str(textos // 1000 * 1000))
for k in ('base', 'a', 'b', 'dial'): t = t.replace('__%s__' % k.upper(), uri(saida[k]))
ini, fim = '<!-- RADIO: inicio (gerado por tools/telas/radio/tela.py) -->\n', '<!-- RADIO: fim -->\n'
if ini in s: i = s.index(ini); j = s.index(fim) + len(fim); s = s[:i] + ini + t + fim + s[j:]
else: i = s.index('<div id="carregando"'); j = s.index('<div id="girarCel"'); s = s[:i] + ini + t + fim + s[j:]
open(A, 'w', encoding='utf-8').write(s); print('tela de carregar: %d KB no index.html' % (len(t) // 1024))
