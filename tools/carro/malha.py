# malha.py — pecinhas de modelagem em numpy (grades, paineis com a borda dobrada, varredura, torno, caixas macias).
# Tudo em metros, y para cima. Cada peca: (V (n,3), F (m,3)). Os normais saem no fim, com quebra por angulo.
import numpy as np
from math import *

def V3(x, y, z): return np.array([x, y, z], float)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def lerp(a, b, t): return a + (b - a) * t
def suave(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)

def quads(nu, nv, fu=False, fv=False, vira=False):
    i = np.arange(nu if fu else nu - 1); j = np.arange(nv if fv else nv - 1); I, J = np.meshgrid(i, j, indexing='ij')
    a = I * nv + J; b = ((I + 1) % nu) * nv + J; c = ((I + 1) % nu) * nv + (J + 1) % nv; d = I * nv + (J + 1) % nv
    Q = np.stack([a, b, c, d], -1).reshape(-1, 4); return Q[:, ::-1] if vira else Q
def tri(V, Q): # quads -> triangulos pela diagonal mais curta
    Q = np.asarray(Q, int); 
    if Q.shape[1] == 3: return Q
    d1 = np.linalg.norm(V[Q[:, 0]] - V[Q[:, 2]], axis=1); d2 = np.linalg.norm(V[Q[:, 1]] - V[Q[:, 3]], axis=1); k = (d1 <= d2)[:, None]
    A = np.where(k, Q[:, [0, 1, 2]], Q[:, [0, 1, 3]]); B = np.where(k, Q[:, [0, 2, 3]], Q[:, [1, 2, 3]]); return np.concatenate([A, B])
def grade(P, fu=False, fv=False, vira=False):
    nu, nv = P.shape[:2]; V = P.reshape(-1, 3); return V, tri(V, quads(nu, nv, fu, fv, vira))
def junta(*pecas):
    V = []; F = []; n = 0
    for v, f in pecas: V.append(v); F.append(f + n); n += len(v)
    return np.concatenate(V), np.concatenate(F)
def move(p, t=(0, 0, 0), R=None, s=None):
    v = p[0].copy()
    if s is not None: v = v * np.asarray(s, float)
    if R is not None: v = v @ np.asarray(R).T
    f = p[1]
    if s is not None and np.prod(np.broadcast_to(np.asarray(s, float), 3)) < 0: f = f[:, ::-1]
    return v + np.asarray(t, float), f
def espelha(p): return p[0] * np.array([-1, 1, 1.]), p[1][:, ::-1]
def rx(a): c, s = cos(a), sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = cos(a), sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = cos(a), sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def base(x, y, z): return np.stack([x, y, z], 1)

def painel(P, prof=0.016, r=0.0045, seg=3, lados='udlr', vira=False):
    """chapa: grade P (nu,nv,3) com a borda dobrada para dentro (raio r e aba de prof). normal = dPu x dPv"""
    s = -1 if vira else 1
    N = norm(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))) * s
    def ext(P, N, eixo, ini):
        P = np.swapaxes(P, 0, 1) if eixo else P; N = np.swapaxes(N, 0, 1) if eixo else N
        b, k = (P[0], N[0]) if ini else (P[-1], N[-1]); viz = P[1] if ini else P[-2]
        E = b - viz; E = E - k * (E * k).sum(-1, keepdims=True); T = np.gradient(b, axis=0); T = norm(T); E = norm(E - T * (E * T).sum(-1, keepdims=True))
        L = [b + E * r * sin(a) - k * r * (1 - cos(a)) for a in np.linspace(0, pi / 2, seg + 1)[1:]]; L.append(L[-1] - k * prof)
        L = np.stack(L); M = np.repeat(k[None], len(L), 0)
        if ini: P = np.concatenate([L[::-1], P]); N = np.concatenate([M, N])
        else: P = np.concatenate([P, L]); N = np.concatenate([N, M])
        return (np.swapaxes(P, 0, 1), np.swapaxes(N, 0, 1)) if eixo else (P, N)
    if 'u' in lados: P, N = ext(P, N, 0, True)
    if 'd' in lados: P, N = ext(P, N, 0, False)
    if 'l' in lados: P, N = ext(P, N, 1, True)
    if 'r' in lados: P, N = ext(P, N, 1, False)
    return grade(P, vira=vira)

def catmull(pts, n, fech=False): # curva suave por pontos, n amostras por trecho
    p = np.asarray(pts, float); m = len(p); out = []
    for i in range(m if fech else m - 1):
        a, b, c, d = (p[(i - 1) % m], p[i], p[(i + 1) % m], p[(i + 2) % m]) if fech else (p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, m - 1)])
        for t in np.linspace(0, 1, n, endpoint=False): out.append(0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    if not fech: out.append(p[-1])
    return np.array(out)
def cantos(pts, r, seg=5, fech=False): # linha quebrada com os cantos arredondados
    p = [np.asarray(q, float) for q in pts]; m = len(p); R = r if hasattr(r, '__len__') else [r] * m; out = []
    for i in range(m):
        if not fech and i in (0, m - 1): out.append(p[i]); continue
        a, b, c = p[(i - 1) % m], p[i], p[(i + 1) % m]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); k = min(R[i], lu * 0.49, lv * 0.49)
        if k < 1e-6: out.append(b); continue
        s, e = b + u / lu * k, b + v / lv * k
        for t in np.linspace(0, 1, seg + 1): out.append((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e)
    return np.array(out)
def reamostra(p, n, fech=False):
    q = np.concatenate([p, p[:1]]) if fech else p; d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); t = np.linspace(0, d[-1], n + 1 if fech else n); t = t[:-1] if fech else t
    return np.stack([np.interp(t, d, q[:, k]) for k in range(q.shape[1])], 1)
def ret(w, h, r=0.0, seg=3): # secao retangular com cantos redondos (sentido anti-horario)
    w, h = w / 2, h / 2; r = min(r, w * .999, h * .999)
    if r <= 0: return np.array([[w, -h], [w, h], [-w, h], [-w, -h]])
    o = []
    for cx, cy, a0 in ((w - r, h - r, 0), (-w + r, h - r, pi / 2), (-w + r, -h + r, pi), (w - r, -h + r, 1.5 * pi)):
        for a in np.linspace(a0, a0 + pi / 2, seg + 1): o.append([cx + r * cos(a), cy + r * sin(a)])
    return np.array(o)
def circ(r, n=10): a = np.linspace(0, 2 * pi, n, endpoint=False); return np.stack([np.cos(a) * r, np.sin(a) * r], 1)

def varrer(C, S, ref=(0, 1, 0), fech=False, tampas=True, esc=None):
    """leva a secao S (m,2) pela curva C (n,3). ref = direcao do 2o eixo da secao (constante ou por ponto)"""
    C = np.asarray(C, float); n = len(C); T = norm(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if fech else norm(np.gradient(C, axis=0))
    R = np.broadcast_to(np.asarray(ref, float), C.shape); A = norm(np.cross(R, T)); B = np.cross(T, A)
    e = np.ones(n) if esc is None else np.asarray(esc, float); e = e[:, None] if e.ndim == 1 else e; e = np.broadcast_to(e, (n, 2))
    P = C[:, None] + S[None, :, :1] * A[:, None] * e[:, None, :1] + S[None, :, 1:] * B[:, None] * e[:, None, 1:]
    V, F = grade(P, fech, True, vira=True)
    if tampas and not fech:
        m = len(S)
        for k, inv in ((0, True), (n - 1, False)):
            c = P[k].mean(0); i0 = len(V); V = np.concatenate([V, P[k], c[None]]); a = np.arange(m); t = np.stack([a, (a + 1) % m, np.full(m, m)], 1); F = np.concatenate([F, (t[:, ::-1] if inv else t) + i0])
    return V, F
def tubo(C, r, n=8, fech=False, tampas=True):
    C = np.asarray(C, float); T = norm(np.gradient(C, axis=0)); up = np.zeros_like(C); u = V3(0, 1, 0) if abs(T[0][1]) < 0.9 else V3(1, 0, 0)
    for i in range(len(C)): u = u - T[i] * (u @ T[i]); u = u / np.linalg.norm(u); up[i] = u
    return varrer(C, circ(1, n), up, fech, tampas, esc=np.broadcast_to(np.asarray(r, float), len(C)))
def torno(perfil, n=24, eixo='y'): # perfil [(raio, altura)], de baixo para cima
    p = np.asarray(perfil, float); a = np.linspace(0, 2 * pi, n, endpoint=False)
    P = np.stack([np.cos(a)[:, None] * p[None, :, 0], np.broadcast_to(p[None, :, 1], (n, len(p))), -np.sin(a)[:, None] * p[None, :, 0]], -1)
    V, F = grade(P, True, False); F = F[(np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-12)]
    R = {'y': np.eye(3), 'x': np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]]), 'z': np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]])}[eixo]
    return V @ R.T, F
def caixa(w, h, d, r=0.004, seg=2):
    """caixa com as arestas redondas, centrada"""
    r = min(r, w * .49, h * .49, d * .49); n = seg + 1; pts = []; 
    a = np.linspace(-pi / 4, pi / 4, 2 * seg + 1); t = np.tan(a)
    F = []; V = []
    k = np.concatenate([-1 + 0 * t[:0], t]) # -1..1
    # cada face do cubo unitario, com vertices so nos cantos
    L = np.concatenate([[-1.0], [-1.0], [1.0], [1.0]]); 
    g = np.linspace(0, pi / 4, seg + 1); ta = np.tan(g)
    lin = [(-1, -x) for x in ta[::-1]] + [(1, x) for x in ta]
    m = len(lin); H = np.array([w / 2 - r, h / 2 - r, d / 2 - r])
    for ax in range(3):
        for sg in (1, -1):
            u, v = (ax + 1) % 3, (ax + 2) % 3; P = np.zeros((m, m, 3))
            for i, (si, ti) in enumerate(lin):
                for j, (sj, tj) in enumerate(lin):
                    n3 = np.zeros(3); n3[ax] = sg; n3[u] = ti; n3[v] = tj; n3 /= np.linalg.norm(n3)
                    c = np.zeros(3); c[ax] = sg * H[ax]; c[u] = si * H[u]; c[v] = sj * H[v]; P[i, j] = c + n3 * r
            q = grade(P, vira=sg < 0); V.append(q[0]); F.append(q[1])
    return junta(*zip(V, F))
def almofada(w, h, d, n=2.6, nu=28, nv=18, topo=None): # superelipsoide (estofado)
    a = np.linspace(0, 2 * pi, nu, endpoint=False); b = np.linspace(-pi / 2, pi / 2, nv); p = lambda x: np.sign(x) * np.abs(x) ** (2 / n)
    P = np.stack([p(np.cos(b))[None] * p(np.cos(a))[:, None] * w / 2, np.broadcast_to(p(np.sin(b))[None] * h / 2, (nu, nv)), -p(np.cos(b))[None] * p(np.sin(a))[:, None] * d / 2], -1)
    return grade(P, True, False)
def poligono(pts, z_de, vira=False): # tampa de poligono convexo ou estrelado, por leque a partir do centro
    p = np.asarray([z_de(*q) for q in pts], float); c = p.mean(0); n = len(p); a = np.arange(n); f = np.stack([a, (a + 1) % n, np.full(n, n)], 1); return np.concatenate([p, c[None]]), (f[:, ::-1] if vira else f)

def solda(V, F, e=1e-5):
    k = np.round(V / e).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); F = inv[F]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); return V[i], F[ok]
def normais(V, F, ang=38):
    """normal por canto, juntando so as faces vizinhas com angulo menor que ang. devolve (V2, N2, F2) ja separados"""
    V, F = solda(V, F); a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; fn = np.cross(b - a, c - a); ar = np.linalg.norm(fn, axis=1); ok = ar > 1e-12; F = F[ok]; fn = fn[ok] / ar[ok][:, None]; ar = ar[ok]
    m = len(F); cv = F.reshape(-1); cf = np.repeat(np.arange(m), 3)
    def angs(i): p, q, r = V[F[:, i]], V[F[:, (i + 1) % 3]], V[F[:, (i + 2) % 3]]; return np.arccos(np.clip((norm(q - p) * norm(r - p)).sum(1), -1, 1))
    w = np.stack([angs(0), angs(1), angs(2)], 1).reshape(-1) * np.sqrt(ar[cf])
    o = np.argsort(cv, kind='stable'); cvs = cv[o]; ini = np.searchsorted(cvs, np.arange(len(V))); fim = np.searchsorted(cvs, np.arange(len(V)), 'right'); N = np.zeros((3 * m, 3)); lim = cos(radians(ang))
    val = fim - ini
    for g in np.unique(val):
        if g == 0: continue
        vs = np.nonzero(val == g)[0]; C = o[ini[vs][:, None] + np.arange(g)]; fnC = fn[cf[C]]; D = np.einsum('aik,ajk->aij', fnC, fnC) >= lim; N[C.reshape(-1)] = np.einsum('aij,ajk->aik', D * w[C][:, None, :], fnC).reshape(-1, 3)
    N = norm(N); k = np.concatenate([cv[:, None], np.round(N * 400).astype(np.int64)], 1); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    return V[cv[i]], N[i], inv.reshape(-1, 3)
