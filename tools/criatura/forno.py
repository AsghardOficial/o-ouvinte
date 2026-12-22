# pinta as texturas da criatura: cor, relevo (no quadro de tangentes do three.js r128) e brilho (R = molhado, G = aspereza, B = pele fina)
import numpy as np, scipy.ndimage as nd
from scipy.spatial import cKDTree
from molde import suave
def raster(uv, T, A, S, borda=.02, tri=None):
    """desenha triangulos (uv por vertice, v para cima); devolve mascara, atributos interpolados e o numero do triangulo"""
    P = np.stack([uv[:, 0] * S, (1 - uv[:, 1]) * S], 1) - .5; p = P[T]; lo = np.floor(p.min(1)).astype(int); hi = np.ceil(p.max(1)).astype(int) + 1; t = (hi - lo).max(1); M = np.full((S, S), -1, np.int32); C = np.zeros((S, S, 2), np.float32)
    a, b, c = p[:, 0], p[:, 1], p[:, 2]; d = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); ok = np.abs(d) > 1e-9; cl = 4
    while cl <= S * 2:
        k = np.where(ok & (t <= cl) & (t > (cl // 2 if cl > 4 else 0)))[0]; gy, gx = np.mgrid[0:cl, 0:cl]; gx, gy = gx.ravel(), gy.ravel(); q = max(1, 6_000_000 // (cl * cl))
        for i in range(0, len(k), q):
            j = k[i:i + q]; X = lo[j, 0][:, None] + gx; Y = lo[j, 1][:, None] + gy; e = d[j][:, None]; A_, B_, C_ = a[j], b[j], c[j]
            w1 = ((X - A_[:, :1]) * (C_[:, 1:] - A_[:, 1:]) - (C_[:, :1] - A_[:, :1]) * (Y - A_[:, 1:])) / e; w2 = ((B_[:, :1] - A_[:, :1]) * (Y - A_[:, 1:]) - (X - A_[:, :1]) * (B_[:, 1:] - A_[:, 1:])) / e; m = (w1 >= -borda) & (w2 >= -borda) & (w1 + w2 <= 1 + borda) & (X >= 0) & (X < S) & (Y >= 0) & (Y < S); r, s = np.where(m); y, x = Y[r, s], X[r, s]; M[y, x] = j[r]; C[y, x, 0] = w1[r, s]; C[y, x, 1] = w2[r, s]
        cl *= 2
    m = M >= 0; tr = T[M[m]]; w = C[m]; w0 = 1 - w[:, :1] - w[:, 1:]; O = A[tr[:, 0]] * w0 + A[tr[:, 1]] * w[:, :1] + A[tr[:, 2]] * w[:, 1:]; return m, O.astype(np.float32), M[m]
class Veias:
    def __init__(s, sem=4): s.r = np.random.default_rng(sem); s.P, s.R = [], []
    def rede(s, X, Pos, ini, dire, passos, raio, passo=.0045, torto=.30, galho=.055, volta=.10, prof=0):
        """X: coordenadas planas dos vertices (n,2 ou n,3); Pos: posicao 3D; caminha no plano e cola na pele"""
        if prof == 0: s.t = cKDTree(X); s.Pos = Pos
        p = np.array(ini, float); ang = np.arctan2(dire[1], dire[0]); a = ang; L = []; rr = raio
        for k in range(passos):
            a += s.r.normal(0, torto) - (a - ang) * volta; p = p + np.array([np.cos(a), np.sin(a)]) * passo; d, i = s.t.query(s.pl(p), 4)
            if d[0] > .022: break
            w = 1 / (d + 1e-4); L.append((s.Pos[i] * w[:, None]).sum(0) / w.sum()); rr *= .992
            if prof < 3 and s.r.random() < galho: s.rede(X, Pos, p, [np.cos(a + s.r.choice([-1, 1]) * s.r.uniform(.45, .95)), np.sin(a + s.r.choice([-1, 1]) * s.r.uniform(.45, .95))], int(passos * s.r.uniform(.25, .6)), rr * .66, passo, torto, galho, volta, prof + 1)
        if len(L) > 3:
            L = np.array(L); L = nd.gaussian_filter1d(L, 1.2, axis=0, mode='nearest'); n = 4; q = np.concatenate([L[:-1] + (L[1:] - L[:-1]) * t for t in np.linspace(0, 1, n, endpoint=False)]); u = np.concatenate([np.arange(len(L) - 1) / (len(L) - 1)] * n); s.P.append(q); s.R.append(raio * (1 - .65 * u) * np.clip(np.minimum(u, 1 - u) * 9 + .25, 0, 1))
    pl = staticmethod(lambda p: p)
    def pronto(s): return np.concatenate(s.P), np.concatenate(s.R)
def veias(m, V, A, ks, lab, r):
    v = Veias(); W = {k: A[:, i] for i, k in enumerate(ks)}; rg = v.r; T, R = m.T, m.R
    def tubo(nome, L, lado, n, raio, sentido=1, faixa=(.05, .95), gal=.055):
        k = np.where(W[nome + lado] > .35)[0]; q = (V[k] - T[nome + lado]) @ R[nome + lado]; a, t = -q[:, 1], np.arctan2(q[:, 0], q[:, 2]); rm = np.median(np.hypot(q[:, 0], q[:, 2])); X = np.stack([a, np.cos(t) * rm, np.sin(t) * rm], 1); v.pl = lambda p: np.array([p[0], np.cos(p[1] / rm) * rm, np.sin(p[1] / rm) * rm])
        for _ in range(n): v.rede(X, V[k], [L * rg.uniform(*faixa) if sentido < 0 else L * rg.uniform(faixa[0], faixa[0] + .35), rg.uniform(-np.pi, np.pi) * rm], [sentido, 0], int(L * .7 / .0045), raio * rg.uniform(.7, 1.15), galho=gal)
    for L in 'ED':
        tubo('ombro', .82, L, 5, .0026); tubo('ante', .86, L, 9, .0028); tubo('coxa', .68, L, 5, .0024); tubo('canela', .66, L, 8, .0027)
        for nome, vec, L2, n in (('mao', (0, -1), .12, 7), ('pe', (0, 1), .2, 7)):
            Rm = R[nome + L]; q = (V - T[nome + L]) @ Rm; k = np.where((W['mao' + L] + sum(W['f1%s%d' % (L, j)] for j in range(4)) > .4) if nome == 'mao' else (W['pe' + L] + W['dpe' + L] > .4))[0]; N = None; cx = q[k][:, 2] > np.median(q[k][:, 2]) if nome == 'mao' else q[k][:, 1] > np.median(q[k][:, 1]); k = k[cx]; X = q[k][:, [0, 1]] if nome == 'mao' else q[k][:, [0, 2]]; v.pl = lambda p: p
            for _ in range(n): v.rede(X, V[k], [rg.uniform(-.03, .03), .0 if nome == 'mao' else .02], vec, int(L2 / .0035), .0022 * rg.uniform(.8, 1.2), passo=.0035, galho=.09)
    tr = sum(W[k] for k in ('pelve', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01')) > .5
    for s, n in ((1, 16), (-1, 9)):
        k = np.where(tr & ((V[:, 2] > .02) if s > 0 else (V[:, 2] < -.02)))[0]; X = V[k][:, :2]; v.pl = lambda p: p
        for _ in range(n): x0 = rg.uniform(.02, .15) * rg.choice([-1, 1]); y0 = rg.uniform(1.45, 2.15); v.rede(X, V[k], [x0, y0], [np.sign(x0) * rg.uniform(.1, 1), rg.uniform(-1, 1)], 60, .0022 * rg.uniform(.7, 1.1))
    ne = W['neck01'] + W['neck02'] + W['neck03'] > .4; k = np.where(ne)[0]; t = np.arctan2(V[k][:, 0], V[k][:, 2] - np.interp(V[k][:, 1], [2.2, 2.55], [.02, .10])); X = np.stack([V[k][:, 1], np.cos(t) * .06, np.sin(t) * .06], 1); v.pl = lambda p: np.array([p[0], np.cos(p[1] / .06) * .06, np.sin(p[1] / .06) * .06])
    for _ in range(9): v.rede(X, V[k], [2.24, rg.uniform(-2.2, 2.2) * .06], [1, 0], 70, .0027)
    h = np.where((W['cabeca'] + W['mandibula'] > .5) & ~np.isin(lab, [r.index('orelhaE'), r.index('orelhaD'), r.index('boca')]))[0]; q = V[h] - T['cabeca'] - [0, .03, .02]; q /= np.linalg.norm(q, axis=1)[:, None]; v.t = None; X = q * .12; v.pl = lambda p: np.array([np.sin(p[0] / .12) * np.cos(p[1] / .12), np.sin(p[1] / .12), np.cos(p[0] / .12) * np.cos(p[1] / .12)]) * .12
    for s in (1, -1):
        for _ in range(9): v.rede(X, V[h], [s * rg.uniform(.10, .15), rg.uniform(-.03, .05)], [-s * rg.uniform(.05, .7), 1], 55, .0021 * rg.uniform(.7, 1.2), passo=.0036, galho=.09)
        for _ in range(5): v.rede(X, V[h], [s * rg.uniform(.05, .11), rg.uniform(-.06, 0)], [s * rg.uniform(-.6, .6), rg.choice([-1, 1]) * .6], 26, .0014, passo=.003, galho=.10)
    for nome, s in (('orelhaE', -1), ('orelhaD', 1)):
        k = np.where(lab == r.index(nome))[0]; c = V[k].mean(0); u, sv, vt = np.linalg.svd(V[k] - c, full_matrices=False); X = (V[k] - c) @ vt[:2].T; b = (T['cabeca'] + [s * .079, .010, .005] - c) @ vt[:2].T; v.pl = lambda p: p
        for j in range(13): d = -b + rg.normal(0, .055, 2); v.rede(X, V[k], b * rg.uniform(.35, .8), d, 60, .0017 * rg.uniform(.7, 1.2), passo=.0036, galho=.13)
    return v.pronto()
# ---------------------------------------------------------------- pintura
CAIXAS = dict(dente=(.004, .006, .600, .056), garra=(.612, .006, .250, .056), gengiva=(.940, .080, .055, .860), lingua=(.872, .006, .120, .056))   # (u0, v0, largura, altura) no atlas
def mistura(c, d, k): return c * (1 - k[:, None]) + np.asarray(d) * k[:, None]
def atributos(m, q, ks, r, ao, cab):
    """por vertice do nivel mais fino: o que a pintura precisa saber de cada lugar do corpo"""
    V, N, h = q['P0'], q['N'], q['h']; W = {k: q['W'][:, i] for i, k in enumerate(ks)}; T, R = m.T, m.R; F = q['niv'][-1]['F']; lab = np.zeros(len(V), int); lab[F.ravel()] = np.repeat(q['lab'], 4); P = V - cab; a = {}; S = lambda *n: sum(W[k] for k in n); tr = S('pelve', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01'); s = V[:, 1] * 1.; j = np.zeros(len(V)); mao = np.zeros(len(V)); pe = np.zeros(len(V))
    g = lambda x, c, w: np.exp(-((x - c) / w) ** 2)
    for L in 'ED':
        u1 = -((V - T['ombro' + L]) @ R['ombro' + L])[:, 1]; u2 = -((V - T['ante' + L]) @ R['ante' + L])[:, 1]; u3 = -((V - T['mao' + L]) @ R['mao' + L])[:, 1]; dd = S(*['f%d%s%d' % (f, L, k) for f in (1, 2, 3) for k in range(4)], *['p%d%s' % (f, L) for f in (1, 2, 3)]); wo, wa, wm = W['ombro' + L], W['ante' + L], W['mao' + L] + dd
        s = s + wo * (u1 + 3 - V[:, 1]) + wa * (u2 + 3.82 - V[:, 1]) + wm * (u3 + 4.68 - V[:, 1]); j += wo * (g(u1, .82, .06) + .5 * g(u1, .06, .07)) + wa * (g(u2, .02, .06) + .8 * g(u2, .85, .045)) + wm * (g(u3, .0, .03) * .8 + .35); mao += wa * suave(.38, .92, u2 / .86) * .55 + wm * (.55 + .45 * suave(.02, .20, u3))
        for k in range(4):
            for f in (2, 3): nm = 'f%d%s%d' % (f, L, k); j += (W[nm] + W['f%d%s%d' % (f - 1, L, k)]) * g(((V - T[nm]) @ R[nm])[:, 1], 0, .014) * .9
        c1 = -((V - T['coxa' + L]) @ R['coxa' + L])[:, 1]; c2 = -((V - T['canela' + L]) @ R['canela' + L])[:, 1]; wc, wk, wp = W['coxa' + L], W['canela' + L], W['pe' + L] + W['dpe' + L]; s = s + wc * (c1 + 6 - V[:, 1]) + wk * (c2 + 6.68 - V[:, 1]) + wp * (V[:, 2] + 7.34 - V[:, 1]); j += wc * g(c1, .68, .07) + wk * (g(c2, .01, .06) + .8 * g(c2, .64, .05)) + wp * .4; pe += wk * suave(.25, .95, c2 / .66) * .6 + wp * (.62 + .38 * suave(.05, .25, V[:, 2]))
    ne = S('neck01', 'neck02', 'neck03'); j += ne * .55 + tr * .35 * g(V[:, 1], 1.50, .07); ce = S('cabeca', 'mandibula'); f = np.arctan2(P[:, 0], P[:, 2] - .02); d = np.hypot(np.maximum(np.abs(f) - .98, 0) * .09, np.maximum(np.abs(P[:, 1] + .043) - .019, 0)); boca = np.isin(lab, [r.index('boca')]) * 1.
    a['P'] = V; a['N'] = N; a['s'] = s; a['j'] = j.clip(0, 1); a['mao'] = mao.clip(0, 1); a['pe'] = pe.clip(0, 1); a['h'] = h; a['ao'] = ao; a['tr'] = tr; a['ne'] = ne; a['ce'] = ce * (boca < .5); a['f'] = f; a['labio'] = ce * np.exp(-(d / .012) ** 2) * (P[:, 2] > .02) * (boca < .5); a['queixo'] = (ce + ne).clip(0, 1) * suave(-.035, -.075, P[:, 1]) * suave(.0, .06, P[:, 2] + .5 * ne) * (boca < .5); a['boca'] = boca; a['fundo'] = boca * suave(.118, .038, P[:, 2]); a['raiz'] = ce * suave(.046, .060, np.abs(P[:, 0])) * suave(.030, .045, P[:, 2]) * suave(.112, .098, P[:, 2]) * suave(.10, .08, np.abs(P[:, 1]))   # fundo: 0 nos dentes, 1 na garganta; raiz: a dobra entre a bochecha e a orelha, que estica quando o leque abre
    a['orbita'] = ce * np.exp(-(((np.abs(P[:, 0]) - .041) / .030) ** 2 + ((P[:, 1] - .047) / .024) ** 2) ** 1.5) * (P[:, 2] > .06); a['narina'] = ce * np.exp(-((P[:, 0] / .019) ** 2 + ((P[:, 1] + .006) / .021) ** 2) ** 1.5) * (P[:, 2] > .08); a['orelha'] = np.isin(lab, [r.index('orelhaE'), r.index('orelhaD')]) * 1.; n = list(a); M = np.concatenate([np.asarray(a[k]).reshape(len(V), -1) for k in n], 1); i = 0; onde = {}
    for k in n: w = 1 if np.ndim(a[k]) == 1 else 3; onde[k] = slice(i, i + w) if w > 1 else i; i += w
    return M, onde, lab
def pinta_pele(G, A, vP, vR, S, ruido, fbm):
    P, s = A('P'), A('s'); n = len(P); ar = A('N'); est = np.stack([P[:, 0], P[:, 2]], 1); H = np.zeros(n, np.float32); rd = lambda f, sem=0, o=3: fbm(P * f, o, sem)
    # ---- relevo fino (metros)
    m1 = rd(5.5, 1, 4); m2 = rd(19, 7, 4); m3 = rd(75, 13, 3); H += rd(230, 17, 3) * .00016
    if S >= 2048: H += ruido(P * 820, 23) * .00007
    dob = lambda fs, fa, w, sem: (1 - np.abs(ruido(np.stack([s * fs + ruido(P * 26, sem + 3) * w, est[:, 0] * fa, est[:, 1] * fa], 1), sem))) ** 7; j = A('j'); d1, d2 = dob(75, 9, .9, 31), dob(170, 20, .8, 37); H -= (j * .00125 + .00018) * d1 + (j * .0006 + .00012) * d2; vinco = (j * .8 + .05) * d1 + j * .4 * d2
    d, i = cKDTree(vP).query(P, distance_upper_bound=.009, workers=-1); ok = np.isfinite(d); r = np.where(ok, vR[np.where(ok, i, 0)], 1e-3); vk = np.where(ok, np.exp(-(np.where(ok, d, 1) / np.maximum(r * 1.05, 2e-4)) ** 2), 0).astype(np.float32); fora = 1 - .75 * A('labio') - .6 * A('orbita'); vk *= fora.clip(0, 1); forte = np.clip(r / .0026, 0, 1.2); H += vk * forte * .00095
    lab = A('labio'); f = A('f'); rach = (1 - np.abs(ruido(np.stack([f * 46, P[:, 1] * 26, P[:, 0] * 0], 1), 41))) ** 6; H -= lab * rach * .0011
    # ---- cor (sRGB)
    h = A('h'); osso = np.clip(h / .010, 0, 1); vale = np.clip(-h / .010, 0, 1); ao0 = np.clip(A('ao'), 0, 1); ao = np.maximum(ao0, A('ce') * (.24 + .62 * A('raiz')) * (1 - .9 * np.clip(A('narina') * 1.5, 0, 1))); C = np.tile(np.array([.735, .672, .588], np.float32), (n, 1)); C = mistura(C, (.640, .560, .505), suave(-.25, .55, m1)); C = mistura(C, (.560, .455, .462), .75 * suave(.05, .75, m2 + .4 * m1)); C = mistura(C, (.655, .625, .500), .55 * suave(.15, .75, rd(8, 53, 3))); C *= (1 + .085 * m3)[:, None]
    C = mistura(C, (.800, .735, .625), osso * .60); C = mistura(C, (.415, .315, .318), vale * .62); C = mistura(C, (.36, .25, .24), np.clip(vinco, 0, 1) * .55)
    le = suave(.36, .62, rd(6.5, 61, 4) + .10) * (1 - A('ce') * .5); C = mistura(C, (.370, .235, .260), le * .55)                                              # manchas roxas de cadaver
    mao = np.clip(A('mao') + .28 * m2 * (A('mao') > .02), 0, 1); C = mistura(C, (.300, .205, .185), suave(.10, .60, mao) * .80); C = mistura(C, (.165, .112, .100), suave(.52, 1.02, mao) * .92); C = mistura(C, (.265, .165, .140), osso * suave(.6, 1, mao) * .35)      # maos necrosadas
    pe = np.clip(A('pe') + .30 * m2 * (A('pe') > .02), 0, 1); C = mistura(C, (.315, .235, .190), suave(.12, .65, pe) * .75); C = mistura(C, (.135, .100, .082), suave(.55, 1.05, pe) * .88)
    O = A('orelha'); C = mistura(C, (.600, .360, .318), O * (.45 + .25 * suave(-.2, .6, m2))); C = mistura(C, (.330, .125, .112), O * (1 - A('raiz')) * suave(.55, .06, ao0) * .70); C = mistura(C, (.330, .200, .210), A('orbita') * .82); C = mistura(C, (.110, .050, .050), A('narina') * suave(.75, .30, ao + .25 * (h > -.002)) * .9)
    C = mistura(C, (.285, .190, .275), vk * .68 * np.clip(forte + .25, 0, 1) * (1 - .4 * suave(.5, 1, mao)))
    # sangue velho: em volta da boca, escorrendo pelo queixo, pescoco e peito, e nas maos
    fio = suave(.12, .62, fbm(np.stack([f * 7.5 * (A('ce') + A('ne') > .5) + P[:, 0] * 26, P[:, 1] * 2.2, P[:, 2] * 3], 1), 4, 71) + .22); bq = np.clip(lab * 1.25 * suave(-.55, .25, m2 + .6 * m3 + .18) + A('queixo') * fio * .80 + A('ne') * suave(.02, .06, P[:, 2]) * fio * .55 + A('tr') * suave(2.02, 2.22, P[:, 1]) * suave(.05, .09, P[:, 2]) * np.exp(-(P[:, 0] / .085) ** 2) * fio * .75, 0, 1); bq = np.maximum(bq, suave(.60, .95, mao) * suave(.0, .45, rd(24, 83, 3)) * .65); C = mistura(C, (.175, .040, .034), bq * .88); seco = bq * suave(-.1, .5, m3); C = mistura(C, (.085, .026, .024), seco * .55); H += bq * (.00022 + .00025 * m3)
    suj = suave(.18, .72, rd(13, 91, 4)) * (.32 + .35 * suave(1.0, .2, P[:, 1])); C = mistura(C, (.205, .165, .130), suj * .60); pt = suave(.72, .86, ruido(P * 95, 97) * .5 + .5) * suave(-.1, .5, m1); C = mistura(C, (.250, .150, .135), pt * .5); H -= pt * .00022
    B = A('boca'); carne = np.tile(np.array([.640, .235, .205], np.float32), (n, 1)); gar = A('fundo'); dobraB = rd(62, 101, 3); veiaB = (1 - np.abs(rd(85, 103, 3))) ** 7     # por dentro da boca: carne viva, dobras e veias, escurecendo para a garganta
    carne = mistura(carne, (.760, .385, .330), suave(.05, .6, dobraB) * .55); carne = mistura(carne, (.330, .060, .085), veiaB * .70); carne = mistura(carne, (.360, .075, .070), suave(.10, .60, gar) * .80); carne = mistura(carne, (.085, .018, .020), suave(.62, 1.0, gar) * .92); C = C * (1 - B[:, None] * .98) + carne * B[:, None] * .98; H += B * (dobraB * .0017 + rd(170, 105, 3) * .0005 - veiaB * .0004)
    sombra = np.clip(.30 + .70 * suave(.02, .78, ao), 0, 1); sombra = sombra * (1 - B) + B;   # por dentro da boca a sombra calculada (boca fechada) nao vale
    C = C * (np.stack([sombra ** .85, sombra, sombra ** 1.02], 1))
    # ---- brilho
    ru = .50 + .10 * m2 + .06 * m3 - .10 * osso + .10 * vale; ru = ru * (1 - suj * .5) + .85 * suj * .5; ru = ru * (1 - suave(.6, 1, mao) * .4) + .62 * suave(.6, 1, mao) * .4; ru = ru * (1 - pe * .6) + .86 * pe * .6; umid = suave(.05, .6, rd(9, 107, 3)); ru -= .12 * umid * (1 - pe); w = .30 * umid * (1 - pe) + .15; k = np.clip(bq * (1 - seco), 0, 1); ru = ru * (1 - k) + .26 * k; w = np.maximum(w, k * .95); ru = ru * (1 - B) + (.36 + .10 * dobraB) * B; w = np.maximum(w * (1 - B), B * .72); fresco = lab * suave(-.3, .3, m2 + .2); ru = ru * (1 - fresco * .7) + .22 * fresco * .7; w = np.maximum(w, fresco * .9)
    fino = np.clip(O * (.55 + .45 * suave(.3, .9, ao)) + .10 + .25 * suave(.55, .9, A('mao')) * 0, 0, 1); return H, C, np.stack([w, np.clip(ru, .14, .97), fino], 1)
def pinta_pano(P, ao, S, ruido, fbm, uv):
    n1, n2, n3 = fbm(P * 9, 4, 5), fbm(P * 42, 4, 15), fbm(P * 210, 3, 25); C = np.tile(np.array([.205, .180, .150], np.float32), (len(P), 1)); C = mistura(C, (.300, .262, .205), suave(-.1, .7, n1) * .75); C = mistura(C, (.120, .092, .075), suave(.05, .6, n2) * .7); C = mistura(C, (.150, .045, .035), suave(.28, .62, fbm(P * 7, 4, 35)) * .7); C = mistura(C, (.36, .31, .24), suave(1.0, .80, P[:, 1]) * suave(-.2, .5, n2) * .45); tr = np.sin(uv[:, 0] * 2 * np.pi * 300) * np.sin(uv[:, 1] * 2 * np.pi * 300); C *= (1 + .16 * n3 + .10 * tr)[:, None]; H = n2 * .0011 + n3 * .00035 + tr * .00016 - .0016 * (1 - np.abs(ruido(np.stack([P[:, 0] * 34, P[:, 1] * 15, P[:, 2] * 34], 1), 45))) ** 6; C *= (.28 + .72 * suave(.02, .8, ao))[:, None]; return H, C, np.stack([np.zeros(len(P)) + .02, np.clip(.90 + .07 * n2, 0, 1), np.zeros(len(P))], 1)
def normais_tri(V, T): n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V); [np.add.at(N, T[:, j], n) for j in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
def normal_tangente(alvo, N, Pu, Pv):
    """escreve a normal 'alvo' no quadro que o three.js monta com as derivadas da tela (perturbNormal2Arb)"""
    N = N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; gu = np.cross(Pv, N); gv = np.cross(N, Pu); D = (gu * Pu).sum(1); D = np.where(np.abs(D) < 1e-12, 1e-12, D); gu, gv = gu / D[:, None], gv / D[:, None]; M = np.maximum(np.linalg.norm(gu, axis=1), np.linalg.norm(gv, axis=1)); pt = lambda X: X - N * (X * N).sum(1)[:, None]; o = np.stack([M * (alvo * pt(Pu)).sum(1), M * (alvo * pt(Pv)).sum(1), (alvo * N).sum(1)], 1); return o / np.maximum(np.linalg.norm(o, axis=1), 1e-9)[:, None], gu, gv
def inclina(H, m, S, onde):  # derivadas da altura pelo uv
    X = H[onde]; a = (np.roll(X, -1, 1) - np.roll(X, 1, 1)) * S / 2; b = -(np.roll(X, -1, 0) - np.roll(X, 1, 0)) * S / 2; return a[m], b[m]
def pinta_caixas(cor, nor, rug, S, ruido, fbm):
    for nome, (u0, v0, w, h) in CAIXAS.items():
        x0, x1 = int(np.floor(u0 * S)), int(np.ceil((u0 + w) * S)); y0, y1 = int(np.floor((1 - v0 - h) * S)), int(np.ceil((1 - v0) * S)); X, Y = np.meshgrid(((np.arange(x0, x1) + .5) / S - u0) / w, (1 - (np.arange(y0, y1) + .5) / S - v0) / h); sh = X.shape; x, y = X.ravel(), Y.ravel()
        if nome == 'dente':
            k = np.clip(np.floor(x * 8), 0, 7); a = x * 8 - k; q = np.stack([a * 1.6 + k * 9, y * 1.4, k * 3.7], 1); n1, n2 = fbm(q * 2.2, 4, 3), fbm(q * [14, 1.2, 1], 3, 9); C = np.tile(np.array([.735, .640, .455], np.float32), (len(x), 1)) * (1 + .10 * np.sin(k * 2.3))[:, None]; C = mistura(C, (.395, .255, .120), suave(.62, .10, y + .22 * n1) * .90); C = mistura(C, (.115, .060, .045), suave(.24, .02, y + .10 * n1)); C = mistura(C, (.300, .190, .100), suave(.35, .75, n2) * .65); C = mistura(C, (.240, .050, .040), suave(.25, .60, fbm(q * [3, 1.5, 1], 3, 19)) * suave(.9, .2, y) * .7); C *= (.72 + .28 * np.sin(np.clip(a, 0, 1) * np.pi * .5 + .4))[:, None]; H = n2 * .5 + n1 * .5; R = np.stack([np.full(len(x), .75), np.clip(.30 + .16 * n1 + .22 * suave(.5, 0, y), .12, .9), np.full(len(x), .08)], 1); f = .055
        elif nome == 'garra':
            k = np.clip(np.floor(x * 3), 0, 2); a = x * 3 - k; q = np.stack([a * 2 + k * 5, y * 1.2, k * 2.1], 1); n1, n2 = fbm(q * 2.5, 4, 33), fbm(q * [16, .9, 1], 3, 39); C = np.tile(np.array([.300, .225, .165], np.float32), (len(x), 1)); C = mistura(C, (.070, .050, .045), suave(.02, .62, y + .2 * n1)); C = mistura(C, (.40, .31, .22), suave(.2, .7, n2) * .30 * (1 - y)); C = mistura(C, (.150, .035, .030), suave(.1, .5, n1) * suave(.6, .9, y) * .7); H = n2 * .8 + n1 * .3; R = np.stack([np.full(len(x), .25), np.clip(.36 + .16 * n1, .15, .9), np.full(len(x), .05)], 1); f = .075
        elif nome == 'lingua':   # x = da raiz para a ponta, y = de cima para baixo
            q = np.stack([x * 9, y * 2.2, x * 0], 1); n1, n2, n3 = fbm(q * .8, 4, 63), fbm(q * [2.2, 5, 1], 3, 67), fbm(q * [9, 11, 1], 2, 69); cima = suave(.55, .30, y); C = np.tile(np.array([.660, .285, .275], np.float32), (len(x), 1)); C = mistura(C, (.780, .480, .400), cima * suave(-.1, .6, n1) * suave(.85, .1, x) * .65); C = mistura(C, (.330, .085, .130), suave(.45, .85, y) * .75); C = mistura(C, (.230, .050, .110), suave(.5, .9, y) * (1 - np.abs(n2)) ** 7 * .8); C = mistura(C, (.350, .075, .080), suave(.60, 1, x) * .55); C = mistura(C, (.300, .060, .065), np.exp(-(y / .055) ** 2) * .70); C = mistura(C, (.110, .020, .022), suave(.16, .0, x) * .85); C *= (1 + .14 * n3 * cima)[:, None]; H = n3 * cima * .9 + n2 * .35 + n1 * .3; R = np.stack([np.full(len(x), .95), np.clip(.24 + .10 * n3 * cima + .05 * n1, .12, .6), np.full(len(x), .60)], 1); f = .06
        else:
            q = np.stack([x * 1.3, y * 20, x * 0], 1); n1, n2 = fbm(q * 1.1, 4, 53), fbm(q * 3.1, 3, 59); C = np.tile(np.array([.540, .190, .175], np.float32), (len(x), 1)); C = mistura(C, (.700, .360, .315), suave(.1, .7, n1) * .6); C = mistura(C, (.225, .045, .055), suave(.05, .55, n2) * .70); C *= (.55 + .45 * suave(0, .30, x) * suave(1.0, .55, x))[:, None]; H = n1 * .7 + n2 * .5; R = np.stack([np.full(len(x), .85), np.clip(.28 + .09 * n2, .14, .5), np.full(len(x), .45)], 1); f = .045
        H = H.reshape(sh); gx = np.gradient(H, axis=1) * S / 1024 * 1.; gy = -np.gradient(H, axis=0) * S / 1024; H = nd.gaussian_filter(H, S / 1400.); gx = np.gradient(H, axis=1) * S / 1024; gy = -np.gradient(H, axis=0) * S / 1024; e = 1024 * f / 34; n = np.stack([-gx * e, -gy * e, np.ones(sh)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); cor[y0:y1, x0:x1] = C.reshape(*sh, 3); nor[y0:y1, x0:x1] = n; rug[y0:y1, x0:x1] = R.reshape(*sh, 3)
def assar(m, niveis, aos, ks, r, cab, nivel, S, ruido, fbm, vP, vR, marca=lambda *a: None):
    cor, nor, rug = np.zeros((S, S, 3), np.float32), np.zeros((S, S, 3), np.float32), np.zeros((S, S, 3), np.float32); nor[..., 2] = 1; cheio = np.zeros((S, S), bool); Hs = np.zeros((S, S), np.float32); tri = lambda F: np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); q = niveis['corpo']; ats, onde, _ = atributos(m, q, ks, r, aos['corpo'], cab); guarda = []
    def vpar(F, FU, X): i = np.zeros(int(FU.max()) + 1, int); i[FU.ravel()] = F.ravel(); return X[i]
    for nome in ('corpo', 'pano'):
        if nome == 'corpo': nv = q['niv'][-1]; F, FU = tri(nv['F']), tri(nv['FU']); UV = q['UV'][:nv['nu']]; ma, AT, _ = raster(UV, FU, vpar(F, FU, ats), S); b = q['niv'][nivel]; Fb, FUb = tri(b['F']), tri(b['FU']); Vb, Nb, UVb = q['V'][:b['nv']], q['N'][:b['nv']], q['UV'][:b['nu']]
        else: c = niveis['pano']['cortes'][min(nivel, 1)]; Fb, FUb, Vb, UVb = c['T'], c['TU'], c['V'], c['UV']; Nb = normais_tri(Vb, Fb); f = niveis['pano']['cortes'][1]; ma, AT, _ = raster(f['UV'], f['TU'], vpar(f['T'], f['TU'], np.concatenate([f['V'], normais_tri(f['V'], f['T']), aos['pano'][:, None]], 1)), S)
        mb, NB, tb = raster(UVb, FUb, vpar(Fb, FUb, Nb), S, .04); Pu, Pv = quadro_tri(Vb, Fb, UVb, FUb); mm = ma & mb; ia = np.zeros((S, S), np.int32) - 1; ia[ma] = np.arange(ma.sum()); ib = np.zeros((S, S), np.int32) - 1; ib[mb] = np.arange(mb.sum()); AT = AT[ia[mm]]; NB = NB[ib[mm]]; tb = tb[ib[mm]]; marca(nome, 'texels', int(mm.sum()))
        if nome == 'corpo': H, C, Rg = pinta_pele(None, lambda k: AT[:, onde[k]], vP, vR, S, ruido, fbm); N2 = AT[:, onde['N']]
        else: yy, xx = np.where(mm); H, C, Rg = pinta_pano(AT[:, :3], AT[:, 6], S, ruido, fbm, np.stack([xx / S, yy / S], 1)); N2 = AT[:, 3:6]
        cor[mm], rug[mm] = C, Rg; Hs[mm] = H; d = nd.distance_transform_edt(~mm, return_distances=False, return_indices=True); hu, hv = inclina(Hs, mm, S, (d[0], d[1])); N2 = N2 / np.maximum(np.linalg.norm(N2, axis=1), 1e-9)[:, None]; pu, pv = Pu[tb], Pv[tb]; _, gu, gv = normal_tangente(N2, N2, pu, pv); alvo = N2 - gu * hu[:, None] - gv * hv[:, None]; alvo /= np.linalg.norm(alvo, axis=1)[:, None]; o, _, _ = normal_tangente(alvo, NB, pu, pv); nor[mm] = o; cheio |= mm
    d = nd.distance_transform_edt(~cheio, return_distances=False, return_indices=True); cor, nor, rug = cor[d[0], d[1]], nor[d[0], d[1]], rug[d[0], d[1]]; pinta_caixas(cor, nor, rug, S, ruido, fbm); return cor, nor, rug
def quadro_tri(V, T, UV, TU):
    a, b = V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]; p, q = UV[TU[:, 1]] - UV[TU[:, 0]], UV[TU[:, 2]] - UV[TU[:, 0]]; d = p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]; d = np.where(np.abs(d) < 1e-14, 1e-14, d)[:, None]; return (a * q[:, 1:] - b * p[:, 1:]) / d, (b * p[:, :1] - a * q[:, :1]) / d
