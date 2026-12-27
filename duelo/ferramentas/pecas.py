"""Pecas usadas pelos dois lutadores: maos, cachos de la, pecas de torno, curvas."""
import numpy as np
from escultura import *

# tipos de material (iguais aos do shader)
PELO, LA, METAL, PANO, CORDA, OLHO, PELE, FAIXA, OSSO_, LACA, VIDRO, GUELRA = range(12)
MANOPLA, CHIFRE, SINO, MASCARA, COURO, OLHO2, CALCA, ROSTO, OMBREIRA, CALCAO, CAPA = range(12, 23)



def cachos(p, centros, normais_, raio, osso, mat, rng, k=.010):
    """Cachinhos de la: caracol = anel + miolo, virado para fora."""
    for c, n in zip(centros, normais_):
        r = raio * rng.uniform(.78, 1.22)
        R = base_y(norm(n + rng.normal(0, .25, 3)), rng.normal(0, 1, 3))
        o = osso(c) if callable(osso) else osso
        p.eli(c, (r * 1.02, r * .80, r * 1.02), o, mat, k, R=R)
        p.tor(c + R[:, 1] * r * .60, r * .62, r * .34, o, mat, .003, R=R)
        p.tor(c + R[:, 1] * r * .74 + R[:, 0] * r * .10, r * .26, r * .21, o, mat, .002, R=R)


def espalhar(Ps, lo, hi, filtro, dist, rng, n=60000):
    """Pontos espalhados na superficie de um campo, sem ficarem colados."""
    X = rng.uniform(lo, hi, (n, 3))
    e = 1e-3
    for _ in range(8):
        d = campo_pontos(Ps, X)
        G = np.stack([campo_pontos(Ps, X + np.eye(3)[a] * e) - campo_pontos(Ps, X - np.eye(3)[a] * e) for a in range(3)], 1)
        G /= np.linalg.norm(G, axis=1, keepdims=True) + 1e-9
        X = X - G * d[:, None] * .9
    ok = (np.abs(campo_pontos(Ps, X)) < .003) & filtro(X, G)
    X, G = X[ok], G[ok]
    esc = []
    for i in range(len(X)):
        if len(esc) == 0 or (np.linalg.norm(X[esc] - X[i], axis=1) > dist).all():
            esc.append(i)
    return X[esc], G[esc]


def maos(OSSOS, medidas, esc, mat, matu, dedos, raio=(.0145, .0125, .0095), unhas='casco', nome='mao'):
    p = Parte(nome, .0031, suave_osso=.007, suave_cor=.0025)
    d, t, n = (np.array(medidas['maos'][q]) for q in 'dtn')
    O = {k: np.array(v[1]) for k, v in OSSOS.items()}
    k = esc
    w = O['maoL']
    B = np.stack([n, d, t], 1)
    p.cx(w + d * .047 * k + t * .001 * k, (.0155 * k, .046 * k, .040 * k), 'maoL', mat, .014 * k, .012, R=B)
    p.cap(w - d * .03, w + d * .02 * k, .026 * k, .026 * k, 'maoL', mat, .02, chato=(.85, 1.1), frente=t)
    p.eli(w + d * .040 * k + t * .030 * k + n * .012 * k, (.014 * k, .030 * k, .018 * k), 'maoL', mat, .012, R=B)
    p.eli(w + d * .050 * k - t * .024 * k + n * .010 * k, (.012 * k, .034 * k, .015 * k), 'maoL', mat, .010, R=B)
    r1, r2, r3 = (q * k for q in raio)
    for i, (dt, L1, L2) in enumerate(dedos):
        a, b = O[f'd{i + 1}aL'], O[f'd{i + 1}bL']
        c = b + d * L2 * k
        p.cap(a - d * .012 * k, b, r1 * 1.04, r2, f'd{i + 1}aL', mat, .006)
        p.eli(a - n * .004 * k, (r1 * .95, r1 * 1.05, r1 * 1.0), 'maoL', mat, .006, R=B)
        p.cap(b, c, r2 * 1.03, r3, f'd{i + 1}bL', mat, .004)
        if unhas == 'casco':
            p.eli(c - d * .002 * k - n * .0025 * k, (r3 * 1.12, r3 * 1.55, r3 * 1.16), f'd{i + 1}bL', matu, .002, R=B)
        else:
            p.cap(c - d * .004 * k - n * .003 * k, c + d * .020 * k + n * .006 * k, r3 * .80, .0012, f'd{i + 1}bL', matu, .002)
    a, b = O['d4aL'], O['d4bL']
    dd = norm(b - a)
    c = b + dd * .034 * k
    p.cap(a - dd * .006 * k, b, r1 * 1.18, r2 * 1.08, 'd4aL', mat, .010)
    p.cap(b, c, r2 * 1.08, r3 * 1.05, 'd4bL', mat, .004)
    if unhas == 'casco':
        p.eli(c - n * .002 * k, (r3 * 1.15, r3 * 1.5, r3 * 1.15), 'd4bL', matu, .002, R=base_y(dd))
    else:
        p.cap(c - dd * .004 * k, c + dd * .018 * k, r3 * .8, .0012, 'd4bL', matu, .002)
    return p


def torno(OSSOS, perfil, eixo_o, eixo_d, frente, osso, mat, nu=36, nome='torno', ondas=None, ao=1.):
    """Peca girada: perfil = lista (distancia ao longo do eixo, raio)."""
    pf = np.array(perfil, float)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pf, axis=0), axis=1))]
    R = base_y(eixo_d, frente)
    o = np.asarray(eixo_o, float)
    nv = len(pf) - 1

    def pos(u, v):
        i = v * nv
        s = np.interp(i, np.arange(nv + 1), pf[:, 0])
        r = np.interp(i, np.arange(nv + 1), pf[:, 1])
        a = u * 2 * np.pi
        if ondas:
            r = r * ondas(u, v)
        return o + R[:, 1] * s[:, None] + R[:, 0] * (np.sin(a) * r)[:, None] + R[:, 2] * (np.cos(a) * r)[:, None]
    m = grade_uv(pos, OSSOS, osso, mat, nu, nv, nome=nome, ao=ao)
    m['uv'][:, 1] = np.interp(m['uv'][:, 1] * nv, np.arange(nv + 1), L / L[-1])
    return m


def suaviza_perfil(pts, n=3):
    p = np.array(pts, float)
    for _ in range(n):
        q = [p[0]]
        for i in range(len(p) - 1):
            q += [p[i] * .75 + p[i + 1] * .25, p[i] * .25 + p[i + 1] * .75]
        q.append(p[-1])
        p = np.array(q)
    return p


def spline(P, v):
    n = len(P) - 1
    x = np.clip(v, 0, 1) * n
    i = np.clip(x.astype(int), 0, n - 1)
    t = (x - i)[:, None]
    Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]])
    a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)


