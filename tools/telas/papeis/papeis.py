# papeis.py — o papel de cada bilhete (sem o texto: o jogo escreve por cima com a letra de quem escreveu), o desenho da Clara e o recorte de jornal
# uso: python3 tools/telas/papeis/papeis.py <pasta com natal.png e jornal.png> <pasta de saida> <pasta das letras .ttf> [nomes...]
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
AQ = os.path.dirname(os.path.abspath(__file__)); arg = sys.argv; F = arg[3] + '/'; quais = arg[4:]; sys.argv = ['x', arg[1], arg[2], 'nada']
exec(compile(open(AQ + '/revela.py', encoding='utf-8').read(), 'revela', 'exec')) # ruido, borrao, dobra, salva...
quer = lambda n: not quais or n in quais
grade = lambda h, w: tuple(a.astype(np.float32) for a in np.mgrid[0:h, 0:w])
def folha(h, w, cor, sem, ama=.10, mancha=.35, fibra=.014, amassa=.05): # papel velho: fibras, amarelado nas beiradas, manchas e ondulacao
    y, x = grade(h, w); r = np.random.default_rng(sem); n = ruido(h, w, 420, 5, sem); f = bor(r.normal(0, 1, (h, w)), .7); f2 = bor(r.normal(0, 1, (h, w)), (1.2)); bd = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) + (n - .5) * 90; m = liso(.45, 1., ruido(h, w, 300, 5, sem + 2)) * mancha + np.exp(-np.maximum(bd, 0) / 46) * .62
    g = bor(ruido(h, w, 210, 5, sem + 5) * 100, 2.2); gy, gx = np.gradient(g); luz = np.clip((gx * .7 + gy) * amassa, -.10, .10)
    return np.array(cor) * (1 + (n - .5) * ama + f * fibra + f2 * fibra * .7 + luz)[..., None] * (1 - m[..., None] * np.array([.10, .19, .36]))
def rasga(h, w, lados, sem, amp=16, fino=5): # contorno rasgado nos lados pedidos ('c' cima, 'b' baixo, 'e' esquerda, 'd' direita); devolve recorte e a fibra branca do rasgo
    y, x = grade(h, w); d = np.full((h, w), 1e4, np.float32)
    for l, q in (('c', y), ('b', h - 1 - y), ('e', x), ('d', w - 1 - x)):
        n = ruido(h, w, 170, 6, sem + ord(l)); n2 = ruido(h, w, 14, 3, sem + 9 + ord(l)); k = q - (n * amp + n2 * fino if l in lados else 1.5 + n2 * 1.2); d = np.minimum(d, k)
    return np.clip(d, 0, 1), np.exp(-np.maximum(d, 0) / 3.2)
def tinta(p, mask, cor, forca=1.): m = np.clip(mask, 0, 1)[..., None] * forca; return p * (1 - m) + p * np.array(cor) * m
def linhas(p, y0, passo, cor, forca, x0=0, x1=None, esp=1.1, sem=1):
    h, w = p.shape[:2]; y, x = grade(h, w); k = (y - y0) % passo; k = np.minimum(k, passo - k); m = np.exp(-(k / esp) ** 2) * (y > y0 - passo / 2) * (x > x0) * (x < (x1 or w)) * (.65 + .35 * ruido(h, w, 40, 3, sem)); return tinta(p, m, cor, forca)
def cafe(p, cx, cy, r, sem, f=.5): h, w = p.shape[:2]; y, x = grade(h, w); n = ruido(h, w, 120, 4, sem); a = np.arctan2(y - cy, x - cx); d = np.hypot(x - cx, y - cy) + (n - .5) * 9; m = np.exp(-((d - r) / 3.2) ** 2) * (.45 + .55 * liso(-.4, .9, np.sin(a + 1.1))) + (d < r) * .10 + np.exp(-np.maximum(r - d, 0) / 9) * (d < r) * .18; return tinta(p, m, (.62, .42, .24), f)
def fita_adesiva(p, al, cx, cy, w0, h0, ang, sem): # durex amarelado (papel ganha um pedaco fora da folha)
    h, w = p.shape[:2]; y, x = grade(h, w); c, s = np.cos(np.radians(ang)), np.sin(np.radians(ang)); u = (x - cx) * c + (y - cy) * s; v = -(x - cx) * s + (y - cy) * c; se = np.abs((u * 1.0) % 7 - 3.5) * .9; d = np.minimum(w0 / 2 - np.abs(u), h0 / 2 - np.abs(v) - (np.abs(u) > w0 / 2 - 5) * 0); d = np.where(np.abs(np.abs(u) - w0 / 2) < 5, np.minimum(d, w0 / 2 - np.abs(u) - np.abs((v % 7) - 3.5) * .9), d); m = np.clip(d, 0, 1)[..., None]; n = ruido(h, w, 60, 4, sem)[..., None]
    cor = np.array([.86, .78, .56]) * (1 + (n - .5) * .16); q = p * np.array([.98, .92, .74]) + .05; b = np.exp(-(np.abs(v) - h0 * .3) ** 2 / 60)[..., None] * .05; r = al[..., None]; novo = (q * .74 + cor * .26 + b) * r + cor * (1 - r); return p * (1 - m) + novo * m, np.maximum(al, m[..., 0] * .80)
sombra_dobra = lambda p, *a, f=.07: dobra(p, *a, f)

if quer('b1'): # diario da Helena: folha creme pautada, costura a esquerda, as folhas de baixo aparecendo a direita, uma flor seca
    h, w = 700, 1000; p = folha(h, w, (.935, .895, .800), 11, mancha=.22); y, x = grade(h, w); p = linhas(p, 138, 62, (.55, .66, .80), .75, 60, 965, 1.0, 3); p = tinta(p, np.exp(-((x - 116) / 1.2) ** 2) * (y > 30), (.86, .40, .42), .7)
    p = p * (1 - .42 * np.exp(-x / 34.))[..., None] * (1 + .05 * np.exp(-((x - 95) / 60) ** 2))[..., None]; al = canto(h, w, 1, 3, .8); r = 26; q = np.hypot(np.maximum(0, x - (w - 1 - 14 - r)), np.maximum(0, np.maximum(r + 6 - y, y - (h - 1 - 10 - r)))); d1 = r - q; borda = np.clip(np.minimum(np.minimum(d1, w - 15 - x), np.minimum(y - 6, h - 11 - y)), 0, 1)
    lam = folha(h, w, (.80, .73, .60), 12) * (1 - .35 * (np.abs(((x - w + 16) % 4) - 2) < 1) * (x > w - 17))[..., None]; p = lam * (1 - borda[..., None]) + p * borda[..., None]; p = p * (1 - .30 * np.exp(-np.maximum(x - (w - 15), 0) / 3) * (x > w - 15))[..., None]
    im = Image.new('L', (w * 2, h * 2)); d = ImageDraw.Draw(im); rr = np.random.default_rng(4); fx, fy = 905, 628 # flor prensada
    d.line([(fx * 2, fy * 2), (fx * 2 - 20, fy * 2 - 80), (fx * 2 - 10, fy * 2 - 170)], fill=150, width=5)
    for k in range(9): a = k * .70 + .2; cx, cy = fx * 2 - 10 + np.cos(a) * 34, fy * 2 - 190 + np.sin(a) * 30; e = Image.new('L', im.size); ImageDraw.Draw(e).ellipse((cx - 30, cy - 15, cx + 30, cy + 15), fill=170); im = Image.fromarray(np.maximum(np.asarray(im), np.asarray(e.rotate(-np.degrees(a), center=(cx, cy), resample=Image.BICUBIC)))); d = ImageDraw.Draw(im)
    fl = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255 * (.55 + .6 * ruido(h, w, 16, 4, 8)); p = tinta(p, bor(fl, 3) * .5, (.86, .76, .55), .8); p = tinta(p, fl, (.62, .36, .40), .85); salva('papel_b1', p, al, 80)
if quer('b2'): # bilhete da geladeira: folha de bloco, picote em cima, dois imas
    h, w = 760, 960; p = folha(h, w, (.955, .925, .800), 23, mancha=.18, amassa=.07); y, x = grade(h, w); al, fi = rasga(h, w, '', 5, 5, 3); pic = 13 - np.abs((x % 22) - 11) * .9; al = al * np.clip(y - 5 - np.maximum(pic - 6, 0), 0, 1); p = sombra_dobra(p, -10, h * .52, w + 10, h * .50, f=.06); p = cafe(p, 838, 640, 74, 7, .42)
    def ima(p, cx, cy, r, cor): d = np.hypot(x - cx, y - cy); so = np.exp(-np.maximum(np.hypot(x - cx - 7, y - cy - 12) - r + 5, 0) / 9); p = p * (1 - .55 * so)[..., None]; q = np.clip(r - d, 0, 1)[..., None]; nx, ny = (x - cx) / r, (y - cy) / r; nz = np.sqrt(np.clip(1 - (nx * nx + ny * ny) * .82, 0, 1)); dif = np.clip(-nx * .42 - ny * .62 + nz * .66, 0, 1); sp = np.clip(-nx * .30 - ny * .46 + nz * .835, 0, 1) ** 60; c = np.array(cor) * (.16 + .95 * dif)[..., None] * (1 - .35 * liso(.80, 1., d / r))[..., None] + sp[..., None] * .75; return p * (1 - q) + c * q
    p = ima(p, w * .30, 48, 31, (.62, .07, .07)); p = ima(p, w * .72, 44, 31, (.10, .16, .30)); salva('papel_b2', p, np.maximum(al, np.maximum(np.clip(31 - np.hypot(x - w * .30, y - 48), 0, 1), np.clip(31 - np.hypot(x - w * .72, y - 44), 0, 1))), 80)
if quer('b4'): # caderno do Artur: papel quadriculado, espiral, anel de cafe, a onda do radio rabiscada
    h, w = 700, 1000; p = folha(h, w, (.905, .900, .850), 31, mancha=.30); y, x = grade(h, w)
    for q in (x - 88, y - 20): k = np.abs(((q + 13) % 26) - 13); p = tinta(p, np.exp(-(k / .85) ** 2) * (.6 + .4 * ruido(h, w, 50, 3, 4)), (.52, .66, .72), .55)
    al = canto(h, w, 18, 35, 1.2); fur = np.minimum.reduce([np.hypot(x - 38, y - c) for c in range(32, h, 47)]); al = al * np.clip(fur - 9.5, 0, 1); p = p * (1 - .35 * np.exp(-np.maximum(fur - 10, 0) / 4))[..., None]; p = cafe(p, 842, 118, 88, 9, .62); p = sombra_dobra(p, w * .86, h + 5, w + 5, h * .80, f=.10)
    im = Image.new('L', (w * 2, h * 2)); d = ImageDraw.Draw(im); xs = np.linspace(560, 930, 700); r = np.random.default_rng(3); fase = np.cumsum(.10 + .10 * np.sin(np.linspace(0, 9, 700))); am = 26 * np.exp(-((xs - 740) / 110) ** 2) + 5; pts = [(a * 2, (618 + np.sin(f) * m + r.normal(0, .5)) * 2) for a, f, m in zip(xs, fase, am)]; d.line(pts, fill=205, width=4, joint='curve'); d.line([(1100, 1238), (1880, 1236)], fill=120, width=3); d.line([(1860, 1226), (1884, 1236), (1862, 1248)], fill=130, width=3)
    fo = ImageFont.truetype(F + 'nothing-you-could-do.ttf', 50); d.text((1490, 1128), '1.620 ?', font=fo, fill=215); d.ellipse((1468, 1118, 1672, 1190), outline=190, width=4); m = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255 * (.75 + .35 * ruido(h, w, 12, 3, 5)); p = tinta(p, m, (.13, .18, .36), .92); salva('papel_b4', p, al, 80)
if quer('b5'): # carta rasgada: a parte de cima se foi; vincos do envelope e po de tijolo
    h, w = 600, 1000; p = folha(h, w, (.900, .860, .755), 41, mancha=.45, amassa=.10); y, x = grade(h, w); n = ruido(h, w, 300, 6, 44); n2 = ruido(h, w, 22, 4, 45); corte = 118 - x * .085 + (n - .5) * 95 + (n2 - .5) * 12; d = y - corte; a2, f2 = rasga(h, w, 'd', 46, 34, 7); al = np.clip(d, 0, 1) * a2
    fi = np.exp(-np.maximum(d, 0) / 5.) + f2 * (x > w * .5); p = p * (1 - fi[..., None] * .75) + np.array([.95, .93, .87]) * fi[..., None] * .75; p = sombra_dobra(p, -5, 372, w + 5, 364, f=.13); p = sombra_dobra(p, w * .52, -5, w * .505, h + 5, f=.10)
    im = Image.new('L', (w * 3, h * 3)); d = ImageDraw.Draw(im); r = np.random.default_rng(48) # graos de tijolo que cairam nas dobras e embaixo
    for _ in range(520): q = r.random(); X = r.random() * w if q < .6 else w * .515 + r.normal(0, 26); Y = (h - abs(r.normal(0, 95)) if q < .6 else r.random() * h) if q < .85 else 368 + r.normal(0, 16); X = r.random() * w if q >= .85 else X; e = r.exponential(1.3) + .8; d.polygon([(X * 3 + e * 3 * np.cos(t) * r.uniform(.6, 1.2), Y * 3 + e * 3 * np.sin(t) * r.uniform(.5, 1.1)) for t in np.linspace(0, 5.6, 7)], fill=int(r.uniform(110, 255)))
    gra = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; p = tinta(p, liso(.45, 1., ruido(h, w, 260, 5, 47)) * np.exp(-(h - y) / 90) * .55, (.74, .46, .34), .6); p = tinta(p, bor(np.roll(gra, (2, 1), (0, 1)), 1.2), (.45, .38, .30), .35); p = tinta(p, gra, (.55, .24, .15), .85); salva('papel_b5', p, al, 80)
if quer('b6'): # recado do Davi: folha arrancada do caderno da escola, lapis, um boneco parado feito estatua
    h, w = 680, 1000; p = folha(h, w, (.945, .945, .915), 51, mancha=.14, amassa=.09); y, x = grade(h, w); p = linhas(p, 122, 56, (.52, .66, .86), .75, 0, None, 1.0, 6); p = tinta(p, np.exp(-((x - 132) / 1.3) ** 2), (.90, .36, .38), .72)
    al, f = rasga(h, w, '', 52, 6, 3); fur = np.minimum.reduce([np.hypot((x - 26) * .8, y - c) for c in range(26, h, 34)]); al = al * np.clip(fur - 7.5, 0, 1); ras = np.minimum.reduce([np.where(np.abs(y - c) < 4 + 2 * ruido(h, w, 30, 3, 53), 20 - x + 6 * ruido(h, w, 9, 3, 54), -99) for c in range(26, h, 34)][:1] + [np.full((h, w), -99.)]) # furos da espiral arrancados
    for c in range(26, h, 34): al = al * np.where((np.abs(y - c + (ruido(h, w, 20, 3, 55) - .5) * 7) < 3.4) & (x < 26), 0, 1)
    al = al * np.clip(x - 4 - ruido(h, w, 40, 5, 56) * 12, 0, 1); p = sombra_dobra(p, -5, h * .49, w + 5, h * .51, f=.12); p = sombra_dobra(p, w * .50, -5, w * .49, h + 5, f=.12)
    im = Image.new('L', (w * 2, h * 2)); d = ImageDraw.Draw(im); r = np.random.default_rng(6); lap = lambda pts, e=5, f=185: [d.line([(a + r.normal(0, 1.2), b + r.normal(0, 1.2)) for a, b in pts], fill=f, width=e, joint='curve') for _ in range(2)]; X, Y = 1790, 1010
    lap([(X + 34 * np.cos(t), Y - 34 + 36 * np.sin(t)) for t in np.linspace(0, 6.5, 26)]); lap([(X, Y + 4), (X + 2, Y + 118)]); lap([(X - 1, Y + 26), (X - 30, Y + 66), (X - 32, Y + 112)]); lap([(X + 1, Y + 26), (X + 31, Y + 66), (X + 32, Y + 112)]); lap([(X + 2, Y + 118), (X - 20, Y + 200), (X - 34, Y + 202)]); lap([(X + 2, Y + 118), (X + 22, Y + 200), (X + 38, Y + 202)]); lap([(X - 14, Y - 42), (X - 8, Y - 42)], 7); lap([(X + 8, Y - 42), (X + 14, Y - 42)], 7); lap([(X - 10, Y - 22), (X + 10, Y - 22)], 4); lap([(X - 62, Y + 206), (X + 66, Y + 206), (X + 66, Y + 244), (X - 62, Y + 244), (X - 62, Y + 206)], 5)
    lap([(X - 38, Y - 44), (X - 8, Y - 82), (X + 36, Y - 48), (X + 62, Y - 44)], 6); fo = ImageFont.truetype(F + 'shadows-into-light.ttf', 46); d.text((X - 60, Y + 252), 'eu', font=fo, fill=190); m = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255 * (.55 + .45 * liso(.15, .6, ruido(h, w, 4, 2, 57))); p = tinta(p, m, (.27, .27, .30), .95); salva('papel_b6', p, al, 80)
if quer('b7'): # recado na casinha do cachorro: papel que tomou chuva, prego enferrujado, borda comida
    h, w = 700, 1000; p = folha(h, w, (.800, .755, .640), 61, .16, .75, .020, .13); y, x = grade(h, w); al, f = rasga(h, w, 'cbed', 62, 26, 9); p = p * (1 - f[..., None] * .35); n = ruido(h, w, 380, 5, 63); esc = np.exp(-((x - 500 - 60 * np.sin(y / 170)) / (60 + 100 * n)) ** 2) * liso(20, 480, y) * .55; p = tinta(p, esc * .8, (.80, .62, .42), .8)
    for k, (c, r0) in enumerate(((170, 150), (820, 210), (640, 120))): q = np.hypot((x - c) / 1.3, y - (560, 180, 640)[k]) + (n - .5) * 120; p = tinta(p, np.exp(-((q - r0) / 6) ** 2) * .42 * liso(.2, .8, ruido(h, w, 130, 4, 67 + k)) + (q < r0) * .13 * np.exp(-np.maximum(r0 - q, 0) / 70), (.62, .47, .32), .6) # marcas de agua
    X, Y = 500, 40; d = np.hypot(x - X, y - Y); fer = np.exp(-np.maximum(np.hypot((x - X) * 1.7, np.where(y > Y, (y - Y) * .24, (y - Y) * 1.6)) - 12, 0) / 11) * (.6 + .6 * ruido(h, w, 40, 4, 64)); p = tinta(p, fer, (.52, .24, .10), .92); so = np.exp(-np.maximum(np.hypot(x - X - 5, y - Y - 9) - 12, 0) / 6); p = p * (1 - .6 * so)[..., None]; q = np.clip(15 - d - (ruido(h, w, 9, 3, 65) - .5) * 3, 0, 1)[..., None]; dif = np.clip(.62 - (x - X) / 40 - (y - Y) / 26, .15, 1.1); c = np.array([.40, .22, .13]) * dif[..., None] * (.7 + .6 * ruido(h, w, 7, 3, 66))[..., None]; p = p * (1 - q) + c * q
    p = sombra_dobra(p, w + 5, h * .72, w * .80, h + 5, f=.16); salva('papel_b7', p, al, 78)
# ---------- desenho da Clara (giz de cera) ----------
if quer('b3'):
    K = 2; h, w = 740, 1000; hh, ww = h * K, w * K; r = np.random.default_rng(87); gr = bor(np.random.default_rng(5).normal(0, 1, (hh, ww)), 1.5); gr = (gr - gr.min()) / (gr.max() - gr.min()); gr = np.clip((gr - .5) * 3.4 + .5, 0, 1); p0 = folha(h, w, (.945, .930, .880), 71, mancha=.20, amassa=.08); P = np.asarray(Image.fromarray((np.clip(p0, 0, 1) * 255).astype(np.uint8)).resize((ww, hh), Image.BICUBIC), np.float32) / 255
    def solta(pts, tr=3., n=8): # mao de crianca: a linha treme um pouco
        o = []; pts = np.array(pts, float) * K
        for a, b in zip(pts, pts[1:]): L = max(2, int(np.hypot(*(b - a)) / (n * K))); [o.append(a + (b - a) * i / L) for i in range(L)]
        o.append(pts[-1]); o = np.array(o); j = r.normal(0, tr * K, o.shape)
        for c in ((0, 1) if len(o) > 5 else ()): j[:, c] = np.convolve(j[:, c], np.ones(5) / 5, 'same')
        return [tuple(q) for q in o + j]
    def giz(linhas, cor, esp=8, forca=.95, press=.0):
        global P
        im = Image.new('L', (ww, hh)); d = ImageDraw.Draw(im)
        for l in linhas: d.line(l, fill=255, width=int(esp * K), joint='curve'); [d.ellipse((a - esp * K / 2, b - esp * K / 2, a + esp * K / 2, b + esp * K / 2), fill=255) for a, b in (l[0], l[-1])]
        m = bor(np.asarray(im, np.float32) / 255, 1.6 * K); m = m * liso(.30 - press, .62 - press, gr + (m - .5) * .35) * forca; m = m[..., None]; P = P * (1 - m) + (P * .22 + .78) * np.array(cor) * m
    def pinta(poli, cor, ang=60, passo=7, esp=8, forca=.85, press=0., tr=2.): # preenche rabiscando de um lado para o outro
        q = np.array(poli, float); a = np.radians(ang); u, v = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]); t = q @ v; ls = []; z = []
        for k, c in enumerate(np.arange(t.min() + 2, t.max(), passo)):
            cr = []
            for A_, B_ in zip(q, np.roll(q, -1, 0)):
                ta, tb = A_ @ v - c, B_ @ v - c
                if ta * tb < 0: cr.append((A_ + (B_ - A_) * ta / (ta - tb)) @ u)
            cr.sort()
            for i in range(0, len(cr) - 1, 2): e = [u * (cr[i] + r.normal(0, 3)) + v * c, u * (cr[i + 1] + r.normal(0, 3)) + v * (c + passo / 2)]; ls.append(solta(e if k % 2 else e[::-1], tr))
        if ls: giz(ls, cor, esp, forca, press)
    PRETO, ROXO, MARROM, AMAR, LAR, AZUL, VERM, VERDE, ROSA = (.07, .06, .08), (.24, .13, .33), (.40, .22, .11), (.96, .76, .12), (.90, .42, .10), (.16, .34, .68), (.78, .12, .12), (.16, .46, .20), (.88, .45, .55)
    el = lambda cx, cy, a, b, n=30, i=0, f=6.4: [(cx + a * np.cos(t), cy + b * np.sin(t)) for t in np.linspace(i, f, n)]
    # chao, janela com sol, cama
    giz([solta([(30, 598), (320, 594), (640, 600), (972, 594)], 2)], MARROM, 7); pinta([(34, 604), (970, 602), (970, 628), (34, 630)], MARROM, 4, 11, 7, .55)
    ja = [(66, 70), (262, 64), (266, 226), (70, 230)]; pinta(ja, (.52, .74, .92), 20, 11, 9, .55); giz([solta(ja + ja[:1], 1.5), solta([(166, 66), (168, 228)], 1.5), solta([(68, 148), (264, 146)], 1.5)], AZUL, 7); pinta(el(118, 116, 30, 30, 16), AMAR, 30, 7, 9, .95, .1); giz([solta([(118 + 38 * np.cos(t), 116 + 38 * np.sin(t)), (118 + 58 * np.cos(t), 116 + 56 * np.sin(t))], 1) for t in np.arange(0, 6.2, .62)], AMAR, 6)
    # a Clara de cabelo laranja, vestido rosa, com a caixinha de musica
    pinta([(172, 398), (232, 398), (262, 540), (140, 540)], ROSA, 78, 7, 9, .9, .1); giz([solta([(172, 398), (232, 398), (262, 540), (140, 540), (172, 398)], 1.5)], (.70, .20, .34), 6); giz([solta(el(202, 346, 40, 42), 1.5)], PRETO, 5); giz([solta([(176, 312), (160, 350), (152, 400)], 2), solta([(186, 304), (168, 344), (160, 396)], 2), solta([(228, 312), (246, 350), (254, 400)], 2), solta([(218, 304), (238, 344), (246, 396)], 2), solta(el(202, 318, 34, 15, 14, 3.1, 6.3), 2), solta(el(202, 312, 28, 12, 14, 3.1, 6.3), 2)], LAR, 10); giz([solta(el(188, 342, 3, 3, 8), .3), solta(el(217, 342, 3, 3, 8), .3)], PRETO, 6); giz([solta(el(202, 354, 17, 12, 10, .3, 2.8), .6)], VERM, 5); giz([solta([(180, 540), (178, 592), (164, 594)], 1.5), solta([(226, 540), (228, 592), (244, 594)], 1.5), solta([(236, 420), (292, 452)], 1.5), solta([(168, 420), (126, 470)], 1.5)], PRETO, 5)
    cx = [(290, 440), (344, 436), (346, 474), (292, 478)]; pinta(cx, AZUL, 10, 7, 8, .9); giz([solta(cx + cx[:1], 1), solta([(292, 440), (300, 412), (352, 408), (344, 436)], 1)], PRETO, 5)
    for X, Y in ((372, 392), (408, 352), (396, 300), (356, 330)): giz([solta(el(X, Y, 7, 5, 9), .4), solta([(X + 7, Y), (X + 8, Y - 32), (X + 20, Y - 26)], .6)], VERM, 5)
    # o armario com a porta aberta e ele la dentro
    ar = [(520, 78), (806, 70), (812, 596), (524, 598)]; pinta(ar, MARROM, 88, 10, 9, .55); pinta([(546, 104), (782, 98), (788, 588), (550, 590)], (.15, .12, .16), 64, 9, 11, .82, .05); giz([solta(ar + ar[:1], 2), solta([(546, 104), (782, 98), (788, 588)], 2), solta([(546, 104), (550, 590)], 2)], (.28, .14, .07), 9); po = [(812, 70), (934, 118), (938, 634), (812, 596)]; pinta(po, MARROM, 80, 9, 9, .8); giz([solta(po + po[:1], 2)], (.28, .14, .07), 8); giz([solta(el(838, 350, 6, 7, 9), .5)], AMAR, 8)
    pinta([(640, 300), (698, 300), (712, 560), (626, 560)], PRETO, 80, 6, 10, 1., .2); pinta(el(668, 226, 46, 62, 22), PRETO, 50, 6, 10, 1., .2) # corpo e cabeca compridos
    for s in (-1, 1): pinta([(668 + s * 40, 232), (668 + s * 78, 150), (668 + s * 132, 128), (668 + s * 150, 176), (668 + s * 122, 236), (668 + s * 62, 268)], PRETO, 40 * s, 7, 10, 1., .15); giz([solta([(668 + s * 62, 232), (668 + s * 96, 178), (668 + s * 122, 172), (668 + s * 106, 216), (668 + s * 74, 246)], 1.5)], ROXO, 8, .9, .1) # orelhas enormes
    giz([solta([(642, 320), (592, 420), (570, 540)], 2.5), solta([(700, 320), (748, 420), (770, 536)], 2.5)], PRETO, 12, 1., .2); giz([solta([(570, 536), (556, 578)], 1), solta([(570, 536), (570, 582)], 1), solta([(570, 536), (586, 578)], 1), solta([(770, 534), (756, 576)], 1), solta([(770, 534), (772, 580)], 1), solta([(770, 534), (788, 574)], 1), solta([(648, 556), (640, 592)], 1), solta([(690, 556), (698, 592)], 1)], PRETO, 7, 1., .2)
    giz([solta([(642, 262), (656, 270), (668, 262), (682, 270), (696, 260)], 1)], (.93, .90, .84), 5, 1., .3) # a boca, sem olhos
    fo = [ImageFont.truetype(F + 'schoolbell.ttf', int(q * K)) for q in (33, 35, 37)]; im = Image.new('L', (ww, hh)); X, Y = 60 * K, 640 * K # letra torta, embaixo
    for lin, y0 in (('o moço que escuta dorme no armário', 634), ('quando é dia', 684)):
        X = (62 if y0 < 650 else 300) * K
        for i, ch in enumerate(lin): g = Image.new('L', (90 * K, 80 * K)); f1 = fo[int(r.integers(3))]; ImageDraw.Draw(g).text((20 * K, 12 * K), ch, font=f1, fill=255, stroke_width=K, stroke_fill=255); g = g.rotate(r.normal(0, 5), resample=Image.BICUBIC, center=(30 * K, 40 * K)); dy = int((r.normal(0, 1.8) + 3 * np.sin(i * .35)) * K); im.paste(255, (int(X - 20 * K), int(y0 * K + dy - 14 * K)), g); X += f1.getlength(ch) * 1.10 + (9 * K if ch == ' ' else 1.4 * K)
    m = bor(np.asarray(im, np.float32) / 255, 1.0 * K); m = (m * 1.25 * liso(.16, .46, gr + (m - .5) * .3))[..., None].clip(0, 1); P = P * (1 - m) + np.array(ROXO) * .8 * m
    p = np.asarray(Image.fromarray((np.clip(P, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS), np.float32) / 255; p = sombra_dobra(p, -5, h * .47, w + 5, h * .50, f=.09); al = canto(h, w, 4, 73, 1.6); borda = 34; q = np.zeros((h + 2 * borda, w + 2 * borda, 3)) + .8; q[borda:-borda, borda:-borda] = p; a2 = np.zeros(q.shape[:2]); a2[borda:-borda, borda:-borda] = al; q[:borda] = q[borda]; q[-borda:] = q[-borda - 1]
    for cx, cy, an in ((56, 50, -42), (w + 14, 52, 44), (54, h + 16, 40), (w + 12, h + 14, -46)): q, a2 = fita_adesiva(q, a2, cx, cy, 128, 36, an, int(cx))
    salva('papel_b3', q, a2, 82, 1000)
if quer('verso'): # as costas das fotos: papel fotografico envelhecido, marca d'agua do fabricante bem fraca
    h, w = 769, 1000; p = folha(h, w, (.915, .885, .815), 91, .06, .38, .010, .03); y, x = grade(h, w); im = Image.new('L', (w * 2, h * 2)); d = ImageDraw.Draw(im); fo = ImageFont.truetype(F + 'schoolbell.ttf', 40); fo = ImageFont.load_default(34)
    for j in range(-6, 16):
        for i in range(-1, 6): d.text((i * 420 + (j % 2) * 210, j * 190 + 40), 'PAPEL ACÁCIA', font=fo, fill=255)
    m = np.asarray(im.rotate(24, resample=Image.BICUBIC).resize((w, h), Image.LANCZOS), np.float32) / 255; p = tinta(p, m, (.62, .60, .62), .17); p = sombra_dobra(p, w * .93, -5, w + 5, h * .12, f=.12); salva('foto_verso', p, canto(h, w, 5, 92, 1.4), 78)
if quer('jornal'): # recorte: a pagina (jornal.png, feita do jornal.html) em papel de jornal amarelado, cortada com tesoura
    a = np.asarray(Image.open(E + 'jornal.png').convert('L'), np.float32) / 255; h, w = a.shape; p = folha(h, w, (.845, .795, .665), 81, .10, .40, .030, .07); y, x = grade(h, w); verso = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).transpose(Image.FLIP_LEFT_RIGHT).resize((w, h)), np.float32) / 255; p = p * (1 - .055 * (1 - bor(np.roll(verso, 170, 0), 2.2)))[..., None]
    fal = .80 + .34 * ruido(h, w, 6, 2, 83) * ruido(h, w, 160, 3, 84); m = np.clip((1 - bor(a, .55)) * fal, 0, .93); p = tinta(p, m, (.15, .14, .15), 1.); n = ruido(h, w, 700, 2, 85); al = np.clip(np.minimum.reduce([x - 6 - n * 14 - y * .010, w - 7 - x - n * 12 + (y - h) * .012, y - 5 - n * 16, h - 6 - y - (1 - n) * 14]), 0, 1); p = sombra_dobra(p, -5, h * .54, w + 5, h * .535, f=.13); p = sombra_dobra(p, w * .49, -5, w * .485, h + 5, f=.10); salva('foto_jornal', p, al, 80)
