#!/usr/bin/env python3
"""O editor de rosto (15 ajustes em cada parte): as formas que se somam as de formas.py, um arquivo por parte.

As chaves de duas letras de formas.py nao mudam nunca (os rostos ja salvos continuam iguais). As novas tem uma letra da parte e dois numeros
(n10 = nariz, altura no rosto). Cada lado (menos, mais) e uma lista de contas, em milimetros, somadas: alvos do MakeHuman (dominio publico) e
escultura feita aqui (empurrar, esticar, girar, engordar, alisar, sempre com a borda macia). So a sobrancelha e o tamanho da iris e da pupila sao conta do jogo.
Uso:  MH_DADOS=/caminho/makehuman/data python3 tools/pessoa/rosto2.py [parte ...]   -> assets/pessoa/rosto2_<parte>_{alta,baixa}.bin
"""
import json, os, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import numpy as np, scipy.sparse as sp, mh, monta as m, cc, formas as fo
from scipy.spatial import cKDTree
NOME = 'rosto2'  # (nome novo a cada versao: o navegador pode ter guardado o antigo)
sv = m.suave

class Escultor:
    """as contas. Tudo em mm, no espaco do jogo (x: esquerda dele, y: para cima, z: para a frente), sobre a malha inteira do corpo"""
    def __init__(s, sa):
        s.sa = sa; s.V0 = sa.G(sa.b['v'], sa.W); s.P = s.V0 * 1000; s.n = len(s.P); s.esp = np.array([-1., 1, 1]); b = sa.b; F = b['f'][b['g'] == 0]; s.F = F
        s.N = cc.normais(s.P, F); ii = F.ravel(); jj = np.roll(F, -1, 1).ravel(); A = sp.coo_matrix((np.ones(len(ii) * 2), (np.r_[ii, jj], np.r_[jj, ii])), (s.n, s.n)).tocsr(); A.data[:] = 1; g = np.asarray(A.sum(1)).ravel(); s.A = sp.diags(1 / np.maximum(g, 1)) @ A; s.tem = g > 0
        nomes = b['nomes']; pega = lambda *n: np.unique(np.concatenate([b['f'][b['g'] == nomes.index(x)].ravel() for x in n])); s.globo = [pega('helper-r-eye', 'joint-r-eye'), pega('helper-l-eye', 'joint-l-eye')]; s._reg = {}
        for _ in range(3): s.N = s.A @ s.N * .5 + s.N * .5
        s.N /= np.maximum(1e-9, np.linalg.norm(s.N, axis=1))[:, None]
    # ---- quanto cada ponto participa (0 a 1) ----
    def bola(s, c, r, P=None): q = (((s.P if P is None else P) - np.array(c, float)) / np.array(r, float)) ** 2; q = np.clip(1 - q.sum(1), 0, 1); return q * q * (3 - 2 * q)
    def regiao(s, nome):  # a parte desenhada pelos artistas do MakeHuman (o alvo que anda ela inteira para um lado)
        if nome not in s._reg:
            w = np.zeros(s.n)
            for n in nome.split('+'): a = mh.alvo(n); h = np.linalg.norm(a[1], axis=1); w[a[0]] = np.maximum(w[a[0]], h / h.max())
            s._reg[nome] = w
        return s._reg[nome]
    # ---- as contas: devolvem quanto cada ponto anda (mm) ----
    def alvo(s, nome, k=1.): a = mh.alvo(nome); assert a is not None, nome; D = np.zeros((s.n, 3)); D[a[0]] += a[1] * s.sa.E * k; return D
    def alvos(s, nome, k=1.): p, q = nome.split('/'); return s.alvo('%s/l-%s' % (p, q), k) + s.alvo('%s/r-%s' % (p, q), k)
    def dois(s, f):  # f(P) faz o lado esquerdo (x > 0); o direito e o espelho
        return f(s.P) + f(s.P * s.esp) * s.esp
    def empurra(s, c, r, d):
        d = np.array(d, float); return s.bola(c, r)[:, None] * d if c[0] == 0 else s.dois(lambda P: s.bola(c, r, P)[:, None] * d)
    def estica(s, c, r, k, em=None):  # em: o ponto que fica parado (senao, o centro)
        k = np.array(k, float); e = np.array(em if em is not None else c, float); f = lambda P: s.bola(c, r, P)[:, None] * (P - e) * k; return f(s.P) if c[0] == 0 else s.dois(f)
    def gira(s, c, r, eixo, graus, em=None):
        e = np.array(em if em is not None else c, float); a = np.array(eixo, float); a /= np.linalg.norm(a); t = np.radians(graus); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); R = np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
        f = lambda P: s.bola(c, r, P)[:, None] * ((P - e) @ (R - np.eye(3)).T); return f(s.P) if c[0] == 0 else s.dois(f)
    def engorda(s, c, r, k): w = s.bola(c, r) if c[0] == 0 else s.bola(c, r) + s.bola(c, r, s.P * s.esp); return w[:, None] * s.N * k
    def junto(s, w, M=None, t=(0, 0, 0), em=(0, 0, 0)):  # a parte w inteira: P -> em + M (P - em) + t
        D = np.broadcast_to(np.array(t, float), (s.n, 3)).copy()
        if M is not None: D += (s.P - np.array(em, float)) @ (np.array(M, float) - np.eye(3)).T
        return D * w[:, None]
    def liso(s, w, voltas, k=1.):  # leva para a versao alisada (k > 0) ou realca o que e marcado (k < 0)
        Q = s.P.copy(); t = s.tem[:, None]
        for _ in range(voltas): Q = np.where(t, Q * .5 + (s.A @ Q) * .5, Q)
        return (Q - s.P) * w[:, None] * k
def giro(eixo, graus):
    a = np.array(eixo, float); a /= np.linalg.norm(a); t = np.radians(graus); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K

def ajustes(e):
    """parte -> {chave: (menos, mais, opcoes)}. opcoes: mask (onde vale), cranio (o cabelo acompanha), olho (o globo anda junto, mm no lado esquerdo), torto (nao tem lado)"""
    X, Y, Z = e.P.T; A = np.abs(X); al, als, em, es, gi, en, ju, li, bo, re = e.alvo, e.alvos, e.empurra, e.estica, e.gira, e.engorda, e.junto, e.liso, e.bola, e.regiao
    H, C, Q, S, O, N, B, E, T, G, U = 'head/head-', 'cheek/cheek-', 'chin/chin-', 'eyebrows/eyebrows-', 'eyes/eye-', 'nose/nose-', 'mouth/mouth-', 'ears/ear-', 'forehead/forehead-', 'neck/neck-', 'expression/units/caucasian/'
    casco = fo.mascara(e.V0); rosto = sv(1448, 1490, Y); frente = sv(-10, 40, Z); orelha = np.clip(re('ears/l-ear-trans-up+ears/r-ear-trans-up') * 1.4, 0, 1)
    dois = lambda f: f(e.P) + f(e.P * e.esp); olho = np.clip(dois(lambda P: bo((29.3, 1599, 118), (20, 12, 24), P)) * 1.6, 0, 1); sem_olho = 1 - olho; labio = np.clip(bo((0, 1530, 130), (34, 13, 30)) * 1.6, 0, 1); ponta = np.clip(bo((0, 1556, 142), (21, 13, 22)) * 1.5, 0, 1)
    pouco = lambda D, L: D * (L * np.tanh(np.linalg.norm(D, axis=1) / L) / np.maximum(1e-9, np.linalg.norm(D, axis=1)))[:, None]  # (nunca passa de L mm)
    R = {}; r = lambda k: R.setdefault(k, {})
    # ============ ROSTO (os outros 5: rc ri ct cl ca) ============
    p = r('rosto'); p['r10'] = (al(H + 'scale-depth-decr', 1.0), al(H + 'scale-depth-incr', .85), dict(mask=casco, cranio=1))        # rosto: para tras / para a frente
    # nuca e topo: contas largas e macias, para o cabelo acompanhar sem furar
    nuca = lambda k: ju(sv(20, -45, Z) * sv(1535, 1590, Y), None, (0, 0, -k)); topo = lambda k: ju(sv(1640, 1712, Y), None, (0, k, 0)); p['r11'] = (nuca(-10), nuca(13), dict(cranio=1)); p['r12'] = (topo(-8), topo(12), dict(cranio=1))
    larg = lambda c, h, k, a, b: ju(np.clip(1 - ((Y - c) / h) ** 2, 0, 1) ** 2 * sv(a, b, Z) * (1 - orelha), np.diag([1 + k, 1, 1])); p['r13'] = (larg(1576, 60, -.135, -30, 30), larg(1576, 60, .135, -30, 30), dict(cranio=1)); p['r14'] = (larg(1512, 58, -.18, -5, 45), larg(1512, 58, .17, -5, 45), {})
    p['r15'] = (al(H + 'scale-vert-decr', .55), al(H + 'scale-vert-incr', .55), dict(mask=casco, cranio=1))                        # rosto curto / comprido
    meio = lambda k: ju((1 - sv(1545, 1596, Y)) * rosto * frente, None, (0, -k, 0)); p['r16'] = (meio(-7), meio(8.5), {})          # dos olhos ate a boca
    p['r17'] = (al(H + 'angle-in', .60), al(H + 'angle-out', .45), dict(mask=casco, cranio=1))                                     # perfil
    tr = rosto * frente * sem_olho * (1 - np.clip(bo((0, 1530, 130), (44, 20, 40)) * 1.8, 0, 1)) * (1 - np.clip(bo((0, 1558, 142), (28, 20, 32)) * 1.8, 0, 1)) * (1 - orelha) * casco; p['r18'] = (pouco(li(tr, 22), 3.2), pouco(li(tr, 26, -1.1), 3.4), {})  # tracos suaves / marcados
    cai = rosto * frente * (1 - sv(1545, 1640, Y)); p['r19'] = (ju(cai, giro((0, 0, 1), -5), em=(0, 1640, 0)), ju(cai, giro((0, 0, 1), 5), em=(0, 1640, 0)), dict(torto=1))
    # ============ TESTA ============
    p = r('testa'); linha = sv(1628, 1668, Y) * sv(10, 80, Z); sobe = lambda g: ju(linha, giro((1, 0, 0), -g), em=(0, 1622, 52)); p['t10'] = (sobe(-6), sobe(8), dict(cranio=1))   # a linha do cabelo desce / sobe
    alto = sv(1614, 1640, Y); p['t11'] = tuple(ju(np.clip(1 - ((Y - 1656) / 44) ** 2, 0, 1) ** 1.5 * sv(10, 70, Z), np.diag([1 + k, 1, 1])) for k in (-.15, .14)) + (dict(cranio=1),)
    inc = lambda k: ju(alto * sv(20, 90, Z), None, (0, 0, 1)) * ((Y - 1618) / 60)[:, None] * k; p['t12'] = (inc(-12), inc(9), dict(cranio=1)); p['t13'] = (em((0, 1648, 124), (62, 38, 70), (0, 0, -5)), em((0, 1652, 122), (54, 36, 70), (0, 1.5, 8.5)), dict(cranio=1))
    p['t14'] = (em((0, 1646, 130), (36, 34, 50), (0, 0, -4)), em((0, 1645, 130), (29, 29, 44), (0, 0, 6)), dict(cranio=1)); p['t15'] = (em((29, 1650, 118), (20, 21, 40), (-1, 0, -3.8)), em((29, 1650, 118), (20, 22, 40), (1.2, 0, 6.2)), dict(cranio=1))
    p['t16'] = (em((0, 1676, 112), (68, 34, 70), (0, -.5, -7.5)), em((0, 1678, 112), (68, 38, 74), (0, 1.5, 8.5)), dict(cranio=1)); p['t17'] = (em((0, 1636, 126), (64, 24, 64), (0, 0, -4.4)), em((0, 1635, 126), (64, 24, 64), (0, 0, 5.4)), {})
    p['t18'] = (em((62, 1624, 78), (26, 30, 46), (-7, 0, 0)), em((62, 1624, 78), (26, 30, 46), (6.5, 0, 0)), dict(cranio=1)); p['t19'] = (em((53, 1630, 100), (18, 24, 30), (-5, 0, -4.6)), em((53, 1630, 100), (18, 24, 30), (4, 0, 4)), dict(cranio=1))
    p['t20'] = (al(S + 'trans-backward', 1.25), al(S + 'trans-forward', .50), {}); p['t21'] = (em((0, 1615, 136), (17, 17, 30), (0, 0, -4.6)), em((0, 1615, 136), (17, 17, 30), (0, 0, 6)), {}); p['t22'] = (em((46, 1617, 118), (18, 13, 28), (-3, 0, -4.6)), em((46, 1617, 118), (18, 13, 28), (3.4, 0, 5.6)), {})
    sulco = np.exp(-(X / 3.4) ** 2) - .6 * np.exp(-((A - 9) / 4.8) ** 2); fx = sv(1616, 1632, Y) * (1 - sv(1660, 1676, Y)) * sv(60, 100, Z); p['t23'] = (ju(sulco * fx, None, (0, 0, 2.6)), ju(sulco * fx, None, (0, 0, -3.6)), {})
    onda = Y - 1640 + (A / 52) ** 2 * 7 - 2.2 * np.cos(A / 15); rug = sum(np.exp(-((onda - c) / 2.1) ** 2) - .7 * np.exp(-((onda - c - 4.6) / 2.6) ** 2) for c in (-8.5, 1.5, 11.5)); p['t24'] = (None, ju(rug * (1 - sv(30, 46, A)) * sv(60, 100, Z) * sv(1620, 1628, Y), None, (0, 0, -2.6)), {})
    # ============ OLHOS (os outros 8: ot oa od oy oi op ob oc; iris e pupila sao conta do jogo) ============
    p = r('olhos'); cima = sv(1597.2, 1600.4, Y); ab = lambda s, w, k: (als(O + 'height1-' + s, k) + als(O + 'height2-' + s, k * 1.1) + als(O + 'height3-' + s, k)) * w[:, None]
    p['o10'] = (als(O + 'push1-in', .95) + als(O + 'push2-in', .45), als(O + 'push1-out', .8) + als(O + 'push2-out', .45), {}); p['o11'] = (ab('decr', cima, 1.15), ab('incr', cima, .68), {}); p['o12'] = (ab('decr', 1 - cima, 1.15), ab('incr', 1 - cima, .82), {})
    p['o13'] = (als(O + 'eyefold-down', 1.3) + als(O + 'eyefold-convex', 1.2), als(O + 'eyefold-up', 1.5) + als(O + 'eyefold-concave', .5), {}); p['o14'] = (em((31, 1600, 119), (25, 19, 30), (0, 0, -5.4)), em((31, 1600, 119), (25, 19, 30), (0, 0, 4.4)), dict(olho=((0, 0, -5.4), (0, 0, 4.4))))
    # ============ NARIZ (os outros 9) ============
    p = r('nariz'); p['n10'] = (al(N + 'trans-down', 1.3), al(N + 'trans-up', 1.1), {}); p['n11'] = (al(N + 'greek-decr', 1.3), al(N + 'greek-incr', 1.5), {}); p['n12'] = (al(N + 'volume-decr', .62), al(N + 'volume-incr', 1.15), {}); p['n13'] = (al(N + 'nostrils-angle-down', 1.05), al(N + 'nostrils-angle-up', 1.1), {})
    p['n14'] = (al(N + 'base-down', .85), al(N + 'base-up', .95), {}); torce = lambda k: em((0, 1566, 146), (22, 24, 34), (k, 0, 0)) + em((0, 1584, 142), (12, 11, 16), (-k * .22, 0, 0)); p['n15'] = (torce(-5), torce(5), dict(torto=1))
    # ============ BOCA (os outros 6) ============
    p = r('boca'); p['b10'] = (al(B + 'cupidsbow-decr', 2.2), al(B + 'cupidsbow-incr', 1.25), {}); p['b11'] = (al(B + 'upperlip-middle-down', 1.1), al(B + 'upperlip-middle-up', .95), {}); p['b12'] = (al(B + 'upperlip-width-decr', 1.2), al(B + 'upperlip-width-incr', .8), {})
    p['b13'] = (al(B + 'lowerlip-middle-up', .8), al(B + 'lowerlip-middle-down', 1.2), {}); p['b14'] = (al(B + 'lowerlip-width-decr', .85), al(B + 'lowerlip-width-incr', .9), {}); p['b15'] = (al(B + 'trans-backward', .75), al(B + 'trans-forward', .55), {}); p['b16'] = (al(B + 'philtrum-volume-decr', 1.0), al(B + 'philtrum-volume-incr', 1.5), {})
    bc = re('mouth/mouth-trans-up'); p['b17'] = (ju(bc, giro((0, 0, 1), -9), em=(0, 1530, 0)), ju(bc, giro((0, 0, 1), 9), em=(0, 1530, 0)), dict(torto=1)); p['b18'] = (al(U + 'mouth-compression', .5), al(U + 'mouth-parling', .55), {})
    # ============ BOCHECHAS (as outras 2: bm bv) ============
    p = r('bochechas'); p['c10'] = (als(C + 'trans-down', 1.2), als(C + 'trans-up', 1.05), {}); p['c11'] = (em((40, 1573, 119), (22, 20, 30), (-1.6, 0, -5.4)), em((40, 1573, 119), (22, 20, 30), (1.8, 0, 6.4)), {}); p['c12'] = (en((44, 1573, 112), (20, 17, 28), -3.6), en((44, 1573, 112), (31, 27, 38), 5), {})
    p['c13'] = (em((46, 1549, 104), (18, 19, 34), (3.6, 0, 2.8)), em((46, 1548, 104), (18, 19, 34), (-6, 0, -4.4)), {}); p['c14'] = (als(C + 'inner-decr', 1.9), als(C + 'inner-incr', .75), {}); p['c15'] = (em((36, 1536, 117), (18, 20, 28), (-2.6, 0, -4.2)), em((36, 1536, 117), (17, 20, 28), (2.8, 0, 5)), {})
    p['c16'] = (em((57, 1553, 72), (19, 27, 40), (-4.8, 0, 0)), em((57, 1553, 72), (18, 25, 36), (6, 0, 0)), {}); p['c17'] = (em((43, 1520, 94), (19, 19, 36), (-5, 0, -2.4)), em((43, 1519, 94), (19, 19, 36), (6, 0, 2.6)), {})
    p['c18'] = (em((45, 1530, 104), (20, 21, 36), (4, -4.6, 2)) + em((44, 1564, 112), (19, 17, 30), (-2.6, -3, -2.4)), em((45, 1565, 110), (21, 19, 34), (3.2, 5, 2.8)) + em((44, 1527, 102), (19, 19, 34), (-3.4, 3, -1.6)), {}); p['c19'] = (em((32, 1583, 122), (19, 9.5, 22), (0, 0, -3.8)), em((32, 1583, 122), (19, 9.5, 22), (.4, 0, 3.8)), {})
    def riso(P, k):  # a dobra da asa do nariz ate o lado da boca
        a, b, c = np.array([17.5, 1562.]), np.array([29., 1543.]), np.array([34., 1523.]); q = P[:, :2]; d = np.full(len(q), 1e9); la = np.zeros(len(q)); t = np.zeros(len(q))
        for i, (u, v) in enumerate(((a, b), (b, c))): w = v - u; s = np.clip(((q - u) @ w) / (w @ w), 0, 1); z = q - (u + s[:, None] * w); h = np.linalg.norm(z, axis=1); m2 = h < d; d[m2] = h[m2]; la[m2] = np.sign((z @ np.array([w[1], -w[0]]))[m2]) * -1; t[m2] = (i + s[m2]) / 2
        f = np.clip(np.sin(np.pi * np.clip(t * .82 + .12, 0, 1)), 0, 1) * sv(80, 105, P[:, 2]) * (P[:, 0] > 0); sd = d * la; return ((-np.exp(-(sd / 2.6) ** 2) * 1.9 + np.exp(-((sd - 6.5) / 5) ** 2) * 1.8) * f)[:, None] * np.array([.35, 0, 1.]) * k
    p['c20'] = (al(B + 'laugh-lines-in', -.0) + e.dois(lambda P: riso(P, -.55)), e.dois(lambda P: riso(P, 1.15)), {}); p['c21'] = (None, em((36, 1532, 116), (6.5, 8, 16), (-3, 0, -5)) + em((41, 1540, 112), (9, 9, 18), (1, 0, 1.2)), {}); p['c22'] = (em((62, 1575, 78), (16, 13, 36), (-5, 0, 0)), em((62, 1576, 78), (16, 13, 36), (6.4, 0, .8)), {})
    # ============ QUEIXO (os outros 4: ql qa qf qc) ============
    p = r('queixo'); p['q10'] = (al(Q + 'triangle', 1.0), es((0, 1496, 118), (40, 20, 36), (.30, 0, 0)) + em((21, 1489, 114), (13, 11, 24), (1, -3.2, 1.2)), {}); p['q11'] = (em((0, 1494, 122), (26, 16, 32), (0, -6, 0)), em((0, 1494, 122), (26, 16, 32), (0, 5.4, 1)), {}); p['q12'] = (en((0, 1500, 128), (21, 15, 28), -3.6), en((0, 1500, 128), (22, 16, 28), 4.6), {})
    p['q13'] = (al(Q + 'prognathism-decr', .8), al(Q + 'prognathism-incr', 1.1), {}); p['q14'] = (em((0, 1514, 131), (22, 7.5, 20), (0, 0, 2.8)), em((0, 1514, 131), (22, 7.5, 20), (0, 0, -3.8)), {}); p['q15'] = (em((0, 1511, 130), (26, 13, 26), (0, -4.6, 0)), em((0, 1509, 130), (26, 13, 26), (0, 4.6, 0)), {})
    p['q16'] = (em((23, 1497, 112), (14, 13, 28), (-3.4, 0, -2)), em((23, 1497, 112), (14, 13, 28), (4, 0, 2.4)), {}); dl = em((11, 1496, 126), (9.5, 10, 20), (.8, 0, 3.6)) - em((0, 1496, 128), (6, 11, 20), (0, 0, 1.5)); p['q17'] = (em((0, 1496, 128), (10, 12, 22), (0, 0, 4.4)) - em((14, 1496, 124), (9, 11, 20), (.5, 0, 1.6)), dl, {})
    p['q18'] = (al(G + 'double-decr', .75), al(G + 'double-incr', 1.05), {}); p['q19'] = (em((0, 1481, 92), (38, 20, 44), (0, 5, 0)), em((0, 1481, 92), (38, 20, 44), (0, -7, 0)), {}); p['q20'] = (em((0, 1499, 116), (38, 26, 56), (-8, 0, 0)), em((0, 1499, 116), (38, 26, 56), (8, 0, 0)), dict(torto=1))
    # ============ MAXILAR (o outro: qm) ============
    p = r('maxilar'); canto = lambda d, rr=(20, 24, 38): em((52, 1522, 56), rr, d); p['m10'] = (canto((0, -8, 0)), canto((0, 8, 0)), {}); p['m11'] = (canto((-5.5, 0, 0)), canto((6.5, 0, 0)), {}); p['m12'] = (canto((0, 0, 8), (18, 24, 44)), canto((0, 0, -9), (18, 24, 44)), {})
    jl = np.clip(dois(lambda P: bo((50, 1519, 60), (26, 26, 44), P)), 0, 1); p['m13'] = (pouco(li(jl, 26), 3.4), pouco(li(jl, 30, -1.3), 4), {}); p['m14'] = (al(Q + 'jaw-drop-decr', 1.5), al(Q + 'jaw-drop-incr', 1.35), {})
    fio = np.clip(dois(lambda P: bo((40, 1502, 82), (26, 26, 58), P)) + bo((0, 1489, 112), (40, 18, 34)), 0, 1) * (1 - labio); p['m15'] = (pouco(li(fio, 30), 3), em((38, 1487, 78), (22, 14, 50), (-1, 4.6, 0)) + em((0, 1481, 96), (30, 12, 40), (0, 2.6, 0)) + pouco(li(fio, 18, -1.1), 2.6), {})
    p['m17'] = (em((55, 1545, 72), (18, 30, 42), (-3.2, 0, -.6)), em((55, 1545, 72), (13, 24, 32), (4.8, 0, 1)), {}); p['m18'] = (em((43, 1507, 88), (18, 20, 34), (-4.6, 0, -1.2)), em((43, 1507, 88), (18, 20, 34), (5.4, 0, 1.4)), {})
    desce = (1 - sv(1500, 1530, Y)) * sv(12, 60, Z) * rosto * (1 - labio); vira = lambda g: ju(desce, giro((1, 0, 0), g), em=(0, 1535, 36)); p['m20'] = (vira(-6.5), vira(6.5), {}); p['m21'] = (em((35, 1498, 102), (18, 16, 30), (-1.4, 3.6, 0)), em((35, 1497, 102), (17, 15, 30), (2.6, -5, 1.6)), {}); p['m22'] = (em((0, 1506, 92), (90, 46, 96), (-6.5, 0, 0)), em((0, 1506, 92), (90, 46, 96), (6.5, 0, 0)), dict(torto=1))
    p['m23'] = (em((0, 1456, 72), (13, 16, 30), (0, 0, -1.6)), em((0, 1457, 72), (9.5, 14, 28), (0, 0, 6.5)), {}); p['m24'] = (em((34, 1481, 78), (22, 16, 40), (0, 4.6, 0)), em((34, 1481, 78), (22, 16, 40), (1.5, -5.4, 0)), {}); p['m25'] = (em((46, 1494, 36), (22, 24, 34), (-5.5, 0, 0)), em((46, 1494, 36), (22, 24, 34), (6, 0, 0)), {})
    # ============ ORELHAS (as outras 4: et ea el ey) ============
    p = r('orelhas'); so = sv(.45, .95, re('ears/l-ear-trans-up+ears/r-ear-trans-up')); lob = lambda f: f * so[:, None]; p['e10'] = (als(E + 'rot-forward', 1.15), als(E + 'rot-backward', 1.1), {}); p['e11'] = (als(E + 'scale-depth-decr', .9), als(E + 'scale-depth-incr', .95), {}); p['e12'] = (als(E + 'scale-vert-decr', .95), als(E + 'scale-vert-incr', 1.0), {})
    p['e13'] = (als(E + 'trans-backward', .8), als(E + 'trans-forward', .6), {}); p['e14'] = (als(E + 'flap-decr', .8), als(E + 'flap-incr', .8), {}); p['e15'] = (lob(em((79, 1601, 28), (20, 22, 30), (-4.6, 0, 0))), lob(em((79, 1601, 28), (20, 22, 30), (5.6, 0, 1))), {}); p['e16'] = (lob(em((74, 1562, 32), (20, 22, 28), (-3.4, 0, 0))), lob(em((74, 1562, 32), (20, 22, 28), (6.5, 0, 0))), {})
    p['e17'] = (lob(em((78, 1604, 28), (22, 18, 34), (0, -5, 0))), lob(em((78, 1604, 28), (22, 18, 34), (0, 7.5, -1))), {}); borda = np.clip(dois(lambda P: np.exp(-((np.hypot((P[:, 1] - 1584) / 21, (P[:, 2] - 28) / 14.5) - 1) / .22) ** 2) * (P[:, 0] > 62)), 0, 1) * so; p['e18'] = (borda[:, None] * e.N * -1.7, borda[:, None] * e.N * 2.4, {})
    p['e19'] = (lob(es((74, 1558, 34), (16, 13, 18), (0, .1, -.75))), lob(es((74, 1558, 34), (18, 15, 22), (0, .3, .85))), {}); concha = lob(em((68, 1580, 34), (12, 14, 12), (1, 0, 0))); p['e20'] = (concha * 4.4, concha * -5.6, {})
    # a pele do cranio em volta da orelha anda colada no cranio (se levantasse, sairia por cima do cabelo). O cranio ali e uma superficie do 3o grau; h = quanto o ponto fica para fora dela
    Q = lambda y, z: (lambda u, v: np.stack([np.ones_like(u), u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3], 1))((y - 1590) / 40, (z - 25) / 40); so = np.clip(re('ears/l-ear-trans-up+ears/r-ear-trans-up'), 0, 1); ax = np.abs(X); perto = (ax > 55) & (Y > 1545) & (Y < 1650) & (Z > -35) & (Z < 72) & (np.arange(len(ax)) < 13380); lisa = np.abs(e.N[:, 0]) > .8; q = perto & lisa & (so < .8)
    for i in range(8): c = np.linalg.lstsq(Q(Y[q], Z[q]), ax[q], rcond=None)[0]; h = ax - Q(Y, Z) @ c; q = perto & lisa & (np.abs(h) < max(1.2, 3 - i * .4))
    w = np.maximum(sv(1.0, 4.0, h), sv(1.0, 2.4, -h) * (so > .9)); w = np.where(perto, w, 1); anda = .4 + .6 * np.maximum(w, sv(.6, 1, so) * .6)
    def colada(D):
        if D is None: return None
        D = D * np.where(perto, anda, 1)[:, None]; dx = (Q(Y + D[:, 1], Z + D[:, 2]) - Q(Y, Z)) @ c * np.sign(X); return np.column_stack([np.where(perto, D[:, 0] * w + dx * (1 - w), D[:, 0]), D[:, 1:]])
    for k in list(p): p[k] = (colada(p[k][0]), colada(p[k][1]), p[k][2])
    return R

PARTES = ('rosto', 'testa', 'olhos', 'nariz', 'boca', 'bochechas', 'queixo', 'maxilar', 'orelhas')
CLO = {'sobr': 'eyebrows/eyebrow010/eyebrow010', 'cilios': 'eyelashes/eyelashes01/eyelashes01', 'dentes': 'teeth/teeth_base/teeth_base', 'lingua': 'tongue/tongue01/tongue01'}
def pronto(e, l):  # as mascaras e o globo do olho, que anda inteiro
    a, b, op = l; ms = op.get('mask'); a, b = (None if D is None else D if ms is None else D * ms[:, None] for D in (a, b))
    if 'olho' in op:
        for D, t in ((a, op['olho'][0]), (b, op['olho'][1])):
            for i, g in enumerate(e.globo): D[g] = np.array(t) * [(-1, 1)[i], 1, 1]
    return a, b, op

def gerar(so=None):
    t0 = time.time(); import gerar as g; sa = m.Pessoa(); e = Escultor(sa); A = {n: p for n, p in fo.pecas(sa).items() if n == 'pele' or n in CLO}; by = {}; d, iv = cKDTree(sa.V[:13380]).query(A['pele']['V']); assert d.max() < 1e-9
    clo = {k: mh.mhclo(mh.D + '/' + v + '.mhclo') for k, v in CLO.items()}; V0 = e.V0; R = ajustes(e); M = {}
    for nivel in ('alta', 'baixa'):  # a malha do jogo escrita como conta em cima da malha do gerador
        ref = fo.ler('corpo_%s.bin' % nivel)[0]; refN = fo.normais_bin('corpo_%s.bin' % nivel)
        for n in A:
            X = sp.identity(len(A[n]['V']), format='csr'); P = {k: A[n][k] for k in ('V', 'F', 'UV', 'FU', 'W')}
            for _ in range(fo.SUBN[n] if nivel == 'alta' or n == 'sobr' else 0): X = fo.matriz(P['F'], len(P['V'])) @ X; P['V'], P['F'], P['UV'], P['FU'], P['W'] = cc.subdividir(P['V'], P['F'], P['UV'], P['FU'], P['W'])
            nn = cc.normais(P['V'], P['F']); ix = cKDTree(np.concatenate([P['V'], nn * .0012], 1)).query(np.concatenate([ref[n], refN[n] * .0012], 1))[1]; assert np.linalg.norm(P['V'][ix] - ref[n], axis=1).max() < 2.5e-4, (n, nivel); M[nivel, n] = (X[ix], ref[n])
    rai = lambda V, g: (V[g].max(0) - V[g].min(0))[:2].mean() / 2
    for parte in PARTES:
        if so and parte not in so: continue
        D = {n: {} for n in A}; info = {}
        for k, l in R[parte].items():
            a, b, op = pronto(e, l)
            for sinal, dv in (('-', a), ('+', b)):
                if dv is None: continue
                V = V0 + dv / 1000; D['pele'][k + sinal] = (V - V0)[iv]; Vq = V.copy(); Vq[:, 2] -= sa.dz; Vq = Vq / sa.E + [0, sa.y0, 0]
                for n, c in clo.items(): P = (mh.ajustar(c, Vq) - [0, sa.y0, 0]) * sa.E; P[:, 2] += sa.dz; D[n][k + sinal] = P - A[n]['V']
                o = [[round(float(x), 6) for x in (V[q] - V0[q]).mean(0)] + [round(float(rai(V, q) - rai(V0, q)), 6)] for q in e.globo[::-1]]  # esquerdo, direito
                if np.abs(o).max() > 2e-5:
                    info[k + sinal] = dict(o=o[0])
                    if np.abs(np.array([-o[0][0]] + o[0][1:]) - o[1]).max() > 2e-5: info[k + sinal]['d'] = o[1]  # (o direito nao e o espelho)
        ids = sorted({k for d in D.values() for k in d})
        for nivel in ('alta', 'baixa'):
            malhas = []; bl = fo.Blocos()
            for n in A:
                X, rf = M[nivel, n]; lista = []
                for k, dv in sorted(D[n].items()):
                    Y = X @ dv; a = np.abs(Y).max(1); kk = float(a.max())
                    if kk < 1.2e-4: continue
                    if n in ('dentes', 'lingua'):  # (andam inteiros)
                        Z = np.concatenate([rf - [0, 1.55, .09], np.ones((len(Y), 1))], 1); af = np.linalg.lstsq(Z, Y, rcond=None)[0]; lista.append(dict(a=ids.index(k), af=[round(float(v), 6) for v in af.ravel()])); continue
                    i = np.where(a > 4e-5)[0]; q16 = kk > .0090; lista.append(dict(a=ids.index(k), n=int(len(i)), k=round(kk, 7), i=bl.poe(i.astype(np.uint16)), **{'d16' if q16 else 'd8': bl.poe(np.round(Y[i] / kk * (32767 if q16 else 127)).astype(np.int16 if q16 else np.int8))}))
                malhas.append(dict(nome=n, vertices=len(rf), formas=lista))
            nome = '%s_%s_%s' % (NOME, parte, nivel); by[nome] = bl.escreve(nome + '.bin', dict(formato='FOR1', alvos=ids, info=info, malhas=malhas)); print(nome, by[nome] // 1024, 'KB', [(q['nome'], len(q['formas'])) for q in malhas], flush=True)
    pj = os.path.join(g.SAIDA, 'pessoa.json'); j = json.load(open(pj)); j['bytes'].update(by); json.dump(j, open(pj, 'w'), separators=(',', ':')); print('feito em', round(time.time() - t0, 1), 's', sum(v for k, v in by.items() if k.endswith('alta')) // 1024, 'KB alta', sum(v for k, v in by.items() if k.endswith('baixa')) // 1024, 'KB baixa')

if __name__ == '__main__': gerar(sys.argv[1:] or None)
