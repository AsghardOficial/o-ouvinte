# folha.py <saida.webp>: papel branco que se repete sem emenda (fibra, manchas leves e amassados). A cor vem do CSS (multiplica)
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
N = 512; R = np.random.default_rng(47); b = lambda s, sx=None: (lambda a: (a - a.mean()) / a.std())(G(R.normal(0, 1, (N, N)), (s, sx or s), mode='wrap'))
alto = b(26) * .55 + b(60) * .8 + b(9) * .20; gy, gx = np.gradient(np.pad(alto, 1, mode='wrap')); luz = (gx + gy)[1:-1, 1:-1]; luz /= luz.std()
f = np.zeros((N, N)) # fibras curtinhas
for _ in range(900):
    x, y, an, c = R.random() * N, R.random() * N, R.random() * 6.28, R.uniform(5, 17); k = R.uniform(-.09, .09); v = R.uniform(-1, .5)
    for t in range(int(c * 2)): f[int(y) % N, int(x) % N] += v; x += np.cos(an) * .5; y += np.sin(an) * .5; an += k * .5
a = .955 + luz * .0125 + b(40) * .010 + b(1.1) * .0075 + G(f, .55, mode='wrap') * .016
a = np.clip(a, 0, 1); im = np.stack([a, a * .996 + .001, a * .985], -1); Image.fromarray((im * 255 + .5).astype(np.uint8)).save(sys.argv[1], quality=72, method=6)
