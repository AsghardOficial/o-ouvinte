# pinta4.py — quarta folha dos moveis: frentes de gaveta, forro, latao. Cada desenho tem cor, relevo e brilho:
#   python3 tools/moveis/pinta4.py <pasta de saida>  -> folha4_{1k,2k}.webp (cor) e folha4n_{1k,2k}.webp (R,G = inclinacao; B = quanto e fosco)
import os, sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); sys.path.insert(0, os.path.dirname(AQ))
from folha import REG4
import gerar_texturas as G
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
L = 2048; COR = np.full((L, L, 3), .5, np.float32); ALT = np.zeros((L, L), np.float32); BRI = np.full((L, L), .6, np.float32)
hx = lambda h: np.array([int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255.
ss = G.ss
def ru(w, h, cel, sem, oit=4, ex=1., ey=1.): # ruido suave 0..1 (cel = tamanho da mancha em pontos)
    a = np.zeros((h, w), np.float32); r = np.random.default_rng(sem); t = 0
    for o in range(oit):
        c = max(1.5, cel / 2 ** o); nx, ny = int(w / (c * ex)) + 4, int(h / (c * ey)) + 4; g = r.random((ny, nx)).astype(np.float32); y, x = np.mgrid[0:h, 0:w].astype(np.float32); a += mc(g, [y / (c * ey) + 1, x / (c * ex) + 1], order=3, mode='wrap') / 1.7 ** o; t += 1 / 1.7 ** o
    return np.clip(a / t, 0, 1)
def faixa(d, a, b, m=1.): return ss(a - m, a, d) * (1 - ss(b, b + m, d)) # 1 entre a e b
def rampa(t, *cs): # t 0..1 -> cor pela lista de cores
    cs = [hx(c) if isinstance(c, str) else c for c in cs]; t = np.clip(t, 0, 1) * (len(cs) - 1); i = np.minimum(t.astype(int), len(cs) - 2); f = (t - i)[..., None]; C = np.stack(cs); return C[i] * (1 - f) + C[i + 1] * f
def poe(n, c, a, b): x0, y0, x1, y1 = REG4[n]; h, w = y1 - y0, x1 - x0; COR[y0:y1, x0:x1] = np.clip(c[:h, :w], 0, 1); ALT[y0:y1, x0:x1] = a[:h, :w]; BRI[y0:y1, x0:x1] = np.clip(b[:h, :w], .05, 1)
def tam(n): x0, y0, x1, y1 = REG4[n]; return x1 - x0, y1 - y0

# ---------- madeiras ----------
def fibra(w, h, sem, comp=90, esp=1.5): # poros finos ao longo de x
    a = ru(w, h, esp * 2, sem, 2, comp / esp, 1.); return a
def raiz(w, h, sem, escala=1.): # raiz de nogueira: aneis em volta de muitos "olhos"
    e = escala; a = ru(w, h, 62 * e, sem, 3); b = ru(w, h, 70 * e, sem + 1, 3); y, x = np.mgrid[0:h, 0:w].astype(np.float32); X = x + (a - .5) * 120 * e; Y = y + (b - .5) * 120 * e
    f = ru(w, h, 44 * e, sem + 2, 3); f = mc(f, [np.clip(Y, 0, h - 1), np.clip(X, 0, w - 1)], order=1, mode='reflect'); an = f * 15; v = .5 + .5 * np.sin(2 * np.pi * an); fino = .5 + .5 * np.sin(2 * np.pi * an * 3.1 + 5 * a)
    olho = ss(.60, .80, f); t = .40 + .20 * (v - .5) + .045 * (fino - .5) + .10 * (ru(w, h, 5, sem + 5, 2) - .5) + .60 * (ru(w, h, 150 * e, sem + 4, 2) - .5) - .30 * olho * (1 - v)
    r = np.random.default_rng(sem + 9); p = np.zeros((h, w), np.float32); n = int(w * h / 900 / e / e); px, py = r.integers(0, w, n * 4), r.integers(0, h, n * 4); k = f[py, px] > .56; p[py[k], px[k]] = 1; p = gf(p, 1.25 * e) * 9; p2 = gf((p > .25).astype(np.float32), 2.6 * e)
    t = t - .55 * np.clip(p, 0, 1) + .12 * p2; c = rampa(t, '#1c0d06', '#472512', '#764422', '#9c6837', '#bd9058'); gx = np.gradient(gf(f, 3 * e), axis=1) * 26 * e; c = c * (1 + np.clip(gx, -.28, .28))[..., None] # (o brilho muda de lado conforme a curva da fibra)
    return c, -p * .5 + (v - .5) * .06
def chama(w, h, sem): # nogueira "em chama": a forquilha da arvore, em V espelhado
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); d = np.abs(x - w / 2); n = ru(w, h, 90, sem, 4); m = ru(w, h, 26, sem + 1, 3); f = y * .030 - np.sqrt(d * d + 40 ** 2) * .024 + (n - .5) * 5.2 + (m - .5) * .8; v = .5 + .5 * np.sin(2 * np.pi * f * .55); fi = .5 + .5 * np.sin(2 * np.pi * f * 2.3 + 3 * n)
    lin = np.exp(-(d / 16) ** 2); t = .43 + .30 * (v - .5) + .14 * (fi - .5) + .40 * (n - .5) - .16 * lin * v; c = rampa(t, '#1a0d07', '#43230f', '#74411d', '#9c6632', '#bd8a4c'); g = np.gradient(gf(f, 4), axis=1); return c * (1 + np.clip(g * 1.6, -.22, .22) * np.exp(-(d / 260) ** 2))[..., None], (v - .5) * .05
def reta(w, h, sem, cores=('#1a0b06', '#3a1a0c', '#5c2f17', '#7a4522'), comp=8., aneis=9): # veio reto ao longo de x
    n = ru(w, h, 46, sem, 3, comp, 1.); f = fibra(w, h, sem + 3, 120, 1.4); y = np.mgrid[0:h, 0:w][0].astype(np.float32) / max(h, 60); an = .5 + .5 * np.sin(2 * np.pi * (y * aneis + (n - .5) * 5)); t = .45 + .30 * (an - .5) + .55 * (n - .5) - .35 * ss(.62, .85, f); return rampa(t, *cores), -ss(.60, .85, f) * .35

# ---------- desgaste ----------
def riscos(w, h, sem, n, forte=1.): # riscos finos em varias direcoes
    im = Image.new('L', (w * 2, h * 2), 0); d = ImageDraw.Draw(im); r = np.random.default_rng(sem)
    for _ in range(n):
        x, y = r.random() * w * 2, r.random() * h * 2; a = r.normal(0, .5) + (0 if r.random() < .75 else math.pi / 2); l = r.exponential(46) + 10; b = a + r.normal(0, .12); d.line([(x, y), (x + math.cos(a) * l / 2, y + math.sin(a) * l / 2), (x + math.cos(a) * l / 2 + math.cos(b) * l / 2, y + math.sin(a) * l / 2 + math.sin(b) * l / 2)], fill=int(60 + r.random() * 195), width=1 if r.random() < .8 else 2)
    return np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255 * forte
def borda(w, h): y, x = np.mgrid[0:h, 0:w].astype(np.float32); return np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) # distancia ate a beirada
def velho(c, a, b, sem, maos=(), poeira=.35, risc=1.): # verniz velho: escurece nos cantos, gasto nas quinas, sujeira em volta dos puxadores, escorridos
    h, w = a.shape; d = borda(w, h); n = ru(w, h, 60, sem + 20, 4); m = ru(w, h, 14, sem + 21, 3); r = riscos(w, h, sem + 22, int(w * h / 3600 * risc)); y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    c = c * (.62 + .38 * ss(0, 30, d + (n - .5) * 26))[..., None]; q = (1 - ss(0, 5, d + (m - .5) * 9)) * .8 * ss(.40, .62, n); c = c * (1 - q[..., None]) + hx('#a67c4c') * .9 * q[..., None]; a = a - q * .5; b = b + q * .3
    for px, py, rx, ry in maos: e = np.sqrt(((x - px) / rx) ** 2 + ((y - py) / ry) ** 2) + (n - .5) * .5; k = (1 - ss(.45, 1.35, e)) * .30 * (.55 + .9 * m); c = c * (1 - k[..., None]) + hx('#140a06') * k[..., None]; k2 = faixa(e, 1.05, 1.35, .25) * .16; c = c + hx('#6a4a2a') * k2[..., None]; b = b - k * .22
    es = ru(w, h, 34, sem + 23, 3, .55, 5.) ; k = ss(.60, .80, es) * .24; c = c * (1 - k[..., None] * .7) ; b = b + k * .55; opaco = ss(.52, .70, n); b = b + opaco * .22; c = c + opaco[..., None] * .012
    c = c * (1 - .32 * r[..., None]) + hx('#b08a5c') * (r * .30)[..., None]; a = a - r * .8; b = b + r * .25; po = (1 - ss(0, 26, (h - 1 - y) + (m - .5) * 14)) * poeira; c = c * (1 - po[..., None] * .6) + hx('#7c7060') * (po * .34)[..., None]; b = b + po * .4; return c, a, b
def lascas(c, a, b, sem, qt=5, fundo='#8c6238', lado=None): # pedacinhos da folha de madeira que se soltaram perto das beiradas
    h, w = a.shape; r = np.random.default_rng(sem + 40); m = ru(w, h, 9, sem + 41, 2); y, x = np.mgrid[0:h, 0:w].astype(np.float32); K = np.zeros((h, w), np.float32)
    for _ in range(qt): px = r.random() * w; py = h - 1 if r.random() < .7 else 0; rx, ry = 7 + r.random() * 22, 3 + r.random() * 7; K = np.maximum(K, 1 - ss(.75, 1., np.hypot((x - px) / rx, (y - py) / ry) + (m - .5) * .8))
    s = gf(K, 1.) - K; f, _ = reta(w, h, sem + 42, ('#5a3c20', '#7a5430', '#94693e', '#a87c4e'), 10); return c * (1 - K[..., None]) * (1 - np.clip(s, 0, 1) * .8)[..., None] + f * .85 * K[..., None], a - K * 1.6, b * (1 - K) + .85 * K
def rachas(c, a, sem, n=5): # trincas finas do ressecamento, ao longo do veio
    h, w = a.shape; im = Image.new('L', (w * 2, h * 2), 0); d = ImageDraw.Draw(im); r = np.random.default_rng(sem + 60)
    for _ in range(n):
        x, y = r.random() * w * 2, r.random() * h * 2; P = [(x, y)]
        for _ in range(int(5 + r.random() * 16)): x += 9 + r.random() * 12; y += r.normal(0, 1.7); P.append((x, y))
        d.line(P, fill=230, width=1)
    k = np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255; return c * (1 - .8 * k[..., None]), a - k * 1.5

# ---------- faixas em volta do painel ----------
def quadro(w, h, sem, larg, cores=('#120604', '#2c1109', '#481f10', '#5f2e18')): # faixa atravessada (o veio sai do painel para fora), cortada a 45 graus nos cantos
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); lat = np.minimum(x, w - 1 - x) < np.minimum(y, h - 1 - y); V, a1 = reta(w, h, sem, cores, 8.); q = max(w, h); U, a2 = reta(q, q, sem + 5, cores, 8.); U, a2 = U.transpose(1, 0, 2)[:h, :w], a2.T[:h, :w]; return np.where(lat[..., None], V, U), np.where(lat, a1, a2) # nos lados o veio e deitado; em cima e embaixo, em pe
def filete(c, a, d, p0, esp, cor): k = faixa(d, p0, p0 + esp, .8); return c * (1 - k[..., None]) + hx(cor) * k[..., None], a * (1 - k)
def espinha(w, h, d, p0, larg, sem): # espinha de peixe: duas tiras com o veio em diagonais opostas
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); lat = np.minimum(x, w - 1 - x) < np.minimum(y, h - 1 - y); u = np.where(lat, y, x); s = d - p0; k = faixa(d, p0, p0 + larg, .8); z = np.where(s < larg / 2, s, larg - s); f = .5 + .5 * np.sin((u + z * 1.6) * 1.05 + (ru(w, h, 12, sem, 2) - .5) * 4); c = rampa(f * .8 + .1, '#3a1b0c', '#7a4620', '#b98148'); c = c * (1 - .5 * faixa(s, larg / 2 - .6, larg / 2 + .6, .6))[..., None]; return c, k
def verniz(n, c, a, larg, sem, maos, tipo='A', lx=0): # monta a frente toda: painel + espinha + filetes + faixa
    h, w = a.shape; d = borda(w, h); F, fa = quadro(w, h, sem + 7, larg); m = ss(larg - .7, larg + .7, d); C = F * (1 - m[..., None]) + c * m[..., None]; A = fa * (1 - m) + a * m
    if tipo == 'A': e, k = espinha(w, h, d, larg, 9, sem + 8); C = C * (1 - k[..., None]) + e * k[..., None]; A = A * (1 - k); C, A = filete(C, A, d, larg - 2.2, 1.6, '#caa368'); C, A = filete(C, A, d, larg + 9, 1.6, '#caa368'); C, A = filete(C, A, d, larg + 11.2, 1.0, '#120805')
    else: C, A = filete(C, A, d, larg - 1.5, 3.0, '#d2b07a'); C, A = filete(C, A, d, larg + 3.2, 2.0, '#0e0705')
    return C, A

def antiga(): # tres gavetas com a mesma folha de raiz, espelhada no meio
    W, H = 1024, 612; m, am = raiz(W // 2, H, 11, 1.25); C = np.concatenate([m, m[:, ::-1]], 1); A = np.concatenate([am, am[:, ::-1]], 1); lin = np.exp(-((np.arange(W) - W / 2 + .5) / .9) ** 2)[None, :, None]; C = C * (1 - .55 * lin)
    for k in range(3):
        c, a = C[204 * k:204 * k + 204].copy(), A[204 * k:204 * k + 204].copy(); c, a = verniz(k, c, a, 17, 30 + k, None); b = np.full(a.shape, .40, np.float32); c, a = rachas(c, a, 70 + k, 7); c, a, b = velho(c, a, b, 100 + k * 7, [(W * .235, 100, 88, 52), (W * .765, 100, 88, 52)]); c, a, b = lascas(c, a, b, 130 + k, [2, 3, 6][k]); poe(f'gA{k}', c, a, b)
def deco(): # anos 30: chama espelhada e losango
    W, H = 1024, 612; C, A = chama(W, H, 21); y, x = np.mgrid[0:204, 0:W].astype(np.float32)
    for k in range(3):
        c, a = C[204 * k:204 * k + 204].copy(), A[204 * k:204 * k + 204].copy(); lo = np.abs(x - W / 2 + .5) / 150 + np.abs(y - 101.5) / 66; R1, _ = raiz(W, 204, 60 + k, .8); f = 1 - ss(.985, 1.0, lo); c = c * (1 - f[..., None]) + np.clip(R1 * 1.35 + .03, 0, 1) * f[..., None]
        for p, e, q in ((1.0, .03, '#0e0705'), (1.035, .022, '#d8b880'), (.60, .02, '#0e0705')): z = faixa(lo, p, p + e, .008); c = c * (1 - z[..., None]) + hx(q) * z[..., None]
        for sx in (-1, 1): z = 1 - ss(.97, 1., np.abs(x - W / 2 - sx * 404) / 26 + np.abs(y - 101.5) / 40); c = c * (1 - z[..., None]) + hx('#140907') * z[..., None]; z = 1 - ss(.95, 1., np.abs(x - W / 2 - sx * 404) / 17 + np.abs(y - 101.5) / 28); c = c * (1 - z[..., None]) + hx('#c49a5e') * z[..., None]
        c, a = verniz(k, c, a, 13, 230 + k, None, 'B'); b = np.full(a.shape, .34, np.float32); c, a = rachas(c, a, 270 + k, 5); c, a, b = velho(c, a, b, 300 + k * 7, [(W * .5, 100, 62, 44)]); c, a, b = lascas(c, a, b, 330 + k, [1, 2, 4][k]); poe(f'gB{k}', c, a, b)
# ---------- pintura descascada ----------
def descasca(c, sem, forte=.5, qb=26, beira=1., madeira=('#3c2412', '#5c3a1e', '#7a5230', '#94693f')): # tinta que falta (mais nas beiradas): devolve cor, relevo, brilho
    h, w = c.shape[:2]; d = borda(w, h); n = ru(w, h, 34, sem, 5); m = ru(w, h, 7, sem + 1, 3); f = n + (m - .5) * .34 + .34 * beira * np.exp(-d / qb); lim = .965 - .30 * forte; k = ss(lim, lim + .018, f); M, _ = reta(w, h, sem + 2, madeira, 9.); hal = np.clip(gf(k, 1.6) * 1.6 - k, 0, 1); cr = np.abs(ru(w, h, 11, sem + 3, 2) - .5); cr = (1 - ss(.0, .014, cr)) * ss(.45, .7, n) * (1 - k)
    C = c * (1 - .28 * hal[..., None]) * (1 - .30 * cr[..., None]) * (1 - k[..., None]) + M * k[..., None]; return C, -(k * 1.5) - cr * .7, .46 * (1 - k) + .86 * k + .1 * cr
def suja(c, b, sem, maos=(), am=.30, cor='#6e5a34', beira=1.): # amarelado, escorridos, gordura em volta do puxador
    h, w = c.shape[:2]; n = ru(w, h, 80, sem, 4); e = ru(w, h, 26, sem + 1, 3, .5, 6.); d = borda(w, h); y, x = np.mgrid[0:h, 0:w].astype(np.float32); k = np.clip(am * ss(.42, .75, n) + .30 * ss(.62, .82, e) + .34 * beira * np.exp(-d / 13), 0, .75); c = c * (1 - k[..., None]) + c * hx(cor) * 1.7 * k[..., None]
    for px, py, rx, ry in maos: q = np.hypot((x - px) / rx, (y - py) / ry) + (n - .5) * 1.1 + (e - .5) * .5; k = (1 - ss(.35, 1.4, q)) * .34; c = c * (1 - k[..., None]) + c * hx('#4c3a22') * 1.2 * k[..., None]; b = b - k * .14
    r = riscos(w, h, sem + 5, int(w * h / 5200)); return c * (1 - .35 * r[..., None]), b + r * .1
def flor(d, x, y, r, cor, s, rn): # rosa pintada a mao: pinceladas em volta do miolo
    c2 = tuple(int(v * .62) for v in cor); cl = tuple(min(255, int(v * 1.22 + 22)) for v in cor); a0 = rn.random() * 6
    for i, (k, q) in enumerate(((1., cor), (.78, c2), (.62, cor), (.40, cl), (.22, c2))):
        for j in range(6 if i < 3 else 4): a = a0 + j * 2 * math.pi / (6 if i < 3 else 4) + i * .5; px, py = x + math.cos(a) * r * k * .52, y + math.sin(a) * r * k * .52; e = r * (.56 if i < 3 else .34) * (k + .2); d.ellipse([(px - e) * s, (py - e * .86) * s, (px + e) * s, (py + e * .86) * s], fill=q + (225,))
def folhinha(d, x, y, a, t, cor, s): P = [(x + math.cos(a) * t * u - math.sin(a) * t * .30 * math.sin(math.pi * u) * l, y + math.sin(a) * t * u + math.cos(a) * t * .30 * math.sin(math.pi * u) * l) for l in (1, -1) for u in (np.linspace(0, 1, 8) if l == 1 else np.linspace(1, 0, 8))]; d.polygon([(p * s, q * s) for p, q in P], fill=cor + (235,)); d.line([(x * s, y * s), ((x + math.cos(a) * t * .9) * s, (y + math.sin(a) * t * .9) * s)], fill=tuple(int(v * .7) for v in cor) + (255,), width=max(1, s // 2))
def ramo(d, x, y, comp, dir_, s, rn, tam_=1.): # ramo com rosas, botoes e miosotis
    V, R_, A_, M_ = (92, 116, 78), (178, 78, 82), (92, 122, 158), (206, 168, 84); P = [(x + dir_ * comp * t, y + math.sin(t * 5.2) * 13 * tam_) for t in np.linspace(0, 1, 24)]; d.line([(p * s, q * s) for p, q in P], fill=V + (255,), width=int(1.8 * s))
    for i in range(2, 23, 2): p, q = P[i]; folhinha(d, p, q, (math.pi / 2 if i % 4 else -math.pi / 2) + dir_ * (.9 if dir_ > 0 else -.9) * (1 if i % 4 else -1) + (math.pi if dir_ < 0 else 0) * 0, (13 + rn.random() * 8) * tam_, tuple(int(v * (.85 + rn.random() * .3)) for v in V), s)
    for t in (.30, .55, .78, .97):
        i = int(t * 23); p, q = P[i]; o = (10 + rn.random() * 6) * tam_ * (1 if i % 2 else -1)
        for k in range(5): a = k * 2 * math.pi / 5; e = 3.1 * tam_; d.ellipse([(p + math.cos(a) * e * 1.2 - e) * s, (q + o + math.sin(a) * e * 1.2 - e) * s, (p + math.cos(a) * e * 1.2 + e) * s, (q + o + math.sin(a) * e * 1.2 + e) * s], fill=A_ + (240,))
        d.ellipse([(p - 1.8) * s, (q + o - 1.8) * s, (p + 1.8) * s, (q + o + 1.8) * s], fill=M_ + (255,))
    flor(d, x, y, 23 * tam_, R_, s, rn); flor(d, x + dir_ * 34 * tam_, y + 6 * tam_, 14 * tam_, (196, 122, 116), s, rn)
def pintada(w, h, sem, base='#cdc3a4', risco='#6f8794', desenho=None, forte=.5, maos=(), beira=1.):
    c = np.broadcast_to(hx(base), (h, w, 3)).copy(); br = fibra(w, h, sem + 9, 60, 1.6); c = c * (.95 + .10 * br)[..., None]; d = borda(w, h)
    if risco: k = faixa(d, 15, 19, .8) * .9 + faixa(d, 22, 23.4, .8) * .7; c = c * (1 - k[..., None]) + hx(risco) * k[..., None]
    if desenho:
        s = 3; im = Image.new('RGBA', (w * s, h * s), (0, 0, 0, 0)); desenho(ImageDraw.Draw(im, 'RGBA'), s, np.random.default_rng(sem + 11)); im = im.resize((w, h), Image.LANCZOS); q = np.asarray(im, np.float32) / 255; al = (q[..., 3] * (.80 + .20 * br))[..., None]; c = c * (1 - al) + q[..., :3] * al
    c, a, b = descasca(c, sem, forte, beira=beira); c, b = suja(c, b, sem + 30, maos, beira=beira); return c, a + (br - .5) * .16, b
def infantil():
    for k in range(3):
        W, H = 1024, 204; f = lambda d, s, rn, k=k: (ramo(d, W / 2 - 4, H / 2 - 4 + (k - 1) * 2, 118, -1, s, rn, 1.12), ramo(d, W / 2 + 4, H / 2 - 4 + (k - 1) * 2, 118, 1, s, rn, 1.12), [flor(d, W * q, H * .30, 10, (178, 78, 82), s, rn) for q in (.055, .945)], [folhinha(d, W * q, H * .36, a, 15, (92, 116, 78), s) for q in (.055, .945) for a in (.7, 2.4)])
        c, a, b = pintada(W, H, 400 + 13 * k, desenho=f, forte=[.42, .50, .66][k], maos=[(W * .235, 100, 60, 44), (W * .765, 100, 60, 44)]); poe(f'gC{k}', c, a, b)
def criados():
    w, h = tam('criadoA'); m, am = raiz(w // 2, h, 511, 1.05); c = np.concatenate([m, m[:, ::-1]], 1); a = np.concatenate([am, am[:, ::-1]], 1); c, a = verniz(0, c, a, 13, 520, None); b = np.full(a.shape, .40, np.float32); c, a = rachas(c, a, 530, 3); c, a, b = velho(c, a, b, 540, [(w / 2, h / 2, 62, 46)]); c, a, b = lascas(c, a, b, 541, 2); poe('criadoA', c, a, b)
    w, h = tam('criadoC'); f = lambda d, s, rn: ([ramo(d, w / 2 + q * 62, h / 2, 74, q, s, rn, .84) for q in (-1, 1)]); c, a, b = pintada(w, h, 560, desenho=f, forte=.5, maos=[(w / 2, h / 2, 48, 40)]); poe('criadoC', c, a, b)
def mesas(): # escrivaninhas e aparadores: mogno de veio reto com filete; as pequenas em raiz
    for n, sem, mm in (('mesaA', 610, 2), ('mesaB', 640, 2)):
        w, h = tam(n); c, a = reta(w, h, sem, ('#240c06', '#4c1e0e', '#74351a', '#965026'), 9., 5); fi = ru(w, h, 9, sem + 2, 2, .8, 7.); c = c * (.88 + .28 * fi)[..., None]; c, a = verniz(n, c, a, 11, sem + 5, None, 'A' if n == 'mesaA' else 'B'); b = np.full(a.shape, .38, np.float32); c, a = rachas(c, a, sem + 6, 4); c, a, b = velho(c, a, b, sem + 7, [(w * .25, h / 2, 58, 34), (w * .75, h / 2, 58, 34)]); c, a, b = lascas(c, a, b, sem + 8, 3); poe(n, c, a, b)
    for n, sem in (('mesaP0', 670), ('mesaP1', 690)): w, h = tam(n); m, am = raiz(w // 2, h, sem, 1.); c = np.concatenate([m, m[:, ::-1]], 1); a = np.concatenate([am, am[:, ::-1]], 1); c, a = verniz(n, c, a, 11, sem + 5, None); b = np.full(a.shape, .40, np.float32); c, a = rachas(c, a, sem + 6, 3); c, a, b = velho(c, a, b, sem + 7, [(w / 2, h / 2, 60, 38)]); c, a, b = lascas(c, a, b, sem + 8, 2); poe(n, c, a, b)
VERDE = '#9aa58a'
def cozinha():
    for k in range(2): n = f'coz{k}'; w, h = tam(n); c, a, b = pintada(w, h, 720 + 17 * k, VERDE, None, None, [.27, .38][k], [(w / 2, h / 2, 86, 44)]); poe(n, c, a, b)
    for k in range(2): n = f'cozP{k}'; w, h = tam(n); c, a, b = pintada(w, h, 760 + 17 * k, VERDE, None, None, [.30, .42][k], [(w * (.90 if k == 0 else .10), h * .16, 60, 60)]); poe(n, c, a, b)
    w, h = tam('pintado'); c, a, b = pintada(w, h, 800, '#cdc3a4', None, None, .52, (), 0.); poe('pintado', c, a, b); w, h = tam('pintadoV'); c, a, b = pintada(w, h, 820, VERDE, None, None, .52, (), 0.); poe('pintadoV', c, a, b)
def forros(): # papel antigo no fundo da gaveta: raminhos e listras, manchado e rasgado
    for k, (fundo, t1, t2) in enumerate((('#cbbd98', (142, 70, 72), (98, 112, 80)), ('#b9c0ae', (72, 96, 122), (106, 112, 84)))):
        n = f'forro{k}'; w, h = tam(n); s = 3; im = Image.new('RGB', (w * s, h * s), tuple(int(v * 255) for v in hx(fundo))); d = ImageDraw.Draw(im, 'RGBA'); rn = np.random.default_rng(850 + k)
        if k == 0: [d.line([(x * s, 0), (x * s, h * s)], fill=(150, 120, 80, 70), width=s) for x in range(0, w, 32)]
        for i, x in enumerate(range(16, w + 16, 32)):
            for y in range(-8 + (16 if i % 2 else 0), h + 16, 32):
                [folhinha(d, x, y + 5, a, 9, t2, s) for a in (.6, 2.5, 1.57)]
                for j in range(5): a = j * 2 * math.pi / 5 + .3; d.ellipse([(x + math.cos(a) * 3.4 - 2.7) * s, (y + math.sin(a) * 3.4 - 2.7) * s, (x + math.cos(a) * 3.4 + 2.7) * s, (y + math.sin(a) * 3.4 + 2.7) * s], fill=t1 + (225,))
                d.ellipse([(x - 1.6) * s, (y - 1.6) * s, (x + 1.6) * s, (y + 1.6) * s], fill=(214, 178, 98, 255))
        c = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; nn = ru(w, h, 90, 860 + k, 4); mn = ru(w, h, 30, 861 + k, 4); an = np.abs(nn - .56); k2 = (1 - ss(.0, .02, an)) * .35 + ss(.56, .75, nn) * .28; c = c * (1 - k2[..., None]) + c * hx('#7a5a30') * 1.35 * k2[..., None]; do = np.abs(ru(w, h, 120, 862 + k, 1) - .5); vin = (1 - ss(0, .006, do)); c = c * (1 - .25 * vin[..., None]); q = borda(w, h); c = c * (.66 + .34 * ss(0, 24, q + (mn - .5) * 20))[..., None]; r = ss(.80, .815, mn + .16 * np.exp(-q / 16)); P, _ = reta(w, h, 870 + k, ('#5a4228', '#78593a', '#8f6d49', '#a5835c'), 10); c = c * (1 - r[..., None]) + P * .8 * r[..., None]; poe(n, c, vin * .5 - r * .8, np.full((h, w), .92, np.float32))
def dentro(): # lateral da gaveta: pinho com o encaixe "rabo de andorinha" na ponta da frente (esquerda)
    P = ('#6a4c2c', '#8a663e', '#a58053', '#ba966a'); w, h = tam('pinho'); c, a = reta(w, h, 900, P, 10, 6); n = ru(w, h, 60, 901, 4); r = riscos(w, h, 902, 40); c = c * (.80 + .30 * n)[..., None] * (1 - .3 * r[..., None]); poe('pinho', c, a, np.full((h, w), .80, np.float32))
    c, a = reta(w, h, 910, P, 10, 5); c = c * (.80 + .30 * ru(w, h, 60, 911, 4))[..., None]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); nr = 4; ph = h / nr; F, _ = reta(h, w, 915, ('#2c1409', '#4a2512', '#6a3a1e', '#7e4a28'), 6); F = F.transpose(1, 0, 2)[:h, :w]; K = np.zeros((h, w), np.float32)
    for i in range(nr + 1): cy = i * ph; meia = 5.5 + (x / 34) * 9.; K = np.maximum(K, (1 - ss(-.6, .6, np.abs(y - cy) - meia)) * (1 - ss(33, 34.5, x))) # pinos da frente aparecendo entre os rabos
    K = 1 - (1 - K); C = c * (1 - K[..., None]) + F * K[..., None]; e = np.hypot(*np.gradient(gf(K, .8))) * 2.2; C = C * (1 - np.clip(e, 0, 1) * .75)[..., None]; g = faixa(x, 36.2, 37.2, .5) * .5; C = C * (1 - g[..., None]); poe('rabo', C, a - e * .8 - g * .5, np.full((h, w), .78, np.float32))
def metais(): # latao velho: escurecido no fundo, polido onde a mao passa
    w, h = tam('latao'); n = ru(w, h, 46, 950, 4); m = ru(w, h, 9, 951, 3); r = riscos(w, h, 952, 190); v = ss(.60, .82, n + (m - .5) * .4); c = rampa(.30 + .60 * n + (m - .5) * .22, '#5a4a30', '#8c7446', '#bda064', '#d8bd82'); c = c * (1 - v[..., None] * .55) + hx('#4c5a48') * v[..., None] * .42; c = c * (1 - .22 * r[..., None]) + r[..., None] * .10; poe('latao', c, (m - .5) * .5 - r * .8 - v * .3, np.clip(.62 + .42 * v + .20 * (n - .5) - .1 * r, 0, 1))
    poe('louca', np.broadcast_to(hx('#d8d0bc'), (64, 64, 3)).copy() * (.90 + .16 * ru(64, 64, 20, 960, 3))[..., None], np.zeros((64, 64), np.float32), .16 + .25 * ru(64, 64, 16, 961, 3))
    poe('branco', np.ones((64, 64, 3), np.float32), np.zeros((64, 64), np.float32), np.ones((64, 64), np.float32)); w, h = tam('espelhoF'); poe('espelhoF', np.full((h, w, 3), .02, np.float32), np.zeros((h, w), np.float32), np.ones((h, w), np.float32))
def tampos(): # tampo com marcas de copo, poeira e um retangulo limpo onde ficou alguma coisa
    w, h = tam('tampo'); c, a = reta(w, h, 980, ('#1c0d06', '#3c2010', '#5e3719', '#7c4e27'), 9, 7); b = np.full((h, w), .42, np.float32); y, x = np.mgrid[0:h, 0:w].astype(np.float32); n = ru(w, h, 40, 981, 4)
    for px, py, r in ((90, 96, 27), (118, 118, 27), (310, 210, 24)): q = np.abs(np.hypot(x - px, y - py) - r) + (n - .5) * 3; k = (1 - ss(1.2, 3.4, q)) * .55; c = c * (1 - k[..., None]) + hx('#a58c68') * k[..., None] * .8; b = b + k * .4
    po = ss(.30, .62, n) * .5; c = c * (1 - po[..., None] * .5) + hx('#6e6658') * po[..., None] * .22; b = b + po * .5; c, a, b = velho(c, a, b, 990, (), .1); poe('tampo', c, a, b)
PARTES = [antiga, deco, infantil, criados, mesas, cozinha, forros, dentro, metais, tampos]
def salva(pasta, forca=2.4):
    os.makedirs(pasta, exist_ok=True); cor = Image.fromarray((np.clip(COR, 0, 1) * 255 + .5).astype(np.uint8)); gy, gx = np.gradient(ALT * forca)
    for x0, y0, x1, y1 in REG4.values(): gx[y0:y1, [x0, x1 - 1]] = 0; gy[[y0, y1 - 1], x0:x1] = 0 # (nada de degrau falso na beirada do desenho)
    nx, ny = -gx, gy; l = np.sqrt(nx * nx + ny * ny + 1); N = np.stack([nx / l * .5 + .5, ny / l * .5 + .5, BRI], -1); nor = Image.fromarray((np.clip(N, 0, 1) * 255 + .5).astype(np.uint8))
    for t, l, q, qn in (('2k', 2048, 80, 78), ('1k', 1024, 82, 80)): cor.resize((l, l), Image.LANCZOS).save(f'{pasta}/folha4_{t}.webp', quality=q, method=6); nor.resize((l, l), Image.LANCZOS).save(f'{pasta}/folha4n_{t}.webp', quality=qn, method=6)
    cor.save(f'{pasta}/folha4.png')
if __name__ == '__main__':
    import time
    for f in PARTES: t = time.time(); f(); print(f.__name__, '%.1fs' % (time.time() - t), flush=True)
    salva(sys.argv[1]); print({f: os.path.getsize(os.path.join(sys.argv[1], f)) // 1024 for f in sorted(os.listdir(sys.argv[1])) if f.startswith('folha4')})
