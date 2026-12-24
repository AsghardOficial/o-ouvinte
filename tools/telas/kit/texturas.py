#!/usr/bin/env python3
# texturas que se repetem sem emenda: tecido do alto-falante e nogueira escura. uso: texturas.py <pasta de saida>
import sys, numpy as np
from PIL import Image
S = sys.argv[1].rstrip('/') + '/'; R = np.random.default_rng(1987)
def ruido(h, w, fy, fx, b=2.0): # ruido periodico: corta o espectro (fy, fx = frequencia tipica em cada direcao)
    f = np.fft.rfft2(R.standard_normal((h, w))); ky = np.fft.fftfreq(h)[:, None] * h; kx = np.fft.rfftfreq(w)[None, :] * w; r = np.sqrt((ky / fy) ** 2 + (kx / fx) ** 2); g = np.fft.irfft2(f * np.exp(-r ** b), (h, w)); return (g - g.mean()) / (g.std() + 1e-9)
# ---- tecido do alto-falante: trama escura com um fio dourado de vez em quando
n = 144; p = 12; y, x = np.mgrid[0:n, 0:n]; cx, cy = x // p, y // p; u, v = (x % p) / p, (y % p) / p; deitado = (cx + cy) % 2 == 0
t = np.where(deitado, np.sin(np.pi * np.clip(v * 1.08 - .04, 0, 1)) ** .6 * (.80 + .20 * np.sin(np.pi * u)), np.sin(np.pi * np.clip(u * 1.08 - .04, 0, 1)) ** .6 * (.80 + .20 * np.sin(np.pi * v)))
fio = np.where(deitado, np.sin(2 * np.pi * (v * 3 + u * .8)), np.sin(2 * np.pi * (u * 3 + v * .8))) * .10; l = np.clip(t + fio + .06 * ruido(n, n, 30, 30), 0, 1.2)
ouro = np.where(deitado, cy % 6 == 1, cx % 6 == 4); base = np.array([.112, .078, .058]); fo = np.array([.235, .160, .082]); c = np.where(ouro[..., None], fo * .80, base) * (.34 + .72 * l[..., None]) * (1 + .05 * ruido(n, n, 3, 3)[..., None])
Image.fromarray((np.clip(c, 0, 1) * 255).round().astype('uint8')).save(S + 'tecido.webp', quality=78, method=6)
# ---- nogueira escura: veio deitado
h, w = 128, 512; g = ruido(h, w, 26, 2.2) * .5 + ruido(h, w, 9, 1.3) * .6; an = np.sin(ruido(h, w, 4, 1.1) * 3.4 + np.mgrid[0:h, 0:w][0] / h * 2 * np.pi * 5) * .5 + .5; poro = np.clip(ruido(h, w, 60, 9) - 1.15, 0, 2)
v = np.clip(.50 + .13 * g + .26 * (an - .5), 0, 1); a, b = np.array([.095, .048, .026]), np.array([.300, .165, .088]); c = a + (b - a) * v[..., None]; c *= 1 - .42 * np.clip(poro, 0, 1)[..., None]
Image.fromarray((np.clip(c, 0, 1) * 255).round().astype('uint8')).save(S + 'madeira.webp', quality=74, method=6)
import os; print({f: os.path.getsize(S + f) for f in ('tecido.webp', 'madeira.webp')})
