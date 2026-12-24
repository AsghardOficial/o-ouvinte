# pinturas atras do vidro (como nos radios antigos): vidro rubi com filete de ouro, mostrador em branco, olho magico
# uso: python3 tools/telas/kit/pintura.py <pasta de saida/>
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = sys.argv[1]; R = np.random.default_rng(11)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def ruido(h, w, esc, oit=4):
    o = np.zeros((h, w), np.float32); a = 1; s = 0
    for k in range(oit):
        n = max(2, int(h / esc * 2 ** k)); m = max(2, int(w / esc * 2 ** k)); g = Image.fromarray((R.random((min(n, h), min(m, w))) * 255).astype('u1')).resize((w, h), Image.BICUBIC); o += np.asarray(g, np.float32) / 255 * a; s += a; a *= .55
    return o / s
def salva(nome, rgb): Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype('u1')).save(S + nome)
def filete(w, h, k, d, q, larg):
    """linha fina recuada d px, com degrau art deco de q px nos cantos (k = escala)"""
    im = Image.new('L', (w * k, h * k), 0); g = ImageDraw.Draw(im); a, b, c, e = d, d, w - d, h - d
    p = [(a + q, b), (c - q, b), (c - q, b + q), (c, b + q), (c, e - q), (c - q, e - q), (c - q, e), (a + q, e), (a + q, e - q), (a, e - q), (a, b + q), (a + q, b + q), (a + q, b)]
    g.line([(x * k, y * k) for x, y in p], fill=255, width=max(1, round(larg * k)), joint='curve'); return np.asarray(im, np.float32) / 255
# ---------------- vidro rubi: 366 x 70 (k = 4)
k = 4; w, h = 366, 70; y, x = np.mgrid[0:h * k, 0:w * k].astype(np.float32) / k; v = y / h; bx = np.minimum(x, w - x)
def rubi(nome, f, ouro):
    luz = .34 + .78 * np.exp(-((v - .86) / .46) ** 2) + .10 * np.exp(-((v - .10) / .22) ** 2); luz *= .42 + .58 * sm(0, 34, bx); luz *= .55 + .45 * sm(0, 9, np.minimum(y, h - y)); n = ruido(h * k, w * k, 60) * .10 + .95; luz = luz * n * f
    c = np.stack([.62 * luz, .030 * luz + .10 * np.clip(luz - .75, 0, 1), .028 * luz + .02 * np.clip(luz - .75, 0, 1)], -1)
    l = filete(w, h, k, 8, 7, 1.1); o = np.array([.86, .60, .27]) * ouro; g = np.asarray(Image.fromarray((l * 255).astype('u1')).filter(ImageFilter.GaussianBlur(.6)), np.float32) / 255; c = c * (1 - g[..., None]) + o * g[..., None] * (.75 + .35 * (1 - v))[..., None]; salva(nome, c)
rubi('rubi.png', 1.0, .82); rubi('rubi2.png', 1.75, 1.15)
# ---------------- mostrador em branco (vidro creme com duas lampadas atras): 930 x 92 (k = 3)
k = 3; w, h = 930, 92; y, x = np.mgrid[0:h * k, 0:w * k].astype(np.float32) / k; u = x / w; v = y / h; b = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y))
luz = .70 + .20 * np.exp(-((v - .92) / .55) ** 2); luz *= .60 + .40 * sm(0, 12, b); luz *= .82 + .18 * sm(0, 60, np.minimum(x, w - x)); mancha = ruido(h * k, w * k, 130, 5); luz *= .93 + .12 * mancha
c = np.stack([1.06 * luz, .905 * luz ** 1.13, .66 * luz ** 1.42], -1); suj = np.clip(ruido(h * k, w * k, 40, 6) * 1.7 - .95, 0, 1) * (1 - sm(0, 26, b)) * .55; c *= (1 - suj)[..., None] * np.array([1, .93, .84]) + suj[..., None] * 0
l = filete(w, h, k, 6, 0, .9); c = c * (1 - .62 * l[..., None]) + np.array([.30, .16, .05]) * .62 * l[..., None]; salva('mostr.png', c)
print('pinturas prontas')
# regua fina: o mesmo vidro creme, 316 x 30 (k = 4)
k = 4; w, h = 316, 30; y, x = np.mgrid[0:h * k, 0:w * k].astype(np.float32) / k; v = y / h; b = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); luz = .74 + .18 * np.exp(-((v - .95) / .6) ** 2); luz *= .66 + .34 * sm(0, 6, b); luz *= .94 + .10 * ruido(h * k, w * k, 60, 4); salva('regua.png', np.stack([1.06 * luz, .905 * luz ** 1.13, .66 * luz ** 1.42], -1))
# ambar: a tecla acesa por tras (lampada embaixo no meio), 192 x 56
k = 4; w, h = 192, 56; y, x = np.mgrid[0:h * k, 0:w * k].astype(np.float32) / k; u, v = x / w, y / h; b = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); luz = .50 + .50 * np.exp(-(((u - .5) / .62) ** 2 + ((v - .80) / .72) ** 2)); luz *= .38 + .62 * sm(0, 13, b); luz *= .97 + .05 * ruido(h * k, w * k, 50, 4); salva('ambar.png', np.stack([1.02 * luz, .60 * luz ** 1.35, .185 * luz ** 1.9], -1))
# ---------------- letreiro talhado: altura = distancia ate a borda da letra (quina no meio, como letra esculpida)
import os
from PIL import ImageFont
from scipy import ndimage as nd
F = os.environ.get('RADIO', './'); k = 6; w, h = 640, 132; fo = ImageFont.truetype(F + 'titulo.ttf', 112 * k); base = 100; esp = 5.5
def medir(s): return [(c, fo.getlength(c) / k) for c in s]
a, b = medir('O OUV'), medir('NTE'); vao = 30; tot = sum(l for _, l in a) + esp * (len(a) - 1) + vao + sum(l for _, l in b) + esp * (len(b) - 1)
im = Image.new('L', (w * k, h * k), 0); g = ImageDraw.Draw(im); x = (w - tot) / 2
for c, l in a: g.text((x * k, base * k), c, font=fo, fill=255, anchor='ls'); x += l + esp
x += vao - esp; pont = x - vao / 2
for c, l in b: g.text((x * k, base * k), c, font=fo, fill=255, anchor='ls'); x += l + esp
m = np.asarray(im) > 127; d = nd.distance_transform_edt(m) / k; d = nd.gaussian_filter(d, .28 * k) * m; alt = np.minimum(d, 9.5) * .82
np.save(S + 'letreiro_alt.npy', alt[::3, ::3].astype('f4')); Image.fromarray((nd.gaussian_filter(m.astype('f4'), .16 * k)[::2, ::2] * 255).astype('u1')).save(S + 'letreiro_masc.png')
print('letreiro: ponteiro em %.4f da largura, letras de %.1f a %.1f px de altura em %d' % (pont / w, base - np.where(m.any(1))[0].max() / k, base - np.where(m.any(1))[0].min() / k, h))
