#!/usr/bin/env python3
"""Ferramentas de escultura por campo de distancia (SDF) -> malha (marching cubes), usadas pelo personagem.

Uma Escultura e uma lista de Grupos. Cada grupo junta primitivas (elipsoides, capsulas, caixas, aneis) com uniao
suave, tem um material (regiao), os ossos que podem mover seus vertices e uma projecao de UV.
A malha final sai no formato MLH1 (lido por J.hd no index.html): varias malhas por arquivo, cada uma com
posicao, normal, uv, cor (oclusao x tom), indices, grupos de material e (opcional) pesos de ossos.
"""
import json
import math
import os
import struct
import time

import numpy as np
from scipy import ndimage
from skimage.measure import marching_cubes


# ------------------------------------------------------------------ rotacoes e ossos
def Rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], np.float64)


def Ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], np.float64)


def Rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float64)


def euler(x=0.0, y=0.0, z=0.0):
    """Mesma convencao do three.js (ordem XYZ): matriz = Rx Ry Rz."""
    return Rx(x) @ Ry(y) @ Rz(z)


def unit(v):
    v = np.asarray(v, np.float64)
    return v / np.linalg.norm(v)


def rot_de(u, v):
    """Rotacao que leva o vetor u ao vetor v (Rodrigues)."""
    u, v = unit(u), unit(v)
    c = float(u @ v)
    if c > 0.999999:
        return np.eye(3)
    if c < -0.999999:
        a = unit(np.cross(u, [1, 0, 0] if abs(u[0]) < 0.9 else [0, 1, 0]))
        return 2 * np.outer(a, a) - np.eye(3)
    k = np.cross(u, v)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + K + K @ K * (1 / (1 + c))


class Osso:
    def __init__(self, nome, pai, pos, rot=None):
        self.nome, self.pai = nome, pai
        self.pos = np.array(pos, np.float64)
        self.rot = np.eye(3) if rot is None else np.asarray(rot, np.float64)
        if pai is None:
            self.R, self.T = self.rot, self.pos
        else:
            self.R = pai.R @ self.rot
            self.T = pai.T + pai.R @ self.pos

    def mundo(self, p):
        return self.T + self.R @ np.asarray(p, np.float64)

    def dir(self, d):
        return self.R @ np.asarray(d, np.float64)

    def local(self, P):
        return (np.asarray(P, np.float64) - self.T) @ self.R


# ------------------------------------------------------------------ primitivas de distancia
def norma(v):
    return np.sqrt(np.einsum('...i,...i->...', v, v))


def sd_elipsoide(P, c, r, R=None):
    q = P - c
    if R is not None:
        q = q @ R
    q = q / r
    k0 = norma(q)
    k1 = norma(q / r)
    return k0 * (k0 - 1.0) / (k1 + 1e-9)


def sd_capsula(P, a, b, ra, rb):
    pa = P - a
    ba = b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return norma(pa - h[..., None] * ba) - (ra + (rb - ra) * h)


def sd_caixa(P, c, meia, raio=0.0, R=None):
    q = P - c
    if R is not None:
        q = q @ R
    q = np.abs(q) - (np.asarray(meia) - raio)
    return norma(np.maximum(q, 0)) + np.minimum(np.max(q, -1), 0) - raio


def sd_anel(P, c, a, b, r, R=None):
    """Anel eliptico deitado (eixo y local): raios a (x) e b (z) e grossura r."""
    q = P - c
    if R is not None:
        q = q @ R
    e = np.sqrt((q[..., 0] / a) ** 2 + (q[..., 2] / b) ** 2)
    rad = (e - 1) * (a + b) * 0.5
    return np.sqrt(rad ** 2 + q[..., 1] ** 2) - r


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


_TAB = {}


def ruido3(P, f, semente=7):
    """Ruido de valor 3D suave (-1..1)."""
    if semente not in _TAB:
        _TAB[semente] = np.random.default_rng(semente).random((64, 64, 64)).astype(np.float32)
    R3 = _TAB[semente]
    q = P * f
    i = np.floor(q).astype(np.int64)
    t = q - i
    t = t * t * (3 - 2 * t)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                v = R3[(i[..., 0] + dx) % 64, (i[..., 1] + dy) % 64, (i[..., 2] + dz) % 64]
                w = (t[..., 0] if dx else 1 - t[..., 0]) * (t[..., 1] if dy else 1 - t[..., 1]) * (t[..., 2] if dz else 1 - t[..., 2])
                out = out + v * w
    return out * 2 - 1


# ------------------------------------------------------------------ projecoes de uv
def cilindrica(a, b, r_ref, frente=(0, 0, 1)):
    a = np.asarray(a, np.float64)
    b = np.asarray(b, np.float64)
    eixo = unit(b - a)
    f = np.asarray(frente, np.float64)
    f = f - eixo * (f @ eixo)
    if np.linalg.norm(f) < 1e-6:
        f = np.array([1.0, 0, 0]) - eixo * eixo[0]
    f = unit(f)
    return ('cil', a, eixo, f, np.cross(eixo, f), r_ref)


def plana(o, e1, e2):
    return ('plana', np.asarray(o, np.float64), unit(e1), unit(e2))


def caixa(c):
    """Projecao triplanar por triangulo (escolhe o eixo pela normal)."""
    return ('caixa', np.asarray(c, np.float64))


# ------------------------------------------------------------------ grupos
class Grupo:
    def __init__(self, nome, regiao, ossos, proj, junta=0.01):
        self.nome, self.regiao, self.ossos, self.proj, self.junta = nome, regiao, ossos, proj, junta
        self.prims, self.subs, self.adds, self.desloc = [], [], [], []
        self.lo = np.array([9.0, 9.0, 9.0])
        self.hi = -self.lo

    def _caixa(self, c, raio):
        c = np.asarray(c, np.float64)
        self.lo = np.minimum(self.lo, c - raio)
        self.hi = np.maximum(self.hi, c + raio)

    def _p(self, f, k, lista=None):
        f.k = k
        (self.prims if lista is None else lista).append(f)
        return self

    def elip(self, c, r, R=None, k=0.01, lista=None):
        c = np.asarray(c, np.float64)
        r = np.asarray(r, np.float64)
        self._caixa(c, r.max())
        return self._p(lambda P, c=c, r=r, R=R: sd_elipsoide(P, c, r, R), k, lista)

    def cap(self, a, b, ra, rb=None, k=0.01, lista=None):
        a = np.asarray(a, np.float64)
        b = np.asarray(b, np.float64)
        rb = ra if rb is None else rb
        self._caixa(a, max(ra, rb))
        self._caixa(b, max(ra, rb))
        return self._p(lambda P, a=a, b=b, ra=ra, rb=rb: sd_capsula(P, a, b, ra, rb), k, lista)

    def box(self, c, meia, raio=0.0, R=None, k=0.01, lista=None):
        c = np.asarray(c, np.float64)
        self._caixa(c, float(np.linalg.norm(meia)))
        return self._p(lambda P, c=c, m=np.asarray(meia, np.float64), r=raio, R=R: sd_caixa(P, c, m, r, R), k, lista)

    def anel(self, c, a, b, r, R=None, k=0.01, lista=None):
        c = np.asarray(c, np.float64)
        self._caixa(c, max(a, b) + r)
        return self._p(lambda P, c=c, a=a, b=b, r=r, R=R: sd_anel(P, c, a, b, r, R), k, lista)

    def func(self, f, centro, raio, k=0.01, lista=None):
        self._caixa(centro, raio)
        return self._p(f, k, lista)

    def sub(self, f, k=0.005):
        self.subs.append((f, k))
        return self

    def add(self, f, k=0.003):
        """Somado depois dos cortes (palpebras por cima da orbita)."""
        self.adds.append((f, k))
        return self

    def dist(self, P):
        d = None
        for f in self.prims:
            v = f(P)
            d = v if d is None else smin(d, v, f.k)
        for f, k in self.subs:
            d = smax(d, -f(P), k)
        for f, k in self.adds:
            d = smin(d, f(P), k)
        for f in self.desloc:
            d = d - f(P)
        return d


class Escultura:
    def __init__(self, nome):
        self.nome = nome
        self.grupos = []
        self.subs = []       # cortes globais (atravessam grupos)
        self.textura = []    # deslocamentos globais finos
        self.tile = {}       # regiao -> metros por repeticao da textura
        self.alvo = None     # funcao (V, N, LAB) -> tamanho de aresta desejado por vertice (liga a simplificacao)

    def grupo(self, nome, regiao, ossos, proj, junta=0.01):
        g = Grupo(nome, regiao, ossos, proj, junta)
        self.grupos.append(g)
        return g

    def campo(self, P, grupos=None, rotulo=False):
        gs = grupos or self.grupos
        d = None
        dg = []
        for g in gs:
            v = g.dist(P)
            if rotulo:
                dg.append(v)
            d = v if d is None else smin(d, v, g.junta)
        for f, k in self.subs:
            d = smax(d, -f(P), k)
        for f in self.textura:
            d = d - f(P)
        if rotulo:
            idx = {g.nome: i for i, g in enumerate(self.grupos)}
            lab = np.argmin(np.stack(dg, 0), 0)
            return d, np.array([idx[g.nome] for g in gs])[lab]
        return d

    BLOCO = 0.1
    FOLGA = 0.07

    def lotes(self, P, grupos=None, rotulo=False, n=200000):
        """Avalia o campo em blocos de 10 cm, cada um so com os grupos que chegam perto dele."""
        gs_todos = grupos or self.grupos
        P = np.asarray(P, np.float64)
        out = np.full(len(P), 0.05)
        lab = np.zeros(len(P), np.int64)
        if not len(P):
            return (out, lab) if rotulo else out
        chave = np.floor(P / self.BLOCO).astype(np.int64)
        uniq, inv = np.unique(chave, axis=0, return_inverse=True)
        inv = inv.reshape(-1)
        ordem = np.argsort(inv, kind='stable')
        cortes = np.searchsorted(inv[ordem], np.arange(len(uniq) + 1))
        for b in range(len(uniq)):
            idx = ordem[cortes[b]:cortes[b + 1]]
            lo = uniq[b] * self.BLOCO
            hi = lo + self.BLOCO
            gs = [g for g in gs_todos if np.all(g.hi > lo - self.FOLGA) and np.all(g.lo < hi + self.FOLGA)]
            if not gs:
                continue
            for i in range(0, len(idx), n):
                j = idx[i:i + n]
                if rotulo:
                    out[j], lab[j] = self.campo(P[j], gs, True)
                else:
                    out[j] = self.campo(P[j], gs)
        return (out, lab) if rotulo else out

    def distancias(self, P):
        """Distancia de cada ponto a cada grupo (inf longe dele)."""
        D = np.full((len(P), len(self.grupos)), np.inf)
        for gi, g in enumerate(self.grupos):
            m = np.all((P > g.lo - self.FOLGA) & (P < g.hi + self.FOLGA), axis=1)
            if m.any():
                D[m, gi] = g.dist(P[m])
        return D

    def perto(self, lo, hi, folga=0.05):
        return [g for g in self.grupos if np.all(g.hi > lo - folga) and np.all(g.lo < hi + folga)]

    def caixa_de(self, nomes, folga):
        gs = [g for g in self.grupos if g.nome in nomes]
        return np.min([g.lo for g in gs], 0) - folga, np.max([g.hi for g in gs], 0) + folga

    # ---- grade densa: avalia grosso e refina so perto da superficie
    def grade(self, lo, hi, h, gs):
        n = np.ceil((hi - lo) / h).astype(int) + 1
        H = h * 4
        nc = np.ceil((n - 1) / 4).astype(int) + 1
        ax = [lo[i] + np.arange(nc[i]) * H for i in range(3)]
        Gc = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
        Dc = self.lotes(Gc, gs).reshape(nc)
        est = ndimage.zoom(Dc, [(n[i] - 1) / (nc[i] - 1) * (1 + 1e-9) for i in range(3)], order=1)[:n[0], :n[1], :n[2]]
        if est.shape != tuple(n):
            est = np.pad(est, [(0, n[i] - est.shape[i]) for i in range(3)], mode='edge')
        perto = np.abs(est) < H * 1.7 + 0.003
        P = lo + np.argwhere(perto) * h
        D = est.astype(np.float32).copy()
        D[perto] = self.lotes(P, gs)
        return D

    def extrair(self, lo, hi, h, gs):
        D = self.grade(lo, hi, h, gs)
        v, f, _, _ = marching_cubes(D, level=0.0, spacing=(h, h, h), allow_degenerate=False)
        return (v + lo).astype(np.float64), f.astype(np.int64)

    def extrair_local(self, T, R, lo, hi, h):
        """Marching cubes numa grade no espaco local (T, R) -> vertices no mundo."""
        n = np.ceil((hi - lo) / h).astype(int) + 1
        H = h * 4
        nc = np.ceil((n - 1) / 4).astype(int) + 1
        ax = [lo[i] + np.arange(nc[i]) * H for i in range(3)]
        Gc = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
        Dc = self.lotes(T + Gc @ R.T).reshape(nc)
        est = ndimage.zoom(Dc, [(n[i] - 1) / (nc[i] - 1) * (1 + 1e-9) for i in range(3)], order=1)[:n[0], :n[1], :n[2]]
        if est.shape != tuple(n):
            est = np.pad(est, [(0, n[i] - est.shape[i]) for i in range(3)], mode='edge')
        perto = np.abs(est) < H * 1.7 + 0.003
        Q = lo + np.argwhere(perto) * h
        D = est.astype(np.float32).copy()
        D[perto] = self.lotes(T + Q @ R.T)
        v, f, _, _ = marching_cubes(D, level=0.0, spacing=(h, h, h), allow_degenerate=False)
        return T + (v + lo) @ R.T, f.astype(np.int64)

    def malha(self, h_corpo, finos, log=''):
        """finos: [dict(nome, h, T, R, lo, hi, eixo, valor, sentido)]: caixa local com resolucao maior.
        So a face 'eixo = valor' da caixa corta a superficie (pescoco, punho). As duas malhas se sobrepoem um pouco
        ali: a grossa afunda 0.7 mm por baixo da fina (sem fresta e sem briga de profundidade)."""
        t0 = time.time()
        lo_b = np.min([g.lo for g in self.grupos], 0) - 0.02
        hi_b = np.max([g.hi for g in self.grupos], 0) + 0.02
        V, F = self.extrair_local(np.zeros(3), np.eye(3), lo_b, hi_b, h_corpo)
        print(f'  {log}corpo: {len(F)} triangulos ({time.time() - t0:.0f}s)', flush=True)
        if self.alvo is not None:
            V, F = decimar(self, V, F, log=f'{log}corpo/')
        pecas = []
        for fi in finos:
            T, Rm, lo, hi, ax, val, sen = fi['T'], fi['R'], np.array(fi['lo'], float), np.array(fi['hi'], float), fi['eixo'], fi['valor'], fi['sentido']
            o_c, o_f = fi.get('sobre', 0.012), fi.get('sobre_fina', 0.004)

            def lado(P, T=T, Rm=Rm, lo=lo, hi=hi, ax=ax, val=val, sen=sen):
                q = (P - T) @ Rm
                s = sen * (q[:, ax] - val)
                outros = [k for k in range(3) if k != ax]
                dentro = np.all((q[:, outros] >= lo[outros]) & (q[:, outros] <= hi[outros]), axis=1)
                return np.where(dentro, s, -1.0)
            lo2, hi2 = lo.copy(), hi.copy()
            if sen > 0:
                lo2[ax] = val - o_f - fi['h'] * 4
            else:
                hi2[ax] = val + o_f + fi['h'] * 4
            v2, f2 = self.extrair_local(T, Rm, lo2, hi2, fi['h'])
            print(f'  {log}{fi["nome"]}: {len(f2)} triangulos ({time.time() - t0:.0f}s)', flush=True)
            if self.alvo is not None:
                v2, f2 = decimar(self, v2, f2, log=f'{log}{fi["nome"]}/')
            v2, f2 = limpar(v2, f2[lado(v2[f2].mean(1)) >= -o_f])
            pecas.append((v2, f2, lado, o_c, o_f))
        for v2, f2, lado, o_c, o_f in pecas:
            F = F[lado(V[F].mean(1)) <= o_c]
        V, F = limpar(V, F)
        N = self.normais(V)
        for v2, f2, lado, o_c, o_f in pecas:
            s = lado(V)
            V = V - N * (0.0007 * np.clip((s + o_f + 0.004) / 0.004, 0, 1) * (s > -0.5))[:, None]
        for v2, f2, lado, o_c, o_f in pecas:
            F = np.concatenate([F, f2 + len(V)])
            V = np.concatenate([V, v2])
        print(f'  {log}final: {len(F)} triangulos ({time.time() - t0:.0f}s)', flush=True)
        return V, F

    def assentar(self, V, passos=2):
        """Puxa os vertices para a superficie (depois de cortar triangulos)."""
        for _ in range(passos):
            N = self.normais(V)
            V = V - N * self.lotes(V)[:, None]
        return V

    def normais(self, V, e=0.0004):
        out = np.zeros_like(V)
        for i in range(3):
            d = np.zeros(3)
            d[i] = e
            out[:, i] = self.lotes(V + d) - self.lotes(V - d)
        return out / (norma(out)[:, None] + 1e-12)

    def oclusao(self, V, N, passos=(0.004, 0.009, 0.017, 0.03, 0.05), forca=0.55):
        ao = np.zeros(len(V))
        for i, dd in enumerate(passos):
            ao += (dd - self.lotes(V + N * dd)) / dd * (0.5 ** i)
        return np.clip(1 - ao * forca, 0.2, 1)


# ------------------------------------------------------------------ recorte, costura e divisao de triangulos
def limpar(V, F):
    """Tira triangulos degenerados e vertices soltos."""
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    area = norma(np.cross(b - a, c - a))
    F = F[(area > 1e-14) & (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    usados = np.unique(F)
    mapa = -np.ones(len(V), np.int64)
    mapa[usados] = np.arange(len(usados))
    return V[usados], mapa[F]


def _cortar(V, F, f, manter_ambos=False):
    """Corta cada triangulo na linha f = 0 (interpolando nas arestas).
    Devolve (V, F, lado) com lado 0 para f <= 0 e 1 para f > 0; sem manter_ambos so fica o lado 0."""
    neg = f[F] <= 0
    cont = neg.sum(1)
    inteiro0 = cont == 3
    inteiro1 = cont == 0
    mist = ~(inteiro0 | inteiro1)
    novosV = [V]
    base = len(V)
    cache = {}
    lista_novos = []

    def ponto(a, b):
        k = (a, b) if a < b else (b, a)
        if k in cache:
            return cache[k]
        fa, fb = f[a], f[b]
        t = fa / (fa - fb)
        lista_novos.append(V[a] + (V[b] - V[a]) * t)
        cache[k] = base + len(lista_novos) - 1
        return cache[k]

    tris = [F[inteiro0]]
    lados = [np.zeros(int(inteiro0.sum()), np.int8)]
    if manter_ambos:
        tris.append(F[inteiro1])
        lados.append(np.ones(int(inteiro1.sum()), np.int8))
    extra, extra_l = [], []
    for t, ng in zip(F[mist], neg[mist]):
        # gira o triangulo (mantendo a ordem) para que o vertice "sozinho" fique primeiro
        sozinho = 1 if ng.sum() == 1 else 0   # o lado com 1 vertice
        k = int(np.where(ng == bool(sozinho))[0][0]) if sozinho else int(np.where(~ng)[0][0])
        a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
        ab, ac = ponto(a, b), ponto(a, c)
        lado_a = 0 if f[a] <= 0 else 1
        extra.append([a, ab, ac])
        extra_l.append(lado_a)
        extra.append([ab, b, c])
        extra_l.append(1 - lado_a)
        extra.append([ab, c, ac])
        extra_l.append(1 - lado_a)
    if lista_novos:
        novosV.append(np.array(lista_novos))
    V2 = np.concatenate(novosV)
    if extra:
        tris.append(np.array(extra, np.int64))
        lados.append(np.array(extra_l, np.int8))
    F2 = np.concatenate(tris)
    L2 = np.concatenate(lados)
    if not manter_ambos:
        F2 = F2[L2 == 0]
        L2 = L2[L2 == 0]
    return V2, F2, L2


def recortar(V, F, f):
    """Fica so com a parte f <= 0."""
    V2, F2, _ = _cortar(V, F, f)
    return limpar(V2, F2)


def _lacos(V, F, sobre):
    """Lacos de borda (arestas de um triangulo so) com os dois vertices no plano."""
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    k = np.sort(E, 1)
    _, inv, cnt = np.unique(k, axis=0, return_inverse=True, return_counts=True)
    borda = E[cnt[inv.reshape(-1)] == 1]
    borda = borda[sobre[borda[:, 0]] & sobre[borda[:, 1]]]
    prox = {int(a): int(b) for a, b in borda}
    lacos, visto = [], set()
    for ini in list(prox):
        if ini in visto:
            continue
        laco, v = [], ini
        while v in prox and v not in visto:
            visto.add(v)
            laco.append(v)
            v = prox[v]
        if len(laco) > 2:
            lacos.append(laco)
    return lacos


def costurar(V, F, plano, origem, normal):
    """Liga os lacos da malha grossa e da fina que ficaram no mesmo plano (faixa de triangulos)."""
    d = plano(V)
    sobre = np.abs(d) < 1e-7
    lacos = _lacos(V, F, sobre)
    if len(lacos) < 2:
        return np.zeros((0, 3), np.int64)
    e1 = unit(np.cross(normal, [1, 0, 0] if abs(normal[0]) < 0.9 else [0, 1, 0]))
    e2 = np.cross(normal, e1)
    lado = []
    for l in lacos:  # de que malha veio o laco: o triangulo vizinho fica de que lado do plano?
        cen = V[l].mean(0)
        lado.append(cen)
    novos = []
    usados = set()
    for i, la in enumerate(lacos):
        if i in usados:
            continue
        ci = V[la].mean(0)
        melhor, dm = None, 1e9
        for j, lb in enumerate(lacos):
            if j == i or j in usados:
                continue
            dd = np.linalg.norm(V[lb].mean(0) - ci)
            if dd < dm:
                melhor, dm = j, dd
        if melhor is None or dm > 0.05:
            continue
        usados.update([i, melhor])
        lb = lacos[melhor]
        c = (V[la].mean(0) + V[lb].mean(0)) / 2

        def ang(l):
            q = V[l] - c
            return np.arctan2(q @ e2, q @ e1)
        A, Bv = np.array(la), np.array(lb)
        aa, ab = ang(A), ang(Bv)
        # os dois no mesmo sentido (angulo crescendo) e comecando perto do angulo -pi
        if np.sum(np.diff(np.unwrap(aa))) < 0:
            A, aa = A[::-1], aa[::-1]
        if np.sum(np.diff(np.unwrap(ab))) < 0:
            Bv, ab = Bv[::-1], ab[::-1]
        ka, kb = int(np.argmin(aa)), int(np.argmin(ab))
        A, aa = np.roll(A, -ka), np.unwrap(np.roll(aa, -ka))
        Bv, ab = np.roll(Bv, -kb), np.unwrap(np.roll(ab, -kb))
        A, aa = np.append(A, A[0]), np.append(aa, aa[0] + 2 * math.pi)
        Bv, ab = np.append(Bv, Bv[0]), np.append(ab, ab[0] + 2 * math.pi)
        i_, j_ = 0, 0
        faixa = []
        while i_ < len(A) - 1 or j_ < len(Bv) - 1:
            if j_ >= len(Bv) - 1 or (i_ < len(A) - 1 and aa[i_ + 1] <= ab[j_ + 1]):
                faixa.append([A[i_], A[i_ + 1], Bv[j_]])
                i_ += 1
            else:
                faixa.append([A[i_], Bv[j_ + 1], Bv[j_]])
                j_ += 1
        faixa = np.array(faixa, np.int64)
        # orientacao: a normal da faixa aponta para fora do laco
        t = faixa[len(faixa) // 2]
        n = np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]])
        fora = V[t].mean(0) - c
        novos.append(faixa)
        novos.append(faixa[:, [0, 2, 1]])   # a faixa fica deitada no plano: os dois lados
    return np.concatenate(novos) if novos else np.zeros((0, 3), np.int64)


def dividir_regioes(V, F, S):
    """S: (vertices x regioes) notas (menor = dentro). Triangulos entre duas regioes sao cortados
    exatamente onde as notas empatam, para a borda das cores sair lisa. Devolve V, F, regiao por triangulo."""
    S = np.where(np.isfinite(S), S, 1.0)
    reg = np.argmin(S, 1)
    r3 = reg[F]
    iguais = (r3[:, 0] == r3[:, 1]) & (r3[:, 1] == r3[:, 2])
    tri_reg = np.where(iguais, r3[:, 0], -1)
    tres = (~iguais) & (r3[:, 0] != r3[:, 1]) & (r3[:, 1] != r3[:, 2]) & (r3[:, 0] != r3[:, 2])
    maioria = np.where(r3[:, 1] == r3[:, 2], r3[:, 1], r3[:, 0])
    tri_reg[tres] = maioria[tres]
    duas = (~iguais) & (~tres)
    if not duas.any():
        return V, F, tri_reg
    Fd = F[duas]
    rd = r3[duas]
    # as duas regioes de cada triangulo: A = a do primeiro vertice, B = a diferente
    A = rd[:, 0]
    Bm = np.where(rd[:, 1] != A, rd[:, 1], rd[:, 2])
    Vn = [V]
    Fn = [F[~duas]]
    Rn = [tri_reg[~duas]]
    base = len(V)
    # agrupa pelos pares (A, B) para cortar com o campo certo
    pares = np.unique(np.stack([np.minimum(A, Bm), np.maximum(A, Bm)], 1), axis=0)
    for a, b in pares:
        m = (np.minimum(A, Bm) == a) & (np.maximum(A, Bm) == b)
        Ft = Fd[m]
        usados = np.unique(Ft)
        mapa = -np.ones(len(V), np.int64)
        mapa[usados] = np.arange(len(usados))
        f = S[usados, a] - S[usados, b]
        V2, F2, L2 = _cortar(V[usados], mapa[Ft], f, manter_ambos=True)
        # volta para os indices globais: os vertices antigos voltam a ser os originais
        g = np.concatenate([usados, base + np.arange(len(V2) - len(usados))])
        Vn.append(V2[len(usados):])
        base += len(V2) - len(usados)
        Fn.append(g[F2])
        Rn.append(np.where(L2 == 0, a, b))
    V = np.concatenate(Vn)
    F = np.concatenate(Fn)
    R_ = np.concatenate(Rn)
    return V, F, R_


def decimar(esc, V, F, travado=None, iters=40, log='', limiar=None):
    """Junta arestas curtas (colapso no meio, puxado de volta para a superficie) ate cada aresta chegar perto
    do tamanho desejado: pequeno onde a superficie curva (rosto, dedos, costuras), grande nas partes lisas."""
    import scipy.sparse as sp
    t0 = time.time()
    nF0 = len(F)
    if travado is None:
        travado = np.zeros(len(V), bool)
    N = esc.normais(V)
    _, LAB = esc.lotes(V, rotulo=True)
    amin, amax = esc.alvo(V, N, LAB)
    # curvatura pela variacao da normal nas arestas
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)
    a, b = E.T
    dn = norma(N[a] - N[b])
    dl = norma(V[a] - V[b])
    sn = np.bincount(a, dn, len(V)) + np.bincount(b, dn, len(V))
    sl = np.bincount(a, dl, len(V)) + np.bincount(b, dl, len(V))
    curv = sn / (sl + 1e-9)
    alvo = np.clip((limiar or getattr(esc, 'limiar', 0.22)) / (curv + 1e-6), amin, amax)
    rng = np.random.default_rng(1)
    bloq = np.zeros(len(V))
    for it in range(iters):
        nV = len(V)
        E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)
        a, b = E.T
        L = norma(V[a] - V[b])
        tgt = np.minimum(alvo[a], alvo[b])
        cand = (L < tgt * 0.9) & ~travado[a] & ~travado[b]
        if cand.sum() < 50:
            break
        prio = -L / (tgt + 1e-9) + rng.random(len(E)) * 0.05 - (bloq[a] + bloq[b]) * 0.6
        prio[~cand] = -np.inf
        vmax = np.full(nV, -np.inf)
        np.maximum.at(vmax, a, prio)
        np.maximum.at(vmax, b, prio)
        sel = cand & (prio >= vmax[a]) & (prio >= vmax[b])
        ia, ib = a[sel], b[sel]
        A = sp.csr_matrix((np.ones(2 * len(E)), (np.r_[a, b], np.r_[b, a])), shape=(nV, nV))
        ok0 = np.asarray(A[ia].multiply(A[ib]).sum(1)).ravel() == 2         # condicao de ligacao (continua manifold)
        ok = ok0
        ia, ib = ia[ok], ib[ok]
        pe = prio[sel][ok0]
        # colapsos independentes: fica o de maior prioridade em cada vizinhanca
        m1 = np.full(nV, -np.inf)
        m1[ia] = pe
        m1[ib] = pe
        rmax = m1.copy()
        np.maximum.at(rmax, a, m1[b])
        np.maximum.at(rmax, b, m1[a])
        ok = (pe >= rmax[ia]) & (pe >= rmax[ib])
        tsel = tgt[sel]
        ia, ib = ia[ok], ib[ok]
        if not len(ia):
            break
        P = (V[ia] + V[ib]) / 2
        nP = N[ia] + N[ib]
        nP /= norma(nP)[:, None] + 1e-12
        for _ in range(2):
            P = P - nP * esc.lotes(P)[:, None]
        # nenhum triangulo em volta pode virar ao contrario nem esticar demais
        nF = len(F)
        VF = sp.csr_matrix((np.ones(3 * nF), (F.reshape(-1), np.repeat(np.arange(nF), 3))), shape=(nV, nF))
        M = (VF[ia] + VF[ib]).tocoo()
        e_, f_ = M.row, M.col
        tri = F[f_]
        tem_a = (tri == ia[e_][:, None])
        tem_b = (tri == ib[e_][:, None])
        some = tem_a.any(1) & tem_b.any(1)
        p0 = V[tri]
        p1 = p0.copy()
        troca = tem_a | tem_b
        p1[troca] = np.repeat(P[e_], 3, 0).reshape(-1, 3, 3)[troca]
        n0 = np.cross(p0[:, 1] - p0[:, 0], p0[:, 2] - p0[:, 0])
        n1 = np.cross(p1[:, 1] - p1[:, 0], p1[:, 2] - p1[:, 0])
        l1 = np.max(norma(p1 - np.roll(p1, 1, 1)), 1)
        ruim = (~some) & ((np.einsum('ij,ij->i', n0, n1) <= 0.1 * norma(n0) * norma(n1)) | (l1 > 2.3 * tsel[ok0][ok][e_]))
        mau = np.zeros(len(ia), bool)
        np.logical_or.at(mau, e_, ruim)
        if os.environ.get('DEC_DEBUG') and it % 5 == 0:
            print(f'    passo {it}: {len(F)} tri, cand {int(cand.sum())}, sel {int(sel.sum())}, lig {int(ok0.sum())}, indep {len(ia)}, ruins {int(mau.sum())}', flush=True)
        bloq[ia[mau]] += 1
        bloq[ib[mau]] += 1
        ia, ib, P = ia[~mau], ib[~mau], P[~mau]
        V[ia] = P
        nn = N[ia] + N[ib]
        N[ia] = nn / (norma(nn)[:, None] + 1e-12)
        alvo[ia] = np.minimum(alvo[ia], alvo[ib])
        mapa = np.arange(nV)
        mapa[ib] = ia
        F = mapa[F]
        F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    usados = np.unique(F)
    m2 = -np.ones(len(V), np.int64)
    m2[usados] = np.arange(len(usados))
    print(f'  {log}simplificada: {nF0} -> {len(F)} triangulos em {it + 1} passos ({time.time() - t0:.0f}s)', flush=True)
    return V[usados], m2[F]


# ------------------------------------------------------------------ pesos dos ossos
def pesos(V, LAB, grupos, segmentos, ordem, expoente=5):
    """segmentos: osso -> (a, b, alcance). Cada vertice pesa so nos ossos permitidos do seu grupo."""
    idx = {n: i for i, n in enumerate(ordem)}
    W = np.zeros((len(V), len(ordem)))
    for gi, g in enumerate(grupos):
        m = LAB == gi
        if not m.any():
            continue
        P = V[m]
        rows = np.where(m)[0]
        for nome in g.ossos:
            a, b, alc = segmentos[nome]
            ab = b - a
            hh = np.clip(((P - a) @ ab) / (ab @ ab + 1e-12), 0, 1)
            d = norma(P - a - hh[:, None] * ab)
            W[rows, idx[nome]] = 1.0 / (d / alc + 0.05) ** expoente
    W = W / (W.sum(1, keepdims=True) + 1e-12)
    o = np.argsort(-W, 1)[:, :4]
    top = np.take_along_axis(W, o, 1)
    top[top < 0.02] = 0
    top /= top.sum(1, keepdims=True) + 1e-12
    SKW = np.round(top * 255).astype(np.int32)
    SKW[:, 0] += 255 - SKW.sum(1)
    return o.astype(np.uint8), SKW.clip(0, 255).astype(np.uint8)


# ------------------------------------------------------------------ uv por triangulo + separacao por regiao
def uvs(esc, V, F, LAB, rt, tile):
    """Devolve (indice do vertice original, uv) por canto, e regiao por triangulo (rt ja vem pronta)."""
    l3 = LAB[F]
    lt = np.where(l3[:, 1] == l3[:, 2], l3[:, 1], l3[:, 0])
    cant = F.reshape(-1)
    lc = np.repeat(lt, 3)
    rc = np.repeat(rt, 3)
    P = V[cant]
    U = np.zeros((len(cant), 2))
    escala = np.array([tile.get(r, 0.3) for r in range(max(tile) + 1)])[rc]
    # normal do triangulo (para a projecao triplanar)
    tri = V[F]
    nt = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    nt /= norma(nt)[:, None] + 1e-12
    nc = np.repeat(nt, 3, 0)
    for gi, g in enumerate(esc.grupos):
        m = lc == gi
        if not m.any():
            continue
        pj = g.proj
        Q = P[m]
        if pj[0] == 'cil':
            _, a, eixo, f, gg, r = pj
            d = Q - a
            U[m, 0] = np.arctan2(d @ gg, d @ f) * r
            U[m, 1] = d @ eixo
        elif pj[0] == 'plana':
            _, o, e1, e2 = pj
            U[m, 0] = (Q - o) @ e1
            U[m, 1] = (Q - o) @ e2
        else:
            q = Q - pj[1]
            n = np.abs(nc[m])
            ax = np.argmax(n, 1)
            U[m, 0] = np.where(ax == 0, q[:, 2], q[:, 0])
            U[m, 1] = np.where(ax == 1, q[:, 2], q[:, 1])
        U[m] += np.array([gi * 0.37, gi * 0.61]) * escala[m][:, None]
    U = U / escala[:, None]
    # costura dos cilindros
    U3 = U.reshape(-1, 3, 2)
    for gi, g in enumerate(esc.grupos):
        if g.proj[0] != 'cil':
            continue
        m = lt == gi
        if not m.any():
            continue
        volta = 2 * math.pi * g.proj[5] / tile.get(g.regiao, 0.3)
        u = U3[m, :, 0]
        cruz = (u.max(1) - u.min(1)) > volta * 0.5
        uu = u[cruz]
        u[cruz] = np.where(uu < uu.mean(1, keepdims=True), uu + volta, uu)
        U3[m, :, 0] = u
    # triplanar: triangulos que trocam de eixo nao precisam de nada (cada um tem seus cantos)
    U = U3.reshape(-1, 2)
    return cant, U, rt


def compactar(V, N, COR, SKI, SKW, cant, U, rt):
    """Vertices unicos por (vertice, uv); triangulos ordenados por regiao. Devolve arrays e grupos."""
    ordem = np.argsort(rt, kind='stable')
    cant = cant.reshape(-1, 3)[ordem].reshape(-1)
    U = U.reshape(-1, 3, 2)[ordem].reshape(-1, 2)
    rt = rt[ordem]
    chave = np.concatenate([cant[:, None].astype(np.float64), np.round(U * 2048)], 1)
    _, first, inv = np.unique(chave, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    src = cant[first]
    Fn = inv.reshape(-1, 3)
    grupos = []
    for r in np.unique(rt):
        i = np.where(rt == r)[0]
        grupos.append([int(i[0]) * 3, int(len(i)) * 3, int(r)])
    out = {'posicao': V[src], 'normal': N[src], 'uv': U[first], 'cor': COR[src], 'indice': Fn}
    if SKI is not None:
        out['ossoIdx'] = SKI[src]
        out['ossoPeso'] = SKW[src]
    return out, grupos


# ------------------------------------------------------------------ arquivo MLH1
def escrever(caminho, malhas, extra=None):
    """malhas: lista de dict(nome, dados (de compactar), grupos, regioes, ...info)."""
    blocos = b''
    cab = {'formato': 'MLH1', 'malhas': [], **(extra or {})}
    for m in malhas:
        d = m['dados']
        arr = {
            'posicao': d['posicao'].astype(np.float32),
            'normal': np.round(d['normal'] * 32767).astype(np.int16),
            'uv': d['uv'].astype(np.float32),
            'cor': d['cor'].astype(np.uint8),
            'indice': d['indice'].astype(np.uint32),
        }
        if 'ossoIdx' in d:
            arr['ossoIdx'] = d['ossoIdx'].astype(np.uint8)
            arr['ossoPeso'] = d['ossoPeso'].astype(np.uint8)
        secoes = {}
        for nome, a in arr.items():
            while len(blocos) % 4:
                blocos += b'\0'
            secoes[nome] = [len(blocos), a.nbytes]
            blocos += a.tobytes()
        P = arr['posicao']
        info = {k: v for k, v in m.items() if k != 'dados'}
        info.update({'vertices': int(len(P)), 'indices': int(arr['indice'].size), 'secoes': secoes,
                     'centro': [round(float(x), 4) for x in P.mean(0)], 'raio': round(float(norma(P - P.mean(0)).max()), 4)})
        cab['malhas'].append(info)
    js = json.dumps(cab, separators=(',', ':')).encode()
    while (len(js) + 8) % 4:
        js += b' '
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, 'wb') as f:
        f.write(b'MLH1' + struct.pack('<I', len(js)) + js + blocos)
    print(f'  -> {caminho}: {os.path.getsize(caminho) / 1e6:.1f} MB', flush=True)
