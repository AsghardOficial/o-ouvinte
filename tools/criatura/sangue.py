# sangue.py — sangue por cima da pele ja pintada pelo forno (cor, relevo e brilho): boca, queixo, pescoco e peito, lagrimas das
# orbitas vazias, orelhas, maos e antebracos encharcados, joelhos, pes, respingos, dentes e calca. Le D/cor_*.jpg, nor_*.jpg e rug_*.jpg
# e grava as versoes com sangue em D/s/. Uso: python3 gerar.py <D> sangue
import os, time, numpy as np, scipy.ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
import forno
from molde import suave
def anda(V, N, arv, ini, dire, comp, raio, rg, torto=.16, passo=.003, gota=1.55, para=.20):
    """varios fios de sangue ao mesmo tempo, grudados na pele: cada um desce (dire) por 'comp' metros; devolve pontos e raios"""
    p = np.array(ini, float); M = len(p); g0 = np.broadcast_to(np.asarray(dire, float), (M, 3)).copy(); comp = np.broadcast_to(comp, M).astype(float).copy(); raio = np.broadcast_to(raio, M); a = np.zeros(M); vivo = np.ones(M, bool); L = [[] for _ in range(M)]
    for k in range(int(comp.max() / passo) + 1):
        vivo &= k * passo < comp; j = np.where(vivo)[0]
        if not len(j): break
        _, i = arv.query(p[j], workers=-1); v, n = V[i], N[i]; q = p[j] - n * ((p[j] - v) * n).sum(1)[:, None]; g = g0[j] - n * (g0[j] * n).sum(1)[:, None]; lg = np.linalg.norm(g, axis=1); ok = lg > para; vivo[j[~ok]] = False
        a[j] = a[j] * .86 + rg.normal(0, torto, len(j)); g /= np.maximum(lg, 1e-6)[:, None]; la = np.cross(n, g); d = g * np.cos(a[j])[:, None] + la * np.sin(a[j])[:, None]
        for t, w in enumerate(j): L[w].append(q[t])
        p[j] = q + d * passo
    P, R = [], []
    for w in range(M):
        l = np.array(L[w]); 
        if len(l) < 3: continue
        u = np.linspace(0, 1, len(l)); c = len(l) * passo; nn = nd.gaussian_filter1d(rg.normal(0, 1, len(l)), 2.5, mode='nearest') * 1.5; r = raio[w] * (1 - .42 * u) * (1 + .22 * nn); f = np.exp(-(((1 - u) * c - raio[w] * 1.1) / (raio[w] * 1.5)) ** 2); r = np.maximum(r, .0006) * (1 + (gota - 1) * f); t = np.linspace(0, len(l) - 1, (len(l) - 1) * 6 + 1); j = np.arange(len(l)); l = nd.gaussian_filter1d(l, .8, axis=0, mode='nearest'); P.append(np.stack([np.interp(t, j, l[:, c_]) for c_ in range(3)], 1)); R.append(np.interp(t, j, r))
    return (np.concatenate(P), np.concatenate(R)) if P else (np.zeros((0, 3)), np.zeros(0))
def perto(P, pts, R, k=4):
    """campo dos fios: 1 no meio, 0 na beirada, negativo fora"""
    if not len(pts): return np.full(len(P), -9., np.float32)
    d, i = cKDTree(pts).query(P, k=k, distance_upper_bound=.03, workers=-1); r = np.append(R, 1.)[i]; return np.where(np.isfinite(d), 1 - d / r, -9.).max(1).astype(np.float32)
def mapas(m, niveis, aos, ks, r, cab, S, ruido, fbm):
    """quanto sangue ha em cada ponto do atlas: f (>0 = tem), seco (0 fresco, 1 velho), grosso (0..1)"""
    tri = lambda F: np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); q = niveis['corpo']; at, onde, _ = forno.atributos(m, q, ks, r, aos['corpo'], cab); nv = q['niv'][-1]; F, FU = tri(nv['F']), tri(nv['FU']); ix = np.zeros(int(FU.max()) + 1, int); ix[FU.ravel()] = F.ravel(); ma, A_, _ = forno.raster(q['UV'][:nv['nu']], FU, at[ix], S)
    A = lambda k: A_[:, onde[k]]; P, NO = A('P'), A('N'); T = m.T; Vv, Nv = q['P0'], q['N'] / np.maximum(np.linalg.norm(q['N'], axis=1), 1e-9)[:, None]; arv = cKDTree(Vv); av = lambda k: at[:, onde[k]]; rg = np.random.default_rng(1987); Q = P - cab
    n1, n2, n3 = fbm(P * 11, 4, 201), fbm(P * 34, 4, 203), fbm(P * 120, 3, 205); fora = av('boca') < .5; zv = Vv - cab; baixo = [0, -1, 0]; PT, RR, SE = [], [], []
    def fios(sel, n, comp, raio, dire=baixo, seco=0., **o):
        k = np.where(sel & fora)[0]
        if not len(k): print('  sem lugar para o fio'); return
        i = rg.choice(k, n); a, b = anda(Vv, Nv, arv, Vv[i], dire, rg.uniform(*comp, n) * rg.uniform(.45, 1, n), rg.uniform(*raio, n), rg, **o); PT.append(a); RR.append(b); SE.append(np.full(len(a), seco))
    lb = av('labio'); fr = zv[:, 2] > .03; ce, ne, tr = av('ce'), av('ne'), av('tr')
    # boca: escorre do labio de baixo pelo queixo; do queixo para o pescoco; do pescoco para o peito e a barriga
    fios((lb > .45) & (zv[:, 1] < -.045) & fr, 34, (.03, .11), (.0018, .0046)); fios((lb > .45) & (zv[:, 1] > -.045) & fr, 10, (.02, .07), (.0012, .0026))
    fios((ne > .5) & (Vv[:, 1] > 2.36) & (Nv[:, 2] > .25), 20, (.08, .34), (.0030, .0062)); fios((tr > .5) & (Vv[:, 1] > 2.12) & (Vv[:, 1] < 2.24) & (Vv[:, 2] > .05) & (np.abs(Vv[:, 0]) < .085), 17, (.12, .62), (.0030, .0068)); fios((tr > .5) & (Vv[:, 1] > 1.75) & (Vv[:, 1] < 2.1) & (Vv[:, 2] > .06) & (np.abs(Vv[:, 0]) < .12), 12, (.06, .30), (.0018, .0040), seco=.6)
    # lagrimas de sangue das orbitas vazias, nariz e orelhas
    e_ = np.hypot((np.abs(zv[:, 0]) - .0425) / .029, (zv[:, 1] - .045) / .026)
    for s in (-1, 1): fios((np.sign(Vv[:, 0]) == s) & (e_ > .55) & (e_ < .95) & (zv[:, 1] < .034) & (zv[:, 2] > .04) & (ce > .5), 6, (.05, .125), (.0014, .0030), seco=.25, para=.10); fios((np.sign(Vv[:, 0]) == s) & (av('orelha') > .5) & (np.abs(zv[:, 0]) < .115) & (zv[:, 1] < -.01), 5, (.03, .10), (.0012, .0026), seco=.35)
    fios((np.abs(zv[:, 0]) < .014) & (np.abs(zv[:, 1] + .014) < .007) & (zv[:, 2] > .07) & (ce > .5), 5, (.012, .034), (.0011, .0022), seco=.3)
    # bracos: de quando ele levanta as maos, o sangue corre do pulso para o cotovelo
    for L in 'ED':
        ax = T['ante' + L] - T['mao' + L]; ax = ax / np.linalg.norm(ax); u = ((Vv - T['ante' + L]) @ -ax) / .86; dl = np.linalg.norm(Vv - T['ante' + L] + (u * .86)[:, None] * ax, axis=1); bra = (dl < .11) & (np.sign(Vv[:, 0]) == np.sign(T['mao' + L][0]))
        fios(bra & (u > .62) & (u < .95), 26, (.10, .52), (.0024, .0056), dire=ax, seco=.30, torto=.10); fios(bra & (u > .30) & (u < .62), 7, (.05, .22), (.0016, .0034), dire=ax, seco=.75, torto=.10)
        fios((np.sign(Vv[:, 0]) == np.sign(T['pe' + L][0])) & (Vv[:, 1] > .42) & (Vv[:, 1] < .72) & (Nv[:, 2] > .3) & (np.abs(Vv[:, 0]) < .34), 9, (.06, .34), (.0016, .0038), seco=.7)
    pts, R, se = np.concatenate(PT), np.concatenate(RR), np.concatenate(SE); f = perto(P, pts, R); _, ip = cKDTree(pts).query(P, distance_upper_bound=.03, workers=-1); sec = np.append(se, .5)[ip].astype(np.float32); f = np.where(f > -1, f * .75 + .10 * n3, f)
    # respingos: gotas pequenas em volta da boca, no peito, nos bracos e nas pernas
    CP, CR = [], []
    for sel, n, (a, b) in (((ce > .5) & (zv[:, 2] > .02) & fora, 130, (.0008, .0036)), ((tr + ne > .5) & (Vv[:, 2] > .02) & (Vv[:, 1] > 1.42), 260, (.0010, .0062)), ((av('s') < 4.6) & (av('s') > 3) & (tr + ne + ce < .3) & (np.abs(Vv[:, 0]) > .3), 170, (.0010, .0052)), ((Vv[:, 1] < .9) & (Vv[:, 1] > .1), 150, (.0010, .0050))):
        k = np.where(sel)[0]; w = np.exp(-np.linalg.norm(Vv[k] - (cab + [0, -.05, .1]), axis=1) / .16) + .06 if n in (130,) else np.ones(len(k)); i = rg.choice(k, n, p=w / w.sum()); rr = a + (b - a) * rg.random(n) ** 3.2; CP.append(Vv[i]); CR.append(rr); g = rr > .0030; c, d = anda(Vv, Nv, arv, Vv[i][g], baixo, rr[g] * rg.uniform(4, 16, g.sum()), rr[g] * .5, rg) if g.any() else (np.zeros((0, 3)), np.zeros(0)); CP.append(c); CR.append(d)
    fr_ = perto(P, np.concatenate(CP), np.concatenate(CR)); fr_ = np.where(fr_ > -1, fr_ * .75 + .12 * n3, fr_); sec = np.where(fr_ > f, .35 + .5 * suave(-.1, .3, n1), sec); f = np.maximum(f, fr_)
    # manchas grandes, com beirada de borrao
    lab, vol, qx, mao, pe, bo, cE, nE, tE = (A(k) for k in ('labio', 'volta', 'queixo', 'mao', 'pe', 'boca', 'ce', 'ne', 'tr')); frente = suave(.02, .09, Q[:, 2]); rs = lambda x: x + .34 * n2 + .22 * n1 + .10 * n3
    # a boca: nada de contorno certinho (parecia batom): placas quebradas no labio de cima, e do labio de baixo para o queixo tudo escorrido em riscos
    torto = .8 * ruido(P * 19, 261) + .35 * ruido(P * 47, 263); risco = fbm(np.stack([P[:, 0] * 46 + torto, P[:, 1] * 5.5, P[:, 2] * 22 + torto], 1), 4, 265); bx = suave(-.036, -.060, Q[:, 1]); lad = 1 - .75 * suave(.35, 1.15, np.abs(A('f') + .25 * n1))
    boca = np.maximum(lab * .52, vol * .50) + bx * (.16 * lab + .30 * vol + qx * cE * .52 * lad) - .60 + .52 * n2 + .30 * n1 + .16 * n3 + bx * .62 * risco; boca = boca * np.where(cE + nE > .3, 1, 0) - 9 * (cE + nE < .05)
    pesc = rs(nE * suave(-.2, .3, NO[:, 2]) * .52 + tE * np.exp(-((P[:, 0] / .10) ** 2)) * suave(1.80, 2.24, P[:, 1]) * suave(.02, .08, P[:, 2]) * .56 - .60)
    ari = fbm(np.stack([A('s') * 13, np.arctan2(NO[:, 0], NO[:, 2]) * 1.6, P[:, 0] * 3], 1), 4, 221); maos = np.where(mao > .02, mao * 1.10 + .55 * ari + .40 * n2 + .14 * n3 + .20 * n1 - .56, -9)
    jo = np.exp(-(((np.abs(P[:, 0]) - .196) / .075) ** 2 + ((P[:, 1] - .63) / .085) ** 2)) * suave(-.1, .5, NO[:, 2]); joe = rs(jo * .85 - .68); pes = np.where(pe > .02, rs(pe * .55 + .75 * suave(-.03, -.115, P[:, 1]) + .25 * suave(.16, .24, P[:, 2]) - .86), -9)
    big = np.stack([boca, pesc, maos, joe, pes]).astype(np.float32); sb = np.stack([.10 + .5 * suave(.0, .4, n1), .22 + .7 * suave(-.1, .35, n1), .80 - .80 * suave(-.10, .32, .8 * n1 + .7 * ari + .5 * (mao - .7)), np.full(len(P), .85), .72 - .5 * suave(.0, .5, n1)]); w = big.argmax(0); bm = big.max(0) * 1.5; c = np.arange(len(P)); sec = np.where(bm > f, sb[w, c], sec); esfr = suave(.16, .02, bm) * (bm > f)      # borrao: onde o sangue ja saiu, fica so a mancha
    f = np.maximum(f, bm); f = np.where(bo > .5, -9, f); aber = suave(.35, .62, fbm(P * [60, 60, 60], 3, 231) + .5 * n1) * (w == 2) * (mao < .8); f -= aber * .55
    f = np.clip(f, -1, 1); G = np.zeros((S, S, 4), np.float32); G[..., 0] = -1; G[ma] = np.stack([f, sec, esfr, n3], 1)
    # calca: a frente das coxas e a barra encharcadas (velho), com respingo
    pa = niveis['pano']['cortes'][2]; i3 = np.zeros(int(pa['TU'].max()) + 1, int); i3[pa['TU'].ravel()] = pa['T'].ravel(); mp, Pp, _ = forno.raster(pa['UV'], pa['TU'], pa['V'][i3], S); b1, b2, b3 = fbm(Pp * [9, 6, 9], 4, 241), fbm(Pp * 40, 3, 243), fbm(Pp * 150, 3, 245); lado = suave(.05, .12, np.abs(Pp[:, 0])); fp = (.40 * suave(.95, .72, Pp[:, 1]) + .34 * lado * suave(-.02, .06, Pp[:, 2]) - .50) + .62 * b1 + .22 * b2 + .10 * b3; G[mp] = np.stack([np.clip(fp, -1, 1), np.full(len(Pp), .92), np.full(len(Pp), .5), b3], 1)
    cheio = ma | mp; d = nd.distance_transform_edt(~cheio, return_distances=False, return_indices=True); perto_ = nd.distance_transform_edt(~cheio) < S / 40; H = G[d[0], d[1]]; H[~perto_, 0] = -1; pn = np.zeros((S, S), bool); pn[mp] = True; pn = pn[d[0], d[1]]; return H, pn
def aplica(cor, nor, rug, H, pano, S, ruido):
    """pinta: filme fino = tinge a pele; grosso = vermelho escuro molhado; velho = marrom fosco, craquelado"""
    f, seco, esf, n3 = (H[..., i] for i in range(4)); r = np.random.default_rng(5); g = nd.gaussian_filter(r.normal(0, 1, (S, S)).astype(np.float32), 1.1 * S / 2048); g /= g.std(); f = f + .030 * g; k = suave(.0, .075, f); gr = suave(.05, .42, f) * (1 - .55 * esf); beira = suave(.0, .05, f) * suave(.17, .06, f); seco = np.clip(seco + .10 * g * .5, 0, 1); se = suave(.35, .75, seco)
    x = lambda a: a[..., None]; C = cor; tinge = C * np.array([.80, .20, .17], np.float32); fres = np.array([.265, .017, .014], np.float32) * (1 - x(gr)) + np.array([.150, .006, .008], np.float32) * x(gr); velho = np.array([.150, .040, .030], np.float32) * (1 - x(gr)) + np.array([.085, .022, .018], np.float32) * x(gr); velho = velho * (1 + .22 * x(np.clip(n3 + .4 * g * .4, -1, 1))); B = fres * (1 - x(se)) + velho * x(se); op = np.clip(.52 + .48 * gr + .25 * beira, 0, 1); B = B * (1 + .34 * x(np.clip(n3 + .25 * g, -1, 1))); B = tinge * x(1 - op) + B * x(op); B = B * (1 - .35 * x(beira)); k = k * np.where(pano, .80, 1); cor2 = C * (1 - x(k)) + B * x(k)
    cr = suave(.35, .9, seco) * suave(.9, 1.7, g) * k * ~pano; cor2 = cor2 * (1 - .5 * x(cr)) + C * .5 * x(cr)                                     # craquelado do velho
    w = (1 - se) * k; w2 = w * suave(.02, .16, f); rug2 = rug.copy(); rug2[..., 0] = np.where(pano, rug[..., 0], rug[..., 0] * (1 - k) + (.98 * (1 - se) + .06 * se) * k); ro = (.20 - .06 * gr) * (1 - se) + (.70 + .10 * np.clip(n3, -1, 1)) * se; ro = np.where(pano, .62, ro); rug2[..., 1] = rug[..., 1] * (1 - k) + ro * k; rug2[..., 2] = rug[..., 2] * (1 - .65 * k)
    h = nd.gaussian_filter((suave(.0, .30, f) * (.00075 * (1 - se) + .00030 * se) + .00010 * k * se * g * .5) * ~pano, .7 * S / 2048); e = S / 2048 / .00125; gx = np.gradient(h, axis=1) * e; gy = np.gradient(h, axis=0) * e; n = nor * 2 - 1; al = 1 - .55 * w2; n = np.stack([n[..., 0] * al - gx * n[..., 2], n[..., 1] * al + gy * n[..., 2], n[..., 2]], 2); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-6); return cor2, n * .5 + .5, rug2
def caixas(cor, nor, rug, S, ruido, fbm):
    """dentes manchados desde a gengiva, gengiva e lingua sangrando, garras sujas, baba vermelha"""
    for nome, (u0, v0, w, h) in forno.CAIXAS.items():
        if nome in ('corda', 'fiapo', 'fio'): continue
        x0, x1 = int(np.floor(u0 * S)), int(np.ceil((u0 + w) * S)); y0, y1 = int(np.floor((1 - v0 - h) * S)), int(np.ceil((1 - v0) * S)); X, Y = np.meshgrid(((np.arange(x0, x1) + .5) / S - u0) / w, (1 - (np.arange(y0, y1) + .5) / S - v0) / h); sh = X.shape; x, y = X.ravel(), Y.ravel(); C, R = cor[y0:y1, x0:x1].reshape(-1, 3), rug[y0:y1, x0:x1].reshape(-1, 3)
        if nome == 'dente': k = np.clip(np.floor(x * 8), 0, 7); a = x * 8 - k; q = np.stack([a * 1.3 + k * 9, y * 1.1, k * 3.7], 1); n1, n2 = fbm(q * 2.4, 4, 303), fbm(q * [11, .9, 1], 3, 309); ate = .30 + .42 * ((k * 5 + 2) % 8) / 8; f = (ate - y) * 1.5 + .55 * n2 + .35 * n1; ses = .25
        elif nome == 'garra': k = np.clip(np.floor(x * 3), 0, 2); a = x * 3 - k; q = np.stack([a * 2 + k * 5, y * 1.2, k * 2.1], 1); n1, n2 = fbm(q * 2.5, 4, 333), fbm(q * [13, .9, 1], 3, 339); f = -.10 + .55 * n2 + .55 * n1 + .35 * suave(.35, 1, y); ses = .4
        elif nome == 'lingua': q = np.stack([x * 9, y * 2.2, x * 0], 1); n1, n2 = fbm(q * .7, 4, 363), fbm(q * [.8, 5, 1], 3, 367); f = -.12 + .6 * n1 + .4 * n2 + .30 * suave(.5, 0, x); ses = 0.
        elif nome == 'baba': n1 = fbm(np.stack([x * 1.5, y * 4, x * 0], 1), 3, 381); f = .10 + .5 * n1 + .35 * suave(.8, 0, y); ses = 0.
        else: q = np.stack([x * 1.3, y * 20, x * 0], 1); n1, n2 = fbm(q * .9, 4, 353), fbm(q * 3.4, 3, 359); f = -.02 + .7 * n1 + .35 * n2; ses = 0.
        k = suave(.0, .10, f)[:, None]; g = suave(.05, .5, f)[:, None]; B = np.array([.310, .020, .016]) * (1 - g) + np.array([.175, .008, .009]) * g; B = B * (1 - ses) + np.array([.150, .040, .030]) * ses; op = .55 + .45 * g; C2 = C * (1 - k) + (C * [.78, .22, .18] * (1 - op) + B * op) * k; R2 = R.copy(); R2[:, 0] = np.maximum(R[:, 0], k[:, 0] * (.95 - .5 * ses)); R2[:, 1] = R[:, 1] * (1 - k[:, 0]) + (.18 + .35 * ses) * k[:, 0]; cor[y0:y1, x0:x1] = C2.reshape(*sh, 3); rug[y0:y1, x0:x1] = R2.reshape(*sh, 3)
def etapa(D, o, m, aos, TAM, ruido, fbm):
    os.makedirs(D + '/s', exist_ok=True); t = time.time(); arq = D + '/s/mapas.npz'; S0 = 2048; o['niveis']['corpo']['lacos'] = o['info']['lacos']; H, pano = mapas(m, o['niveis'], aos, o['ks'], o['r'], np.asarray(m.T['cabeca']), S0, ruido, fbm); print('mapas %.1fs' % (time.time() - t), 'pele com sangue %.1f%%' % (100 * (H[..., 0] > .04).mean()), flush=True); feitos = []
    for S in TAM:
        if not os.path.exists(D + '/cor_%d.jpg' % S): print('sem', S); continue
        t = time.time()
        if S == S0: h, p = H, pano
        elif S < S0: j = S0 // S; h = H.reshape(S, j, S, j, 4).mean((1, 3)); p = pano[::j, ::j]
        else: j = S // S0; h = np.stack([nd.zoom(H[..., i], j, order=1, mode='nearest', grid_mode=True) for i in range(4)], 2); p = np.repeat(np.repeat(pano, j, 0), j, 1)
        le = lambda k: np.asarray(Image.open(D + '/%s_%d.jpg' % (k, S)).convert('RGB'), np.float32) / 255; c, n, r = aplica(le('cor'), le('nor'), le('rug'), h, p, S, ruido); caixas(c, n, r, S, ruido, fbm)
        for k, a, ql in (('cor', c, 88), ('nor', n, 90), ('rug', r, 86)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(D + '/s/%s_%d.jpg' % (k, S), quality=ql, subsampling=0 if k != 'cor' else 1, optimize=True)
        print('sangue', S, '%.1fs' % (time.time() - t), {k: os.path.getsize(D + '/s/%s_%d.jpg' % (k, S)) // 1024 for k in ('cor', 'nor', 'rug')}, flush=True)
