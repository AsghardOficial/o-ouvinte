# pinta2.py — segunda folha de desenhos dos objetos da casa (jornal, radio, sacos, brinquedos, loucas, espelho velho).
# python3 tools/moveis/pinta2.py   -> assets/moveis/folha2_2k.webp (2048 x 1024) e folha2_1k.webp
import os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
import pinta as P
from pinta import fonte, ruido, mult, mistura, mao, velho, oval, centro, folhagem
from folha import REG2, LETRAS
S = 2; W2, H2 = 2048, 1024; pi = math.pi; FOLHA = Image.new('RGB', (W2, H2), (128, 120, 110))
def tela(n, cor): x0, y0, x1, y1 = REG2[n]; return Image.new('RGBA', ((x1 - x0) * S, (y1 - y0) * S), tuple(cor)[:3] + (255,))
def cola(n, im): x0, y0, x1, y1 = REG2[n]; FOLHA.paste(im.convert('RGB').resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
c4 = lambda c: tuple(c) + (255,)
PRETO, CREME = (30, 25, 22), (226, 212, 176)

TX = ('A noite caiu sobre a serra e ninguém soube explicar o chiado que tomou conta dos aparelhos. Moradores contam que o som vinha primeiro baixo, quase um sopro, e depois parecia chamar pelo nome de quem estava em casa. '
      'O técnico enviado pela prefeitura mediu a frequência durante três madrugadas e não achou a origem do sinal. Segundo ele, a transmissão não vem de nenhuma estação registrada. A família Moura, que mantém uma antena no quintal, preferiu não falar com a reportagem. '
      'Vizinhos pedem silêncio depois das dez. As crianças da rua dizem que o rádio responde quando alguém canta. A escola suspendeu as aulas de música até que o caso seja esclarecido. ').split()
def coluna(d, x, y, w, h, tam, sem): # texto miudo, justificado
    F = fonte('LiberationSerif-Regular', tam); k = sem * 17 % len(TX); yy = y; r = np.random.default_rng(sem)
    while yy + tam < y + h:
        l, lw = [], 0
        while True:
            q = TX[k % len(TX)]; a = d.textlength(q + ' ', F)
            if lw + a > w and l: break
            l.append(q); lw += a; k += 1
        fim = r.random() < .10; esp = (w - sum(d.textlength(q, F) for q in l)) / max(1, len(l) - 1) if not fim else tam * .28; xx = x
        for q in l: d.text((xx, yy), q, (40, 34, 30, 255), F); xx += d.textlength(q, F) + esp
        yy += tam * 1.16
def pintura(i, w, h): # um dos quadros da casa, em preto e branco de jornal
    im = Image.open(os.path.join(P.RAIZ, 'assets/moveis/quadros1_2k.webp')).convert('L'); a, b = im.width / 5, im.height / 4; q = im.crop((int(i % 5 * a) + 10, int(i // 5 * b) + 40, int((i % 5 + 1) * a) - 10, int((i // 5 + 1) * b) - 60)); k = max(w / q.width, h / q.height); q = q.resize((int(q.width * k) + 1, int(q.height * k) + 1), Image.LANCZOS); x, y = (q.width - w) // 2, (q.height - h) // 2; q = np.asarray(q.crop((x, y, x + w, y + h)), float); q = np.clip((q - q.min()) / (np.percentile(q, 98) - q.min()), 0, 1) ** .72
    Y, X = np.mgrid[0:h, 0:w]; ret = (np.sin((X + Y) * .95) * np.sin((X - Y) * .95) + 1) / 2; v = np.clip(q * 1.25 - .28 + ret * .42, 0, 1); return Image.fromarray((36 + v * 178).astype(np.uint8)).convert('RGB')
def jornal():
    im = tela('jornal', (214, 198, 160)); W, H = im.size; d = ImageDraw.Draw(im); e = c4(PRETO); m = 34
    centro(d, W / 2, 58, 'O DIÁRIO DA SERRA', fonte('LiberationSerif-Bold', 90), e, W - 2 * m); d.line([(m, 104), (W - m, 104)], fill=e, width=4); d.line([(m, 134), (W - m, 134)], fill=e, width=2); F = fonte('LiberationSerif-Italic', 21); d.text((m, 107), 'Ano LXI · nº 9.482', e, F); d.text((W / 2, 119), 'Sábado, 3 de outubro de 1987', e, F, 'mm'); d.text((W - m, 107), 'Cz$ 15,00', e, F, 'ra')
    centro(d, W / 2, 176, 'VOZES NO RÁDIO', fonte('LiberationSerif-Bold', 96), e, W - 2 * m); centro(d, W / 2, 252, 'ASSUSTAM A SERRA', fonte('LiberationSerif-Bold', 90), e, W - 2 * m); centro(d, W / 2, 312, 'Moradores da Rua das Acácias ouvem chamados de madrugada', fonte('LiberationSerif-Italic', 30), e, W - 2 * m)
    cw = (W - 2 * m - 2 * 18) / 3; fw, fh = int(cw * 2 + 18), 316; im.paste(pintura(1, fw, fh), (m, 344)); d = ImageDraw.Draw(im); d.rectangle([m, 344, m + fw, 344 + fh], outline=e, width=2); d.text((m, 344 + fh + 6), 'A torre da serra: sinal sem dono, segundo o técnico.', e, fonte('LiberationSans-Regular', 17)); coluna(d, m + 2 * (cw + 18), 344, cw, H - 344 - 40, 19, 1); coluna(d, m, 696, cw, H - 736, 19, 2); coluna(d, m + cw + 18, 696, cw, H - 736, 19, 3); [d.line([(m + k * (cw + 18) - 9, 696 if k == 1 else 344), (m + k * (cw + 18) - 9, H - 40)], fill=(90, 80, 66, 255), width=1) for k in (1, 2)]
    Y, X = np.mgrid[0:H, 0:W]; dob = np.exp(-((Y - H / 2) / 5.) ** 2) * .28 + np.exp(-((X - W / 2) / 5.) ** 2) * .20; return velho(mult(im, 1 - dob), 31, 1.1)
def radio(): # frente do radio de mesa: tela de tecido com ripas e o dial aceso
    im = tela('radio', (74, 44, 22)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; im = mult(im, .72 + .5 * ruido(W, H, 300, 3, 41) * (.8 + .2 * np.sin(X * .05 + 7 * ruido(W, H, 340, 3, 42)))); d = ImageDraw.Draw(im); g0 = (36, 40, W * .56, H - 40); tr = np.zeros((H, W)); a = np.zeros((H, W), bool); a[int(g0[1]):int(g0[3]), int(g0[0]):int(g0[2])] = True
    b = np.asarray(im.convert('RGB'), float).copy(); fio = (.62 + .20 * np.sin(X * 1.05) + .20 * np.sin(Y * 1.05)) * (1 + .30 * (np.sin((X + Y) * .16) > .9)); b[a] = (np.array([150, 112, 58.]) * fio[..., None])[a]; im = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).convert('RGBA'); d = ImageDraw.Draw(im)
    for k in range(6): x = g0[0] + (g0[2] - g0[0]) * (k + .5) / 6; d.rounded_rectangle([x - 11, g0[1] - 4, x + 11, g0[3] + 4], 10, fill=(56, 32, 16, 255)); d.line([(x - 6, g0[1] + 4), (x - 6, g0[3] - 4)], fill=(112, 72, 38, 255), width=4)
    d.rounded_rectangle([g0[0] - 12, g0[1] - 12, g0[2] + 12, g0[3] + 12], 26, outline=(188, 146, 70, 255), width=9)
    x0, y0, x1, y1 = W * .605, 46, W - 40, H * .56; d.rounded_rectangle([x0 - 10, y0 - 10, x1 + 10, y1 + 10], 22, fill=(188, 146, 70, 255)); d.rounded_rectangle([x0, y0, x1, y1], 16, fill=(214, 176, 96, 255)); e = c4((40, 24, 14)); F = fonte('LiberationSans-Bold', 25); n = ['SERRA ALTA', 'ALVORADA', 'KESTREL', 'MIRAMAR', 'ACÁCIAS']
    for j, l in enumerate(('AM', 'OC1', 'OC2')):
        yy = y0 + 62 + j * 78; d.line([(x0 + 14, yy), (x1 - 14, yy)], fill=e, width=3); d.text((x0 + 12, yy - 34), l, (140, 30, 20, 255), F); [d.line([(x0 + 14 + (x1 - x0 - 28) * k / 40, yy), (x0 + 14 + (x1 - x0 - 28) * k / 40, yy - (15 if k % 5 == 0 else 8))], fill=e, width=2) for k in range(41)]; [d.text((x0 + 60 + (x1 - x0 - 90) * (k + .5) / 4, yy + 14), str(v), e, fonte('LiberationSans-Bold', 21), 'mm') for k, v in enumerate(((540, 700, 1000, 1600), (3.2, 4.8, 6, 9.5), (11, 15, 17, 22))[j])]
    d.text(((x0 + x1) / 2, y1 - 22), '  '.join(n[:3]), e, fonte('LiberationSans-Bold', 18), 'mm'); d.line([(x0 + (x1 - x0) * .58, y0 + 10), (x0 + (x1 - x0) * .58, y1 - 40)], fill=(190, 26, 16, 255), width=6); centro(d, (x0 + x1) / 2, H * .665, 'Ondamar', fonte('LiberationSerif-BoldItalic', 74), c4((206, 164, 84)), x1 - x0)
    return mistura(im, (60, 48, 36), np.clip((ruido(W, H, 90, 5, 43) - .55) * 1.8, 0, .5))
def tambor():
    im = tela('tambor', (150, 28, 24)); W, H = im.size; d = ImageDraw.Draw(im); n = 8; w = W / n
    for k in range(n): x = k * w; d.polygon([(x, H * .16), (x + w / 2, H * .84), (x + w, H * .16)], fill=(224, 204, 150, 255)); cx, cy = x + w / 2, H * .38; d.polygon([(cx + math.sin(i * pi / 5) * (30 if i % 2 == 0 else 13), cy - math.cos(i * pi / 5) * (30 if i % 2 == 0 else 13)) for i in range(10)], fill=(28, 52, 92, 255)); d.line([(x, H * .16), (x + w / 2, H * .84), (x + w, H * .16)], fill=(196, 150, 60, 255), width=7, joint='curve')
    d.rectangle([0, 0, W, H * .13], fill=(28, 52, 92, 255)); d.rectangle([0, H * .87, W, H], fill=(28, 52, 92, 255)); [oval(d, (k + .5) * W / 24, H * f, 8, 8, fill=(206, 164, 78, 255)) for k in range(24) for f in (.065, .935)]; im = mult(im, .72 + .5 * ruido(W, H, 90, 4, 51)); return mistura(im, (92, 72, 56), np.clip((ruido(W, H, 14, 4, 52) - .66) * 6, 0, .85))
def _jogo(k, t, sub, f, a):
    im = tela(f'jogo{k}', f); W, H = im.size; d = ImageDraw.Draw(im); d.rectangle([8, 8, W - 8, H - 8], outline=c4(a), width=5); centro(d, W * .46, H * .50, t, fonte('LiberationSans-Bold', 74), c4(a), W * .62); centro(d, W * .90, H * .52, sub, fonte('LiberationSans-Bold', 28), c4(a), W * .15); [d.rectangle([24 + 22 * (i % 4), 22 + 22 * (i // 4), 46 + 22 * (i % 4), 44 + 22 * (i // 4)], fill=c4(a if (i + i // 4) % 2 else f)) for i in range(16)]; return velho(im, 60 + k, .9)
for _k, _a in enumerate([('DAMAS', '2 JOGADORES', (44, 66, 50), (222, 206, 160)), ('QUEBRA-CABEÇA', '500 PEÇAS', (170, 62, 34), (232, 214, 170)), ('LOTO DA FAMÍLIA', '90 PEDRAS', (32, 58, 92), (226, 208, 150)), ('CAÇADA NA SERRA', '8 ANOS +', (206, 170, 84), (74, 30, 20))]): globals()[f'jogo{_k}'] = (lambda k=_k, a=_a: _jogo(k, *a))
def faixa(): # barrado azul de flores para xicaras e jarras
    im = tela('faixa', (222, 218, 204)); W, H = im.size; d = ImageDraw.Draw(im); A, B = (38, 64, 118, 255), (86, 112, 156, 255)
    for y in (18, H - 18): d.line([(0, y), (W, y)], fill=A, width=8)
    for y in (32, H - 32): d.line([(0, y), (W, y)], fill=A, width=3)
    d.line([(x, H / 2 + 38 * math.sin(x * 2 * pi / (W / 6))) for x in range(0, W + 4, 4)], fill=A, width=6, joint='curve')
    for k in range(12):
        x = W / 12 * (k + .5); y = H / 2 + (22 if k % 2 else -22); r = 30
        for i in range(6): a = i * pi / 3 + k; oval(d, x + math.cos(a) * r * .72, y + math.sin(a) * r * .72, r * .46, r * .46, fill=B if i % 2 else A)
        oval(d, x, y, 9, 9, fill=(222, 206, 150, 255)); [folhagem(d, x, y + s * 20, s * pi / 2 + .4, 22, A, 4) for s in (-1, 1)]
    return mistura(im, (120, 96, 62), np.clip((ruido(W, H, 40, 4, 53) - .64) * 3, 0, .45))
def prato(): # prato azul e branco: a casa e a acacia no meio, barrado de flores
    im = tela('prato', (214, 212, 202)); W, H = im.size; c = W / 2; d = ImageDraw.Draw(im); A, B = (36, 62, 116, 255), (92, 118, 160, 255); oval(d, c, c, c, c, fill=(222, 220, 210, 255)); [oval(d, c, c, W * f, W * f, outline=A, width=w) for f, w in ((.485, 9), (.462, 3), (.335, 6), (.318, 3))]
    for k in range(16):
        a = k * pi / 8; x, y = c + math.cos(a) * W * .398, c + math.sin(a) * W * .398
        for i in range(5): b = a + i * 2 * pi / 5; oval(d, x + math.cos(b) * 13, y + math.sin(b) * 13, 9, 9, fill=A if k % 2 else B)
        oval(d, x, y, 5, 5, fill=(222, 220, 210, 255)); folhagem(d, x, y, a + pi / 2 + .5, 20, A, 4)
    d.line([(W * .24, H * .64), (W * .76, H * .64)], fill=A, width=5); d.polygon([(W * .30, H * .64), (W * .30, H * .50), (W * .40, H * .41), (W * .50, H * .50), (W * .50, H * .64)], fill=B, outline=A); d.rectangle([W * .375, H * .55, W * .425, H * .64], fill=A); d.rectangle([W * .44, H * .52, W * .475, H * .56], fill=(222, 220, 210, 255)); d.line([(W * .64, H * .64), (W * .635, H * .50)], fill=A, width=12); r = np.random.default_rng(4); [oval(d, W * .635 + r.normal(0, W * .055), H * .44 + r.normal(0, H * .035), 14, 11, fill=A if r.random() < .5 else B) for _ in range(60)]; [d.arc([W * (.40 + .06 * k), H * .30, W * (.44 + .06 * k), H * .34], 200, 340, fill=A, width=4) for k in range(3)]
    im = mistura(im, (112, 88, 58), np.clip((ruido(W, H, 60, 5, 54) - .62) * 2.4, 0, .4)); d = ImageDraw.Draw(im); d.line([(W * .70, H * .06), (W * .66, H * .22), (W * .71, H * .33), (W * .67, H * .46)], fill=(84, 66, 50, 255), width=3, joint='curve'); return im
def _saco(k, t, sub, cor):
    im = tela(f'saco{k}', (196, 178, 140)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; im = mult(im, .86 + .10 * np.sin(X * .9) + .10 * np.sin(Y * .9)); l = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(l); A = c4(cor); oval(d, W / 2, H * .45, W * .40, H * .33, outline=A, width=12); oval(d, W / 2, H * .45, W * .365, H * .30, outline=A, width=4); centro(d, W / 2, H * .40, t, fonte('LiberationSans-Bold', 92), A, W * .64); centro(d, W / 2, H * .55, sub, fonte('LiberationSerif-BoldItalic', 50), A, W * .56); centro(d, W / 2, H * .88, 'PESO LÍQ. 5 KG', fonte('LiberationSans-Bold', 40), A, W * .7)
    a = np.asarray(l, float); m = a[..., 3] / 255 * np.clip(1.15 - .9 * ruido(W, H, 9, 3, k + 61), 0, .92); return velho(mistura(im, cor, m), 70 + k, .8)
for _k, _a in enumerate([('FARINHA', 'Moinho Alvorada', (34, 58, 104)), ('AÇÚCAR', 'Usina Miramar', (140, 28, 24)), ('FEIJÃO', 'Armazém Serra Alta', (36, 76, 44))]): globals()[f'saco{_k}'] = (lambda k=_k, a=_a: _saco(k, *a))
def monograma(): # toalha bordada por Helena
    im = tela('monograma', (206, 200, 182)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; im = mult(im, .92 + .06 * np.sin(X * .8) * np.sin(Y * .8) + .06 * ruido(W, H, 90, 3, 71)); d = ImageDraw.Draw(im); A = (112, 24, 34, 255); [folhagem(d, W / 2 + s * W * .10, H * .74, pi / 2 - s * (1.2 + .5 * i), 60 + 14 * i, A, 7) for s in (-1, 1) for i in range(3)]; [oval(d, W / 2 + s * W * (.16 + .05 * i), H * (.80 - .03 * i), 9, 9, fill=A) for s in (-1, 1) for i in range(4)]; centro(d, W / 2, H * .46, 'H·M', fonte('LiberationSerif-BoldItalic', 210), A, W * .72); m = np.asarray(im, float); fio = .88 + .18 * np.sin((X + Y) * 1.2); return mult(im, fio)
def _remedio(k, t, sub, cor):
    im = tela(f'remedio{k}', (214, 200, 164)); W, H = im.size; d = ImageDraw.Draw(im); A = c4(cor); d.rectangle([8, 8, W - 8, H - 8], outline=A, width=5); d.rectangle([8, 8, W - 8, 62], fill=A); centro(d, W / 2, 36, 'FARMÁCIA ALVORADA', fonte('LiberationSans-Bold', 24), (214, 200, 164, 255), W - 30); centro(d, W / 2, 122, t, fonte('LiberationSerif-Bold', 60), A, W - 34); centro(d, W / 2, 176, sub, fonte('LiberationSans-Regular', 25), A, W - 34); d.line([(30, 212), (W - 30, 212)], fill=A, width=3); return velho(im, 80 + k, 1.1)
for _k, _a in enumerate([('XAROPE', 'uma colher à noite', (96, 30, 24)), ('IODO', 'uso externo', (30, 50, 80)), ('ÉTER', 'inflamável', (40, 70, 44)), ('CALMANTE', 'gotas para dormir', (60, 32, 70))]): globals()[f'remedio{_k}'] = (lambda k=_k, a=_a: _remedio(k, *a))
def espelho(): # vidro velho: a prata descasca pelas beiradas (claro = reflete, escuro = nao reflete)
    im = tela('espelho', (236, 238, 234)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; b = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y)) / W; n = ruido(W, H, 120, 6, 91); f = ruido(W, H, 26, 5, 92); q = np.clip((.20 * n + .05 * f - b) / .055, 0, 1) * np.clip((f - .30) * 4, 0, 1); im = mistura(im, (58, 50, 40), q * .92); im = mistura(im, (96, 84, 64), np.clip((ruido(W, H, 16, 4, 93) - .74) * 9, 0, .7)); im = mistura(im, (150, 146, 132), np.clip((ruido(W, H, 200, 4, 94) - .5) * 1.4, 0, .35)); d = ImageDraw.Draw(im); r = np.random.default_rng(9)
    for _ in range(26): x, y, a, l = r.random() * W, r.random() * H, r.random() * pi, 40 + 160 * r.random(); d.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], fill=(170, 168, 158, 255), width=1)
    return im
def papelao0():
    im = tela('papelao0', (150, 116, 76)); W, H = im.size; d = ImageDraw.Draw(im); A = (52, 34, 22, 255)
    for x in (W * .20, W * .44): d.polygon([(x, H * .10), (x + 56, H * .28), (x + 22, H * .28), (x + 22, H * .54), (x - 22, H * .54), (x - 22, H * .28), (x - 56, H * .28)], fill=A)
    x = W * .76; d.polygon([(x - 48, H * .10), (x + 48, H * .10), (x + 30, H * .30), (x + 6, H * .36), (x + 6, H * .50), (x + 34, H * .54), (x - 34, H * .54), (x - 6, H * .50), (x - 6, H * .36), (x - 30, H * .30)], fill=A); centro(d, W / 2, H * .68, 'ESTE LADO', fonte('LiberationSans-Bold', 80), A, W * .84); centro(d, W / 2, H * .84, 'PARA CIMA', fonte('LiberationSans-Bold', 80), A, W * .84); a = np.asarray(im, float); base_ = np.array([150, 116, 76.]); k = np.clip(1.2 - 1. * ruido(W, H, 8, 3, 101), .2, .85)[..., None]; im = Image.fromarray(np.clip(base_ + (a[..., :3] - base_) * k, 0, 255).astype(np.uint8)).convert('RGBA'); return mult(im, .84 + .28 * ruido(W, H, 110, 4, 102))
def papelao1():
    im = tela('papelao1', (156, 122, 82)); W, H = im.size; d = ImageDraw.Draw(im); A = (132, 30, 22, 255); d.rounded_rectangle([W * .06, H * .16, W * .94, H * .60], 30, outline=A, width=12); centro(d, W / 2, H * .38, 'SABÃO RIO CLARO', fonte('LiberationSans-Bold', 120), A, W * .80); centro(d, W / 2, H * .76, '24 UNIDADES · CONTEÚDO 12 KG', fonte('LiberationSans-Bold', 44), A, W * .86); a = np.asarray(im, float); base_ = np.array([156, 122, 82.]); k = np.clip(1.25 - 1.1 * ruido(W, H, 9, 3, 103), .15, .85)[..., None]; im = Image.fromarray(np.clip(base_ + (a[..., :3] - base_) * k, 0, 255).astype(np.uint8)).convert('RGBA'); return mult(im, .84 + .28 * ruido(W, H, 120, 4, 104))
def revista0():
    im = tela('revista0', (32, 54, 74)); W, H = im.size; im.paste(pintura(1, W, int(H * .74)), (0, int(H * .26))); im = mistura(im, (32, 70, 90), np.full((H, W), .42)); d = ImageDraw.Draw(im); d.rectangle([0, 0, W, H * .24], fill=(196, 66, 34, 255)); centro(d, W / 2, H * .10, 'RÁDIO & ONDAS', fonte('LiberationSans-Bold', 90), (236, 222, 184, 255), W * .92); centro(d, W / 2, H * .195, 'nº 214 · agosto de 1986', fonte('LiberationSans-Regular', 26), (236, 222, 184, 255), W * .8); [centro(d, W / 2, H * f, t, fonte('LiberationSans-Bold', 40), (240, 214, 110, 255), W * .88) for f, t in ((.80, 'MONTE SUA ANTENA'), (.88, 'OUÇA O QUE NINGUÉM OUVE'))]; return velho(im, 111, .9)
def revista1():
    im = tela('revista1', (206, 178, 150)); W, H = im.size; d = ImageDraw.Draw(im); d.rectangle([0, 0, W, H * .20], fill=(116, 38, 58, 255)); centro(d, W / 2, H * .10, 'MODA & PONTO', fonte('LiberationSerif-Bold', 90), (236, 220, 190, 255), W * .90); d.polygon([(W * .40, H * .34), (W * .60, H * .34), (W * .64, H * .52), (W * .80, H * .88), (W * .20, H * .88), (W * .36, H * .52)], fill=(58, 84, 98, 255), outline=(30, 40, 48, 255)); d.polygon([(W * .40, H * .34), (W * .26, H * .50), (W * .32, H * .53), (W * .41, H * .44)], fill=(58, 84, 98, 255)); d.polygon([(W * .60, H * .34), (W * .74, H * .50), (W * .68, H * .53), (W * .59, H * .44)], fill=(58, 84, 98, 255)); oval(d, W / 2, H * .285, 34, 42, fill=(206, 170, 136, 255), outline=(80, 50, 40, 255)); [d.line([(W * (.24 + .10 * i), H * .86), (W * (.42 + .035 * i), H * .54)], fill=(110, 140, 150, 255), width=3) for i in range(6)]; centro(d, W / 2, H * .94, '12 MOLDES PARA O INVERNO', fonte('LiberationSans-Bold', 34), (74, 30, 40, 255), W * .9); return velho(im, 112, 1.)
def retalho(): # colcha de retalhos
    im = tela('retalho', (150, 130, 100)); W, H = im.size; d = ImageDraw.Draw(im); n = 4; w = W / n; C = [(110, 34, 36), (40, 62, 92), (190, 168, 122), (62, 88, 60), (150, 96, 44), (96, 60, 92), (206, 194, 164), (70, 44, 34)]; r = np.random.default_rng(12)
    for i in range(n):
        for j in range(n):
            a, b = [C[k] for k in r.choice(len(C), 2, replace=False)]; x, y = i * w, j * w; d.rectangle([x, y, x + w, y + w], fill=c4(a)); q = r.integers(4)
            if q == 0: [oval(d, x + (u + .5) * w / 5, y + (v + .5) * w / 5, 7, 7, fill=c4(b)) for u in range(5) for v in range(5)]
            elif q == 1: [d.rectangle([x + u * w / 6, y, x + (u + .5) * w / 6, y + w], fill=c4(b)) for u in range(6)]
            elif q == 2: [d.rectangle([x + u * w / 6, y + v * w / 6, x + (u + 1) * w / 6, y + (v + 1) * w / 6], fill=c4(b)) for u in range(6) for v in range(6) if (u + v) % 2]
            else: [folhagem(d, x + (u + .5) * w / 3, y + (v + .5) * w / 3, r.random() * 6, 20, c4(b), 5) for u in range(3) for v in range(3)]
    for k in range(n + 1): [d.line([(k * w - 7, t), (k * w - 7, t + 9)], fill=(214, 200, 170, 255), width=3) for t in range(0, H, 18)]; [d.line([(t, k * w - 7), (t + 9, k * w - 7)], fill=(214, 200, 170, 255), width=3) for t in range(0, W, 18)]
    return mult(im, .66 + .5 * ruido(W, H, 130, 5, 121))
def biscoito(): # lata redonda
    im = tela('biscoito', (28, 58, 84)); W, H = im.size; c = W / 2; d = ImageDraw.Draw(im); oval(d, c, c, c * .96, c * .96, outline=(196, 154, 74, 255), width=14); oval(d, c, c, c * .62, c * .62, fill=(214, 194, 146, 255), outline=(196, 154, 74, 255), width=10); im.paste(pintura(9, int(W * .50), int(H * .36)), (int(W * .25), int(H * .32))); d = ImageDraw.Draw(im); F = fonte('LiberationSerif-Bold', 56)
    for i, ch in enumerate('BISCOITOS DA SERRA'): a = -pi / 2 + (i - 8.5) * .165; q = Image.new('L', (90, 90), 0); ImageDraw.Draw(q).text((45, 45), ch, 255, F, 'mm'); q = q.rotate(-math.degrees(a + pi / 2), Image.BICUBIC); im.paste((222, 196, 120, 255), (int(c + math.cos(a) * c * .79 - 45), int(c + math.sin(a) * c * .79 - 45)), q)
    d = ImageDraw.Draw(im); centro(d, c, H * .885, 'desde 1931', fonte('LiberationSerif-Italic', 40), (222, 196, 120, 255)); return mistura(im, (88, 60, 40), np.clip((ruido(W, H, 40, 5, 131) - .62) * 4, 0, .7))
def _bloco(k):
    C = [(150, 34, 28), (34, 66, 112), (44, 92, 56), (196, 146, 48)][k % 4]; im = tela(f'bloco{k}', (204, 176, 128)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; im = mult(im, .84 + .3 * ruido(W, H, 60, 3, k) * (.9 + .1 * np.sin(Y * .4))); d = ImageDraw.Draw(im); d.rounded_rectangle([14, 14, W - 14, H - 14], 18, outline=c4(C), width=16); F = fonte('LiberationSerif-Bold', 190); b = ImageDraw.Draw(Image.new('L', (400, 400))).textbbox((200, 200), LETRAS[k], F, 'mm'); d.text((W / 2 - ((b[0] + b[2]) / 2 - 200), H / 2 - ((b[1] + b[3]) / 2 - 200)), LETRAS[k], c4(C), F, 'mm'); return mistura(im, (150, 118, 78), np.clip((ruido(W, H, 12, 4, k + 140) - .62) * 6, 0, .9))
for _k in range(16): globals()[f'bloco{_k}'] = (lambda k=_k: _bloco(k))

def croche(): # toalhinha de croche: rosetas e leques com os furos escuros
    im = tela('croche', (60, 48, 40)); W, H = im.size; d = ImageDraw.Draw(im); L = (206, 194, 164, 255); w = W / 6
    for y in (H - 10, H - 26, H * .56, H * .50): d.line([(0, y), (W, y)], fill=L, width=9)
    for k in range(0, W, 14): d.line([(k, H * .50), (k, H * .56)], fill=L, width=5); d.line([(k, H - 26), (k + 7, H - 10)], fill=L, width=5)
    for i in range(7):
        x = (i + .5) * w; y = H * .76
        for r_ in (12, 26, 40, 48): oval(d, x, y, r_, r_, outline=L, width=6)
        for a in range(12): d.line([(x + math.cos(a * pi / 6) * 12, y + math.sin(a * pi / 6) * 12), (x + math.cos(a * pi / 6) * 48, y + math.sin(a * pi / 6) * 48)], fill=L, width=6)
        [d.line([(x + w / 2 + s * 24, H * .56), (x + w / 2, y), (x + w / 2 + s * 24, H - 26)], fill=L, width=5, joint='curve') for s in (-1, 0, 1)]
        for r_ in (20, 40, 60, 80, 100, 118): d.arc([x - r_, H * .50 - r_ * 1.02, x + r_, H * .50 + r_ * 1.02], 180, 360, fill=L, width=7)
        for a in range(13): q = pi + a * pi / 12; d.line([(x + math.cos(q) * 14, H * .5 + math.sin(q) * 14), (x + math.cos(q) * 118, H * .5 + math.sin(q) * 120)], fill=L, width=5)
    im = im.transpose(Image.FLIP_TOP_BOTTOM); return mistura(mult(im, .80 + .3 * ruido(W, H, 40, 3, 151)), (120, 88, 50), np.clip((ruido(W, H, 70, 4, 152) - .58) * 2, 0, .5))
def capa(): # papel pardo liso e envelhecido (paginas, forros)
    im = tela('capa', (196, 178, 138)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; return velho(mult(im, .86 + .10 * np.sin(Y * 1.4) + .14 * ruido(W, H, 40, 4, 153)), 154, .6)

def tudo():
    for n in REG2: cola(n, globals()[n]())
    d = os.path.join(P.RAIZ, 'assets/moveis'); FOLHA.save(d + '/folha2_2k.webp', quality=86, method=6); FOLHA.resize((1024, 512), Image.LANCZOS).save(d + '/folha2_1k.webp', quality=86, method=6); print({k: os.path.getsize(f'{d}/folha2_{k}.webp') // 1024 for k in ('1k', '2k')}, 'KB')
if __name__ == '__main__': tudo()
