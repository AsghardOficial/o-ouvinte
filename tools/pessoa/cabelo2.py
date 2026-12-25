#!/usr/bin/env python3
"""Os 18 penteados novos do "Construa personagem": 8 na lista masculina e 10 na feminina (os 13 primeiros estao no cabelo.py).
Mesmas pecas do cabelo.py (mechas em fita que nascem no couro cabeludo) e mais: cabelo preso num no, rabo, coque, tranca de tres
pernas, dreads, trancas finas (box braids) e tranca nago colada na cabeca.
Uso:  MH_DADOS=/caminho/makehuman/data python3 tools/pessoa/cabelo2.py [nomes]   -> assets/pessoa/cabelo_<nome>_{alta,baixa}.bin
"""
import json, os, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import numpy as np, cc, cabelo as cb
from cabelo import C, R, CIMA, COL, un, sv, ruido, crescer, fitas, juntar, touca, zonas, pente_coroa, pente_risca
from scipy.ndimage import gaussian_filter1d
HOMEM = ['degrade', 'social', 'undercut', 'dread', 'nago', 'samurai', 'mullet', 'repicado2']
MULHER = ['longofranja', 'chanel', 'pixie', 'cachos', 'chiquinha', 'trancalado', 'coque', 'meiopreso', 'puffs', 'boxbraids']
NOMES = HOMEM + MULHER
U = lambda p: (p - C) / R; pi = np.pi; A = lambda *v: np.array(v, float)

class Obra:
    def __init__(s, nome, co, n): s.co, s.n, s.L = co, n, []; s.rnd = np.random.default_rng(sum(map(ord, nome.rstrip('0123456789'))) * 7) # (numero no fim = arquivo novo do mesmo corte: o sorteio nao muda)
    def q(s, k): return max(6, int(k * s.n))
    def camada(s, k, comp, pente, levanta, peso, folga, larg, colunas, filtro=None, **o):
        """uma camada de mechas soltas (a mesma conta do cabelo.py). guarda=False devolve os caminhos sem fazer as fitas"""
        co, n, rnd = s.co, s.n, s.rnd; guarda = o.pop('guarda', True); k = s.q(k) if o.pop('escala', True) else k; raro = o.pop('raro', 0); p, nn, m = co.raizes(max(k * raro, k), rnd, filtro, o.pop('minimo', .42)) # (raro: poucos fios numa area pequena)
        if raro: i = rnd.permutation(len(p))[:k]; p, nn, m = p[i], nn[i], m[i]
        z = zonas(p); bo = sv(.40, .95, m); f = lambda a: np.broadcast_to(np.asarray(a(p, *z) if callable(a) else a, float), (len(p),)).copy(); va = o.get('varia', .18)
        c = f(comp) * rnd.uniform(1 - va, 1 + va, len(p)) * (1 - (1 - bo) * o.get('borda', .45) * rnd.random(len(p))); fl = f(folga) * rnd.uniform(.25, 1., len(p)) * ((.25 + .75 * sv(.55, .98, m)) if o.pop('rente', False) else 1); oo = dict(o, comp=c, pente=pente, levanta=np.clip(f(levanta) * rnd.uniform(.8, 1.2, len(p)), 0, .97), peso=f(peso), folga=fl)
        if 'cacho' in oo: oo['cacho'] = f(oo['cacho']); oo['voltas'] = f(oo['voltas']) * rnd.uniform(.85, 1.15, len(p))
        P, NN, H = crescer(co, p, nn, oo, rnd)
        if o.get('afina'): # a mecha cortada pela linha estica de novo ate o corte: a ponta termina fina, nao reta
            S = P.shape[1] - 1; vive = np.maximum(2, (np.linalg.norm(np.diff(P, axis=1), axis=2) > 5e-5).sum(1)); x = np.linspace(0, 1, S + 1)[None] * vive[:, None]; a = np.minimum(np.floor(x).astype(int), S - 1); f_ = (x - a)[..., None]; i = np.arange(len(P))[:, None]; P, NN = P[i, a] * (1 - f_) + P[i, a + 1] * f_, un(NN[i, a] * (1 - f_) + NN[i, a + 1] * f_)
        if not guarda: return P, NN, m
        w = f(larg) * rnd.uniform(.75, 1.25, len(p)) * (n ** -.55) * (.55 + .45 * bo); cc_ = np.where(bo < .55, rnd.choice([3, 4], len(p)), rnd.choice(colunas, len(p))) if max(colunas) < 5 else rnd.choice(colunas, len(p)); s.L.append(fitas(P, NN, w, cc_, rnd, oo)); return P
    def preso(s, k, no, filtro=None, larg=.0135, folga=.0055, **o):
        """cabelo puxado ate um no. no: ponto, ou funcao(p) -> um ponto para cada raiz"""
        no_ = no if callable(no) else (lambda p: np.repeat(A(*no)[None], len(p), 0)); return s.camada(k, lambda p, *z: np.linalg.norm(p - no_(p), axis=1) * o.pop('estica', .97), lambda p, t: un(no_(p) - p), o.pop('levanta', .08), 0., folga, larg, o.pop('colunas', [0, 1, 2]), filtro, **dict(dict(seg=8, baguncado=.03, fr=30, segue=1.1, rigido=.5, varia=.04), **o))
    def elastico(s, no, eixo, r=.0125, cor=.12):
        """anel que prende o cabelo"""
        e = un(A(*eixo)); a = un(np.cross(e, A(.31, .2, .9))); b = np.cross(e, a); w = np.linspace(0, 2 * pi, 20); anel = (A(*no)[None] + (np.cos(w)[:, None] * a + np.sin(w)[:, None] * b) * r)[None]; f = fitas(anel, un(anel - A(*no)), A(.011), np.array([0]), s.rnd, dict(folga=np.ones(1), gira=0., nfita=1., perfil=lambda t: np.ones_like(t))); f['AO'][:] = cor; s.L.append(f)
    def rabo(s, no, caminho, esp, k, larg=.0165, colunas=(1, 2, 3, 4), S=13, cacho=0, voltas=0, varia=(.8, 1.05), achata=.25, ao0=.5, ruim=.004, raso=1.):
        """cabelo solto depois do no: caminho(t) (n,3) a partir do no e a grossura esp(t)"""
        rnd = s.rnd; k = s.q(k); no = A(*no); a = rnd.random(k) * 2 * pi; r = np.sqrt(rnd.random(k)); t = np.linspace(0, 1, S); dd = np.stack([np.cos(a), np.sin(a)], 1) * r[:, None]; ce = no + caminho(t); T = un(np.gradient(ce, axis=0)); ref = A(0, 0, 1.); l1 = un(np.cross(T, ref) + 1e-9); l2 = np.cross(T, l1); P = np.zeros((k, S, 3)); comp = rnd.uniform(*varia, k)
        for j in range(S):
            tt = np.minimum(1, t[j] * comp); i = tt * (S - 1); i0 = np.floor(i).astype(int).clip(0, S - 2); f = (i - i0)[:, None]; c = ce[i0] * (1 - f) + ce[i0 + 1] * f; e = esp(tt)[:, None]; P[:, j] = c + (l1[j][None] * dd[:, :1] + l2[j][None] * dd[:, 1:] * (achata if j == 0 else raso)) * e + ruido(np.c_[dd * 3, np.full(k, t[j] * 2.)], 2.2, 5) * ruim * t[j]
        NN = un(dd[:, :1, None] * l1[None] + dd[:, 1:, None] * l2[None] + 1e-6); P = s.co.fora(P.reshape(-1, 3), np.full(k * S, .003), True)[0].reshape(k, S, 3) if caminho(t)[:, 1].min() < -.05 else P
        if cacho: fz = rnd.random(k) * 6.28; an = fz[:, None] + t[None] * 2 * pi * voltas * rnd.uniform(.85, 1.15, k)[:, None]; D = un(np.gradient(P, axis=1)); la = un(np.cross(D, NN)); q = (cacho * np.minimum(1, t * 3))[None, :, None]; P = P + la * np.cos(an)[..., None] * q + NN * np.sin(an)[..., None] * q
        s.L.append(fitas(P, NN, np.full(k, larg) * s.n ** -.55, rnd.choice(list(colunas), k), rnd, dict(folga=.2 + r, gira=.9, nfita=.95, ao0=ao0)))
    def bola(s, ce, raio, eixo=(0, 1, 0), achata=1., ao=.34, nivel=(20, 12), rug=.03, col=0):
        """miolo fechado (ninguem ve atraves do coque)"""
        m, h = nivel; e = un(A(*eixo)); a = un(np.cross(e, A(.31, .2, .9))); b = np.cross(e, a); th = np.linspace(0, 2 * pi, m + 1); ph = np.linspace(0, pi, h + 1); d = (np.sin(ph)[:, None, None] * (np.cos(th)[None, :, None] * a + np.sin(th)[None, :, None] * b) + np.cos(ph)[:, None, None] * e * achata).reshape(-1, 3); V = A(*ce) + d * raio * (1 + ruido(d, 3, 7)[:, :1] * rug); N = un(d / A(1, 1, 1)); T = np.repeat((-np.sin(th)[None, :, None] * a + np.cos(th)[None, :, None] * b), h + 1, 0).reshape(-1, 3)
        i = (np.arange(h)[:, None] * (m + 1) + np.arange(m)[None]).ravel(); I = np.stack([i, i + m + 1, i + 1, i + 1, i + m + 1, i + m + 2], 1).reshape(-1, 3); u = np.tile(np.abs(np.linspace(-1, 1, m + 1)), h + 1); s.L.append(dict(V=V, N=N, UV=np.stack([(col + .06 + .88 * u) / COL, .3 + .5 * np.repeat(ph / pi, m + 1)], 1), AO=np.full(len(V), ao), FIO=np.concatenate([T, np.full((len(V), 1), -.3)], 1), I=I))
    def coque(s, ce, raio, eixo, k, achata=.80, giro=2.4, larg=.013, solto=.10):
        """coque enrolado: fitas que dao a volta na bola, cada uma num andar, com as pontas entrando no meio"""
        rnd = s.rnd; k = s.q(k); e = un(A(*eixo)); a = un(np.cross(e, A(.31, .2, .9))); b = np.cross(e, a); K = 11; t = np.linspace(0, 1, K); la = np.arccos(np.clip(rnd.uniform(-.72, .99, k), -1, 1)); a0 = rnd.random(k) * 2 * pi; an = a0[:, None] + t[None] * giro * rnd.uniform(.7, 1.15, k)[:, None]; lt = la[:, None] + (t[None] - .5) * rnd.uniform(-.75, -.30, k)[:, None] * (1 + .4 * np.sin(la))[:, None]; lt = np.clip(lt, .06, 2.6); rr = raio * rnd.uniform(.92, 1.05, k)[:, None] * (1 + .05 * np.sin(an * 2 + 1)) * (1 - .10 * (np.abs(t - .5) * 2)[None] ** 3)
        d = np.sin(lt)[..., None] * (np.cos(an)[..., None] * a + np.sin(an)[..., None] * b) + np.cos(lt)[..., None] * e * achata; P = A(*ce) + d * rr[..., None] + ruido(np.repeat(a0[:, None], 3, 1), 2, 3)[:, None] * solto * raio * (np.abs(t - .5) * 2)[None, :, None] ** 2; s.L.append(fitas(P, un(d), np.full(k, larg) * s.n ** -.45, rnd.choice([0, 1, 1, 2], k), rnd, dict(folga=.6 + .4 * rnd.random(k), gira=.45, nfita=.9, ao0=.62, perfil=lambda t: .70 + .42 * np.sin(pi * t)))); s.bola(ce, raio * .90, eixo, achata, .34, (20, 12) if s.n > .6 else (14, 8))
    def tranca(s, cam, gr, voltas, frente, K=9, q=60, ponta=26, gordo=.66, ao=.35):
        """tranca de tres pernas ao longo de um caminho (n,3). gr(t): meia largura; frente(T) -> para onde a tranca olha"""
        t = np.linspace(0, 1, len(cam)); T = un(np.gradient(cam, axis=0)); fr = frente(T) if callable(frente) else np.repeat(A(*frente)[None], len(cam), 0); fr = un(fr - T * (fr * T).sum(1)[:, None]); la = np.cross(fr, T); g = gr(t); M = len(cam)
        for j in range(3):
            a = t * 2 * pi * voltas + j * 2.094; ce = cam + la * (np.sin(a) * g * .75)[:, None] + fr * (np.sin(2 * a) * g * .42)[:, None]; tt = un(np.gradient(ce, axis=0)); n1 = un(fr - tt * (fr * tt).sum(1)[:, None]); n2 = np.cross(tt, n1); w = np.linspace(0, 2 * pi, K); an = np.cos(w)[None, :, None] * n1[:, None] * .75 + np.sin(w)[None, :, None] * n2[:, None]; V = (ce[:, None] + an * (g * gordo)[:, None, None]).reshape(-1, 3)
            i = (np.arange(M - 1)[:, None] * K + np.arange(K - 1)[None]).ravel(); I = np.stack([i, i + 1, i + K, i + 1, i + K + 1, i + K], 1).reshape(-1, 3); s.L.append(dict(V=V, N=un(an).reshape(-1, 3), UV=np.stack([np.tile((.05 + .9 * np.abs(np.linspace(-1, 1, K))) / COL, M), np.repeat(.9 - .75 * ((t * 3) % 1), K)], 1), AO=np.repeat(np.clip(ao + (1 - ao) * (np.sin(2 * a) * .5 + .5), .25, 1), K), FIO=np.concatenate([np.repeat(tt, K, 0), np.full((M * K, 1), (j - 1) * .3)], 1), I=I))
        if ponta:
            k = s.q(ponta); fim = cam[-3]; dr = s.rnd.normal(size=(k, 3)) * g.max() * .5; d0 = T[-4] * .010; P = np.stack([fim + d0 * j + dr * (.25 + .2 * j) for j in range(6)], 1); s.L.append(fitas(P, un(np.repeat((dr + fr[-3] * .004)[:, None], 6, 1)), np.full(k, .009), s.rnd.choice([2, 3, 4], k), s.rnd, dict(folga=np.ones(k), nfita=.9)))
    def tubos(s, P, NN, r, K=6, col=0, ao0=.4, tinta=1., desvio=None, FI=None, AO=None):
        """tubos fechados ao longo de caminhos P (n,S,3) com raio r (n,S): dreads e trancas finas"""
        n, S = P.shape[:2]; T = un(np.gradient(P, axis=1)); n1 = un(NN - T * (NN * T).sum(-1)[..., None]); n2 = np.cross(T, n1); P = P if desvio is None else P + n2 * desvio[..., None]; w = np.linspace(0, 2 * pi, K + 1); an = np.cos(w)[None, None, :, None] * n1[:, :, None] + np.sin(w)[None, None, :, None] * n2[:, :, None]; V = P[:, :, None] + an * r[:, :, None, None]; t = np.linspace(0, 1, S); rd = s.rnd.random(n) * 2 - 1; F = T if FI is None else un(T + n2 * FI[..., None])
        ao = (ao0 + (1 - ao0) * np.clip(t * 1.6, 0, 1))[None].repeat(n, 0) if AO is None else AO; i = (np.arange(n)[:, None, None] * S * (K + 1) + np.arange(S - 1)[None, :, None] * (K + 1) + np.arange(K)[None, None]).ravel(); I = np.stack([i, i + 1, i + K + 1, i + 1, i + K + 2, i + K + 1], 1).reshape(-1, 3); uu = np.abs(np.linspace(-1, 1, K + 1))
        s.L.append(dict(V=V.reshape(-1, 3), N=an.reshape(-1, 3), UV=np.stack([np.broadcast_to((col + .06 + .88 * uu) / COL, (n, S, K + 1)), np.broadcast_to((.95 - .9 * ((t * 2 + rd[:, None] * .3) % 1))[:, :, None], (n, S, K + 1))], -1).reshape(-1, 2), AO=np.broadcast_to(ao[:, :, None], (n, S, K + 1)).reshape(-1), FIO=np.concatenate([np.broadcast_to(F[:, :, None], (n, S, K + 1, 3)), np.broadcast_to((rd * tinta)[:, None, None, None], (n, S, K + 1, 1))], -1).reshape(-1, 4), I=I))

class Liso:
    """cabelo liso penteado: cada mecha e um grupo de fitas que corre junto em cima da cabeca, com espessura desenhada, e se fecha na ponta"""
    def __init__(s, co):
        t = (co.V[:, 1] > 1.42) & ~co.orelha & ~((np.abs(co.V[:, 0]) > .066) & (np.abs(co.V[:, 2] - .022) < .032) & (np.abs(co.V[:, 1] - 1.580) < .036)); s.V, s.N = co.V[t], un(co.N[t]); s.a = cb.cKDTree(s.V)
    def chao(s, p, k=14): # ponto da cabeca (sem as orelhas) embaixo de p e a direcao para fora, bem suaves
        d, i = s.a.query(p, k=k); w = 1 / (d + .004); w = (w / w.sum(1, keepdims=True))[..., None]; n = un((s.N[i] * w).sum(1)); q = (s.V[i] * w).sum(1); return p - n * ((p - q) * n).sum(1)[:, None], n
    def mechas(s, ob, k, comp, camada, meia, filhos, colunas, filtro, larg, campo, alt, fim, red, ao=1., onda=.30, solta=0., ondinha=0., lasca=0., seco=0., inteira=0):
        rnd, n = ob.rnd, ob.n; f = 1 if n > .6 or inteira else 0.70; k = max(8, int(k * f)); S = 15 if n > .6 else 9; filhos = filhos if n > .6 else max(2, int(filhos * .6)); meia = meia * f ** -.5; larg = larg * (1 if n > .6 else 1.40 if inteira else 1.55)
        p, nn, m = ob.co.raizes(k, rnd, filtro, .5); M = len(p); L = comp * rnd.uniform(.80, 1.20, M); q, no = s.chao(p); d = campo(q, no, red); d = un(d - no * (d * no).sum(1)[:, None]); h0 = camada * rnd.uniform(.90, 1.08, M); fase = (ruido(p, 38, 5)[:, 0] * 2.2 + rnd.normal(size=M) * .55); fr = rnd.uniform(.75, 1.1, M); lim = rnd.uniform(-.004, .010, M) + sv(.070, .100, p[:, 2]) * rnd.uniform(-.006, .012, M) + sv(.02, .07, p[:, 2]) * rnd.uniform(-.004, .008, M); G = [q.copy()]; NN = [no]; vivo = np.ones(M, bool); vive = np.zeros(M)
        for j in range(1, S):
            t = j / (S - 1); a = onda * np.cos(6.283 * fr * t + fase) * (.35 + .65 * t); v = campo(q, no, red); v = un(v - no * (v * no).sum(1)[:, None]); lado = np.cross(no, v); alvo = un(v * np.cos(a)[:, None] + lado * np.sin(a)[:, None]); d = un(d * .52 + alvo * .48); d = un(d - no * (d * no).sum(1)[:, None]); q2, no2 = s.chao(q + d * (L / (S - 1))[:, None]); vai = q2[:, 1] > fim(q2) + lim
            if n <= .6: # (poucos passos: o ultimo e encurtado para a mecha chegar ate o contorno)
                a1, a2 = q[:, 1] - fim(q) - lim, q2[:, 1] - fim(q2) - lim; fc = np.clip(a1 / np.maximum(1e-6, a1 - a2), 0, 1); u2 = vivo & ~vai & (fc > .2); q3, no3 = s.chao(q + d * (L / (S - 1) * fc)[:, None]); q = np.where(u2[:, None], q3, q); no = np.where(u2[:, None], no3, no); vive += u2
            vivo &= vai; q = np.where(vivo[:, None], q2, q); no = np.where(vivo[:, None], no2, no); vive += vivo
            perto = sv(.060, .020, np.linalg.norm(p - red, axis=1)); sobe = (sv(-.10, .40, t) * (1 - perto) + sv(-.42, .28, t) * perto) * (1 - (.14 if camada > .9 else .42) * sv(.45, 1., t)); G.append(q + no * (alt(q) * h0 * sobe + .0012 + solta * t * t + .0022 * camada * t ** 4)[:, None]); NN.append(no)
        ok = (vive >= 3) & (vive / (S - 1) * L > .026); # (mecha curta demais vira uma bolinha)
        G, NN, vive, h0, fase, L = np.stack(G, 1)[ok], np.stack(NN, 1)[ok], vive[ok], h0[ok], fase[ok], L[ok]; M = len(G); dG = np.diff(G, axis=1); torto = (np.abs(dG[:, :, 0]) > 1.05 * np.abs(dG[:, :, 1])) & (G[:, 1:, 1] < 1.624) & (G[:, 1:, 2] > .045); pr = np.where(torto.any(1), torto.argmax(1), S - 1); cu = (pr < vive) & (pr > 1) # (na sobrancelha a cabeca faz uma quina: ali o fio larga a testa e cai solto)
        if cu.any():
            r5 = np.random.RandomState(40 + k); im = np.arange(M); p0 = G[im, pr]; dv = un(un(p0 - G[im, np.maximum(0, pr - 1)]) * .55 + A(0, -1, .06)); cai = np.maximum(0, p0[:, 1] - 1.5965 - r5.random_sample(M) * .012 - .006 * sv(-.02, .03, p0[:, 0])); cp = np.minimum(np.maximum(1, vive - pr) * L / (S - 1) * 1.3, cai / np.maximum(.2, -dv[:, 1])); fr2 = np.clip((np.arange(S)[None] - pr[:, None]) / np.maximum(1, vive - pr)[:, None], 0, 1)
            novo = p0[:, None] + dv[:, None] * (fr2 * cp[:, None])[..., None]; usa = (cu[:, None] & (np.arange(S)[None] > pr[:, None]))[..., None]; G = np.where(usa, novo, G); NN = np.where(usa, NN[im, pr][:, None], NN)
        G[:, 1:-1] = G[:, 1:-1] * .5 + (G[:, :-2] + G[:, 2:]) * .25; i = np.arange(M)[:, None]
        if ondinha: # so na franja: levanta na raiz, desce encostando na testa e a ponta vira para fora e para cima (sorteio separado: o resto do cabelo nao muda)
            r2 = np.random.RandomState(77 + k); Q = G.reshape(-1, 3); H = (Q[:, 1] - fim(Q)).reshape(M, S); peso = sv(.040, .078, G[:, :, 2]); jeito = ruido(G[:, -1] * A(1, .3, 1), 45, 9)[:, 0]; forca = ondinha * peso * np.clip(1 + .30 * jeito + r2.normal(size=M) * .16, .4, 1.6)[:, None]
            e = np.clip(1 - H / .036, 0, 1.25); vira = e ** 1.7; arco = np.exp(-((H - .060) / .024) ** 2) * sv(0, .3, np.linspace(0, 1, S))[None]; ld = np.tanh((G[:, :, 0] - .014) / .014)
            G = G + (NN * (.0085 * arco + .0250 * vira - .0030 * np.exp(-((H - .030) / .010) ** 2))[..., None] + A(0, 1, 0) * (.0150 * vira ** 1.6)[..., None] + A(1, 0, 0) * (ld * .0070 * vira)[..., None]) * forca[..., None]
        if lasca: # mechinhas pontudas: cada uma levanta, assenta e vira a ponta para fora, em alturas diferentes (lados e franja)
            r3 = np.random.RandomState(501 + k); x = np.minimum(1, np.arange(S)[None] / np.maximum(1, vive)[:, None]); F = G[:, -1]; peso = np.maximum(sv(.030, .070, F[:, 2]), sv(-.004, .022, F[:, 2]) * sv(1.690, 1.665, F[:, 1])); fo = lasca * peso * (1 - .15 * sv(.050, .066, np.abs(F[:, 0]))) * np.clip(.85 + r3.normal(size=M) * .40, .15, 1.9) * np.clip(L * vive / (S - 1) / .07, .4, 1.15)
            fo = np.minimum(fo, 1.75) * (1 - .75 * sv(1.655, 1.675, F[:, 1])); vi = sv(.45, 1., x) ** 1.6; sd = np.tanh((F[:, 0] - .014) / .014) * .8 + ruido(F, 55, 31)[:, 0] * .55 + r3.normal(size=M) * .22
            G = G + (NN * (.0060 * np.sin(pi * np.clip(x / .6, 0, 1)) + .0270 * vi)[..., None] + A(0, 1, 0) * (.0150 * vi ** 1.7)[..., None] + A(1, 0, 0) * (sd[:, None] * .0110 * vi)[..., None]) * fo[:, None, None]
        def em(x): # caminho da mecha na posicao x (0..1 do que ela cresceu)
            x = x * vive[:, None]; a = np.minimum(np.floor(x).astype(int), S - 2); g = (x - a)[..., None]; P = G[i, a] * (1 - g) + G[i, a + 1] * g; return P, un(NN[i, a] * (1 - g) + NN[i, a + 1] * g)
        t = np.linspace(0, 1, S); tinta = rnd.uniform(-.55, .55, M); r4 = np.random.RandomState(900 + k); ws = seco * sv(-.030, .025, G[:, S // 2, 2]) # (seco: na frente e em cima os fios nao grudam uns nos outros)
        for c in range(filhos):
            la = ((c + .5) / filhos * 2 - 1) * .92 + rnd.normal(size=M) * .10; al = rnd.uniform(-.25, .25, M); cm = 1 - .30 * np.abs(la) * rnd.random(M) - .20 * rnd.random(M); P, N = em(t[None] * cm[:, None]); T = un(np.gradient(P, axis=1)); B = un(np.cross(N, T)); w = meia * (.78 + .34 * np.sin(pi * np.minimum(1, t * 1.3)) - .66 * sv(.30, 1., t)[None] * (1 - .75 * ws[:, None])); redondo = (.55 * (1 - la ** 2) + al)[:, None] * w * .60
            la = la + ws * r4.normal(size=M) * .28; fz = lambda e: (e * ws * r4.normal(size=M))[:, None] * np.sin(6.283 * (r4.uniform(.5, 1.5, M)[:, None] * t[None] + r4.random_sample(M)[:, None])) * sv(.05, .8, t)[None]; P = P + (B * fz(.0026)[..., None] + N * fz(.0022)[..., None])
            P = P + B * (la[:, None] * w)[..., None] + N * redondo[..., None]; Nf = un(N + B * (la * .62)[:, None, None]); lg = larg * rnd.uniform(.85, 1.15, M); q = fitas(P, Nf, lg, rnd.choice(colunas, M), rnd, dict(folga=np.ones(M), gira=.18, nfita=.72, ao0=.50, estica=1.2, perfil=lambda t: (.25 + .75 * sv(.0, .16, t)) * (.98 + .14 * np.sin(pi * t) - .92 * sv(.30, 1.02, t)))); K = S * 2
            q['FIO'][:, 3] = np.repeat(np.clip(tinta + rnd.normal(size=M) * .16 + ws * r4.normal(size=M) * .30, -1, 1), K); q['AO'] *= ao * np.repeat(1 - .34 * np.abs(la) ** 2.2, K); ob.L.append(q)

def cola(co, p, alto, voltas=4):
    """leva um caminho para cima da pele da cabeca, a 'alto' metros dela"""
    p = p.copy()
    for _ in range(voltas): _, i = co.arv.query(p, k=4); q = co.aV[i].mean(1); n = un(co.aN[i].mean(1)); p = p - n * (((p - q) * n).sum(1) - alto)[:, None]; p = gaussian_filter1d(p, 1.5, axis=0, mode='nearest')
    _, i = co.arv.query(p, k=6); return p, un(gaussian_filter1d(co.aN[i].mean(1), 2, axis=0, mode='nearest'))

def contorna(p, l):
    """direcao que da a volta na cabeca pelo lado l (-1 ou 1): sobe ate o alto e desce, sempre encostada"""
    u = U(p); return un(np.stack([l * np.maximum(u[:, 1], .05) * R[0], -l * u[:, 0] * R[1], np.zeros(len(p))], 1))

def mechas_rosto(s, k, comp):
    """fios finos soltos nas temporas, emoldurando o rosto"""
    s.camada(k, comp, lambda p, t: un(np.stack([np.sign(p[:, 0]) * (.30 * (1 - t) ** 2 - .10 * t), np.full(len(p), -1.), .10 - .16 * t * np.ones(len(p))], 1)), .20, .9, .0045, .0050, [3, 4], lambda p: sv(.30, .40, U(p)[:, 2]) * sv(.70, .60, U(p)[:, 2]) * sv(.050, .058, np.abs(p[:, 0])) * sv(1.625, 1.635, p[:, 1]), seg=13, baguncado=.08, corpo=True, minimo=.30, cacho=.0035, voltas=1.5, raro=60, varia=.25)

def lados(x, y, z): return lambda p: np.stack([np.where(p[:, 0] >= 0, x, -x), np.full(len(p), y), np.full(len(p), z)], 1)

def franja_reta(s, y=1.620, k=330, larg=.0120, vira=0.):
    """franja reta na altura da sobrancelha"""
    f = lambda p: sv(.40, .62, U(p)[:, 2]) * sv(.50, .64, U(p)[:, 1]) * (1 - sv(.054, .068, np.abs(p[:, 0]))); co = lambda q: (q[:, 1] < y + .0022 * np.sin(q[:, 0] * 430) + .16 * np.maximum(0, np.abs(q[:, 0]) - .046)) & (q[:, 2] > .06)
    s.camada(k, .098, lambda p, t: un(np.stack([p[:, 0] * 4.5 + vira * (1 - t), np.full(len(p), -.50 - 1.2 * t), np.full(len(p), 1.05 - .95 * t)], 1)), .26, .6, lambda p, u, to, nu, fr: .007 + .006 * to, larg, [0, 0, 1, 1, 2], f, seg=16, corta=co, baguncado=.04, fr=40, solto=.015, varia=.06, gira=.35, borda=.10, perfil=lambda t: .80 + .30 * np.sin(np.pi * np.clip(t * 1.1, 0, 1)) - .10 * t ** 3); return f

def est(nome, co, n=1.):
    s = Obra(nome, co, n); borda = (.30, .62); pente = lambda p, t: pente_coroa(p); tom = None; cam = s.camada
    if nome == 'degrade':     # maquina dos lados, sumindo ate a pele; em cima curto e texturizado
        pente = lambda p, t: pente_coroa(p, (.18, .05, 1.))
        cam(620, lambda p, u, to, nu, fr: .0075 + .010 * sv(.35, .62, u[:, 1]), pente, .20, .10, .0014, .0068, [2, 3, 4], lambda p: sv(.24, .44, U(p)[:, 1]) * (1 - sv(.66, .82, U(p)[:, 1]) * .9), seg=3, fr=50, baguncado=.06, gira=.3)
        cam(900, lambda p, u, to, nu, fr: .026 + .008 * fr, pente, lambda p, u, to, nu, fr: .56 + .10 * fr, .16, lambda p, u, to, nu, fr: .005 + .009 * to, .0080, [1, 2, 3], lambda p: sv(.50, .66, U(p)[:, 1]), seg=5, baguncado=.40, fr=75, gira=1., solto=.06, varia=.28)
        tom = lambda V: .10 + .90 * sv(1.548, 1.662, V[:, 1] + .010 * sv(.02, -.05, V[:, 2])); borda = (.42, .80)
    elif nome == 'social':    # risca do lado esquerdo, penteado e com um pouco de altura na frente
        x0 = .030; lado = lambda p: np.tanh((p[:, 0] - x0 * (1 - .6 * sv(.25, -.45, U(p)[:, 2]))) * 160)
        def pente(p, t): # os fios acompanham a curva da cabeca: atravessam por cima e descem pelo lado
            alto = sv(.02, .42, U(p)[:, 1]); fr = sv(.35, .85, U(p)[:, 2]); return un(contorna(p, lado(p)) * alto[:, None] + np.stack([np.zeros(len(p)), .16 * fr * alto - (1 - alto), -(.42 + .30 * sv(.2, -.6, U(p)[:, 2])) * alto - .40 * (1 - alto)], 1))
        testa = lambda q: (q[:, 2] > .088) & (q[:, 1] < 1.672)
        cam(1050, lambda p, u, to, nu, fr: .021 + .007 * sv(.1, .5, u[:, 1]) - .010 * nu, pente, .10, .20, .0034, .0072, [1, 2, 3], lambda p: 1 - sv(.58, .80, U(p)[:, 1]) * .97, seg=4, baguncado=.04, fr=45, gira=.4, varia=.15, corta=testa)
        cam(720, lambda p, u, to, nu, fr: .058 + .034 * sv(.036, -.01, p[:, 0]), pente, lambda p, u, to, nu, fr: .14 + .30 * fr * sv(.034, .010, p[:, 0]), .10, lambda p, u, to, nu, fr: .004 + .006 * to + .011 * fr * sv(.034, .006, p[:, 0]), .0108, [0, 1, 1, 2], lambda p: sv(.34, .58, U(p)[:, 1]), seg=13, baguncado=.03, fr=32, solto=.010, varia=.12, gira=.35, segue=1.0, rigido=.60, corta=testa)
    elif nome == 'undercut':  # raspado dos lados e o topo comprido todo para tras
        pente = lambda p, t: (lambda q: un(np.stack([-p[:, 0] * 2.5, .16 - 1.30 * q, -1. + .62 * q], 1)))(sv(.10, -.85, U(p)[:, 2]))
        cam(500, lambda p, u, to, nu, fr: .108 - .050 * sv(.35, -.65, u[:, 2]), pente, lambda p, u, to, nu, fr: .24 + .38 * fr, .12, lambda p, u, to, nu, fr: .007 + .013 * fr, .0118, [0, 1, 1, 2, 3], lambda p: sv(.54, .66, U(p)[:, 1]) * sv(-1.05, -.6, U(p)[:, 2]), seg=12, baguncado=.05, fr=32, solto=.02, varia=.14, gira=.5, segue=.85, rigido=.85)
        tom = lambda V: np.maximum(.62, sv(1.655, 1.675, V[:, 1])) * (.55 + .45 * sv(1.530, 1.585, V[:, 1])); borda = (.40, .78)
    elif nome == 'dread':     # dreads curtos
        pente = lambda p, t: pente_coroa(p, (.10, .10, .8)); k = 128 if n > .6 else 88; P, NN, m = cam(k, lambda p, u, to, nu, fr: .052 + .026 * to - .014 * nu, pente, lambda p, u, to, nu, fr: .80 - .12 * nu, lambda p, u, to, nu, fr: .85, lambda p, u, to, nu, fr: .0085 + .004 * to, .01, [0], None, escala=False, guarda=False, seg=9 if n > .6 else 7, baguncado=.45, fr=70, solto=.14, varia=.22, minimo=.52, segue=.45, rigido=1.15)
        S = P.shape[1]; t = np.linspace(0, 1, S); g = s.rnd.uniform(.85, 1.2, len(P))[:, None] * (.0066 if n > .6 else .0078); r = g * (1 + .10 * np.sin(np.arange(S)[None] * 2.1 + s.rnd.random((len(P), 1)) * 6)) * (1 - .22 * t)[None]; r[:, -1] *= .45; r[:, 0] *= .9; s.tubos(P, NN, r, 6 if n > .6 else 5, 0, .30, .9); borda = (.34, .66)
    elif nome == 'nago':      # tranca nago: fileiras coladas na cabeca, com as pontas soltas na nuca
        fil = 17; linhas = []; pente = lambda p, t: un(np.stack([-p[:, 0] * 1.5, -.25 - .9 * sv(.1, -.8, U(p)[:, 2]), np.full(len(p), -1.)], 1)); q = np.linspace(0, 1, 70)[:, None]
        for i in range(fil):
            fi = (i / (fil - 1) - .5) * 2 * 1.47; se, c = np.sin(fi), np.cos(fi); g = abs(se); p0 = A(.92 * se, .54 * (1 - g ** 2.2) - .02, .88 - .44 * g ** 2.0); p1 = A(1.22 * se, 1.45 * c + .02 * (1 - c), .45 - .12 * g); p2 = A(1.12 * se, .75 * c - .16 * (1 - c), -1.45 * c - .95 * (1 - c)); p3 = A(.50 * se, -1.0, -.66); d = (1 - q) ** 3 * p0 + 3 * (1 - q) ** 2 * q * p1 + 3 * (1 - q) * q ** 2 * p2 + q ** 3 * p3
            p, nn = cola(co, C + R * d, .0028); mm = co.m[co_perto(co, p)]; k0, k1 = np.argmax(mm > .40), len(mm) - np.argmax(mm[::-1] > .30); p, nn = p[k0:k1], nn[k0:k1]; linhas.append(p)
            nq = 18; tt = np.linspace(0, 1, nq)[1:, None]; solta = p[-1] + np.stack([np.zeros(nq - 1), -.060 * tt[:, 0], -.008 * np.sin(tt[:, 0] * pi)], 1); solta = co.fora(solta, np.full(nq - 1, .006), True)[0]; todo = gaussian_filter1d(np.concatenate([p, solta]), 1.2, axis=0, mode='nearest'); nt = un(gaussian_filter1d(np.concatenate([nn, np.repeat(nn[-1:], nq - 1, 0)]), 2, axis=0, mode='nearest')); passo = 1 if n > .6 else 2; todo, nt = todo[::passo], nt[::passo]; comp = np.linalg.norm(np.diff(todo, axis=0), axis=1).sum()
            s.tranca(todo, lambda t: .0058 * (.60 + .40 * sv(0, .08, t)) * (1 - .55 * sv(.72, 1, t)), comp / .018, (lambda nt: lambda T: nt)(nt), K=6 if n > .6 else 5, ponta=0, gordo=.70, ao=.30)
        arv = cb.cKDTree(np.concatenate(linhas)); tom = lambda V: .15 + .85 * (1 - sv(.0062, .0088, arv.query(V)[0])); borda = (.30, .60)
    elif nome == 'samurai':   # lados raspados e um coque pequeno no alto da cabeca
        no = (0, 1.7125, -.034); s.preso(430, no, lambda p: sv(.40, .52, U(p)[:, 1]) * sv(-1.2, -.8, U(p)[:, 2]), .0118, .0045, ruim=0); s.coque((0, 1.7285, -.037), .0235, (0, .92, -.38), 90, .78, 2.6, .0105); s.elastico((0, 1.7135, -.0335), (0, .92, -.38), .0118); rn = s.rnd; k = s.q(34); a = rn.random(k) * 2 * pi; dr = np.stack([np.cos(a) * .7, .75 + rn.random(k) * .5, np.sin(a) * .7 - .30], 1); P = np.stack([A(0, 1.730, -.037) + un(dr) * (.012 + .0065 * j) + ruido(dr, 3, 4) * .0009 * j for j in range(6)], 1); s.L.append(fitas(P, un(np.repeat((dr + A(0, 0, -.2))[:, None], 6, 1)), np.full(k, .0085) * n ** -.55, rn.choice([2, 3, 4], k), rn, dict(folga=np.ones(k), nfita=.8)))
        tom = lambda V: np.maximum(.60, sv(1.644, 1.664, V[:, 1])) * (.50 + .50 * sv(1.530, 1.590, V[:, 1])); borda = (.40, .78)
    elif nome == 'mullet':    # curto na frente e dos lados, comprido na nuca (anos 80)
        pente = lambda p, t: pente_coroa(p, (.25, .05, 1.)); nuca = lambda p: sv(-.02, -.42, U(p)[:, 2]) * sv(.62, .20, U(p)[:, 1])
        cam(1150, lambda p, u, to, nu, fr: .026 + .008 * to, pente, .20, .30, lambda p, u, to, nu, fr: .0052 + .002 * to, .0072, [1, 2, 3], lambda p: (1 - sv(.55, .8, U(p)[:, 1]) * .95) * (1 - .8 * nuca(p)), seg=4, baguncado=.12, fr=55, gira=.5, varia=.22)
        cam(640, lambda p, u, to, nu, fr: .052 + .012 * fr, pente, lambda p, u, to, nu, fr: .50 + .16 * fr, lambda p, u, to, nu, fr: .30 + .25 * fr, lambda p, u, to, nu, fr: .007 + .013 * to, .0092, [1, 2, 3, 4], lambda p: sv(.38, .66, U(p)[:, 1]), seg=6, baguncado=.32, fr=60, gira=.9, solto=.05)
        cam(430, lambda p, u, to, nu, fr: .150 + .035 * sv(.3, -.4, u[:, 1]), lambda p, t: un(np.stack([p[:, 0] * 2.2 * (t < .4) - p[:, 0] * 1.5 * (t >= .4), np.full(len(p), -1.), -.25 + .35 * (t > .45) * np.ones(len(p))], 1)), .14, .7, lambda p, u, to, nu, fr: .008, .0115, [1, 2, 3, 4], nuca, seg=13, baguncado=.14, fr=34, corpo=True, solto=.04, varia=.18, cacho=.0045, voltas=1.5, gira=.7)
    elif nome == 'repicado2':  # liso, medio e em camadas: mechas inteiras que saem do redemoinho, franja para o lado, nuca e costeleta no degrade
        liso = Liso(co)
        def campo(q, n, red): # para onde o cabelo corre em cada ponto da cabeca
            u = U(q); d = q - red; d = un(d - n * (d * n).sum(1)[:, None]); f = sv(-.15, .55, u[:, 2]); alto = sv(.30, .85, u[:, 1]); tras = sv(.15, -.45, u[:, 2]); baixo = 1 - alto
            sp = sv(.050, .088, q[:, 2]) * sv(1.712, 1.690, q[:, 1]); ab = sv(.015, .062, q[:, 0]); v = d + np.stack([(-.42 * (1 - sp) + (-.28 + .46 * ab) * sp) * f * (.45 + .55 * alto), -.55 * baixo, .55 * f * alto + .30 * sv(-.2, .5, u[:, 2]) * baixo], 1); lq = sv(.030, .062, q[:, 2]) * sv(-.012, -.042, q[:, 0]) * sv(1.690, 1.665, q[:, 1]); v += lq[:, None] * A(-.52, -.42, -.36) # (o lado comprido abre em leque ate a tempora, sem juntar tudo num bico)
            v += np.stack([-q[:, 0] * 9 * tras * baixo, -.7 * tras * baixo, np.zeros(len(q))], 1); v += np.cross(n, d) * (.75 * sv(.070, .010, np.linalg.norm(q - red, axis=1)))[:, None]; return v
        def alt(q): # espessura do cabelo em cada ponto: cheio em cima e atras, fechando na nuca e na orelha
            u = U(q); y = q[:, 1]; tras = sv(.012, -.045, q[:, 2]); fr = sv(.070, .105, q[:, 2]); lado = .0055 + .0215 * sv(1.592, 1.652, y); at = .0040 + .0300 * sv(1.550, 1.612, y) - .004 * sv(1.64, 1.70, y); fre = .0150 + .0120 * sv(1.630, 1.690, y); h = lado * (1 - tras) + at * tras; h = h * (1 - fr) + fre * fr; return h + .0060 * sv(.010, .075, q[:, 2]) * sv(1.612, 1.665, y)  + .0030 * sv(-.010, .030, q[:, 2]) * sv(1.612, 1.640, y) * sv(.045, .065, np.abs(q[:, 0]))
        def fim(q): # contorno: franja caindo para o lado, linha limpa em volta da orelha e nuca
            x, y, z = q.T; la = sv(.082, .056, z); return np.where(z > .012, 1.5985 + .0065 * sv(-.030, .040, x) * sv(.050, .075, z) + .0050 * la * sv(-.050, -.010, x), 1.610 - .058 * sv(.012, -.016, z))
        o = dict(campo=campo, alt=alt, fim=fim); red = lambda x, z: A(x, 1.700, z); topo = lambda p: sv(.35, .60, U(p)[:, 1]); tudo = lambda p: sv(1.572, 1.596, p[:, 1]) # (cada camada tem o redemoinho num lugar: nao abre risco no alto da cabeca)
        liso.mechas(s, 210, .050, .42, .0100, 2, [0, 0, 1], tudo, red=red(.010, -.044), larg=.0150, ao=.55, **o)
        liso.mechas(s, 185, .112, .66, .0112, 4, [1, 1, 2], lambda p: sv(1.575, 1.612, p[:, 1]), red=red(.018, -.062), larg=.0105, ao=.82, ondinha=.55, seco=.6, **o)
        liso.mechas(s, 195, .172, .98, .0118, 6, [1, 1, 2, 2, 3], lambda p: sv(.20, .50, U(p)[:, 1]), red=red(.010, -.030), larg=.0092, onda=.38, ondinha=1., seco=1., inteira=1, **o)
        liso.mechas(s, 30, .115, 1.07, .0060, 2, [2, 3], topo, red=red(.010, -.030), larg=.0070, onda=.55, solta=.004, ondinha=1.05, seco=1., **o)
        liso.mechas(s, 90, .100, 1.06, .0020, 1, [4, 4, 3], topo, red=red(.010, -.034), larg=.0075, onda=.75, solta=.009, ondinha=.7, **o) # (fios soltos no contorno)
        liso.mechas(s, 135, .118, 1.03, .0044, 3, [2, 3, 3, 4], lambda p: sv(.004, .040, p[:, 2]) * sv(1.618, 1.640, p[:, 1]), red=red(.010, -.030), larg=.0062, onda=.60, lasca=.80, seco=1., **o) # (camadas repicadas: pontas para fora)
        o2 = dict(o, fim=lambda q: fim(q) - .0060 * sv(.030, .070, q[:, 2])); liso.mechas(s, 60, .165, 1.05, .0022, 2, [3, 4, 4], topo, red=red(.012, -.020), larg=.0058, onda=.50, ondinha=.9, solta=.004, **o2) # (fios finos caindo na testa, na frente da abertura)
        liso.mechas(s, 60, .060, 1.10, .0016, 1, [4, 4, 3], lambda p: sv(-.030, .010, p[:, 2]) * sv(1.670, 1.690, p[:, 1]), red=red(.010, -.034), larg=.0050, onda=.80, solta=.013, lasca=.4, **o) # (arrepiados em cima)
        cam(90, .036, lambda p, t: pente_coroa(p, (-.2, 0, 1.)), .30, .2, .014, .0150, [0, 0, 1], lambda p: sv(.034, .020, np.linalg.norm(p - red(.012, -.046), axis=1)), seg=5, baguncado=.05, fr=30, gira=.2, raro=6) # (enche o redemoinho: nao aparece o couro)
        cam(620, .0115, lambda p, t: un(np.stack([-p[:, 0] * 3, np.full(len(p), -1.), np.full(len(p), .10)], 1)), .10, .10, .0016, .0068, [1, 2, 2], lambda p: sv(1.552, 1.566, p[:, 1]) * sv(1.610, 1.590, p[:, 1]) * sv(.005, -.012, p[:, 2]), seg=3, baguncado=.03, fr=40, gira=.2)
        tom = lambda V: .03 + .97 * sv(1.526 + .056 * sv(.0, .030, V[:, 2]), 1.578 + .050 * sv(.0, .030, V[:, 2]), V[:, 1] + .010 * sv(.02, -.05, V[:, 2])); borda = (.42, .80)
    elif nome == 'longofranja':
        pente = lambda p, t: pente_risca(p, .0, .30); fj = franja_reta(s, 1.623, 350); fora_f = lambda p: 1 - fj(p) * .985; c = .36
        cam(370, c * .9, pente, .10, 1., .007, .0165, [0, 1, 2], fora_f, seg=16, baguncado=.05, fr=26, corpo=True, varia=.08, rente=True); cam(470, c, pente, lambda p, u, to, nu, fr: .26 + .2 * to, 1., lambda p, u, to, nu, fr: .012 + .012 * to, .0165, [0, 1, 2, 3], lambda p: sv(-.2, .4, U(p)[:, 1]) * fora_f(p), seg=17, baguncado=.07, fr=30, corpo=True, solto=.02, varia=.07, rente=True, cacho=.003, voltas=.6)
    elif nome == 'chanel':    # reto na altura do queixo, com franja
        pente = lambda p, t: pente_coroa(p, (.0, -.2, .7), 1.5); fj = franja_reta(s, 1.621, 340); fora_f = lambda p: 1 - fj(p) * .98; fundo = lambda q: 1.512 + .014 * sv(.03, -.06, q[:, 2]) + .0012 * np.sin(q[:, 0] * 500 + q[:, 2] * 300); corta = lambda q: (q[:, 1] < fundo(q)) | ((q[:, 2] > .068) & (q[:, 1] < 1.662) & (np.abs(q[:, 0]) < .066))
        def desce(p, t):
            u = U(p); al = sv(.25, .95, u[:, 1]); b = sv(1.585, 1.515, p[:, 1]); return un(np.stack([u[:, 0] * 1.05 * al - np.sign(p[:, 0]) * (.16 + .55 * b) * (1 - al) * sv(.03, .06, np.abs(p[:, 0])), -.10 - 1.25 * (1 - al), (u[:, 2] * .85 - .20) * al + .30 * b * (p[:, 2] < -.03)], 1))
        cam(430, .172, desce, .08, .8, .0055, .0150, [0, 1, 2], fora_f, seg=14, corta=corta, baguncado=.03, fr=26, corpo=True, varia=.04, segue=.85, rigido=.75); cam(500, .182, desce, lambda p, u, to, nu, fr: .16 + .10 * to, .8, lambda p, u, to, nu, fr: .010 + .008 * to, .0150, [0, 1, 1, 2], lambda p: sv(-.1, .4, U(p)[:, 1]) * fora_f(p), seg=15, corta=corta, baguncado=.045, fr=30, corpo=True, solto=.015, varia=.04, gira=.4, segue=.85, rigido=.75)
    elif nome == 'pixie':     # curtinho, com a franja comprida jogada para o lado
        x0 = -.036; lado = lambda p: np.tanh((p[:, 0] - x0 * sv(-.6, .1, U(p)[:, 2])) * 140)
        def pente(p, t):
            u = U(p); alto = sv(-.05, .40, u[:, 1]); fr = sv(-.05, .55, u[:, 2]); return un(contorna(p, lado(p)) * (alto * (.35 + .65 * fr))[:, None] + np.stack([np.zeros(len(p)), -(1 - alto) - .10 * fr * alto, (.62 * fr - .55 * (1 - fr)) * alto + (.20 * sv(.01, .04, p[:, 2]) - .30 * sv(.0, -.05, p[:, 2])) * (1 - alto)], 1))
        testa = lambda q: (q[:, 2] > .070) & (q[:, 1] < 1.619 + .026 * sv(.02, -.05, q[:, 0]))
        cam(1250, lambda p, u, to, nu, fr: .032 + .006 * to - .012 * nu, pente, .09, .30, lambda p, u, to, nu, fr: .0042 + .0020 * to - .002 * nu, .0074, [1, 2, 2, 3], None, seg=6, baguncado=.04, fr=45, gira=.4, varia=.18, corta=testa)
        cam(760, lambda p, u, to, nu, fr: .062 + .036 * fr, pente, lambda p, u, to, nu, fr: .16 + .08 * fr, .22, lambda p, u, to, nu, fr: .006 + .008 * to, .0100, [0, 1, 1, 2], lambda p: sv(.22, .52, U(p)[:, 1]), seg=13, baguncado=.045, fr=36, gira=.4, solto=.012, varia=.14, corta=testa, segue=1.0, rigido=.62)
        cam(90, .044, lambda p, t: un(np.stack([-np.sign(p[:, 0]) * .1, np.full(len(p), -1.), np.full(len(p), .28)], 1)), .06, .5, .0030, .0070, [3, 4], lambda p: (np.abs(p[:, 0]) > .058) * sv(.030, .040, p[:, 2]) * (p[:, 1] < 1.632), seg=6, baguncado=.05, minimo=.30, raro=25)
    elif nome == 'cachos':    # cacheado comprido e cheio
        pente = lambda p, t: pente_risca(p, .010, .22)
        cam(300, .215, pente, .16, .9, .010, .0205, [5, 6], None, seg=20, baguncado=.12, fr=34, corpo=True, varia=.14, cacho=.0065, voltas=3.6, gira=1.); cam(430, lambda p, u, to, nu, fr: .235 + .02 * to, pente, lambda p, u, to, nu, fr: .42 + .18 * to, .85, lambda p, u, to, nu, fr: .018 + .016 * to, .0205, [5, 6, 7], lambda p: sv(-.25, .35, U(p)[:, 1]), seg=22, baguncado=.26, fr=44, corpo=True, solto=.07, varia=.16, cacho=.0095, voltas=3.8, gira=1.3)
        cam(120, .085, lambda p, t: pente_risca(p, .010, 0), .55, .6, .020, .0150, [6, 7], lambda p: sv(.35, .7, U(p)[:, 1]), seg=12, baguncado=.4, fr=80, solto=.12, cacho=.007, voltas=2.4, gira=1.4)
    elif nome == 'chiquinha': # dois rabos dos lados
        no = lados(.0805, 1.612, -.018); pente = lambda p, t: un(no(p) - p); s.preso(680, no, None, .0130, .0055, estica=1.02)
        for l in (-1, 1):
            q = (l * .0835, 1.613, -.0195); s.rabo(q, lambda t, l=l: np.stack([l * (.040 * np.sin(np.minimum(1, t * 2.2) * pi / 2) - .016 * t), .010 * np.sin(np.minimum(1, t * 4) * pi) - .235 * t ** 1.35, .020 * t], 1), lambda t: .008 + .021 * np.sin(np.clip(t * 1.15, 0, 1) * pi) ** .8 * (1 - .30 * t), 125, .0150, S=14, cacho=.005, voltas=1.6); s.elastico(q, (l * .95, .15, -.1), .0112)
    elif nome == 'trancalado': # tranca unica caindo na frente do ombro esquerdo
        no = A(.060, 1.530, -.012)
        def pente(p, t):
            u = U(p); al = np.repeat(no[None], len(p), 0); d = al - p; volta = sv(.035, -.03, p[:, 0]) * sv(-.75, .2, u[:, 2]); d[:, 2] -= .16 * volta; d[:, 0] += .05 * sv(.3, .9, u[:, 1]) * (p[:, 0] > .0); return un(d) # (quem nasce do lado direito passa por tras da cabeca)
        comp = lambda p, *z: np.linalg.norm(p - no, axis=1) * (1.10 + .32 * sv(.02, -.06, p[:, 0])); cam(560, comp, pente, .09, .10, .0060, .0140, [0, 1, 2], None, seg=13, baguncado=.04, fr=28, segue=1.0, rigido=.55, varia=.04); cam(260, comp, pente, .24, .10, lambda p, u, to, nu, fr: .010 + .006 * to, .0135, [1, 2, 3], lambda p: sv(.1, .5, U(p)[:, 1]), seg=13, baguncado=.10, fr=34, segue=.95, rigido=.6, varia=.05, gira=.6)
        t = np.linspace(0, 1, 64 if n > .6 else 40); c = np.stack([.060 + .034 * sv(0, .35, t) - .012 * sv(.5, 1, t), 1.534 - .315 * t, -.010 + .100 * sv(.04, .42, t) + .010 * t], 1); c = co.fora(c, np.full(len(t), .020), True)[0]; c = gaussian_filter1d(c, 3, axis=0, mode='nearest'); s.tranca(c, lambda t: .0170 * (1 - .38 * t) * np.where(t > .93, 1 - (t - .93) * 5, 1), 5.0, (.25, .15, 1.), K=9 if n > .6 else 7, ponta=34); s.elastico(c[-4], c[-3] - c[-6], .0070)
        mechas_rosto(s, 18, .135)
    elif nome == 'coque':     # coque alto, com fios soltos no rosto
        no = (0, 1.7165, -.024); s.preso(700, no, None, .0130, .0052, estica=1.0); s.coque((0, 1.7430, -.0275), .0370, (0, .95, -.28), 150, .80, 2.5, .0150); s.elastico((0, 1.7180, -.0235), (0, .95, -.28), .0165); pente = lambda p, t: un(A(*no) - p)
        mechas_rosto(s, 14, .125); cam(26, .040, lambda p, t: np.repeat(A(0, -1, -.1)[None], len(p), 0), .10, .4, .003, .0058, [3, 4], lambda p: sv(-.5, -.75, U(p)[:, 1]) * sv(-.2, -.5, U(p)[:, 2]), seg=5, baguncado=.2, minimo=.30, raro=40)
    elif nome == 'meiopreso': # a parte de cima presa atras, o resto solto
        no = (0, 1.668, -.0790); cimaq = lambda p: np.maximum(sv(.36, .46, U(p)[:, 1]), sv(.30, .45, U(p)[:, 2]) * sv(.10, .20, U(p)[:, 1])); s.preso(360, no, cimaq, .0135, .0095, levanta=.16, estica=1.02); baixo = lambda p, t: pente_risca(p, .0, .32); pente = lambda p, t: un(baixo(p, t) * (1 - cimaq(p))[:, None] + un(A(*no) - p) * cimaq(p)[:, None]); c = .33
        cam(360, c * .92, baixo, .10, 1., .007, .0165, [0, 1, 2], lambda p: 1 - cimaq(p) * .98, seg=15, baguncado=.05, fr=26, corpo=True, varia=.10, rente=True); cam(330, c, baixo, .22, 1., .012, .0165, [1, 2, 3], lambda p: sv(-.4, .1, U(p)[:, 1]) * (1 - cimaq(p) * .98), seg=16, baguncado=.09, fr=30, corpo=True, solto=.03, varia=.10, cacho=.006, voltas=1.5)
        s.rabo(no, lambda t: np.stack([0 * t, .006 * np.sin(np.minimum(1, t * 5) * pi) - .265 * t ** 1.10, -.015 * np.sin(np.minimum(1, t * 3) * pi / 2) + .006 * t], 1), lambda t: .008 + .040 * np.sin(np.clip(t * .98 + .06, 0, 1) * pi) ** .6, 175, .0150, S=15, cacho=.004, voltas=1.2, raso=.42); s.elastico(no, (0, .1, -1), .0105)
        mechas_rosto(s, 22, .20)
    elif nome == 'puffs':     # dois coques afro
        no = lados(.050, 1.6985, -.010); pente = lambda p, t: un(no(p) - p); s.preso(620, no, None, .0125, .0045, colunas=[5, 6], estica=1.0, baguncado=.10, fr=80)
        for l in (-1, 1):
            e = un(A(l * .62, .78, -.12)); ce = A(l * .050, 1.6985, -.010) + e * .0330; r = .0425; s.bola(ce, r * .80, e, .92, .24, (18, 11) if n > .6 else (12, 8), .06); k = s.q(520); dr = un(s.rnd.normal(size=(k, 3))); base = ce + dr * (r * (.80 + .26 * s.rnd.random(k) ** .7))[:, None]; tg = un(np.cross(dr, s.rnd.normal(size=(k, 3)))); K = 5; x = (np.linspace(0, 1, K) - .5) * .020; P = base[:, None] + tg[:, None] * x[None, :, None] - dr[:, None] * (x * x * 9)[None, :, None]; s.L.append(fitas(P, np.repeat(dr[:, None], K, 1), np.full(k, .0165) * n ** -.55, s.rnd.choice([6, 7], k), s.rnd, dict(folga=.55 + .45 * s.rnd.random(k), gira=.9, nfita=.85, ao0=.7, estica=2.2, perfil=lambda t: .75 + .35 * np.sin(pi * t)))); s.elastico(A(l * .050, 1.6985, -.010) + e * .001, e, .0165)
    elif nome == 'boxbraids': # trancas finas compridas
        pente = lambda p, t: pente_risca(p, .0, .26); bom = n > .6; P, NN, m = cam(104 if bom else 66, lambda p, u, to, nu, fr: .325 + .02 * to, pente, lambda p, u, to, nu, fr: .16 + .16 * to, 1., lambda p, u, to, nu, fr: .0085 + .010 * to, .01, [0], None, escala=False, guarda=False, seg=22, baguncado=.06, fr=30, corpo=True, solto=.03, varia=.10, minimo=.50); S0 = P.shape[1]; S = 48 if bom else 26; ti = np.linspace(0, S0 - 1, S); i0 = np.floor(ti).astype(int).clip(0, S0 - 2); f = (ti - i0)[None, :, None]; P = gaussian_filter1d(P, 1., axis=1, mode='nearest'); P = P[:, i0] * (1 - f) + P[:, i0 + 1] * f; NN = un(NN[:, i0] * (1 - f) + NN[:, i0 + 1] * f)
        t = np.linspace(0, 1, S)[None]; a = np.arange(S)[None] * (pi * (.5 if bom else .5)) + s.rnd.integers(0, 2, (len(P), 1)) * pi; g = (.0058 if bom else .0072) * s.rnd.uniform(.9, 1.1, (len(P), 1)) * (1 - .25 * t); r = g * (.86 + .16 * np.abs(np.cos(a))); r[:, -1] *= .4; s.tubos(P, NN, r, 5 if bom else 4, 0, .35, .7, desvio=np.sin(a) * g * .34, FI=np.sign(np.sin(a + .3)) * .55, AO=np.clip(.35 + .65 * np.clip(t * 6, 0, 1), 0, 1) * (.78 + .22 * np.abs(np.sin(a + .78)))); borda = (.34, .66)
    t = touca(co, pente, borda=borda)
    if tom is not None: V = t['V']; t['AO'] = t['AO'] * np.clip(tom(V), 0, 1)
    return juntar(s.L), t

def co_perto(co, p): return cb.cKDTree(co.V).query(p)[1]

def malha(co, nome, n=1.):
    f, t = est(nome, co, n); o = []
    for p, c, r in ((f, 'cabelo_', 0), (t, 'touca_', 1)): p['I'] = p['I'].ravel(); o.append(dict(p, nome=c + nome, grupos=[[r, 0, int(p['I'].size)]]))
    return o

if __name__ == '__main__':
    import gerar as g
    t0 = time.time(); s, P = g.montar(); co = cb.Couro(P); print('couro', round(time.time() - t0, 1), 's'); arq = os.path.join(g.SAIDA, 'pessoa.json'); man = json.load(open(arq)); quais = [a for a in sys.argv[1:] if a in NOMES] or NOMES
    for nm in quais:
        for nivel, n in (('alta', 1.), ('baixa', .42)):
            l = malha(co, nm, n); k = 'cabelo_%s_%s' % (nm, nivel); assert all(np.isfinite(p[c]).all() for p in l for c in ('V', 'N', 'UV', 'AO', 'FIO')), k; man['bytes'][k] = g.escrever(k + '.bin', l, {}); print(k, man['bytes'][k] // 1024, 'KB', [(p['nome'], len(p['V']), p['I'].size // 3) for p in l], l[0]['V'].min(0).round(3), l[0]['V'].max(0).round(3), round(time.time() - t0, 1), 's', flush=True)
    json.dump(man, open(arq, 'w'), separators=(',', ':'))
