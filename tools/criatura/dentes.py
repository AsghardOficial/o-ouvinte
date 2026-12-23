# dentes compridos demais, tortos, saindo de uma gengiva funda; e as garras dos dedos
import numpy as np
from molde import suave
ND, MD = 10, 8   # cada dente: 10 lados, 8 secoes e a ponta
def loft(centros, eixos_u, eixos_v, ru, rv, n=9, exp=2.6, ponta=.30):
    """tubo por secoes superelipticas; fecha a ponta com um vertice"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); c, s = np.cos(a), np.sin(a); se = lambda x: np.sign(x) * np.abs(x) ** (2 / exp); V, F = [], []
    for k in range(len(centros)): V.append(centros[k] + np.outer(se(c) * ru[k], eixos_u[k]) + np.outer(se(s) * rv[k], eixos_v[k]))
    V = np.concatenate(V); m = len(centros)
    for k in range(m - 1):
        for j in range(n): b = (j + 1) % n; F += [[k * n + j, k * n + b, (k + 1) * n + b], [k * n + j, (k + 1) * n + b, (k + 1) * n + j]]
    if ponta is not None: V = np.concatenate([V, [centros[-1] + (centros[-1] - centros[-2]) * ponta]]); F += [[(m - 1) * n + j, (m - 1) * n + (j + 1) % n, m * n] for j in range(n)]
    return V, np.array(F)
N = lambda v: v / np.linalg.norm(v)
def arcada(info, linha, vao, fi, semente=5):
    """devolve listas de pecas (V, F, tipo, osso, tom) no espaco da cabeca"""
    R = info['casca']; S = lambda f, y: float(R([[np.clip(y, -.128, .118), np.clip(f, -1.88, 1.88)]])[0]); rr = np.random.default_rng(semente); pecas = []
    for cima in (True, False):
        sg = 1 if cima else -1; n = 16; esp_ = .985 if cima else .96; xs = np.linspace(-1, 1, n) + rr.uniform(-.012, .012, n); recuo = .0128 if cima else .0158
        # gengiva: faixa grossa que acompanha a fenda, com um calombo em cada raiz
        nf, nt = 97, 9; G = np.zeros((nf, nt, 3)); 
        for i, s in enumerate(np.linspace(-1.0, 1.0, nf)):
            f = float(fi(s)) * esp_; y0 = linha(s) + sg * (vao(s, sg) + .0050 * (1 - .9 * s ** 4)); r0 = S(f, linha(s)) - recuo; b = np.exp(-(((xs - s) * n / 2) / .30) ** 2).max(); d = np.array([np.sin(f), 0, np.cos(f)])
            for j, t in enumerate(np.linspace(0, 1, nt)):   # t: 0 = na frente em cima (atras do labio), 1 = por dentro
                ang = -.55 + t * (np.pi + 1.1); alt = (.0118 + .0036 * b * (np.sin(ang) ** 2)) * (1 - .62 * abs(s) ** 6); yy = y0 - sg * np.sin(ang) * alt * (1 - .35 * abs(s) ** 6); G[i, j] = np.array([0, 0, .02]) + d * min(r0 + np.cos(ang) * (.0066 + .0022 * b), S(f, yy + sg * .004) - .0045) + np.array([0, yy, 0])
        idx = np.arange(nf * nt).reshape(nf, nt); a, b_, c, e = idx[:-1, :-1].ravel(), idx[1:, :-1].ravel(), idx[1:, 1:].ravel(), idx[:-1, 1:].ravel(); F = np.concatenate([np.stack([a, b_, c], 1), np.stack([a, c, e], 1)]); F = F if cima else F[:, ::-1]; pecas.append((G.reshape(-1, 3), F, 'gengiva', cima, 1.))
        # dentes de gente, grandes demais e com a raiz de fora (a gengiva recuou): incisivos chatos, canino, pre-molares e molares; tortos, encavalados, um quebrado, um faltando
        LAR = (.0131, .0106, .0121, .0109, .0106, .0156, .0150, .0140) if cima else (.0086, .0094, .0108, .0110, .0112, .0166, .0160, .0150); TIPO = 'iicppmmm'; falta = {(-1, 3)} if cima else {(1, 2)}; quebra = {(1, 1)} if cima else {(-1, 1)}
        for lado in (-1, 1):
            fl = abs(float(fi(lado))) * esp_; f = (.0006 + rr.uniform(-.0008, .0008)) * lado / .12
            for k_, lg in enumerate(LAR):
                r_ = S(f, linha(np.clip(f / fl, -1, 1))) - recuo; da = lg * .5 / max(r_, .03); f += lado * da; s = f / fl
                if abs(s) > 1.02: break
                if (lado, k_) in falta: f += lado * da * .8; continue
                tp = TIPO[k_]; w = lg * .5 * rr.uniform(1.02, 1.15); L = {'i': .0262, 'c': .0300, 'p': .0236, 'm': .0196}[tp] * (1. if cima else .96) * rr.uniform(.92, 1.12); L = min(L, (1.45 if cima else 1.05) * vao(s) + rr.uniform(.0075, .0115)); L *= .52 if (lado, k_) in quebra else 1.; dp = w * {'i': .62, 'c': .86, 'p': 1.12, 'm': 1.02}[tp]
                y0 = linha(s) + sg * (vao(s, sg) + .0030 * (1 - .4 * s * s)); d = np.array([np.sin(f), 0, np.cos(f)]); tg = np.array([np.cos(f), 0, -np.sin(f)]); base = np.array([0, 0, .02]) + d * (r_ + rr.uniform(-.0022, .0018) - (.0022 if tp == 'i' and k_ == 1 else 0)) + [0, y0 + sg * rr.uniform(-.0012, .0012), 0]
                tomba, fora, tor = rr.normal(0, .070), rr.normal(.06 if cima else .05, .05), rr.normal(0, .15); dir_ = N(np.array([0, -sg, 0]) + tg * tomba + d * fora); u = N(tg * np.cos(tor) + d * np.sin(tor)); u = N(u - dir_ * (u @ dir_)); v = np.cross(dir_, u); q = np.array([-.12, .10, .30, .50, .68, .84, .95, 1.0]); curva = rr.uniform(.04, .10)
                pw, pd, pt = {'i': ([.70, .76, .83, .93, .99, 1.0, .985, .90], [.80, .92, 1.0, .92, .72, .46, .30, .22], .04), 'c': ([.72, .78, .87, .97, 1.0, .84, .55, .30], [.78, .90, 1.0, .96, .82, .60, .38, .22], .22), 'p': ([.76, .82, .90, .98, 1.0, .97, .90, .74], [.70, .80, .92, 1.0, 1.0, .88, .68, .46], .10), 'm': ([.84, .88, .93, .98, 1.0, .99, .95, .86], [.74, .82, .92, 1.0, 1.02, .98, .90, .74], -.06)}[tp]; pw, pd = np.array(pw), np.array(pd)
                if (lado, k_) in quebra: pw, pd = np.minimum(pw, .86) * [1, 1, 1, 1, 1, .96, .80, .50], np.maximum(pd, .55) * [1, 1, 1, 1, 1, .92, .74, .46]; pt = .5
                C = [base + dir_ * (L * x) - d * (curva * L * x * x) for x in q]
                for k, c in enumerate(C):   # por baixo do labio o dente recua (nao fura a pele)
                    e = c - [0, 0, .02]; fc = np.arctan2(e[0], e[2]); rc = np.hypot(e[0], e[2]); passa = -sg * (c[1] - linha(s)) - vao(s, -sg); lm = S(fc, c[1]) - dp * pd[k] - .0032
                    if (passa > -.002 or sg * (c[1] - linha(s)) > vao(s, sg) - .002) and rc > lm: C[k] = np.array([np.sin(fc) * lm, c[1], .02 + np.cos(fc) * lm])
                V, F = loft(C, [u] * MD, [v] * MD, w * pw, dp * pd, ND, 2.6 if tp != 'c' else 2.2, pt); pecas.append((V, F if (np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]]) @ (V[F[0]].mean(0) - C[0])) > 0 else F[:, ::-1], 'dente', cima, rr.uniform(.72, 1.05))); f += lado * da
    return pecas
MF = 9   # secoes de cada fio (pele esticada ou baba) entre o labio de cima e o de baixo
def fios(info, linha, vao, fi, semente=9):
    """tiras de pele que ainda seguram o rasgo da bochecha e fios de baba entre os dentes: presas em cima e embaixo, esticam quando a boca abre. Devolve (V, F, tipo)"""
    R = info['casca']; S = lambda f, y: float(R([[np.clip(y, -.128, .118), np.clip(f, -1.88, 1.88)]])[0]); rr = np.random.default_rng(semente); o = []; t = np.linspace(0, 1, MF)
    def ponto(s, y, rec): f = float(fi(s)); r = S(f, y) - rec; return np.array([np.sin(f) * r, y, .02 + np.cos(f) * r]), np.array([np.sin(f), 0, np.cos(f)]), np.array([np.cos(f), 0, -np.sin(f)])
    for a, b, r in ((-.60, -.655, .0024), (-.70, -.690, .0030), (-.765, -.80, .0019), (-.835, -.825, .0034), (-.90, -.925, .0026), (-.955, -.95, .0030)):
        p0, d, tg = ponto(a, linha(a) + vao(a, 1) + .0030, .0012); p1, _, _ = ponto(b, linha(b) - vao(b, -1) - .0030, .0012); e = N(p1 - p0); u = N(tg - e * (tg @ e)); v = np.cross(e, u); C = [p0 + (p1 - p0) * x - d * .0032 * np.sin(np.pi * x) for x in t]; k = .30 + .70 * np.abs(2 * t - 1) ** 1.7; V, F = loft(C, [u] * MF, [v] * MF, r * k * 1.5, r * k * .62, 6, 2.0, None); o.append((V, F, 'fio'))
    for a, b, r, rec in ((-.44, -.36, .00042, .0050), (-.13, -.19, .00034, .0060), (.03, -.02, .00050, .0045), (.24, .31, .00036, .0060), (.55, .50, .00052, .0040)):
        p0, d, tg = ponto(a, linha(a) + vao(a, 1) * .55, rec); p1, _, _ = ponto(b, linha(b) - vao(b, -1) * .98, rec * .45); e = N(p1 - p0); u = N(tg - e * (tg @ e)); v = np.cross(e, u); C = [p0 + (p1 - p0) * x - tg * .0010 * np.sin(np.pi * x) for x in t]; k = .55 + 1.1 * np.abs(2 * t - 1) ** 3 + .9 * np.exp(-((t - rr.uniform(.45, .75)) / .09) ** 2); V, F = loft(C, [u] * MF, [v] * MF, r * k, r * k, 5, 2.0, None); o.append((V, F, 'baba'))
    c = []
    for V, F, tp in o: q = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); n = 6 if tp == 'fio' else 5; m = V.reshape(MF, n, 3).mean(1); g = V[F].mean(1); i = np.clip(((F.min(1)) // n), 0, MF - 1); c.append((V, F if (q * (g - m[i])).sum() > 0 else F[:, ::-1], tp))
    return c
LINGUA = [(0, -.0590, .046), (0, -.0600, .0775), (0, -.0625, .1040)]    # raiz, meio e ponta: os tres ossos da lingua, no espaco da cabeca
def lingua(na=26, n=14):
    """lingua comprida e pontuda, deitada no fundo da boca. Devolve V, F, t (0 = raiz, 1 = ponta) e a (0 = por cima, 1 = por baixo) de cada vertice"""
    V, T, A = [], [], []; th = np.linspace(0, 2 * np.pi, n, endpoint=False)
    for t in np.linspace(0, 1, na):
        w = .0200 * (1 - .22 * t) * np.sqrt(max(1 - t ** 3.4, 0)) + .0008; h = .0078 * (1 - .40 * t) * np.sqrt(max(1 - t ** 5, 0)) + .0007; c, s = np.cos(th), np.sin(th); x = np.sign(c) * np.abs(c) ** .92 * w; y = s * h
        y = y - np.where(s > 0, .0024 * np.exp(-(x / (.26 * w + 1e-6)) ** 2) * (1 - t) ** .5, 0) + .0006 * np.sin(t * 46 + x * 160) * (s > 0) * (1 - t); V.append(np.stack([x, y + np.interp(t, [0, .38, .70, 1], [-.0590, -.0590, -.0622, -.0660]), np.full(n, .040 + .086 * t)], 1)); T.append(np.full(n, t)); A.append((1 - s) / 2)
    V, T, A = map(np.concatenate, (V, T, A)); F = []
    for k in range(na - 1):
        for j in range(n): b = (j + 1) % n; F += [[k * n + j, (k + 1) * n + b, k * n + b], [k * n + j, (k + 1) * n + j, (k + 1) * n + b]]
    m = len(V); V = np.concatenate([V, V[-n:].mean(0)[None] + [0, 0, .0012]]); T = np.append(T, 1.); A = np.append(A, .5); F += [[m - n + j, m, m - n + (j + 1) % n] for j in range(n)]; F = np.array(F); q = np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]]) @ (V[F[0]].mean(0) - V[:n].mean(0)); return V, F if q > 0 else F[:, ::-1], T, A
def garra(base, dir_, dorso, L, r, curva=.35, n=8):
    """garra curva: base (m), direcao do dedo, dorso (para cima da unha)"""
    dir_ = N(np.asarray(dir_, float)); v = N(np.asarray(dorso, float) - dir_ * (np.asarray(dorso, float) @ dir_)); u = np.cross(v, dir_); q = np.array([-.22, .0, .2, .42, .64, .84, .97]); C = [np.asarray(base) + dir_ * (L * x) - v * (curva * L * max(x, 0) ** 2) for x in q]; V, F = loft(C, [u] * 7, [v] * 7, r * np.array([.42, .86, .97, .80, .56, .30, .10]), r * np.array([.34, .68, .76, .62, .44, .25, .09]), n, 2.1)
    return V, F if (np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]]) @ (V[F[0]].mean(0) - C[0])) > 0 else F[:, ::-1]
