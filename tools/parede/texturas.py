# texturas.py — superficie do tijolo velho (repete sem emenda) e as marcas de garra. saida: um json com as imagens em base64
# uso: python3 tools/parede/texturas.py saida.json [pasta para ver]
import sys, io, json, base64, os
import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from PIL import Image
R = np.random.default_rng(12); N = 512
def ruido(s, sx=None):
    a = R.standard_normal((N, N)); a = gaussian_filter(a, (s, sx or s), mode='wrap'); return (a - a.mean()) / a.std()
sv = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
fbm = sum(ruido(s) * w for s, w in ((60, 1.0), (28, .7), (13, .5), (6, .34), (3, .2), (1.4, .13)))
fbm = (fbm - fbm.mean()) / fbm.std()
furos = sv(ruido(2.3) + 0.35 * ruido(16), 1.75, 2.45); furao = sv(ruido(5.2) + 0.5 * ruido(30), 2.0, 2.7) * (0.75 + 0.25 * ruido(2))
areia = ruido(0.85); grao = sv(ruido(1.5), 2.0, 2.7); pedrinha = sv(ruido(3.4), 2.35, 2.9)
arrasto = ruido(1.1, 34) * 0.6 + ruido(2.6, 60) * 0.7              # riscos de quando o barro foi cortado
dobra = 1 - np.abs(ruido(9, 22)); dobra = sv(dobra, 0.90, 1.0) * sv(ruido(26), 0.1, 0.9)   # dobras do barro
rach = 1 - np.abs(ruido(20)); rach = sv(rach, 0.972, 0.998) * sv(ruido(40), 0.5, 1.2)
alt = 0.42 * fbm + 0.10 * areia + 0.22 * arrasto - 2.3 * furos - 3.6 * furao - 1.1 * dobra - 2.6 * rach + 0.8 * grao + 1.5 * pedrinha
alt = gaussian_filter(alt, 0.55, mode='wrap')
gx = (np.roll(alt, -1, 1) - np.roll(alt, 1, 1)) * 0.5; gy = (np.roll(alt, -1, 0) - np.roll(alt, 1, 0)) * 0.5
f = 0.62; n = np.stack([-gx * f, gy * f, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)   # (y para cima)
nor = (n * 0.5 + 0.5) * 255
fuligem = sv(ruido(46) + 0.4 * ruido(9), 0.5, 1.9); cal = sv(ruido(22) + 0.55 * ruido(4) + 0.3 * areia, 1.05, 2.2)
alb = 0.60 + 0.085 * fbm + 0.028 * areia + 0.03 * arrasto - 0.30 * furos - 0.34 * furao - 0.16 * dobra - 0.30 * rach + 0.22 * grao + 0.26 * pedrinha - 0.17 * fuligem
rug = 0.86 + 0.03 * fbm - 0.05 * fuligem + 0.06 * furos + 0.02 * areia
det = np.stack([np.clip(alb, 0.04, 1), np.clip(rug, 0.4, 1), np.clip(0.5 * cal + 0.28 + 0.13 * ruido(5) + 0.09 * ruido(1.6), 0, 1)], -1) * 255   # B: massa/cal grudada
# marcas de garra: quatro riscos longos, fundos no comeco e finos no fim, com a borda lascada
GW, GH = 512, 256; yy, xx = np.mgrid[0:GH, 0:GW]; g = np.zeros((GH, GW)); borda = np.zeros((GH, GW)); nn = gaussian_filter(R.standard_normal((GH, GW)), 2); nn /= nn.std(); n2 = gaussian_filter(R.standard_normal((GH, GW)), 7); n2 /= n2.std()
for k, (y0, x0, comp, larg) in enumerate(((52, 40, 400, 7.0), (100, 18, 455, 9.0), (150, 30, 430, 8.4), (199, 66, 360, 6.2))):
    u = (xx - x0) / comp; cy = y0 + 26 * u * u - 6 * u + 1.6 * np.sin(xx * 0.05 + k * 2) + 1.1 * n2; w = larg * np.clip(np.sin(np.clip(u, 0, 1) ** 0.62 * np.pi), 0, 1) ** 0.6 * (1 - 0.35 * u) * (1 + 0.12 * nn); d = np.abs(yy - cy); dentro = (u > 0) & (u < 1)
    g = np.maximum(g, np.where(dentro, np.clip(1 - (d / np.maximum(w, 0.4)) ** 1.5, 0, 1), 0)); borda = np.maximum(borda, np.where(dentro, np.exp(-((d - w * 1.2) / 3.2) ** 2) * (nn > 0.2), 0))
gar = np.stack([np.clip(g, 0, 1), np.clip(borda, 0, 1), np.clip(np.maximum(g * 1.2, borda * 0.75), 0, 1)], -1) * 255
def web(a, q):
    b = io.BytesIO(); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(b, 'WEBP', quality=q, method=6); return b.getvalue()
S = {'nor': web(nor, 86), 'det': web(det, 78), 'gar': web(gar, 74)}
print({k: len(v) // 1024 for k, v in S.items()}, 'KB', 'media alb %.3f rug %.3f' % (det[..., 0].mean() / 255, det[..., 1].mean() / 255))
json.dump({k: 'data:image/webp;base64,' + base64.b64encode(v).decode() for k, v in S.items()}, open(sys.argv[1], 'w'))
if len(sys.argv) > 2:
    for k, v in S.items(): open(os.path.join(sys.argv[2], k + '.webp'), 'wb').write(v)
