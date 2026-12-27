"""Pinta a pincelada seca que sublinha os golpes de Breu (img/risco.png, so transparencia: a cor vem do CSS)."""
import os
import numpy as np
from PIL import Image, ImageFilter
W, H, K = 1000, 130, 2
r = np.random.default_rng(12); x = np.linspace(0, 1, W * K)[None, :]; y = np.linspace(-1, 1, H * K)[:, None]
liso = lambda n, tam: np.interp(np.linspace(0, n - 1, tam), np.arange(n), r.random(n))
meio = .10 * np.sin(x * 3.1 + .4) - .16 * x + .06 * (liso(9, W * K)[None, :] - .5)                                   # o traco sobe um pouco, como a mao
grossura = (.16 + .62 * np.sin(np.pi * np.clip(x * .80 + .13, 0, 1)) ** .8) * (1 - .55 * np.clip((x - .72) / .28, 0, 1) ** 1.6)
d = (y - meio) / grossura
cerdas = np.stack([liso(int(4 + 26 * r.random()), W * K) for _ in range(90)]); linha = np.clip(((d + 1) / 2 * 89), 0, 88.99); i = linha.astype(int); f = linha - i; col = np.broadcast_to(np.arange(W * K)[None, :], i.shape)
c = cerdas[i, col] * (1 - f) + cerdas[i + 1, col] * f                                                                 # cada cerda larga tinta de um jeito
seco = np.clip((x - .30) / .70, 0, 1) ** 1.3 * .78 + np.clip((np.abs(d) - .72) / .28, 0, 1) * .45                      # vai secando ate o fim e nas beiras
a = np.clip((c - seco) * 7 + .9, 0, 1) * np.clip((1.02 - np.abs(d) - .10 * liso(260, W * K)[None, :]) * 16, 0, 1) * np.clip(x * 60, 0, 1) * np.clip((1 - x) * 26 - 5 * c, 0, 1)
im = Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)).resize((W, H), Image.LANCZOS)
sai = Image.new('LA', (W, H), 255); sai.putalpha(im); alvo = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'risco.png'); sai.save(alvo, optimize=True); print(os.path.getsize(alvo) // 1024, 'KB')
