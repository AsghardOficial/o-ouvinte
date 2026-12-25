# revela.py — transforma as cenas em fotos de papel de 1986/87: desbotado, grao, brilho do flash, poeira, borda, polaroid queimada
# uso: python3 tools/telas/papeis/revela.py <pasta com natal.png, antena.png, corredor.jpg> <pasta de saida>
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
E, S = sys.argv[1] + '/', sys.argv[2] + '/'; AQ = os.path.dirname(os.path.abspath(__file__)); R = np.random.default_rng(1986)
le = lambda p, w, h: np.asarray(Image.open(E + p).convert('RGB').resize((w, h), Image.LANCZOS), np.float32) / 255
bor = lambda a, r: gaussian_filter(a.astype(np.float32), (r, r, 0) if a.ndim == 3 else r, truncate=3)
def ruido(h, w, esc, oit=4, sem=1): # nuvens de 0 a 1
    r = np.random.default_rng(sem); o = np.zeros((h, w), np.float32); s = 0
    for k in range(oit): n = max(2, int(round(max(w, h) / esc * 2 ** k))); a = Image.fromarray(r.random((n + 1, n + 1)).astype(np.float32), 'F').resize((max(w, h),) * 2, Image.BICUBIC); o += np.asarray(a)[:h, :w] * .5 ** k; s += .5 ** k
    o /= s; return np.clip((o - .5) * 1.9 + .5, 0, 1)
liso = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def foto(a, preto, branco, gama, sat, foco=.8, halo=.18, grao=.030, vinh=.35, sem=1):
    h, w = a.shape[:2]; a = bor(a, foco); br = np.clip(bor(np.clip(a - .62, 0, 1), w / 70) * 2.2, 0, 1); a = 1 - (1 - a) * (1 - br * halo * np.array([1.25, .95, .70]))
    l = a @ np.array([.3, .59, .11]); a = l[..., None] + (a - l[..., None]) * sat; a = np.clip(a, 0, 1) ** np.array(gama); a = a * a * (3 - 2 * a) * .35 + a * .65
    y, x = np.mgrid[0:h, 0:w]; d = np.hypot((x / w - .5) * 1.05, y / h - .5); a = a * (1 - vinh * liso(.35, .78, d))[..., None]; a = np.array(preto) + a * (np.array(branco) - np.array(preto))
    r = np.random.default_rng(sem); g = r.normal(0, 1, (h, w, 3)).astype(np.float32) * .55 + r.normal(0, 1, (h, w, 1)).astype(np.float32); g = bor(g, .75); g /= g.std(); return np.clip(a + g * grao * (1.15 - a), 0, 1)
def poeira(a, sem, pontos=70, riscos=7, claro=.92): # pelinhos, pontos brancos e riscos finos de quem guardou a foto numa caixa
    h, w = a.shape[:2]; r = np.random.default_rng(sem); im = Image.new('L', (w * 2, h * 2)); d = ImageDraw.Draw(im)
    for _ in range(pontos): x, y, q = r.random() * w * 2, r.random() * h * 2, r.exponential(1.1) + .6; d.ellipse((x - q, y - q, x + q, y + q), fill=int(r.uniform(60, 220)))
    for _ in range(riscos):
        x, y, an = r.random() * w * 2, r.random() * h * 2, r.uniform(0, 6.28); c = r.uniform(30, 190) * 2; k = r.uniform(-.004, .004); p = []
        for t in range(20): p.append((x, y)); x += np.cos(an) * c / 20; y += np.sin(an) * c / 20; an += k * c / 20
        d.line(p, fill=int(r.uniform(50, 130)), width=int(r.integers(1, 3)))
    m = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32)[..., None] / 255; return a * (1 - m) + claro * m
def dobra(a, x0, y0, x1, y1, f=.10): # vinco: um lado claro, o outro escuro, com a tinta quebrada
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); L = np.hypot(x1 - x0, y1 - y0); d = ((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / L + (ruido(h, w, 60, 3, 5) - .5) * 5; q = ruido(h, w, 9, 3, 8); a = a * (1 - f * np.exp(-((d - 3) / 5) ** 2) + f * .9 * np.exp(-((d + 3) / 6) ** 2))[..., None]
    m = (np.exp(-(d / 1.3) ** 2) * liso(.42, .75, q))[..., None] * .8; return np.clip(a * (1 - m) + m * np.array([.86, .82, .74]), 0, 1)
def papel(h, w, cor, sem): n = ruido(h, w, 260, 5, sem)[..., None]; f = bor(np.random.default_rng(sem).normal(0, 1, (h, w)), .8)[..., None] * .012; m = liso(.35, 1.1, ruido(h, w, 620, 5, sem + 3))[..., None]; return np.array(cor) * (1 + (n - .5) * .05 + f) * (1 - m * np.array([.03, .065, .14]))
def salva(n, a, al=None, q=82, w=None):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); 
    if al is not None: im.putalpha(Image.fromarray((np.clip(al, 0, 1) * 255).astype(np.uint8)))
    if w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(S + n + '.webp', quality=q, method=6, alpha_quality=88); print(n, im.size, os.path.getsize(S + n + '.webp') // 1024, 'KB')
def canto(h, w, r, sem, gasto=1.6): # cantos redondos e borda levemente gasta
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); q = np.hypot(np.maximum(0, r - np.minimum(x, w - 1 - x)), np.maximum(0, r - np.minimum(y, h - 1 - y))); d = r - q; d = np.where((np.minimum(x, w - 1 - x) < r) & (np.minimum(y, h - 1 - y) < r), d, np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y))); return np.clip(d - (ruido(h, w, 26, 3, sem) - .35) * gasto, 0, 1)
def imprime(a, b, sem, cor=(.925, .905, .855), data=None): # copia de laboratorio: borda branca e a data miudinha
    h, w = a.shape[:2]; H, W = h + 2 * b, w + 2 * b; p = papel(H, W, cor, sem); al = canto(h, w, 5, sem + 1, .6)[..., None]; p[b:b + h, b:b + w] = p[b:b + h, b:b + w] * (1 - al) + a * al
    if data: im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', round(b * .34)); d.text((W - b * 1.2 - d.textlength(data, f), H - b * .72), data, font=f, fill=150); m = bor(np.asarray(im, np.float32) / 255, .7)[..., None]; p = p * (1 - m) + m * np.array([.36, .33, .30])
    y, x = np.mgrid[0:H, 0:W]; bd = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)); p = p * (1 - .16 * np.exp(-bd / 5.) * ruido(H, W, 40, 3, sem + 7))[..., None]; return p, canto(H, W, 9, sem + 2)
if 'natal' in sys.argv[3:] or len(sys.argv) < 4:
    a = le('natal.png', 1160, 870); h, w = a.shape[:2]; a = foto(a, (.085, .060, .055), (.985, .935, .820), (.90, .98, 1.10), .90, .9, .30, .032, .40, 3); y, x = np.mgrid[0:h, 0:w]
    v = np.exp(-((x / w - 1.02) / .16) ** 2) * (.6 + .4 * ruido(h, w, 500, 2, 9)); a = 1 - (1 - a) * (1 - v[..., None] * np.array([.52, .20, .05])); a = poeira(a, 4); a = dobra(a, -10, h * .80, w * .20, h + 10); p, al = imprime(a, 46, 21, data='DEZ  86'); salva('foto_natal', p, al)
if 'antena' in sys.argv[3:] or len(sys.argv) < 4:
    a = le('antena.png', 1160, 870); a = foto(a * 1.18, (.075, .080, .100), (.985, .955, .860), (.86, .92, 1.02), .84, .75, .16, .030, .30, 6); a = poeira(a, 9, 90, 10); h, w = a.shape[:2]; a = dobra(a, w * .70, -10, w + 10, h * .22, .12); p, al = imprime(a, 46, 33, data='ABR  87'); salva('foto_antena', p, al)
if 'corredor' in sys.argv[3:] or len(sys.argv) < 4: # polaroid: quadrada, borda de baixo larga, flash estourado, um lado derretido
    im = Image.open(E + 'corredor.jpg').convert('RGB'); H0 = im.height; cx = im.width * .455; q = H0 * .92; a = np.asarray(im.crop((int(cx - q / 2), int(H0 * .05), int(cx + q / 2), int(H0 * .05 + q))).resize((900, 900), Image.LANCZOS), np.float32) / 255; h, w = 900, 900; y, x = np.mgrid[0:h, 0:w]
    d = np.hypot((x / w - .46) / .52, (y / h - .40) / .62); a = a * (1.95 * np.exp(-(d / .80) ** 2) + .16)[..., None]; a = 1 - np.exp(-a * 1.15); a = foto(a, (.045, .050, .060), (.985, .965, .870), (.96, .95, 1.05), .72, 1.25, .55, .038, .55, 8); a = poeira(a, 14, 40, 5)
    bx, bt, bb = 62, 66, 200; W, H = w + 2 * bx, h + bt + bb; p = papel(H, W, (.90, .885, .835), 41); p[bt:bt + h, bx:bx + w] = a; m = canto(h, w, 3, 1, .3); m2 = bor(np.pad(m, ((bt, bb), (bx, bx))), 3)[..., None]; s = np.pad(m, ((bt, bb), (bx, bx)))[..., None]; p = p * (1 - .28 * m2 * (1 - s)); al = canto(H, W, 12, 43)
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32); n1, n2, n3 = ruido(H, W, 330, 6, 51), ruido(H, W, 70, 5, 53), ruido(H, W, 24, 4, 57) # o fogo comeu o canto de baixo a direita e lambeu a lateral
    f = np.minimum(np.hypot(X - W * 1.03, Y - H * 1.06), 900 + 0 * X) - 330; f = np.minimum(f, (W - X) + 40 + (np.abs(Y - H * .62)) * .55 - 60 * n1); f = f + (n1 - .5) * 190 + (n2 - .5) * 62 + (n3 - .5) * 16
    bolha = liso(.52, .80, n2) * np.exp(-np.maximum(f - 40, 0) / 70); g = np.gradient(bor(n2 * 60, 3)); luz = np.clip((g[0] + g[1]) * .30, -.22, .22) * np.exp(-np.maximum(f - 12, 0) / 38); p = p * (1 + luz[..., None])
    for d0, c0 in ((210, (1.0, .93, .78)), (130, (.95, .74, .46)), (70, (.60, .36, .17)), (30, (.17, .10, .06)), (12, (.035, .028, .025))): k = np.exp(-np.maximum(f - d0 * .12, 0) / (d0 * .42))[..., None]; p = p * (1 - k) + p * np.array(c0) * k
    p = p * (1 - .35 * bolha[..., None] * np.array([.3, .5, .7])); bs = np.exp(-((f - 2.2) / 1.6) ** 2) * liso(.45, .8, n3); p = p + bs[..., None] * np.array([.32, .28, .24]) * .8; al = al * np.clip(f, 0, 1); salva('foto_corredor', p, al, 82, 900)
TORRE = {'michael': ('t3_a.jpg', .36, "'09  3 14", (.90, .96, 1.06), 1.02, .22, 61), 'dupla': ('t3_b.jpg', .52, "'09  9 15", (.86, .92, 1.0), 1.0, .22, 67), 'torre': ('t3_c.jpg', .43, "'09 11 02", (.92, .96, .98), .85, .40, 71)}
for q, (arq, cx, data, gama, sat, vin, sem) in TORRE.items(): # Temporada 3: copias de farmacia de 2009, com a data laranja da maquina queimada no canto
    if q not in sys.argv[3:]: continue
    im = Image.open(E + arq).convert('RGB'); L = im.height * 4 / 3; x0 = min(max(0, im.width * cx - L / 2), im.width - L); a = np.asarray(im.crop((int(x0), 0, int(x0 + L), im.height)).resize((1000, 750), Image.LANCZOS), np.float32) / 255; h, w = a.shape[:2]
    a = foto(a * (1.5 if q == 'torre' else 1.12), (.045, .045, .055), (.985, .965, .915), gama, sat, .7, .24, .050 if q == 'torre' else .026, vin, sem)
    m = Image.new('L', (w, h)); d = ImageDraw.Draw(m); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', 25); d.text((w - 38 - d.textlength(data, f), h - 58), data, font=f, fill=255); m = np.asarray(m, np.float32) / 255; g = np.clip(bor(m, .8) + bor(m, 5) * .7, 0, 1)[..., None]; a = a * (1 - g) + g * np.array([1., .52, .16])
    a = poeira(a, sem, 36, 4); a = dobra(a, w * .84, h + 10, w + 10, h * .82, .08) if q != 'michael' else a; p, al = imprime(a, 34, sem, (.955, .945, .915)); salva('t3_' + q, p, al, 82, 900)
