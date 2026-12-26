#!/usr/bin/env python3
"""Os 16 desenhos de pelo da sobrancelha (editor de rosto): cada fio e desenhado um por um, com a raiz mais grossa e a ponta fina.

Uma imagem so (2 colunas x 8 linhas de 512 x 128). Em cada quadro, da esquerda para a direita: do comeco da sobrancelha (perto do nariz) ate a ponta;
de cima para baixo: a borda de cima e a de baixo. O tamanho, o arco e o lugar sao conta do jogo (motor/20_sobrancelha.js); aqui e so o pelo.
RGB = claro e escuro de cada fio (o jogo multiplica pela cor do cabelo); A = onde ha pelo.
Uso:  python3 tools/pessoa/sobrancelha.py   -> assets/pessoa/tex/{1k,512}/sobrancelha.webp (e o tamanho em pessoa.json)
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as borra
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'pessoa'); NOME = 'sobrancelha'
LC, AC, SS = 512, 128, 4; T0, T1, SM = -.05, 1.07, 1.4; COMP, MEIA = 47., 4.5  # comprimento e meia largura naturais (mm); s vai de -SM (baixo) a SM (cima)
PX = LC / ((T1 - T0) * COMP); PY = AC / (2 * SM * MEIA)
sv = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def perfil(nome):
    """borda de cima, borda de baixo (em meias larguras) por t"""
    corpo = lambda t, a, b, c: np.interp(t, [0, .06, .30, .62, .86, 1], [a * .62, a * .90, b, b * .82, c * 1.5, c * .55])
    return {'fina': (lambda t: corpo(t, .46, .46, .16), lambda t: corpo(t, .50, .42, .14)), 'grossa': (lambda t: corpo(t, 1.18, 1.26, .46), lambda t: corpo(t, 1.22, 1.12, .40)),
            'desenhada': (lambda t: np.interp(t, [0, .10, .60, 1], [.62, .84, .84, .06]), lambda t: np.interp(t, [0, .10, .55, 1], [.98, .92, .62, .10])), 'lapis': (lambda t: np.interp(t, [0, .10, .60, 1], [.60, .80, .76, .04]), lambda t: np.interp(t, [0, .10, .55, 1], [.90, .84, .54, .08])),
            'esfumada': (lambda t: corpo(t, .92, .92, .24), lambda t: corpo(t, 1.02, .84, .20)), 'raspada': (lambda t: corpo(t, .85, .85, .30), lambda t: corpo(t, .95, .80, .26))}.get(nome, (lambda t: corpo(t, .92, .98, .30), lambda t: corpo(t, 1.04, .90, .26)))

def quadro(nome, semente):
    rnd = np.random.default_rng(semente); W, H = LC * SS, AC * SS; A = Image.new('L', (W, H), 0); C = Image.new('L', (W, H), 100); da, dc = ImageDraw.Draw(A), ImageDraw.Draw(C); up, dn = perfil(nome); raiz = np.zeros((H, W), np.float32)
    n = dict(fina=170, desenhada=330, penteada=240, falhada=250, emendada=330, esfumada=300, baguncada=270, rala=92, grossa=440, lapis=230, raspada=620).get(nome, 300); base = dict(fina=.30, desenhada=.50, penteada=.26, falhada=.16, esfumada=.38, baguncada=.24, rala=.05, grossa=.46, lapis=.92, raspada=.20).get(nome, .34); solto = dict(desenhada=.45, lapis=.5, fina=.55, baguncada=3.6, penteada=.8, rala=1.5).get(nome, 1.)
    falha = [(rnd.uniform(.16, .92), rnd.uniform(-.8, .8), rnd.uniform(.030, .062), rnd.uniform(.45, .95)) for _ in range(11)] if nome == 'falhada' else []
    riscos = {'risco': [(.695, .031)], 'riscos': [(.635, .026), (.745, .026)]}.get(nome, []); fios = []
    q = lambda t, s: ((t - T0) / (T1 - T0) * W, (SM - s) / (2 * SM) * H)
    while len(fios) < n:
        t = rnd.uniform(0, .965) ** (.92 if nome != 'esfumada' else .80); s = rnd.uniform(-1, 1); p = 1.
        if nome == 'emendada' and t < .20: p = .42 + .5 * sv(.10, .20, t)
        if nome == 'esfumada': p = .16 + .84 * sv(.10, .42, t)
        if any(((t - a) / c) ** 2 + ((s - b) / d) ** 2 < 1 for a, b, c, d in falha): p = .05
        if rnd.random() > p * (1 - .45 * abs(s) ** 3): continue
        topo, baixo = float(up(t)), float(dn(t)); y = s * (topo if s > 0 else baixo) * .86
        # para onde o fio cresce (graus; 0 = para a ponta, 90 = para cima): no comeco para cima, no meio os de baixo sobem e os de cima descem, na ponta deitados
        a0 = np.interp(t, [0, .07, .18, .40, .70, 1], [88, 76, 58, 34, 15, 4]); a1 = np.interp(t, [0, .07, .18, .40, .70, 1], [82, 66, 38, 4, -10, -6]); k = float(sv(-.55, .75, s)); ang = a0 * (1 - k) + a1 * k; comp = np.interp(t, [0, .12, .45, .80, 1], [5.4, 7.0, 7.4, 6.2, 4.2]) * rnd.uniform(.70, 1.12); curva = -rnd.uniform(4, 22)
        if nome == 'penteada': ang = np.interp(t, [0, .1, .5, 1], [92, 80, 54, 22]) + (1 - k) * 4; comp *= 1.12; curva = -rnd.uniform(0, 14)
        if nome in ('desenhada', 'lapis'): comp *= .80
        if nome == 'fina': comp *= .62; ang *= .72
        if nome == 'grossa': comp *= 1.10
        if nome == 'raspada': comp = rnd.uniform(.5, 1.3); curva = 0
        if nome == 'emendada' and t < .20: ang += rnd.uniform(-34, 26); comp *= .72
        if nome == 'baguncada': comp *= rnd.uniform(.8, 1.45); curva += rnd.normal(0, 26)
        ang += rnd.normal(0, 7.5 * solto)
        # a ponta do fio nunca passa muito da borda (os de cima sao mais curtos) nem do fim da sobrancelha
        teto = min(SM * .97, dict(baguncada=1.36, penteada=1.34).get(nome, float(np.interp(t, [0, .10, .5, 1], [.98, 1.14, 1.08, .55])) * max(topo, .5) + rnd.uniform(0, .13))); sob = np.sin(np.radians(ang + curva * .5)); comp = min(comp, max(1.7, (teto - y) * MEIA / max(sob, .05))) if sob > .05 else comp; comp = min(comp, max(1.6, (1.045 - t) * COMP / max(.2, np.cos(np.radians(ang + curva * .5))))); larg = rnd.uniform(.17, .26) * dict(rala=.92, fina=.90, raspada=.95, grossa=1.12, baguncada=1.05).get(nome, 1.); luz = float(np.clip(rnd.normal(.52, .17), .22, .95)); fios.append((rnd.random(), t, y, ang, comp, curva, larg, luz))
    for _, t, y, ang, comp, curva, larg, luz in sorted(fios):
        m = 9; x, h = t * COMP, y * MEIA; pts = []; a = np.radians(ang)
        for i in range(m + 1): pts.append((x, h)); a2 = a + np.radians(curva) * (i / m); x += np.cos(a2) * comp / m; h += np.sin(a2) * comp / m
        esq, dir_ = [], []
        for i, (x, h) in enumerate(pts):
            b = pts[min(i + 1, m)]; c = pts[max(i - 1, 0)]; dx, dy = b[0] - c[0], b[1] - c[1]; l = np.hypot(dx, dy) or 1; u = i / m; e = larg / 2 * (.72 + .28 * min(1, u * 5)) * (1 - u) ** .62 + .012; nx, ny = -dy / l * e, dx / l * e; esq.append(q((x + nx) / COMP, (h + ny) / MEIA)); dir_.append(q((x - nx) / COMP, (h - ny) / MEIA))
        pol = esq + dir_[::-1]; da.polygon(pol, fill=255); dc.polygon(pol, fill=int(255 * luz)); X, Y = q((pts[1][0] + pts[3][0]) / 2 / COMP, (pts[1][1] + pts[3][1]) / 2 / MEIA); X, Y = int(X), int(Y)
        if 0 <= X < W and 0 <= Y < H: raiz[Y, X] += 1
    a = np.asarray(A, np.float32) / 255; c = np.asarray(C, np.float32) / 255; red = lambda z: z.reshape(AC, SS, LC, SS).mean((1, 3)); peso = red(a); c = red(c * a) / np.maximum(peso, 1e-3); r = red(raiz) * SS * SS
    d = borra(r, (.95 * PY, 1.5 * PX)); d /= max(1e-6, np.quantile(d[d > d.max() * .15], .72)); chao = np.clip(d, 0, 1) ** 1.25 * base
    if nome in ('lapis', 'desenhada'):  # (borda certinha, como lapis e pinca)
        tt = T0 + (np.arange(LC) + .5) / LC * (T1 - T0); ss = SM - (np.arange(AC) + .5) / AC * 2 * SM; cima, embaixo = up(tt) * .98, dn(tt) * .98; mac = .10 if nome == 'lapis' else .20; f = sv(0, mac, cima[None] - ss[:, None]) * sv(0, mac, embaixo[None] + ss[:, None]) * (sv(-.005, .10, tt) * (1 - sv(.965, 1.0, tt)))[None]; chao = f * base * (.62 + .38 * sv(0, .22, tt))[None]; peso = peso * (.12 + .88 * borra(f, 1.6))
    alfa = peso + (1 - peso) * chao; cor = (c * peso + .46 * (1 - peso) * chao) / np.maximum(alfa, 1e-3)
    for tc, l in riscos:  # o risco da navalha: inclinado, bem limpo
        tt = T0 + (np.arange(LC) + .5) / LC * (T1 - T0); ss = SM - (np.arange(AC) + .5) / AC * 2 * SM; d = np.abs(tt[None] - tc + ss[:, None] * .034); alfa = alfa * sv(l * .40, l * .62, d)
    if nome == 'raspada': alfa *= .62
    return np.clip(alfa, 0, 1), np.clip(np.where(alfa > .02, cor, .40), 0, 1)

def natural():
    """o primeiro quadro: o mesmo pelo da sobrancelha que o jogo ja tinha, esticado no quadro (quem so mexe no arco nao ve o pelo trocar)"""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import struct; b = open(os.path.join(RAIZ, 'corpo_alta.bin'), 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); m = [q for q in h['malhas'] if q['nome'] == 'sobr'][0]; o = 8 + n; s = m['secoes']
    P = np.frombuffer(b, np.uint16, m['vertices'] * 3, o + s['posicao'][0]).reshape(-1, 3) / 65535 * m['ext'] + m['min']; U = np.frombuffer(b, np.uint16, m['vertices'] * 2, o + s['uv'][0]).reshape(-1, 2) / 65535 * m['uvExt'] + m['uvMin']; l = P[:, 0] > 0; P, U = P[l] * 1000, U[l]
    from scipy.interpolate import LinearNDInterpolator as Li, NearestNDInterpolator as Ne
    import importlib.util as iu; tt = T0 + (np.arange(LC) + .5) / LC * (T1 - T0); ss = SM - (np.arange(AC) + .5) / AC * 2 * SM; X = 11.5 + 43.25 * tt; y = linha(tt); XX = np.broadcast_to(X, (AC, LC)); YY = y[None] + ss[:, None] * MEIA; uv = np.stack([Li(P[:, :2], U[:, k])(XX, YY) for k in (0, 1)], -1); im = np.asarray(Image.open(os.path.join(RAIZ, 'tex/1k/pelos.webp')).convert('RGBA'), np.float32) / 255
    from scipy.ndimage import map_coordinates as mc; fora = np.isnan(uv).any(-1); uv = np.nan_to_num(uv, nan=.99); c = [(1 - uv[..., 1]) * im.shape[0] - .5, uv[..., 0] * im.shape[1] - .5]; a = mc(im[..., 3], c, order=1, mode='nearest') * ~fora; g = mc(im[..., :3].mean(-1), c, order=1, mode='nearest'); return a, np.where(a > .02, np.clip(g, 0, 1), .40)
def linha(t, arco=4.3, tp=.665, yi=1608.5, yo=1610.5): p = np.log(.5) / np.log(tp); return yi + (yo - yi) * t + arco * np.sin(np.pi * np.clip(t, 0, 1) ** p)

NOMES = ['natural', 'cheia', 'fina', 'desenhada', 'penteada', 'falhada', 'risco', 'riscos', 'emendada', 'esfumada', 'baguncada', 'rala', 'grossa', 'lapis', 'raspada', 'nenhuma']
if __name__ == '__main__':
    F = np.zeros((AC * 8, LC * 2, 4), np.float32); F[..., :3] = .40
    for i, nome in enumerate(NOMES):
        if nome == 'nenhuma': continue
        a, c = natural() if nome == 'natural' else quadro(nome, 40 + i); y, x = i // 2 * AC, i % 2 * LC; a = a * np.minimum(1, np.minimum(np.arange(AC), np.arange(AC)[::-1]) / 2.)[:, None] * np.minimum(1, np.minimum(np.arange(LC), np.arange(LC)[::-1]) / 2.)[None]; F[y:y + AC, x:x + LC, 3] = a; F[y:y + AC, x:x + LC, :3] = c[..., None]
    im = Image.fromarray(np.round(F * 255).astype(np.uint8), 'RGBA'); pj = os.path.join(RAIZ, 'pessoa.json'); j = json.load(open(pj)); j['tex'][NOME] = {}
    for niv, t in (('1k', 1024), ('512', 512)):
        p = os.path.join(RAIZ, 'tex', niv, NOME + '.webp'); k = im if t == 1024 else im.resize((t, t), Image.BOX); k.save(p, quality=62, alpha_quality=80, method=6, exact=True); j['tex'][NOME][niv] = os.path.getsize(p); print(niv, os.path.getsize(p) // 1024, 'KB')
    json.dump(j, open(pj, 'w'), separators=(',', ':'))
    if len(sys.argv) > 1: fundo = np.array([.80, .62, .52]); a = F[..., 3:4] * .92; v = fundo * (1 - a) + F[..., :3] * np.array([.34, .23, .17]) * a; Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).resize((2048, 2048), Image.LANCZOS).save(sys.argv[1], quality=90)
