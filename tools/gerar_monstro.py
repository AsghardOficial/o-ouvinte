#!/usr/bin/env python3
"""Esculpe o Ouvinte: corpo organico (campo de distancia -> marching cubes) amarrado aos ossos do jogo.

Saida: assets/monstro/ouvinte_<nivel>.bin  (formato OUV1, lido por J.hd no index.html)
  cabecalho JSON (ossos, contagens, dentes, garras) + posicao, normal, uv, cor (AO + tom), indices e pesos dos ossos.

O esqueleto aqui espelha EXATAMENTE os grupos de J.criarMonstro (quadril, coxa, canela, tronco, peito, pescoco,
cabeca, mandibula, ombro, ante, dedos f1/f2) na pose de amarracao (bind). Se mudar la, mude aqui.
Uso: python3 tools/gerar_monstro.py [alta|baixa]
"""
import json
import math
import os
import struct
import sys
import time

import numpy as np
from scipy import ndimage
from skimage.measure import marching_cubes

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from escultura import Escultura  # noqa: E402  (malha adaptativa: blocos, regioes finas e simplificacao)

SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'monstro')

# ------------------------------------------------------------------ esqueleto (pose de amarracao)
BRACO_ABRE = 0.42   # ombro.rotation.z = s * BRACO_ABRE na amarracao
PERNA_ABRE = 0.07   # coxa.rotation.z = s * PERNA_ABRE


def Rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float64)


def Rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], np.float64)


def Ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], np.float64)


class Osso:
    def __init__(self, nome, pai, pos, rot=None):
        self.nome, self.pai = nome, pai
        self.pos = np.array(pos, np.float64)
        self.rot = np.eye(3) if rot is None else rot
        if pai is None:
            self.R, self.T = self.rot, self.pos
        else:
            self.R = pai.R @ self.rot
            self.T = pai.T + pai.R @ self.pos

    def mundo(self, p):
        return self.T + self.R @ np.asarray(p, np.float64)

    def local(self, p):
        return self.R.T @ (np.asarray(p, np.float64) - self.T)

    def dir_mundo(self, d):
        return self.R @ np.asarray(d, np.float64)

    def dir_local(self, d):
        return self.R.T @ np.asarray(d, np.float64)


def montar_esqueleto():
    O = {}
    raiz = Osso('grupo', None, (0, 0, 0))
    corpo = Osso('corpo', raiz, (0, 0, 0))
    O['quadril'] = q = Osso('quadril', corpo, (0, 1.3, 0))
    O['tronco'] = tr = Osso('tronco', q, (0, 0, 0))
    O['peito'] = Osso('peito', tr, (0, 0, 0))
    O['pescoco'] = pc = Osso('pescoco', tr, (0, 0.95, 0.02))
    O['cabeca'] = cb = Osso('cabeca', pc, (0, 0.3, 0.13))
    O['mandibula'] = Osso('mandibula', cb, (0, -0.06, 0.06))
    for s, L in ((-1, 'E'), (1, 'D')):
        O['orelha' + L] = Osso('orelha' + L, cb, (s * 0.1, 0.075, -0.04))
        cx = O['coxa' + L] = Osso('coxa' + L, q, (s * 0.13, 0, 0), Rz(s * PERNA_ABRE))
        O['canela' + L] = Osso('canela' + L, Osso('pontaC', cx, (0, -0.68, 0)), (0, 0, 0))
        om = O['ombro' + L] = Osso('ombro' + L, tr, (s * 0.25, 0.86, 0), Rz(s * BRACO_ABRE))
        an = O['ante' + L] = Osso('ante' + L, Osso('pontaO', om, (0, -0.82, 0)), (0, 0, 0))
        pa = Osso('pontaA', an, (0, -0.86, 0))
        for k in range(4):
            f1 = O[f'f1{L}{k}'] = Osso(f'f1{L}{k}', pa, (-0.03 + k * 0.02, -0.08, 0.005), Rz((k - 1.5) * 0.09))
            O[f'f2{L}{k}'] = Osso(f'f2{L}{k}', f1, (0, -0.12, 0))
    return O


# ordem dos ossos no arquivo = ordem que o JS monta a lista
ORDEM = ['quadril', 'tronco', 'peito', 'pescoco', 'cabeca', 'mandibula', 'orelhaE', 'orelhaD',
         'coxaE', 'canelaE', 'coxaD', 'canelaD', 'ombroE', 'anteE', 'ombroD', 'anteD'] + \
        [f'f1E{k}' for k in range(4)] + [f'f2E{k}' for k in range(4)] + \
        [f'f1D{k}' for k in range(4)] + [f'f2D{k}' for k in range(4)]

O = montar_esqueleto()
IDX = {n: i for i, n in enumerate(ORDEM)}

# pontos importantes (mundo, pose de amarracao)
QUADRIL = O['quadril'].T
PESC = O['pescoco'].T
CAB = O['cabeca'].T


def pt(osso, p):
    return O[osso].mundo(p)


# ------------------------------------------------------------------ primitivas de distancia
def norma(v):
    return np.sqrt(np.einsum('...i,...i->...', v, v))


def sd_elipsoide(P, c, r, R=None):
    q = P - c
    if R is not None:
        q = q @ R  # para o espaco local (R e a rotacao local->mundo)
    q = q / r
    k0 = norma(q)
    k1 = norma(q / r)
    return k0 * (k0 - 1.0) / (k1 + 1e-9)


def sd_capsula(P, a, b, ra, rb):
    pa = P - a
    ba = b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return norma(pa - h[..., None] * ba) - (ra + (rb - ra) * h)


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


# ruido 3D periodico (valor) para a pele irregular
_R3 = np.random.default_rng(7).random((64, 64, 64)).astype(np.float32)


def ruido3(P, f):
    q = P * f
    i = np.floor(q).astype(np.int64)
    t = q - i
    t = t * t * (3 - 2 * t)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                v = _R3[(i[..., 0] + dx) % 64, (i[..., 1] + dy) % 64, (i[..., 2] + dz) % 64]
                w = (t[..., 0] if dx else 1 - t[..., 0]) * (t[..., 1] if dy else 1 - t[..., 1]) * (t[..., 2] if dz else 1 - t[..., 2])
                out = out + v * w
    return out * 2 - 1


class Grupo:
    """Partes que se fundem entre si (suave) e depois com os outros grupos."""

    def __init__(self, nome, junta=0.025):
        self.nome, self.junta, self.prims, self.subs, self.desloc = nome, junta, [], [], []
        self.lo = np.array([9.0, 9.0, 9.0])
        self.hi = -self.lo

    def _caixa(self, c, raio):
        c = np.asarray(c, np.float64)
        self.lo = np.minimum(self.lo, c - raio)
        self.hi = np.maximum(self.hi, c + raio)

    def elip(self, c, r, R=None, k=0.02):
        c = np.asarray(c, np.float64)
        r = np.asarray(r, np.float64)
        self.prims.append(lambda P, c=c, r=r, R=R: sd_elipsoide(P, c, r, R))
        self.prims[-1].k = k
        self._caixa(c, r.max())
        return self

    def cap(self, a, b, ra, rb=None, k=0.02):
        a = np.asarray(a, np.float64)
        b = np.asarray(b, np.float64)
        rb = ra if rb is None else rb
        self.prims.append(lambda P, a=a, b=b, ra=ra, rb=rb: sd_capsula(P, a, b, ra, rb))
        self.prims[-1].k = k
        self._caixa(a, max(ra, rb))
        self._caixa(b, max(ra, rb))
        return self

    def sub(self, f, k=0.01):
        self.subs.append((f, k))
        return self

    def dist(self, P):
        d = None
        for f in self.prims:
            v = f(P)
            d = v if d is None else smin(d, v, f.k)
        for f, k in self.subs:
            d = smax(d, -f(P), k)
        for f in self.desloc:
            d = d - f(P)
        return d


E = Escultura('ouvinte')
GRUPOS = E.grupos
SUBS_GLOBAIS = E.subs
OSSOS_DO_GRUPO = {}   # nome do grupo -> ossos que podem pesar
PROJ = {}             # nome do grupo -> projecao de uv


def grupo(nome, ossos, proj, junta=0.025):
    g = E.grupo(nome, 0, ossos, proj, junta)
    OSSOS_DO_GRUPO[nome] = ossos
    PROJ[nome] = proj
    return g


def cilindrica(a, b, r_ref, frente=(0, 0, 1)):
    a = np.asarray(a, np.float64)
    b = np.asarray(b, np.float64)
    eixo = (b - a) / np.linalg.norm(b - a)
    f = np.asarray(frente, np.float64)
    f = f - eixo * (f @ eixo)
    if np.linalg.norm(f) < 1e-6:
        f = np.array([1.0, 0, 0]) - eixo * eixo[0]
    f /= np.linalg.norm(f)
    g = np.cross(eixo, f)
    return ('cil', a, eixo, f, g, r_ref)


def plana(o, e1, e2):
    return ('plana', np.asarray(o, np.float64), np.asarray(e1, np.float64), np.asarray(e2, np.float64))


# ------------------------------------------------------------------ o corpo
def esculpir():
    # ---- pelve
    g = grupo('pelve', ['quadril', 'peito', 'coxaE', 'coxaD'], cilindrica(QUADRIL - (0, 0.3, 0), QUADRIL + (0, 0.3, 0), 0.15, (0, 0, -1)), 0.04)
    g.elip(QUADRIL + (0, 0.0, -0.005), (0.15, 0.11, 0.1), k=0.03)
    for s in (-1, 1):
        g.elip(QUADRIL + (s * 0.125, 0.07, 0.03), (0.045, 0.035, 0.055), k=0.025)   # crista iliaca saltada
        g.elip(QUADRIL + (s * 0.07, -0.02, -0.06), (0.07, 0.07, 0.05), k=0.03)      # nadega murcha
    # ---- tronco: caixa toracica funda, cintura fina, costelas, espinha, omoplatas, claviculas
    t0 = QUADRIL
    g = grupo('tronco', ['peito', 'quadril', 'pescoco', 'ombroE', 'ombroD'], cilindrica(t0, t0 + (0, 1, 0), 0.19, (0, 0, -1)), 0.035)
    g.cap(t0 + (0, 0.05, -0.01), t0 + (0, 0.42, -0.02), 0.085, 0.075, k=0.05)        # cintura (barriga funda)
    g.elip(t0 + (0, 0.66, 0.0), (0.205, 0.27, 0.15), k=0.06)                        # caixa toracica
    g.elip(t0 + (0, 0.84, -0.01), (0.24, 0.085, 0.105), k=0.05)                     # ombros
    g.elip(t0 + (0, 0.5, 0.06), (0.13, 0.09, 0.07), k=0.05)                         # boca do estomago
    for s in (-1, 1):
        g.elip(t0 + (s * 0.115, 0.69, -0.115), (0.075, 0.105, 0.03), Rz(s * 0.25), k=0.03)  # omoplatas
        g.cap(t0 + (s * 0.02, 0.85, 0.11), t0 + (s * 0.21, 0.88, 0.02), 0.016, 0.02, k=0.02)  # claviculas
        g.elip(t0 + (s * 0.12, 0.74, 0.1), (0.085, 0.06, 0.03), k=0.04)             # peitoral murcho
    esp = []
    for i in range(16):  # espinha saltada: crista continua com as vertebras marcando por baixo da pele
        y = 0.08 + i * 0.054
        z = -0.1 - math.sin(i / 15 * math.pi) * 0.035 + (0.018 if y > 0.7 else 0)
        esp.append(t0 + (0, y, z))
        g.elip(t0 + (0, y, z), (0.019, 0.017, 0.013), k=0.03)
    for a_, b_ in zip(esp[:-1], esp[1:]):
        g.cap(a_ + (0, 0, 0.004), b_ + (0, 0, 0.004), 0.011, 0.011, k=0.03)

    def costelas(P):
        q = P - (t0 + (0, 0.66, 0.0))
        ang = np.arctan2(q[..., 0], q[..., 2])  # 0 = frente
        lado = np.abs(np.sin(ang))
        yy = q[..., 1] + np.abs(q[..., 0]) * 0.35  # as costelas descem para a frente
        onda = np.sin(yy / 0.052 * 2 * math.pi)
        mascara = np.clip(1 - np.abs(q[..., 1] + 0.02) / 0.24, 0, 1) * np.clip(lado * 1.6 - 0.15, 0, 1)
        return np.maximum(onda, -0.4) * 0.006 * mascara

    g.desloc.append(costelas)
    # ---- pescoco comprido com tendoes
    cab_base = pt('cabeca', (0, -0.1, -0.02))
    g = grupo('pescoco', ['peito', 'pescoco', 'cabeca'], cilindrica(PESC - (0, 0.08, 0), cab_base, 0.05, (0, 0, -1)), 0.03)
    g.cap(PESC + (0, -0.06, 0.0), cab_base, 0.06, 0.048, k=0.03)
    for s in (-1, 1):
        g.cap(pt('cabeca', (s * 0.06, -0.04, -0.01)), PESC + (s * 0.025, -0.08, 0.09), 0.013, 0.015, k=0.02)  # esternocleidomastoideo
    g.elip(PESC + (0, 0.14, 0.085), (0.02, 0.026, 0.02), k=0.02)  # gogo
    # ---- cabeca sem olhos: cranio comprido, orbitas fundas, focinho, boca rasgada
    C = lambda p: pt('cabeca', p)
    g = grupo('cabeca', ['cabeca', 'pescoco', 'mandibula', 'orelhaE', 'orelhaD'], cilindrica(C((0, -0.2, 0)), C((0, 0.3, 0)), 0.12, (0, 0, -1)), 0.02)
    g.elip(C((0, 0.07, -0.025)), (0.115, 0.165, 0.15), k=0.04)          # cranio
    g.elip(C((0, 0.13, -0.08)), (0.09, 0.11, 0.12), Rx(0.5), k=0.05)     # nuca alongada para tras
    g.elip(C((0, -0.01, 0.06)), (0.098, 0.12, 0.12), k=0.04)           # rosto
    g.elip(C((0, 0.065, 0.125)), (0.1, 0.03, 0.04), k=0.03)             # arcada da testa
    for s in (-1, 1):
        g.elip(C((s * 0.078, 0.0, 0.09)), (0.032, 0.024, 0.05), k=0.02)  # macas do rosto
    g.elip(C((0, -0.065, 0.125)), (0.072, 0.045, 0.07), k=0.035)        # focinho
    g.elip(C((0, -0.088, 0.142)), (0.066, 0.012, 0.045), k=0.015)       # labio de cima repuxado
    g.elip(C((0, 0.0, 0.175)), (0.018, 0.04, 0.02), k=0.02)             # ponte do nariz
    for s in (-1, 1):  # orbitas vazias (pele esticada por cima)
        g.sub(lambda P, s=s: sd_elipsoide(P, C((s * 0.048, 0.028, 0.16)), np.array([0.033, 0.023, 0.045])), 0.018)
        g.sub(lambda P, s=s: sd_elipsoide(P, C((s * 0.013, -0.022, 0.18)), np.array([0.006, 0.016, 0.02]), Rz(s * 0.3)), 0.006)  # narinas

    def rugas_cabeca(P):
        q = P - CAB
        return np.sin(q[..., 1] * 260 + ruido3(P, 30) * 2) * 0.0012 * np.clip((q[..., 2] - 0.06) * 12, 0, 1)

    g.desloc.append(rugas_cabeca)
    # ---- mandibula
    Mj = lambda p: pt('mandibula', p)
    g = grupo('mandibula', ['mandibula', 'cabeca'], cilindrica(Mj((0, -0.07, -0.1)), Mj((0, -0.07, 0.15)), 0.06, (0, -1, 0)), 0.02)
    g.elip(Mj((0, -0.068, 0.045)), (0.068, 0.028, 0.085), k=0.03)
    g.elip(Mj((0, -0.075, 0.105)), (0.034, 0.026, 0.032), k=0.02)   # queixo
    g.elip(Mj((0, -0.052, 0.085)), (0.062, 0.012, 0.045), k=0.012)  # labio de baixo
    for s in (-1, 1):
        g.elip(Mj((s * 0.072, -0.03, -0.035)), (0.024, 0.045, 0.04), k=0.025)  # angulo da mandibula
    # boca aberta e garganta (corta cabeca e mandibula)
    SUBS_GLOBAIS.append((lambda P: sd_elipsoide(P, C((0, -0.1, 0.12)), np.array([0.058, 0.017, 0.075])), 0.012))
    SUBS_GLOBAIS.append((lambda P: sd_elipsoide(P, C((0, -0.085, 0.03)), np.array([0.042, 0.032, 0.07])), 0.015))
    # ---- orelhas: membranas enormes e rasgadas, em concha virada para a frente (ele ouve tudo)
    for s, L in ((-1, 'E'), (1, 'D')):
        base = O['orelha' + L].T
        e1 = np.array([s * 0.62, 0.72, -0.31])
        e1 /= np.linalg.norm(e1)                                 # comprimento (sobe e abre)
        n_ = np.array([s * 0.25, -0.05, 1.0])
        n_ -= e1 * (n_ @ e1)
        n_ /= np.linalg.norm(n_)                                 # para onde a concha abre (frente)
        e2 = np.cross(n_, e1)
        Rm = np.stack([e2, e1, n_], 1)                           # local -> mundo
        centro = base + e1 * 0.13 - n_ * 0.035
        g = grupo('orelha' + L, ['orelha' + L, 'cabeca'], plana(base, e2, e1), 0.018)

        def concha(P, centro=centro, Rm=Rm, n_=n_):
            d = sd_elipsoide(P, centro, np.array([0.085, 0.165, 0.06]), Rm)
            casca = np.abs(d) - 0.0035
            meia = ((P - centro) @ n_) - 0.012                   # so a metade de tras: a concha abre para a frente
            return np.maximum(casca, meia)

        g.prims.append(concha)
        g.prims[-1].k = 0.0
        g._caixa(centro, 0.17)
        g.cap(base - e1 * 0.01, base + e1 * 0.06 - n_ * 0.03, 0.026, 0.012, k=0.02)  # haste carnuda
        def na_casca(u, v):  # ponto na face de fora (de tras) da concha
            z = -0.06 * math.sqrt(max(0.0, 1 - (u / 0.085) ** 2 - (v / 0.165) ** 2)) - 0.002
            return centro + e2 * u + e1 * v + n_ * z

        for j, ang in enumerate((-0.6, -0.2, 0.2, 0.6)):  # nervuras da cartilagem, coladas na concha
            rt = 1 / math.sqrt((math.cos(ang) / 0.165) ** 2 + (math.sin(ang) / 0.085) ** 2) * 0.86
            u0, v0, u1, v1 = 0.0, -0.12, rt * math.sin(ang), rt * math.cos(ang)
            pts = [na_casca(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t) for t in np.linspace(0, 1, 7)]
            for q, (pa, pb) in enumerate(zip(pts[:-1], pts[1:])):
                g.cap(pa, pb, 0.0062 - q * 0.0005, 0.0057 - q * 0.0005, k=0.006)
        rr = np.random.default_rng(11 + s)
        for _ in range(5):  # rasgos na borda
            a = rr.uniform(-1.3, 1.3)
            borda = centro + (e1 * math.cos(a) * 0.16 + e2 * math.sin(a) * 0.08) * rr.uniform(0.92, 1.05)
            g.sub(lambda P, c=borda, r=rr.uniform(0.012, 0.022): norma(P - c) - r, 0.004)
    # ---- bracos compridos e secos
    for s, L in ((-1, 'E'), (1, 'D')):
        om, an = O['ombro' + L], O['ante' + L]
        S_, E_, W_ = om.T, an.T, an.mundo((0, -0.86, 0))
        g = grupo('braco' + L, ['ombro' + L, 'peito', 'ante' + L], cilindrica(S_, E_, 0.045, (0, 0, 1)), 0.03)
        g.elip(om.mundo((0, -0.02, 0)), (0.065, 0.09, 0.07), om.R, k=0.04)          # deltoide
        g.cap(om.mundo((0, -0.05, 0)), E_, 0.046, 0.032, k=0.03)
        g.elip(om.mundo((0, -0.3, 0.018)), (0.035, 0.12, 0.033), om.R, k=0.03)      # biceps seco
        g.elip(om.mundo((0, -0.8, -0.03)), (0.03, 0.04, 0.03), om.R, k=0.02)        # cotovelo ossudo
        g = grupo('antebraco' + L, ['ante' + L, 'ombro' + L], cilindrica(E_, W_, 0.03, (0, 0, 1)), 0.03)
        g.cap(E_, W_, 0.034, 0.022, k=0.02)
        g.cap(an.mundo((0.012, -0.05, -0.012)), an.mundo((0.008, -0.8, -0.008)), 0.014, 0.011, k=0.025)  # ulna
        g.elip(an.mundo((0, -0.2, 0.01)), (0.03, 0.12, 0.028), an.R, k=0.03)
        g.elip(an.mundo((0.0, -0.85, 0)), (0.03, 0.02, 0.02), an.R, k=0.02)        # pulso
        # mao: palma estreita, nos dos dedos, dedos com duas falanges
        g = grupo('mao' + L, ['ante' + L] + [f'f1{L}{k}' for k in range(4)], cilindrica(an.mundo((0, -0.84, 0)), an.mundo((0, -1.0, 0)), 0.035, (0, 0, 1)), 0.015)
        g.elip(an.mundo((0, -0.91, 0.0)), (0.047, 0.065, 0.019), an.R, k=0.02)
        g.cap(an.mundo((0.035, -0.88, 0.01)), an.mundo((0.05, -0.93, 0.03)), 0.012, 0.009, k=0.012)  # polegar curto
        for k in range(4):
            f1, f2 = O[f'f1{L}{k}'], O[f'f2{L}{k}']
            gd = grupo(f'dedo{L}{k}', [f'f1{L}{k}', f'f2{L}{k}', 'ante' + L], cilindrica(f1.T, f2.mundo((0, -0.11, 0)), 0.009, (0, 0, 1)), 0.01)
            gd.cap(f1.mundo((0, 0.03, 0)), f1.mundo((0, -0.12, 0)), 0.0105, 0.009, k=0.008)
            gd.elip(f1.mundo((0, 0.0, 0)), (0.012, 0.012, 0.012), k=0.008)          # no do dedo
            gd.elip(f1.mundo((0, -0.12, -0.002)), (0.0105, 0.012, 0.0105), k=0.006)  # junta do meio
            gd.cap(f2.mundo((0, 0, 0)), f2.mundo((0, -0.1, 0.002)), 0.0088, 0.006, k=0.006)
    # ---- pernas: coxa seca, joelho saltado, canela fina, pe comprido de tres dedos
    for s, L in ((-1, 'E'), (1, 'D')):
        cx, cn = O['coxa' + L], O['canela' + L]
        H_, K_, A_ = cx.T, cn.T, cn.mundo((0, -0.66, 0))
        g = grupo('coxa' + L, ['coxa' + L, 'quadril', 'canela' + L], cilindrica(H_, K_, 0.065, (0, 0, -1)), 0.035)
        g.cap(cx.mundo((0, 0.02, 0)), K_, 0.075, 0.05, k=0.03)
        g.elip(cx.mundo((0, -0.25, 0.02)), (0.055, 0.17, 0.05), cx.R, k=0.04)    # musculo murcho
        g.elip(cx.mundo((0, -0.66, 0.035)), (0.04, 0.045, 0.03), cx.R, k=0.02)   # patela
        g = grupo('canela' + L, ['canela' + L, 'coxa' + L], cilindrica(K_, A_, 0.04, (0, 0, -1)), 0.03)
        g.cap(K_, A_, 0.048, 0.03, k=0.02)
        g.cap(cn.mundo((0, -0.04, 0.03)), cn.mundo((0, -0.6, 0.022)), 0.014, 0.01, k=0.02)  # tibia
        g.elip(cn.mundo((0, -0.2, -0.025)), (0.035, 0.12, 0.03), cn.R, k=0.03)    # panturrilha seca
        g.elip(cn.mundo((0, -0.0, 0.0)), (0.05, 0.05, 0.045), cn.R, k=0.03)       # joelho
        for sx in (-1, 1):
            g.elip(cn.mundo((sx * 0.025, -0.65, 0)), (0.014, 0.016, 0.014), k=0.012)  # tornozelo
        # pe (mesma medida do pe antigo): calcanhar, peito do pe e 3 dedos compridos
        g.cap(cn.mundo((0, -0.68, -0.035)), cn.mundo((0, -0.69, 0.16)), 0.034, 0.036, k=0.03)
        g.elip(cn.mundo((0, -0.665, 0.07)), (0.045, 0.03, 0.09), cn.R, k=0.03)
        for k in (-1, 0, 1):
            g.cap(cn.mundo((k * 0.028, -0.695, 0.15)), cn.mundo((k * 0.032, -0.71, 0.27)), 0.017, 0.012, k=0.012)
            g.elip(cn.mundo((k * 0.03, -0.703, 0.205)), (0.016, 0.014, 0.016), k=0.008)


esculpir()


# ------------------------------------------------------------------ detalhes: veias saltadas, tendoes e rugas
def ss01(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def veias(osso, f, alt, larg=0.08, estica=0.3, sem=0.0, cobre=0.5, mascara=None):
    """Cordoes saltados onde um ruido 3D cruza o zero; esticado ao longo do osso (as veias correm pelo membro)
    e aparecendo so em parte da pele (cobre = fracao coberta)."""
    o = O[osso]
    esc = np.array([f, f * estica, f])

    def d(P):
        q = (P - o.T) @ o.R
        n = ruido3(q * esc + sem, 1.0)
        r = np.clip(1 - np.abs(n) / larg, 0, 1) ** 2
        m = ss01(ruido3(q * (f * 0.3) + sem + 17.3, 1.0) * 2.5 + (cobre - 0.5) * 5)
        v = r * m * alt
        return v * mascara(q) if mascara is not None else v
    return d


def rugas(osso, centro, eixo, passo, alt, raio, lado=None):
    """Vincos em faixas (cotovelo, joelho, nos dos dedos, pescoco, barriga). lado: (eixo, sinal) so de um lado."""
    o = O[osso]
    c = np.asarray(centro, np.float64)

    def d(P):
        q = (P - o.T) @ o.R - c
        t = q[..., eixo]
        onda = np.sin(t / passo * 2 * math.pi + ruido3(P, 40) * 1.5)
        v = -np.clip(onda, -1, 0.35) * alt * np.exp(-(norma(q) / raio) ** 2)
        if lado is not None:
            v = v * ss01(q[..., lado[0]] * lado[1] / (raio * 0.25) + 0.3)
        return v
    return d


def detalhes():
    G = {g.nome: g for g in GRUPOS}
    for L in 'ED':
        G['braco' + L].desloc.append(veias('ombro' + L, 26, 0.0016, estica=0.25, sem=1.1 + (L == 'D') * 9))
        G['antebraco' + L].desloc.append(veias('ante' + L, 30, 0.0019, estica=0.2, sem=2.3 + (L == 'D') * 9, cobre=0.6))
        G['mao' + L].desloc.append(veias('ante' + L, 46, 0.0012, estica=0.4, sem=3.7 + (L == 'D') * 9, cobre=0.6,
                                         mascara=lambda q: ss01(q[..., 2] / 0.01 + 0.5)))
        an = O['ante' + L]
        for k in range(4):  # tendoes no dorso da mao, do pulso ate cada no
            x0, x1 = -0.012 + k * 0.008, -0.03 + k * 0.02
            G['mao' + L].cap(an.mundo((x0, -0.862, 0.012)), an.mundo((x1, -0.952, 0.015)), 0.0034, 0.0029, k=0.008)
        G['antebraco' + L].desloc.append(rugas('ante' + L, (0, -0.01, -0.03), 1, 0.007, 0.0013, 0.045))   # cotovelo
        G['coxa' + L].desloc.append(veias('coxa' + L, 22, 0.0013, estica=0.25, sem=4.9 + (L == 'D') * 9, cobre=0.4))
        G['canela' + L].desloc.append(veias('canela' + L, 26, 0.0015, estica=0.22, sem=6.1 + (L == 'D') * 9, cobre=0.45))
        G['canela' + L].desloc.append(rugas('canela' + L, (0, 0.0, 0.04), 1, 0.008, 0.0013, 0.05))     # joelho
        for k in range(4):  # nos dos dedos enrugados
            G[f'dedo{L}{k}'].desloc.append(rugas(f'f2{L}{k}', (0, 0.0, 0.006), 1, 0.0032, 0.00055, 0.012))
            G[f'dedo{L}{k}'].desloc.append(rugas(f'f1{L}{k}', (0, 0.0, 0.007), 1, 0.0035, 0.0006, 0.013))
    G['pescoco'].desloc.append(veias('pescoco', 28, 0.0019, estica=0.3, sem=7.7, cobre=0.55))
    G['pescoco'].desloc.append(rugas('pescoco', (0, 0.12, 0.05), 1, 0.013, 0.0011, 0.07))
    G['cabeca'].desloc.append(veias('cabeca', 34, 0.0013, estica=0.9, sem=8.3, cobre=0.4,
                                    mascara=lambda q: ss01((np.abs(q[..., 0]) - 0.06) / 0.03) * ss01((q[..., 1] + 0.02) / 0.04)))
    G['tronco'].desloc.append(veias('tronco', 20, 0.0011, estica=0.6, sem=9.1, cobre=0.32))
    G['tronco'].desloc.append(rugas('tronco', (0, 0.3, 0.07), 1, 0.026, 0.0016, 0.12, lado=(2, 1)))  # barriga murcha


detalhes()
GRUPO_IDX = {g.nome: i for i, g in enumerate(GRUPOS)}


# pele irregular (bem leve)
E.textura.append(lambda P: ruido3(P, 38) * 0.0011 + ruido3(P, 110) * 0.00035)


def campo(P, grupos=None, rotulo=False):
    """Distancia ate a pele. Com rotulo=True devolve tambem o grupo mais perto de cada ponto."""
    return E.campo(P, grupos, rotulo)


# ------------------------------------------------------------------ volumes (resolucoes diferentes)
def caixa_de(nomes, folga):
    lo = np.min([g.lo for g in GRUPOS if g.nome in nomes], 0) - folga
    hi = np.max([g.hi for g in GRUPOS if g.nome in nomes], 0) + folga
    return lo, hi


def grupos_perto(lo, hi, folga=0.08):
    return [g for g in GRUPOS if np.all(g.hi > lo - folga) and np.all(g.lo < hi + folga)]


def avaliar_grade(lo, hi, h, gs):
    """Grade densa com avaliacao em duas etapas (grossa e fina so perto da pele)."""
    n = np.ceil((hi - lo) / h).astype(int) + 1
    H = h * 4
    nc = np.ceil((n - 1) / 4).astype(int) + 1
    ax = [lo[i] + np.arange(nc[i]) * H for i in range(3)]
    Gc = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    Dc = np.concatenate([campo(Gc[i:i + 400000], gs) for i in range(0, len(Gc), 400000)]).reshape(nc)
    est = ndimage.zoom(Dc, 4, order=1, mode='nearest', grid_mode=False)
    # zoom com grid_mode False mapeia as pontas: refaz no tamanho exato
    est = ndimage.zoom(Dc, [(n[i] - 1) / (nc[i] - 1) * (1 + 1e-9) for i in range(3)], order=1)[:n[0], :n[1], :n[2]]
    if est.shape != tuple(n):
        pad = [(0, n[i] - est.shape[i]) for i in range(3)]
        est = np.pad(est, pad, mode='edge')
    perto = np.abs(est) < H * 1.6 + 0.004
    idx = np.argwhere(perto)
    P = lo + idx * h
    D = est.astype(np.float32).copy()
    vals = np.concatenate([campo(P[i:i + 400000], gs) for i in range(0, len(P), 400000)]) if len(P) else np.zeros(0)
    D[perto] = vals
    return D, n


def extrair(lo, hi, h, gs):
    D, n = avaliar_grade(lo, hi, h, gs)
    v, f, _, _ = marching_cubes(D, level=0.0, spacing=(h, h, h), allow_degenerate=False)
    v = v + lo
    return v.astype(np.float64), f.astype(np.int64)


def dentro(P, lo, hi):
    return np.all((P >= lo) & (P <= hi), axis=-1)


ARESTA = {'dedo': (0.0012, 0.003), 'mao': (0.0014, 0.0045), 'cabeca': (0.0014, 0.004), 'mandibula': (0.0014, 0.004),
          'orelha': (0.0018, 0.006), 'pescoco': (0.002, 0.008), 'braco': (0.0024, 0.01), 'antebraco': (0.0022, 0.009),
          'canela': (0.0022, 0.009), 'coxa': (0.0026, 0.012), 'tronco': (0.0026, 0.012), 'pelve': (0.003, 0.012)}
NIVEIS = {  # h do corpo, h das partes finas, multiplicador das arestas, limiar de curvatura
    'baixa': (0.0085, 0.0032, 2.4, 0.36),
    'alta': (0.0042, 0.0016, 1.0, 0.22),
    'ultra': (0.003, 0.00115, 0.6, 0.15),
}


def fazer_alvo(k):
    base = [ARESTA[next(p for p in sorted(ARESTA, key=len, reverse=True) if g.nome.startswith(p))] for g in GRUPOS]
    lo = np.array([b[0] for b in base]) * k
    hi = np.array([b[1] for b in base]) * k
    return lambda V, N, LAB: (lo[LAB], hi[LAB])


def finos_monstro(h):
    out = []
    lo_c, hi_c = caixa_de(['cabeca', 'mandibula', 'orelhaE', 'orelhaD'], 0.02)
    out.append(dict(nome='cabeca', h=h * 1.1, T=np.zeros(3), R=np.eye(3), lo=lo_c, hi=hi_c, eixo=1, valor=PESC[1] + 0.17, sentido=1))
    for L in 'ED':
        an, cn = O['ante' + L], O['canela' + L]
        lo, hi = caixa_de(['mao' + L] + [f'dedo{L}{k}' for k in range(4)], 0.025)
        cantos = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])])
        q = (cantos - an.T) @ an.R
        out.append(dict(nome='mao' + L, h=h, T=an.T, R=an.R, lo=q.min(0), hi=q.max(0), eixo=1, valor=-0.83, sentido=-1))
        out.append(dict(nome='pe' + L, h=h * 1.2, T=cn.T, R=cn.R, lo=(-0.1, -0.78, -0.11), hi=(0.1, -0.56, 0.32), eixo=1, valor=-0.6, sentido=-1))
    return out


def gerar(nivel):
    t0 = time.time()
    hb, hf, k, lim = NIVEIS[nivel]
    E.alvo = fazer_alvo(k)
    E.limiar = lim
    V, F = E.malha(hb, finos_monstro(hf), log='monstro/')
    N = E.normais(V)
    _, LAB = E.lotes(V, rotulo=True)
    print(f'  normais e rotulos ({time.time() - t0:.0f}s)', flush=True)
    # oclusao de ambiente pelo campo (vincos, axilas, boca e costelas ficam escuros)
    AO = E.oclusao(V, N, passos=(0.006, 0.014, 0.026, 0.045, 0.075), forca=0.55)
    print(f'  oclusao ({time.time() - t0:.0f}s)', flush=True)
    # pesos dos ossos: distancia ate o segmento de cada osso permitido no grupo
    seg = segmentos()
    nb = len(ORDEM)
    W = np.zeros((len(V), nb))
    for gi, g in enumerate(GRUPOS):
        m = LAB == gi
        if not m.any():
            continue
        P = V[m]
        for nomeO in OSSOS_DO_GRUPO[g.nome]:
            a, b, alcance = seg[nomeO]
            ab = b - a
            hh = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
            d = norma(P - a - hh[:, None] * ab)
            W[np.where(m)[0], IDX[nomeO]] = 1.0 / (d / alcance + 0.05) ** 5
    # boca: a parte de baixo dos labios e o queixo vao com a mandibula
    mj = O['mandibula']
    q = (V - mj.T) @ mj.R
    cab_m = (LAB == GRUPO_IDX['cabeca'])
    labio_baixo = cab_m & (q[:, 1] < -0.06) & (q[:, 2] > -0.02)
    W[labio_baixo, IDX['mandibula']] += W[labio_baixo].sum(1) * 2
    W = W / (W.sum(1, keepdims=True) + 1e-12)
    ordem = np.argsort(-W, 1)[:, :4]
    top = np.take_along_axis(W, ordem, 1)
    top[top < 0.02] = 0
    top /= top.sum(1, keepdims=True) + 1e-12
    SKI = ordem.astype(np.uint8)
    SKW = np.round(top * 255).astype(np.int32)
    SKW[:, 0] += 255 - SKW.sum(1)  # soma exata 255
    SKW = SKW.clip(0, 255).astype(np.uint8)
    # cor por vertice: AO x tom de cada regiao
    tom = np.ones((len(V), 3))
    C = O['cabeca']
    qb = (V - C.T) @ C.R
    boca = np.exp(-(((qb[:, 0]) / 0.07) ** 2 + ((qb[:, 1] + 0.095) / 0.035) ** 2 + ((qb[:, 2] - 0.12) / 0.09) ** 2))
    tom = tom * (1 - boca[:, None] * np.array([0.35, 0.68, 0.66]))
    orb = sum(np.exp(-(((qb[:, 0] - s * 0.048) / 0.04) ** 2 + ((qb[:, 1] - 0.028) / 0.03) ** 2 + ((qb[:, 2] - 0.15) / 0.05) ** 2)) for s in (-1, 1))
    tom = tom * (1 - orb[:, None] * np.array([0.35, 0.4, 0.3]))
    for L in 'ED':
        for k in range(4):
            f2 = O[f'f2{L}{k}']
            d = norma(V - f2.mundo((0, -0.09, 0)))
            tom = tom * (1 - (np.exp(-(d / 0.05) ** 2) * 0.5)[:, None] * np.array([0.6, 0.75, 0.65]))
        cn = O['canela' + L]
        d = norma(V - cn.mundo((0, -0.7, 0.24)))
        tom = tom * (1 - (np.exp(-(d / 0.07) ** 2) * 0.5)[:, None] * np.array([0.6, 0.75, 0.65]))
        for p in (O['ante' + L].T, O['canela' + L].T):  # cotovelos e joelhos avermelhados
            d = norma(V - p)
            tom = tom * (1 - (np.exp(-(d / 0.06) ** 2) * 0.25)[:, None] * np.array([0.0, 0.5, 0.45]))
        orl = LAB == GRUPO_IDX['orelha' + L]
        tom[orl] *= np.array([1.0, 0.8, 0.78])
    COR = np.clip(tom * AO[:, None], 0, 1)
    COR8 = np.round(COR * 255).astype(np.uint8)
    # uv por triangulo (cada regiao tem sua projecao; costuras duplicam vertices)
    Vn, Nn, UV, COR8n, SKIn, SKWn, Fn = uvs(V, N, F, LAB, COR8, SKI, SKW)
    print(f'  {len(Vn)} vertices finais, {len(Fn)} triangulos ({time.time() - t0:.0f}s)', flush=True)
    extras = dentes_e_garras()
    escrever(nivel, Vn, Nn, UV, COR8n, SKIn, SKWn, Fn, extras)


def segmentos():
    """[osso] -> (ponta a, ponta b, alcance) no mundo (pose de amarracao)."""
    s = {}
    s['quadril'] = (QUADRIL + (0, -0.08, 0), QUADRIL + (0, 0.12, 0), 0.12)
    s['tronco'] = (QUADRIL, QUADRIL + (0, 0.1, 0), 1.0)
    s['peito'] = (QUADRIL + (0, 0.3, 0), QUADRIL + (0, 0.86, 0), 0.18)
    s['pescoco'] = (PESC + (0, -0.02, 0), O['cabeca'].mundo((0, -0.08, -0.03)), 0.05)
    s['cabeca'] = (O['cabeca'].mundo((0, -0.05, 0.0)), O['cabeca'].mundo((0, 0.2, -0.03)), 0.1)
    s['mandibula'] = (O['mandibula'].mundo((0, -0.06, 0.0)), O['mandibula'].mundo((0, -0.07, 0.11)), 0.05)
    for L, sg in (('E', -1), ('D', 1)):
        b = O['orelha' + L].T
        s['orelha' + L] = (b + (sg * 0.03, 0.035, -0.015), b + (sg * 0.1, 0.17, -0.06), 0.04)
        s['coxa' + L] = (O['coxa' + L].T, O['canela' + L].T, 0.07)
        s['canela' + L] = (O['canela' + L].T, O['canela' + L].mundo((0, -0.7, 0.12)), 0.05)
        s['ombro' + L] = (O['ombro' + L].T, O['ante' + L].T, 0.05)
        s['ante' + L] = (O['ante' + L].T, O['ante' + L].mundo((0, -0.9, 0)), 0.035)
        for k in range(4):
            f1, f2 = O[f'f1{L}{k}'], O[f'f2{L}{k}']
            s[f'f1{L}{k}'] = (f1.T, f2.T, 0.011)
            s[f'f2{L}{k}'] = (f2.T, f2.mundo((0, -0.1, 0)), 0.009)
    return s


TILE = 0.42  # metros por repeticao da textura de pele


def uvs(V, N, F, LAB, COR8, SKI, SKW):
    T = len(F)
    # rotulo do triangulo = rotulo mais comum dos 3 cantos (ou o primeiro)
    l3 = LAB[F]
    lt = np.where(l3[:, 1] == l3[:, 2], l3[:, 1], l3[:, 0])
    cant = F.reshape(-1)
    lc = np.repeat(lt, 3)
    P = V[cant]
    U = np.zeros((len(cant), 2))
    for gi, g in enumerate(GRUPOS):
        m = lc == gi
        if not m.any():
            continue
        pj = PROJ[g.nome]
        Q = P[m]
        if pj[0] == 'cil':
            _, a, eixo, f, gg, r = pj
            d = Q - a
            ang = np.arctan2(d @ gg, d @ f)
            U[m, 0] = ang * r / TILE
            U[m, 1] = (d @ eixo) / TILE
        else:
            _, o, e1, e2 = pj
            U[m, 0] = ((Q - o) @ e1) / TILE
            U[m, 1] = ((Q - o) @ e2) / TILE
        U[m, 0] += gi * 0.37  # cada regiao comeca num pedaco diferente da textura
        U[m, 1] += gi * 0.61
    # costura do cilindro: triangulos que cruzam o angulo +-pi
    U3 = U.reshape(-1, 3, 2)
    for gi, g in enumerate(GRUPOS):
        pj = PROJ[g.nome]
        if pj[0] != 'cil':
            continue
        volta = 2 * math.pi * pj[5] / TILE
        m = lt == gi
        u = U3[m, :, 0]
        cruz = (u.max(1) - u.min(1)) > volta * 0.5
        uu = u[cruz]
        uu = np.where(uu < uu.mean(1, keepdims=True), uu + volta, uu)
        u[cruz] = uu
        U3[m, :, 0] = u
    U = U3.reshape(-1, 2)
    # vertices unicos por (vertice, uv)
    chave = np.concatenate([cant[:, None].astype(np.float64), np.round(U * 4096)], 1)
    uniq, idx_first, inv = np.unique(chave, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    src = cant[idx_first]
    Fn = inv.reshape(-1, 3)
    return V[src], N[src], U[idx_first], COR8[src], SKI[src], SKW[src], Fn


def dentes_e_garras():
    """Pontos de encaixe (no espaco local do osso) para dentes, garras e unhas, criados no JS."""
    rr = np.random.default_rng(5)
    dentes = []
    C, Mj = O['cabeca'], O['mandibula']
    n = 26
    for i in range(n):  # fileira de cima: arco da gengiva superior, apontando para baixo
        a = (i / (n - 1) - 0.5) * 2.5
        p = np.array([math.sin(a) * 0.05, -0.088, 0.105 + math.cos(a) * 0.045])
        d = np.array([math.sin(a) * 0.1, -1, 0.18 + math.cos(a) * 0.1])
        dentes.append(['cabeca', list(np.round(p, 4)), list(np.round(d / np.linalg.norm(d), 4)), round(rr.uniform(0.018, 0.04) * (1.25 if i % 5 == 2 else 1), 4), round(rr.uniform(0.0035, 0.0055), 4)])
    for i in range(n - 4):  # fileira de baixo (mandibula), apontando para cima
        a = (i / (n - 5) - 0.5) * 2.3
        pm = Mj.local(C.mundo((math.sin(a) * 0.046, -0.112, 0.1 + math.cos(a) * 0.04)))
        d = np.array([math.sin(a) * 0.1, 1, 0.12 + math.cos(a) * 0.1])
        dentes.append(['mandibula', list(np.round(pm, 4)), list(np.round(d / np.linalg.norm(d), 4)), round(rr.uniform(0.016, 0.032), 4), round(rr.uniform(0.003, 0.005), 4)])
    garras = []
    for L in 'ED':
        for k in range(4):
            garras.append([f'f2{L}{k}', [0, -0.1, 0.002], [0, -1, 0.35], 0.055, 0.0065])
        for k in (-1, 0, 1):
            cn = O['canela' + L]
            garras.append(['canela' + L, [k * 0.032, -0.712, 0.275], [k * 0.05, -0.45, 1], 0.06, 0.0085])
    return {'dentes': dentes, 'garras': garras}


def escrever(nivel, V, N, UV, COR, SKI, SKW, F, extras):
    os.makedirs(SAIDA, exist_ok=True)
    V = V.astype(np.float32)
    N = np.round(N * 32767).astype(np.int16)
    UV = UV.astype(np.float32)
    F = F.astype(np.uint32)
    raio = float(np.max(norma(V - V.mean(0))))
    cab = {
        'formato': 'OUV1', 'ossos': ORDEM, 'vertices': int(len(V)), 'indices': int(F.size),
        'centro': [round(float(x), 4) for x in V.mean(0)], 'raio': round(raio, 4),
        'amarracao': {'bracoAbre': BRACO_ABRE, 'pernaAbre': PERNA_ABRE},
        'ossosMundo': {n: [round(float(x), 5) for x in O[n].T] for n in ORDEM},
        'orelhas': {L: [round(float(x), 5) for x in O['orelha' + L].pos] for L in 'ED'},
        'tile': TILE, **extras,
    }
    corpo = [('posicao', V), ('normal', N), ('uv', UV), ('cor', COR.astype(np.uint8)), ('ossoIdx', SKI), ('ossoPeso', SKW), ('indice', F)]
    blocos = b''
    secoes = []
    for nome, arr in corpo:
        while len(blocos) % 4:
            blocos += b'\0'
        secoes.append([nome, len(blocos), arr.nbytes])
        blocos += arr.tobytes()
    cab['secoes'] = secoes
    js = json.dumps(cab, separators=(',', ':')).encode()
    while (len(js) + 8) % 4:
        js += b' '
    caminho = os.path.join(SAIDA, f'ouvinte_{nivel}.bin')
    with open(caminho, 'wb') as f:
        f.write(b'OUV1' + struct.pack('<I', len(js)) + js + blocos)
    print(f'  -> {caminho}: {os.path.getsize(caminho) / 1e6:.1f} MB', flush=True)


if __name__ == '__main__':
    for nivel in (sys.argv[1:] or ['ultra', 'alta', 'baixa']):
        print('nivel', nivel, flush=True)
        gerar(nivel)
