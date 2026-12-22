# dentes compridos demais, tortos, saindo de uma gengiva funda; e as garras dos dedos
import numpy as np
from molde import suave
def loft(centros, eixos_u, eixos_v, ru, rv, n=9, exp=2.6, ponta=True):
    """tubo por secoes superelipticas; fecha a ponta com um vertice"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); c, s = np.cos(a), np.sin(a); se = lambda x: np.sign(x) * np.abs(x) ** (2 / exp); V, F = [], []
    for k in range(len(centros)): V.append(centros[k] + np.outer(se(c) * ru[k], eixos_u[k]) + np.outer(se(s) * rv[k], eixos_v[k]))
    V = np.concatenate(V); m = len(centros)
    for k in range(m - 1):
        for j in range(n): b = (j + 1) % n; F += [[k * n + j, k * n + b, (k + 1) * n + b], [k * n + j, (k + 1) * n + b, (k + 1) * n + j]]
    if ponta: V = np.concatenate([V, [centros[-1] + (centros[-1] - centros[-2]) * .30]]); F += [[(m - 1) * n + j, (m - 1) * n + (j + 1) % n, m * n] for j in range(n)]
    return V, np.array(F)
N = lambda v: v / np.linalg.norm(v)
def arcada(info, linha, vao, fi_boca, semente=5):
    """devolve listas de pecas (V, F, tipo, osso, tom) no espaco da cabeca"""
    R = info['casca']; S = lambda f, y: float(R([[np.clip(y, -.128, .118), np.clip(f, -1.88, 1.88)]])[0]); rr = np.random.default_rng(semente); pecas = []
    for cima in (True, False):
        sg = 1 if cima else -1; n = 29 if cima else 25; fl = fi_boca * (.945 if cima else .92); xs = np.linspace(-1, 1, n) + rr.uniform(-.012, .012, n); recuo = .0100 if cima else .0135
        # gengiva: faixa grossa que acompanha a fenda, com um calombo em cada raiz
        nf, nt = 97, 9; G = np.zeros((nf, nt, 3)); 
        for i, s in enumerate(np.linspace(-1.0, 1.0, nf)):
            f = s * fl * 1.0; y0 = linha(s) + sg * (vao(s) + .0065 * (1 - .9 * s ** 4)); r0 = S(f, linha(s)) - recuo; b = np.exp(-(((xs - s) * n / 2) / .30) ** 2).max(); d = np.array([np.sin(f), 0, np.cos(f)])
            for j, t in enumerate(np.linspace(0, 1, nt)):   # t: 0 = na frente em cima (atras do labio), 1 = por dentro
                ang = -.55 + t * (np.pi + 1.1); alt = (.0085 + .0030 * b * (np.sin(ang) ** 2)) * (1 - .62 * abs(s) ** 6); yy = y0 - sg * np.sin(ang) * alt * (1 - .35 * abs(s) ** 6); G[i, j] = np.array([0, 0, .02]) + d * min(r0 + np.cos(ang) * (.0052 + .0016 * b), S(f, yy + sg * .004) - .0045) + np.array([0, yy, 0])
        idx = np.arange(nf * nt).reshape(nf, nt); a, b_, c, e = idx[:-1, :-1].ravel(), idx[1:, :-1].ravel(), idx[1:, 1:].ravel(), idx[:-1, 1:].ravel(); F = np.concatenate([np.stack([a, b_, c], 1), np.stack([a, c, e], 1)]); F = F if cima else F[:, ::-1]; pecas.append((G.reshape(-1, 3), F, 'gengiva', cima, 1.))
        for i, s in enumerate(xs):
            f = s * fl; ap = 1 - abs(s) ** 3; frente = np.exp(-(s / .30) ** 2); canino = np.exp(-((abs(s) - .36) / .07) ** 2); L = (.021 + .011 * ap + .013 * canino + rr.uniform(-.008, .010)) * (1. if cima else .92); L = min(L * (.55 + .45 * ap), 2 * vao(s) + rr.uniform(.0005, .0045)); w = (.0039 + .0010 * frente + .0009 * canino + rr.uniform(-.0008, .0009)) * (1 - .30 * abs(s) ** 4); dp = w * rr.uniform(.66, .95)
            y0 = linha(s) + sg * (vao(s) + .0045 * (1 - .4 * s * s)); d = np.array([np.sin(f), 0, np.cos(f)]); tg = np.array([np.cos(f), 0, -np.sin(f)]); r0 = S(f, linha(s)) - recuo; base = np.array([0, 0, .02]) + d * (r0 + rr.uniform(-.001, .0015)) + [0, y0, 0]
            tomba, fora, tor = rr.normal(0, .11), rr.normal(.02 if cima else .0, .07), rr.normal(0, .28); dir_ = N(np.array([0, -sg, 0]) + tg * tomba + d * fora); u = N(tg * np.cos(tor) + d * np.sin(tor)); u = N(u - dir_ * (u @ dir_)); v = np.cross(dir_, u); q = np.array([-.10, .12, .32, .54, .74, .90, .975]); curva = rr.uniform(.05, .16)
            chato = frente > .45 and rr.random() < .25; pw = np.array([.80, 1.0, 1.02, .93, .76, .52, .30]) if not chato else np.array([.78, .98, 1.04, 1.02, .97, .88, .62]); pd = np.array([.95, 1.0, .92, .74, .54, .34, .20])
            C = [base + dir_ * (L * x) - d * (curva * L * x * x) for x in q]
            for k, c in enumerate(C):   # por baixo do labio o dente recua (nao fura a pele)
                e = c - [0, 0, .02]; fc = np.arctan2(e[0], e[2]); rc = np.hypot(e[0], e[2]); fora = abs(c[1] - linha(s)) - vao(s); lim = S(fc, c[1]) - dp * pd[k] - .0032
                if fora > -.002 and rc > lim: C[k] = np.array([np.sin(fc) * lim, c[1], .02 + np.cos(fc) * lim])
            V, F = loft(C, [u] * 7, [v] * 7, w * pw, dp * pd * 1.0, 8, 2.4); pecas.append((V, F if (np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]]) @ (V[F[0]].mean(0) - C[0])) > 0 else F[:, ::-1], 'dente', cima, rr.uniform(.72, 1.05)))
    return pecas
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
