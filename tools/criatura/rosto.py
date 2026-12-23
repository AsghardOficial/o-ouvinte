# escultura do rosto por codigo, no espaco da cabeca (metros, origem na junta da cabeca).
# 1) as orbitas, o nariz e a boca do rosto humano viram pele lisa (membrana); 2) forma de caveira por baixo da pele; 3) boca nova: uma fenda larga sem labios, com os dentes a mostra; 4) orelhas
import numpy as np, mh, collections
import scipy.sparse as sp, scipy.sparse.linalg as sl
from molde import suave
from scipy.ndimage import gaussian_filter
from scipy.interpolate import RegularGridInterpolator, griddata
G = lambda P, c, r: np.exp(-(((P - np.asarray(c)) / np.asarray(r)) ** 2).sum(1))
def mascara(m, nome, lim=.10, topo=.55):  # regiao mexida por um alvo do MakeHuman (0..1), no L0
    a = mh.alvo(nome); w = np.zeros(len(m.V0)); k = np.linalg.norm(a[1], axis=1); w[a[0]] = k / k.max(); return suave(lim, topo, w)
class Malha:  # vizinhanca e aneis de uma malha de quads
    def __init__(s, F, n):
        e = np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1); s.u = np.unique(e, axis=0); s.n = n; s.F = F; s.viz = collections.defaultdict(set)
        for x, y in s.u.tolist(): s.viz[x].add(y); s.viz[y].add(x)
        A = sp.coo_matrix((np.ones(len(s.u) * 2), (np.r_[s.u[:, 0], s.u[:, 1]], np.r_[s.u[:, 1], s.u[:, 0]])), (n, n)).tocsr(); g = np.maximum(np.asarray(A.sum(1)).ravel(), 1); s.L = sp.identity(n) - sp.diags(1 / g) @ A
    def aneis(s, ini, k):
        a = {ini}; t = {ini}; o = [a]
        for _ in range(k): x = set().union(*[s.viz[v] for v in a]) - t; t |= x; a = x; o.append(a)
        return o
    def laco(s, anel):  # vertices do anel em ordem
        a = set(anel); v = min(a); o = [v]; usado = {v}
        while True:
            p = [w for w in s.viz[o[-1]] if w in a and w not in usado]
            if not p: break
            o.append(p[0]); usado.add(p[0])
        return o
    def membrana(s, P, livres, grau=2):  # os vertices livres viram uma membrana lisa presa na pele em volta
        f = np.zeros(s.n, bool); f[list(livres)] = True; Q = s.L if grau == 1 else s.L @ s.L; Q = Q.tocsr()
        # so as linhas perto importam
        A = Q[f][:, f].tocsc(); B = Q[f][:, ~f]; P = P.copy(); lu = sl.splu(A.astype(np.float64)); P[f] = lu.solve(-(B @ P[~f])); return P
def regioes(m, M, P):  # P no espaco da cabeca (L0)
    r = {}; meio = lambda c: min(c, key=lambda v: P[v][2])
    for L, s in (('E', -1), ('D', 1)): r['olho' + L] = M.aneis(meio([v for v in M.viz if abs(P[v][0] - s * .0415) < .02 and abs(P[v][1] - .054) < .02 and .06 < P[v][2] < .135]), 25)
    fundo = meio([v for v in M.viz if abs(P[v][0]) < .004 and -.05 < P[v][1] < -.03 and 0 < P[v][2] < .12]); r['boca'] = M.aneis(fundo, 30); r['lacos'] = lacos_boca(M, P, fundo)
    w = mascara(m, 'nose/nose-trans-forward', 0, 1); r['nariz'] = set(np.where(w > .06)[0].tolist()); return r
def lacos_boca(M, P, fundo):
    """os 19 lacos fechados de 38 vertices, do fundo da boca (0) ate a pele em volta dos labios (18); o 10 e a beirada"""
    fv = collections.defaultdict(set)
    for k, q in enumerate(M.F.tolist()):
        for v in q: fv[v].add(k)
    def segue(a, b):
        o = [a, b]
        while len(o) < 60:
            c = [w for w in M.viz[b] if w != a and not (fv[w] & fv[a] & fv[b])]
            if len(M.viz[b]) != 4 or len(c) != 1: return None
            a, b = b, c[0]
            if b == o[0]: return o
            o.append(b)
    dist = {fundo: 0}; f = [fundo]
    while f:
        n = []
        for v in f:
            for w in M.viz[v]:
                if w not in dist: dist[w] = dist[v] + 1; n.append(w)
        f = n if len(dist) < 2600 else []
    v = {}
    for a in [a for a in M.viz if abs(P[a][0]) < 1e-4 and -.13 < P[a][1] < .08 and P[a][2] > 0]:
        for b in M.viz[a]:
            if P[b][0] > 1e-4:
                l = segue(a, b)
                if l and len(l) == 38: v.setdefault(frozenset(l), l)
    l = sorted(v.values(), key=lambda l: np.mean([dist.get(x, 99) for x in l])); assert len(l) == 19, len(l)
    # alinha os indices: o vertice j de um laco e vizinho do vertice j do laco seguinte; 0 = canto esquerdo (-x), 19 = canto direito, 1..18 por cima
    b = np.array(l[10]); i = int(np.argmin(P[b][:, 0])); b = np.roll(b, -i); b = b if P[b[1:19]][:, 1].mean() > P[b[20:]][:, 1].mean() else np.r_[b[:1], b[1:][::-1]]; o = {10: b.tolist()}
    for passo in (1, -1):
        for k in (range(11, 19) if passo > 0 else range(9, -1, -1)): a = o[k - passo]; c = set(l[k]); o[k] = [next(w for w in M.viz[v] if w in c) for v in a]; assert len(set(o[k])) == 38
    return [o[k] for k in range(19)]
def casca(P, F, y0=-.13, y1=.12, n=(84, 141)):
    """raio da pele do rosto em volta do eixo vertical (x=0, z=.02), numa grade (y, fi)"""
    ys = np.linspace(y0, y1, n[0]); fs = np.linspace(-1.9, 1.9, n[1]); d = P - [0, 0, .02]; fi = np.arctan2(d[:, 0], d[:, 2]); r = np.hypot(d[:, 0], d[:, 2]); g = np.zeros(n); w = np.zeros(n); c = np.stack([fi, P[:, 1], r], 1)[F]; ok = (np.abs(c[:, :, 0]).max(1) < 1.95) & (c[:, :, 1].min(1) > y0 - .02) & (c[:, :, 1].max(1) < y1 + .02) & (np.ptp(c[:, :, 0], axis=1) < .6); c = c[ok]
    t = np.linspace(0, 1, 6); 
    for a in t:
        for b in t:
            q = (c[:, 0] * (1 - a) + c[:, 1] * a) * (1 - b) + (c[:, 3] * (1 - a) + c[:, 2] * a) * b; i = ((q[:, 1] - y0) / (y1 - y0) * (n[0] - 1)).round().astype(int); j = ((q[:, 0] + 1.9) / 3.8 * (n[1] - 1)).round().astype(int); k = (i >= 0) & (i < n[0]) & (j >= 0) & (j < n[1]); np.maximum.at(g, (i[k], j[k]), q[k, 2])
    w = (g > 0).astype(float); f = gaussian_filter(g * w, 1.) / np.maximum(gaussian_filter(w, 1.), 1e-6); g = np.where(g > 0, g, f); g[g == 0] = g[g > 0].mean(); g = gaussian_filter(g, (1.6, 1.8), mode='nearest'); return RegularGridInterpolator((ys, fs), g, bounds_error=False, fill_value=None)
C0, D0 = np.array([0, -.022, .040]), np.array([0, -.42, 1.]) / np.hypot(.42, 1.)
E2 = np.cross(D0, [1., 0, 0])
def carta(P):  # (u, v) = angulo a partir da direcao da boca, visto de dentro da cabeca (vale para o rosto, as bochechas e por baixo do queixo)
    d = P - C0; d = d / np.linalg.norm(d, axis=1)[:, None]; a = np.arccos(np.clip(d @ D0, -1, 1)); x, y = d[:, 0], d @ E2; k = a / np.maximum(np.hypot(x, y), 1e-9); return np.stack([x * k, y * k], 1)
def descarta(uv, r):
    a = np.hypot(uv[:, 0], uv[:, 1]); k = np.sin(a) / np.maximum(a, 1e-9); return C0 + (np.outer(np.cos(a), D0) + np.outer(uv[:, 0] * k, [1., 0, 0]) + np.outer(uv[:, 1] * k, E2)) * np.asarray(r).reshape(-1, 1)
def casca2(P, F, uv, lim=2.0, n=161):  # raio da pele em cada direcao da carta
    g = np.zeros((n, n)); c = np.concatenate([uv, np.linalg.norm(P - C0, axis=1)[:, None]], 1)[F]; c = c[(np.abs(c[:, :, :2]).max((1, 2)) < lim + .1) & (np.ptp(c[:, :, :2], axis=1).max(1) < .5)]; t = np.linspace(0, 1, 7)
    for a in t:
        for b in t: q = (c[:, 0] * (1 - a) + c[:, 1] * a) * (1 - b) + (c[:, 3] * (1 - a) + c[:, 2] * a) * b; i = ((q[:, :2] + lim) / (2 * lim) * (n - 1)).round().astype(int); k = ((i >= 0) & (i < n)).all(1); np.maximum.at(g, (i[k, 1], i[k, 0]), q[k, 2])
    for _ in range(6): w = (g > 0) * 1.; g = np.where(g > 0, g, gaussian_filter(g, 1.) / np.maximum(gaussian_filter(w, 1.), 1e-6))
    g[g == 0] = g[g > 0].mean(); x = np.linspace(-lim, lim, n); return RegularGridInterpolator((x, x), gaussian_filter(g, .9, mode='nearest'), bounds_error=False, fill_value=None)
def escorrega(M, uv, livres, laco, alvo, passos=40):
    uv = uv.copy(); n = len(uv); f = np.zeros(n, bool); f[livres] = True; F = M.F[f[M.F].any(1)]; T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]], F[:, [1, 2, 3]], F[:, [1, 3, 0]]]); ini = uv[laco].copy(); fi = np.where(f)[0]
    for k in range(passos):
        I, J, W = [], [], []
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)): x, y = uv[T[:, a]] - uv[T[:, c]], uv[T[:, b]] - uv[T[:, c]]; ct = (x * y).sum(1) / np.maximum(np.abs(x[:, 0] * y[:, 1] - x[:, 1] * y[:, 0]), 1e-7); I.append(T[:, a]); J.append(T[:, b]); W.append(np.clip(ct, .05, 12.))
        I, J, W = map(np.concatenate, (I, J, W)); A = sp.coo_matrix((np.r_[W, W], (np.r_[I, J], np.r_[J, I])), (n, n)).tocsr(); L = sp.diags(np.asarray(A.sum(1)).ravel()) - A; D = np.zeros((n, 2)); D[laco] = ini + (alvo - ini) * suave(0, 1, (k + 1) / passos) - uv[laco]; D[fi] = sl.spsolve(L[fi][:, fi].tocsc(), -(L[fi][:, laco] @ D[laco])); uv += D
    return uv
def desdobra(M, ref, uv, livres, lam=.35, voltas=9):
    """mapa sem dobras (energia de Garanzha e outros, 2021): estica o minimo possivel em relacao a ref e desvira o que estiver do avesso"""
    from scipy.optimize import minimize
    n = len(uv); f = np.zeros(n, bool); f[livres] = True; F = M.F[f[M.F].any(1)]; T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]], F[:, [1, 2, 3]], F[:, [1, 3, 0]]]); r0, r1, r2 = ref[T[:, 0]], ref[T[:, 1]], ref[T[:, 2]]; a, b = r1 - r0, r2 - r0; D = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; sg = np.sign(np.median(D)); ok = D * sg > 1e-9; T, a, b, D = T[ok], a[ok], b[ok], D[ok]
    iA = np.stack([np.stack([b[:, 1], -b[:, 0]], 1), np.stack([-a[:, 1], a[:, 0]], 1)], 1) / D[:, None, None]; ar = np.abs(D) / 2; ar = ar / ar.mean(); mapa = -np.ones(n, int); mapa[f] = np.arange(f.sum()); X = uv.copy(); x = X[f].ravel().copy()
    a_, b_ = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]; esc = np.sqrt(np.median(np.abs(a_[:, 0] * b_[:, 1] - a_[:, 1] * b_[:, 0])) / np.median(np.abs(D))); iA = iA / esc
    def En(x, eps):
        X[f] = x.reshape(-1, 2); p = X[T]; E = np.stack([p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]], 2); J = E @ iA; det = J[:, 0, 0] * J[:, 1, 1] - J[:, 0, 1] * J[:, 1, 0]; q = np.sqrt(eps * eps + det * det); chi = (det + q) / 2; dchi = (1 + det / q) / 2; tr_ = (J * J).sum((1, 2)); e = tr_ / chi + lam * (1 + det * det) / chi; cof = np.stack([np.stack([J[:, 1, 1], -J[:, 1, 0]], 1), np.stack([-J[:, 0, 1], J[:, 0, 0]], 1)], 1)
        dJ = 2 * J / chi[:, None, None] + cof * ((lam * 2 * det - (tr_ + lam * (1 + det * det)) / chi * dchi) / chi)[:, None, None]; g = (dJ * ar[:, None, None]) @ np.transpose(iA, (0, 2, 1)); G_ = np.zeros((n, 2)); np.add.at(G_, T[:, 1], g[:, :, 0]); np.add.at(G_, T[:, 2], g[:, :, 1]); np.add.at(G_, T[:, 0], -g[:, :, 0] - g[:, :, 1]); return float((e * ar).sum()), G_[f].ravel(), float(det.min())
    for k in range(voltas):
        m = En(x, 1e-3)[2]; eps = np.sqrt(1e-6 + .04 * min(m, 0) ** 2) if m < 0 else 1e-4; r = minimize(lambda y: En(y, eps)[:2], x, jac=True, method='L-BFGS-B', options=dict(maxiter=220, maxcor=20)); x = r.x
        if m > 0 and k > 1: break
    X[f] = x.reshape(-1, 2); return X
def virados(M, uv, area):  # quantas faces ficaram do avesso na carta
    f = np.zeros(len(uv), bool); f[list(area)] = True; F = M.F[f[M.F].all(1)]; a, b = uv[F[:, 2]] - uv[F[:, 0]], uv[F[:, 3]] - uv[F[:, 1]]; x = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; av = x < 0 if (x > 0).sum() > (x < 0).sum() else x > 0; return int(av.sum()), len(F), [np.round(uv[F[k]].mean(0), 2).tolist() for k in np.where(av)[0][:40]]
FI_E, FI_D, Y_BOCA = .94, .58, -.054          # ate onde a boca vai de cada lado (rad): o lado E (-x) esta rasgado ate a bochecha
fi = lambda s: np.asarray(s, float) * np.where(np.asarray(s) < 0, FI_E, FI_D)
def linha(s):  # meio da fenda: do lado inteiro o canto cai, do lado rasgado o corte segue para tras e sobe so um pouco. Um grito torto, nunca um sorriso
    s = np.asarray(s, float); a = np.abs(s); return Y_BOCA + .0030 * (1 - s * s) + .0010 * np.sin(5.3 * s + .8) + np.where(s < 0, -.0075 * suave(.10, .62, a) + .0060 * suave(.62, 1.0, a), -.0125 * a ** 2.2)
def vao(s, lado=0):  # metade da abertura entre os labios. lado: 1 = labio de cima, -1 = o de baixo (cada um rasgado do seu jeito), 0 = a media
    s = np.asarray(s, float); g = lambda c, r: np.exp(-((s - c) / r) ** 2); a = np.abs(s); b = np.where(s < 0, .0178 * (1 - .52 * suave(.42, .70, a)) * (1 - a ** 5), .0178 * (1 - a ** 2.2)) + .0022
    c = b + .0050 * g(-.30, .13) - .0026 * g(.18, .14) + .0030 * g(-.80, .07) - .0030 * g(-.66, .05) + .0011 * np.sin(s * 31 + .6) * (1 - a ** 3); d = b + .0044 * g(-.52, .10) - .0022 * g(.35, .20) - .0030 * g(-.74, .05) + .0010 * np.sin(s * 27 - 1.1) * (1 - a ** 3); return c if lado > 0 else d if lado < 0 else (c + d) / 2
def esculpir0(m, V, M, P):
    """L0. P: espaco da cabeca. Devolve a posicao nova e as informacoes da boca (aneis em ordem, casca)."""
    r = regioes(m, M, P); P = P.copy(); tudo = set(); A0 = P.copy()
    for k in ('olhoE', 'olhoD'): tudo |= set().union(*r[k][:25])
    tudo |= r['nariz']; boca = set().union(*r['boca'][:29]); P = M.membrana(P, tudo | boca)
    # ---- caveira por baixo da pele
    or_ = np.maximum(mascara(m, 'ears/r-ear-trans-up', .30, .92), mascara(m, 'ears/l-ear-trans-up', .30, .92)); t = (1 - or_) * suave(-.17, -.11, P[:, 1]); y, z = P[:, 1].copy(), P[:, 2].copy()
    P[:, 2] -= t * suave(.055, .21, y) * suave(.02, .15, z) * .036; P[:, 2] -= t * suave(-.02, -.12, z) * suave(-.03, .10, y) * .040; P[:, 1] -= t * suave(.07, .22, y) * (.044 - .020 * suave(.06, -.08, z)); P[:, 0] *= 1 - t * (.075 * suave(.02, .14, y) + .06)
    P[:, 2] += t * np.exp(-(x_ := P[:, 0] / .034) ** 2 - ((y - .150) / .050) ** 2) * suave(.05, .12, z) * .004 - t * np.exp(-((np.abs(P[:, 0]) - .050) / .020) ** 2 - ((y - .128) / .030) ** 2) * suave(.05, .12, z) * .006   # testa: osso no meio, covas dos lados
    for s in (1, -1):
        P[:, 0] -= s * t * G(P, (s * .082, .080, .060), (.03, .036, .036)) * .017                                                                             # tempora funda
        P[:, 2] += t * G(P, (s * .040, .080 - .004 * (s > 0), .148), (.034, .012, .03)) * .0150                                                                                 # osso da sobrancelha
        q = (P - [s * .0425, .045 - .004 * (s > 0), .140]) / [.0290, .0245 + .0030 * (s > 0), .06]; k = np.exp(-(np.abs(q) ** 3.0).sum(1)); P[:, 2] -= t * k * (.047 + .004 * (s > 0)); P[:, 0] -= s * t * k * .004    # orbita: um buraco fundo, com a pele colada no fundo dele
        P += (t * G(P, (s * .072, .014, .106), (.022, .0110, .03)) * .0145)[:, None] * [s * .75, .1, .65]                                                       # maca do rosto
        P -= (t * G(P, (s * .070, -.024, .096), (.024, .024, .038)) * .0225)[:, None] * [s * .92, 0, .40]                                                      # bochecha funda
        P += (t * G(P, (s * .066, -.076, .036), (.026, .018, .034)) * .014)[:, None] * [s, -.25, 0]                                                           # angulo da mandibula
    P -= (t * G(P, (-.052, .150, .080), (.030, .026, .034)) * .0105)[:, None] * [-.62, .45, .64]      # o cranio afundado de um lado
    P[:, 2] += t * G(P, (0, .045, .150), (.011, .030, .03)) * .0065; P[:, 2] -= t * G(P, (0, .004, .150), (.017, .019, .03)) * .0085                            # osso do nariz e a abertura da caveira
    P[:, 1] -= t * suave(-.060, -.105, P[:, 1]) * suave(.03, .12, P[:, 2]) * .025; P[:, 0] *= 1 - t * suave(-.05, -.115, P[:, 1]) * suave(.05, .13, P[:, 2]) * .30   # queixo comprido e fino
    # ---- boca nova: os aneis da boca antiga viram uma fenda larga colada na casca do rosto
    R = casca(P, m.F0); rr = r['lacos']; info = dict(casca=R, lacos=rr); S = lambda f, yy: R(np.stack([np.clip(yy, -.128, .118), np.clip(f, -1.88, 1.88)], 1)); novo = P.copy(); MARG = 10; info['cima'], info['baixo'] = [], []
    FORA = np.array([0, 1.5, 3.2, 5.2, 7.4, 9.8, 12.4, 15.2, 18.2]) * .001                       # distancia de cada laco ate a beirada, por fora
    DENTRO = [(1.2, .4), (2.6, 1.6), (5.0, 3.6), (8.5, 6.0), (14., 8.5), (24., 11.), (38., 12.), (54., 11.), (72., 8.), (92., 5.)]     # por dentro: (para tras, para longe da fenda) em mm
    for ia, l in enumerate(rr):
        l = np.array(l); nl = 38; ca = list(range(20)); cb = [0] + list(range(37, 18, -1)); k = ia - MARG
        info['cima'].append(l[ca]); info['baixo'].append(l[cb])
        for c, sg in ((ca, 1), (cb, -1)):
            x = np.linspace(-1, 1, len(c)); s = np.sign(x) * np.abs(x) ** .94
            if k >= 0: f = fi(s) + s * FORA[k] * 5.5; yy = linha(s) + sg * (vao(s, sg) + FORA[k] * (1. if sg > 0 else .86) * (1 - .55 * np.abs(s) ** 4)) * (np.abs(s) < .999); rad = S(f, yy) + .0020 * np.exp(-((k - 1.4) / 1.2) ** 2)
            else: a, h = DENTRO[-k - 1]; f = fi(s) * (1 - .012 * -k); yy = linha(s) + sg * (vao(s, sg) + h * .001 * (1 - .45 * s * s)) * (np.abs(s) < .999); rad = np.maximum(np.minimum(S(fi(s), linha(s)) - a * .001, S(f, yy) - min(a, 7.) * .001), .012)
            novo[l[c]] = np.stack([np.sin(f) * rad, yy, .02 + np.cos(f) * rad], 1)
    # a pele em volta escorrega ate o lugar novo sem dobrar: carta azimutal em volta do queixo/boca, com passos pequenos de um campo harmonico
    fix = set().union(*[set(a) for a in rr]); fundo = set(r['boca'][0]); f = fundo
    while f: f = set().union(*[M.viz[v] for v in f]) - fix - fundo; fundo |= f
    uv = carta(P); perto_ = (np.linalg.norm(P - C0, axis=1) < .152) & (or_ < .85) & (P[:, 1] > -.150); R3 = casca2(P, m.F0[perto_[m.F0].all(1)], uv); R2 = casca2(P, m.F0, uv); zona = (np.abs(R2(np.clip(uv[:, ::-1], -1.95, 1.95)) - np.linalg.norm(P - C0, axis=1)) < .0035) & (np.hypot(uv[:, 0], uv[:, 1]) < 1.62) & (or_ < .85) & (P[:, 1] < .034) & (np.linalg.norm(P - C0, axis=1) < .150) & (P[:, 1] > -.135); per = set(); f = set(rr[-1])
    while f: f = {v for v in set().union(*[M.viz[v] for v in f]) - fix - per - fundo if zona[v]}; per |= f
    l = np.array(rr[-1]); uv2 = desdobra(M, uv, escorrega(M, uv, sorted(per), l, carta(novo[l]), 40), sorted(per)); v = np.array(sorted(per)); P2 = novo; P2[v] = descarta(uv2[v], np.minimum(R3(np.clip(uv2[v][:, ::-1], -1.95, 1.95)), .150))
    info['virados'] = virados(M, uv2, per | set(rr[-1])); info['antes'] = virados(M, uv, per | set(rr[-1]))[:2]; info['carta'] = R2
    P2 = M.membrana(P2, fundo, 1)
    info['regioes'] = r; info['orelha'] = or_; return P2, info
def orelha(m, M, P, L, op=None):
    """aumenta so a orelha (a pele em volta fica no lugar): concha virada para a frente, ponta alta e larga, base estreita"""
    s = LADOS[L][1]; o = dict(alto=1., largo=1., ponta=.28, abre=.62, inclina=.20, tras=.30, lobo=.30, concha=2.6, saia=1.05, rasgos=()); o.update(op or {}); w0 = np.zeros(len(P)); al_ = mh.alvo('ears/%s-ear-trans-up' % LADOS[L][0]); k_ = np.linalg.norm(al_[1], axis=1); w0[al_[0]] = k_ / k_.max(); w = (w0 > .985) * 1.; volta = np.where((w0 > .02) & (w0 <= .985))[0]
    A = np.array([s * .0790, .020, .010]); A1 = np.array([s * .0725, .018, .004]); q = (P - A) * [s, 1, 1]; a, b, c = q[:, 1], -q[:, 2], q[:, 0]; h = np.clip((a + .050) / .100, 0, 1.1)
    a2 = a * (1.75 + o['ponta'] * suave(.45, 1.0, h) + o['lobo'] * suave(.32, .0, h)) * o['alto']; b2 = b * (1.62 + .22 * np.sin(np.clip(h, 0, 1) * np.pi)) * o['largo']; c2 = c * o['saia']; b2 = b2 - .22 * suave(.30, .02, h) * b2; g = o['abre']; sg, cg = np.sin(g), np.cos(g)
    n = np.array([cg, 0, sg]); lar = np.array([sg, 0, -cg]); up = np.array([o['inclina'], 1, -o['tras']]); up /= np.linalg.norm(up); q2 = up * a2[:, None] + lar * b2[:, None] + n * c2[:, None]; al = np.clip(a2, 0, None); q2 -= n * (al[:, None] ** 2 * 1.3) * .5; q2 += n * (b2[:, None] ** 2 * o['concha'])   # a ponta cai para tras; a borda de fora vira para a frente (concha)
    cen = up * .012 * o['alto'] + lar * .030; v = q2 - cen; ru, rl = v @ up, v @ lar; rad = np.hypot(ru, rl); th = np.arctan2(rl, ru); mx = np.array([rad[(w > .5) & (np.abs((th - t + np.pi) % (2 * np.pi) - np.pi) < .22)].max(initial=1e-3) for t in np.linspace(-np.pi, np.pi, 65)]); lim = np.interp(th, np.linspace(-np.pi, np.pi, 65), mx); k = np.zeros(len(P))
    for t, larg, prof in o['rasgos']: d = np.abs((th - t + np.pi) % (2 * np.pi) - np.pi) / larg; k = np.maximum(k, prof * np.clip(1 - d, 0, 1) ** .8)
    k = k * suave(.45, .80, rad / lim); q2 = q2 - (up * ru[:, None] + lar * rl[:, None]) * k[:, None]
    P = P + w[:, None] * (A1 + q2 * [s, 1, 1] - P); return M.membrana(P, volta.tolist(), 1), w
LADOS = {'E': ('r', -1), 'D': ('l', 1)}
def cristas(u, v, sem, vezes=5):  # pregas compridas (0..1, 1 no fundo do vinco) correndo ao longo de v
    r = np.random.default_rng(sem); o = np.zeros(len(u))
    for _ in range(vezes): f, a, b, c = r.uniform(.7, 1.6), r.uniform(0, 6.3), r.uniform(1.2, 3.2), r.uniform(.2, .6); o += np.sin(u * f + a + c * np.sin(v * b + a * 2.1)) / vezes * 1.6
    return (1 - np.abs(np.clip(o, -1, 1))) ** 5
def relevo(P, N, W):
    """detalhes medios do rosto (L2): narinas de caveira, pregas da pele puxada para dentro das orbitas, bochecha murcha, labio rachado, tendoes"""
    w = (W['cabeca'] + W['mandibula']).clip(0, 1); x, y, z = P.T; ax = np.abs(x); fr = suave(.2, .6, N[:, 2]) * (z > .08); h = np.zeros(len(P)); ang = np.arctan2(x, z - .02)
    f = ((ax - (.0088 - .16 * (y + .006))) / .0040) ** 2 + ((y + .006) / .0135) ** 2; h -= w * fr * np.exp(-f ** 1.5) * .0125; h += w * fr * np.exp(-((np.sqrt(f) - 1.75) / .5) ** 2) * .0011
    q1 = y - (.045 - .004 * (x > 0)); e = np.hypot((ax - .0425) / .0290, q1 / .0260); t = np.arctan2(q1 / .0260, (ax - .0425) / .0290); an = np.exp(-((e - .92) / .30) ** 2); h -= w * (z > .05) * an * cristas(t * 5.2, e * 2.5, 4) * .0021 * (1 - .55 * suave(.2, .9, q1 / .026)); h -= w * (z > .05) * np.exp(-((e - .45) / .20) ** 2) * cristas(t * 7, e * 3, 9) * .0009      # pregas presas na beirada da orbita, sumindo para dentro
    bo = np.array([np.sin(ang), y - linha(np.where(x < 0, ang / FI_E, ang / FI_D))]).T; s_ = np.where(x < 0, ang / FI_E, ang / FI_D); dy = np.abs(bo[:, 1]) - vao(np.clip(s_, -1, 1), 0) * (np.abs(s_) < 1); dl = np.hypot(np.maximum(np.abs(s_) - 1, 0) * np.where(x < 0, FI_E, FI_D) * .10, np.maximum(dy, 0)); perto = np.exp(-(dl / .017) ** 2) * suave(.0005, .004, dl)
    h -= w * (z > .02) * perto * cristas(ang * 62, y * 30, 21, 4) * .0022                                                                                # labio seco: vincos para cima e para baixo da boca
    ch = np.exp(-((y + .030) / .036) ** 2) * suave(.55, .80, np.abs(ang)) * suave(1.62, 1.30, np.abs(ang)); h -= w * ch * cristas(np.abs(ang) * 21 + y * 55, y * 26, 33, 4) * .0034; h += w * ch * cristas(np.abs(ang) * 17 - y * 46 + 2, y * 20, 35, 4) * .0016      # bochecha murcha: pregas da maca ate o queixo
    qx = suave(-.070, -.088, y) * suave(.02, .07, z); h -= w * qx * cristas(x * 210, y * 40, 41, 4) * .0016
    te = suave(.055, .075, y) * suave(.0, .5, N[:, 2]) * (z > .04); h -= w * te * cristas(y * 150 + 3 * np.sin(x * 40), x * 30, 51, 3) * .0008                    # testa
    return h
