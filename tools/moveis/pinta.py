# pinta.py — pinta a folha de texturas dos objetos da casa (mostrador, rotulos, lombadas, rosto da boneca...).
# python3 tools/moveis/pinta.py   -> assets/moveis/folha1_2k.webp e folha1_1k.webp
import os, sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); from folha import REG
RAIZ = os.path.dirname(os.path.dirname(AQ)); T = 2048; S = 2; R = np.random.default_rng(5); pi = math.pi
def fonte(nome, tam):
    for base in ('/usr/share/fonts', '/usr/local/share/fonts'):
        for d, _, fs in os.walk(base):
            for f in fs:
                if f.lower().startswith(nome.lower()) and f.lower().endswith(('.ttf', '.otf', '.pfb')): return ImageFont.truetype(os.path.join(d, f), tam)
    raise SystemExit('fonte? ' + nome)
def ruido(w, h, cel, oit=4, sem=0): # 0..1, suave
    r = np.random.default_rng(sem + 11); out = np.zeros((h, w)); tot = 0
    for o in range(oit):
        c = max(1, cel / 2 ** o); a = r.random((max(2, int(h / c) + 2), max(2, int(w / c) + 2))); im = Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); out += np.asarray(im, float) / 255 * .55 ** o; tot += .55 ** o
    return out / tot
def tela(n, cor): x0, y0, x1, y1 = REG[n]; return Image.new('RGBA', ((x1 - x0) * S, (y1 - y0) * S), cor)
def mult(im, m): a = np.asarray(im.convert('RGBA'), float).copy(); a[..., :3] *= (m[..., None] if m.ndim == 2 else m); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
def mistura(im, cor, m): a = np.asarray(im.convert('RGBA'), float).copy(); m = np.clip(m, 0, 1)[..., None]; a[..., :3] = a[..., :3] * (1 - m) + np.array(cor, float)[None, None] * m; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
FOLHA = Image.new('RGB', (T, T), (128, 120, 110))
def cola(n, im): # com 2 pontos de sobra nas bordas (nao vaza o vizinho)
    x0, y0, x1, y1 = REG[n]; q = im.convert('RGB').resize((x1 - x0, y1 - y0), Image.LANCZOS); FOLHA.paste(q, (x0, y0))
def folhagem(d, x, y, ang, tam, cor, lw): # arabesco de caracol gravado
    p = []; a = ang
    for i in range(46): t = i / 45; p.append((x, y)); a += .02 + .30 * t ** 2.2; k = tam / 45 * (1.25 - t); x += math.cos(a) * k * 2.4; y += math.sin(a) * k * 2.4
    d.line(p, fill=cor, width=lw, joint='curve'); d.ellipse([p[-1][0] - lw * 1.4, p[-1][1] - lw * 1.4, p[-1][0] + lw * 1.4, p[-1][1] + lw * 1.4], fill=cor)

def mostrador():
    im = tela('mostrador', (150, 118, 62, 255)); W, H = im.size; d = ImageDraw.Draw(im); cx, cy = W / 2, H - W * .145 / .304; r = W * .455
    im = mult(im, .72 + .5 * ruido(W, H, 90, 5, 1)); d = ImageDraw.Draw(im); esc, cla = (62, 44, 18, 255), (206, 172, 104, 255)
    d.rectangle([10, H - W + 10, W - 10, H - 10], outline=esc, width=5); d.rectangle([20, H - W + 20, W - 20, H - 20], outline=cla, width=2)
    for sx in (0, 1): # cantos gravados
        for sy in (0, 1):
            px, py = (44 if not sx else W - 44), (H - W + 44 if not sy else H - 44); a0 = {(0, 0): 0, (1, 0): pi / 2, (1, 1): pi, (0, 1): -pi / 2}[(sx, sy)]
            for k, (da, t) in enumerate(((.12, 30), (pi / 2 - .12, 30), (pi / 4, 22))):
                for c, o in ((esc, 2), (cla, 0)): folhagem(d, px + o, py + o, a0 + da - (.35 if k == 0 else -.35 if k == 1 else 0) * 0, t * S, c, 4 if c == esc else 3)
            d.ellipse([px - 12, py - 12, px + 12, py + 12], fill=cla, outline=esc, width=3)
    # anel das horas
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(222, 213, 188, 255), outline=esc, width=6); d.ellipse([cx - r + 12, cy - r + 12, cx + r - 12, cy + r - 12], outline=(40, 32, 22, 255), width=2); d.ellipse([cx - r + 26, cy - r + 26, cx + r - 26, cy + r - 26], outline=(40, 32, 22, 255), width=2)
    for k in range(60):
        a = k * pi / 30; r1, r2 = r - 26, r - 12; d.line([(cx + math.sin(a) * r1, cy - math.cos(a) * r1), (cx + math.sin(a) * r2, cy - math.cos(a) * r2)], fill=(30, 24, 16, 255), width=7 if k % 5 == 0 else 2)
    F = fonte('LiberationSerif-Bold', 100)
    for k, t in enumerate(['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']):
        q = Image.new('L', (300, 150), 0); ImageDraw.Draw(q).text((150, 75), t, 255, F, 'mm'); bb = q.getbbox(); q = q.crop(bb); lw = {1: .55, 2: .8}.get(len(t), 1) * 86 if len(t) < 4 else 104; q = q.resize((int(min(q.size[0] * .8, lw)), 92), Image.LANCZOS); a = k * pi / 6
        z = Image.new('L', (260, 260), 0); z.paste(q, (130 - q.size[0] // 2, 130 - q.size[1] // 2)); z = z.rotate(-math.degrees(a), Image.BICUBIC); rr = r - 80; im.paste((24, 18, 12, 255), (int(cx + math.sin(a) * rr - 130), int(cy - math.cos(a) * rr - 130)), z)
    d = ImageDraw.Draw(im); r3 = r - 132; d.ellipse([cx - r3, cy - r3, cx + r3, cy + r3], fill=(168, 134, 74, 255), outline=esc, width=4)
    for k in range(24): folhagem(d, cx + math.cos(k * pi / 12) * 46, cy + math.sin(k * pi / 12) * 46, k * pi / 12 - .5, 44, (104, 78, 34, 255), 3)
    d.ellipse([cx - 40, cy - 40, cx + 40, cy + 40], fill=(186, 152, 90, 255), outline=esc, width=3)
    F2 = fonte('LiberationSerif-Italic', 31); d.text((cx, cy + r3 * .56), 'Valverde & Irmão', (52, 36, 14, 255), F2, 'mm'); d.text((cx, cy + r3 * .56 + 32), '1887', (52, 36, 14, 255), fonte('LiberationSerif-Italic', 26), 'mm')
    # arco: noite com a lua de rosto
    ay, ar = H - W * (.145 + .160) / .304, W * .395; ceu = Image.new('RGBA', im.size, (0, 0, 0, 0)); c = ImageDraw.Draw(ceu); c.ellipse([cx - ar, ay - ar * .95, cx + ar, ay + ar * .95], fill=(20, 32, 58, 255), outline=cla, width=8)
    for _ in range(46): x, y, t = cx + (R.random() * 2 - 1) * ar * .92, ay - R.random() * ar * .9, 1 + R.random() * 3; (math.hypot(x - cx, (y - ay) / .95) < ar * .9) and c.ellipse([x - t, y - t, x + t, y + t], fill=(222, 200, 140, 255))
    lx, ly, lr = cx + 6, ay - ar * .44, ar * .345; c.ellipse([lx - lr, ly - lr, lx + lr, ly + lr], fill=(214, 200, 160, 255), outline=(96, 76, 40, 255), width=4)
    for s in (-1, 1): c.ellipse([lx + s * lr * .36 - 17, ly - lr * .20 - 13, lx + s * lr * .36 + 17, ly - lr * .20 + 13], fill=(32, 22, 16, 255)); c.arc([lx + s * lr * .36 - 28, ly - lr * .55, lx + s * lr * .36 + 28, ly - lr * .05], 200, 340, fill=(90, 66, 40, 255), width=5); c.ellipse([lx + s * lr * .52 - 20, ly + lr * .12, lx + s * lr * .52 + 20, ly + lr * .42], fill=(190, 140, 104, 90))
    c.line([(lx - 4, ly - lr * .12), (lx - 12, ly + lr * .20), (lx + 8, ly + lr * .24)], fill=(110, 84, 52, 255), width=5, joint='curve'); c.arc([lx - lr * .42, ly + lr * .10, lx + lr * .42, ly + lr * .66], 18, 162, fill=(70, 34, 24, 255), width=8); c.arc([lx - lr * .30, ly + lr * .22, lx + lr * .30, ly + lr * .60], 20, 160, fill=(120, 60, 44, 255), width=4)
    msk = Image.new('L', im.size, 0); ImageDraw.Draw(msk).rectangle([0, 0, W, H - W * 1.0], fill=255); im.paste(ceu, (0, 0), ImageChops.multiply(msk, ceu.split()[3]))
    d = ImageDraw.Draw(im)
    for s in (-1, 1): d.pieslice([cx + s * ar * .74 - 128, ay - 40, cx + s * ar * .74 + 128, ay + 216], 180, 360, fill=(150, 118, 62, 255), outline=esc, width=4) # as duas "terras" que escondem a lua
    # velho: amarelado, manchas e riscos
    im = mult(im, .80 + .26 * ruido(W, H, 220, 4, 3)); im = mistura(im, (92, 60, 26), np.clip((ruido(W, H, 70, 5, 4) - .60) * 2.6, 0, .55)); return im

# ---------- letra de mao (pincel atomico) ----------
def alfabeto():
    src = open(os.path.join(AQ, 'oleo.py'), encoding='utf-8').read(); i = src.index('LETRA'); j = src.index('\n', src.index('}', i)); esp = {}; exec(src[i:j], {'np': np, 'math': math}, esp); return esp['LETRA']
LETRA = {**{'G': [[(1, .15), (.5, 0), (.05, .35), (.1, .8), (.55, 1), (.95, .8), (.95, .55), (.55, .55)]], 'B': [[(0, 0), (0, 1)], [(0, 0), (.75, .1), (.75, .4), (0, .5), (.9, .62), (.85, .92), (0, 1)]], 'H': [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, .5), (1, .5)]], '1': [[(.2, .2), (.55, 0), (.55, 1)]], '5': [[(.9, 0), (.15, 0), (.1, .45), (.7, .42), (.95, .7), (.55, 1), (.05, .9)]], '6': [[(.8, 0), (.2, .45), (.1, .8), (.5, 1), (.9, .75), (.5, .5), (.15, .7)]], '8': [[(.5, .48), (.1, .25), (.5, 0), (.9, .25), (.5, .48), (.05, .75), (.5, 1), (.95, .75), (.5, .48)]], '9': [[(.9, .35), (.5, .5), (.1, .3), (.4, 0), (.9, .1), (.85, .6), (.6, 1)]]}, **alfabeto()}; LETRA.setdefault(' ', [])
def mao(im, t, x, y, tam, cor, lw=9, sem=0, dens=.62): # escreve com caneta grossa: tremida, com a ponta falhando
    r = np.random.default_rng(sem + 99); m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m)
    for ch in t:
        if ch == ' ': x += tam * .42; continue
        b = {'Ã': 'A', 'Õ': 'O', 'Á': 'A', 'É': 'E', 'Ê': 'E', 'Í': 'I', 'Ó': 'O', 'Ç': 'C', 'Ú': 'U', 'Â': 'A'}.get(ch, ch); q = LETRA.get(b)
        if q is None: d.text((x, y - tam * .12), b, 255, fonte('LiberationSans-Bold', int(tam * 1.18))); x += tam * .62; continue
        k = tam * (.93 + .14 * r.random()); dy = r.normal(0, tam * .025); inc = r.normal(0, .04)
        for l in q: p = [(x + (a + inc * (1 - bb)) * k * dens + r.normal(0, tam * .008), y + dy + bb * k + r.normal(0, tam * .008)) for a, bb in l]; d.line(p, fill=255, width=lw, joint='curve'); [d.ellipse([u - lw / 2, v - lw / 2, u + lw / 2, v + lw / 2], fill=255) for u, v in p]
        if ch in 'ÃÕ': d.line([(x + k * u * dens, y + dy - k * .20 - k * .06 * math.sin(u * 6.28)) for u in np.linspace(0, 1, 9)], fill=255, width=max(2, lw - 2))
        if ch in 'ÁÉÍÓÚ': d.line([(x + k * .30 * dens, y + dy - k * .10), (x + k * .62 * dens, y + dy - k * .30)], fill=255, width=lw)
        if ch in 'ÂÊ': d.line([(x + k * .15 * dens, y + dy - k * .08), (x + k * .5 * dens, y + dy - k * .30), (x + k * .85 * dens, y + dy - k * .08)], fill=255, width=lw)
        if ch == 'Ç': d.line([(x + k * .5 * dens, y + dy + k), (x + k * .42 * dens, y + dy + k * 1.2)], fill=255, width=lw)
        x += k * dens + tam * .17
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2)), float) / 255 * (.80 + .2 * ruido(*im.size, 5, 2, sem)); return mistura(im, cor, a)
def velho(im, sem=0, forte=1., amarelo=(108, 74, 34)): # papel velho: escurece nas bordas, mancha e risca
    W, H = im.size; y, x = np.mgrid[0:H, 0:W]; b = np.minimum(np.minimum(x, W - 1 - x) / W, np.minimum(y, H - 1 - y) / H); im = mult(im, .84 + .22 * ruido(W, H, max(W, H) / 3, 4, sem)); im = mistura(im, amarelo, np.clip(1 - b / .09, 0, 1) ** 1.6 * .42 * forte + np.clip((ruido(W, H, max(W, H) / 7, 5, sem + 3) - .60) * 3.2, 0, .5) * forte); return mistura(im, (42, 28, 16), np.clip((ruido(W, H, 7, 3, sem + 5) - .80) * 5, 0, .8) * forte)
def oval(d, cx, cy, rx, ry, **k): d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], **k)
def centro(d, x, y, t, f, cor, larg=None): # texto no meio, encolhido para caber
    if larg:
        while d.textlength(t, f) > larg and f.size > 8: f = f.font_variant(size=int(f.size * .94))
    d.text((x, y), t, cor, f, 'mm'); return f

# ---------- rosto de porcelana ----------
def rosto():
    import json; P = json.load(open(os.path.join(AQ, 'rosto.json'))); im = tela('rosto', (226, 206, 186, 255)); W, H = im.size; XJ, Y0, Y1 = .078, -.066, .090; px = lambda x, y: ((x + XJ) / (2 * XJ) * W, (Y1 - y) / (Y1 - Y0) * H); e = W / (2 * XJ); r = np.random.default_rng(3)
    im = mult(im, .965 + .07 * ruido(W, H, 260, 3, 1)); Y, X = np.mgrid[0:H, 0:W]
    def mancha(x, y, rx, ry, cor, f, p=2.): u, v = px(x, y); return mistura(im, cor, np.exp(-(((X - u) / (rx * e)) ** 2 + ((Y - v) / (ry * e)) ** 2) ** (p / 2)) * f)
    for s in (-1, 1): im = mancha(s * .036, -.0275, .0150, .0125, (206, 104, 92), .62); im = mancha(s * .0245, .0085, .0170, .0070, (168, 112, 104), .34); im = mancha(s * .0245, -.0085, .0140, .0050, (150, 100, 96), .20)
    im = mancha(0, -.058, .014, .007, (206, 124, 110), .25); im = mancha(0, -.0205, .0065, .0040, (190, 120, 104), .30)
    # boca pequena, pintada
    bx = lambda x, y: px(x, y); l = Image.new('L', im.size, 0); d = ImageDraw.Draw(l); sup = [(-.0118, -.0438), (-.0085, -.0405), (-.0040, -.0378), (0, -.0390), (.0040, -.0378), (.0085, -.0405), (.0118, -.0438), (.0050, -.0444), (0, -.0450), (-.0050, -.0444)]; inf = [(-.0098, -.0444), (-.0050, -.0449), (0, -.0452), (.0050, -.0449), (.0098, -.0444), (.0066, -.0500), (0, -.0522), (-.0066, -.0500)]; [d.polygon([bx(*q) for q in z], fill=255) for z in (sup, inf)]; a = np.asarray(l.filter(ImageFilter.GaussianBlur(e * .00055)), float) / 255; im = mistura(im, (136, 26, 30), a * .92); d = ImageDraw.Draw(im); d.line([bx(x, -.0441 - .0008 * math.cos(x / .0118 * pi / 2)) for x in np.linspace(-.0120, .0120, 21)], fill=(58, 12, 14, 255), width=6, joint='curve'); im = mancha(.0020, -.0488, .0032, .0010, (236, 170, 160), .55)
    d = ImageDraw.Draw(im)
    for s in (-1, 1): x, y = px(s * .0052, -.0218); oval(d, x, y, 9, 6, fill=(120, 60, 52, 255))
    # olheiras, contorno, cilios pintados um a um, sobrancelha em fios
    for s in (-1, 1):
        ab = 1. if s < 0 else .46; cx, cy = .0239 * s, (-.0004 if s < 0 else -.0030); rx, rs, ri = .0116, .0068 * ab, .0050; n = 40
        for a0, a1, ry_, w in ((0, pi, rs, 13), (pi, 2 * pi, ri, 6)): d.line([px(cx + rx * math.cos(t), cy + ry_ * math.sin(t)) for t in np.linspace(a0, a1, n)], fill=(44, 24, 20, 255), width=w, joint='curve')
        for t in np.linspace(.16, pi - .16, 19): x, y = cx + rx * math.cos(t), cy + rs * math.sin(t); c = .0062 * (.8 + .3 * r.random()); k = math.cos(t) * .9; d.line([px(x, y), px(x + k * c * .35, y + c * .55), px(x + k * c * .8, y + c * .95)], fill=(52, 28, 22, 255), width=4, joint='curve')
        for t in np.linspace(pi + .30, 2 * pi - .30, 13): x, y = cx + rx * math.cos(t), cy + ri * math.sin(t); c = .0040 * (.8 + .3 * r.random()); d.line([px(x, y), px(x + math.cos(t) * c * .55, y - c * .9)], fill=(70, 40, 32, 255), width=3)
        for i in range(54): u = r.random(); x = s * (.0105 + .0265 * u); y = .0168 + .0052 * math.sin(u * pi * .92) - .0022 * u + r.normal(0, .0006); c = .0052 * (.7 + .5 * r.random()); d.line([px(x, y), px(x + s * c * .92, y + c * (.42 - .75 * u))], fill=(88, 56, 38, int(150 + 90 * r.random())), width=4)
    # esmalte craquelado bem fino e as rachaduras: uma racha funda atravessa o olho que nao abre
    q = np.zeros((H, W)); pts = r.random((420, 2)) * [W, H]; from scipy.spatial import cKDTree; dd, _ = cKDTree(pts).query(np.stack([X.reshape(-1) + (ruido(W, H, 40, 3, 8).reshape(-1) - .5) * 40, Y.reshape(-1) + (ruido(W, H, 40, 3, 9).reshape(-1) - .5) * 40], 1), k=2, workers=-1); q = (dd[:, 1] - dd[:, 0]).reshape(H, W); im = mistura(im, (120, 88, 66), np.clip(1 - q / 1.9, 0, 1) * .34 * np.clip(.25 + 1.4 * (ruido(W, H, 180, 3, 12) - .35), 0, 1))
    def racha(p, v, n, lw, niv=0):
        d = ImageDraw.Draw(im); a = math.atan2(v[1], v[0]); q = [p]
        for i in range(n):
            a += r.normal(0, .26); c = .0036 * (.6 + .8 * r.random()); p = (p[0] + math.cos(a) * c, p[1] + math.sin(a) * c); q.append(p)
            if niv < 2 and r.random() < .24: racha(p, (math.cos(a + r.choice([-1, 1]) * (.6 + .5 * r.random())), math.sin(a + r.choice([-1, 1]) * (.6 + .5 * r.random()))), int(n * .4), max(2, lw - 3), niv + 1)
        z = [px(*k) for k in q]; [d.line([z[i], z[i + 1]], fill=(26, 14, 12, 255), width=max(1, int(lw * (1 - .7 * i / n))), joint='curve') for i in range(len(z) - 1)]
    racha((.032, .066), (-.10, -1), 26, 7); racha((.034, .060), (.9, .2), 8, 5); racha((.034, .060), (-.9, .5), 9, 4)
    fa = [px(.034 + .0072 * math.cos(t) * (.7 + .5 * r.random()), .061 + .0058 * math.sin(t) * (.7 + .5 * r.random())) for t in np.linspace(0, 2 * pi, 13)[:-1]]; d = ImageDraw.Draw(im); d.polygon(fa, fill=(14, 9, 9, 255), outline=(188, 170, 150, 255)); d.line(fa + fa[:1], fill=(196, 178, 156, 255), width=4)
    # uma lagrima escura antiga
    x0, y0 = px(.0262, -.0085); [oval(d, x0 + 3 * math.sin(i / 9), y0 + i, 3.2 * (1 - i / 210) + 1.2, 3, fill=(60, 30, 26, 255)) for i in range(150)]
    im = mistura(im, (120, 92, 64), np.clip((ruido(W, H, 170, 5, 21) - .60) * 1.3, 0, .16)); im = mistura(im, (70, 52, 38), np.clip(((Y / H) - .86) * 3.2, 0, 1) * ruido(W, H, 60, 4, 22) * .5); b = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y)); liso = Image.new('RGBA', im.size, (222, 203, 184, 255)); return Image.composite(im, liso, Image.fromarray((np.clip((b - 26) / 40, 0, 1) * 255).astype(np.uint8)))
def olho():
    im = tela('olho', (222, 212, 196, 255)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; rr = np.hypot(X - W / 2, Y - H / 2) / (W / 2); a = np.arctan2(Y - H / 2, X - W / 2); fi = ruido(720, 12, 5, 3, 4)[6]; fi = np.interp((a + pi) / (2 * pi) * 719, np.arange(720), fi); base = np.asarray(im.convert('RGB'), float) * (1 - .35 * np.clip(rr - .55, 0, 1)[..., None]); iris = np.array([96, 132, 150.]) * (.55 + .9 * fi[..., None]) * (.55 + .75 * np.clip(rr / .52, 0, 1)[..., None]); k = np.clip((.54 - rr) / .02, 0, 1)[..., None]; base = base * (1 - k) + iris * k; an = np.exp(-((rr - .52) / .035) ** 2)[..., None]; base = base * (1 - .85 * an); pu = np.clip((.23 - rr) / .02, 0, 1)[..., None]; base = base * (1 - pu) + 6 * pu; g = np.exp(-(((X - W * .41) / (W * .035)) ** 2 + ((Y - H * .38) / (H * .045)) ** 2))[..., None]; return Image.fromarray(np.clip(base + 235 * g, 0, 255).astype(np.uint8)).convert('RGBA')

# ---------- maquina de costura ----------
def maquina():
    im = tela('maquina', (13, 12, 13, 255)); W, H = im.size; X0, X1, Y0, Y1 = -.204, .204, .050, .288; px = lambda x, y: ((x - X0) / (X1 - X0) * W, (Y1 - y) / (Y1 - Y0) * H); OU, OE = (196, 150, 66, 255), (120, 84, 30, 255); d = ImageDraw.Draw(im)
    def filete(p, w=3): d.line([px(*q) for q in p], fill=OU, width=w, joint='curve')
    filete([(-.116, .2275), (.080, .2275)], 4); filete([(-.116, .2690), (.092, .2690)], 4); filete([(-.112, .2305), (.078, .2305)], 2); filete([(-.112, .2660), (.088, .2660)], 2)
    F = fonte('LiberationSerif-BoldItalic', 78); x, y = px(-.017, .2485); d.text((x + 3, y + 3), 'Imperatriz', OE, F, 'mm'); d.text((x, y), 'Imperatriz', OU, F, 'mm')
    for s, cx in ((-1, -.098), (1, .066)):
        for k in (-1, 1): folhagem(d, *px(cx, .2485), (0 if s > 0 else pi) + k * .35, 34, OU, 5); folhagem(d, *px(cx, .2485), (0 if s > 0 else pi) + k * 1.1, 24, OU, 4)
        oval(d, *px(cx, .2485), 9, 9, fill=OU)
    # medalhao da coluna: coroa entre ramos
    x, y = px(.120, .165); oval(d, x, y, 62, 92, outline=OU, width=5); oval(d, x, y, 52, 80, outline=OU, width=2); d.polygon([(x - 32, y + 16), (x - 38, y - 18), (x - 17, y - 2), (x, y - 32), (x + 17, y - 2), (x + 38, y - 18), (x + 32, y + 16)], fill=OU); d.rectangle([x - 32, y + 20, x + 32, y + 28], fill=OU); [oval(d, x + dx, y - dy, 5, 5, fill=OU) for dx, dy in ((-38, 22), (0, 37), (38, 22))]
    for s in (-1, 1): [folhagem(d, x + s * 30, y + 60 * k, pi / 2 * -k + s * .5 * k, 30, OU, 4) for k in (-1, 1)]
    d.text((x, y + 52), '1902', OU, fonte('LiberationSerif-Bold', 26), 'mm'); filete([(.092, .082), (.092, .222)], 3); filete([(.148, .082), (.148, .222)], 3); [folhagem(d, *px(-.138, .205), a, 30, OU, 4) for a in (.8, 2.3, 4.0, 5.4)]; oval(d, *px(-.138, .205), 7, 7, fill=OU)
    im = mistura(im, (13, 12, 13), np.clip((ruido(W, H, 26, 4, 5) - .60) * 6, 0, .92)); im = mistura(im, (92, 84, 74), np.clip((ruido(W, H, 60, 5, 6) - .74) * 6, 0, .55)); return im
def chapinha():
    im = tela('chapinha', (178, 176, 170, 255)); W, H = im.size; d = ImageDraw.Draw(im); [folhagem(d, W / 2, H * f, a, 62, (66, 62, 56, 255), 5) for f in (.2, .5, .8) for a in np.linspace(0, 2 * pi, 7)[:-1] + f]; d.ellipse([W * .06, H * .03, W * .94, H * .97], outline=(70, 66, 60, 255), width=9); d.ellipse([W * .11, H * .06, W * .89, H * .94], outline=(90, 86, 78, 255), width=4); return velho(im, 3, .6, (70, 56, 40))
def manometro():
    im = tela('manometro', (226, 218, 198, 255)); W, H = im.size; d = ImageDraw.Draw(im); c = W / 2; d.arc([W * .13, W * .13, W * .87, W * .87], 5, 45, fill=(170, 28, 22, 255), width=22)
    for k in range(51): a = math.radians(135 + k * 5.4); r1 = W * (.375 if k % 5 == 0 else .405); d.line([(c + math.cos(a) * r1, c + math.sin(a) * r1), (c + math.cos(a) * W * .435, c + math.sin(a) * W * .435)], fill=(24, 20, 18, 255), width=6 if k % 5 == 0 else 3)
    [d.text((c + math.cos(math.radians(135 + k * 27)) * W * .305, c + math.sin(math.radians(135 + k * 27)) * W * .305), str(k), (24, 20, 18, 255), fonte('LiberationSans-Bold', 40), 'mm') for k in range(11)]; d.text((c, H * .68), 'PRESSÃO', (24, 20, 18, 255), fonte('LiberationSans-Bold', 27), 'mm'); d.text((c, H * .76), 'kgf/cm²', (24, 20, 18, 255), fonte('LiberationSans-Regular', 25), 'mm'); d.text((c, H * .345), 'Fundição Alvorada', (60, 44, 30, 255), fonte('LiberationSerif-Italic', 23), 'mm'); return velho(im, 5, 1.1)

# ---------- maquina de escrever ----------
def datilo():
    im = tela('datilo', (226, 214, 184, 255)); W, H = im.size; im = mult(im, .93 + .12 * ruido(W, H, 240, 4, 2)); T_ = ['QUEM ACHAR ESTA FOLHA, LEIA SEM VOZ.', '', 'O som chegou primeiro pelo rádio. Depois', 'pela parede. A Clara já percebeu: ele não', 'enxerga. Ele escuta. Não corra nas tábuas', 'soltas. Não chame ninguém pelo nome. E se', 'alguém chamar por você no escuro,', '', 'nao responda nao responda nao responda nao', 'responda nao responda nao respon']; F = fonte('LiberationMono-Bold', 33); r = np.random.default_rng(4); y = 42; m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m)
    for l in T_:
        x = 78
        for ch in l: d.text((x + r.normal(0, .7), y + r.normal(0, 1.4)), ch, int(150 + 105 * r.random()), F); x += 20.6
        y += 50
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(.9)), float) / 255 * (.62 + .42 * ruido(W, H, 9, 2, 6)); im = mistura(im, (22, 18, 20), np.clip(a, 0, 1)); im = velho(im, 9, .8); im = np.asarray(im).copy(); im[-26:, :40] = (226, 214, 184, 255); return Image.fromarray(im)
def teclas():
    im = tela('teclas', (18, 17, 17, 255)); d = ImageDraw.Draw(im); L_ = ['1234567890-', 'QWERTYUIOP´', 'ASDFGHJKLÇ~', 'ZXCVBNM,.;/']; c = 64 * S; F = fonte('LiberationSans-Bold', 66); r = np.random.default_rng(6)
    for i, l in enumerate(L_):
        for j, ch in enumerate(l): x, y = j * c + c / 2, i * c + c / 2; oval(d, x, y, 60, 60, fill=(24, 23, 22, 255), outline=(12, 11, 11, 255), width=4); g = int(196 - 80 * (r.random() < .2)); d.text((x, y), ch, (g, int(g * .96), int(g * .86), 255), F, 'mm')
    W, H = im.size; return mult(im, .8 + .4 * ruido(W, H, 40, 4, 3))

# ---------- latas, vidros e tintas ----------
def _rot(k, fundo, tinta, nome, sub, estilo, sem):
    im = tela(f'rotulo{k}', fundo + (255,)); W, H = im.size; d = ImageDraw.Draw(im); A, B = tinta
    if estilo == 'faixa': d.rectangle([0, H * .30, W, H * .66], fill=A); d.rectangle([0, H * .27, W, H * .285], fill=B); d.rectangle([0, H * .675, W, H * .69], fill=B); centro(d, W / 2, H * .48, nome, fonte('LiberationSerif-BoldItalic', 96), fundo, W * .88); centro(d, W / 2, H * .80, sub, fonte('LiberationSans-Bold', 34), A, W * .88); [oval(d, W * .5 + (i - 1) * 92, H * .145, 40, 40, fill=B, outline=A, width=5) for i in range(3)]
    elif estilo == 'medalha': oval(d, W / 2, H * .40, W * .40, H * .29, fill=A, outline=B, width=10); oval(d, W / 2, H * .40, W * .35, H * .245, outline=B, width=4); centro(d, W / 2, H * .39, nome, fonte('LiberationSerif-Bold', 88), fundo, W * .62); centro(d, W / 2, H * .82, sub, fonte('LiberationSans-Bold', 36), A, W * .88); [folhagem(d, W / 2 + s * W * .30, H * .70, pi * .5 + s * .7, 30, A, 4) for s in (-1, 1)]; d.rectangle([0, 0, W, H * .05], fill=A); d.rectangle([0, H * .95, W, H], fill=A)
    elif estilo == 'raios':
        for i in range(24): a = i * pi / 12; d.polygon([(W / 2, H * .5), (W / 2 + math.cos(a) * W, H * .5 + math.sin(a) * W), (W / 2 + math.cos(a + pi / 24) * W, H * .5 + math.sin(a + pi / 24) * W)], fill=B)
        d.rounded_rectangle([W * .07, H * .30, W * .93, H * .64], 30, fill=A, outline=fundo, width=8); centro(d, W / 2, H * .47, nome, fonte('LiberationSans-Bold', 92), fundo, W * .78); centro(d, W / 2, H * .80, sub, fonte('LiberationSans-Bold', 36), A, W * .86)
    elif estilo == 'perigo': d.rectangle([10, 10, W - 10, H - 10], outline=A, width=12); centro(d, W / 2, H * .20, 'CUIDADO', fonte('LiberationSans-Bold', 70), A, W * .86); oval(d, W / 2, H * .45, 58, 54, fill=A); d.rectangle([W / 2 - 30, H * .50, W / 2 + 30, H * .60], fill=A); [oval(d, W / 2 + s * 24, H * .45, 15, 17, fill=fundo) for s in (-1, 1)]; [d.rectangle([W / 2 - 21 + 15 * i, H * .555, W / 2 - 15 + 15 * i, H * .60], fill=fundo) for i in range(4)]; d.line([(W * .28, H * .60), (W * .72, H * .70)], fill=A, width=14); d.line([(W * .72, H * .60), (W * .28, H * .70)], fill=A, width=14); centro(d, W / 2, H * .82, nome, fonte('LiberationSans-Bold', 58), A, W * .86)
    elif estilo == 'mao': d.rectangle([12, 12, W - 12, H - 12], outline=A, width=5); [d.line([(40, H * f), (W - 40, H * f)], fill=B, width=3) for f in (.42, .62, .82)]; im = mao(im, nome, 46, H * .20, 82 if len(nome) < 8 else 62, A[:3], 10, k); im = mao(im, sub, 46, H * .56, 60, A[:3], 8, k + 5)
    return velho(im, sem, 1.0)
_RT = [((226, 208, 160), ((150, 34, 26, 255), (206, 160, 60, 255)), 'Serra Alta', 'GOIABADA CASCÃO · 700 g', 'faixa'), ((214, 218, 206), ((26, 62, 96, 255), (190, 150, 70, 255)), 'Aurora', 'LEITE EM PÓ INTEGRAL', 'medalha'), ((206, 176, 120), ((70, 34, 18, 255), (150, 92, 42, 255)), 'JACARANDÁ', 'CAFÉ TORRADO E MOÍDO', 'raios'), ((216, 214, 186), ((38, 84, 44, 255), (196, 170, 80, 255)), 'Boa Mesa', 'ERVILHAS EM CONSERVA', 'faixa'), ((196, 214, 220), ((18, 58, 100, 255), (130, 170, 188, 255)), 'MARÉ CHEIA', 'SARDINHAS EM ÓLEO', 'raios'), ((222, 196, 60), ((22, 18, 14, 255), (22, 18, 14, 255)), 'SODA CÁUSTICA', '', 'perigo'), ((214, 206, 188), ((40, 70, 48, 255), (120, 60, 40, 255)), 'Lince', 'ESMALTE · VERDE-MUSGO', 'medalha'), ((226, 222, 210), ((120, 24, 24, 255), (190, 186, 172, 255)), 'LINCE', 'TINTA A ÓLEO · BRANCO', 'raios'), ((222, 206, 164), ((46, 30, 22, 255), (170, 146, 104, 255)), 'PÊSSEGO', 'VERÃO 1986', 'mao'), ((222, 206, 164), ((46, 30, 22, 255), (170, 146, 104, 255)), 'PEPINO', 'HELENA 1985', 'mao'), ((222, 206, 164), ((96, 18, 18, 255), (170, 146, 104, 255)), 'NÃO ABRIR', '', 'mao'), ((212, 196, 150), ((60, 40, 20, 255), (150, 110, 50, 255)), 'Lustrol', 'CERA PARA ASSOALHO', 'medalha')]
for _k, _a in enumerate(_RT): globals()[f'rotulo{_k}'] = (lambda k=_k, a=_a: _rot(k, *a, 20 + k))

# ---------- lombadas ----------
_LV = [('MEMÓRIAS DE UM RADIOAMADOR', 'A. Moura', 0), ('ONDAS CURTAS', 'Manual', 1), ('O SILÊNCIO', 'H. Prado', 2), ('HISTÓRIA DA MÚSICA', 'II', 3), ('ENCICLOPÉDIA', 'I', 4), ('ENCICLOPÉDIA', 'II', 4), ('ENCICLOPÉDIA', 'III', 4), ('ENCICLOPÉDIA', 'IV', 4), ('ENCICLOPÉDIA', 'V', 4), ('CONTOS DA SERRA', 'L. Vidal', 5), ('PLANTAS E JARDINS', '', 6), ('MEDICINA DO LAR', '', 7), ('GEOGRAFIA GERAL', '', 1), ('POESIAS', 'Reunidas', 8), ('O MAR DE DENTRO', 'I. Falcão', 9), ('ELETRÔNICA BÁSICA', '', 1), ('TRANSMISSORES A VÁLVULA', '', 7), ('FÍSICA', 'Acústica', 9), ('DICIONÁRIO', 'A–F', 10), ('DICIONÁRIO', 'G–P', 10), ('DICIONÁRIO', 'Q–Z', 10), ('RECEITAS DA VOVÓ', '', 5), ('AVES NOTURNAS', '', 6), ('CARTAS A CLARA', '', 2), ('A CASA DAS ACÁCIAS', '', 11), ('O HOMEM QUE OUVIA', 'R. Assis', 0), ('CANTIGAS DE NINAR', '', 8), ('ASTRONOMIA', '', 9), ('ATLAS', '', 3), ('COSTURA MODERNA', '', 5), ('NOITES EM CLARO', 'T. Mello', 11), ('DIÁRIO DE BORDO', '', 7)]
_CV = [(74, 22, 22), (28, 40, 66), (34, 30, 30), (62, 44, 24), (40, 26, 20), (122, 86, 48), (36, 56, 38), (88, 78, 60), (86, 40, 52), (24, 48, 56), (54, 20, 18), (30, 24, 40)]
def _livro(k):
    t, sub, c = _LV[k]; r = np.random.default_rng(k + 40); im = tela(f'livro{k}', tuple(int(np.clip(v * (.9 + .25 * r.random()), 0, 255)) for v in _CV[c]) + (255,)); W, H = im.size; d = ImageDraw.Draw(im); OU = (204, 166, 88, 255) if c not in (5, 7) else (54, 34, 20, 255)
    nerv = c in (0, 2, 3, 4, 10, 11); fx = (.10, .24, .76, .90) if nerv else (.06, .94)
    for f in fx:
        if nerv: Y = np.arange(H)[:, None]; a = np.exp(-((Y - f * H) / 7.) ** 2); im = mult(im, 1 + .85 * np.exp(-((Y - f * H + 5) / 6.) ** 2) * np.ones((1, W)) - .55 * np.exp(-((Y - f * H - 9) / 6.) ** 2) * np.ones((1, W)))
        d = ImageDraw.Draw(im); [d.line([(0, f * H + o), (W, f * H + o)], fill=OU, width=2) for o in ((-15, 15) if nerv else (0, 7))]
    faixa = c in (4, 10, 3)
    if faixa: d.rectangle([0, H * .28, W, H * .46], fill=(96, 18, 18, 255) if c != 10 else (20, 18, 18, 255)); centro(d, W / 2, H * .37, sub or '·', fonte('LiberationSerif-Bold', 60), OU, W * .8)
    q = Image.new('RGBA', (H, W), (0, 0, 0, 0)); dq = ImageDraw.Draw(q); F = fonte('LiberationSerif-Bold' if r.random() < .6 else 'LiberationSans-Bold', 62); a, b = (.49, .74) if faixa else (.27, .73) if nerv else (.10, .80); centro(dq, H * (a + b) / 2, W / 2, t, F, OU, H * (b - a) * .96); q = q.rotate(-90, expand=True); im.alpha_composite(q)
    if sub and not faixa: centro(ImageDraw.Draw(im), W / 2, H * (.83 if nerv else .875), sub, fonte('LiberationSerif-Italic', 30), OU, W * .9)
    X = (np.arange(W) + .5) / W; im = mult(im, (.62 + .55 * np.sin(X * pi) ** .6)[None] * np.ones((H, 1))); im = mult(im, .82 + .32 * ruido(W, H, 24, 4, k)); Y = np.arange(H) / H; ga = np.clip(1 - np.minimum(Y, 1 - Y) / .03, 0, 1)[:, None] * np.ones((1, W)); return mistura(im, (150, 124, 92), np.clip(ga * .6 * ruido(W, H, 10, 3, k + 7) * 1.6 + np.clip((ruido(W, H, 9, 3, k + 9) - .76) * 5, 0, .6), 0, .7))
for _k in range(32): globals()[f'livro{_k}'] = (lambda k=_k: _livro(k))

# ---------- etiquetas das caixas, chapa e adesivos ----------
def _etiq(k, linhas, cor=(34, 26, 34), papel=(218, 204, 172)):
    im = tela(f'caixa{k}', papel + (255,)); W, H = im.size; d = ImageDraw.Draw(im); [d.line([(30, H * f), (W - 30, H * f)], fill=(150, 150, 170, 255), width=3) for f in np.linspace(.16, .88, 6)]; n = len(linhas)
    for i, l in enumerate(linhas): tam = min(120, (W - 70) / max(1, len(l)) / .79); im = mao(im, l, 40, H * (.5 + (i - (n - 1) / 2) * .28) - tam / 2, tam, cor, max(8, int(tam * .13)), k * 7 + i)
    return velho(im, 60 + k, 1.)
caixa0 = lambda: _etiq(0, ['NATAL', '1985']); caixa1 = lambda: _etiq(1, ['CLARA', 'ROUPAS']); caixa2 = lambda: _etiq(2, ['FITAS', 'NÃO OUVIR'], (128, 18, 18)); caixa3 = lambda: _etiq(3, ['VÁLVULAS', 'RÁDIO']); caixa4 = lambda: _etiq(4, ['FRÁGIL'], (150, 22, 20), (206, 176, 128))
def caixa5(): # chapa do fabricante da caldeira
    im = tela('caixa5', (176, 142, 78, 255)); W, H = im.size; d = ImageDraw.Draw(im); e = (40, 28, 12, 255); d.rectangle([8, 8, W - 8, H - 8], outline=e, width=8); centro(d, W / 2, H * .30, 'FUNDIÇÃO ALVORADA', fonte('LiberationSans-Bold', 110), e, W * .90); centro(d, W / 2, H * .56, 'Nº 1314', fonte('LiberationSans-Bold', 90), e, W * .60); centro(d, W / 2, H * .80, 'PRESSÃO MÁX. 6', fonte('LiberationSans-Bold', 90), e, W * .84); return velho(im, 71, 1.2, (60, 34, 16))
def caixa6(): # adesivo redondo de hotel
    im = tela('caixa6', (196, 178, 140, 255)); W, H = im.size; d = ImageDraw.Draw(im); oval(d, W / 2, H / 2, W * .48, H * .48, fill=(28, 72, 92, 255)); oval(d, W / 2, H / 2, W * .43, H * .43, fill=(222, 190, 116, 255)); d.pieslice([W * .10, H * .34, W * .90, H * 1.14], 180, 360, fill=(34, 86, 84, 255)); oval(d, W * .66, H * .30, 46, 46, fill=(196, 74, 40, 255)); d.polygon([(W * .24, H * .60), (W * .24, H * .36), (W * .38, H * .27), (W * .52, H * .36), (W * .52, H * .60)], fill=(236, 224, 196, 255)); [d.rectangle([W * (.28 + .08 * i), H * (.40 + .09 * j), W * (.32 + .08 * i), H * (.45 + .09 * j)], fill=(28, 72, 92, 255)) for i in range(3) for j in range(2)]; d.rectangle([W * .06, H * .62, W * .94, H * .78], fill=(150, 34, 26, 255)); centro(d, W / 2, H * .70, 'HOTEL MIRAMAR', fonte('LiberationSans-Bold', 66), (238, 226, 198, 255), W * .82); return velho(im, 72, 1.)
def caixa7(): # etiqueta de trem
    im = tela('caixa7', (206, 190, 150, 255)); W, H = im.size; d = ImageDraw.Draw(im); e = (120, 24, 20, 255); d.rectangle([16, 16, W - 16, H - 16], outline=e, width=10); centro(d, W / 2, H * .18, 'E. F. SERRA ALTA', fonte('LiberationSans-Bold', 60), e, W * .84); d.line([(30, H * .28), (W - 30, H * .28)], fill=e, width=5); centro(d, W / 2, H * .42, 'BAGAGEM', fonte('LiberationSans-Bold', 96), (30, 26, 24, 255), W * .84); centro(d, W / 2, H * .62, 'Nº 0417', fonte('LiberationMono-Bold', 84), (30, 26, 24, 255), W * .84); im = mao(im, 'MOURA', 120, H * .74, 74, (30, 34, 70), 9, 3); return velho(im, 73, 1.1)
def bau(): # plaqueta de latao com o nome
    im = tela('bau', (170, 134, 70, 255)); W, H = im.size; d = ImageDraw.Draw(im); e = (38, 26, 12, 255); d.rounded_rectangle([14, 14, W - 14, H - 14], 26, outline=e, width=7); centro(d, W / 2, H * .43, 'A. MOURA', fonte('LiberationSerif-Bold', 190), e, W * .86); centro(d, W / 2, H * .76, 'RUA DAS ACÁCIAS', fonte('LiberationSans-Bold', 70), e, W * .76); [oval(d, x, y, 16, 16, fill=(120, 90, 44, 255), outline=e, width=4) for x in (44, W - 44) for y in (44, H - 44)]; return velho(im, 74, 1.1, (52, 32, 14))

def tudo():
    for n in REG:
        f = globals().get(n)
        if f: cola(n, f())
        else: print('sem pintura:', n)
    os.makedirs(os.path.join(RAIZ, 'assets/moveis'), exist_ok=True); FOLHA.save(os.path.join(RAIZ, 'assets/moveis/folha1_2k.webp'), quality=86, method=6); FOLHA.resize((1024, 1024), Image.LANCZOS).save(os.path.join(RAIZ, 'assets/moveis/folha1_1k.webp'), quality=86, method=6)
    print({k: os.path.getsize(os.path.join(RAIZ, f'assets/moveis/folha1_{k}.webp')) // 1024 for k in ('1k', '2k')}, 'KB')
if __name__ == '__main__': tudo()
