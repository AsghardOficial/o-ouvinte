# oleo.py — transforma as fotos (retratos.py e cenas do jogo) em pinturas a oleo antigas e monta a folha dos quadros:
# python3 tools/moveis/oleo.py <pasta dos retratos> [nomes...]   -> <pasta>/oleo_<nome>.png ; com 'folha' monta assets/moveis/quadros1_*.webp
import os, sys, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as gf, sobel, map_coordinates
from scipy.spatial import cKDTree
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); W, H = 700, 912; pi = math.pi
def ruido(w, h, cel, sem=0, oit=4):
    r = np.random.default_rng(sem + 5); o = np.zeros((h, w)); tot = 0
    for k in range(oit): c = max(1., cel / 2 ** k); a = r.random((int(h / c) + 3, int(w / c) + 3)); y, x = np.mgrid[0:h, 0:w]; o += map_coordinates(a, [y / c, x / c], order=1) * .55 ** k; tot += .55 ** k
    return o / tot
def fundo(sem, claro=(96, 78, 50), escuro=(26, 20, 13), cx=.42, cy=.40): # fundo de estudio pintado
    y, x = np.mgrid[0:H, 0:W]; d = np.hypot((x / W - cx) * 1.0, (y / H - cy) * 1.15); k = np.clip(1 - d / .72, 0, 1) ** 1.2 * (.75 + .5 * ruido(W, H, 220, sem)); k = np.clip(k, 0, 1)[..., None]; return np.array(escuro, float) * (1 - k) + np.array(claro, float) * k
def pelos(d, p, ang, comp, lado, n, cor, larg, r, abre=1.): # barba/bigode: fios curvos a partir de um ponto
    for _ in range(n): a = ang + (r.random() - .5) * abre; x, y = p[0] + (r.random() - .5) * larg, p[1] + (r.random() - .5) * larg * .4; l = comp * (.6 + .6 * r.random()); pts = [(x, y)]; [pts.append((pts[-1][0] + math.cos(a + lado * k * .12) * l / 6, pts[-1][1] + math.sin(a + lado * k * .12) * l / 6)) for k in range(6)]; j = .75 + .5 * r.random(); d.line(pts, fill=tuple(int(c * j) for c in cor), width=int(2 + 2 * r.random()), joint='curve')
def bigode(im, g, cor, tam=1., barba=False, r=np.random.default_rng(3)):
    d = ImageDraw.Draw(im); L = g['olhoL']; b, q = np.array(g['boca']), np.array(g['queixo']); ox = (np.array(g['olhoE']) + g['olhoD']) / 2; vert = b - ox; vert = vert / np.linalg.norm(vert); hor = np.array([-vert[1], vert[0]]); c = q * .55 + b * .45
    if barba:
        for t in np.linspace(-1, 1, 40): p = b + vert * L * (.95 - .42 * t * t) + hor * t * L * .82; pelos(d, p, math.atan2(vert[1], vert[0]) - t * .5, L * .50 * tam, 0, 14, cor, L * .22, r, .9)
    c = q * .80 + b * .20; me = [abs(np.dot(np.array(g[k]) - c, hor)) for k in ('olhoE', 'olhoD')]; lado = {}
    for k, m in zip(('olhoE', 'olhoD'), me): lado[1 if np.dot(np.array(g[k]) - ox, hor) > 0 else -1] = max(m, L * .16) # (de tres quartos, o lado de la do rosto e mais curto)
    for s in (-1, 1):
        M = lado[s] * 2
        for t in np.linspace(.02, .74, 16): p = c + hor * s * t * M * .54 + vert * (t ** 2) * L * .12; a = math.atan2(hor[1] * s + vert[1] * .40, hor[0] * s + vert[0] * .40); pelos(d, p, a, M * .30 * tam, s, 12, cor, L * .085, r, .7)
    return im

def pinta(ref, sem=1, raios=(15, 8, 4, 2.2), detalhe=None, base=(58, 44, 28)):
    """pinceladas de verdade: camadas do pincel grosso ao fino, seguindo as formas (metodo de Hertzmann), com relevo da tinta"""
    r = np.random.default_rng(sem); ref = ref.astype(float); T = np.zeros_like(ref) + base; alt = np.zeros((H, W)); im = Image.fromarray(T.astype(np.uint8)); ia = Image.fromarray((alt * 0 + 90).astype(np.uint8)); d, da = ImageDraw.Draw(im), ImageDraw.Draw(ia)
    for ci, R in enumerate(raios):
        bl = np.stack([gf(ref[..., k], R * .55) for k in range(3)], -1); lum = bl @ [.3, .59, .11]; s = max(1.0, R * .5); gx, gy = gf(sobel(lum, 1), s), gf(sobel(lum, 0), s); at = np.asarray(im, float); dif = np.abs(at - bl).sum(-1); dif = gf(dif, R * .4); passo = R * (1.05 if ci < 2 else .95); lim = (0, 26, 22, 18)[ci] if ci < 4 else 14; ys, xs = np.mgrid[0:H - 1:passo, 0:W - 1:passo]; P = np.stack([xs.ravel(), ys.ravel()], 1) + (r.random((xs.size, 2)) - .5) * passo; P = np.clip(P, 0, [W - 1, H - 1]); e = dif[P[:, 1].astype(int), P[:, 0].astype(int)]
        q = e > lim * (1 if detalhe is None or ci < 2 else 1 - .6 * detalhe[P[:, 1].astype(int), P[:, 0].astype(int)]); P = P[q]; r.shuffle(P); nmax = (9, 9, 8, 6)[min(ci, 3)]
        for x, y in P:
            c = bl[int(y), int(x)]; j = (r.normal(0, 5.5 - ci) + r.normal(0, 2.2, 3)); c = np.clip(c + j, 0, 255); pts = [(x, y)]; dx0 = dy0 = 0; comp = 0
            for k in range(nmax):
                xi, yi = int(min(max(x, 0), W - 1)), int(min(max(y, 0), H - 1))
                if k > 2 and np.abs(bl[yi, xi] - at[yi, xi]).sum() < np.abs(bl[yi, xi] - c).sum(): break
                g1, g2 = gx[yi, xi], gy[yi, xi]; m = math.hypot(g1, g2)
                if m < 1.2: a = 2.2 + .9 * math.sin(xi * .011 + sem) + .7 * math.cos(yi * .013); dx, dy = math.cos(a), math.sin(a) # sem forma: pincelada solta
                else: dx, dy = -g2 / m, g1 / m
                if dx * dx0 + dy * dy0 < 0: dx, dy = -dx, -dy
                dx, dy = .55 * dx + .45 * dx0, .55 * dy + .45 * dy0; m = math.hypot(dx, dy) + 1e-6; dx, dy = dx / m, dy / m; x, y = x + dx * R, y + dy * R; dx0, dy0 = dx, dy; pts.append((x, y))
            if len(pts) < 2: continue
            f = tuple(int(v) for v in c); h = int(r.integers(70, 150)); w = max(1, int(R * 1.75)); d.line(pts, fill=f, width=w, joint='curve'); da.line(pts, fill=h, width=w, joint='curve')
            if R > 3: # cerdas: fios mais claros e mais escuros ao longo da pincelada
                nb = 4 if R > 6 else 2; n = np.array(pts); tg = np.gradient(n, axis=0); nn = np.stack([-tg[:, 1], tg[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-6
                for o in np.linspace(-.7, .7, nb): v = r.normal(0, 5); q2 = [tuple(z) for z in n + nn * o * R * .8]; d.line(q2, fill=tuple(int(min(255, max(0, u + v))) for u in c), width=max(1, int(R * .28))); da.line(q2, fill=int(np.clip(h + v * 7, 0, 255)), width=max(1, int(R * .28)))
    return np.asarray(im, float), np.asarray(ia, float) / 255

def envelhece(a, alt, sem=1, forte=1.):
    r = np.random.default_rng(sem + 77); g = gf(alt, .7); rel = (np.roll(g, 1, 0) - g) * 1.0 + (np.roll(g, 1, 1) - g) * .8; a = a * (1 + np.clip(rel * 1.5, -.16, .20))[..., None]
    # verniz amarelado e cantos escuros
    y, x = np.mgrid[0:H, 0:W]; v = np.clip(np.hypot((x / W - .5) * 1.25, (y / H - .5) * 1.15) - .30, 0, 1); a = a * np.array([1.02, .93, .74]) * (1 - .95 * v ** 1.5)[..., None] * (.82 + .30 * ruido(W, H, 260, sem))[..., None] + np.array([9, 6, 2])
    # craquele: rachaduras finas, mais fortes em algumas partes
    n = 3400; p = r.random((n, 2)) * [W, H]; k = cKDTree(p); g2 = np.stack([(x + 6 * (ruido(W, H, 26, sem + 1) - .5) * 2).ravel(), (y + 6 * (ruido(W, H, 26, sem + 2) - .5) * 2).ravel()], 1); dd, _ = k.query(g2, k=2); f = (dd[:, 1] - dd[:, 0]).reshape(H, W); q = np.clip(1 - f / 1.15, 0, 1); onde = np.clip((ruido(W, H, 170, sem + 3) - .40) * 3.4, 0, 1); a = a * (1 - .52 * forte * q * onde)[..., None]
    a += (np.clip((ruido(W, H, 4, sem + 4, 2) - .62) * 3, 0, 1) * 10 * ruido(W, H, 90, sem + 6))[..., None] # poeira
    return np.clip(a, 0, 255)
def risca(a, g, sem=1, n=46, raio=.40): # olhos arrancados: riscos fundos ate a tela
    im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); r = np.random.default_rng(sem + 9); L = g['olhoL']
    for k in ('olhoE', 'olhoD'):
        c = np.array(g[k]); base = r.random() * pi
        for i in range(n):
            q = (i / n); an = base + r.normal(0, .55) + (pi / 2 if r.random() < .25 else 0); l = L * raio * (.55 + .75 * r.random()); o = c + r.normal(0, L * .085, 2); cv = r.normal(0, .5); pts = [(o[0] + math.cos(an + cv * t) * l * t, o[1] + math.sin(an + cv * t) * l * t) for t in np.linspace(-1, 1, 7)]
            cor = (20, 13, 9) if r.random() < .62 else (176, 156, 118); d.line(pts, fill=cor, width=int(1 + 2.4 * r.random()), joint='curve')
        d.ellipse([c[0] - L * .15, c[1] - L * .13, c[0] + L * .15, c[1] + L * .13], fill=(8, 5, 4))
        for i in range(14): an = r.random() * 2 * pi; l = L * .24 * r.random(); d.line([tuple(c), (c[0] + math.cos(an) * l, c[1] + math.sin(an) * l)], fill=(8, 5, 4), width=int(2 + 3 * r.random()))
    return np.asarray(im, float)
def escorre(a, g, sem=1): # tinta preta escorrendo dos olhos
    im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); r = np.random.default_rng(sem); L = g['olhoL']
    for k in ('olhoE', 'olhoD'):
        x, y = g[k]; d.ellipse([x - L * .27, y - L * .17, x + L * .27, y + L * .17], fill=(9, 6, 5))
        for i in range(7): ox = x + (r.random() - .5) * L * .42; l = L * (.5 + 1.9 * r.random() ** 1.6); w = 2 + 4 * r.random(); pts = [(ox + math.sin(t * 5 + i) * 1.6, y + l * t) for t in np.linspace(0, 1, 12)]; d.line(pts, fill=(9, 6, 5), width=int(w), joint='curve'); d.ellipse([pts[-1][0] - w * .8, pts[-1][1] - w, pts[-1][0] + w * .8, pts[-1][1] + w], fill=(9, 6, 5))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.6)), float)

def retrato(P, nome, sem, trata=None, bg=((96, 78, 50), (26, 20, 13)), pelo=None):
    im = Image.open(f'{P}/{nome}.png').convert('RGBA').resize((W, H)); g = json.load(open(f'{P}/{nome}.json'))
    if pelo: im = bigode(im, g[0], **pelo)
    a = np.asarray(im, float); al = a[..., 3:] / 255; ref = a[..., :3] * al + fundo(sem, *bg) * (1 - al); det = np.zeros((H, W)); y, x = np.mgrid[0:H, 0:W]
    for q in g: c = (np.array(q['olhoE']) + q['olhoD'] + q['boca']) / 3; det = np.maximum(det, np.clip(1.5 - np.hypot(x - c[0], (y - c[1]) * .8) / (q['olhoL'] * 1.5), 0, 1))
    menor = min(q['olhoL'] for q in g); t, h = pinta(ref, sem, (15, 8, 4, 2.2) if menor > 60 else (12, 6, 3, 1.6), det); t = t * (1 - .35 * det[..., None]) + ref * .35 * det[..., None]; a = envelhece(t, h, sem)
    for q in g:
        if trata == 'risca': a = risca(a, q, sem)
        if trata == 'escorre': a = escorre(a, q, sem)
    return a
def cena(cam, cx, cy, alt, sem, tom=1., clarear=1.2): # recorte de uma foto do jogo
    im = Image.open(cam).convert('RGB'); w, h = im.size; ah = alt * h; aw = ah * W / H; im = im.crop((int(cx * w - aw / 2), int(cy * h - ah / 2), int(cx * w + aw / 2), int(cy * h + ah / 2))).resize((W, H), Image.LANCZOS); a = np.asarray(im, float); a = 255 * (a / 255) ** (1 / clarear) * tom; t, h = pinta(a, sem, (13, 7, 3.6, 2.)); return envelhece(t, h, sem)

# ---------- o desenho de giz de cera da Clara ----------
LETRA = dict(E=[[(1, 0), (0, 0), (0, 1), (1, 1)], [(0, .5), (.7, .5)]], L=[[(0, 0), (0, 1), (.9, 1)]], M=[[(0, 1), (0, 0), (.5, .6), (1, 0), (1, 1)]], O=[[(.5, 0), (.05, .3), (.1, .8), (.5, 1), (.95, .75), (.95, .25), (.5, 0)]], R=[[(0, 1), (0, 0), (.8, .1), (.8, .45), (0, .55), (.9, 1)]], A=[[(0, 1), (.5, 0), (1, 1)], [(.2, .62), (.8, .62)]], N=[[(0, 1), (0, 0), (.95, 1), (.95, 0)]], P=[[(0, 1), (0, 0), (.85, .1), (.8, .5), (0, .55)]], I=[[(.4, 0), (.4, 1)]], U=[[(0, 0), (.05, .8), (.5, 1), (.95, .8), (.95, 0)]], X=[[(0, 0), (1, 1)], [(1, 0), (0, 1)]], C=[[(.95, .15), (.4, 0), (.05, .5), (.4, 1), (.95, .85)]], F=[[(1, 0), (0, 0), (0, 1)], [(0, .5), (.7, .5)]], T=[[(0, 0), (1, 0)], [(.5, 0), (.5, 1)]], S=[[(.9, .1), (.3, 0), (.1, .3), (.8, .6), (.8, .95), (.05, .95)]], D=[[(0, 0), (0, 1), (.7, .85), (.9, .4), (.6, .05), (0, 0)]], V=[[(0, 0), (.5, 1), (1, 0)]])
def giz():
    r = np.random.default_rng(8); papel = np.ones((H, W, 3)) * (206, 192, 160) * (.86 + .2 * ruido(W, H, 240, 2))[..., None]; gr = ruido(W, H, 2.6, 9, 2); T = [papel]
    def traco(pts, cor, larg=7, falha=.50): # risco de giz: falha onde o papel e fundo
        m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m); p = [(x + r.normal(0, 1.5), y + r.normal(0, 1.5)) for x, y in pts]; d.line(p, fill=255, width=larg, joint='curve'); [d.ellipse([x - larg / 2, y - larg / 2, x + larg / 2, y + larg / 2], fill=255) for x, y in p]; a = np.asarray(m.filter(ImageFilter.GaussianBlur(1.1)), float) / 255; a = a * np.clip((gr - falha + .32 * a) * 6, 0, 1) * .92; T[0] = T[0] * (1 - a[..., None]) + np.array(cor, float) * a[..., None]
    def rabisco(x0, y0, x1, y1, cor, passo=9, larg=8, ang=.5): # pintar por dentro, ziguezague
        p = []; y = y0; s = 0
        while y < y1: p.append(((x0 if s else x1) + r.normal(0, 5), y + (0 if s else (x1 - x0) * ang * .12))); y += passo * (.8 + .4 * r.random()); s ^= 1
        if len(p) > 1: traco(p, cor, larg, .54)
    def texto(t, x, y, tam, cor, larg=6):
        for c in t:
            if c == ' ': x += tam * .55; continue
            til = c in 'ÃÕ'; q = LETRA[{'Ã': 'A', 'Õ': 'O'}.get(c, c)]; k = tam * (.85 + .3 * r.random()); dy = r.normal(0, tam * .06); inc = r.normal(0, .06)
            for l in q: traco([(x + (a + inc * (1 - b)) * k * .62, y + dy + b * k) for a, b in l], cor, larg, .42)
            if til: traco([(x + k * t_ * .62, y + dy - k * .22 - k * .07 * math.sin(t_ * 6.28)) for t_ in np.linspace(0, 1, 7)], cor, larg, .42)
            x += k * .62 + tam * .20
    grama, azul, verm, ama, preto, marrom, rosa = (74, 120, 58), (62, 92, 158), (178, 42, 38), (222, 176, 48), (26, 22, 24), (112, 72, 42), (204, 110, 130)
    rabisco(18, 690, W - 18, 800, grama, 10, 9, .1)
    # casa
    cx, cy = 430, 420; traco([(cx - 150, 700), (cx - 150, cy), (cx + 150, cy), (cx + 150, 700), (cx - 150, 700)], marrom, 9); traco([(cx - 185, cy + 4), (cx, cy - 135), (cx + 185, cy + 4)], verm, 10); rabisco(cx - 95, cy - 70, cx + 95, cy - 8, verm, 11, 9)
    for x in (cx - 95, cx + 55): traco([(x, cy + 45), (x + 48, cy + 45), (x + 48, cy + 100), (x, cy + 100), (x, cy + 45)], azul, 7); rabisco(x + 6, cy + 50, x + 42, cy + 96, ama, 9, 7)
    traco([(cx - 30, 700), (cx - 30, cy + 170), (cx + 30, cy + 170), (cx + 30, 700)], marrom, 8); rabisco(cx - 24, cy + 176, cx + 24, 696, preto, 7, 9)
    # sol riscado
    traco([(92 + 46 * math.cos(a), 98 + 46 * math.sin(a)) for a in np.linspace(0, 6.5, 22)], ama, 9); [traco([(92 + 60 * math.cos(a), 98 + 60 * math.sin(a)), (92 + 88 * math.cos(a), 98 + 88 * math.sin(a))], ama, 7) for a in np.linspace(0, 5.5, 9)]
    # papai, mamae, eu
    def gente(x, y, h, cor, saia=False, cab=marrom):
        k = h / 5.2; traco([(x + k * .8 * math.cos(a), y - h + k * .8 + k * .8 * math.sin(a)) for a in np.linspace(0, 6.5, 18)], preto, 6); traco([(x, y - h + k * 1.6), (x, y - k * 1.8)], cor, 8)
        if saia: traco([(x, y - h + k * 1.8), (x - k * 1.1, y - k * 1.3), (x + k * 1.1, y - k * 1.3), (x, y - h + k * 1.8)], cor, 7); rabisco(x - k * .7, y - k * 2.6, x + k * .7, y - k * 1.4, cor, 8, 8); [traco([(x + s * k * .8, y - h + k * .3), (x + s * k * 1.05, y - h + k * 1.9)], cab, 8) for s in (-1, 1)]
        else: rabisco(x - k * .6, y - h - k * .05, x + k * .6, y - h + k * .35, cab, 6, 7)
        traco([(x, y - k * 1.8), (x - k * .7, y)], cor if not saia else preto, 7); traco([(x, y - k * 1.8), (x + k * .7, y)], cor if not saia else preto, 7); traco([(x - k * 1.5, y - k * 2.2), (x, y - h + k * 2.3), (x + k * 1.5, y - k * 2.2)], cor if not saia else preto, 6)
        [traco([(x + s * k * .3, y - h + k * .62), (x + s * k * .3 + 1, y - h + k * .68)], preto, 7) for s in (-1, 1)]; traco([(x + k * .42 * t, y - h + k * 1.18 + k * .14 * (1 - t * t)) for t in np.linspace(-1, 1, 7)], verm, 5)
    gente(96, 800, 215, azul); gente(196, 804, 190, rosa, True); gente(282, 812, 130, verm, True, (190, 120, 50))
    # ele, atras da casa: comprido, preto, sem olhos, so a boca; e uma orelha grande
    x, y = 628, 226
    for q in range(3): traco([(x + r.normal(0, 4) + 36 * math.cos(a), y + 50 * math.sin(a)) for a in np.linspace(0, 6.6, 20)], preto, 10, .44)
    rabisco(x - 26, y - 40, x + 26, y + 44, preto, 7, 10); [traco([(x + r.normal(0, 7), y + 50), (x + r.normal(0, 9), y + 260), (x + r.normal(0, 7), y + 420)], preto, 12, .42) for _ in range(5)]
    for s, fx in ((-1, 470), (1, 684)): traco([(x, y + 90), (x + s * 52, y + 190), (fx, y + 330 if s > 0 else 372)], preto, 10, .42); [traco([(fx, y + 330 if s > 0 else 372), (fx + 34 * math.cos(a), (y + 330 if s > 0 else 372) + 34 * math.sin(a))], preto, 6, .42) for a in (np.linspace(.3, 2.6, 5) if s > 0 else np.linspace(1.6, 3.9, 5))]
    traco([(x - 6, y + 420), (x - 34, y + 560)], preto, 11, .42); traco([(x + 6, y + 420), (x + 30, y + 560)], preto, 11, .42)
    traco([(x - 22, y + 14), (x - 10, y + 32), (x, y + 16), (x + 10, y + 32), (x + 22, y + 14), (x + 12, y + 6), (x - 12, y + 6), (x - 22, y + 14)], (232, 226, 210), 7, .30); [traco([(x + s * 40, y - 20), (x + s * 66, y - 46), (x + s * 62, y + 6), (x + s * 40, y + 14)], preto, 8, .42) for s in (-1, 1)]
    texto('PAPAI', 40, 826, 26, azul, 5); texto('EU', 266, 830, 26, verm, 5); texto('MAMÃE', 142, 860, 26, rosa, 5); texto('ELE NÃO VE', 178, 40, 44, preto, 7); texto('ELE ESCUTA', 226, 112, 44, verm, 7)
    a = T[0]; y, x = np.mgrid[0:H, 0:W]
    for f, e in ((x - W * .5, .8), (y - H * .5, .8), (y - H * .75, .4)): a = a * (1 - .16 * e * np.exp(-(f / 2.2) ** 2))[..., None] + 10 * e * np.exp(-((f - 3) / 2.5) ** 2)[..., None] # dobras
    m = np.clip((ruido(W, H, 130, 31) - .60) * 3.2, 0, 1); a = a * (1 - .30 * m)[..., None] * np.array([1., .95, .82]); v = np.clip(np.hypot((x / W - .5) * 1.2, (y / H - .5) * 1.1) - .42, 0, 1); return a * (1 - .8 * v)[..., None] * .86

T = '/tmp/claude-0/s/401165101748/scratchpad/telas/'
CASTANHO, CINZA = (58, 38, 24), (176, 170, 158); VERDE, AZUL, VINHO = ((74, 82, 56), (20, 24, 16)), ((62, 74, 82), (16, 20, 25)), ((104, 58, 42), (30, 14, 11))
QUADROS = { # numero: receita
    0: lambda P: retrato(P, 'familia', 3, 'escorre'), 1: lambda P: cena(T + 'final/t3.jpg', .62, .46, .92, 4, 1.05, 1.5), 2: lambda P: retrato(P, 'avo', 5, 'risca', VERDE, dict(cor=CINZA, tam=1.1)), 3: lambda P: retrato(P, 'ava', 6, None, VINHO), 4: lambda P: retrato(P, 'bisavo', 7, 'risca', pelo=dict(cor=CASTANHO, tam=1.35)), 5: lambda P: retrato(P, 'tia', 8, None, VINHO), 6: lambda P: retrato(P, 'tio', 9, 'risca', AZUL),
    7: lambda P: cena(T + 'final/c4.png', .60, .5, 1., 10, .66, 1.25), 8: lambda P: retrato(P, 'moca', 11, None, VERDE), 9: lambda P: cena(T + 'bruto/q1.png', .47, .55, .86, 12, 1., 1.3), 10: lambda P: retrato(P, 'casal', 13, 'escorre', VERDE), 11: lambda P: retrato(P, 'clara', 14, None, AZUL), 12: lambda P: cena(T + 'bruto/q3.png', .62, .56, .80, 15, 1., 1.4), 13: lambda P: retrato(P, 'helena', 16, 'risca', VERDE),
    14: lambda P: retrato(P, 'artur', 17, 'risca', pelo=dict(cor=(64, 42, 28), tam=.8)), 15: lambda P: retrato(P, 'mae', 18, None), 16: lambda P: giz(), 17: lambda P: retrato(P, 'menino', 19, 'escorre', VINHO), 18: lambda P: retrato(P, 'irmaos', 20, None, AZUL), 19: lambda P: cena(T + 'final/c2.png', .5, .5, 1., 21, 1., 1.4),
}
def folha(P): # 5 x 4 quadros, com 2 pontos de sobra repetidos na borda
    LW, LH = 2048 / 5, 512; S = Image.new('RGB', (2048, 2048))
    for k in range(20):
        im = Image.open(f'{P}/oleo_{k}.png').convert('RGB'); x0, x1, y0, y1 = round(k % 5 * LW), round((k % 5 + 1) * LW), k // 5 * LH, (k // 5 + 1) * LH; im = im.resize((x1 - x0 - 4, y1 - y0 - 4), Image.LANCZOS); a = np.pad(np.asarray(im), ((2, 2), (2, 2), (0, 0)), 'edge'); S.paste(Image.fromarray(a), (x0, y0))
    for n, t in (('2k', 2048), ('1k', 1024)): c = os.path.join(RAIZ, 'assets/moveis', f'quadros1_{n}.webp'); S.resize((t, t), Image.LANCZOS).save(c, quality=84, method=6); print(c, os.path.getsize(c) // 1024, 'KB')
if __name__ == '__main__':
    P = sys.argv[1]
    if sys.argv[2] == 'folha': folha(P); sys.exit()
    for n in sys.argv[2:]:
        k = int(n); f = QUADROS[k]
        if f: Image.fromarray(np.clip(f(P), 0, 255).astype(np.uint8)).save(f'{P}/oleo_{k}.png'); print('ok', k, flush=True)
