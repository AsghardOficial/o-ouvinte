# subdivisao Catmull-Clark em numpy, levando junto uv (por canto) e atributos por vertice (pesos)
import numpy as np
def subdividir(V, F, UV, FUV, A=None, dureza=None):
    # F: quads (n,4); triangulos vem com o ultimo indice repetido
    n = len(V); tri = F[:, 3] == F[:, 0]
    if tri.any() or (F[:, 3] == F[:, 2]).any():
        raise ValueError('so quads')
    m = len(F); fc = V[F].mean(1); X = V if A is None else np.concatenate([V, A], 1)
    fcX = X[F].mean(1)
    e = np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2); es = np.sort(e, 1)
    u, inv, cont = np.unique(es, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel()
    ne = len(u); soma = np.zeros((ne, X.shape[1])); np.add.at(soma, inv, fcX[np.repeat(np.arange(m), 4)])
    borda = cont != 2; med = X[u].mean(1); eP = np.where(borda[:, None], med, (X[u].sum(1) + soma) / 4.0)
    # vertices
    nF = np.bincount(F.ravel(), minlength=n).astype(float); sF = np.zeros_like(X); np.add.at(sF, F.ravel(), np.repeat(fcX, 4, 0))
    nE = np.bincount(u.ravel(), minlength=n).astype(float); sE = np.zeros_like(X); np.add.at(sE, u.ravel(), np.repeat(med, 2, 0))
    k = np.maximum(nF, 1)[:, None]; vP = (sF / k + 2 * sE / np.maximum(nE, 1)[:, None] + (k - 3) * X) / k
    bV = np.zeros(n, bool); bV[u[borda].ravel()] = True
    nB = np.bincount(u[borda].ravel(), minlength=n); sB = np.zeros_like(X); np.add.at(sB, u[borda].ravel(), np.repeat(med[borda], 2, 0))
    ok = bV & (nB == 2); vP[ok] = (sB[ok] / 2 + X[ok]) / 2; vP[bV & ~ok] = X[bV & ~ok]; vP[nF == 0] = X[nF == 0]
    X2 = np.concatenate([vP, eP, fcX]); ie = n + inv.reshape(-1, 4); ifc = n + ne + np.arange(m)
    F2 = np.concatenate([np.stack([F[:, j], ie[:, j], ifc, ie[:, j - 1]], 1) for j in range(4)])
    # uv: linear por canto, com a mesma regra dentro de cada ilha (vertices suavizados so no miolo da ilha)
    UV2, FUV2 = _uv(UV, FUV)
    return X2[:, :3], F2, UV2, FUV2, (None if A is None else X2[:, 3:])
def _uv(UV, F):
    n = len(UV); m = len(F); fc = UV[F].mean(1)
    e = np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2); u, inv, cont = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); inv = inv.ravel()
    ne = len(u); s = np.zeros((ne, 2)); np.add.at(s, inv, fc[np.repeat(np.arange(m), 4)]); b = cont != 2; med = UV[u].mean(1)
    eP = np.where(b[:, None], med, (UV[u].sum(1) + s) / 4)
    nF = np.bincount(F.ravel(), minlength=n).astype(float); sF = np.zeros((n, 2)); np.add.at(sF, F.ravel(), np.repeat(fc, 4, 0))
    nE = np.bincount(u.ravel(), minlength=n).astype(float); sE = np.zeros((n, 2)); np.add.at(sE, u.ravel(), np.repeat(med, 2, 0))
    k = np.maximum(nF, 1)[:, None]; vP = (sF / k + 2 * sE / np.maximum(nE, 1)[:, None] + (k - 3) * UV) / k
    bV = np.zeros(n, bool); bV[u[b].ravel()] = True; vP[bV | (nF == 0)] = UV[bV | (nF == 0)]
    ie = n + inv.reshape(-1, 4); ifc = n + ne + np.arange(m)
    return np.concatenate([vP, eP, fc]), np.concatenate([np.stack([F[:, j], ie[:, j], ifc, ie[:, j - 1]], 1) for j in range(4)])
def so(F, FUV, V, UV, faces, A=None):
    # recorta um pedaco da malha (reindexa)
    f = F[faces]; fu = FUV[faces]; iv, f2 = np.unique(f, return_inverse=True); iu, fu2 = np.unique(fu, return_inverse=True)
    return V[iv], f2.reshape(-1, 4), UV[iu], fu2.reshape(-1, 4), (None if A is None else A[iv]), iv
def normais(V, F):
    a = V[F[:, 2]] - V[F[:, 0]]; b = V[F[:, 3]] - V[F[:, 1]]; fn = np.cross(a, b); N = np.zeros_like(V)
    for j in range(4): np.add.at(N, F[:, j], fn)
    return N / np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]
