#!/usr/bin/env python3
"""Gera as texturas HD (PBR) do jogo O Ouvinte.

Cada material vira 3 imagens que repetem sem emenda:
  <nome>_cor.jpg  cor (sRGB)
  <nome>_nor.jpg  relevo (normal map, padrao OpenGL / three.js)
  <nome>_rug.jpg  rugosidade (claro = fosco, escuro = brilhante)
em 3 resolucoes: assets/tex/2k, assets/tex/1k e assets/tex/512.

Uso: python3 tools/gerar_texturas.py [nome1 nome2 ...]
"""
import json
import math
import zlib
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageDraw, ImageFile, ImageFilter

ImageFile.MAXBLOCK = 1 << 26

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex')
# TEX_N=4096 gera tambem a versao 4K (modo grafico Maximo). Tudo que e medido em pixels usa K para o desenho
# ficar igual nas duas resolucoes (so ganha detalhe fino).
N = int(os.environ.get('TEX_N', '2048'))
K = N / 2048
RES = {'4k': 1.0, '2k': 0.5, '1k': 0.25, '512': 0.125} if N == 4096 else {'2k': 1.0, '1k': 0.5, '512': 0.25}
QUALIDADE = {'4k': 82, '2k': 84, '1k': 88, '512': 90}


# ------------------------------------------------------------------ ruidos
def rng(seed):
    return np.random.default_rng(seed)


def espectral(shape, beta, seed, ax=1.0, ay=1.0, fmin=0.0, fmax=None):
    """Ruido 1/f^beta periodico (repete sem emenda). ax/ay esticam: ax grande = veios ao longo de x."""
    h, w = shape
    ruido = rng(seed).standard_normal(shape).astype(np.float32)
    F = np.fft.rfft2(ruido)
    fy = np.fft.fftfreq(h)[:, None] * h
    fx = np.fft.rfftfreq(w)[None, :] * w
    f = np.sqrt((fx * ax) ** 2 + (fy * ay) ** 2)
    f[0, 0] = 1.0
    amp = f ** (-beta / 2.0)
    if fmin:
        amp = amp * (1.0 - np.exp(-(f / fmin) ** 2))
    if fmax:
        amp = amp * np.exp(-(f / fmax) ** 2)
    amp[0, 0] = 0.0
    out = np.fft.irfft2(F * amp, s=shape).astype(np.float32)
    out -= out.mean()
    out /= out.std() + 1e-8
    return out


def n01(a, lo=0.5, hi=99.5):
    p0, p1 = np.percentile(a, [lo, hi])
    return np.clip((a - p0) / (p1 - p0 + 1e-8), 0, 1).astype(np.float32)


def ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def worley(shape, cells, seed, cells_y=None):
    """Distancias F1 e F2 ate os pontos de celulas (periodico)."""
    h, w = shape
    cy = cells_y or max(1, round(cells * h / w))
    pts = rng(seed).random((cy, cells, 2)).astype(np.float32)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    xs *= cells / w
    ys *= cy / h
    ci = np.floor(xs).astype(np.int32)
    cj = np.floor(ys).astype(np.int32)
    fx = xs - ci
    fy = ys - cj
    d1 = np.full(shape, 9.0, np.float32)
    d2 = np.full(shape, 9.0, np.float32)
    idd = np.zeros(shape, np.int32)
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            ni = (ci + di) % cells
            nj = (cj + dj) % cy
            px = pts[nj, ni, 0] + di
            py = pts[nj, ni, 1] + dj
            d = np.sqrt((px - fx) ** 2 + (py - fy) ** 2)
            m = d < d1
            d2 = np.where(m, d1, np.minimum(d2, d))
            idd = np.where(m, nj * cells + ni, idd)
            d1 = np.where(m, d, d1)
    return d1, d2, idd


def normal(alt, forca):
    forca = forca * K
    dx = (np.roll(alt, 1, axis=1) - np.roll(alt, -1, axis=1)) * forca
    dy = (np.roll(alt, -1, axis=0) - np.roll(alt, 1, axis=0)) * forca
    l = np.sqrt(dx * dx + dy * dy + 1.0)
    return np.stack([dx / l, dy / l, 1.0 / l], -1) * 0.5 + 0.5


def borrar(a, r):
    """Desfoque periodico (gaussiano via FFT)."""
    r = r * K
    h, w = a.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    g = np.exp(-2 * (math.pi ** 2) * (r ** 2) * (fx ** 2 + fy ** 2))
    return np.fft.irfft2(np.fft.rfft2(a) * g, s=a.shape).astype(np.float32)


def hexrgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255.0


def mistura(a, b, t):
    t = t[..., None] if t.ndim == 2 else t
    return a * (1 - t) + b * t


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# ------------------------------------------------------------------ desenho vetorial (PIL) que repete sem emenda
class Tela:
    """Desenha em escala de cinza (mascara 0..255); cada forma e repetida nas bordas."""

    def __init__(self, w, h, escala=1.0, fundo=0):
        self.w, self.h, self.e = w, h, escala
        self.im = Image.new('L', (w, h), fundo)
        self.d = ImageDraw.Draw(self.im)

    def _offs(self, pts):
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        ox = [0]
        oy = [0]
        if min(xs) < 0: ox.append(self.w)
        if max(xs) > self.w: ox.append(-self.w)
        if min(ys) < 0: oy.append(self.h)
        if max(ys) > self.h: oy.append(-self.h)
        return [(a, b) for a in ox for b in oy]

    def poli(self, pts, v=255):
        pts = [(x * self.e, y * self.e) for x, y in pts]
        for a, b in self._offs(pts):
            self.d.polygon([(x + a, y + b) for x, y in pts], fill=v)

    def linha(self, pts, larg, v=255):
        pts = [(x * self.e, y * self.e) for x, y in pts]
        for a, b in self._offs(pts):
            self.d.line([(x + a, y + b) for x, y in pts], fill=v, width=max(1, int(round(larg * self.e))), joint='curve')

    def elipse(self, cx, cy, rx, ry, ang=0.0, v=255, n=28):
        pts = []
        for k in range(n):
            a = k / n * 2 * math.pi
            x, y = math.cos(a) * rx, math.sin(a) * ry
            pts.append((cx + x * math.cos(ang) - y * math.sin(ang), cy + x * math.sin(ang) + y * math.cos(ang)))
        self.poli(pts, v)

    def arr(self):
        return np.asarray(self.im, np.float32) / 255.0


def bez(p0, p1, p2, p3, n=24):
    out = []
    for k in range(n + 1):
        t = k / n
        u = 1 - t
        out.append((u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
                    u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]))
    return out


def rachaduras(shape, n, seed, passos=(10, 28), passo=(8, 30), larg=(1.0, 3.0), galhos=0.25):
    """Rachaduras finas (caminhadas aleatorias com galhos)."""
    h, w = shape
    r = rng(seed)
    t = Tela(w, h, escala=K)
    for _ in range(n):
        x, y = r.random() * w / K, r.random() * h / K
        a = r.random() * 2 * math.pi
        lw = r.uniform(*larg)
        pts = [(x, y)]
        for _k in range(int(r.integers(*passos))):
            a += r.normal(0, 0.45)
            s = r.uniform(*passo)
            x += math.cos(a) * s
            y += math.sin(a) * s
            pts.append((x, y))
            if r.random() < galhos:
                b = a + r.choice([-1, 1]) * r.uniform(0.5, 1.2)
                bx, by = x, y
                ram = [(bx, by)]
                for _q in range(int(r.integers(3, 8))):
                    b += r.normal(0, 0.4)
                    bx += math.cos(b) * s * 0.7
                    by += math.sin(b) * s * 0.7
                    ram.append((bx, by))
                t.linha(ram, lw * 0.6)
        t.linha(pts, lw)
    return t.arr()


def manchas_agua(shape, n, seed, rmin, rmax):
    """Manchas de infiltracao: miolo levemente escuro e borda bem marcada (periodico)."""
    h, w = shape
    r = rng(seed)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    out = np.zeros(shape, np.float32)
    borda = np.zeros(shape, np.float32)
    deform = espectral(shape, 2.6, seed + 7)
    for _ in range(n):
        cx, cy, rr = r.random() * w, r.random() * h, r.uniform(rmin, rmax) * K
        dx = np.abs(xs - cx)
        dx = np.minimum(dx, w - dx)
        dy = np.abs(ys - cy)
        dy = np.minimum(dy, h - dy)
        d = np.sqrt(dx * dx + (dy * r.uniform(0.6, 1.0)) ** 2) / rr + deform * 0.12
        out = np.maximum(out, ss(1.0, 0.55, d) * r.uniform(0.4, 1))
        borda = np.maximum(borda, np.exp(-((d - 0.96) / 0.035) ** 2) * r.uniform(0.5, 1))
    return out, borda


def pontos(shape, n, seed, rmin, rmax):
    """Mapa de pontinhos (poros, furos, respingos)."""
    h, w = shape
    r = rng(seed)
    t = Tela(w, h, escala=K)
    for _ in range(n):
        rr = r.uniform(rmin, rmax)
        t.elipse(r.random() * w / K, r.random() * h / K, rr, rr * r.uniform(0.6, 1.0), r.random() * 3, int(r.uniform(120, 255)), n=10)
    return t.arr()


# ------------------------------------------------------------------ madeira
def veio(shape, seed, aneis=7, torcao=1.6, fibra=0.35, nos=0):
    """Desenho da madeira com o veio correndo ao longo de x. Retorna (tom 0..1, sulco 0..1)."""
    h, w = shape
    r = rng(seed)
    y = np.arange(h, dtype=np.float32)[:, None] / h
    x = np.arange(w, dtype=np.float32)[None, :] / w
    dist = espectral(shape, 3.4, seed, ax=7, ay=1)
    t = y * aneis + dist * torcao * 0.35 + np.sin(x * 2 * math.pi + r.random() * 6) * 0.15
    # nos: o veio contorna um ponto (redemoinho)
    if nos:
        ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
        for _ in range(nos):
            cx, cy = r.random() * w, r.random() * h
            dx = np.abs(xs - cx)
            dx = np.minimum(dx, w - dx)
            dy = ys - cy
            d = np.sqrt((dx / 2.6) ** 2 + dy ** 2)
            rk = r.uniform(0.018, 0.04) * h
            t = t + np.exp(-(d / (rk * 2.6)) ** 2) * r.uniform(0.6, 1.2) * np.sign(dy + 1e-3) * 0.6
    p = t - np.floor(t)
    anel = p ** 2.6 * 0.75 + ss(0.92, 1.0, p) * 0.25
    fib = espectral(shape, 0.9, seed + 1, ax=26, ay=1, fmin=8)
    poro = espectral(shape, 0.2, seed + 2, ax=40, ay=1)
    poro = ss(1.6, 2.6, poro)
    tom = n01(anel + fib * fibra * 0.25 + dist * 0.08)
    sulco = n01(anel * 0.6 + poro * 0.7 + fib * 0.15)
    return tom, sulco


def salvar(nome, cor, nor, rug, info, aspecto=1.0):
    """cor: HxWx3 sRGB 0..1; nor: HxWx3 0..1; rug: HxW 0..1"""
    stats = {}
    cor8 = Image.fromarray((np.clip(cor, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
    nor8 = Image.fromarray((np.clip(nor, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
    rug8 = Image.fromarray((np.clip(rug, 0, 1) * 255 + 0.5).astype(np.uint8), 'L')
    for pasta, k in RES.items():
        d = os.path.join(RAIZ, pasta)
        os.makedirs(d, exist_ok=True)
        tw, th = max(8, int(cor8.width * k)), max(8, int(cor8.height * k))
        c = cor8 if k == 1 else cor8.resize((tw, th), Image.LANCZOS)
        n = nor8 if k == 1 else nor8.resize((tw, th), Image.LANCZOS)
        if k != 1:  # renormaliza o relevo depois de reduzir
            a = np.asarray(n, np.float32) / 127.5 - 1
            a /= np.linalg.norm(a, axis=-1, keepdims=True) + 1e-6
            n = Image.fromarray(((a * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8), 'RGB')
        g = rug8 if k == 1 else rug8.resize((tw, th), Image.LANCZOS)
        q = QUALIDADE[pasta]
        c.save(os.path.join(d, nome + '_cor.jpg'), quality=q, optimize=True, subsampling=2)
        n.save(os.path.join(d, nome + '_nor.jpg'), quality=q, optimize=True, subsampling=0)
        g.save(os.path.join(d, nome + '_rug.jpg'), quality=q - 4, optimize=True)
    pequeno = np.asarray(cor8.resize((64, max(8, int(64 * cor8.height / cor8.width))), Image.BOX), np.float32) / 255
    stats['media'] = [round(float(v), 5) for v in lin(pequeno).reshape(-1, 3).mean(0)]
    stats['rug'] = round(float(np.asarray(rug8, np.float32).mean() / 255), 4)
    stats.update(info)
    stats['aspecto'] = aspecto
    return stats


# ================================================================== materiais
def m_tabuas():
    """Assoalho de tabuas largas: 8 tabuas por repeticao, emendas, frestas com sujeira, verniz gasto."""
    w = h = N
    r = rng(101)
    n_t = 8
    ph = h // n_t
    tom = np.zeros((h, w), np.float32)
    sulco = np.zeros((h, w), np.float32)
    alt = np.zeros((h, w), np.float32)
    var = np.zeros((h, w), np.float32)
    xs = np.arange(w, dtype=np.float32)[None, :]
    for i in range(n_t):
        y0 = i * ph
        t, s = veio((ph, w), 1000 + i, aneis=r.uniform(3, 6), torcao=r.uniform(1.0, 2.2), nos=int(r.integers(0, 2)))
        juntas = sorted(r.uniform(0, w, int(r.integers(1, 3))))
        seg = np.zeros((1, w), np.float32)
        for j in juntas:
            seg += (xs >= j)
        tons = r.uniform(-0.16, 0.16, 4)
        v = tons[seg.astype(int) % 4]
        tom[y0:y0 + ph] = t
        sulco[y0:y0 + ph] = s
        var[y0:y0 + ph] = v + r.uniform(-0.05, 0.05)
        yy = np.arange(ph, dtype=np.float32)[:, None]
        borda = np.minimum(yy, ph - 1 - yy)
        a = ss(0, 10 * K, borda) * 0.85 + 0.15 - ((yy / ph - 0.5) ** 2) * 0.12  # chanfro e tabua levemente empenada
        for j in juntas:  # emenda de topo
            dj = np.abs(xs - j)
            a = a * (0.25 + 0.75 * ss(0, 5 * K, dj))
            # pregos perto da emenda
            for py in (0.25, 0.75):
                for lado in (-1, 1):
                    cx, cy = j + lado * 26 * K, py * ph
                    d = np.sqrt((xs - cx) ** 2 + (yy - cy) ** 2)
                    a = a - np.exp(-(d / (5 * K)) ** 2) * 0.35
        alt[y0:y0 + ph] = a
    fresta = ss(0.35, 0.05, alt)
    cor_cl = hexrgb('#7a5a3e')
    cor_es = hexrgb('#2e1d12')
    k = np.clip(tom * 0.75 + var, 0, 1)
    cor = mistura(cor_cl, cor_es, k)
    sujeira = n01(espectral((h, w), 2.4, 77))
    gasto = ss(0.55, 0.85, n01(espectral((h, w), 3.0, 78)))
    poeira = ss(0.6, 0.9, n01(espectral((h, w), 2.2, 79)))
    cor = cor * (1 - fresta[..., None] * 0.75)
    cor = mistura(cor, cor * 1.25 + 0.03, gasto * 0.45)
    cor = mistura(cor, np.array([0.33, 0.31, 0.28]), poeira * 0.35)
    cor = cor * (0.85 + sujeira[..., None] * 0.2)
    risco = rachaduras((h, w), 160, 81, passos=(2, 5), passo=(20, 60), larg=(0.8, 1.6), galhos=0)
    cor = cor * (1 - risco[..., None] * 0.12) + risco[..., None] * 0.03
    altura = alt * 1.0 - sulco * 0.06 - risco * 0.04
    rug = np.clip(0.42 + gasto * 0.25 + poeira * 0.3 + fresta * 0.5 + sulco * 0.06 + risco * 0.1, 0, 1)
    return salvar('tabuas', cor, normal(altura, 3.2), rug, {'repete': '8 tabuas'})


def m_taco():
    """Taco (parquet espinha de bloco): 8x8 blocos de 4 reguas, verniz com brilho irregular."""
    w = h = N
    B = w // 8
    S = B // 4
    r = rng(202)
    base_h, sulco_h = veio((S, w * 2), 2000, aneis=4, torcao=1.4)
    tom = np.zeros((h, w), np.float32)
    sul = np.zeros((h, w), np.float32)
    alt = np.zeros((h, w), np.float32)
    for i in range(8):
        for j in range(8):
            horiz = (i + j) % 2 == 0
            for k in range(4):
                off = int(r.integers(0, w * 2 - B))
                t = base_h[:, off:off + B]
                s = sulco_h[:, off:off + B]
                vv = r.uniform(-0.18, 0.18)
                yy = np.arange(S, dtype=np.float32)[:, None]
                xx = np.arange(B, dtype=np.float32)[None, :]
                a = ss(0, 4, np.minimum(yy, S - 1 - yy)) * ss(0, 4, np.minimum(xx, B - 1 - xx))
                if not horiz:
                    t, s, a = t.T, s.T, a.T
                if horiz:
                    sl = (slice(j * B + k * S, j * B + (k + 1) * S), slice(i * B, (i + 1) * B))
                else:
                    sl = (slice(j * B, (j + 1) * B), slice(i * B + k * S, i * B + (k + 1) * S))
                tom[sl] = np.clip(t * 0.8 + vv + 0.1, 0, 1)
                sul[sl] = s
                alt[sl] = a
    cor = mistura(hexrgb('#8a5a32'), hexrgb('#3a2010'), tom)
    junta = ss(0.6, 0.1, alt)
    gasto = ss(0.5, 0.85, n01(espectral((h, w), 3.0, 21)))
    poeira = ss(0.62, 0.92, n01(espectral((h, w), 2.2, 22)))
    cor = cor * (1 - junta[..., None] * 0.7)
    cor = mistura(cor, cor * 1.2 + 0.02, gasto * 0.4)
    cor = mistura(cor, np.array([0.30, 0.28, 0.25]), poeira * 0.3)
    risco = rachaduras((h, w), 220, 23, passos=(2, 4), passo=(15, 50), larg=(0.7, 1.4), galhos=0)
    cor = cor * (1 - risco[..., None] * 0.1)
    rug = np.clip(0.28 + gasto * 0.35 + poeira * 0.35 + junta * 0.5 + risco * 0.15 + sul * 0.05, 0, 1)
    return salvar('taco', cor, normal(alt - sul * 0.05 - risco * 0.03, 3.0), rug, {'repete': '8x8 blocos'})


def m_madeira():
    """Madeira de movel (veio horizontal), neutra: o jogo tinge com a cor de cada movel."""
    w = h = N
    t, s = veio((h, w), 301, aneis=26, torcao=2.4, fibra=0.5, nos=3)
    cor = mistura(hexrgb('#9a7452'), hexrgb('#4a2e1a'), t)
    poeira = ss(0.6, 0.95, n01(espectral((h, w), 2.3, 31)))
    marcas = rachaduras((h, w), 90, 32, passos=(2, 4), passo=(15, 40), larg=(0.8, 1.6), galhos=0)
    cor = cor * (1 - marcas[..., None] * 0.15)
    cor = mistura(cor, np.array([0.36, 0.33, 0.30]), poeira * 0.25)
    rug = np.clip(0.5 + s * 0.12 + poeira * 0.3 + marcas * 0.1, 0, 1)
    return salvar('madeira', cor, normal(-s * 0.08 - t * 0.03 - marcas * 0.04, 3.0), rug, {'tingir': True})


def painel_altura(w, h, x0, y0, x1, y1, chanfro):
    """Almofada rebaixada com chanfro (0 = fundo do quadro, 1 = moldura)."""
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = np.minimum(xs - x0, x1 - xs)
    dy = np.minimum(ys - y0, y1 - ys)
    d = np.minimum(dx, dy)
    dentro = (d > 0).astype(np.float32)
    a = 1 - dentro * (1 - np.clip(1 - d / chanfro, 0, 1) * 0.0)
    # moldura (1) -> desce no chanfro -> almofada (0.45) levemente abaulada
    rel = np.where(d <= 0, 1.0, np.where(d < chanfro, 1.0 - 0.55 * (d / chanfro), 0.45 + 0.08 * np.clip((d - chanfro) / (chanfro * 4), 0, 1)))
    return rel.astype(np.float32), d


def m_lambri():
    w = h = N
    t, s = veio((h, w), 401, aneis=34, torcao=2.2)
    t, s = t.T.copy(), s.T.copy()  # veio vertical
    m0 = int(34 / 256 * w)
    alt, d = painel_altura(w, h, m0, m0 + int(6 / 256 * h), w - m0, h - m0, 11 / 256 * w)
    borda = np.minimum.reduce([np.arange(w)[None, :].repeat(h, 0), w - 1 - np.arange(w)[None, :].repeat(h, 0),
                               np.arange(h)[:, None].repeat(w, 1), h - 1 - np.arange(h)[:, None].repeat(w, 1)]).astype(np.float32)
    alt = alt * ss(0, 10, borda) * 0.9 + 0.1 * ss(0, 10, borda)
    cor = mistura(hexrgb('#8a6444'), hexrgb('#3e2414'), t)
    sombra = ss(0.7, 0.3, alt)
    cor = cor * (1 - sombra[..., None] * 0.35)
    poeira = ss(0.55, 0.9, n01(espectral((h, w), 2.4, 41)))
    cor = mistura(cor, np.array([0.33, 0.30, 0.27]), poeira * 0.25)
    rug = np.clip(0.45 + s * 0.1 + poeira * 0.3 + sombra * 0.15, 0, 1)
    return salvar('lambri', cor, normal(alt * 1.2 - s * 0.05, 4.0), rug, {'tingir': True})


def m_porta():
    w, h = N // 2, N
    t, s = veio((w, h), 501, aneis=30, torcao=2.2, nos=1)
    t, s = t.T.copy(), s.T.copy()
    k = w / 128
    alt = np.ones((h, w), np.float32)
    for (x0, y0, x1, y1) in ((16, 16, 58, 118), (70, 16, 112, 118), (16, 136, 58, 240), (70, 136, 112, 240)):
        a, _ = painel_altura(w, h, x0 * k, y0 * k, x1 * k, y1 * k, 6 * k)
        alt = np.minimum(alt, a)
    cor = mistura(hexrgb('#8a6040'), hexrgb('#3a2212'), t)
    sombra = ss(0.75, 0.35, alt)
    cor = cor * (1 - sombra[..., None] * 0.3)
    # tinta/verniz descascando e marcas de mao perto da macaneta
    desc = ss(0.72, 0.8, n01(espectral((h, w), 2.2, 51)))
    cor = mistura(cor, cor * 0.65, desc * 0.6)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    mao = np.exp(-(((xs - w * 0.88) / (w * 0.12)) ** 2 + ((ys - h * 0.5) / (h * 0.1)) ** 2))
    cor = cor * (1 - mao[..., None] * 0.25)
    arr = rachaduras((h, w), 60, 52, passos=(2, 5), passo=(15, 40), larg=(0.8, 2.0), galhos=0)
    cor = cor * (1 - arr[..., None] * 0.2)
    rug = np.clip(0.42 + s * 0.1 + desc * 0.3 + mao * 0.1 - sombra * 0.05 + arr * 0.2, 0, 1)
    return salvar('porta', cor, normal(alt * 1.3 - s * 0.05 - desc * 0.05 - arr * 0.05, 4.0), rug, {'tingir': True}, aspecto=2.0)


def m_gesso():
    w = h = N
    casca = espectral((h, w), 1.2, 601, fmin=40)  # textura de "casca de laranja" da massa
    ondas = espectral((h, w), 3.2, 602)
    rach = borrar(rachaduras((h, w), 22, 603, passos=(10, 30), passo=(15, 45), larg=(1.2, 3.0), galhos=0.3), 0.8)
    mancha, borda = manchas_agua((h, w), 6, 604, 160, 420)
    mofo = ss(0.78, 0.95, n01(espectral((h, w), 1.6, 605)))
    cor = np.ones((h, w, 3), np.float32) * hexrgb('#c9c2b4')
    cor = cor * (0.93 + n01(casca)[..., None] * 0.07)
    cor = mistura(cor, hexrgb('#9a8460'), mancha * 0.45)
    cor = mistura(cor, hexrgb('#5a4426'), borda * 0.55)
    cor = mistura(cor, hexrgb('#4a4a3a'), mofo * 0.35)
    cor = cor * (1 - rach[..., None] * 0.4)
    descasca = ss(0.84, 0.88, n01(espectral((h, w), 2.4, 606)))
    cor = mistura(cor, hexrgb('#a89c88'), descasca * 0.6)
    alt = casca * 0.02 + ondas * 0.05 - rach * 0.25 - descasca * 0.15
    rug = np.clip(0.85 + mancha * 0.05 - borda * 0.05 + rach * 0.1, 0, 1)
    return salvar('gesso', cor, normal(alt, 3.0), rug, {})


def m_concreto():
    w = h = N
    base = n01(espectral((h, w), 2.2, 701))
    grao = espectral((h, w), 0.6, 702, fmin=60)
    agregado_d1, agregado_d2, aid = worley((h, w), 90, 703)
    tam = rng(704).uniform(0.08, 0.32, 90 * 90)[aid % (90 * 90)]
    pedra = ss(tam, tam * 0.5, agregado_d1 + espectral((h, w), 1.6, 710) * 0.05) * (rng(711).random(90 * 90)[aid % (90 * 90)] > 0.5)
    furos = pontos((h, w), 900, 705, 0.8, 3.2)
    rach = borrar(rachaduras((h, w), 12, 706, passos=(10, 30), passo=(20, 60), larg=(1.5, 3.0), galhos=0.3), 0.8)
    mancha, borda = manchas_agua((h, w), 5, 707, 120, 380)
    ys = np.arange(h, dtype=np.float32)[:, None] / h
    escorre = n01(espectral((h, w), 1.8, 708, ax=0.05, ay=1)) * ss(0.8, 0.0, ys) ** 1.5
    cor = np.ones((h, w, 3), np.float32) * hexrgb('#6e6a62')
    cor = cor * (0.75 + base[..., None] * 0.35) * (0.94 + grao[..., None] * 0.03)
    cor = mistura(cor, hexrgb('#7e7a72') * (0.85 + base[..., None] * 0.3), pedra * 0.22)
    cor = mistura(cor, hexrgb('#2e2a24'), escorre * 0.45)
    cor = mistura(cor, hexrgb('#3a342a'), mancha * 0.35)
    cor = mistura(cor, hexrgb('#24201a'), borda * 0.4)
    eflor = ss(0.8, 0.95, n01(espectral((h, w), 2.0, 709)))
    cor = mistura(cor, hexrgb('#b8b2a4'), eflor * 0.25)
    cor = cor * (1 - furos[..., None] * 0.4) * (1 - rach[..., None] * 0.38)
    alt = grao * 0.03 + pedra * 0.04 - furos * 0.3 - rach * 0.35 + base * 0.05
    rug = np.clip(0.88 - mancha * 0.18 - escorre * 0.12 + furos * 0.1, 0, 1)
    return salvar('concreto', cor, normal(alt, 3.0), rug, {})


def m_azulejo():
    """Azulejo 4x4 esmaltado (neutro, o jogo tinge), rejunte sujo, trincas finas e cantos lascados."""
    w = h = N
    T_ = w // 4
    r = rng(801)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    lx = xs % T_
    ly = ys % T_
    d = np.minimum.reduce([lx, T_ - 1 - lx, ly, T_ - 1 - ly])
    rejunte = ss(10, 4, d)
    abaul = ss(4, 26, d)
    tiles = (ys // T_) * 4 + (xs // T_)
    var = r.uniform(-0.05, 0.05, 16)[tiles.astype(int)]
    ondula = espectral((h, w), 3.4, 802) * 0.03
    craq = rachaduras((h, w), 70, 803, passos=(5, 14), passo=(10, 35), larg=(0.6, 1.2), galhos=0.35)
    lasca = np.zeros((h, w), np.float32)
    for _ in range(10):  # cantos lascados
        cx = (r.integers(0, 4) * T_ + r.choice([6, T_ - 6]))
        cy = (r.integers(0, 4) * T_ + r.choice([6, T_ - 6]))
        dd = np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2) + espectral((h, w), 2.0, int(r.integers(1e6))) * 3
        lasca = np.maximum(lasca, ss(r.uniform(14, 30), 8, dd))
    gordura = ss(0.55, 0.9, n01(espectral((h, w), 2.3, 804)))
    cor = np.ones((h, w, 3), np.float32) * (0.86 + var[..., None])
    cor = mistura(cor, hexrgb('#3a362e'), rejunte)
    cor = mistura(cor, hexrgb('#6e6450'), lasca * (1 - rejunte) * 0.8)
    cor = mistura(cor, hexrgb('#8a7a5a'), gordura * 0.25 * (1 - rejunte))
    cor = cor * (1 - craq[..., None] * 0.25 * (1 - rejunte[..., None]))
    alt = abaul * 0.6 + ondula - rejunte * 0.2 - lasca * 0.3 - craq * 0.03
    rug = np.clip(0.12 + rejunte * 0.8 + lasca * 0.6 + gordura * 0.25 + craq * 0.2, 0, 1)
    return salvar('azulejo', cor, normal(alt, 3.5), rug, {'tingir': True, 'repete': '4x4'})


def marmore(shape, seed, claro, escuro, veia, intens=1.0):
    w = shape[1]
    q = espectral(shape, 3.0, seed)
    q2 = espectral(shape, 3.0, seed + 1)
    ys, xs = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    t = (xs + ys * 0.6) / w * 6 + q * 1.4 + q2 * 0.6
    v = 1 - np.abs(np.sin(t * math.pi))
    v = v ** 18 + (1 - np.abs(espectral(shape, 2.4, seed + 2))) ** 30 * 0.6
    nuvem = n01(espectral(shape, 2.6, seed + 3))
    cor = mistura(np.ones(shape + (3,), np.float32) * claro, escuro, nuvem * 0.35)
    cor = mistura(cor, veia, np.clip(v * intens, 0, 1))
    return cor, v


def m_xadrez(nome, c1, c2, seed):
    w = h = N
    T_ = w // 4
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    claro = ((xs // T_ + ys // T_) % 2 == 0).astype(np.float32)
    a, va = marmore((h, w), seed, hexrgb(c1), hexrgb(c1) * 0.85, hexrgb(c1) * 0.6, 0.8)
    b, vb = marmore((h, w), seed + 10, hexrgb(c2), hexrgb(c2) * 0.7, np.clip(hexrgb(c2) * 1.7 + 0.12, 0, 1), 0.55)
    cor = mistura(b, a, claro)
    lx = xs % T_
    ly = ys % T_
    d = np.minimum.reduce([lx, T_ - 1 - lx, ly, T_ - 1 - ly])
    junta = ss(5, 2, d)
    sujo = ss(0.5, 0.9, n01(espectral((h, w), 2.2, seed + 20)))
    arranhao = rachaduras((h, w), 200, seed + 21, passos=(2, 5), passo=(10, 40), larg=(0.6, 1.2), galhos=0)
    trinca = rachaduras((h, w), 6, seed + 22, passos=(8, 20), passo=(15, 40), larg=(1.0, 2.0), galhos=0.3)
    cor = mistura(cor, hexrgb('#1a1612'), junta * 0.9)
    cor = mistura(cor, hexrgb('#5a4a32'), sujo * 0.22)
    cor = cor * (1 - trinca[..., None] * 0.5) + arranhao[..., None] * 0.03
    alt = -junta * 0.3 - trinca * 0.1 - arranhao * 0.02 + espectral((h, w), 3.0, seed + 23) * 0.01
    rug = np.clip(0.1 + junta * 0.8 + sujo * 0.35 + arranhao * 0.25 + trinca * 0.3, 0, 1)
    return salvar(nome, cor, normal(alt, 3.0), rug, {'repete': '4x4'})


def m_tecido():
    """Tecido de estofado (trama + felpa + manchas), neutro para tingir."""
    w = h = N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    P = 16  # fios por 2048 px -> 128 fios na repeticao
    fio_x = np.sin(xs / P * math.pi * 2)
    fio_y = np.sin(ys / P * math.pi * 2)
    cruz = ((np.floor(xs / P) + np.floor(ys / P)) % 2) * 2 - 1
    trama = (np.abs(fio_x) * (cruz > 0) + np.abs(fio_y) * (cruz < 0))
    felpa = espectral((h, w), 0.7, 901, fmin=100)
    irregular = espectral((h, w), 1.4, 902, ax=1, ay=12) * 0.3 + espectral((h, w), 1.4, 903, ax=12, ay=1) * 0.3
    mancha, borda = manchas_agua((h, w), 5, 904, 90, 260)
    gasto = ss(0.6, 0.9, n01(espectral((h, w), 2.4, 905)))
    v = 0.78 + trama * 0.1 + felpa * 0.03 + irregular * 0.05
    cor = np.stack([v, v, v], -1)
    cor = cor * (1 - mancha[..., None] * 0.1) * (1 - borda[..., None] * 0.08)
    cor = mistura(cor, cor * 1.12, gasto * 0.5)
    alt = trama * 0.35 + felpa * 0.05 + irregular * 0.05 - gasto * 0.1
    rug = np.clip(0.9 + felpa * 0.03 - gasto * 0.12, 0, 1)
    return salvar('tecido', cor, normal(alt, 2.0), rug, {'tingir': True})


# ------------------------------------------------------------------ papeis de parede (as mesmas cores do jogo)
PAPEIS = {
    'papel_vinho': ('#4a1c22', (178, 128, 72, 0.24), 'damasco'),
    'papel_vinho2': ('#28301f', (188, 158, 88, 0.22), 'damasco'),
    'papel_verde': ('#26322a', (170, 150, 90, 0.30), 'listras'),
    'papel_bege': ('#5c503e', (34, 22, 12, 0.22), 'damasco'),
    'papel_flor': ('#5a4a3a', (110, 40, 50, 0.45), 'flor'),
    'papel_listras': ('#3c4650', (20, 25, 30, 0.35), 'listras'),
    'papel_losango': ('#4a3a4a', (170, 150, 120, 0.30), 'losango'),
    'papel_estrelas': ('#34445e', (230, 210, 140, 0.55), 'estrelas'),
    'papel_loja': ('#3a2224', (170, 130, 80, 0.30), 'flor'),
}


def motivo_papel(padrao, seed):
    """Mascara do desenho (0..1) em 2048, mesma geometria do papel do jogo (256 px -> x8)."""
    e = N / 256
    t = Tela(N, N, e)
    r = rng(seed)
    if padrao == 'listras':
        for x in range(0, 256, 32):
            t.poli([(x, -2), (x + 10, -2), (x + 10, 258), (x, 258)])
            t.poli([(x + 14, -2), (x + 15.2, -2), (x + 15.2, 258), (x + 14, 258)], 150)
    elif padrao == 'flor':
        for y in range(0, 256, 64):
            for x in range(0, 256, 64):
                ox = 32 if (y // 64) % 2 else 0
                cx, cy = x + ox + 16, y + 20
                for k in range(5):
                    a = k / 5 * math.pi * 2
                    t.elipse(cx + math.cos(a) * 7, cy + math.sin(a) * 7, 6, 3, a)
                t.elipse(cx, cy, 2.6, 2.6, 0, 200)
                t.linha(bez((cx, cy + 6), (cx - 4, cy + 14), (cx + 6, cy + 18), (cx + 2, cy + 28)), 1.2, 200)
                t.elipse(cx + 5, cy + 18, 4, 1.6, 0.6, 200)
                t.elipse(cx - 3, cy + 23, 3.5, 1.4, -0.6, 200)
    elif padrao == 'losango':
        for k in range(-256, 256, 32):
            t.linha([(k, 0), (k + 256, 256)], 2)
            t.linha([(k + 256, 0), (k, 256)], 2)
        for y in range(0, 256, 32):
            for x in range(0, 256, 32):
                t.elipse(x + 16, y, 2.2, 2.2, 0, 220)
    elif padrao == 'estrelas':
        for _ in range(26):
            cx, cy, rr = r.random() * 256, r.random() * 256, 2 + r.random() * 3.5
            pts = []
            for k in range(10):
                a = k / 10 * math.pi * 2 - math.pi / 2
                rad = rr if k % 2 == 0 else rr * 0.45
                pts.append((cx + math.cos(a) * rad, cy + math.sin(a) * rad))
            t.poli(pts)
        for _ in range(60):
            t.elipse(r.random() * 256, r.random() * 256, 0.7, 0.7, 0, 160, n=8)
    elif padrao == 'damasco':
        def motivo(cx, cy):
            P = lambda x, y: (cx + x, cy + y)
            t.poli(bez(P(0, -42), P(5, -20), P(5, 20), P(0, 42)) + bez(P(0, 42), P(-5, 20), P(-5, -20), P(0, -42)))
            for l in (-1, 1):
                t.linha(bez(P(0, 20), P(l * 24, 22), P(l * 28, -2), P(l * 15, -5)) + bez(P(l * 15, -5), P(l * 6, -7), P(l * 7, 6), P(l * 14, 4)), 2.2)
                t.linha(bez(P(0, -12), P(l * 20, -16), P(l * 22, -34), P(l * 9, -36)), 2.2)
                t.elipse(cx + l * 22, cy + 27, 7, 2.4, l * 0.7)
                t.elipse(cx + l * 9, cy - 36, 4, 1.8, -l * 0.5)
                t.linha(bez(P(l * 4, 30), P(l * 12, 40), P(l * 26, 40), P(l * 32, 34)), 1.4)
                t.elipse(cx + l * 33, cy + 33, 3, 1.4, l * 0.4)
            t.poli([P(0, -50), P(3, -45), P(0, -40), P(-3, -45)])
        for y in range(0, 256 + 64, 128):
            for x in range(0, 256 + 64, 128):
                motivo(x, y)
                motivo(x + 64, y + 64)
        for x in range(0, 256, 32):
            t.linha([(x + 16, -2), (x + 16, 258)], 1, 64)
    return borrar(t.arr(), 0.7)


def m_papel(nome):
    base, (r_, g_, b_, a_), padrao = PAPEIS[nome]
    seed = zlib.crc32(nome.encode()) % 100000
    w = h = N
    mot = motivo_papel(padrao, seed)
    cor_m = np.array([r_, g_, b_], np.float32) / 255
    cor = np.ones((h, w, 3), np.float32) * hexrgb(base)
    fibra = espectral((h, w), 0.8, seed + 1, fmin=120)
    nuvem = n01(espectral((h, w), 2.4, seed + 2))
    cor = cor * (0.9 + nuvem[..., None] * 0.15 + fibra[..., None] * 0.015)
    cor = mistura(cor, cor_m, mot * a_ * 1.15)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    # emendas das faixas de papel (4 por repeticao): leve linha e borda levantada
    em = np.zeros((h, w), np.float32)
    for k in range(4):
        dx = np.abs(xs - (k * w / 4 + 37))
        em = np.maximum(em, np.exp(-(dx / 2.2) ** 2))
    cor = cor * (1 - em[..., None] * 0.25)
    # amarelado de velho, escorridos de agua de cima, manchas com borda
    mancha, borda = manchas_agua((h, w), 4, seed + 3, 140, 360)
    yv = ys / h
    escorre = n01(espectral((h, w), 1.7, seed + 4, ax=0.04, ay=1)) * ss(0.65, 0.0, yv) * ss(0.55, 0.85, n01(espectral((h, w), 2.0, seed + 5, ax=0.2, ay=1)))
    cor = mistura(cor, hexrgb('#6a5530') * 0.8, mancha * 0.28)
    cor = mistura(cor, hexrgb('#2a1c0c'), borda * 0.4)
    cor = mistura(cor, hexrgb('#2a1a0c'), escorre * 0.45)
    # papel descascando: aparece o reboco claro com borda escura enrolada
    desc_r = n01(espectral((h, w), 2.6, seed + 6))
    desc = ss(0.935, 0.95, desc_r)
    fundo = ss(0.925, 0.935, desc_r)
    rolo = np.exp(-((desc_r - 0.935) / 0.004) ** 2)
    reboco = np.ones((h, w, 3), np.float32) * hexrgb('#6e6454') * (0.8 + n01(espectral((h, w), 1.0, seed + 7, fmin=40))[..., None] * 0.25)
    cor = mistura(cor, hexrgb('#8a7a58') * 0.8, fundo * 0.5)
    cor = mistura(cor, reboco, desc)
    cor = mistura(cor, hexrgb('#120a04'), rolo * 0.7)
    # mofo perto do rodape e sombra embaixo
    mofo = ss(0.6, 1.0, yv) * ss(0.7, 0.85, n01(espectral((h, w), 1.0, seed + 8, fmin=30)))
    cor = mistura(cor, hexrgb('#1e2818'), mofo * 0.55)
    cor = cor * (1 - ss(0.8, 1.0, yv)[..., None] * 0.45)
    alt = mot * 0.12 + fibra * 0.02 + em * 0.15 - desc * 0.35 + rolo * 0.4
    rug = np.clip(0.82 - mot * 0.12 - mancha * 0.05 + desc * 0.1 + mofo * 0.05, 0, 1)
    return salvar(nome, cor, normal(alt, 3.0), rug, {'papel': padrao})


def m_tijolo():
    """Parede de tijolos (8 fiadas x 4 tijolos por repeticao, como no jogo)."""
    w = h = N
    BW, BH = w // 4, h // 8
    r = rng(1101)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    fila = (ys // BH).astype(int)
    desl = (fila % 2) * (BW / 2)
    lx = (xs + desl) % BW
    ly = ys % BH
    col = ((xs + desl) // BW).astype(int) % 4
    idd = fila * 4 + col
    m = 14
    d = np.minimum.reduce([lx, BW - 1 - lx, ly, BH - 1 - ly])
    ruido_b = espectral((h, w), 2.2, 1102) * 3
    arg = ss(m - 2, m + 6, d + ruido_b)
    tons = r.uniform(0, 1, 64)
    tom = tons[idd % 64]
    c_a = hexrgb('#8a3e28')
    c_b = hexrgb('#5a2a1c')
    cor = mistura(c_a, c_b, tom)
    det = n01(espectral((h, w), 1.0, 1103, fmin=30))
    queim = ss(0.6, 0.95, n01(espectral((h, w), 2.4, 1104)))
    cor = cor * (0.85 + det[..., None] * 0.25)
    cor = mistura(cor, hexrgb('#1a120c'), queim * 0.35 * arg)
    furos = pontos((h, w), 900, 1105, 1.0, 3.5)
    lasc = ss(0.82, 0.9, n01(espectral((h, w), 1.8, 1106))) * arg
    argamassa = np.ones((h, w, 3), np.float32) * hexrgb('#7a756a') * (0.8 + det[..., None] * 0.3)
    cor = mistura(argamassa, cor, arg)
    cor = mistura(cor, cor * 0.6, lasc)
    cor = cor * (1 - furos[..., None] * 0.4)
    alt = arg * 0.8 + det * 0.05 - furos * 0.2 - lasc * 0.25
    rug = np.clip(0.8 + (1 - arg) * 0.15 + furos * 0.05, 0, 1)
    return salvar('tijolo', cor, normal(alt, 3.5), rug, {'repete': '8 fiadas'})


def m_grama():
    """Gramado molhado a noite: folhas finas em varios verdes, terra aparecendo, folhas secas."""
    w = h = N
    r = rng(1201)
    terra = n01(espectral((h, w), 2.0, 1202))
    dens = ss(0.25, 0.65, n01(espectral((h, w), 2.6, 1203)))
    base = mistura(np.ones((h, w, 3), np.float32) * hexrgb('#2a2116'), hexrgb('#1e2616'), dens)
    base = base * (0.8 + terra[..., None] * 0.3)
    alt_t = Tela(w, h)
    cor_img = Image.fromarray((np.clip(base, 0, 1) * 255).astype(np.uint8), 'RGB')
    dc = ImageDraw.Draw(cor_img)
    dens_px = dens
    for _ in range(140000):
        x, y = r.random() * w, r.random() * h
        if r.random() > dens_px[int(y) % h, int(x) % w] * 0.9 + 0.1:
            continue
        a = r.normal(-math.pi / 2, 0.6)
        L = r.uniform(10, 34)
        x2, y2 = x + math.cos(a) * L, y + math.sin(a) * L
        g = r.uniform(0.0, 1.0)
        cc = (int(28 + g * 36), int(38 + g * 46), int(18 + g * 18))
        lw = 2 if r.random() < 0.6 else 3
        for ox in (0, -w, w):
            for oy in (0, -h, h):
                if (ox and min(x, x2) > 40 and max(x, x2) < w - 40) or (oy and min(y, y2) > 40 and max(y, y2) < h - 40):
                    continue
                dc.line([(x + ox, y + oy), (x2 + ox, y2 + oy)], fill=cc, width=lw)
                alt_t.d.line([(x + ox, y + oy), (x2 + ox, y2 + oy)], fill=int(120 + g * 135), width=lw)
    for _ in range(260):  # folhas secas
        x, y = r.random() * w, r.random() * h
        a = r.random() * math.pi
        L = r.uniform(14, 30)
        cc = tuple(int(v) for v in (hexrgb('#5a3a1a') * 255 * r.uniform(0.6, 1.1)))
        pts = [(x + math.cos(a) * L, y + math.sin(a) * L), (x + math.cos(a + 1.57) * L * 0.4, y + math.sin(a + 1.57) * L * 0.4),
               (x - math.cos(a) * L, y - math.sin(a) * L), (x + math.cos(a - 1.57) * L * 0.4, y + math.sin(a - 1.57) * L * 0.4)]
        dc.polygon(pts, fill=cc)
        alt_t.d.polygon(pts, fill=150)
    cor = np.asarray(cor_img, np.float32) / 255
    alt = borrar(alt_t.arr(), 0.6)
    poca = ss(0.86, 0.9, n01(espectral((h, w), 2.8, 1204))) * (1 - dens)
    cor = mistura(cor, cor * 0.45, poca)
    rug = np.clip(0.75 - alt * 0.25 - poca * 0.6, 0, 1)  # molhado: folhas brilham um pouco
    return salvar('grama', cor, normal(alt * 0.9 - poca * 0.2, 2.5), rug, {})


def m_terra():
    """Caminho de terra com lama, pedrinhas e pocas de chuva (1:2)."""
    w, h = N // 2, N
    base = n01(espectral((h, w), 2.1, 1301))
    d1, d2, idd = worley((h, w), 40, 1302)
    pedra = ss(0.28, 0.16, d1) * (rng(1303).random(40 * 80 * 2)[idd % (40 * 80 * 2)] > 0.6)
    poca = ss(0.72, 0.78, n01(espectral((h, w), 2.9, 1304)))
    marcas = rachaduras((h, w), 50, 1305, passos=(3, 8), passo=(10, 30), larg=(2, 5), galhos=0.2)
    cor = mistura(np.ones((h, w, 3), np.float32) * hexrgb('#4a3826'), hexrgb('#241a10'), base)
    cor = mistura(cor, hexrgb('#6a645a'), pedra * 0.8)
    cor = cor * (1 - marcas[..., None] * 0.3)
    cor = mistura(cor, hexrgb('#0e0c0a'), poca * 0.7)
    alt = base * 0.3 + pedra * 0.5 - marcas * 0.2 - poca * 0.3 + espectral((h, w), 0.8, 1306, fmin=60) * 0.03
    alt = np.where(poca > 0.5, alt.min() + 0.01, alt)
    rug = np.clip(0.8 - poca * 0.75 - base * 0.1 + pedra * 0.05, 0.02, 1)
    return salvar('terra', cor, normal(alt, 3.0), rug, {}, aspecto=2.0)


def m_fachada():
    """Tabuas de madeira pintadas da fachada (16 por repeticao), tinta descascando e escorridos."""
    w = h = N
    n_t = 16
    ph = h // n_t
    r = rng(1401)
    alt = np.zeros((h, w), np.float32)
    var = np.zeros((h, w), np.float32)
    yy = np.arange(ph, dtype=np.float32)[:, None]
    for i in range(n_t):
        a = 0.2 + 0.8 * (yy / ph)  # sobreposicao: a tabua de cima cobre a de baixo (degrau)
        a = a * ss(0, 6, ph - 1 - yy) + 0.0
        alt[i * ph:(i + 1) * ph] = a
        var[i * ph:(i + 1) * ph] = r.uniform(-0.04, 0.04)
    t, s = veio((h, w), 1402, aneis=40, torcao=2)
    desc = ss(0.76, 0.8, n01(espectral((h, w), 2.4, 1403)))
    ys = np.arange(h, dtype=np.float32)[:, None] / h
    escorre = n01(espectral((h, w), 1.8, 1404, ax=0.04, ay=1)) * ss(0.7, 0.2, n01(espectral((h, w), 2.2, 1405, ax=0.1, ay=1)))
    tinta = np.ones((h, w, 3), np.float32) * hexrgb('#5e6466') * (0.92 + var[..., None] + n01(espectral((h, w), 1.0, 1406, fmin=50))[..., None] * 0.08)
    madeira = mistura(hexrgb('#4e4a44'), hexrgb('#2a2622'), t)
    cor = mistura(tinta, madeira, desc)
    cor = mistura(cor, hexrgb('#1c1a16'), escorre * 0.5)
    cor = cor * (1 - ss(0.35, 0.0, alt)[..., None] * 0.5)
    altura = alt - desc * 0.06 - s * desc * 0.05
    rug = np.clip(0.7 + desc * 0.2 - escorre * 0.15, 0, 1)
    return salvar('fachada', cor, normal(altura, 3.5), rug, {'repete': '16 tabuas'})


def arvores_veias(shape, n, seed):
    """Veias que se ramificam (largura diminui a cada galho)."""
    h, w = shape
    r = rng(seed)
    t = Tela(w, h, escala=K)

    def galho(x, y, a, lw, prof):
        pts = [(x, y)]
        for _ in range(int(r.integers(8, 22))):
            a += r.normal(0, 0.28)
            s = r.uniform(10, 22)
            x += math.cos(a) * s
            y += math.sin(a) * s
            pts.append((x, y))
            if prof < 3 and r.random() < 0.12:
                galho(x, y, a + r.choice([-1, 1]) * r.uniform(0.4, 1.0), lw * 0.62, prof + 1)
        t.linha(pts, lw, int(255 * (0.55 + 0.45 * lw / 7)))

    for _ in range(n):
        galho(r.random() * w / K, r.random() * h / K, r.random() * 6.28, r.uniform(3.5, 7.0), 0)
    return t.arr()


def m_pele_monstro():
    """Pele do Ouvinte: palida, umida, veias roxas, hematomas, rugas e poros (repete sem emenda, uso triplanar)."""
    w = h = N
    r = rng(1501)
    mosq = n01(espectral((h, w), 2.4, 1502))
    mosq2 = n01(espectral((h, w), 2.0, 1503))
    hema = borrar(ss(0.72, 0.92, n01(espectral((h, w), 2.8, 1504))), 3.0)
    # veias: cristas de ruido (onde o ruido cruza o zero) em duas escalas
    v1 = np.abs(espectral((h, w), 2.6, 1505) + espectral((h, w), 1.6, 1506) * 0.25)
    v2 = np.abs(espectral((h, w), 2.2, 1507) + espectral((h, w), 1.4, 1508) * 0.3)
    veia = np.maximum(ss(0.11, 0.0, v1) * ss(0.25, 0.6, n01(espectral((h, w), 2.4, 1509))),
                      ss(0.07, 0.0, v2) * 0.8 * ss(0.3, 0.65, n01(espectral((h, w), 2.4, 1510))))
    veia = np.clip(borrar(veia, 1.6) * 0.12 + borrar(arvores_veias((h, w), 11, 1519), 2.6) * 0.9, 0, 1)
    # rugas: bordas de celulas (pele de cadaver ressecada) + vincos alongados
    d1, d2, _ = worley((h, w), 70, 1511)
    cel = borrar(ss(0.09, 0.0, d2 - d1 + espectral((h, w), 1.5, 1518) * 0.03), 1.0)
    d1b, d2b, _ = worley((h, w), 220, 1512)
    celf = borrar(ss(0.12, 0.0, d2b - d1b), 0.6)
    vinco = np.abs(espectral((h, w), 1.9, 1513, ax=1, ay=5))
    vinco = ss(0.08, 0.0, vinco) * ss(0.4, 0.7, n01(espectral((h, w), 2.2, 1514)))
    poros = pontos((h, w), 9000, 1515, 0.8, 2.2)
    umido = ss(0.5, 0.8, n01(espectral((h, w), 2.2, 1516)))
    cor = mistura(np.ones((h, w, 3), np.float32) * hexrgb('#aaa294'), hexrgb('#827d6c'), mosq)
    cor = mistura(cor, hexrgb('#9a7c7c'), mosq2 * 0.4)
    cor = mistura(cor, hexrgb('#5a3446'), hema * 0.4)
    cor = mistura(cor, hexrgb('#4a3c62'), veia * 0.6)
    cor = cor * (1 - cel[..., None] * 0.05 - celf[..., None] * 0.05 - vinco[..., None] * 0.2 - poros[..., None] * 0.15)
    alt = -cel * 0.08 - celf * 0.1 - vinco * 0.3 + veia * 0.25 - poros * 0.12 + espectral((h, w), 2.6, 1517) * 0.15
    rug = np.clip(0.55 - umido * 0.3 + cel * 0.1 + vinco * 0.15 + poros * 0.1, 0.05, 1)
    return salvar('pele_monstro', cor, normal(alt, 4.0), rug, {'triplanar': True})


# ------------------------------------------------------------------ moveis (texturas proprias, mais detalhadas)
def craquele(shape, celulas, seed, cobertura=0.5):
    """Verniz velho rachado: rede fina de celulas, so em algumas manchas."""
    d1, d2, _ = worley(shape, celulas, seed)
    rede = ss(0.05, 0.0, d2 - d1)
    onde = ss(1 - cobertura - 0.15, 1 - cobertura + 0.15, n01(espectral(shape, 2.4, seed + 1)))
    return rede * onde


def m_nogueira():
    """Nogueira envernizada de movel antigo: veio fino e reto com 'chamas', poros escuros,
    verniz gasto nas quinas, craquele e riscos. Neutra (o jogo tinge com a cor de cada movel)."""
    w = h = N
    t, s = veio((h, w), 311, aneis=13, torcao=2.6, fibra=0.8, nos=2)
    risca = n01(espectral((h, w), 1.1, 319, ax=45, ay=1))  # riscas finas e compridas do veio
    figura = n01(espectral((h, w), 2.8, 312, ax=6, ay=1))
    cor = mistura(hexrgb('#9c7550'), hexrgb('#3a2213'), np.clip(t * 0.45 + risca * 0.35 + (1 - figura) * 0.3, 0, 1))
    craq = craquele((h, w), 90, 313, 0.45)
    riscos = rachaduras((h, w), 170, 315, passos=(1, 3), passo=(25, 70), larg=(0.6, 1.2), galhos=0)
    gasto = ss(0.66, 0.94, n01(espectral((h, w), 2.4, 316)))
    poeira = ss(0.7, 0.98, n01(espectral((h, w), 2.0, 317)))
    cor = cor * (1 - s[..., None] * 0.22)
    cor = mistura(cor, np.clip(cor * 1.3 + 0.03, 0, 1), gasto * 0.35)
    cor = cor * (1 - craq[..., None] * 0.35) + riscos[..., None] * 0.05
    cor = mistura(cor, np.array([0.42, 0.39, 0.35], np.float32), poeira * 0.18)
    alt = -s * 0.06 - risca * 0.02 - craq * 0.05 - riscos * 0.03 + espectral((h, w), 3.3, 318) * 0.012
    rug = np.clip(0.26 + s * 0.12 + gasto * 0.32 + craq * 0.22 + riscos * 0.3 + poeira * 0.25, 0, 1)
    return salvar('nogueira', cor, normal(alt, 6.0), rug, {'tingir': True})


def m_carvalho():
    """Carvalho (gavetas, portas e armarios claros): poros abertos em tracos, raios claros, verniz acetinado."""
    w = h = N
    t, s = veio((h, w), 321, aneis=16, torcao=2.8, fibra=0.45, nos=1)
    poro = ss(1.3, 2.4, espectral((h, w), 0.3, 322, ax=60, ay=1))
    raio = ss(2.0, 3.0, espectral((h, w), 0.6, 323, ax=7, ay=1)) * ss(0.4, 0.8, n01(espectral((h, w), 2.0, 324)))
    gasto = ss(0.65, 0.93, n01(espectral((h, w), 2.4, 325)))
    riscos = rachaduras((h, w), 120, 326, passos=(1, 3), passo=(25, 70), larg=(0.6, 1.2), galhos=0)
    cor = mistura(hexrgb('#c09a68'), hexrgb('#6b4a2a'), t * 0.75)
    cor = cor * (1 - poro[..., None] * 0.3) + raio[..., None] * 0.06
    cor = mistura(cor, np.clip(cor * 1.15 + 0.02, 0, 1), gasto * 0.3) + riscos[..., None] * 0.04
    alt = -s * 0.04 - poro * 0.08 + raio * 0.01 - riscos * 0.025 + espectral((h, w), 3.3, 327) * 0.01
    rug = np.clip(0.42 + poro * 0.25 - raio * 0.12 + gasto * 0.2 + riscos * 0.25, 0, 1)
    return salvar('carvalho', cor, normal(alt, 6.0), rug, {'tingir': True})


def m_veludo():
    """Veludo de estofado: pelo amassado (claro/escuro conforme o sentido do pelo), partes carecas
    onde aparece a trama, manchas de agua. Neutro para tingir."""
    w = h = N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    P = 7
    cruz = ((np.floor(xs / P) + np.floor(ys / P)) % 2) * 2 - 1
    trama = np.abs(np.sin(xs / P * math.pi)) * (cruz > 0) + np.abs(np.sin(ys / P * math.pi)) * (cruz < 0)
    pelo = espectral((h, w), 0.5, 931, fmin=220)
    amassado = n01(espectral((h, w), 2.3, 932, ax=1.7, ay=1))
    amassado2 = n01(espectral((h, w), 3.1, 933))
    gasto = ss(0.7, 0.94, n01(espectral((h, w), 2.4, 934)))
    mancha, borda = manchas_agua((h, w), 4, 935, 120, 320)
    v = 0.7 + (amassado - 0.5) * 0.26 + (amassado2 - 0.5) * 0.1 + pelo * 0.03
    v = v + gasto * (0.08 + trama * 0.05)
    cor = np.stack([v, v, v], -1) * (1 - mancha[..., None] * 0.12) * (1 - borda[..., None] * 0.1)
    alt = pelo * 0.05 + amassado * 0.06 + trama * gasto * 0.25 - gasto * 0.05
    rug = np.clip(0.93 - amassado * 0.12 + gasto * 0.05, 0, 1)
    return salvar('veludo', cor, normal(alt, 2.0), rug, {'tingir': True})


def m_esmalte():
    """Esmalte branco de fogao, geladeira, banheira e pia: lascas mostrando o ferro, ferrugem escorrendo, encardido."""
    w = h = N
    ond = espectral((h, w), 3.4, 941)
    sujo = ss(0.55, 0.95, n01(espectral((h, w), 2.3, 942)))
    zona = n01(borrar(pontos((h, w), 26, 943, 22, 60), 26.0))
    forma = (n01(espectral((h, w), 2.1, 944)) - 0.5) * 1.3 + (n01(espectral((h, w), 1.0, 949)) - 0.5) * 0.35
    lasca = ss(0.6, 0.64, zona * 0.85 + forma)  # lascas de borda irregular (o ruido deforma cada lasca)
    halo = np.clip(borrar(lasca, 14) * 2.2, 0, 1)
    escorre = ss(1.2, 2.6, espectral((h, w), 1.4, 945, ax=1, ay=14)) * ss(0.5, 0.8, n01(espectral((h, w), 2.2, 946)))
    riscos = rachaduras((h, w), 60, 947, passos=(1, 3), passo=(20, 60), larg=(0.6, 1.1), galhos=0)
    cor = np.ones((h, w, 3), np.float32) * hexrgb('#e8e3d8') * (1 + ond[..., None] * 0.01)
    cor = mistura(cor, hexrgb('#8f7d5c'), sujo * 0.3)
    cor = mistura(cor, hexrgb('#7a4a22'), np.clip(halo * 0.55 + escorre * 0.35, 0, 1))
    cor = mistura(cor, mistura(np.ones_like(cor) * hexrgb('#24201d'), np.ones_like(cor) * hexrgb('#5c2c12'), n01(espectral((h, w), 1.6, 948))), lasca)
    cor = cor * (1 - riscos[..., None] * 0.08)
    alt = ond * 0.01 - lasca * 0.12 - riscos * 0.01
    rug = np.clip(0.1 + sujo * 0.28 + halo * 0.35 + escorre * 0.2 + lasca * 0.7 + riscos * 0.2, 0, 1)
    return salvar('esmalte', cor, normal(alt, 3.0), rug, {'tingir': True})


def m_metal():
    """Metal velho (puxadores, latao, ferro): escovado, riscos, manchas de oxido e pontinhos de corrosao."""
    w = h = N
    escovado = espectral((h, w), 0.8, 951, ax=40, ay=1)
    manchas = n01(espectral((h, w), 2.6, 952))
    oxido = ss(0.62, 0.92, n01(espectral((h, w), 2.2, 953)))
    riscos = rachaduras((h, w), 140, 954, passos=(1, 3), passo=(20, 80), larg=(0.6, 1.3), galhos=0)
    pits = pontos((h, w), 900, 955, 0.8, 2.6)
    v = 0.66 + escovado * 0.035 - manchas * 0.12 - oxido * 0.12 + riscos * 0.14 - pits * 0.15
    cor = np.stack([v, v * 0.985, v * 0.96], -1)
    cor = mistura(cor, cor * np.array([1.0, 0.82, 0.62], np.float32), oxido * 0.5)
    alt = escovado * 0.01 - riscos * 0.04 - pits * 0.05 + oxido * 0.015
    rug = np.clip(0.28 + escovado * 0.03 + manchas * 0.2 + oxido * 0.38 + pits * 0.3 - riscos * 0.1, 0, 1)
    return salvar('metal', cor, normal(alt, 3.0), rug, {'tingir': True})


def m_papelao():
    """Papelao de caixa de mudanca: ondulado aparecendo, fibras, manchas de umidade, amassados."""
    w = h = N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    onda = np.sin(xs / 24 * 2 * math.pi)
    fibras = espectral((h, w), 0.9, 961, ax=3, ay=1)
    mancha, borda = manchas_agua((h, w), 6, 962, 90, 260)
    amassado = espectral((h, w), 2.9, 963)
    vinco = rachaduras((h, w), 10, 964, passos=(3, 8), passo=(40, 90), larg=(1.0, 2.0), galhos=0.1)
    v = 0.6 + fibras * 0.03 + onda * 0.012
    cor = np.stack([v, v * 0.78, v * 0.55], -1) * (1 - mancha[..., None] * 0.18) * (1 - borda[..., None] * 0.15)
    cor = cor * (1 - vinco[..., None] * 0.15)
    alt = onda * 0.02 + fibras * 0.01 + amassado * 0.05 - vinco * 0.08
    rug = np.clip(0.9 + fibras * 0.03 - mancha * 0.08, 0, 1)
    return salvar('papelao', cor, normal(alt, 2.5), rug, {'tingir': True})


def m_linho():
    """Linho de lencol (cobre moveis e forra as camas): trama fina com fios grossos, dobras, poeira, manchas amarelas."""
    w = h = N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    P = 6
    cruz = ((np.floor(xs / P) + np.floor(ys / P)) % 2) * 2 - 1
    trama = np.abs(np.sin(xs / P * math.pi)) * (cruz > 0) + np.abs(np.sin(ys / P * math.pi)) * (cruz < 0)
    fio = ss(1.6, 2.8, espectral((h, w), 0.7, 971, ax=30, ay=1)) + ss(1.6, 2.8, espectral((h, w), 0.7, 972, ax=1, ay=30))
    dobra = espectral((h, w), 3.2, 973, ax=1, ay=2.2)
    vinco = 1 - np.abs(espectral((h, w), 2.6, 974, ax=1, ay=1.6))
    poeira = ss(0.5, 0.92, n01(espectral((h, w), 2.0, 975)))
    mancha, borda = manchas_agua((h, w), 4, 976, 80, 220)
    v = 0.82 + trama * 0.06 + fio * 0.04 - np.clip(-dobra, 0, None) * 0.05
    cor = np.stack([v, v * 0.97, v * 0.9], -1)
    cor = mistura(cor, hexrgb('#8d877a'), poeira * 0.25)
    cor = mistura(cor, hexrgb('#a08a50'), np.clip(mancha * 0.18 + borda * 0.2, 0, 1))
    alt = trama * 0.12 + fio * 0.06 + dobra * 0.3 + vinco ** 6 * 0.15
    rug = np.clip(0.94 + poeira * 0.04 - trama * 0.04, 0, 1)
    return salvar('linho', cor, normal(alt, 2.2), rug, {'tingir': True})


def m_marmore_movel():
    """Marmore polido de bancada e tampo: veios, nuvens, riscos e marcas de copo."""
    w = h = N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    # veios: onde um ruido fractal cruza o zero nasce uma linha torta e ramificada (como no marmore de verdade)
    r1 = espectral((h, w), 2.3, 986, ax=1.8, ay=1, fmax=30) + espectral((h, w), 2.0, 991, fmax=110) * 0.12
    r2 = espectral((h, w), 2.0, 987, ax=1, ay=1.4, fmax=45)
    v = np.clip(1 - np.abs(r1) / 0.09, 0, 1) ** 1.5 * (0.35 + 0.65 * ss(0.3, 0.8, n01(espectral((h, w), 2.5, 989))))
    v = np.maximum(v, np.clip(1 - np.abs(r2) / 0.05, 0, 1) * 0.45 * ss(0.5, 0.9, n01(espectral((h, w), 2.5, 990))))
    nuvem = n01(espectral((h, w), 2.6, 988))
    cor = mistura(np.ones((h, w, 3), np.float32) * hexrgb('#e2ddd2'), hexrgb('#b4ad9f'), nuvem * 0.45)
    cor = mistura(cor, hexrgb('#5e584f'), np.clip(v * 0.8, 0, 1))
    riscos = rachaduras((h, w), 90, 982, passos=(1, 3), passo=(20, 60), larg=(0.6, 1.1), galhos=0)
    sujo = ss(0.6, 0.95, n01(espectral((h, w), 2.2, 983)))
    copos = np.zeros((h, w), np.float32)
    r = rng(984)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    for _ in range(5):
        cx, cy, rr = r.random() * w, r.random() * h, r.uniform(55, 85)
        dx = np.minimum(np.abs(xs - cx), w - np.abs(xs - cx))
        dy = np.minimum(np.abs(ys - cy), h - np.abs(ys - cy))
        d = np.sqrt(dx * dx + dy * dy) / rr
        copos = np.maximum(copos, np.exp(-((d - 1) / 0.05) ** 2) * r.uniform(0.4, 0.9))
    cor = mistura(cor, hexrgb('#8a7a5a'), sujo * 0.2) * (1 - copos[..., None] * 0.08) + riscos[..., None] * 0.03
    alt = -v * 0.01 - riscos * 0.02 + espectral((h, w), 3.4, 985) * 0.006
    rug = np.clip(0.1 + v * 0.08 + sujo * 0.25 + copos * 0.35 + riscos * 0.3, 0, 1)
    return salvar('marmore', cor, normal(alt, 3.0), rug, {'tingir': True})



# ------------------------------------------------------------------ personagem (neutras: o jogo tinge com a cor da loja)
def m_pele_humana():
    """Pele de rosto e maos: poros, linhas finas cruzadas, vincos, sardas e manchas avermelhadas leves."""
    w = h = N
    poros = pontos((h, w), 14000, 2101, 1.1, 2.4)
    d1, d2, _ = worley((h, w), 80, 2102)
    linhas = borrar(ss(0.06, 0.0, d2 - d1 + espectral((h, w), 1.5, 2103) * 0.02), 0.7)
    vinco = ss(0.06, 0.0, np.abs(espectral((h, w), 1.8, 2104, ax=1, ay=4))) * ss(0.45, 0.75, n01(espectral((h, w), 2.2, 2105)))
    mosq = n01(espectral((h, w), 2.6, 2106))
    verm = ss(0.55, 0.9, n01(espectral((h, w), 2.4, 2107)))
    sardas = pontos((h, w), 500, 2108, 2.0, 4.5) * ss(0.4, 0.8, n01(espectral((h, w), 2.0, 2109)))
    oleo = ss(0.55, 0.9, n01(espectral((h, w), 2.2, 2111)))
    base = 0.84 + mosq * 0.06
    cor = np.stack([base, base * 0.975, base * 0.955], -1)
    cor = mistura(cor, cor * np.array([1.0, 0.85, 0.83], np.float32), verm * 0.3)
    cor = mistura(cor, cor * np.array([0.8, 0.7, 0.6], np.float32), sardas * 0.45)
    cor = cor * (1 - poros[..., None] * 0.1 - linhas[..., None] * 0.05 - vinco[..., None] * 0.06)
    alt = -poros * 0.22 - linhas * 0.12 - vinco * 0.22 + espectral((h, w), 2.4, 2110) * 0.06
    rug = np.clip(0.6 + poros * 0.15 + linhas * 0.06 - oleo * 0.18, 0.05, 1)
    return salvar('pele_humana', cor, normal(alt, 2.6), rug, {'tingir': True})


def m_lona():
    """Sarja de algodao da jaqueta: diagonais da trama, fios irregulares, desgaste e poeira."""
    w = h = N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) / K
    P = 8
    diag = 0.5 + 0.5 * np.sin((xs + ys) / P * math.pi)
    fio = 0.5 + 0.5 * np.sin(xs / (P / 2) * math.pi)
    slub = espectral((h, w), 0.9, 2201, ax=1, ay=40)
    slub2 = espectral((h, w), 0.9, 2202, ax=40, ay=1)
    gasto = ss(0.55, 0.9, n01(espectral((h, w), 2.4, 2203)))
    poeira = ss(0.5, 0.95, n01(espectral((h, w), 2.0, 2204)))
    dobra = espectral((h, w), 3.0, 2205, ax=1, ay=2)
    v = 0.72 + diag * 0.09 + fio * 0.03 + slub * 0.025 + slub2 * 0.015
    cor = np.stack([v, v, v], -1)
    cor = mistura(cor, cor * 1.16, gasto * 0.4)
    cor = mistura(cor, hexrgb('#8a8070'), poeira * 0.14)
    alt = diag * 0.3 + fio * 0.1 + slub * 0.05 - gasto * 0.05 + dobra * 0.25
    rug = np.clip(0.88 + slub * 0.02 - gasto * 0.1, 0, 1)
    return salvar('lona', cor, normal(alt, 2.4), rug, {'tingir': True})


def m_jeans():
    """Brim (jeans): sarja inclinada com a trama branca aparecendo, fios grossos verticais, desbotado e bigodes."""
    w = h = N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) / K
    P = 8
    diag = 0.5 + 0.5 * np.sin((xs + 2 * ys) / P * math.pi)
    branca = ss(0.75, 1.0, 1 - diag) * (0.6 + 0.4 * n01(espectral((h, w), 0.8, 2301)))
    slub = espectral((h, w), 0.9, 2302, ax=1, ay=60)
    desb = ss(0.4, 0.95, n01(espectral((h, w), 2.6, 2303)))
    bigode = ss(0.05, 0.0, np.abs(espectral((h, w), 2.0, 2304, ax=6, ay=1))) * ss(0.5, 0.8, n01(espectral((h, w), 2.4, 2305)))
    v = 0.62 + diag * 0.06 + slub * 0.04 + branca * 0.16
    cor = np.stack([v, v, v], -1)
    cor = mistura(cor, cor * 1.25, np.clip(desb * 0.45 + bigode * 0.4, 0, 1))
    alt = diag * 0.35 + slub * 0.08 - bigode * 0.15
    rug = np.clip(0.9 + slub * 0.02 - desb * 0.04, 0, 1)
    return salvar('jeans', cor, normal(alt, 2.4), rug, {'tingir': True})


def m_couro():
    """Couro das botas e do cinto: grao de celulas, poros, vincos de dobra, arranhoes e partes gastas mais claras."""
    w = h = N
    d1, d2, _ = worley((h, w), 55, 2401)
    grao = borrar(ss(0.07, 0.0, d2 - d1 + espectral((h, w), 1.6, 2402) * 0.02), 0.8)
    d1b, d2b, _ = worley((h, w), 170, 2403)
    fino = borrar(ss(0.1, 0.0, d2b - d1b), 0.5)
    vinco = ss(0.05, 0.0, np.abs(espectral((h, w), 1.8, 2404, ax=1, ay=3))) * ss(0.4, 0.7, n01(espectral((h, w), 2.2, 2405)))
    risco = ss(0.025, 0.0, np.abs(espectral((h, w), 1.2, 2406, ax=1, ay=30))) * ss(0.6, 0.85, n01(espectral((h, w), 2.0, 2407)))
    gasto = ss(0.5, 0.9, n01(espectral((h, w), 2.4, 2408)))
    poros = pontos((h, w), 5000, 2409, 0.8, 1.6)
    v = 0.66 + n01(espectral((h, w), 2.2, 2410)) * 0.08
    cor = np.stack([v, v, v], -1)
    cor = cor * (1 - grao[..., None] * 0.12 - fino[..., None] * 0.06 - vinco[..., None] * 0.18 - poros[..., None] * 0.08)
    cor = mistura(cor, cor * 1.3, np.clip(gasto * 0.35 + risco * 0.5, 0, 1))
    alt = -grao * 0.25 - fino * 0.1 - vinco * 0.35 - risco * 0.1 - poros * 0.1
    rug = np.clip(0.48 + grao * 0.15 + gasto * 0.12 + risco * 0.2, 0.05, 1)
    return salvar('couro', cor, normal(alt, 3.0), rug, {'tingir': True})


def m_cabelo():
    """Cabelo curto: fios finos ao longo de v (o uv da escultura corre da testa para a nuca) e mechas."""
    w = h = N
    fios = espectral((h, w), 1.0, 2501, ax=1, ay=70)
    fios2 = espectral((h, w), 1.5, 2502, ax=1, ay=25)
    mechas = n01(espectral((h, w), 2.0, 2503, ax=1, ay=8))
    brilho = ss(0.6, 0.95, n01(espectral((h, w), 1.8, 2504, ax=1, ay=12)))
    v = 0.62 + fios * 0.07 + fios2 * 0.07 + (mechas - 0.5) * 0.22 + brilho * 0.08
    cor = np.stack([v, v * 0.98, v * 0.95], -1)
    alt = fios * 0.35 + fios2 * 0.3 + mechas * 0.25
    rug = np.clip(0.55 + fios * 0.04 - brilho * 0.15, 0.05, 1)
    return salvar('cabelo', cor, normal(alt, 2.2), rug, {'tingir': True})


def m_malha():
    """Malha de camiseta (jersey): colunas de laçadas em V, fios de algodao e bolinhas."""
    w = h = N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) / K
    P = 8
    cx = (xs % P) / P - 0.5
    fase = (ys / P + np.abs(cx) * 1.2) % 1
    alca = ss(0.0, 0.3, fase) * ss(1.0, 0.65, fase) * ss(0.5, 0.32, np.abs(cx))
    fio = espectral((h, w), 0.9, 2601, ax=1, ay=30) * 0.5 + espectral((h, w), 0.9, 2602, ax=30, ay=1) * 0.5
    bol = pontos((h, w), 1800, 2603, 1.0, 2.2)
    sujo = ss(0.55, 0.95, n01(espectral((h, w), 2.2, 2604)))
    v = 0.8 + alca * 0.08 + fio * 0.02 + bol * 0.05
    cor = np.stack([v, v, v * 0.985], -1)
    cor = mistura(cor, hexrgb('#8f8676'), sujo * 0.12)
    alt = alca * 0.35 + fio * 0.05 + bol * 0.1
    rug = np.clip(0.92 - alca * 0.03, 0, 1)
    return salvar('malha', cor, normal(alt, 2.0), rug, {'tingir': True})


# ------------------------------------------------------------------ exterior (quintal): telhado, casca, pedra, zinco, galpao, asfalto
def m_telha():
    """Telhado de telha colonial (capa e canal) de barro: 3 pares de colunas x 5 fiadas, limo nos canais e liquen nas capas."""
    w = h = N
    r = rng(1801)
    ncol, nfil = 6, 5
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    cw = w / ncol
    jit = espectral((h, w), 3.2, 1802) * 0.03 * cw
    xx = (xs + jit) % w
    col = (xx // cw).astype(int) % ncol
    fx = (xx % cw) / cw
    fil = (ys // (h / nfil)).astype(int) % nfil
    fy = 1.0 - (ys % (h / nfil)) / (h / nfil)  # 0 = borda de baixo da telha, 1 = topo (coberto pela de cima)
    capa = (col % 2 == 1)
    dx = np.abs(fx - 0.5) * 2
    alt_capa = 0.55 + 0.45 * np.sqrt(np.clip(1 - dx ** 2, 0, 1))
    alt_canal = 0.12 + 0.3 * dx ** 2
    alt = np.where(capa, alt_capa, alt_canal)
    # cada telha sobe um pouco na borda de baixo (encosta na de baixo) e deixa sombra logo abaixo
    alt = alt + (1 - fy) * 0.12
    borda = ss(0.9, 1.0, fy)  # perto do topo da telha = logo abaixo da borda da telha de cima
    idd = fil * ncol + col
    tons = r.uniform(-1, 1, nfil * ncol)
    tom = tons[idd]
    c1, c2, c3 = hexrgb('#a4532e'), hexrgb('#6e321c'), hexrgb('#b8784a')
    base = mistura(c1, c2, np.clip(0.5 + tom * 0.35, 0, 1))
    base = mistura(base, c3, ss(0.6, 1.0, tom) * 0.35)
    det = n01(espectral((h, w), 1.1, 1803, fmin=40))
    base = base * (0.84 + det[..., None] * 0.28)
    # sujeira escorrida nos canais, limo verde-escuro, liquen claro nas capas
    escorre = n01(espectral((h, w), 1.6, 1804, ax=0.05, ay=1))
    limo = ss(0.45, 0.85, escorre) * np.where(capa, 0.25, 0.9)
    liq = ss(0.82, 0.9, n01(espectral((h, w), 2.4, 1805))) * np.where(capa, 1.0, 0.2) * (pontos((h, w), 900, 1806, 2, 7) > 0.2)
    cor = mistura(base, hexrgb('#2a2a16'), limo * 0.55)
    cor = mistura(cor, hexrgb('#a8ab90'), liq * 0.6)
    sx = (fx - 0.5) * 2  # luz vindo da esquerda: a capa (convexa) clareia a esquerda, o canal (concavo) a direita
    luz = np.where(capa, 1.05 - sx * 0.28 - dx ** 6 * 0.35, 0.62 + sx * 0.2 - (1 - dx) * 0.12)
    cor = cor * luz[..., None]
    cor = cor * (0.55 + 0.45 * ss(0.0, 0.35, alt))[..., None]  # fundo do canal mais escuro
    cor = cor * (1 - borda * 0.45)[..., None]  # sombra da telha de cima
    lasca = rachaduras((h, w), 40, 1807, passos=(2, 5), passo=(10, 30), larg=(1, 2), galhos=0)
    cor = cor * (1 - lasca[..., None] * 0.3)
    altura = alt - borda * 0.25 - lasca * 0.05 + det * 0.03
    rug = np.clip(0.78 + limo * 0.12 - ss(0.5, 1.0, alt) * 0.1, 0, 1)
    largo = np.where(capa, alt_capa, alt_canal) * 70 + (1 - fy) * 14  # curvatura das telhas (forma grande)
    nor = normal(largo / K + altura * 3.0, 1.0)
    return salvar('telha', cor, nor, rug, {'repete': '3 pares x 5 fiadas'})


def m_casca():
    """Casca de arvore (1:2): placas compridas com fendas fundas, liquen e musgo."""
    w, h = N // 2, N
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    torce = espectral((h, w), 3.0, 1901, ax=0.5, ay=2.0)
    u = xs / w * 7 + torce * 0.55
    pl = np.floor(u)
    p = u - pl
    crista = ss(0.0, 0.3, p) * ss(1.0, 0.7, p)  # placas compridas separadas por fendas fundas
    v = ys / h * 9 + espectral((h, w), 2.6, 1902) * 0.35 + (pl * 0.37) % 1
    q = v - np.floor(v)
    quebra = ss(0.0, 0.05, q) * ss(1.0, 0.95, q)
    vert = n01(espectral((h, w), 2.2, 1903, ax=0.25, ay=3.0))
    fenda = crista * (0.35 + 0.65 * quebra)
    idd = ((pl.astype(int) % 7) * 9 + np.floor(v).astype(int) % 9)
    tons = rng(1904).uniform(-1, 1, 63)[idd % 63]
    base = mistura(hexrgb('#5e5144'), hexrgb('#3a2f26'), np.clip(0.5 + tons * 0.3 + (vert - 0.5) * 0.5, 0, 1))
    det = n01(espectral((h, w), 0.9, 1905, fmin=40))
    base = base * (0.8 + det[..., None] * 0.35)
    liq = ss(0.7, 0.86, n01(espectral((h, w), 2.4, 1906))) * fenda
    musgo = ss(0.72, 0.9, n01(espectral((h, w), 2.8, 1907)))
    cor = mistura(base, hexrgb('#8e9478'), liq * 0.55)
    cor = mistura(cor, hexrgb('#2e3a1a'), musgo * 0.5)
    cor = cor * (0.25 + 0.75 * fenda)[..., None]
    alt = fenda * 0.9 + det * 0.08 + vert * 0.15
    rug = np.clip(0.9 - liq * 0.05 + (1 - fenda) * 0.05, 0, 1)
    return salvar('casca', cor, normal(alt, 4.5), rug, {}, aspecto=2.0)


def m_pedra():
    """Alicerce de pedra (pedras irregulares com argamassa), umido."""
    w = h = N
    d1, d2, idd = worley((h, w), 7, 2001, cells_y=5)
    arg = ss(0.03, 0.11, d2 - d1)
    tons = rng(2002).uniform(0, 1, 7 * 5)[idd % 35]
    c = mistura(hexrgb('#6e6a60'), hexrgb('#3e3a34'), tons)
    c = mistura(c, hexrgb('#6a5644'), ss(0.7, 1.0, rng(2003).uniform(0, 1, 35)[idd % 35]) * 0.6)
    det = n01(espectral((h, w), 1.0, 2004, fmin=30))
    bossa = np.sqrt(np.clip(1 - d1 * 1.6, 0, 1))
    cor = c * (0.75 + det[..., None] * 0.3 + bossa[..., None] * 0.15)
    argamassa = np.ones((h, w, 3), np.float32) * hexrgb('#5a564e') * (0.8 + det[..., None] * 0.25)
    cor = mistura(argamassa * 0.75, cor, arg)
    musgo = ss(0.68, 0.88, n01(espectral((h, w), 2.4, 2005))) * (1 - arg * 0.6)
    cor = mistura(cor, hexrgb('#2c3818'), musgo * 0.6)
    alt = arg * (0.5 + bossa * 0.5) + det * 0.06
    rug = np.clip(0.85 - bossa * 0.1 + (1 - arg) * 0.1, 0, 1)
    return salvar('pedra', cor, normal(alt, 4.0), rug, {})


def m_zinco():
    """Telha de zinco (aco galvanizado) velha: cristais do galvanizado, ferrugem escorrida dos pregos."""
    w = h = N
    r = rng(2101)
    d1, d2, idd = worley((h, w), 24, 2102)
    cristal = rng(2103).uniform(-1, 1, 24 * 24 + 10)[idd % (24 * 24)]
    base = np.ones((h, w, 3), np.float32) * hexrgb('#8a8c8e') * (0.92 + cristal[..., None] * 0.06)
    escuro = n01(espectral((h, w), 2.4, 2104))
    base = base * (0.75 + escuro[..., None] * 0.3)
    # linhas de pregos (2 por repeticao) com ferrugem escorrendo para baixo
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    ferr = np.zeros((h, w), np.float32)
    for linha in (0.22, 0.72):
        y0 = linha * h
        for k in range(8):
            x0 = (k + 0.5) / 8 * w + r.uniform(-8, 8) * K
            dx = np.abs(xs - x0)
            dx = np.minimum(dx, w - dx)
            dy = (ys - y0) % h
            larg = (6 + dy / h * 30) * K
            ferr = np.maximum(ferr, np.exp(-(dx / larg) ** 2) * np.exp(-dy / (h * r.uniform(0.15, 0.5))) * r.uniform(0.5, 1))
    escorre = n01(espectral((h, w), 1.8, 2105, ax=0.06, ay=1))
    ferr = np.clip(ferr * (0.6 + escorre * 0.8) + ss(0.75, 0.95, n01(espectral((h, w), 2.6, 2106))) * 0.8, 0, 1)
    cor = mistura(base, hexrgb('#7a3e18'), ss(0.15, 0.7, ferr))
    cor = mistura(cor, hexrgb('#3a1c0c'), ss(0.6, 1.0, ferr) * 0.6)
    furos = pontos((h, w), 60, 2107, 2, 4)
    cor = cor * (1 - furos[..., None] * 0.6)
    alt = ferr * 0.08 + cristal * 0.01 - furos * 0.2
    rug = np.clip(0.45 + ferr * 0.45 + escuro * 0.1, 0, 1)
    return salvar('zinco', cor, normal(alt, 2.5), rug, {'tingir': True})


def m_galpao():
    """Tabuas verticais (8 por repeticao) de madeira acinzentada pelo tempo, frestas, nos e pregos enferrujados."""
    w = h = N
    r = rng(2201)
    n_t = 8
    pw = w // n_t
    tomv = np.zeros((h, w), np.float32)
    alt = np.zeros((h, w), np.float32)
    var = np.zeros((h, w), np.float32)
    xx = np.arange(pw, dtype=np.float32)[None, :]
    for i in range(n_t):
        t, s = veio((pw, h), 2210 + i, aneis=r.uniform(3, 6), torcao=r.uniform(1.0, 2.0), nos=int(r.integers(0, 3)))
        tomv[:, i * pw:(i + 1) * pw] = (t * 0.7 + s * 0.3).T
        borda = np.minimum(xx, pw - 1 - xx)
        alt[:, i * pw:(i + 1) * pw] = ss(0, 7 * K, borda) * 0.9 + 0.1 - s.T * 0.08
        var[:, i * pw:(i + 1) * pw] = r.uniform(-0.12, 0.12)
    fresta = ss(0.3, 0.05, alt)
    cinza = mistura(hexrgb('#7a756c'), hexrgb('#4a453e'), np.clip(tomv * 0.8 + var + 0.1, 0, 1))
    marrom = mistura(hexrgb('#6a4e34'), hexrgb('#3a2a1c'), tomv)
    agua = ss(0.4, 0.8, n01(espectral((h, w), 2.0, 2220, ax=0.3, ay=1)))
    cor = mistura(cinza, marrom, agua * 0.45)
    escorre = n01(espectral((h, w), 1.6, 2221, ax=0.05, ay=1))
    cor = cor * (0.8 + escorre[..., None] * 0.25)
    cor = cor * (1 - fresta[..., None] * 0.85)
    # pregos enferrujados (2 por tabua, em 2 alturas) com escorrido
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    prego = np.zeros((h, w), np.float32)
    for i in range(n_t):
        for yy in (0.18, 0.68):
            for lado in (0.3, 0.7):
                cx, cy = (i + lado) * pw, yy * h + r.uniform(-6, 6) * K
                d = np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2)
                prego = np.maximum(prego, ss(4 * K, 2 * K, d))
                dy = ys - cy
                ferr = np.exp(-((xs - cx) / (3 * K)) ** 2) * np.where(dy > 0, np.exp(-dy / (60 * K)), 0)
                cor = mistura(cor, hexrgb('#5a2c12'), ferr * 0.5)
    cor = mistura(cor, hexrgb('#2a1a10'), prego)
    altura = alt - prego * 0.1 + tomv * 0.05
    rug = np.clip(0.82 + fresta * 0.15 - agua * 0.05, 0, 1)
    return salvar('galpao', cor, normal(altura, 3.5), rug, {'repete': '8 tabuas verticais'})


def m_asfalto():
    """Asfalto velho de rua do interior: brita aparente, rachaduras e remendos."""
    w = h = N
    base = n01(espectral((h, w), 1.6, 2301))
    brita = pontos((h, w), 26000, 2302, 0.8, 2.6)
    cor = np.ones((h, w, 3), np.float32) * hexrgb('#2c2c2e') * (0.8 + base[..., None] * 0.35)
    cor = mistura(cor, hexrgb('#5a5856'), brita * 0.6)
    remendo = ss(0.78, 0.82, n01(espectral((h, w), 3.0, 2303)))
    cor = mistura(cor, hexrgb('#1a1a1c'), remendo * 0.7)
    rach = rachaduras((h, w), 30, 2304, passos=(8, 20), passo=(10, 30), larg=(1.2, 3.0), galhos=0.3)
    cor = cor * (1 - rach[..., None] * 0.7)
    poca = ss(0.8, 0.86, n01(espectral((h, w), 2.8, 2305)))
    cor = mistura(cor, cor * 0.5, poca)
    alt = brita * 0.3 + base * 0.1 - rach * 0.5 + remendo * 0.05 - poca * 0.2
    rug = np.clip(0.85 - poca * 0.8 - remendo * 0.1, 0.03, 1)
    return salvar('asfalto', cor, normal(alt, 3.0), rug, {})


MATERIAIS = {
    'nogueira': m_nogueira, 'carvalho': m_carvalho, 'veludo': m_veludo, 'esmalte': m_esmalte, 'metal': m_metal,
    'papelao': m_papelao, 'linho': m_linho, 'marmore': m_marmore_movel,
    'tabuas': m_tabuas, 'taco': m_taco, 'madeira': m_madeira, 'lambri': m_lambri, 'porta': m_porta,
    'gesso': m_gesso, 'concreto': m_concreto, 'azulejo': m_azulejo,
    'xadrez': lambda: m_xadrez('xadrez', '#d2ccbd', '#1c1a18', 1601),
    'xadrez2': lambda: m_xadrez('xadrez2', '#bdb6a5', '#33402f', 1701),
    'tecido': m_tecido, 'tijolo': m_tijolo, 'grama': m_grama, 'terra': m_terra, 'fachada': m_fachada,
    'pele_monstro': m_pele_monstro,
    'telha': m_telha, 'casca': m_casca, 'pedra': m_pedra, 'zinco': m_zinco, 'galpao': m_galpao, 'asfalto': m_asfalto,
    'pele_humana': m_pele_humana, 'lona': m_lona, 'jeans': m_jeans, 'couro': m_couro, 'cabelo': m_cabelo, 'malha': m_malha,
}
for _p in PAPEIS:
    MATERIAIS[_p] = (lambda n: (lambda: m_papel(n)))(_p)


def rodar(nome):
    import time
    t0 = time.time()
    st = MATERIAIS[nome]()
    print(f'{nome}: {time.time() - t0:.1f}s', flush=True)
    return nome, st


def main():
    nomes = sys.argv[1:] or list(MATERIAIS)
    os.makedirs(RAIZ, exist_ok=True)
    caminho = os.path.join(RAIZ, 'texturas.json')
    try:
        with open(caminho) as f:
            info = json.load(f)
    except Exception:
        info = {}
    with ProcessPoolExecutor(max_workers=int(os.environ.get('PROCS', '4'))) as ex:
        for nome, st in ex.map(rodar, nomes):
            info[nome] = st
    with open(caminho, 'w') as f:
        json.dump(dict(sorted(info.items())), f, indent=1, ensure_ascii=False)


if __name__ == '__main__':
    main()
