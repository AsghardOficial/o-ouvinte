# caixotes.py — mede as pecas modeladas (npz): caixas de colisao sugeridas e a versao simples (poucas caixas coloridas) para celular fraco
# python3 tools/moveis/caixotes.py medir <pasta...>            -> imprime tamanho e colisao de cada peca
# python3 tools/moveis/caixotes.py simples <saida.js> <lista de nomes, um por linha> <pasta...>  -> escreve motor/56_cheia_dados.js
import sys, os, json, numpy as np
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
BASE = dict(madeira='#4a3020', clara='#6e5236', velha='#7a5a3c', casca='#5a4634', tijolos='#7a4a36', cimento='#8a857a', terra='#3a2c1e', fundido='#6a6660', cromado='#75736f', latao='#574322', dourado='#4e3819', couro='#6a4a34', marmore='#8c8678', azulejo='#a9a69a', papelaoV='#8a6a45', papelao='#8a6a45', preto='#0c0b0a', escuro='#0c0a09', espelhado='#4a5254', espelho='#30383c', vidro=None, barro='#5a2612', quadro='#3a3026', louca='#d8d4c8', metal='#5c5650', lata='#7a3d22')
srgb = lambda c: (lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4))(np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255.)
hexa = lambda l: '%02x%02x%02x' % tuple(int(round(float(np.clip(v, 0, 1)) * 255)) for v in np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 1e-6, 1) ** (1 / 2.4) - .055))
_f = {}
def folha(n):
    if n not in _f:
        from PIL import Image
        man = json.load(open(os.path.join(RAIZ, 'assets/manifesto.json'))); q = next((man[k][n] for k in ('casa', 'moveis') if n in man.get(k, {})), None); a = np.asarray(Image.open(os.path.join(RAIZ, 'assets/moveis', q['1k'][0])).convert('RGB').resize((256, 256)), float) / 255; _f[n] = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    return _f[n]
DA = {'atlas': 'folha', 'papel': 'folha', 'laca': 'folha', 'atlas2': 'folha2', 'papel2': 'folha2', 'laca2': 'folha2', 'espelhado': 'folha2', 'atlas5': 'folha5', 'papel5': 'folha5', 'laca5': 'folha5', 'gav4': 'folha4', 'quadro': 'quadros'}
def ler(nome, pastas):
    for p in pastas:
        a = os.path.join(p, nome + '.npz')
        if os.path.exists(a): break
    else: raise SystemExit('nao achei ' + nome)
    d = np.load(a); piv = {s.split('=')[0]: [float(x) for x in s.split('=')[1].split(',')] for s in d['pontos'].tolist() if s}; P = []
    for i in range(int(d['n'])):
        g, m, at = str(d[f'{i}_g']).split('|'); V = d[f'{i}_V'].astype(float) + (np.array(piv.get(g, [0, 0, 0])) if g != 'fixo' else 0); F = d[f'{i}_F']; C = d[f'{i}_C'].astype(float); U = d[f'{i}_U']; b = m.split(':')[0]
        if b in DA: t = folha(DA[b]); uv = U % 1.; T = t[np.clip(((1 - uv[:, 1]) * 256).astype(int), 0, 255), np.clip((uv[:, 0] * 256).astype(int), 0, 255)]
        elif b == 'tecido' and ':' in m: T = srgb(m.split(':')[1])[None]
        else: T = srgb(BASE.get(b) or '#ffffff')[None]
        P.append((g, b, V, F, np.clip(C, 0, 1) * T))
    return P
def pontos(P, passo=.02): # amostra a superficie
    R = np.random.default_rng(1); S = []
    for g, m, V, F, C in P:
        a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; n = np.maximum(1, np.ceil(ar / passo ** 2 * 2)).astype(int); i = np.repeat(np.arange(len(F)), n); u, v = R.random(len(i)), R.random(len(i)); k = u + v > 1; u[k], v[k] = 1 - u[k], 1 - v[k]; S.append(a[i] + (b - a)[i] * u[:, None] + (c - a)[i] * v[:, None])
    return np.concatenate(S)
def colisao(P, y0=.10, y1=1.30, cel=.04, maxr=3):
    T_ = pontos(P); S = T_[(T_[:, 1] > y0) & (T_[:, 1] < y1)]
    if len(S) < 5: return [], 0
    lo = S.min(0) - cel; I = ((S - lo) / cel).astype(int); n = I.max(0) + 2; M = np.zeros((n[0], n[2]), int); np.add.at(M, (I[:, 0], I[:, 2]), 1); M = ndimage.binary_fill_holes(ndimage.binary_closing(np.pad(M > 0, 3), iterations=2))[3:-3, 3:-3]; falta = M.copy(); R_ = []
    for _ in range(maxr): # maior retangulo que cobre o que falta quase sem sobrar
        best = None; H = np.zeros(M.shape[1], int); A = np.pad(np.cumsum(np.cumsum(M, 0), 1), ((1, 0), (1, 0))); B = np.pad(np.cumsum(np.cumsum(falta, 0), 1), ((1, 0), (1, 0))); xs = np.nonzero(falta.any(1))[0]; zs = np.nonzero(falta.any(0))[0]
        if not len(xs): break
        gx = np.unique(np.linspace(xs[0], xs[-1] + 1, min(16, xs[-1] - xs[0] + 2)).astype(int)); gz = np.unique(np.linspace(zs[0], zs[-1] + 1, min(16, zs[-1] - zs[0] + 2)).astype(int))
        for i, a in enumerate(gx):
            for b in gx[i + 1:]:
                for j, c in enumerate(gz):
                    for d in gz[j + 1:]:
                        ar = (b - a) * (d - c); dentro = A[b, d] - A[a, d] - A[b, c] + A[a, c]; novo = B[b, d] - B[a, d] - B[b, c] + B[a, c]; q = novo - 1.4 * (ar - dentro)
                        if best is None or q > best[0]: best = (q, a, b, c, d)
        q, a, b, c, d = best
        if q < max(6, M.sum() * .06): break
        falta[a:b, c:d] = False; x0, x1, z0, z1 = lo[0] + a * cel, lo[0] + b * cel, lo[2] + c * cel, lo[2] + d * cel; q_ = T_[(T_[:, 0] >= x0) & (T_[:, 0] < x1) & (T_[:, 2] >= z0) & (T_[:, 2] < z1)][:, 1]; topo = np.percentile(q_, 99.5) if len(q_) else y1; R_.append([round((x0 + x1) / 2, 2), round((z0 + z1) / 2, 2), round((x1 - x0) / 2 - .01, 2), round((z1 - z0) / 2 - .01, 2), 0, round(topo, 2)])
    return R_, 1 - falta.sum() / max(1, M.sum())
def simples(P, maxc=12): # caixas pelas partes soltas do modelo (tampo, perna, gaveta...), as que mais aparecem
    K = []
    for g, m, V, F, C in P:
        if m.startswith('vidro'): continue
        _, inv = np.unique(np.round(V, 4), axis=0, return_inverse=True); inv = inv.reshape(-1); f = inv[F]; n = inv.max() + 1; q, lab = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (n, n)), directed=False); lf = lab[f[:, 0]]
        for k in range(q):
            t = F[lf == k]
            if not len(t): continue
            v = V[t.reshape(-1)]; a, b, c = V[t[:, 0]], V[t[:, 1]], V[t[:, 2]]; ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; cor = (C[t].mean(1) * ar[:, None]).sum(0) / max(ar.sum(), 1e-9); lo, hi = v.min(0), v.max(0); e = np.maximum(hi - lo, .004); ac = 2 * (e[0] * e[1] + e[1] * e[2] + e[0] * e[2]); K.append([ar.sum(), ac, lo, hi, cor, 1 if m in ('madeira', 'clara', 'velha') else 0, t, V])
    # peca torta e fina: vira tres pedacos ao longo do comprimento
    K2 = []
    for q in K:
        e = q[3] - q[2]
        if q[0] < q[1] * .32 and e.max() > .25 and len(q[6]) > 3:
            ax = int(np.argmax(e)); cen = q[7][q[6]].mean(1)[:, ax]; cs = np.linspace(q[2][ax], q[3][ax], 4); T_ = q[7][q[6]]
            for a, b in zip(cs[:-1], cs[1:]):
                pts = [];
                for i, j in ((0, 1), (1, 2), (2, 0)):
                    A_, B_ = T_[:, i], T_[:, j]; d = B_[:, ax] - A_[:, ax]; d = np.where(np.abs(d) < 1e-9, 1e-9, d)
                    for c in (a, b): t = (c - A_[:, ax]) / d; ok = (t >= 0) & (t <= 1); pts.append(A_[ok] + (B_ - A_)[ok] * t[ok, None])
                    ok = (A_[:, ax] >= a) & (A_[:, ax] <= b); pts.append(A_[ok])
                pts = np.concatenate(pts)
                if len(pts) > 2: K2.append([q[0] / 3, q[1] / 3, pts.min(0), pts.max(0), q[4], q[5]])
        else: K2.append(q[:6])
    K2.sort(key=lambda q: -q[0]); esc = []
    for q in K2:
        lo, hi = q[2], np.maximum(q[3], q[2] + .006); vol = np.prod(hi - lo)
        if any(np.prod(np.maximum(np.minimum(hi, h2) - np.maximum(lo, l2), 0)) > .75 * vol for l2, h2, *_ in esc): continue
        esc.append((lo, hi, q[4], q[5]))
        if len(esc) >= maxc: break
    return [[int(b[3]), hexa(b[2] ** .92)] + [int(round(v * 100)) for v in b[0]] + [int(round(v * 100)) for v in b[1]] for b in esc]
if __name__ == '__main__':
    if sys.argv[1] == 'medir':
        nomes = sorted({f[:-4] for p in sys.argv[2:] for f in os.listdir(p) if f.endswith('.npz')})
        for n in nomes:
            P = ler(n, sys.argv[2:]); V = np.concatenate([p[2] for p in P]); r, q = colisao(P); print(f'"{n}": {json.dumps(r)}, // {len(V)}v x {V[:, 0].min():.2f}..{V[:, 0].max():.2f} y {V[:, 1].min():.2f}..{V[:, 1].max():.2f} z {V[:, 2].min():.2f}..{V[:, 2].max():.2f} cobre {q:.2f}')
    else:
        saida, lista, pastas = sys.argv[2], sys.argv[3], sys.argv[4:]; D = {}
        for n in open(lista).read().split(): D[n] = simples(ler(n, pastas))
        tx = ',\n'.join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in D.items()); open(saida, 'w').write('// 56_cheia_dados.js — GERADO por tools/moveis/caixotes.py: a versao simples das pecas da casa cheia (celular fraco ou sem internet)\n// cada caixa: [madeira?, cor, x0, y0, z0, x1, y1, z1] em centimetros da peca\nJ.CHEIA_SIMPLES = {\n' + tx + '\n};\n'); print(len(D), 'pecas', len(tx), 'bytes', sum(len(v) for v in D.values()), 'caixas')
