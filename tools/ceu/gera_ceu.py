#!/usr/bin/env python3
# Pinta o ceu de tempestade visto da varanda da casa dos Moura (meia volta: -90 a +90 graus; a outra metade e o espelho).
# Nuvens baixas em perspectiva, a lua escondida atras delas, a mata em tres distancias e a bruma da chuva.
#   python3 tools/ceu/gera_ceu.py            -> motor/33_ceu_dados.js   (a imagem vai junto no index.html, ~100 KB)
import base64, io, os, sys
import numpy as np
from PIL import Image

W, H, SEM = 2048, 768, 7
rng = np.random.default_rng(SEM)
TAB = rng.random((256, 256)).astype(np.float32)


def suave(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def ruido(x, y):
    i, j = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    a, b = suave(x - i), suave(y - j)
    g = lambda p, q: TAB[q & 255, p & 255]
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b


def fbm(x, y, n=6, g=0.52, l=2.03):
    s, a, t = 0, 1.0, 0
    for k in range(n):
        s = s + a * ruido(x + 17.3 * k, y + 9.1 * k)
        t += a
        a *= g
        x, y = x * l * 0.98 + y * 0.20, y * l * 0.98 - x * 0.20
    return s / t


def mistura(a, b, k):
    return a + (b - a) * k[..., None]


# v da imagem -> elevacao em graus (mais linhas perto do horizonte): v = sqrt((e + 2) / 92)
v = (np.arange(H) + 0.5) / H
el = (1 - v) ** 2 * 92 - 2
az = ((np.arange(W) + 0.5) / W - 0.5) * 180
AZ, EL = np.meshgrid(az, el)
cor = lambda r, g, b: np.array([r, g, b], dtype=np.float32) / 255

# ---------- ceu ----------
e = np.radians(np.clip(EL, 0, 90))
d = 1 / np.tan(e + 0.075)                       # a que distancia o olhar bate na camada de nuvens
X, Z = d * np.sin(np.radians(AZ)), d * np.cos(np.radians(AZ))
wx, wy = fbm(X * 0.55 + 5, Z * 0.55, 4), fbm(X * 0.55 + 40, Z * 0.55 + 11, 4)
n1 = fbm(X * 0.80 + 2.4 * wx, Z * 0.80 + 2.4 * wy, 7)
n2 = fbm(X * 2.1 + 3.0 * wy + 9, Z * 2.1 + 3.0 * wx, 6)
nuv = suave((0.72 * n1 + 0.28 * n2 - 0.36) / 0.30)            # 0 fino (claro) .. 1 grosso (escuro)
lua = np.exp(-(((AZ + 13) / 30) ** 2 + ((EL - 17) / 13) ** 2))  # clarao da lua atras das nuvens
lua2 = np.exp(-(((AZ + 13) / 11) ** 2 + ((EL - 16) / 5.5) ** 2))
fundo = mistura(np.broadcast_to(cor(24, 36, 58), (H, W, 3)), np.broadcast_to(cor(72, 96, 130), (H, W, 3)), suave(1 - EL / 34))
fundo = fundo + lua[..., None] * cor(92, 112, 140) * 0.75 + lua2[..., None] * cor(170, 190, 215) * 0.55
esc = mistura(np.broadcast_to(cor(7, 11, 20), (H, W, 3)), np.broadcast_to(cor(30, 42, 62), (H, W, 3)), suave(1 - EL / 26))
img = mistura(fundo, esc, nuv * (0.93 - 0.20 * lua))
borda = np.clip(1 - np.abs(nuv - 0.42) / 0.30, 0, 1) ** 2      # a beira das nuvens pega a luz
img = img + (borda * (0.10 + 0.85 * lua))[..., None] * cor(120, 142, 172) * 0.55
haze = np.exp(-np.clip(EL, 0, 90) / 7.5)
img = mistura(img, np.broadcast_to(cor(96, 122, 156), (H, W, 3)), 0.72 * haze)
# cortinas de chuva penduradas das nuvens, longe
ch = fbm(AZ * 0.16 + EL * 0.030 + 3, EL * 0.03 + 8, 3) * fbm(AZ * 0.45 + EL * 0.075, EL * 0.05 + 2, 3)
img = img * (1 - 0.30 * (suave((ch - 0.20) / 0.18) * np.exp(-((EL - 9) / 11) ** 2))[..., None])


# ---------- mata ----------
def camada(img, base, amp, folha, cor_t, bruma, sem, pinhos=()):
    o = 100.0 * sem
    perf = base + amp * (fbm(az * 0.10 + o, az * 0 + o, 3) - 0.5) * 2.2 + amp * 0.8 * (fbm(az * 0.42 + o, az * 0 + 3 + o, 3) - 0.5) * 2
    # copas: ondas arredondadas, como arvores lado a lado
    larg = 1.5 * base + 1.0
    cop = 0
    for k in range(3):
        f = (1.0 + 0.7 * k) / larg
        ph = az * f + 2.3 * ruido(az * f * 0.6 + o + k * 9, az * 0 + k)
        q = ph - np.floor(ph)
        cop = np.maximum(cop, np.sqrt(np.clip(1 - ((q - 0.5) * 2.02) ** 2, 0, 1)) * (0.55 + 0.75 * ruido(np.floor(ph) + o, az * 0 + 5 * k)) * (1 - 0.18 * k))
    perf = perf * 0.62 + base * 0.85 * (cop - 0.35)
    P = np.broadcast_to(perf, (H, W))
    f1, f2 = fbm(AZ / folha * 0.42 + o, EL / folha * 0.42, 4), fbm(AZ / folha * 1.5 + o, EL / folha * 1.5 + 4, 3)
    m = (P - EL) / folha + (f1 - 0.5) * 5.2 + (f2 - 0.5) * 2.6
    for c, h, w in pinhos:
        t = np.clip(EL / h, 0, 1)
        dente = 0.62 + 0.38 * (1 - ((EL / h * 11 + 0.35 * np.sin(c * 7)) % 1.0))
        lw = w * (1 - t) ** 0.85 * dente * (0.80 + 0.5 * (f1 - 0.2))
        m = np.maximum(m, np.where((EL < h) & (EL > -6), (lw - np.abs(AZ - c)) / folha * 1.6 + (f2 - 0.5) * 2.2, -9))
    a = suave((m + 0.9) / 1.8)
    tom = mistura(np.broadcast_to(cor_t, (H, W, 3)), np.broadcast_to(cor(104, 130, 164), (H, W, 3)), bruma * np.clip(np.exp(-np.clip(EL, 0, 90) / (base * 0.75)), 0, 1))
    tom = tom * (0.90 + 0.22 * (f1 - 0.5))[..., None]
    return mistura(img, tom, a)


img = camada(img, 3.0, 1.0, 0.16, cor(66, 86, 114), 0.70, 1)
img = camada(img, 4.6, 1.7, 0.22, cor(37, 51, 73), 0.62, 2, pinhos=[(-61, 9.5, 2.1), (-57, 8.0, 1.8), (22, 8.8, 2.0), (64, 9.6, 2.2)])
img = camada(img, 6.4, 2.8, 0.32, cor(13, 20, 32), 0.44, 3, pinhos=[(-38, 14.5, 3.0), (-33.5, 11.5, 2.6), (52, 15.5, 3.3), (79, 13, 3.0)])
# chao longe, no escuro, com a bruma por cima
k = suave((-EL + 0.12) / 0.4)
img = mistura(img, mistura(np.broadcast_to(cor(58, 76, 102), (H, W, 3)), np.broadcast_to(cor(9, 14, 22), (H, W, 3)), suave(-EL / 1.8)), k)
img = np.clip(img + (rng.random((H, W, 1)) - 0.5) * 0.010, 0, 1)   # tira os degraus do degrade

im = Image.fromarray((img * 255 + 0.5).astype(np.uint8))
b = io.BytesIO()
im.save(b, 'JPEG', quality=int(os.environ.get('Q', 80)), optimize=True, progressive=True)
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
if len(sys.argv) > 1:
    im.save(sys.argv[1], quality=92)
else:
    with open(os.path.join(raiz, 'motor', '33_ceu_dados.js'), 'w', encoding='utf-8', newline='') as f:
        f.write("// ceu_dados.js — gerado por tools/ceu/gera_ceu.py (nao editar a mao)\nJ.ceuTempestade = 'data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode() + "';\n")
print(len(b.getvalue()) // 1024, 'KB')
