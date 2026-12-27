"""Biblioteca de escultura: formas suaves (campos de distancia) -> malha organica com ossos, cores e oclusao.

Cada Parte e uma lista de primitivas (capsula conica, elipsoide, caixa, anel) somadas ou subtraidas com
fusao suave. A malha sai por marching cubes, recebe relevo (dobras, la, faixas), e e simplificada mantendo
as normais da versao densa. Os pesos dos ossos vem da distancia ate as primitivas de cada osso.
"""
import numpy as np
from numba import njit, prange
from skimage import measure
from scipy.spatial import cKDTree
import fast_simplification

DET = 1.
CAP, ELI, CX, TOR = 0, 1, 2, 3
SOMA, TIRA = 0, 1


def norm(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) + 1e-12)


def rot_xyz(rx, ry, rz):
    rx, ry, rz = np.radians([rx, ry, rz])
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Y @ X @ Z


def base_y(d, frente=(0, 0, 1)):
    """Matriz cujo eixo Y e d e cujo Z fica o mais perto possivel de `frente`."""
    y = norm(d)
    f = np.asarray(frente, float)
    z = f - y * f.dot(y)
    if np.linalg.norm(z) < 1e-4:
        f = np.array([1.0, 0, 0])
        z = f - y * f.dot(y)
    z = norm(z)
    x = np.cross(y, z)
    return np.stack([x, y, z], axis=1)


# colunas: 0 tipo 1 op 2 k 3 cx 4 cy 5 cz 6..14 R(linha a linha) 15 p0 16 p1 17 p2 18 p3 19 sx 20 sz 21 raio_envolvente
# 22 fator: quanto a distancia aproximada pode ser menor que a real (pecas achatadas)
NCOL = 23


@njit(fastmath=True, cache=True)
def _prim(P, x, y, z):
    dx, dy, dz = x - P[3], y - P[4], z - P[5]
    qx = P[6] * dx + P[9] * dy + P[12] * dz
    qy = P[7] * dx + P[10] * dy + P[13] * dz
    qz = P[8] * dx + P[11] * dy + P[14] * dz
    t = int(P[0])
    if t == 0:
        sx, sz = P[19], P[20]
        qx /= sx
        qz /= sz
        h2 = P[15]
        r1, r2 = P[16], P[17]
        qy += h2 * 0.5
        rr = np.sqrt(qx * qx + qz * qz)
        b = (r1 - r2) / max(h2, 1e-6)
        if b > 0.999:
            b = 0.999
        if b < -0.999:
            b = -0.999
        a = np.sqrt(1 - b * b)
        kk = -b * rr + a * qy
        if kk < 0:
            d = np.sqrt(rr * rr + qy * qy) - r1
        elif kk > a * h2:
            d = np.sqrt(rr * rr + (qy - h2) ** 2) - r2
        else:
            d = rr * a + qy * b - r1
        return d * min(1.0, min(sx, sz))
    if t == 1:
        ax, ay, az = qx / P[15], qy / P[16], qz / P[17]
        k0 = np.sqrt(ax * ax + ay * ay + az * az)
        bx, by, bz = ax / P[15], ay / P[16], az / P[17]
        k1 = np.sqrt(bx * bx + by * by + bz * bz)
        if k1 < 1e-9:
            return -min(P[15], min(P[16], P[17]))
        return k0 * (k0 - 1.0) / k1
    if t == 2:
        r = P[18]
        ex, ey, ez = abs(qx) - P[15] + r, abs(qy) - P[16] + r, abs(qz) - P[17] + r
        ox, oy, oz = max(ex, 0.0), max(ey, 0.0), max(ez, 0.0)
        return np.sqrt(ox * ox + oy * oy + oz * oz) + min(max(ex, max(ey, ez)), 0.0) - r
    # anel no plano XZ
    l = np.sqrt((qx / P[19]) ** 2 + (qz / P[20]) ** 2) - P[15]
    return np.sqrt(l * l + qy * qy) - P[16]


@njit(fastmath=True, cache=True)
def _campo(Ps, x, y, z):
    d = 1e3
    for i in range(Ps.shape[0]):
        P = Ps[i]
        k = P[2]
        dx, dy, dz = x - P[3], y - P[4], z - P[5]
        lim = np.sqrt(dx * dx + dy * dy + dz * dz) - P[21]
        if P[1] == 0:
            if lim * P[22] > d + k:
                continue
            e = _prim(P, x, y, z)
            h = max(k - abs(d - e), 0.0)
            d = min(d, e) - (h * h * 0.25 / k if k > 0 else 0.0)
        else:
            if lim * P[22] > k - d:
                continue
            e = -_prim(P, x, y, z)
            h = max(k - abs(d - e), 0.0)
            d = max(d, e) + (h * h * 0.25 / k if k > 0 else 0.0)
    return d


@njit(parallel=True, fastmath=True, cache=True)
def campo_grade(Ps, o, s, nx, ny, nz):
    V = np.empty((nx, ny, nz), np.float32)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                V[i, j, k] = _campo(Ps, o[0] + i * s, o[1] + j * s, o[2] + k * s)
    return V


@njit(parallel=True, fastmath=True, cache=True)
def campo_pontos(Ps, X):
    n = X.shape[0]
    D = np.empty(n)
    for i in prange(n):
        D[i] = _campo(Ps, X[i, 0], X[i, 1], X[i, 2])
    return D


@njit(parallel=True, fastmath=True, cache=True)
def dist_prims(Ps, X):
    n, m = X.shape[0], Ps.shape[0]
    D = np.empty((n, m), np.float32)
    for i in prange(n):
        for j in range(m):
            D[i, j] = _prim(Ps[j], X[i, 0], X[i, 1], X[i, 2])
    return D


class Mat:
    """Material: cor (sRGB hex), aspereza, metal, brilho proprio (0..1) e tipo (usado no shader)."""
    def __init__(self, tipo, cor, asp=.8, metal=0., luz=0.):
        self.tipo, self.asp, self.metal, self.luz = tipo, asp, metal, luz
        self.cor = np.array([int(cor[i:i + 2], 16) for i in (1, 3, 5)], float) / 255


class Parte:
    def __init__(self, nome, res=.006, suave_osso=.022, suave_cor=.004):
        self.nome, self.res, self.so, self.sc = nome, res, suave_osso, suave_cor
        self.P, self.osso, self.mat = [], [], []

    def _add(self, tipo, op, k, c, R, p, sx, sz, raio, osso, mat):
        L = np.zeros(NCOL)
        L[0], L[1], L[2] = tipo, op, max(k, 1e-5)
        L[3:6] = c
        L[6:15] = np.asarray(R).reshape(-1)
        L[15:15 + len(p)] = p
        L[19], L[20], L[21] = sx, sz, raio
        L[22] = min(1., sx, sz) if tipo in (CAP, TOR) else (min(p) / max(p) if tipo == ELI else 1.)
        self.P.append(L)
        self.osso.append(osso)
        self.mat.append(mat)
        return self

    def cap(self, a, b, ra, rb, osso, mat, k=.02, op=SOMA, chato=(1, 1), frente=(0, 0, 1)):
        a, b = np.asarray(a, float), np.asarray(b, float)
        h = np.linalg.norm(b - a)
        R = base_y(b - a, frente)
        return self._add(CAP, op, k, (a + b) / 2, R, [h, ra, rb], chato[0], chato[1],
                         h / 2 + max(ra, rb) * max(1, *chato), osso, mat)

    def eli(self, c, r, osso, mat, k=.02, op=SOMA, rot=(0, 0, 0), R=None):
        if R is None:
            R = rot_xyz(*rot)
        return self._add(ELI, op, k, np.asarray(c, float), R, list(r), 1, 1, max(r), osso, mat)

    def cx(self, c, h, osso, mat, raio=.01, k=.02, op=SOMA, rot=(0, 0, 0), R=None):
        if R is None:
            R = rot_xyz(*rot)
        return self._add(CX, op, k, np.asarray(c, float), R, [h[0], h[1], h[2], raio], 1, 1,
                         float(np.linalg.norm(h)), osso, mat)

    def tor(self, c, R0, r, osso, mat, k=.01, op=SOMA, rot=(0, 0, 0), R=None, chato=(1, 1)):
        if R is None:
            R = rot_xyz(*rot)
        return self._add(TOR, op, k, np.asarray(c, float), R, [R0, r], chato[0], chato[1],
                         R0 * max(1, *chato) + r, osso, mat)

    def tubo(self, pts, raios, osso, mat, k=.012, op=SOMA, chato=(1, 1), frente=(0, 0, 1)):
        for i in range(len(pts) - 1):
            o = osso[i] if isinstance(osso, (list, tuple)) else osso
            self.cap(pts[i], pts[i + 1], raios[i], raios[i + 1], o, mat, k, op, chato, frente)
        return self

    def espelhar(self, inicio=0):
        """Copia para o lado direito (x negativo) as primitivas da posicao `inicio` em diante."""
        M = np.diag([-1., 1, 1])
        n = len(self.P)
        for i in range(inicio, n):
            L = self.P[i].copy()
            L[3] = -L[3]
            R = L[6:15].reshape(3, 3)
            L[6:15] = (M @ R @ M).reshape(-1)
            self.P.append(L)
            o = self.osso[i]
            self.osso.append(o[:-1] + 'R' if o.endswith('L') else o)
            self.mat.append(self.mat[i])
        return self

    @property
    def Ps(self):
        return np.array(self.P)

    def limites(self, folga=.03):
        Ps = self.Ps
        s = Ps[Ps[:, 1] == SOMA]
        lo = (s[:, 3:6] - s[:, 21:22]).min(0) - folga
        hi = (s[:, 3:6] + s[:, 21:22]).max(0) + folga
        return lo, hi

    def malhar(self, alvo, ossos, relevo=None, campo_ao=None, pos_cor=None, corte=None, suavizar=0, uvf=None):
        Ps = self.Ps
        lo, hi = self.limites()
        n = np.ceil((hi - lo) / self.res).astype(int) + 1
        V = campo_grade(Ps, lo, self.res, *[int(i) for i in n])
        v, f, _, _ = measure.marching_cubes(V, 0.0, allow_degenerate=False)
        v = v * self.res + lo
        # orientacao para fora
        e = 1e-3
        def grad(X):
            return np.stack([campo_pontos(Ps, X + np.eye(3)[a] * e) - campo_pontos(Ps, X - np.eye(3)[a] * e)
                             for a in range(3)], 1)
        N = grad(v)
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        t = v[f]
        fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        if (fn * N[f].mean(1)).sum() < 0:
            f = f[:, ::-1]
        # aproxima da superficie exata
        for _ in range(2):
            v = v - N * campo_pontos(Ps, v)[:, None] * .9
        D = dist_prims(Ps, v)
        W = self._pesos(D, ossos, v)
        C, M = self._cores(D)
        if relevo is not None:
            v2, C, M = relevo(v, N, C, M)
            v = v2
            N = normais(v, f)
        if pos_cor is not None:
            C, M = pos_cor(v, N, C, M)
        if suavizar:
            v = taubin(v, f, suavizar)
            N = normais(v, f)
        ao = oclusao(campo_ao if campo_ao is not None else Ps, v, N)
        if corte is not None:
            f = f[corte(v)[f].all(1)]
        if len(f) > alvo:
            vd, fd = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32),
                                                  target_count=int(alvo), agg=4)
        else:
            vd, fd = compactar(v, f)
        tree = cKDTree(v)
        d, i = tree.query(vd, k=4)
        w = 1 / (d + 1e-5)
        w /= w.sum(1, keepdims=True)
        def leva(A):
            return (A[i] * w[..., None]).sum(1)
        Nd = leva(N)
        Nd /= np.linalg.norm(Nd, axis=1, keepdims=True) + 1e-12
        Wd = leva(W)
        Md = M[i[:, 0]].copy()
        Md[:, 1:] = leva(M)[:, 1:]
        return dict(nome=self.nome, v=vd.astype(float), n=Nd, f=fd.astype(np.int64), w=Wd, c=leva(C), m=Md,
                    ao=(ao[i] * w).sum(1),
                    uv=uvf(vd.astype(float)) if uvf else np.zeros((len(vd), 2)))

    def _pesos(self, D, ossos, v):
        nomes = list(ossos)
        W = np.zeros((D.shape[0], len(nomes)), np.float64)
        E = np.full((D.shape[0], len(nomes)), 1e3)
        for j, o in enumerate(self.osso):
            if self.P[j][1] == TIRA:
                continue
            b = nomes.index(o)
            E[:, b] = np.minimum(E[:, b], D[:, j])
        m = E.min(1, keepdims=True)
        W = np.exp(-(E - m) / self.so)
        W[E > m + self.so * 5] = 0
        # uma perna nunca puxa a pele da outra: so mistura bem no meio do corpo
        W0 = W.copy()
        for b, o in enumerate(nomes):
            if o[-1] in 'LR':
                W[:, b] *= np.clip((v[:, 0] if o[-1] == 'L' else -v[:, 0]) / .024 + .5, 0, 1)
        vazio = W.sum(1) < 1e-6
        W[vazio] = W0[vazio]
        return W / W.sum(1, keepdims=True)

    def _cores(self, D):
        A = np.abs(D) if False else D.copy()
        for j in range(D.shape[1]):
            if self.P[j][1] == TIRA:
                A[:, j] = np.where(np.abs(D[:, j]) < .0028, -1.0, 1e3) if self.mat[j] is not None else 1e3
        m = A.min(1, keepdims=True)
        w = np.exp(-(A - m) / self.sc)
        w /= w.sum(1, keepdims=True)
        cor = np.array([(mt.cor if mt else np.zeros(3)) for mt in self.mat])
        prop = np.array([[mt.tipo, mt.asp, mt.metal, mt.luz] if mt else [0, 1, 0, 0] for mt in self.mat], float)
        C = w @ cor
        M = w @ prop
        M[:, 0] = prop[A.argmin(1), 0]
        return C, M


def compactar(v, f):
    u, inv = np.unique(f, return_inverse=True)
    return v[u], inv.reshape(f.shape)


def normais(v, f):
    t = v[f]
    fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    N = np.zeros_like(v)
    for a in range(3):
        np.add.at(N, f[:, a], fn)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def taubin(v, f, n, a=.5, b=-.53):
    from scipy.sparse import coo_matrix, diags
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v),) * 2).tocsr()
    A.data[:] = 1
    A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(n):
        v = v + a * (A @ v - v)
        v = v + b * (A @ v - v)
    return v


def oclusao(Ps, v, n):
    occ = np.zeros(len(v))
    pesos = 0
    for h, p in ((.012, 1.0), (.03, .8), (.06, .6), (.11, .45), (.18, .3)):
        d = campo_pontos(Ps, v + n * h)
        occ += np.clip((h - d) / h, 0, 1) * p
        pesos += p
    return np.clip(1 - occ / pesos * 1.35, .12, 1)


# ------------------------------------------------------------------ ruido para relevos
def _hash(i, j, k, s=0):
    h = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFF) / 65535.0


def ruido(X, s=0):
    X = np.asarray(X, float)
    I = np.floor(X).astype(np.int64)
    F = X - I
    F = F * F * F * (F * (F * 6 - 15) + 10)
    r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (F[:, 0] if a else 1 - F[:, 0]) * (F[:, 1] if b else 1 - F[:, 1]) * (F[:, 2] if c else 1 - F[:, 2])
                r = r + w * _hash(I[:, 0] + a, I[:, 1] + b, I[:, 2] + c, s)
    return r * 2 - 1


def fbm(X, n=4, s=0):
    r, a, t = 0, .5, 0
    for i in range(n):
        r = r + a * ruido(np.asarray(X) * 2 ** i, s + i * 17)
        t += a
        a *= .5
    return r / t


# ------------------------------------------------------------------ malhas parametricas
def grade_uv(pos, ossos, peso, mat, nu, nv, fechar_u=True, nome='param', inverter=False, ao=1.):
    """pos: funcao (u,v) vetorizada -> (n,3); peso: funcao -> dict osso: peso (ou nome fixo)."""
    if DET < 1:
        nu, nv = max(5, int(round(nu * DET ** .5))), max(3, int(round(nv * DET ** .5)))
    u = np.linspace(0, 1, nu + 1)
    v = np.linspace(0, 1, nv + 1)
    U, V = np.meshgrid(u, v)
    U, V = U.ravel(), V.ravel()
    X = pos(U, V)
    f = []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            b, c, d = a + 1, a + nu + 1, a + nu + 2
            f += [(a, b, d), (a, d, c)]
    f = np.array(f)
    if inverter:
        f = f[:, ::-1]
    N = normais(X, f)
    if fechar_u:
        for j in range(nv + 1):
            a, b = j * (nu + 1), j * (nu + 1) + nu
            m = N[a] + N[b]
            N[a] = N[b] = m / (np.linalg.norm(m) + 1e-12)
    nomes = list(ossos)
    W = np.zeros((len(X), len(nomes)))
    if isinstance(peso, str):
        W[:, nomes.index(peso)] = 1
    else:
        W = peso(U, V, nomes)
    M = np.tile([mat.tipo, mat.asp, mat.metal, mat.luz], (len(X), 1)).astype(float)
    A = ao(U, V) if callable(ao) else np.full(len(X), float(ao))
    return dict(nome=nome, v=X, n=N, f=f, w=W, c=np.tile(mat.cor, (len(X), 1)), m=M, ao=A, uv=np.stack([U, V], 1))


def juntar(partes):
    r = {}
    base = 0
    F = []
    for p in partes:
        F.append(p['f'] + base)
        base += len(p['v'])
    for k in ('v', 'n', 'w', 'c', 'm', 'ao', 'uv'):
        r[k] = np.concatenate([p[k] for p in partes])
    r['f'] = np.concatenate(F)
    return r


def espelhar_malha(p, ossos):
    nomes = list(ossos)
    q = {k: (x.copy() if isinstance(x, np.ndarray) else x) for k, x in p.items()}
    q['v'][:, 0] *= -1
    q['n'][:, 0] *= -1
    q['f'] = q['f'][:, ::-1].copy()
    W = np.zeros_like(q['w'])
    for i, o in enumerate(nomes):
        d = o[:-1] + 'R' if o.endswith('L') else (o[:-1] + 'L' if o.endswith('R') else o)
        W[:, nomes.index(d)] += p['w'][:, i]
    q['w'] = W
    return q
