# pinta5.py — quinta folha: o que tem dentro das gavetas (cartas, fotos, baralho, caixas) e os desenhos dos objetos que enchem a casa
# (lousa, biombo, mapas, calendario, tabuleiros, tapecaria, rotulos).   python3 tools/moveis/pinta5.py <pasta de saida> [telas]
#   com 'telas' pinta antes os 3 quadros do cavalete (precisa das fotos do jogo em <pasta>/telas/{0,1,2}.jpg)   (todas as marcas sao inventadas)
import os, sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
import pinta as P
from pinta import fonte as _fonte, ruido, mult, mistura, mao, velho, oval, centro, folhagem
from folha import REG5
S = 2; T = 2048; pi = math.pi; FOLHA = Image.new('RGB', (T, T), (120, 112, 100)); _F = {}; SAI = sys.argv[1] if len(sys.argv) > 1 else '.'
def fonte(n, t):
    k = (n, int(t))
    if k not in _F: _F[k] = _fonte(*k)
    return _F[k]
SE, SEB, SEI, SB, CI = 'LiberationSerif-Regular', 'LiberationSerif-Bold.ttf', 'LiberationSerif-Italic', 'FreeSansBold.ttf', 'Caladea-BoldItalic'
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)); c4 = lambda h, a=255: (rgb(h) if isinstance(h, str) else tuple(int(v) for v in h)[:3]) + (a,)
def tam(n): x0, y0, x1, y1 = REG5[n]; return (x1 - x0) * S, (y1 - y0) * S
def tela(n, cor='#808080'): return Image.new('RGBA', tam(n), c4(cor))
def cola(n, im): x0, y0, x1, y1 = REG5[n]; FOLHA.paste(im.convert('RGB').resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
def cursiva(d, x, y, w, t, cor, r, lw=2): # uma linha de letra corrida (nao da para ler, mas parece carta)
    X = x
    while X < x + w - t * 1.2:
        n = int(r.integers(2, 9)); pts = []; q = X
        for k in range(n):
            tipo = r.random(); h = t * (.42 if tipo < .62 else .95 if tipo < .86 else .42); b = 0 if tipo < .86 else t * .45; l = t * (.30 + .12 * r.random())
            for u in np.linspace(0, 1, 7): a = u * 2 * pi; pts.append((q + l * u + .10 * t * math.sin(a) + .22 * (h * (.5 - .5 * math.cos(a))), y - h * (.5 - .5 * math.cos(a)) + b * max(0, math.sin(a * 1.0 + pi)) + r.normal(0, t * .012)))
            q += l
            if q > x + w: break
        d.line(pts, fill=cor, width=lw, joint='curve')
        if r.random() < .3: u = X + (q - X) * r.random(); d.line([(u, y - t * .75), (u + t * .16, y - t * .82)], fill=cor, width=lw)
        X = q + t * (.45 + .2 * r.random())
def selo(im, x, y, w, h, cor, k): # selo com serrilha, carimbado
    d = ImageDraw.Draw(im); d.rectangle([x, y, x + w, y + h], fill=c4('#e6dcc0'))
    for i in range(int(w / 7) + 1): oval(d, x + i * 7, y, 2, 2, fill=c4('#a8946c')); oval(d, x + i * 7, y + h, 2, 2, fill=c4('#a8946c'))
    for i in range(int(h / 7) + 1): oval(d, x, y + i * 7, 2, 2, fill=c4('#a8946c')); oval(d, x + w, y + i * 7, 2, 2, fill=c4('#a8946c'))
    d.rectangle([x + 6, y + 6, x + w - 6, y + h - 6], fill=c4(cor)); oval(d, x + w * .5, y + h * .42, w * .20, h * .20, fill=c4('#e6dcc0')); d.polygon([(x + w * .2, y + h * .86), (x + w * .5, y + h * .55), (x + w * .8, y + h * .86)], fill=c4('#e6dcc0')); centro(d, x + w / 2, y + h * .90, ['Cr$ 12', 'Cr$ 40', 'Cz$ 2'][k % 3], fonte(SEB, 15), c4('#f0e8d0'))
def carimbo(im, x, y, r, cid, data): # carimbo do correio
    ca = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ca); K = (30, 28, 44, 190)
    for q in (r, r * .72): oval(d, x, y, q, q, outline=K, width=3)
    centro(d, x, y - r * .22, cid, fonte(SB, int(r * .26)), K, r * 1.3); centro(d, x, y + r * .14, data, fonte(SB, int(r * .30)), K, r * 1.3)
    for i in range(5): d.line([(x + r + u, y - r * .5 + i * r * .25 + 5 * math.sin(u / 14)) for u in range(0, int(r * 2.2), 6)], fill=K, width=3)
    a = np.asarray(ca, float); a[..., 3] *= np.clip(.35 + 1.1 * ruido(*im.size, 9, 2, 5), 0, 1); im.alpha_composite(Image.fromarray(a.astype(np.uint8), 'RGBA'))
def dobra(im, xs=(), ys=()): # vincos de papel dobrado
    W, H = im.size; y, x = np.mgrid[0:H, 0:W]; m = np.ones((H, W))
    for v in xs: m = m * (1 - .20 * np.exp(-((x - v * W) / 2.5) ** 2)) * (1 + .05 * np.exp(-((x - v * W - 5) / 4) ** 2))
    for v in ys: m = m * (1 - .20 * np.exp(-((y - v * H) / 2.5) ** 2)) * (1 + .05 * np.exp(-((y - v * H - 5) / 4) ** 2))
    return mult(im, m)

# ---------- cartas ----------
def cartas():
    r = np.random.default_rng(3); TI = c4('#23263e')
    im = tela('env0', '#d8c49a'); W, H = im.size; d = ImageDraw.Draw(im); [cursiva(d, W * .30, H * (.50 + .15 * k), W * (.52 - .10 * k), 30, TI, r, 3) for k in range(3)]; selo(im, W - 96, 22, 74, 88, '#8a3a32', 0); carimbo(im, W - 170, 74, 44, 'SERRA ALTA', '02 OUT 87'); cola('env0', velho(im, 1, .9))
    im = tela('env1', '#cdb78c'); d = ImageDraw.Draw(im) # verso com lacre de cera
    for p in ([(0, 0), (W / 2, H * .60), (W, 0)], [(0, H), (W * .40, H * .48)], [(W, H), (W * .60, H * .48)]): d.line(p, fill=c4('#8e7648'), width=4); d.line([(a, b + 4) for a, b in p], fill=c4('#e4d4ae'), width=2)
    for k in range(26): a = k / 26 * 2 * pi; e = 30 + 5 * math.sin(k * 2.3); oval(d, W / 2 + math.cos(a) * e * .55, H * .56 + math.sin(a) * e * .55, 15, 15, fill=c4('#6e1414'))
    oval(d, W / 2, H * .56, 24, 24, fill=c4('#8a1c1a')); oval(d, W / 2, H * .56, 20, 20, outline=c4('#5a0e0e'), width=3); centro(d, W / 2, H * .56, 'M', fonte(SEB, 32), c4('#4a0a0a')); oval(d, W / 2 - 9, H * .56 - 13, 6, 3, fill=c4('#c25a50')); cola('env1', velho(im, 2, .9))
    im = tela('env2', '#e2dccb'); d = ImageDraw.Draw(im) # correio aereo
    for k in range(-2, 40):
        for y in (0, H - 14): d.polygon([(k * 40, y), (k * 40 + 20, y), (k * 40 + 8, y + 14), (k * 40 - 12, y + 14)], fill=c4('#a03a34' if k % 2 else '#3a4f80'))
    centro(d, 90, 46, 'VIA AÉREA', fonte(SB, 24), c4('#3a4f80')); [cursiva(d, W * .24, H * (.52 + .15 * k), W * (.50 - .08 * k), 28, c4('#1c1c28'), r, 3) for k in range(3)]; selo(im, W - 92, 26, 66, 78, '#3c6a5c', 1); selo(im, W - 166, 26, 66, 78, '#a87a34', 2); carimbo(im, W - 190, 84, 42, 'KESTREL', '14 AGO 87'); cola('env2', velho(im, 3, .8))
    for k in range(2):
        n = f'carta{k}'; im = tela(n, ['#ded0a8', '#d9d2bd'][k]); W, H = im.size; d = ImageDraw.Draw(im)
        if k: [d.line([(0, y), (W, y)], fill=c4('#9aa6b4'), width=1) for y in range(54, H, 24)]; d.line([(38, 0), (38, H)], fill=c4('#c07a72'), width=2)
        y = 40
        while y < H - 60: fim = r.random() < .18; cursiva(d, 48 if k else 26, y, (W - (74 if k else 52)) * (.45 if fim else 1), 20, TI if not k else c4('#2a2420'), r, 2); y += 24 if k else 26
        if k: im = mao(im, 'ELE ESCUTA', 70, H - 118, 40, (110, 14, 12), 7, 4); im = dobra(im, (), (.5,))
        else: cursiva(d, W * .5, H - 26, W * .4, 30, TI, r, 3); im = dobra(im, (), (.34, .67))
        cola(n, velho(im, 6 + k, 1.))
# ---------- fotos ----------
def sepia(im, k=1.): a = np.asarray(im.convert('L'), float) / 255; a = np.clip((a - np.percentile(a, 2)) / (np.percentile(a, 98.5) - np.percentile(a, 2)), 0, 1) ** .82; return Image.fromarray((np.stack([26 + a * 206, 18 + a * 184, 12 + a * 142], -1)).astype(np.uint8)).convert('RGBA')
def fotos():
    Q = Image.open(os.path.join(P.RAIZ, 'assets/moveis/quadros2_2k.webp')).convert('RGB'); a, b = 2048 / 5, 512; r = np.random.default_rng(9)
    for k, q in enumerate((18, 10, 0, 4, 'c1')):
        n = f'foto{k}'; im = tela(n, '#d8cbaa'); W, H = im.size; m = 13; w, h = W - 2 * m, H - 2 * m - (22 if k < 4 else 0)
        f = Image.open(os.path.join(P.RAIZ, 'assets/telas/c1.webp')).convert('RGB').crop((420, 60, 1180, 860)) if q == 'c1' else Q.crop((int(q % 5 * a) + 12, int(q // 5 * b) + 26, int(q % 5 * a + a) - 12, int(q // 5 * b + b) - 40))
        e = max(w / f.width, h / f.height); f = f.resize((int(f.width * e) + 1, int(f.height * e) + 1), Image.LANCZOS); x, y = (f.width - w) // 2, (f.height - h) // 3; im.paste(sepia(f.crop((x, y, x + w, y + h))), (m, m)); d = ImageDraw.Draw(im)
        if k < 4: cursiva(d, 40, H - 14, W * .6, 15, c4('#2a2438'), r, 2)
        if k == 1: # rosto riscado
            for i in range(26): x0, y0 = W * .30 + r.normal(0, 9), H * .27 + r.normal(0, 12); d.line([(x0 - 26 * r.random(), y0 - 12 + 24 * r.random()), (x0 + 26 * r.random(), y0 - 12 + 24 * r.random())], fill=c4('#e2d6b8'), width=2)
        im = mistura(im, (226, 214, 184), np.clip((ruido(W, H, 40, 3, 20 + k) - .66) * 4, 0, .5)); cola(n, dobra(velho(im, 30 + k, .7), (.62,) if k == 2 else (), (.4,) if k == 4 else ()))
def postais():
    im = tela('postal0', '#9ab0b4'); W, H = im.size; d = ImageDraw.Draw(im); P.np.random.seed(1) # serra ao entardecer
    for y in range(H): t = y / H; d.line([(0, y), (W, y)], fill=tuple(int(u * (1 - t) + v * t) for u, v in zip((116, 146, 158), (222, 176, 120))) + (255,))
    for q, c, b in ((.52, '#6e7f80', 30), (.64, '#4c5f58', 26), (.80, '#33443a', 20)): d.polygon([(0, H)] + [(x, H * q - b * (math.sin(x / 47 + q * 9) + .6 * math.sin(x / 19 + q * 5))) for x in range(0, W + 8, 8)] + [(W, H)], fill=c4(c))
    d.rectangle([W * .70, H * .30, W * .715, H * .62], fill=c4('#2a2624')); d.rectangle([W * .675, H * .24, W * .74, H * .31], fill=c4('#3a302a')); d.text((16, H - 48), 'Lembrança da Serra', c4('#f4e6c4'), fonte(CI, 30)); cola('postal0', velho(im, 40, .7))
    im = tela('postal1', '#d6c8a2'); d = ImageDraw.Draw(im); r = np.random.default_rng(5); d.line([(W / 2, 20), (W / 2, H - 20)], fill=c4('#7a6c50'), width=2); [cursiva(d, 18, 44 + 28 * k, W * .42, 18, c4('#23263e'), r, 2) for k in range(5)]; [d.line([(W * .56, H * (.5 + .14 * k)), (W * .94, H * (.5 + .14 * k))], fill=c4('#7a6c50'), width=2) for k in range(3)]; [cursiva(d, W * .57, H * (.48 + .14 * k), W * .3, 18, c4('#23263e'), r, 2) for k in range(3)]; selo(im, W - 70, 14, 54, 62, '#7a4a6a', 0); cola('postal1', velho(im, 41, .8))
def cartoes(): # baralho: dois versos e seis cartas
    N = [None, None, ('A', 0), ('K', 1), ('Q', 2), ('J', 3), ('7', 2), ('2', 1)]
    def naipe(d, k, x, y, t): # 0 espadas 1 copas 2 paus 3 ouros
        c = c4('#1a1618') if k in (0, 2) else c4('#9c1f1c')
        if k == 3: d.polygon([(x, y - t), (x + t * .72, y), (x, y + t), (x - t * .72, y)], fill=c)
        elif k == 1: [oval(d, x + s * t * .42, y - t * .32, t * .47, t * .47, fill=c) for s in (-1, 1)]; d.polygon([(x - t * .86, y - t * .14), (x + t * .86, y - t * .14), (x, y + t)], fill=c)
        elif k == 0: [oval(d, x + s * t * .42, y + t * .30, t * .46, t * .46, fill=c) for s in (-1, 1)]; d.polygon([(x - t * .85, y + t * .15), (x + t * .85, y + t * .15), (x, y - t)], fill=c); d.polygon([(x, y), (x - t * .30, y + t), (x + t * .30, y + t)], fill=c)
        else: [oval(d, x + a * t, y + b * t, t * .43, t * .43, fill=c) for a, b in ((0, -.48), (-.48, .20), (.48, .20))]; d.polygon([(x, y - t * .1), (x - t * .28, y + t), (x + t * .28, y + t)], fill=c)
    for k in range(8):
        n = f'nipe{k}'; im = tela(n, '#e4dcc6'); W, H = im.size; d = ImageDraw.Draw(im)
        if k < 2:
            c = c4(['#7a1c1e', '#243a62'][k]); d.rectangle([12, 12, W - 12, H - 12], fill=c)
            for i in range(-20, 40): d.line([(i * 13, 12), (i * 13 + H, H - 12)], fill=c4('#d8c8a2'), width=2); d.line([(i * 13 + H, 12), (i * 13, H - 12)], fill=c4('#d8c8a2'), width=2)
            d.rectangle([0, 0, W, 11], fill=c4('#e4dcc6')); d.rectangle([0, H - 12, W, H], fill=c4('#e4dcc6')); d.rectangle([0, 0, 11, H], fill=c4('#e4dcc6')); d.rectangle([W - 12, 0, W, H], fill=c4('#e4dcc6')); oval(d, W / 2, H / 2, 34, 34, fill=c, outline=c4('#d8c8a2'), width=4); centro(d, W / 2, H / 2, 'M', fonte(SEB, 40), c4('#d8c8a2'))
        else:
            v, q = N[k]; c = c4('#1a1618') if q in (0, 2) else c4('#9c1f1c'); d.text((12, 6), v, c, fonte(SEB, 40)); naipe(d, q, 25, 66, 13)
            r_ = im.rotate(180); im.alpha_composite(Image.composite(r_, Image.new('RGBA', im.size, (0, 0, 0, 0)), Image.fromarray((np.abs(np.asarray(r_.convert('L'), float) - 220) > 26).astype(np.uint8) * 255))); d = ImageDraw.Draw(im)
            if v == 'A': naipe(d, q, W / 2, H / 2, 40)
            elif v in '72': [naipe(d, q, W * a, H * b, 15) for a, b in ([(.35, .24), (.65, .24), (.35, .5), (.65, .5), (.35, .76), (.65, .76), (.5, .37)] if v == '7' else [(.5, .26), (.5, .74)])]
            else: # figura: rosto sem olhos
                d.rectangle([44, 30, W - 44, H - 30], outline=c4('#5a4a34'), width=3, fill=c4('#d6b866')); d.polygon([(46, H - 32), (60, H * .56), (W - 60, H * .56), (W - 46, H - 32)], fill=c4('#8a2420' if q % 2 else '#28345a')); oval(d, W / 2, H * .42, 21, 27, fill=c4('#e2c6a0')); d.polygon([(W / 2 - 25, H * .32), (W / 2 - 25, H * .22), (W / 2 - 10, H * .28), (W / 2, H * .19), (W / 2 + 10, H * .28), (W / 2 + 25, H * .22), (W / 2 + 25, H * .32)], fill=c4('#7a5a1c')); [d.rectangle([W / 2 + s * 9 - 6, H * .40, W / 2 + s * 9 + 6, H * .43], fill=c4('#1a1210')) for s in (-1, 1)]; d.line([(W / 2 - 7, H * .47), (W / 2 + 7, H * .47)], fill=c4('#5a1a16'), width=3); naipe(d, q, W / 2, H * .72, 13)
        cola(n, velho(im, 50 + k, .45))
# ---------- objetos pequenos ----------
def miudos():
    im = tela('regua', '#c79a4e'); W, H = im.size; d = ImageDraw.Draw(im); im = mult(im, .85 + .3 * ruido(W, H, 9, 3, 1)); d = ImageDraw.Draw(im)
    for k in range(0, 301): x = 10 + k * (W - 20) / 300; d.line([(x, 0), (x, 26 if k % 10 == 0 else 19 if k % 5 == 0 else 12)], fill=c4('#231a10'), width=1)
    [centro(d, 10 + k * (W - 20) / 30, 40, str(k), fonte(SB, 17), c4('#231a10')) for k in range(1, 30)]; cola('regua', velho(im, 1, .5))
    im = tela('metro', '#dcc05a'); W, H = im.size; d = ImageDraw.Draw(im)
    for k in range(0, 241): x = k * W / 240; d.line([(x, 0), (x, 24 if k % 10 == 0 else 12)], fill=c4('#1c1810'), width=2 if k % 10 == 0 else 1)
    [centro(d, k * W / 24 + 14, 34, str(k + 1), fonte(SB, 20), c4('#8a1c14' if k % 5 == 4 else '#1c1810')) for k in range(24)]; cola('metro', im)
    im = tela('lapiscx', '#b8372c'); W, H = im.size; d = ImageDraw.Draw(im); CO = ['#d8b22e', '#3c7a4a', '#2e5c9a', '#7a3a80', '#d87a2c', '#e6dcc4', '#5a3420', '#262226']
    for k in range(12): x = 30 + k * 23; d.rectangle([x, 92, x + 19, H - 14], fill=c4(CO[k % 8])); d.polygon([(x, 92), (x + 19, 92), (x + 9.5, 62)], fill=c4('#d8b47c')); d.polygon([(x + 6, 73), (x + 13, 73), (x + 9.5, 62)], fill=c4(CO[k % 8]))
    centro(d, W / 2, 30, 'LÁPIS DE COR', fonte(SB, 40), c4('#f2e4bc'), W - 30); d.rectangle([4, 4, W - 5, H - 5], outline=c4('#f2e4bc'), width=3); cola('lapiscx', velho(im, 2, .7))
    im = tela('fosforo', '#c8a03c'); W, H = im.size; d = ImageDraw.Draw(im); d.rectangle([6, 6, W - 7, H - 7], outline=c4('#7a1c14'), width=5); oval(d, W * .28, H * .52, 34, 40, fill=c4('#7a1c14')); d.polygon([(W * .28 - 14, H * .72), (W * .28 - 18, H * .50), (W * .28, H * .22), (W * .28 + 18, H * .50), (W * .28 + 14, H * .72)], fill=c4('#e8b43a')); centro(d, W * .69, H * .34, 'FÓSFOROS', fonte(SB, 18), c4('#2a1a10'), W * .46); centro(d, W * .69, H * .62, 'CUCA', fonte(SB, 30), c4('#7a1c14')); cola('fosforo', velho(im, 3, .7))
    im = tela('charuto', '#6a3c1c'); W, H = im.size; im = mult(im, .75 + .5 * ruido(W, H, 6, 3, 4)); d = ImageDraw.Draw(im); oval(d, W / 2, H / 2, W * .40, H * .36, fill=c4('#d8bc78'), outline=c4('#7a1c14'), width=8); oval(d, W / 2, H / 2, W * .36, H * .31, outline=c4('#7a5a1c'), width=3); centro(d, W / 2, H * .37, 'CHARUTOS', fonte(SEB, 26), c4('#4a1a10')); centro(d, W / 2, H * .52, 'Dom Lauro', fonte(CI, 50), c4('#7a1c14'), W * .62); centro(d, W / 2, H * .67, 'FEITOS À MÃO · 25', fonte(SEB, 18), c4('#4a1a10')); [folhagem(d, x, y, a, 20, c4('#b08a3c'), 3) for x, y, a in ((30, 34, .7), (W - 30, 34, 2.4), (30, H - 34, -.7), (W - 30, H - 34, -2.4))]; cola('charuto', velho(im, 5, .6))
    im = tela('sabon', '#c9d2c4'); W, H = im.size; d = ImageDraw.Draw(im); d.rectangle([5, 5, W - 6, H - 6], outline=c4('#4a6a5a'), width=4); centro(d, W / 2, H * .30, 'SABONETE', fonte(SEB, 22), c4('#4a6a5a')); centro(d, W / 2, H * .60, 'Alva', fonte(CI, 56), c4('#8a3a50')); cola('sabon', velho(im, 6, .6))
    im = tela('talco', '#c8a8a4'); W, H = im.size; d = ImageDraw.Draw(im); [d.line([(x, 0), (x, H)], fill=c4('#d8c0b8'), width=6) for x in range(0, W, 24)]; oval(d, W / 2, H / 2, 128, 74, fill=c4('#e6dcc8'), outline=c4('#8a5a50'), width=4); centro(d, W / 2, H * .36, 'TALCO', fonte(SEB, 30), c4('#6a3a38')); centro(d, W / 2, H * .62, 'Violeta', fonte(CI, 54), c4('#5a4478')); cola('talco', velho(im, 7, .6))
    im = tela('caderneta', '#2e2420'); W, H = im.size; im = mult(im, .7 + .6 * ruido(W, H, 5, 3, 8)); d = ImageDraw.Draw(im); d.rectangle([14, 14, W - 15, H - 15], outline=c4('#9a7a34'), width=3); [folhagem(d, x, y, a, 18, c4('#9a7a34'), 2) for x, y, a in ((32, 34, .7), (W - 32, 34, 2.4), (32, H - 34, -.7), (W - 32, H - 34, -2.4))]; centro(d, W / 2, H * .36, 'Diário', fonte(CI, 48), c4('#b08c3e')); centro(d, W / 2, H * .56, 'H. Moura', fonte(SEI, 30), c4('#b08c3e')); cola('caderneta', im)
    im = tela('relogioB', '#b08a3e'); W, H = im.size; d = ImageDraw.Draw(im); oval(d, W / 2, H / 2, W * .47, H * .47, fill=c4('#e8dfc6')); F = fonte(SEB, 22)
    for k in range(12): a = k / 12 * 2 * pi; centro(d, W / 2 + math.sin(a) * W * .355, H / 2 - math.cos(a) * W * .355, 'XII I II III IV V VI VII VIII IX X XI'.split()[k], F, c4('#1c1612'))
    for k in range(60): a = k / 60 * 2 * pi; d.line([(W / 2 + math.sin(a) * W * .44, H / 2 - math.cos(a) * W * .44), (W / 2 + math.sin(a) * W * .46, H / 2 - math.cos(a) * W * .46)], fill=c4('#1c1612'), width=2)
    for a, l, e in ((3.25 / 12 * 2 * pi, .20, 7), (3 / 12 * 2 * pi + .24, .32, 5)): d.line([(W / 2, H / 2), (W / 2 + math.sin(a) * W * l, H / 2 - math.cos(a) * W * l)], fill=c4('#14102a'), width=e)
    d.line([(W * .56, H * .10), (W * .47, H * .38), (W * .60, H * .60), (W * .52, H * .92)], fill=c4('#8a8068'), width=2); cola('relogioB', im)
    im = tela('disco', '#17151a'); W, H = im.size; d = ImageDraw.Draw(im); oval(d, W / 2, H / 2, W * .48, W * .48, fill=c4('#26242a')) # disco do telefone
    for k in range(10): a = 2.62 - k * .46; x, y = W / 2 + math.cos(a) * W * .345, H / 2 - math.sin(a) * W * .345; oval(d, x, y, 24, 24, fill=c4('#d8d0ba')); centro(d, x, y, str((k + 1) % 10), fonte(SB, 27), c4('#1c1816'))
    oval(d, W / 2, H / 2, 50, 50, fill=c4('#cabb94'), outline=c4('#5a5040'), width=3); centro(d, W / 2, H / 2 - 12, 'SERRA ALTA', fonte(SB, 12), c4('#2a2420')); centro(d, W / 2, H / 2 + 10, '3-1087', fonte(SB, 22), c4('#8a1c14')); cola('disco', im)
    im = tela('balanca', '#d8d2be'); W, H = im.size; d = ImageDraw.Draw(im); oval(d, W / 2, H / 2, W * .48, W * .48, fill=c4('#e6e0cc'), outline=c4('#3a3630'), width=6)
    for k in range(50): a = k / 50 * 2 * pi; l = .40 if k % 5 == 0 else .43; d.line([(W / 2 + math.sin(a) * W * l, H / 2 - math.cos(a) * W * l), (W / 2 + math.sin(a) * W * .46, H / 2 - math.cos(a) * W * .46)], fill=c4('#1c1816'), width=3 if k % 5 == 0 else 2)
    [centro(d, W / 2 + math.sin(k / 10 * 2 * pi) * W * .33, H / 2 - math.cos(k / 10 * 2 * pi) * W * .33, str(k), fonte(SB, 26), c4('#1c1816')) for k in range(10)]; centro(d, W / 2, H * .64, 'kg', fonte(SEI, 24), c4('#1c1816')); d.line([(W / 2 - 14, H / 2 + 26), (W / 2 + 46, H / 2 - 84)], fill=c4('#9a1c14'), width=6); oval(d, W / 2, H / 2, 11, 11, fill=c4('#2a2622')); cola('balanca', velho(im, 9, .6))
# ---------- panos e materiais ----------
def panos():
    def tra(n, cor, f=.16, sem=0): im = tela(n, cor); W, H = im.size; y, x = np.mgrid[0:H, 0:W]; t = 1 - f * .5 + f * .5 * (np.sin(x * pi / 2) * np.sin(y * pi / 2 + (x // 2 % 2) * pi)) + .22 * (ruido(W, H, 60, 4, sem) - .5); return im, t
    im, t = tra('veludo', '#521820', .1, 1); W, H = im.size; cola('veludo', mult(im, t * (.72 + .5 * ruido(W, H, 26, 3, 2))))
    im, t = tra('pano0', '#cfc4a6', .14, 3); d = ImageDraw.Draw(im); [d.rectangle([x, 0, x + (9 if k % 3 == 0 else 4), H], fill=c4('#55688c')) for k, x in enumerate(range(8, W, 21))]; cola('pano0', velho(mult(im, t), 3, .35))
    im, t = tra('pano1', '#cabfa2', .14, 4); d = ImageDraw.Draw(im); r = np.random.default_rng(4)
    for k in range(30): # florzinhas (repetem sem emenda)
        x, y = r.random() * W, r.random() * H; c = ['#a04a50', '#6a4a7a', '#b07a3a', '#4a6a8a'][k % 4]
        for ox in (-W, 0, W):
            for oy in (-H, 0, H):
                X, Y = x + ox, y + oy
                if -20 < X < W + 20 and -20 < Y < H + 20: [oval(d, X + math.cos(a) * 6, Y + math.sin(a) * 6, 5, 5, fill=c4(c)) for a in np.linspace(0, 2 * pi, 6)[:-1]]; oval(d, X, Y, 3, 3, fill=c4('#d8b45a')); d.line([(X + 8, Y + 8), (X + 16, Y + 17)], fill=c4('#5a704a'), width=3)
    cola('pano1', mult(im, t))
    im, t = tra('pano2', '#d2c6aa', .14, 5); ca = Image.new('RGBA', im.size, (0, 0, 0, 0)); [ImageDraw.Draw(ca).rectangle([x, 0, x + 31, H], fill=c4('#9a2c28', 120)) for x in range(0, W, 64)]; im.alpha_composite(ca); im.alpha_composite(ca.rotate(90)); cola('pano2', mult(im, t))
    im, t = tra('pano3', '#4c5a48', .2, 6); d = ImageDraw.Draw(im); [d.line([(x, 0), (x, H)], fill=c4('#6a3c34'), width=4) for x in range(20, W, 64)]; [d.line([(0, y), (W, y)], fill=c4('#6a3c34'), width=4) for y in range(20, H, 64)]; [d.line([(x, 0), (x, H)], fill=c4('#a89a6a'), width=2) for x in range(52, W, 64)]; [d.line([(0, y), (W, y)], fill=c4('#a89a6a'), width=2) for y in range(52, H, 64)]; cola('pano3', mult(im, t))
    im = tela('patch', '#8a7a6a'); W, H = im.size; r = np.random.default_rng(12); CO = ['#7a3230', '#3f5470', '#b89a5c', '#5a6a4a', '#8a6a80', '#c0a888', '#4a3a4a', '#a0643a']; n = 8; c = W / n; d = ImageDraw.Draw(im) # colcha de retalhos
    for j in range(n):
        for i in range(n):
            a, b = CO[(i * 3 + j * 5) % 8], CO[(i * 5 + j * 3 + 4) % 8]; x, y = i * c, j * c; d.rectangle([x, y, x + c, y + c], fill=c4(a))
            if (i + j) % 2: d.polygon([(x, y), (x + c, y), (x, y + c)], fill=c4(b))
            else: d.polygon([(x + c / 2, y), (x + c, y + c / 2), (x + c / 2, y + c), (x, y + c / 2)], fill=c4(b))
            for u in range(0, int(c), 12):
                for q in ((x + u, y + 5, x + u + 6, y + 5), (x + 5, y + u, x + 5, y + u + 6)): d.line(q, fill=c4('#d8ccb0'), width=2)
    y, x = np.mgrid[0:H, 0:W]; cola('patch', velho(mult(im, (.88 + .12 * np.abs(np.sin(x / c * pi) * np.sin(y / c * pi)) ** .3) * (.94 + .06 * np.sin(x * pi / 2) * np.sin(y * pi / 2))), 12, .4))
    im = tela('vime', '#8a6434'); W, H = im.size; y, x = np.mgrid[0:H, 0:W].astype(float); p = W / 8; q = H / 16; i, j = np.floor(x / p), np.floor(y / q); u, v = x / p - i, y / q - j; ton = np.random.default_rng(2).random((16, 8)) * .25 + .85; a = np.where((i + j) % 2 == 0, np.sin(pi * u) ** .5, .45 + .1 * np.cos(2 * pi * u)) * np.sin(pi * v) ** .45; cola('vime', mult(im, (.30 + 1.05 * a) * ton[j.astype(int) % 16, i.astype(int) % 8]))
    im, t = tra('damasco', '#5a2024', .1, 8); W, H = im.size; ca = Image.new('L', im.size, 0); d = ImageDraw.Draw(ca) # tecido de sofa com arabescos
    for ox, oy in ((0, 0), (W / 2, H / 2)):
        for a in (-W, 0, W):
            for b in (-H, 0, H):
                X, Y = W / 4 + ox + a, H / 4 + oy + b
                for k in range(9): an = -pi / 2 + (k - 4) * .40; l = 104 - abs(k - 4) * 13; d.polygon([(X, Y + 44), (X + math.cos(an) * l * .6 - math.sin(an) * 13, Y + 44 + math.sin(an) * l * .6 + math.cos(an) * 13), (X + math.cos(an) * l, Y + 44 + math.sin(an) * l), (X + math.cos(an) * l * .6 + math.sin(an) * 13, Y + 44 + math.sin(an) * l * .6 - math.cos(an) * 13)], fill=255)
                for s in (-1, 1): d.arc([X + s * 44 - 30, Y + 34, X + s * 44 + 30, Y + 92], 0, 300, fill=255, width=7); d.line([(X + s * (10 + 74 * math.sin(u * pi)), Y - 92 + 184 * u) for u in np.linspace(0, 1, 30)], fill=255, width=5)
                oval(d, X, Y + 58, 9, 14, fill=255)
    cola('damasco', mistura(mult(im, t), (150, 104, 60), np.asarray(ca.filter(ImageFilter.GaussianBlur(1)), float) / 255 * .55 * t))
    im, t = tra('feltro', '#1f5a3a', .12, 9); W, H = im.size; r = np.random.default_rng(3); im = mult(im, t * (.80 + .35 * ruido(W, H, 90, 4, 9))); im = mistura(im, (96, 92, 70), np.clip((ruido(W, H, 70, 4, 31) - .62) * 3, 0, .4)); cola('feltro', im)
    im = tela('trama', '#7a5a4a'); W, H = im.size; d = ImageDraw.Draw(im); CO = ['#7a2c28', '#2c3a54', '#c0a468', '#4a5a40', '#2a2222', '#a8683a']; y = 0; k = 0 # pano do tear
    while y < H:
        a = [18, 34, 10, 26, 14, 40][k % 6]; d.rectangle([0, y, W, y + a], fill=c4(CO[k % 6]))
        if a > 24: [d.polygon([(x, y + a), (x + 16, y + 3), (x + 32, y + a)], fill=c4(CO[(k + 2) % 6])) for x in range(0, W, 32)]
        y += a; k += 1
    y, x = np.mgrid[0:H, 0:W]; cola('trama', mult(im, .82 + .20 * np.sin(x * pi / 3) * np.sin(y * pi / 3)))
    im = tela('costas', '#7a6248'); W, H = im.size; cola('costas', mult(im, .8 + .35 * ruido(W, H, 8, 4, 77))) # verso de tela e papelao
    im = tela('latao5', '#a8823c'); W, H = im.size; im = mult(im, .72 + .5 * ruido(W, H, 40, 4, 78)); cola('latao5', mistura(im, (52, 58, 40), np.clip((ruido(W, H, 30, 4, 79) - .58) * 3, 0, .6))); cola('preto5', tela('preto5', '#141214')); cola('branco5', tela('branco5', '#d8d2c2'))
# ---------- jogos e papeis grandes ----------
def jogos():
    im = tela('bolas', '#d8ccae'); W, H = im.size; c = H / 2; d = ImageDraw.Draw(im); CO = ['#e6dfc8', '#d8a828', '#2a4a8a', '#a82a22', '#5a3472', '#d06a24', '#2c6a40', '#6a241e', '#1a181a'] # 8 x 2: cada bola em 128 x 128
    for k in range(16):
        x, y = k % 8 * c, k // 8 * c; q = k if k < 9 else k - 8; d.rectangle([x, y, x + c, y + c], fill=c4(CO[q] if k < 9 else '#e6dfc8'))
        if k > 8: d.rectangle([x, y + c * .28, x + c, y + c * .72], fill=c4(CO[q]))
        if k: [(oval(d, x + c * u, y + c * .5, 17, 25, fill=c4('#e6dfc8')), centro(d, x + c * u, y + c * .5, str(k), fonte(SB, 25), c4('#1a181a'))) for u in (.25, .75)]
    cola('bolas', im)
    im = tela('dama', '#4a2a16'); W, H = im.size; im = mult(im, .8 + .4 * ruido(W, H, 8, 3, 3)); m = 36; c = (W - 2 * m) / 8; r = np.random.default_rng(4); d = ImageDraw.Draw(im)
    for j in range(8):
        for i in range(8): b = ('#c89a5a', '#3a1e10')[(i + j) % 2]; q = .88 + .22 * r.random(); d.rectangle([m + i * c, m + j * c, m + i * c + c, m + j * c + c], fill=tuple(int(v * q) for v in rgb(b)) + (255,))
    d.rectangle([m - 4, m - 4, W - m + 4, H - m + 4], outline=c4('#c8a468'), width=3); [(centro(d, m + i * c + c / 2, m / 2 - 2, 'ABCDEFGH'[i], fonte(SEB, 22), c4('#c8a468')), centro(d, m / 2 - 2, m + i * c + c / 2, str(i + 1), fonte(SEB, 22), c4('#c8a468'))) for i in range(8)]; cola('dama', mult(im, .85 + .25 * ruido(W, H, 60, 4, 5)))
    im = tela('gamao', '#5a3018'); W, H = im.size; d = ImageDraw.Draw(im)
    for l in range(2):
        for k in range(12): x = 20 + k * (W - 40 - 24) / 12 + (24 if k > 5 else 0); w = (W - 64) / 12; b = 18 if l == 0 else H - 18; d.polygon([(x, b), (x + w, b), (x + w / 2, H * (.44 if l == 0 else .56))], fill=c4(('#d0b078', '#7a2420')[(k + l) % 2]))
    d.rectangle([W / 2 - 12, 0, W / 2 + 12, H], fill=c4('#3a1e10')); d.rectangle([4, 4, W - 5, H - 5], outline=c4('#3a1e10'), width=12); cola('gamao', mult(im, .8 + .35 * ruido(W, H, 40, 4, 6)))
    im = tela('partit', '#dccfaa'); W, H = im.size; d = ImageDraw.Draw(im); r = np.random.default_rng(8); centro(d, W / 2, 26, 'Noturno para Clara', fonte(CI, 34), c4('#1c1612')) # partitura
    for s in range(4):
        y0 = 62 + s * 74; [d.line([(20, y0 + 9 * k), (W - 20, y0 + 9 * k)], fill=c4('#3a3228'), width=1) for k in range(5)]; d.arc([24, y0 - 8, 44, y0 + 44], 90, 420, fill=c4('#1c1612'), width=3); x = 66
        while x < W - 40:
            n = int(r.integers(1, 5)); Y = [y0 + 4.5 * int(r.integers(0, 9)) for _ in range(n)]; X = [x + 24 * k for k in range(n)]; [oval(d, a, b, 6, 4.5, fill=c4('#1c1612')) for a, b in zip(X, Y)]; [d.line([(a + 5, b), (a + 5, min(Y) - 26)], fill=c4('#1c1612'), width=2) for a, b in zip(X, Y)]
            if n > 1: d.line([(X[0] + 5, min(Y) - 26), (X[-1] + 5, min(Y) - 26)], fill=c4('#1c1612'), width=5)
            x = X[-1] + 34
            if r.random() < .3: d.line([(x - 12, y0), (x - 12, y0 + 36)], fill=c4('#3a3228'), width=2)
    cola('partit', velho(im, 60, .9))
    im = tela('calend', '#dcd2b4'); W, H = im.size; d = ImageDraw.Draw(im); q = Image.open(os.path.join(P.RAIZ, 'assets/telas/c4.webp')).convert('RGB').crop((300, 120, 1300, 700)).resize((W - 32, int((W - 32) * .58)), Image.LANCZOS); im.paste(q, (16, 16)); y0 = 16 + q.height # outubro de 1987 comecou numa quinta
    centro(d, W / 2, y0 + 30, 'OUTUBRO', fonte(SEB, 42), c4('#8a1c14')); centro(d, W / 2, y0 + 62, '1987', fonte(SEB, 24), c4('#2a221c')); cw = (W - 40) / 7
    for k in range(7): centro(d, 20 + cw * (k + .5), y0 + 90, 'DSTQQSS'[k], fonte(SB, 20), c4('#8a1c14' if k == 0 else '#2a221c'))
    for n in range(1, 32):
        i = n + 3; x, y = 20 + cw * (i % 7 + .5), y0 + 120 + 34 * (i // 7); centro(d, x, y, str(n), fonte(SB, 24), c4('#8a1c14' if i % 7 == 0 else '#2a221c'))
        if n < 3: d.line([(x - 15, y - 13), (x + 15, y + 13)], fill=c4('#28304a'), width=4); d.line([(x + 15, y - 13), (x - 15, y + 13)], fill=c4('#28304a'), width=4)
        if n == 3: [oval(d, x + a, y + b, 21 + a, 17 + b, outline=c4('#a01410'), width=4) for a, b in ((0, 0), (1, 2))]
    cola('calend', velho(im, 61, .9))
def mapas():
    im = tela('mapaP', '#d0bf94'); W, H = im.size; n = ruido(W, H, 190, 5, 70); r = np.random.default_rng(6); a = np.asarray(im, float).copy(); cu = np.abs(np.modf(n * 16)[0] - .5); lin = np.clip(1 - cu / .05, 0, 1); ver = np.clip((n - .52) * 4, 0, 1); a[..., :3] = a[..., :3] * (1 - .30 * ver[..., None]) + np.array([110, 128, 84.]) * .30 * ver[..., None]; a[..., :3] = a[..., :3] * (1 - .38 * lin[..., None]) + np.array([122, 82, 44.]) * .38 * lin[..., None]; im = Image.fromarray(a.astype(np.uint8), 'RGBA'); d = ImageDraw.Draw(im)
    d.line([(x, H * .72 + 34 * math.sin(x / 70) + 16 * math.sin(x / 23)) for x in range(0, W, 6)], fill=c4('#54748a'), width=7); d.line([(W * .06 + t * W * .9, H * .30 + 44 * math.sin(t * 7) + t * 80) for t in np.linspace(0, 1, 60)], fill=c4('#8a2c20'), width=5)
    for t, x, y in (('Serra Alta', .16, .24), ('Rua das Acácias', .60, .30), ('Kestrel', .84, .20), ('Solar das Acácias', .32, .60)): oval(d, W * x, H * y, 7, 7, fill=c4('#1c1612')); d.text((W * x + 14, H * y - 20), t, c4('#1c1612'), fonte(SEI, 30))
    d.rectangle([10, 10, W - 11, H - 11], outline=c4('#3a2c1c'), width=5); centro(d, W * .24, H - 40, 'CARTA DA SERRA · 1:50 000', fonte(SEB, 26), c4('#3a2c1c')); im = mao(im, 'O SOM VEM DAQUI', int(W * .50), int(H * .43), 26, (150, 20, 16), 5, 3); d = ImageDraw.Draw(im); [oval(d, W * .60, H * .30, 40 + e, 32 + e, outline=c4('#a01410'), width=5) for e in (0, 3)]; d = ImageDraw.Draw(im); [d.line([(W * .60, H * .30), (W * u, H * v)], fill=c4('#a01410'), width=3) for u, v in ((.16, .24), (.84, .20), (.32, .60))]; cola('mapaP', dobra(velho(im, 62, .9), (.25, .5, .75), (.5,)))
    im = tela('globo', '#8a9a8c'); W, H = im.size; d = ImageDraw.Draw(im); px = lambda lo, la: ((lo + 180) / 360 * W, (90 - la) / 180 * H) # continentes desenhados de cabeca
    TERRA = [[(-168, 66), (-150, 70), (-125, 70), (-95, 72), (-80, 68), (-62, 58), (-56, 50), (-70, 43), (-76, 36), (-81, 28), (-84, 30), (-96, 28), (-97, 20), (-88, 20), (-84, 10), (-78, 8), (-92, 15), (-106, 21), (-112, 30), (-122, 38), (-125, 49), (-138, 59), (-155, 58), (-165, 62)], [(-78, 8), (-70, 12), (-60, 9), (-50, 1), (-35, -6), (-38, -14), (-42, -23), (-50, -29), (-58, -38), (-66, -46), (-70, -54), (-74, -48), (-71, -30), (-70, -18), (-80, -5)], [(-17, 15), (-10, 32), (0, 36), (11, 37), (20, 32), (33, 31), (43, 12), (51, 11), (41, -3), (40, -16), (32, -28), (20, -35), (14, -22), (12, -6), (8, 4), (-8, 5)], [(-9, 38), (0, 48), (5, 60), (18, 70), (40, 68), (70, 73), (105, 78), (140, 73), (178, 68), (160, 60), (142, 54), (135, 42), (122, 38), (120, 28), (108, 20), (104, 9), (98, 16), (90, 22), (79, 8), (73, 20), (60, 25), (55, 16), (44, 13), (36, 32), (28, 37), (18, 40), (12, 44), (3, 42)], [(114, -22), (122, -17), (131, -12), (142, -11), (153, -27), (146, -39), (130, -32), (115, -34)], [(-52, 60), (-45, 60), (-22, 70), (-20, 80), (-55, 82), (-68, 76)], [(-180, -72), (-60, -68), (0, -70), (90, -67), (180, -72), (180, -90), (-180, -90)], [(96, 4), (105, -6), (118, -8), (118, 4), (108, 2)], [(44, -14), (50, -16), (46, -25)], [(-8, 51), (0, 51), (-3, 58), (-7, 57)]]
    for k, t in enumerate(TERRA): p = [px(*q) for q in t]; d.polygon(p, fill=c4(['#b89a5c', '#8a9a5a', '#b07a4a', '#a89464', '#b8864a', '#d0c8a8', '#d8d2ba', '#8a9a5a', '#a87a5a', '#a86a5a'][k])); d.line(p + [p[0]], fill=c4('#4a3a24'), width=4)
    [d.line([(W * k / 24, 0), (W * k / 24, H)], fill=c4('#5a6a5e'), width=1) for k in range(24)]; [d.line([(0, H * k / 12), (W, H * k / 12)], fill=c4('#5a6a5e'), width=1) for k in range(1, 12)]; [centro(d, *px(*p), t, fonte(SEI, 30), c4('#3a2c1c')) for t, p in (('OCEANO ATLÂNTICO', (-32, 24)), ('OCEANO PACÍFICO', (-140, -6)), ('OCEANO ÍNDICO', (78, -20)), ('BRASIL', (-52, -10)), ('ÁFRICA', (20, 8)), ('ÁSIA', (92, 48)))]
    n = ruido(W, H, 14, 4, 71); cola('globo', mistura(mult(im, .80 + .30 * ruido(W, H, 200, 4, 72)), (70, 46, 22), np.clip((n - .66) * 3, 0, .6)))
def lousa():
    im = tela('lousa', '#26342c'); W, H = im.size; im = mistura(mult(im, .8 + .4 * ruido(W, H, 200, 4, 80)), (150, 156, 146), np.clip((ruido(W, H, 120, 4, 81) - .5) * .9, 0, .3)); G = [(224, 222, 210), (222, 170, 160), (170, 196, 220), (224, 210, 140)]; r = np.random.default_rng(9)
    ca = Image.new('L', im.size, 0); cores = np.zeros((H, W, 3)); X = lambda f, c: None
    def giz(f, cor, lw=6):
        nonlocal im; m = Image.new('L', im.size, 0); f(ImageDraw.Draw(m), lw); a = np.asarray(m.filter(ImageFilter.GaussianBlur(1)), float) / 255; a = a * np.clip(ruido(W, H, 3, 2, int(cor[0] + cor[2])) * 2.2 - .45, 0, 1); im = mistura(im, cor, a)
    giz(lambda d, l: (d.line([(60, 420), (60, 250), (190, 140), (320, 250), (320, 420), (60, 420)], fill=255, width=l), d.rectangle([160, 320, 220, 420], outline=255, width=l), [d.rectangle([x, 280, x + 44, 324], outline=255, width=l) for x in (90, 246)], d.line([(20, 420), (930, 424)], fill=255, width=l)), G[0]) # a casa
    def gente(d, x, y, h, l, saia=False): oval(d, x, y - h, h * .16, h * .16, outline=255, width=l); d.line([(x, y - h * .84), (x, y - h * .36)], fill=255, width=l); d.line([(x - h * .22, y - h * .58), (x, y - h * .72), (x + h * .22, y - h * .58)], fill=255, width=l); d.line([(x - h * .15, y), (x, y - h * .36), (x + h * .15, y)], fill=255, width=l); saia and d.polygon([(x, y - h * .62), (x - h * .22, y - h * .22), (x + h * .22, y - h * .22)], outline=255)
    giz(lambda d, l: gente(d, 400, 420, 120, l), G[2]); giz(lambda d, l: gente(d, 470, 420, 112, l, True), G[1]); giz(lambda d, l: gente(d, 530, 420, 76, l, True), G[3])
    giz(lambda d, l: (oval(d, 760, 128, 34, 46, outline=255, width=l + 2), d.line([(760, 174), (752, 330)], fill=255, width=l + 4), d.line([(752, 200), (670, 280), (640, 410)], fill=255, width=l + 2), d.line([(752, 200), (846, 270), (880, 408)], fill=255, width=l + 2), d.line([(752, 330), (722, 420)], fill=255, width=l + 2), d.line([(752, 330), (790, 420)], fill=255, width=l + 2), [d.line([(x, 410), (x + q, 440)], fill=255, width=4) for x in (640, 880) for q in (-16, -5, 6, 17)], [d.line([(760 + s * 12 - 9, 116), (760 + s * 12 + 9, 134)], fill=255, width=6) for s in (-1, 1)], [d.line([(760 + s * 12 + 9, 116), (760 + s * 12 - 9, 134)], fill=255, width=6) for s in (-1, 1)], d.arc([738, 134, 782, 168], 0, 180, fill=255, width=5)), G[0], 7)
    for t, x, y, h, c in (('NAO FALE ALTO', 360, 34, 38, G[1]), ('PAPAI', 350, 440, 22, G[2]), ('MAMAE', 424, 478, 22, G[1]), ('EU', 524, 440, 22, G[3]), ('ELE', 730, 456, 40, G[0]), ('SHHH', 560, 150, 46, G[0])): m = Image.new('RGBA', im.size, (0, 0, 0, 255)); m = mao(m, t, x, y, h, (255, 255, 255), max(4, h // 6), 3); a = np.asarray(m.convert('L'), float) / 255 * np.clip(ruido(W, H, 3, 2, 5) * 2.2 - .35, 0, 1); im = mistura(im, c, a)
    cola('lousa', im)
# ---------- biombo, tapecaria, teatro, circo ----------
def biombo():
    W, H = tam('biombo0'); W4 = W * 4; im = Image.new('RGBA', (W4, H), c4('#1a1614')); n = ruido(W4, H, 300, 4, 90); q = ruido(W4, H, 16, 3, 91); im = mistura(im, (150, 112, 48), np.clip(.55 + (n - .5) * 1.4, 0, 1) * np.clip(.75 + (q - .5) * 1.6, .2, 1)); d = ImageDraw.Draw(im); r = np.random.default_rng(14) # folha de ouro gasta
    for i in range(0, W4, 84):
        for j in range(0, H, 84): v = int(r.integers(-12, 12)); ca = Image.new('RGBA', (84, 84), (255 if v > 0 else 0,) * 3 + (abs(v) * 2,)); im.alpha_composite(ca, (i, j))
    d = ImageDraw.Draw(im); L_ = '#1c1512'
    def galho(x, y, a, c, e, nivel): # pinheiro retorcido
        pts = [(x, y)]
        for k in range(10): a += r.normal(0, .22); x += math.cos(a) * c / 10; y += math.sin(a) * c / 10; pts.append((x, y))
        for k in range(10): d.line([pts[k], pts[k + 1]], fill=c4(L_), width=max(2, int(e * (1 - k / 13))))
        if nivel: [galho(*pts[int(r.integers(3, 10))], a + r.choice([-1, 1]) * (.5 + .5 * r.random()), c * .6, e * .55, nivel - 1) for _ in range(3)]
        if nivel < 2:
            for _ in range(5): X, Y = x + r.normal(0, 26), y + r.normal(0, 13); [d.line([(X, Y), (X + math.cos(t) * 24, Y + math.sin(t) * 15)], fill=c4('#23382a'), width=3) for t in np.linspace(-pi, 0, 13)]
    galho(-10, H * .82, -.75, 620, 46, 3); galho(W4 + 10, H * .30, 2.9, 420, 28, 2)
    def garca(x, y, s, v): # garca
        P_ = lambda *q: [(x + a * s * v, y + b * s) for a, b in q]; B, K = c4('#e2dac4'), c4('#1a1614'); d.polygon(P_((-62, 6), (-30, -22), (14, -22), (40, 0), (16, 20), (-34, 20)), fill=B); d.polygon(P_((-62, 6), (-100, 26), (-84, 32), (-34, 20)), fill=K); d.line(P_((34, -8), (54, -34), (48, -64), (62, -88)), fill=B, width=int(11 * s)); oval(d, x + 64 * s * v, y - 92 * s, 9 * s, 8 * s, fill=c4('#8a2420')); d.line(P_((70, -91), (98, -84)), fill=K, width=int(4 * s)); [d.line(P_((a, 18), (a + 4, 66), (a - 2, 110)), fill=K, width=int(4 * s)) for a in (-14, 8)]; [d.line(P_((-30 + 9 * k, -16), (-70 + 9 * k, 14)), fill=c4('#b0a688'), width=2) for k in range(6)]
    garca(W * 1.55, H * .70, 1.35, 1); garca(W * 2.62, H * .76, 1.15, -1); garca(W * 3.35, H * .52, .9, -1); oval(d, W * 2.5, H * .20, 74, 74, fill=c4('#9a3a28')); [d.line([(W4 * u + 60 * math.sin(u * 9 + k), H * .93 + k * 13) for u in np.linspace(0, 1, 60)], fill=c4('#2a3a40'), width=3) for k in range(4)]
    im = mistura(im, (26, 20, 16), np.clip((ruido(W4, H, 9, 3, 92) - .72) * 5, 0, .8)); im = mult(im, .72 + .34 * ruido(W4, H, 240, 4, 93))
    for k in range(4):
        p = im.crop((k * W, 0, k * W + W, H)); d = ImageDraw.Draw(p)
        if k == 2: # tres riscos de garra que atravessam o painel
            for i in range(3): x = W * (.34 + .15 * i); d.line([(x + 40 * t + 6 * math.sin(t * 9), H * (.34 + .30 * t)) for t in np.linspace(0, 1, 16)], fill=c4('#0c0908'), width=10 - 2 * i); d.line([(x + 6 + 40 * t + 6 * math.sin(t * 9), H * (.34 + .30 * t)) for t in np.linspace(0, 1, 16)], fill=c4('#8a6a40'), width=2)
        cola(f'biombo{k}', p)
def tapecaria():
    W, H = tam('tapec'); w, h = W // 5, H // 5; im = Image.new('RGBA', (w, h), c4('#3a4636')); d = ImageDraw.Draw(im); r = np.random.default_rng(15) # floresta com cervo, tecida em pontos grossos
    d.rectangle([0, 0, w, h * .5], fill=c4('#6e7a62')); [d.rectangle([x, 0, x + int(r.integers(3, 8)), h * .86], fill=c4(['#2e2a20', '#3c3626', '#4a4430'][int(r.integers(3))])) for x in r.integers(0, w, 15)]; [oval(d, x, y, 9, 6, fill=c4(['#3c5236', '#56683e', '#28402e', '#6e6a38'][int(r.integers(4))])) for x, y in zip(r.integers(0, w, 80), r.integers(0, int(h * .40), 80))]; d.rectangle([0, h * .80, w, h], fill=c4('#4e4c2c')); [oval(d, x, y, 5, 3, fill=c4(['#6a6a38', '#3a4a2a', '#8a6a3a', '#7a3428'][int(r.integers(4))])) for x, y in zip(r.integers(0, w, 90), r.integers(int(h * .76), h, 90))]
    X, Y = w * .42, h * .62; C = c4('#8a5a34'); d.polygon([(X - 18, Y - 6), (X + 12, Y - 9), (X + 17, Y - 4), (X + 15, Y + 6), (X - 17, Y + 6)], fill=C); [d.rectangle([X + a, Y + 4, X + a + 2, Y + 21], fill=C) for a in (-16, -11, 9, 14)]; d.polygon([(X + 12, Y - 8), (X + 20, Y - 22), (X + 25, Y - 21), (X + 17, Y - 1)], fill=C); d.polygon([(X + 19, Y - 26), (X + 30, Y - 20), (X + 22, Y - 17)], fill=C); [d.line([(X + 20, Y - 25), (X + 16 + a, Y - 36), (X + 20 + a * 1.6, Y - 44)], fill=c4('#c8a870'), width=1) for a in (-6, 6)]
    d.rectangle([w * .80, h * .22, w * .825, h * .84], fill=c4('#141210')); oval(d, w * .812, h * .17, 4, 6, fill=c4('#c0b8a0')); d.line([(w * .80, h * .32), (w * .765, h * .60)], fill=c4('#141210'), width=2); d.line([(w * .825, h * .32), (w * .86, h * .60)], fill=c4('#141210'), width=2) # alguem entre as arvores
    for m, c in ((0, '#5a1e1c'), (5, '#b0904c'), (7, '#26304a')): d.rectangle([m, m, w - 1 - m, h - 1 - m], outline=c4(c), width=5 if m == 0 else 2)
    [d.polygon([(x, 1), (x + 3, 4), (x, 7), (x - 3, 4)], fill=c4('#c8a868')) for x in range(6, w, 10)]; [d.polygon([(x, h - 7), (x + 3, h - 4), (x, h - 1), (x - 3, h - 4)], fill=c4('#c8a868')) for x in range(6, w, 10)]
    im = im.resize((W, H), Image.NEAREST); y, x = np.mgrid[0:H, 0:W]; im = mult(im, (.72 + .36 * np.abs(np.sin(x * pi / 5)) * (.6 + .4 * np.abs(np.sin(y * pi / 5 + (x // 5 % 2) * pi / 2)))) * (.75 + .4 * ruido(W, H, 240, 4, 95))); cola('tapec', mistura(im, (120, 108, 84), np.clip((ruido(W, H, 110, 4, 96) - .55) * 1.4, 0, .35)))
def teatro():
    im = tela('teatro', '#a83a2c'); W, H = im.size; d = ImageDraw.Draw(im); [d.line([(0, y), (W, y)], fill=c4('#8a2c22'), width=2) for y in range(0, H, 26)]; d.rectangle([90, 110, W - 90, H - 60], fill=c4('#1a1216')); [d.polygon([(W / 2 + s * (W / 2 - 90) * (1 - t), 110 + 10 * t), (W / 2 + s * (W / 2 - 90) * (1 - t - .10), 110), (W / 2 + s * (W / 2 - 90) * (1 - (t + .05) * .5), H - 60), (W / 2 + s * (W / 2 - 90) * (1 - t * .5), H - 60)], fill=c4(['#6a1a2c', '#8a2438'][k % 2])) for s in (-1, 1) for k, t in enumerate(np.linspace(0, .62, 9))]
    d.polygon([(90, 110)] + [(90 + (W - 180) * u, 110 + 26 + 18 * abs(math.sin(u * 5 * pi))) for u in np.linspace(0, 1, 60)] + [(W - 90, 110)], fill=c4('#d0a43a')); centro(d, W / 2, 54, 'TEATRO DA CLARA', fonte(CI, 58), c4('#f0d68a'), W - 120); [oval(d, x, y, 9, 9, fill=c4('#f0d68a')) for x in range(30, W, 58) for y in (14, H - 24)]; [d.polygon([(x + math.cos(a) * (24 if k % 2 == 0 else 10), y + math.sin(a) * (24 if k % 2 == 0 else 10)) for k, a in enumerate(np.linspace(-pi / 2, 1.5 * pi, 11)[:-1])], fill=c4('#e0b23c')) for x in (46, W - 46) for y in (150, 270)]
    cola('teatro', velho(im, 97, .6))
    im = tela('circo', '#d6b25a'); W, H = im.size; d = ImageDraw.Draw(im); cx, cy = W / 2, H * .55 # cartaz de circo
    for k in range(0, 24, 2): a, b = k / 24 * 2 * pi, (k + 1) / 24 * 2 * pi; d.polygon([(cx, cy), (cx + math.cos(a) * 500, cy + math.sin(a) * 500), (cx + math.cos(b) * 500, cy + math.sin(b) * 500)], fill=c4('#a8382a'))
    oval(d, cx, cy, 104, 120, fill=c4('#e0d4ae')); oval(d, cx, cy - 10, 64, 78, fill=c4('#e8dcc4')); [(d.polygon([(cx + s * 26, cy - 58), (cx + s * 26 + 13, cy - 24), (cx + s * 26, cy + 10), (cx + s * 26 - 13, cy - 24)], fill=c4('#1a1614'))) for s in (-1, 1)]; oval(d, cx, cy + 2, 14, 14, fill=c4('#a8281e')); d.arc([cx - 40, cy - 4, cx + 40, cy + 46], 10, 170, fill=c4('#a8281e'), width=9); [oval(d, cx + s * 66, cy - 40, 30, 34, fill=c4('#3c6a5a')) for s in (-1, 1)]; d.polygon([(cx - 26, cy - 76), (cx + 6, cy - 146), (cx + 30, cy - 74)], fill=c4('#28345a')); centro(d, cx, 40, 'CIRCO', fonte(SB, 74), c4('#28203a')); centro(d, cx, H - 64, 'IRMÃOS LUNA', fonte(SB, 40), c4('#28203a'), W - 30); centro(d, cx, H - 26, 'SÓ ATÉ 3 DE OUTUBRO', fonte(SB, 24), c4('#7a1c14'), W - 30); cola('circo', dobra(velho(im, 98, 1.), (.5,), (.33, .66)))
def rotulos():
    for k, (a, b, c, e) in enumerate((('SERRA ALTA', 'Tinto', '1961', '#d8c8a0'), ('Solar Moura', 'Reserva', '1954', '#cbb88a'), ('DOM LAURO', 'Conhaque', 'velho', '#2a2220'))): n = f'vinho{k}'; im = tela(n, e); W, H = im.size; d = ImageDraw.Draw(im); t = c4('#3a1414' if k < 2 else '#c8a45a'); d.rectangle([6, 6, W - 7, H - 7], outline=t, width=3); centro(d, W / 2, 38, a, fonte(SEB, 28), t, W - 30); centro(d, W / 2, 86, b, fonte(CI, 40), t, W - 30); centro(d, W / 2, 130, c, fonte(SEB, 26), t); cola(n, velho(im, 100 + k, .9))
    for k, (a, b) in enumerate((('FRÁGIL', 'NÃO VIRE'), ('SERRA ALTA', '24 GARRAFAS'), ('PROPRIEDADE DE', 'A. MOURA'))): n = f'carimbo{k}'; im = tela(n, '#7a5c38'); W, H = im.size; im = mult(im, .72 + .5 * ruido(W, H, 7, 3, 110 + k)); m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m); d.rectangle([14, 12, W - 15, H - 13], outline=255, width=6); centro(d, W / 2, H * .36, a, fonte(SB, 54), 255, W - 60); centro(d, W / 2, H * .72, b, fonte(SB, 40), 255, W - 60); cola(n, mistura(im, (28, 20, 16) if k != 0 else (110, 22, 16), np.asarray(m, float) / 255 * np.clip(ruido(W, H, 6, 3, 120 + k) * 2.4 - .5, 0, 1)))
    im = tela('telhaB', '#5a3a34'); W, H = im.size; d = ImageDraw.Draw(im); r = np.random.default_rng(20) # casa de boneca: telhas, tabuas, papeis de parede
    for j in range(8):
        for i in range(-1, 9): x, y = i * 32 + (j % 2) * 16, j * 24; v = .75 + .5 * r.random(); d.rounded_rectangle([x + 1, y - 12, x + 30, y + 23], 9, fill=tuple(int(q * v) for q in rgb('#6e3a34')) + (255,), outline=c4('#2a1816'), width=2)
    cola('telhaB', im); im = tela('tabuaB', '#c8b890'); W, H = im.size; d = ImageDraw.Draw(im); [(d.line([(0, y), (W, y)], fill=c4('#8a7a58'), width=3), d.line([(0, y + 3), (W, y + 3)], fill=c4('#dccfa8'), width=2)) for y in range(0, H, 19)]; cola('tabuaB', velho(im, 21, .7))
    for k, (f, t) in enumerate((('#8a9a7a', '#d8d0b0'), ('#a8605a', '#e0c8a8'), ('#6a7a94', '#d0d4c8'), ('#c0a458', '#7a4a34'))): n = f'papelB{k}'; im = tela(n, f); W, H = im.size; d = ImageDraw.Draw(im); [((oval(d, x + (y // 24 % 2) * 12, y, 5, 5, fill=c4(t)), d.line([(x + (y // 24 % 2) * 12, y + 5), (x + (y // 24 % 2) * 12, y + 13)], fill=c4(t), width=2)) if k % 2 == 0 else d.rectangle([x, y, x + 5, y + 24], fill=c4(t))) for x in range(12, W, 24) for y in range(12 if k % 2 == 0 else 0, H, 24)]; cola(n, velho(im, 130 + k, .5))
def telas():
    for k in range(3): c = f'{SAI}/tela{k}.png'; os.path.exists(c) and cola(f'tela{k}', Image.open(c).convert('RGBA'))
if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[2] == 'telas':
        import oleo; k = int(sys.argv[3]); a = oleo.cena(f'{SAI}/telas/{k}.jpg', .5, .5, 1., 40 + k, [1.05, 1.1, 1.05][k], [1.7, 1.5, 1.8][k]); H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W] # quadro que nao foi terminado: embaixo so o esboco na tela crua
        n = ruido(W, H, 90, 4, 50 + k); m = np.clip((y / H + (n - .5) * .5 - [.80, .90, .84][k]) * 9, 0, 1)[..., None]; crua = np.array([188, 172, 138.]) * (.90 + .12 * ruido(W, H, 3, 2, 60))[..., None]; Image.fromarray(np.clip(a * (1 - m) + crua * m, 0, 255).astype(np.uint8)).save(f'{SAI}/tela{k}.png'); sys.exit()
    for f in (cartas, fotos, postais, cartoes, miudos, panos, jogos, mapas, lousa, biombo, tapecaria, teatro, rotulos, telas): f()
    for n, t in (('2k', 2048), ('1k', 1024)): c = os.path.join(SAI, f'folha5_{n}.webp'); FOLHA.resize((t, t), Image.LANCZOS).save(c, quality=84, method=6); print(c, os.path.getsize(c) // 1024, 'KB')
    FOLHA.save(os.path.join(SAI, 'folha5.png'))
