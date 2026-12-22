# cabelo.py - penteados em mechas ("hair cards"): cada mecha e uma fita que nasce no couro cabeludo, segue o penteado,
# cai com o peso, nao entra na cabeca nem nos ombros e recebe uma textura de fios. Tudo desenhado aqui.
import os, sys, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
import cc

C, R = np.array([0, 1.628, .032]), np.array([.080, .084, .102])          # centro e raios do cranio
CIMA = np.array([0, 1., 0]); un = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))
sv = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
COL = 8                                                                   # colunas da textura de fios

class Couro:
    """superficie da cabeca (e do corpo, para o cabelo comprido) + mascara de onde nasce cabelo"""
    def __init__(s, P):
        import gerar as g
        p = g.somar_sub(P['pele'], 1); V, F = p['V'], p['F']; N = cc.normais(V, F); s.V, s.F, s.N, s.W = V, F, N, p['W']
        # onde o penteado de referencia encosta na cabeca = couro cabeludo; as orelhas ficam de fora
        q = g.somar_sub(P['cab_short01'], 1)['V']; d, _ = cKDTree(q).query(V); m = 1 - sv(.006, .012, d); q2 = g.somar_sub(P['cab_short04'], 2)['V']; d2, _ = cKDTree(q2).query(V); m = np.maximum(m, 1 - sv(.005, .011, d2))
        esp = cKDTree(V).query(V * [-1, 1, 1])[1]; m = np.maximum(m, m[esp]); nuca = 1.508 + .012 * sv(0, .042, np.abs(V[:, 0])); m[(V[:, 2] < -.02) & (V[:, 1] > nuca + .006) & (V[:, 1] < 1.60)] = 1; m *= sv(nuca - .008, nuca + .010, V[:, 1]); orelha = (np.abs(V[:, 0]) > .060) & (((V[:, 2] - .0295) / .0165) ** 2 + ((V[:, 1] - 1.579) / .0300) ** 2 < 1.12); m[orelha] = 0; m[(np.abs(V[:, 0]) > .06) & (V[:, 1] > 1.602) & (V[:, 2] > -.03) & (V[:, 2] < .066)] = 1; m *= np.where(V[:, 2] > .036, sv(1.566, 1.584, V[:, 1]), 1)
        frente = 1.672 - .010 * sv(.0, .05, np.abs(V[:, 0])) ; m *= np.where(V[:, 2] > .075, sv(-.004, .004, V[:, 1] - frente), 1); m[(V[:, 2] > .10) & (V[:, 1] < 1.66)] = 0
        A = np.zeros(len(V));
        for _ in range(6): # suaviza a borda
            f = m[F].mean(1); A[:] = 0; cnt = np.zeros(len(V))
            for j in range(4): np.add.at(A, F[:, j], f); np.add.at(cnt, F[:, j], 1)
            m2 = A / np.maximum(1, cnt); m = np.where(orelha, 0, m2)
        m[V[:, 1] > 1.69] = 1; s.m = m; s.orelha = orelha
        cabeca = V[:, 1] > 1.42; s.arv = cKDTree(V[cabeca]); s.aV, s.aN = V[cabeca], un(N[cabeca])
        j = g.somar_sub(P['jaqueta'], 1); jN = cc.normais(j['V'], j['F']); t = V[:, 1] > 1.2; s.cV = np.concatenate([V[t], j['V']]); s.cN = un(np.concatenate([N[t], jN])); s.arvC = cKDTree(s.cV)

    def raizes(s, n, rnd, peso=None, minimo=.5):
        """n raizes bem espalhadas: sorteia muitas e fica com as mais distantes entre si"""
        F = s.F[(s.m[s.F].mean(1) > minimo * .4)]; T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); a = np.linalg.norm(np.cross(s.V[T[:, 1]] - s.V[T[:, 0]], s.V[T[:, 2]] - s.V[T[:, 0]]), axis=1); k = rnd.choice(len(T), n * 14, p=a / a.sum())
        r = rnd.random((len(k), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; b = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1); p = np.einsum('ij,ijk->ik', b, s.V[T[k]]); nn = un(np.einsum('ij,ijk->ik', b, s.N[T[k]])); m = (b * s.m[T[k]]).sum(1)
        ok = m > minimo; p, nn, m = p[ok], nn[ok], m[ok]
        if peso is not None: w = peso(p); ok = rnd.random(len(p)) < w; p, nn, m = p[ok], nn[ok], m[ok]
        # escolha por distancia minima (malha 3D)
        dmin = np.sqrt(.055 / n) * .72; usado = {}; sel = []
        for i, q in enumerate(np.floor(p / dmin).astype(int)):
            viz = False
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for dz in (-1, 0, 1):
                        for l in usado.get((q[0] + dx, q[1] + dy, q[2] + dz), ()):
                            if ((p[i] - p[l]) ** 2).sum() < dmin * dmin: viz = True; break
                        if viz: break
                    if viz: break
                if viz: break
            if not viz: usado.setdefault(tuple(q), []).append(i); sel.append(i)
            if len(sel) >= n: break
        return p[sel], nn[sel], m[sel]

    def fora(s, p, folga, corpo=False):
        arv, V, N = (s.arvC, s.cV, s.cN) if corpo else (s.arv, s.aV, s.aN)
        _, i = arv.query(p, k=3); q = V[i].mean(1); n = un(N[i].mean(1)); d = ((p - q) * n).sum(1); f = np.maximum(0, folga - d); return p + n * f[:, None], n, d + f

def ruido(p, f, sem):  # ruido suave barato: soma de senos com direcoes sorteadas
    r = np.random.default_rng(sem); o = np.zeros((len(p), 3))
    for k in range(5): w = r.normal(size=(3, 3)) * f * (1 + k * .35); o += np.sin(p @ w.T + r.random(3) * 6.28) / (1 + k * .4)
    return o / 2.2

def crescer(co, raiz, nor, o, rnd):
    """faz as mechas crescerem. o: comp (N), pente(p, t) -> direcao, levanta, peso, passo, folga (N) ..."""
    n, S = len(raiz), o.get('seg', 7); L = o['comp']; P = np.zeros((n, S + 1, 3)); D = np.zeros((n, S + 1, 3)); H = np.zeros((n, S + 1)); NN = np.zeros((n, S + 1, 3))
    lev = o['levanta']; d = un(nor * lev[:, None] + o['pente'](raiz, 0.) * (1 - lev)[:, None]); p = raiz - nor * .001; P[:, 0] = p; D[:, 0] = d; NN[:, 0] = nor; f = o['folga']; vivo = np.ones(n, bool); fase = rnd.random(n) * 6.28
    for k in range(1, S + 1):
        t = k / S; alvo = o['pente'](p, t); d = un(d * o.get('rigido', 1.) + alvo * o.get('segue', .6) - CIMA * (o['peso'] * t)[:, None] + ruido(raiz, o.get('fr', 60), o.get('sem', 1)) * o.get('baguncado', .15) * (.4 + t) + rnd.normal(size=(n, 3)) * o.get('solto', .04))
        q = p + d * (L / S)[:, None]; q, nn, h = co.fora(q, f * min(1, t * 2.2) + .0008, o.get('corpo', False))
        if 'corta' in o: ab = o['corta'](q); vivo &= ~ab
        q = np.where(vivo[:, None], q, p + d * 1e-5); d = un(q - p) * .7 + d * .3; d = un(d); p = q; P[:, k] = p; D[:, k] = d; H[:, k] = h; NN[:, k] = nn
    if o.get('cacho', 0) is not None and np.any(o.get('cacho', 0)): # cachos: a mecha gira em volta do proprio caminho
        t = np.linspace(0, 1, S + 1)[None]; a = fase[:, None] + t * 6.283 * np.asarray(o['voltas']).reshape(-1, 1); lado = un(np.cross(D, NN)); r = (np.asarray(o['cacho']).reshape(-1, 1) * np.minimum(1, t * 2.5))[..., None]; P = P + lado * np.cos(a)[..., None] * r + NN * (np.sin(a)[..., None] + .6) * r
    return P, NN, H

def fitas(P, NN, larg, col, rnd, o, h=None):
    """transforma os caminhos em fitas com 3 vertices de largura (o meio um pouco mais alto)"""
    n, K = P.shape[:2]; T = np.gradient(P, axis=1); T = un(T); S = un(np.cross(T, NN)); g = (rnd.random(n) - .5) * o.get('gira', .7); c, s = np.cos(g)[:, None, None], np.sin(g)[:, None, None]; S = S * c + np.cross(T, S) * s; U = un(np.cross(S, T)); t = np.linspace(0, 1, K)
    per = o.get('perfil', lambda t: .62 + .5 * np.sin(np.pi * np.clip(t * 1.15 + .08, 0, 1)) - .35 * t ** 3)(t); w = larg[:, None] * per[None]; V = np.stack([P - S * w[..., None] * .5, P + S * w[..., None] * .5], 2).reshape(-1, 3)
    cr = un((P - C) / R ** 1.0); Nc = un(cr * (1 - o.get('nfita', .4)) + NN * o.get('nfita', .4)); N = np.stack([un(Nc - S * .5), un(Nc + S * .5)], 2).reshape(-1, 3)
    esp = rnd.random(n) < .5; u0, u1 = (col + .03) / COL, (col + .97) / COL; u0, u1 = np.where(esp, u1, u0), np.where(esp, u0, u1); comp = np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1); v0 = np.clip(comp / np.maximum(1e-4, larg) / COL * o.get('estica', 1.5), .30, .99)[:, None]; vv = np.repeat(v0 * (1 - t[None]) + .004, 1, 0) if n else v0
    UV = np.stack([np.stack([np.repeat(u0[:, None], K, 1), np.repeat(u1[:, None], K, 1)], 2), np.repeat(vv[..., None], 2, 2)], 3).reshape(-1, 2)
    ao0 = o.get('ao0', .42); ao = ao0 + (1 - ao0) * np.clip(t[None] * 1.25 + .05, 0, 1); lh = o['folga'] / max(1e-6, o['folga'].max()); ao = ao * (.5 + .5 * lh[:, None]); AO = np.repeat(ao[..., None], 2, 2).reshape(-1)
    FIO = np.concatenate([np.repeat(T[:, :, None], 2, 2).reshape(-1, 3), np.repeat(rnd.random(n) * 2 - 1, K * 2)[:, None]], 1); b = (np.arange(n)[:, None] * K * 2 + np.arange(K - 1)[None] * 2).ravel()
    I = np.stack([b, b + 1, b + 2, b + 1, b + 3, b + 2], 1).reshape(-1, 3); return dict(V=V, N=N, UV=UV, AO=AO, FIO=FIO, I=I)

def juntar(l):
    o, k = {}, 0
    for c in ('V', 'N', 'UV', 'AO', 'FIO'): o[c] = np.concatenate([p[c] for p in l])
    I = []
    for p in l: I.append(p['I'] + k); k += len(p['V'])
    o['I'] = np.concatenate(I); return o

def no_couro(V, N, d):
    """direcao dos fios deitada na pele; onde o pente aponta para fora da cabeca vale 'para baixo e para tras'"""
    pr = lambda q: q - N * (q * N).sum(1)[:, None]; a = pr(un(d)); l = np.linalg.norm(a, axis=1); w = (sv(.30, .70, l) * sv(-.10, .55, ((V - C) / R)[:, 1]))[:, None]; return un(un(a) * w + un(pr(np.repeat(np.array([[0, -1., -.32]]), len(V), 0))) * (1 - w))

def casca(co, alto, frouxo=.72, uv0=.05):
    """miolo fechado de um penteado volumoso (black power): ninguem ve a cabeca atraves dos cachos"""
    F = co.F[(co.m[co.F] > .25).all(1)]; u, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 4); V, N = co.V[u], un(co.N[u]); r0 = un(V - (C - [0, .02, .008])); b = ruido(V, 150, 9)[:, :1] * .0028 + ruido(V, 310, 4)[:, :1] * .0016; Q = V + r0 * (alto(V, co.m[u]) * frouxo)[:, None] + r0 * b
    I = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); I = I[:, ::1]; n = cc.normais(Q, F); n = np.where(((n * r0).sum(1) < 0)[:, None], -n, n); T = un(np.cross(n, ruido(V, 240, 2) + [.01, .02, .03])); z = np.random.default_rng(3).random((len(V), 2)); UV = np.stack([(.08 + .84 * z[:, 0]) / COL, .35 + .5 * z[:, 1]], 1)
    return dict(V=Q, N=un(n), UV=UV, AO=.30 + .16 * z[:, 1], FIO=np.concatenate([T, z[:, 1:] * 1.2 - .8], 1), I=I)

def touca(co, pente, alto=.0016, borda=(.30, .62)):
    """camada de baixo: o proprio couro cabeludo pintado de cabelo, com a borda sumindo aos poucos"""
    F = co.F[(co.m[co.F] > .12).all(1)]; u, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 4); V, N = co.V[u], un(co.N[u]); T = no_couro(V, N, pente(V, .3)); L = np.cross(N, T); a = sv(borda[0], borda[1], co.m[u])
    uu = (V * un(np.array([[1., .35, .6]]))).sum(1) * 9; uu = np.abs((uu % 2) - 1); UV = np.stack([(.06 + .88 * uu) / COL, .55 + .3 * np.sin(V[:, 1] * 60 + V[:, 2] * 40)], 1)
    I = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); return dict(V=V + N * alto * a[:, None], N=N, UV=UV, AO=a, FIO=np.concatenate([T, np.zeros((len(V), 1))], 1), I=I, W=co.W[u])

# ---------- penteados ----------
def zonas(p):
    u = (p - C) / R; topo = sv(.45, .80, u[:, 1]); nuca = sv(.1, -.45, u[:, 1]) * sv(.1, -.4, u[:, 2]); return u, topo, nuca, sv(.35, .8, u[:, 2]) * sv(.35, .6, u[:, 1])

def pente_coroa(p, frente=(0, 0, 1.), baixo=1.):  # sai do redemoinho (atras, em cima) e desce para todos os lados
    u, topo, nuca, fr = zonas(p); red = np.array([.012, 1.71, -.008]); d = un(p - red); d[:, 1] -= .35 * baixo * (1 - topo); f = np.asarray(frente, float); return un(d * (1 - .75 * topo)[:, None] + f[None] * (.75 * topo)[:, None])

def pente_risca(p, x0, puxa):
    """risca na frente: abre para os dois lados; do alto da cabeca para tras os fios descem retos pelas costas, sem buraco.
    abaixo da orelha o cabelo volta para o pescoco (senao vira uma cortina)"""
    u = (p - C) / R; atras = sv(.38, -.30, u[:, 2]); s = np.tanh((p[:, 0] - x0 * (1 - atras)) * 150); ax = np.abs(u[:, 0]); alto = sv(.30, .85, u[:, 1])
    lado = s * (.95 - .95 * sv(.2, .95, ax)) * (1 - .82 * atras) + p[:, 0] * 2.2 * atras * alto
    d = np.stack([lado, -.20 - 1.15 * np.maximum(sv(.25, .95, ax), sv(-.25, -.95, u[:, 2])), -.26 * alto * (1 - atras) - .85 * atras * alto - .10], 1); d = un(d); b = sv(1.605, 1.530, p[:, 1]) * puxa
    return un(d + np.stack([-p[:, 0] * 9, np.zeros(len(p)), -(p[:, 2] + .012) * 7 * (p[:, 2] < .03)], 1) * b[:, None])

def est(nome, co, n=1.):
    rnd = np.random.default_rng(abs(hash(nome)) % 1000 if False else sum(map(ord, nome)) * 7); L = []; q = lambda k: max(8, int(k * n))
    def camada(k, comp, pente, levanta, peso, folga, larg, colunas, filtro=None, **o):
        p, nn, m = co.raizes(q(k), rnd, filtro, o.pop('minimo', .42)); z = zonas(p); bo = sv(.40, .95, m); f = lambda a: np.broadcast_to(np.asarray(a(p, *z) if callable(a) else a, float), (len(p),)).copy(); c = f(comp) * rnd.uniform(1 - o.get('varia', .18), 1 + o.get('varia', .18), len(p)) * (1 - (1 - bo) * o.get('borda', .45) * rnd.random(len(p))); fl = f(folga) * rnd.uniform(.25, 1., len(p)) * ((.25 + .75 * sv(.55, .98, m)) if o.pop('rente', False) else 1)
        oo = dict(o, comp=c, pente=pente, levanta=np.clip(f(levanta) * rnd.uniform(.8, 1.2, len(p)), 0, .97), peso=f(peso), folga=fl)
        if 'cacho' in oo: oo['cacho'] = f(oo['cacho']); oo['voltas'] = f(oo['voltas']) * rnd.uniform(.85, 1.15, len(p))
        P, NN, H = crescer(co, p, nn, oo, rnd); w = f(larg) * rnd.uniform(.75, 1.25, len(p)) * (n ** -.55) * (.55 + .45 * bo); cc_ = np.where(bo < .55, rnd.choice([3, 4], len(p)), rnd.choice(colunas, len(p))) if max(colunas) < 5 else rnd.choice(colunas, len(p)); L.append(fitas(P, NN, w, cc_, rnd, oo)); return P
    borda = (.30, .62); pente = lambda p, t: pente_coroa(p)
    if nome == 'curto':      # curto bagunçado, franja solta (o padrao)
        pente = lambda p, t: pente_coroa(p, (.42, -.05, 1.))
        lado = lambda p: 1 - sv(.55, .8, ((p - C) / R)[:, 1]) * .97
        camada(1500, lambda p, u, to, nu, fr: .024 + .006 * to - .008 * nu, pente, .17, .30, lambda p, u, to, nu, fr: .0052 + .0015 * to - .0025 * nu, .0066, [1, 2, 3], lado, seg=4, baguncado=.10, fr=55, gira=.5, varia=.25)
        camada(760, lambda p, u, to, nu, fr: .046 + .014 * fr, pente, lambda p, u, to, nu, fr: .46 + .1 * fr, lambda p, u, to, nu, fr: .35 + .35 * fr, lambda p, u, to, nu, fr: .013 * to + .006, .0088, [1, 2, 3, 4], lambda p: sv(.40, .70, ((p - C) / R)[:, 1]), seg=6, baguncado=.36, fr=62, gira=.9, solto=.05)
    elif nome == 'topete':   # lados curtos, topo jogado para cima e para tras
        pente = lambda p, t: un(pente_coroa(p) * (1 - zonas(p)[1])[:, None] + np.array([.10, .10, -1.]) * zonas(p)[1][:, None] + np.stack([-np.tanh(p[:, 0] * 30) * .25, np.zeros(len(p)), np.zeros(len(p))], 1) * zonas(p)[1][:, None])
        camada(760, lambda p, u, to, nu, fr: .0085 + .012 * sv(.25, .75, u[:, 1]), pente, .16, .15, .0016, .0075, [2, 3, 4], lambda p: 1 - sv(.60, .80, ((p - C) / R)[:, 1]) * .98, seg=3, fr=50, baguncado=.05, gira=.25)
        camada(430, lambda p, u, to, nu, fr: .052 + .026 * fr, pente, lambda p, u, to, nu, fr: .55 + .34 * fr, .10, lambda p, u, to, nu, fr: .010 + .022 * fr, .0125, [1, 2, 3], lambda p: sv(.56, .76, ((p - C) / R)[:, 1]), seg=8, baguncado=.10, fr=45, segue=.42, rigido=1.2, gira=.6)
    elif nome == 'franja':   # liso de franja, anos 80
        pente = lambda p, t: pente_coroa(p, (.10, -.15, 1.), 1.4); corta = lambda q_: ((q_[:, 2] > .085) & (q_[:, 1] < 1.634 + .05 * np.abs(q_[:, 0]) * 0 + .004 * np.sin(q_[:, 0] * 420))) | ((q_[:, 2] <= .085) & (q_[:, 2] > .0) & (q_[:, 1] < 1.592 + .003 * np.sin(q_[:, 2] * 500))) | ((q_[:, 2] <= .0) & (q_[:, 1] < 1.545))
        camada(330, .07, pente, .12, .8, .006, .0135, [0, 1, 2], None, seg=8, corta=corta, baguncado=.05, fr=40)
        camada(430, .092, pente, .28, .85, .0135, .0135, [1, 2, 3], lambda p: sv(.05, .5, ((p - C) / R)[:, 1]), seg=9, corta=corta, baguncado=.08, fr=45, solto=.03)
    elif nome == 'cacheado':
        pente = lambda p, t: pente_coroa(p, (.2, .1, .9), 1.)
        camada(300, .022, pente, .35, .2, .006, .013, [5, 6], lambda p: 1 - sv(.5, .8, ((p - C) / R)[:, 1]) * .9, seg=6, baguncado=.3, cacho=.0025, voltas=1.3, minimo=.66)
        camada(520, lambda p, u, to, nu, fr: .040 + .030 * to, pente, .62, .55, lambda p, u, to, nu, fr: .012 + .024 * to, .0135, [5, 6, 7], lambda p: sv(-.1, .45, ((p - C) / R)[:, 1]), seg=11, baguncado=.55, fr=95, cacho=lambda p, u, to, nu, fr: .0045 + .0028 * to, voltas=lambda p, u, to, nu, fr: 1.6 + 1.1 * to, gira=1.4, solto=.10)
    elif nome == 'black':    # black power
        pente = lambda p, t: un((p - (C - [0, .035, .012]))); testa = lambda p: 1 - .62 * sv(.03, .075, p[:, 2]) * sv(1.712, 1.668, p[:, 1])
        camada(420, lambda p, u, to, nu, fr: .036 + .012 * sv(-.3, .8, u[:, 1]) - .020 * nu, pente, .9, .02, .001, .020, [6, 7], None, seg=4, baguncado=.4, fr=140, cacho=.003, voltas=1.5, gira=3.1, solto=.1, nfita=.05, ao0=.12)
        L.append(casca(co, lambda p, m: (.014 + .044 * sv(-.45, .75, ((p - C) / R)[:, 1])) * (.30 + .70 * sv(.45, .95, m)) * testa(p)))
        k = q(2100); p, nn, m = co.raizes(k, rnd, None, .45); u, to, nu, fr = zonas(p); alt = (.014 + .044 * sv(-.45, .75, u[:, 1])) * (.45 + .55 * sv(.4, .9, m)) * testa(p); dr = un(rnd.normal(size=p.shape)); cen = C - [0, .02, .008]; r0 = un(p - cen); base = p + r0 * (alt * (.70 + .34 * rnd.random(len(p)) ** .7))[:, None]; tg = un(dr - r0 * (dr * r0).sum(1)[:, None]); K = 5; P = np.zeros((len(p), K, 3)); cm = .024
        for j in range(K): x = (j / (K - 1) - .5) * cm; P[:, j] = base + tg * x - r0 * (x * x * 7) + r0 * (rnd.random(len(p)) * .002)[:, None]
        L.append(fitas(P, np.repeat(r0[:, None], K, 1), np.full(len(p), .019) * n ** -.55, rnd.choice([6, 7], len(p)), rnd, dict(folga=.55 + .45 * rnd.random(len(p)), gira=.9, nfita=.15, ao0=.75, estica=2.2, perfil=lambda t: .75 + .35 * np.sin(np.pi * t))))
    elif nome == 'medio':    # repartido no meio, ate o queixo
        def pente(p, t):
            return pente_risca(p, .004, .30)
        camada(400, .135, pente, .08, 1., .0055, .0150, [0, 1, 2], None, seg=10, baguncado=.05, fr=28, corpo=True, varia=.10, rente=True)
        camada(470, lambda p, u, to, nu, fr: .150 + .02 * to, pente, lambda p, u, to, nu, fr: .24 + .2 * to, 1., lambda p, u, to, nu, fr: .009 + .010 * to, .0150, [1, 2, 3], lambda p: sv(-.2, .4, ((p - C) / R)[:, 1]), seg=12, baguncado=.10, fr=32, corpo=True, solto=.03, varia=.12, cacho=.003, voltas=.7, gira=.6, rente=True)
    elif nome in ('longo', 'ondulado'):
        on = nome == 'ondulado'
        def pente(p, t):
            return pente_risca(p, .016, .34)
        c = .34 if on else .37
        camada(300 if on else 380, c * .9, pente, .10, 1., .007, .0190 if on else .0165, [0, 1, 2], None, seg=20 if on else 16, baguncado=.05, fr=26, corpo=True, varia=.10, rente=True, **(dict(cacho=.006, voltas=2.2) if on else {}))
        camada(390 if on else 480, c, pente, lambda p, u, to, nu, fr: .28 + .2 * to, 1., lambda p, u, to, nu, fr: .012 + .012 * to, .0190 if on else .0165, [1, 2, 3, 4], lambda p: sv(-.2, .4, ((p - C) / R)[:, 1]), seg=21 if on else 17, baguncado=.10, fr=30, corpo=True, solto=.03, varia=.10, rente=True, **(dict(cacho=.009, voltas=2.4) if on else dict(cacho=.004, voltas=.9)))
    elif nome == 'rabo':     # rabo de cavalo
        no = np.array([0, 1.655, -.083]); pente = lambda p, t: un(no + np.array([0, .004, 0]) - p)
        camada(620, lambda p, u, to, nu, fr: np.linalg.norm(p - no, axis=1) * .96, pente, .08, 0., .0055, .0135, [0, 1, 2], None, seg=8, baguncado=.03, fr=30, segue=1.1, rigido=.5, varia=.04)
        k = q(170); a = rnd.random(k) * 6.283; r = np.sqrt(rnd.random(k)); dirs = np.stack([np.cos(a), np.sin(a)], 1) * r[:, None]; P = np.zeros((k, 13, 3)); t = np.linspace(0, 1, 13); L2 = .27 * rnd.uniform(.8, 1.05, k)
        cx = np.stack([0 * t, .012 * np.sin(np.minimum(1, t * 4) * np.pi) - .27 * t ** 1.25, -.055 * np.sin(np.minimum(1, t * 3.) * 1.571) - .012 * t], 1); esp = .010 + .024 * np.sin(np.clip(t * 1.2, 0, 1) * np.pi) ** .8 * (1 - .35 * t)
        for j in range(13): P[:, j] = no + cx[j] * [1, 1, 1] * np.stack([np.ones(k), L2 / .27, np.ones(k)], 1) + np.stack([dirs[:, 0], dirs[:, 1] * .25, dirs[:, 1]], 1) * esp[j] + ruido(np.c_[dirs * 3, np.full(k, t[j] * 2.)], 2.2, 5) * .004 * t[j]
        NN = np.stack([un(np.stack([dirs[:, 0], dirs[:, 1] * .1, dirs[:, 1] - .35], 1))] * 13, 1); o = dict(folga=.2 + r, gira=.9, nfita=.95, ao0=.5); L.append(fitas(P, NN, np.full(k, .0165) * n ** -.55, rnd.choice([1, 2, 3, 4], k), rnd, o))
        el = []; # elastico
        for j in range(20): b = j / 19 * 6.283; el.append(no + [np.cos(b) * .0125, .001 + np.sin(b) * .004, -.004 + np.sin(b) * .0125])
        el = np.array(el)[None]; L.append(dict(fitas(np.repeat(el, 1, 0), un(el - (no - [0, 0, .004])), np.array([.011]), np.array([0]), rnd, dict(folga=np.ones(1), gira=0., nfita=1., perfil=lambda t: np.ones_like(t))), elast=True)); L[-1]['AO'][:] = .12; L[-1].pop('elast')
    elif nome == 'trancas':  # duas trancas na frente dos ombros
        def pente(p, t):
            u = (p - C) / R; s = np.sign(p[:, 0] + 1e-6); al = np.stack([s * .078, np.full(len(p), 1.562), np.full(len(p), -.008)], 1); d = al - p; d[:, 0] += s * .05 * sv(.3, .9, u[:, 1]); return un(d)
        camada(700, lambda p, u, to, nu, fr: np.linalg.norm(p - np.stack([np.sign(p[:, 0]) * .078, np.full(len(p), 1.562), np.full(len(p), -.008)], 1), axis=1) * 1.12, pente, .10, .15, .0055, .013, [0, 1, 2], None, seg=9, baguncado=.03, fr=30, segue=1.1, rigido=.5, varia=.04)
        for s in (-1, 1):
            t = np.linspace(0, 1, 60); cam = np.stack([s * (.074 + .030 * sv(0, .4, t)), 1.566 - .30 * t, -.012 + .085 * sv(.05, .55, t) + .02 * t], 1); cam = co.fora(cam, np.full(60, .015), True)[0]; cam = gaussian_filter1d(cam, 3, axis=0, mode='nearest')
            T = un(np.gradient(cam, axis=0)); fr_ = un(np.cross(T, np.array([s * -1., 0, .35])[None])); la = un(np.cross(fr_, T)); gr = .0125 * (1 - .35 * t) * np.where(t > .92, 1 - (t - .92) * 5, 1); f = 5.2
            for j in range(3):
                a = t * 6.283 * f + j * 2.094; ce = cam + la * (np.sin(a) * gr * .75)[:, None] + fr_ * (np.sin(2 * a) * gr * .42)[:, None]; tt = un(np.gradient(ce, axis=0)); n1 = un(fr_ - tt * (fr_ * tt).sum(1)[:, None]); n2 = np.cross(tt, n1); K = 9; w = np.linspace(0, 6.283, K); anel = np.cos(w)[None, :, None] * n1[:, None] * .75 + np.sin(w)[None, :, None] * n2[:, None]
                V = (ce[:, None] + anel * (gr * .66)[:, None, None]).reshape(-1, 3); N = un(anel).reshape(-1, 3); UV = np.stack([np.tile((.05 + .9 * np.abs(np.linspace(-1, 1, K))) / COL, 60), np.repeat(.9 - .75 * ((t * 3) % 1), K)], 1); i = (np.arange(59)[:, None] * K + np.arange(K - 1)[None]).ravel(); I = np.stack([i, i + 1, i + K, i + 1, i + K + 1, i + K], 1).reshape(-1, 3)
                ao = np.clip(.35 + .65 * (np.sin(2 * a) * .5 + .5), .25, 1); L.append(dict(V=V, N=N, UV=UV, AO=np.repeat(ao, K), FIO=np.concatenate([np.repeat(tt, K, 0), np.full((60 * K, 1), (j - 1) * .3)], 1), I=I))
            k = q(26); fim = cam[-3]; P = np.zeros((k, 6, 3)); dr = rnd.normal(size=(k, 3)) * .006
            for j in range(6): P[:, j] = fim + np.array([0, -.010 * j, .001 * j]) + dr * (.25 + .2 * j)
            L.append(fitas(P, un(np.repeat((dr + [0, 0, .004])[:, None], 6, 1)), np.full(k, .009), rnd.choice([2, 3, 4], k), rnd, dict(folga=np.ones(k), nfita=.9)))
    elif nome == 'moicano':
        pente = lambda p, t: un(pente_coroa(p) * (1 - zonas(p)[1])[:, None] + np.stack([-p[:, 0] * 14, np.full(len(p), 1.), -.45 + (p[:, 2] - .03) * 6], 1) * zonas(p)[1][:, None]); faixa = lambda p: 1 - sv(.012, .020, np.abs(p[:, 0]))
        camada(520, lambda p, u, to, nu, fr: .072 - .02 * nu, lambda p, t: un(np.stack([-p[:, 0] * 10, np.full(len(p), .9), (p[:, 2] - .03) * 9 - .15], 1) if True else p), .90, .02, .001, .0125, [1, 2, 3], faixa, seg=6, baguncado=.10, fr=60, gira=2.6, solto=.04, nfita=.8, ao0=.25)
        borda = (.45, .8)
    elif nome == 'raspado': borda = (.30, .75)
    elif nome == 'espetado': # pontas grandes de desenho animado
        alvo, nn, _ = co.raizes(26, rnd, lambda p: sv(-.5, .2, ((p - C) / R)[:, 1]), .6); rot = un(nn * .85 + np.array([.12, .35, -.25]) + rnd.normal(size=nn.shape) * .10); tam = .085 * rnd.uniform(.75, 1.2, len(alvo))
        p, nr, m = co.raizes(q(640), rnd); d, i = cKDTree(alvo).query(p); K = 7; t = np.linspace(0, 1, K); P = np.zeros((len(p), K, 3)); ponta = alvo[i] + rot[i] * tam[i][:, None]
        for j in range(K): b = p + nr * (.020 * np.sin(t[j] * 1.57))[..., None]; P[:, j] = b * (1 - t[j] ** 1.4) + (ponta + (p - alvo[i]) * .06) * t[j] ** 1.4 - CIMA * (.012 * t[j] ** 2)
        NN = np.repeat(un(p - alvo[i] + rot[i] * .012)[:, None], K, 1); L.append(fitas(P, NN, np.full(len(p), .0145) * n ** -.55, rnd.choice([0, 1, 2], len(p)), rnd, dict(folga=.6 + .4 * rnd.random(len(p)), nfita=.9, ao0=.4)))
    t = touca(co, pente, borda=borda)
    if nome == 'raspado': t['raspado'] = True
    return (juntar(L) if L else None), t

NOMES = ['curto', 'topete', 'franja', 'cacheado', 'black', 'medio', 'longo', 'ondulado', 'rabo', 'trancas', 'moicano', 'raspado', 'espetado']

def malha(co, nome, n=1.):
    """duas malhas: as mechas (presas na cabeca) e a touca (couro cabeludo pintado, que dobra junto com a pele do pescoco)"""
    f, t = est(nome, co, n); o = []
    for p, c, r in ((f, 'cabelo_', 0), (t, 'touca_', 1)):
        if p: p['I'] = p['I'].ravel(); o.append(dict(p, nome=c + nome, grupos=[[r, 0, int(p['I'].size)]]))
    return o

# ---------- textura dos fios ----------
def textura(arq, T=1024):
    """8 colunas de fios. vermelho: claro/escuro de cada fio, verde: deslocamento do brilho, azul: altura, alfa: recorte"""
    from PIL import Image
    S = 2; W, H = T // COL * S, T * S; tudo = np.zeros((H, W * COL, 4), np.float32); y = np.linspace(0, 1, H)
    for c in range(COL):
        r = np.random.default_rng(40 + c); nf, onda, conv, cheio, ponta = [(95, .010, .02, 1.0, .02), (80, .015, .25, .97, .22), (66, .02, .38, .90, .34), (46, .03, .45, .80, .42), (24, .05, .30, .55, .5), (52, .10, .25, .9, .30), (44, .16, .15, .85, .30), (40, .22, .10, .8, .3)][c]
        im = np.zeros((H, W, 4), np.float32); x = (np.arange(W) + .5) / W; ordem = r.permutation(nf); x0 = (np.arange(nf) + r.random(nf) * .9) / nf; ng = [1, 5, 6, 7, 6, 4, 4, 3][c]; gx = (np.arange(ng) + .5 + r.normal(size=ng) * .12) / ng * .9 + .05; gf = r.random(ng) * 6.28; gc = r.uniform(.75, 1.1, ng); gt = np.linspace(.52, 1.22, ng)[r.permutation(ng)] if ng > 1 else np.ones(1)
        for k, i in enumerate(ordem):
            fz = r.random() * 6.28 if c < 5 else 1.7 + r.normal() * .35; fr = r.uniform(.6, 1.6) if c < 5 else [2.2, 3.4, 5.][c - 5] * r.uniform(.92, 1.08); cx = x0[i] * .92 + .04; j = np.argmin(np.abs(gx - cx)); g = gx[j] + (.02 + .02 * j / ng) * np.sin(y * 3 + gf[j]) * (c > 0); cx = cx + (g - cx) * min(.97, conv * 2.1) * y ** 1.35; cx = cx + onda * np.sin(y * 6.283 * fr + fz) * (y ** .5 if c < 5 else np.minimum(1, y * 5)) * (.7 if c < 5 else .55)
            fim = (1 - ponta * r.random() ** .8) * (gc[j] if c else 1.); gr = (.010 if c == 0 else .0085) * r.uniform(.7, 1.35) * (1 - .55 * y) * (.0 + 1. * (y < fim)) * np.clip((fim - y) * 9, .25, 1); d = np.abs(x[None] - cx[:, None]); a = np.clip((gr[:, None] - d) * W * .5 + .5, 0, 1) * (gr[:, None] > 0); luz = min(1., r.uniform(.42, 1.) * (.66 + .34 * k / nf) * (gt[j] if c else [.62, .85, 1.12, .75, 1.2, .9, .58, 1.05][int(x0[i] * 7.99) % 8])); perfil = np.sqrt(np.clip(1 - (d / np.maximum(1e-5, gr[:, None])) ** 2, 0, 1)); cor = np.stack([luz * (.55 + .45 * perfil), np.full_like(d, r.random()), .3 + .7 * k / nf * np.ones_like(d)], 2)
            im[..., :3] = im[..., :3] * (1 - a[..., None]) + cor * a[..., None]; im[..., 3] = 1 - (1 - im[..., 3]) * (1 - a)
        if c == 0: im[..., 3] = 1
        else: im[..., 3] *= np.clip(np.minimum(x, 1 - x) * 30, 0, 1)[None]
        # cor nos vazios = cor dos fios vizinhos (sem borda preta)
        m = im[..., 3:4]; from scipy.ndimage import uniform_filter
        cor, pes = im[..., :3] * m, m.copy()
        for e in (5, 21, 61): b = uniform_filter(cor, (e, e, 1)); pb = uniform_filter(pes, (e, e, 1)); v = pes[..., 0] < .02; cor[v] = b[v]; pes[v] = pb[v]
        v = pes[..., 0] < .02; mt = (im[..., :3] * m).sum((0, 1)) / m.sum(); cor[v] = mt; pes[v] = 1.
        im[..., :3] = cor / np.maximum(1e-3, pes); tudo[:, c * W:(c + 1) * W] = im
    a = np.clip(tudo.reshape(T, S, T, S, 4).mean((1, 3)), 0, 1); im = Image.fromarray((a * 255 + .5).astype(np.uint8), 'RGBA'); im.save(arq, quality=88, alpha_quality=92, exact=True, method=6); return os.path.getsize(arq)

if __name__ == '__main__':
    import gerar as g
    s, P = g.montar(); co = Couro(P); print('couro', (co.m > .5).sum(), len(co.m))
    for nm in NOMES if len(sys.argv) < 2 else sys.argv[1:]: [print(o['nome'], len(o['V']), 'vertices', o['I'].size // 3, 'triangulos', o['V'].min(0).round(3), o['V'].max(0).round(3)) for o in malha(co, nm)]
