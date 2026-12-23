# O Ouvinte: gera a malha (3 niveis), o esqueleto, as texturas e os arquivos do jogo.
#   export MH_DADOS=.../makehuman/data ; python3 gerar.py pasta_de_trabalho [etapas]      etapas: malha uv nivel ao forno exporta instala
import sys, os, time, pickle, subprocess, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI); sys.path.insert(0, os.path.join(AQUI, '..', 'pessoa'))
import molde, rosto, corpo, dentes, cc
import scipy.sparse as sp
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import dijkstra
from molde import suave, N as uni, quat, quadro
OSSOS = ['quadril', 'tronco', 'peito', 'pescoco', 'cabeca', 'mandibula'] + ['or%d%s' % (k, L) for k in (1, 2, 3) for L in 'ED'] + [n + L for L in 'ED' for n in ('coxa', 'canela', 'pe', 'dpe')] + [n + L for L in 'ED' for n in ('ombro', 'ante', 't1', 't2', 'mao')] + ['f%d%s%d' % (f, L, k) for L in 'ED' for k in range(4) for f in (1, 2, 3)] + ['p%d%s' % (f, L) for L in 'ED' for f in (1, 2, 3)] + ['lin1', 'lin2', 'lin3']
IO = {n: i for i, n in enumerate(OSSOS)}
rot = lambda e, a: (lambda e, c, s: np.array([[c + e[0] ** 2 * (1 - c), e[0] * e[1] * (1 - c) - e[2] * s, e[0] * e[2] * (1 - c) + e[1] * s], [e[1] * e[0] * (1 - c) + e[2] * s, c + e[1] ** 2 * (1 - c), e[1] * e[2] * (1 - c) - e[0] * s], [e[2] * e[0] * (1 - c) - e[1] * s, e[2] * e[1] * (1 - c) + e[0] * s, c + e[2] ** 2 * (1 - c)]]))(uni(e), np.cos(a), np.sin(a))
def pesos(m, M, V, info, wo):  # pesos de cada vertice nos ossos do jogo (L0)
    W = m.WM; n = len(V); A = np.zeros((n, len(OSSOS))); y = V[:, 1]; P = V - m.T['cabeca']; add = lambda o, w: A.__setitem__((slice(None), IO[o]), A[:, IO[o]] + w); tr = sum(W[k] for k in ('pelve', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01'))
    a, b = m.T['pescoco'], m.T['cabeca']; e = b - a; t = ((V - a) @ e) / (e @ e); s1 = suave(-.30, .32, t); s2 = suave(.60, 1.08, t); q = 1 - suave(1.27, 1.62, y); pt = suave(1.56, 1.74, y) * (1 - suave(2.05, 2.18, y)); eixo = tr * (1 - s1 * (tr < .999)); nk = W['neck01'] + W['neck02'] + W['neck03'] + tr * s1 * (tr < .999)
    add('quadril', eixo * q); add('tronco', eixo * (1 - q) * (1 - pt)); add('peito', eixo * (1 - q) * pt); add('tronco', nk * (1 - s1)); add('pescoco', nk * s1 * (1 - s2)); add('cabeca', nk * s1 * s2)
    # mandibula: peso harmonico entre o labio de cima (0) e o de baixo (1); os cantos ficam no meio
    c = W['cabeca'] + W['mandibula']; v = np.full(n, np.nan); v[(c < .5) | (P[:, 1] > .028) | (P[:, 2] < -.012) | (wo > 0)] = 0
    v[(P[:, 1] < -.074) & (P[:, 2] > .062) & (np.abs(P[:, 0]) < .05)] = 1
    for k, l in enumerate(info['lacos']): l = np.array(l); v[l[1:19]] = 0; v[l[20:]] = 1; v[l[[0, 19]]] = .5
    livre = np.isnan(v); X = np.where(livre, 0, v)[:, None]; X = M.membrana(X, np.where(livre)[0].tolist(), 1)[:, 0]; v = np.where(livre, X, v).clip(0, 1); add('mandibula', c * v); add('cabeca', c * (1 - v))
    for L in 'ED':
        add('coxa' + L, W['coxa' + L]); add('canela' + L, W['canela' + L]); add('pe' + L, W['pe' + L]); add('dpe' + L, W['dpe' + L]); add('ombro' + L, W['ombro' + L]); add('mao' + L, W['mao' + L])
        u = -((V - m.T['ante' + L]) @ m.R['ante' + L])[:, 1] / .86; w = W['ante' + L]; k = np.interp(u, [.10, .42, .74, 1.0], [0, 1, 2, 3])
        for i, nm in enumerate(('ante', 't1', 't2', 'mao')): add(nm + L, w * np.clip(1 - np.abs(k - i), 0, 1))
        for f in (1, 2, 3):
            for j in range(4): add('f%d%s%d' % (f, L, j), W['f%d%s%d' % (f, L, j)])
            add('p%d%s' % (f, L), W['p%d%s' % (f, L)])
    return A / A.sum(1, keepdims=True)
def quadros(m):  # matriz de amarracao de cada osso: nome -> (posicao, orientacao)
    B = {}; T, R = m.T, m.R
    for n in OSSOS:
        if n in T: B[n] = (T[n], R[n])
    for L in 'ED':
        A = R['ante' + L].T @ R['mao' + L]; tau = np.arctan2(A[0, 2], A[0, 0])
        for i, n in enumerate(('t1', 't2')): f = (i + 1) / 3; c, s = np.cos(tau * f), np.sin(tau * f); B[n + L] = (T['ante' + L] - R['ante' + L][:, 1] * .86 * f, R['ante' + L] @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]))
    return B
# orelhas a mais: copias da orelha grande, menores, em leque atras e embaixo.   (osso, tamanho, lugar no espaco da cabeca (x para fora), gira para tras, cai para o lado, esticada)
LEQUE = {'E': [('or2E', .74, (.066, -.020, -.040), .62, .62, 1.12), ('or3E', .50, (.050, -.078, -.040), .95, 1.25, 1.15)], 'D': [('or2D', .66, (.067, -.028, -.034), .70, .74, 1.18), ('or3D', .54, (.047, -.088, -.046), 1.05, 1.15, .95)]}
def cria(): return molde.Molde(rosto=False, extra=[('head/head-fat-decr', .8)])
def etapa_malha(D):
    m = cria(); c = m.b['g'] == 0; m.F0 = m.b['f'][c]; FU = m.b['fuv'][c]; V = m.deforma(); M = rosto.Malha(m.F0, len(V)); V = corpo.alisa(m, M, V); P, info = rosto.esculpir0(m, V, M, V - m.T['cabeca']); print('avesso', info['virados'][:2])
    P, wE = rosto.orelha(m, M, P, 'E', dict(alto=1.04, largo=1.02, abre=.26, inclina=.06, tras=.42, rasgos=[(.70, .12, .34), (1.50, .08, .20), (2.15, .15, .26)])); P, wD = rosto.orelha(m, M, P, 'D', dict(alto=.92, largo=.96, abre=.16, inclina=.0, tras=.54, lobo=.62, rasgos=[(.10, .22, .42), (1.05, .10, .28), (1.80, .12, .30)]))
    V = P + m.T['cabeca']; A = pesos(m, M, V, info, wE + wD); B = quadros(m); cab = m.T['cabeca']
    for L, w in (('E', wE), ('D', wD)):
        s = -1 if L == 'E' else 1; base = cab + [s * .079, .010, .005]; i = IO['or1' + L]
        # a orelha dobra aos poucos a partir da linha onde nasce (distancia andando pela pele), sem esticar a dobra da bochecha
        e = np.unique(np.sort(np.stack([m.F0, np.roll(m.F0, -1, 1)], 2).reshape(-1, 2), 1), axis=0); c = np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1); g = sp.coo_matrix((np.r_[c, c], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(V),) * 2).tocsr(); b_ = np.unique(np.r_[e[(w[e[:, 0]] > .5) & (w[e[:, 1]] <= .5)][:, 0], e[(w[e[:, 1]] > .5) & (w[e[:, 0]] <= .5)][:, 1]]); k = (w > .5) * suave(.0, .062, dijkstra(g, indices=b_, min_only=True)); A *= (1 - k)[:, None]; A[:, i] += k; B['or1' + L] = (base, np.eye(3))
    # ---- rotulos e costuras
    F = m.F0; r = ['frente', 'costas', 'bracoE', 'bracoD', 'pernaE', 'pernaD', 'maoE', 'maoD', 'peE', 'peD', 'cabeca', 'orelhaE', 'orelhaD', 'boca', 'or2E', 'or3E', 'or2D', 'or3D', 'pano', 'cranio', 'pescoco']; ri = {n: i for i, n in enumerate(r)}; W = m.WM
    n = len(m.b['uv']); pai = np.arange(n)
    def acha(x):
        while pai[x] != x: pai[x] = pai[pai[x]]; x = pai[x]
        return x
    for q in FU.tolist():
        a = acha(q[0])
        for x in q[1:]: pai[acha(x)] = a
    il = np.unique(np.array([acha(x) for x in FU[:, 0]]), return_inverse=True)[1]; nome = {0: 'maoE', 3: 'maoD', 2: 'peE', 8: 'peD', 5: 'boca', 1: 'cabeca', 4: 'cabeca', 6: 'cabeca'}; lab = np.array([ri[nome.get(i, 'frente')] for i in il]); cen = V[F].mean(1); corpo_ = il == 7
    f = lambda k: k[F].mean(1); arm = {L: f(W['ombro' + L] + W['ante' + L] + W['mao' + L]) for L in 'ED'}; leg = {L: f(W['coxa' + L] + W['canela' + L] + W['pe' + L]) for L in 'ED'}; zc = np.interp(cen[:, 1], [1.1, 1.26, 1.44, 1.62, 1.74, 1.86, 1.98, 2.10, 2.22, 2.45], [.05, .05, .023, .018, 0, -.028, -.04, -.032, .0, .06])
    lab[corpo_ & (cen[:, 2] < zc)] = ri['costas']
    for L in 'ED': lab[corpo_ & (arm[L] > .5)] = ri['braco' + L]; lab[corpo_ & (leg[L] > .5)] = ri['perna' + L]
    q = cen - m.T['cabeca']; ca = lab == ri['cabeca']; lab[ca & ((q[:, 1] > .098) | (q[:, 2] < .012))] = ri['cranio']; lab[ca & (f(W['neck01'] + W['neck02'] + W['neck03']) > .5)] = ri['pescoco']; lab[ca & (q[:, 1] < -.085) & (q[:, 2] < .055)] = ri['pescoco']
    for L, w in (('E', wE), ('D', wD)): lab[f(w) > .55] = ri['orelha' + L]
    ea = np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2); eu = np.stack([FU, np.roll(FU, -1, 1)], 2).reshape(-1, 2); fi = np.repeat(np.arange(len(F)), 4); inv_ = ea[:, 0] > ea[:, 1]; ea[inv_] = ea[inv_][:, ::-1]; eu[inv_] = eu[inv_][:, ::-1]; o = np.lexsort((ea[:, 1], ea[:, 0])); ea, eu, fi = ea[o], eu[o], fi[o]; p1, p2 = np.arange(0, len(ea), 2), np.arange(1, len(ea), 2); assert (ea[p1] == ea[p2]).all()
    la, lb = lab[fi[p1]], lab[fi[p2]]; cortado = (eu[p1] != eu[p2]).any(1); tron = [ri['frente'], ri['costas']]; olho = np.isin(il[fi[p1]], (1, 4)) | np.isin(il[fi[p2]], (1, 4)); cost = (la != lb) | (cortado & ~olho & ~np.isin(la, tron) & ~np.isin(la, [ri['orelhaE'], ri['orelhaD']])); costuras = ea[p1][cost]
    pc = {'corpo': dict(V=V, F=F, A=A, lab=lab, cost=costuras)}
    # ---- leque de orelhas
    for L, w in (('E', wE), ('D', wD)):
        s = -1 if L == 'E' else 1; ff = w[F].max(1) > .5; iv, F2 = np.unique(F[ff], return_inverse=True); F2 = F2.reshape(-1, 4); Q = (V[iv] - cab) * [s, 1, 1]; A0 = np.array([.079, .020, .010]); q0 = Q - A0
        for osso, tam, lugar, tras, cai, alto in LEQUE[L]:
            q = q0 * [1, alto, 1]; q = q @ rot([0, 0, 1], -cai).T @ rot([0, 1, 0], tras).T * tam; fundo = 1 - suave(.0, .03, np.linalg.norm(q0, axis=1)); X = (np.asarray(lugar) + q) * [s, 1, 1] + cab; a = np.zeros((len(X), len(OSSOS))); k = suave(.010, .05, np.linalg.norm(q, axis=1)); a[:, IO[osso]] = k; a[:, IO['cabeca']] = 1 - k; pc[osso] = dict(V=X, F=F2, A=a, lab=np.full(len(F2), ri[osso]), cost=np.zeros((0, 2), int), fonte=np.where(ff)[0]); B[osso] = (cab + np.asarray(lugar) * [s, 1, 1], np.eye(3))
    # ---- calca rasgada: copia da pele da bacia e das coxas
    h = f(W['pelve'] + W['spine05'] + W['spine04'] + W['coxaE'] + W['coxaD'] + W['canelaE'] + W['canelaD']); g = corpo_ & (h > .5) & (cen[:, 1] < 1.56) & (cen[:, 1] > .26); iv, F2 = np.unique(F[g], return_inverse=True); F2 = F2.reshape(-1, 4); X = V[iv]; zf = np.where(cen[g][:, 1] > 1.08, zc[g], np.interp(cen[g][:, 1], [.26, .4, .62, .8, 1.08], [.030, .045, .055, .035, .02])); atras = cen[g][:, 2] < zf
    ee = np.sort(np.stack([F2, np.roll(F2, -1, 1)], 2).reshape(-1, 2), 1); ff = np.repeat(np.arange(len(F2)), 4); o = np.lexsort((ee[:, 1], ee[:, 0])); ee, ff = ee[o], ff[o]; ig = (ee[:-1] == ee[1:]).all(1); i1 = np.where(ig)[0]; cost = ee[i1][atras[ff[i1]] != atras[ff[i1 + 1]]]; pc['pano'] = dict(V=X, F=F2, A=A[iv], lab=np.full(len(F2), ri['pano']), cost=cost)
    # ---- dentes, gengiva e garras (nao mudam com o nivel)
    duros = []
    for v, fc, tp, cima, tom in dentes.arcada(info, rosto.linha, rosto.vao, rosto.fi): duros.append((v + cab, fc, tp, 'cabeca' if cima else 'mandibula', tom))
    for v, fc, tp in dentes.fios(info, rosto.linha, rosto.vao, rosto.fi): duros.append((v + cab, fc, tp, None, 1.))
    v, fc, _, _ = dentes.lingua(); duros.append((v + cab, fc, 'lingua', None, 1.))
    for i, p in enumerate(dentes.LINGUA): B['lin%d' % (i + 1)] = (cab + np.asarray(p), np.eye(3))
    rr = np.random.default_rng(8)
    for L in 'ED':
        for k in range(4): d, dz = -m.R['f3%s%d' % (L, k)][:, 1], m.R['f3%s%d' % (L, k)][:, 2]; v, fc = dentes.garra(m.T['pt%s%d' % (L, k)] - d * .011 + dz * .0012, d, dz, (.050, .056, .052, .044)[k] * rr.uniform(.85, 1.12), .0062, .55, 8); duros.append((v, fc, 'garra', 'f3%s%d' % (L, k), rr.uniform(.8, 1.1)))
        d, dz = -m.R['p3' + L][:, 1], m.R['p3' + L][:, 2]; v, fc = dentes.garra(m.T['pp' + L] - d * .011 + dz * .0012, d, dz, .042, .0072, .5, 8); duros.append((v, fc, 'garra', 'p3' + L, 1.)); Rt, l = m.R['dpe' + L], 'r-' if L == 'E' else 'l-'
        for j in range(1, 6):
            K = [q for q in (4, 3) if l + 'toe-%d-%d' % (j, q) in m.J0][0]; q = (m.J0[l + 'toe-%d-%d' % (j, K)] - m.T0['dpe' + L]) @ Rt * [1.36, 1.3, 1.]; q[2] = q[2] * 1.95 if q[2] > 0 else q[2] * molde.GPE; tip = q @ Rt.T + m.T['dpe' + L]; v, fc = dentes.garra(tip + Rt @ [0, .004, -.010], Rt @ [0, -.16, 1.], [0, 1., 0], (.046, .036, .034, .031, .028)[j - 1], (.0088, .0066, .0062, .0058, .0056)[j - 1], .42, 8); duros.append((v, fc, 'garra', 'dpe' + L, rr.uniform(.8, 1.1)))
    pickle.dump(dict(pc=pc, duros=duros, B=B, r=r, T=m.T, info=dict(lacos=info['lacos'])), open(D + '/malha.pkl', 'wb')); print('malha', {k: len(p['F']) for k, p in pc.items()}, 'duros', len(duros))
PESO_UV = dict(frente=1., costas=.95, bracoE=.95, bracoD=.95, pernaE=.85, pernaD=.85, maoE=1.35, maoD=1.35, peE=.95, peD=.95, cabeca=3.1, cranio=1.15, pescoco=1.25, orelhaE=1.2, orelhaD=1.2, boca=.55, or2E=0, or3E=0, or2D=0, or3D=0, pano=.56)
FAIXA = .93   # as ilhas ocupam este quadrado; o que sobra (embaixo e a direita) fica para dentes, garras e gengiva
def etapa_uv(D):
    o = pickle.load(open(D + '/malha.pkl', 'rb')); pc, r = o['pc'], o['r']; V, F, C, G, b = [], [], [], [], 0
    for k in ('corpo', 'pano'): p = pc[k]; V.append(p['V']); F.append(p['F'] + b); C.append(p['cost'] + b); G.append(p['lab']); b += len(p['V'])
    np.savez(D + '/uv_ent.npz', V=np.concatenate(V), F=np.concatenate(F), costuras=np.concatenate(C), grupo=np.concatenate(G), peso=np.array([PESO_UV[n] for n in r])); s = subprocess.run(['blender', '-b', '-P', AQUI + '/uv_blender.py', '--', D + '/uv_ent.npz', D + '/uv_sai.npz'], capture_output=True, text=True); print([l for l in (s.stdout + s.stderr).split('\n') if 'UV ok' in l or 'rror' in l][:6])
    uv = np.load(D + '/uv_sai.npz')['uv'] * FAIXA; uv[:, :, 1] += 1 - FAIXA; n = len(pc['corpo']['F']); pc['corpo']['uvc'], pc['pano']['uvc'] = uv[:n], uv[n:]; w = pc['corpo']['lab']
    for k, p in pc.items():
        if 'fonte' in p: p['uvc'] = pc['corpo']['uvc'][p['fonte']]   # as orelhas do leque usam a mesma textura da orelha grande
        c = np.concatenate([p['F'].reshape(-1, 1) * 1., np.round(p['uvc'].reshape(-1, 2), 5)], 1); u, inv = np.unique(c, axis=0, return_inverse=True); p['UV'], p['FU'] = u[:, 1:], inv.reshape(-1, 4)
    pickle.dump(o, open(D + '/uv.pkl', 'wb'))
def ruido(P, sem=0):  # ruido de valor 3D liso, -1..1
    P = np.asarray(P, float); i = np.floor(P).astype(np.int64); f = P - i; f = f * f * f * (f * (f * 6 - 15) + 10); r = 0
    def h(a, b, c): n = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791) ^ (sem * 2654435761 % (1 << 31)); n = (n ^ (n >> 13)) * 1274126177; n = n & 0x7fffffff; return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + h(i[:, 0] + a, i[:, 1] + b, i[:, 2] + c) * np.where(a, f[:, 0], 1 - f[:, 0]) * np.where(b, f[:, 1], 1 - f[:, 1]) * np.where(c, f[:, 2], 1 - f[:, 2])
    return r
def fbm(P, o=4, sem=0): return sum(ruido(P * 2 ** k + k * 17.3, sem + k) * .5 ** k for k in range(o)) / (2 - .5 ** (o - 1))
def alisa_h(F, h, w, voltas=3):
    import scipy.sparse as sp
    e = np.unique(np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1), axis=0); n = len(h); A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); g = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
    for _ in range(voltas): h = h + w * .6 * (A @ h / g - h)
    return h
def pano_forma(P, N, h, T):
    """calca rasgada: quanto o pano comeca longe da pele, e o corte (positivo = tem pano)"""
    x, y, z = P.T; lado = np.where(x < 0, -1., 1.); d = np.maximum(h, -.003) + .0085 + .0050 * suave(1.40, 1.30, y) + .0060 * suave(1.05, .70, y); ruiv = lambda fx, fy, k: ruido(np.stack([x * fx, y * fy, z * fx], 1), k)
    n1 = fbm(np.stack([x * 34, y * 6, z * 34], 1), 4, 11); n0 = ruiv(9, 0, 5); a = np.arctan2(x - lado * .135, z - .025); cima = 1.446 + .007 * n0 - y; barra = np.where(x < 0, .345, .845) + .075 * ruiv(13, 0, 21) + .050 * n1; f = np.minimum(cima, (y - barra) * .8)
    # tiras: rasgos de baixo para cima, que abrem a perna do pano em franjas (mais na esquerda)
    des = np.where(x < 0, suave(.80, .40, y), suave(1.06, .82, y)); f = np.minimum(f, (np.cos(a * np.where(x < 0, 6, 5) + 1.4 * ruiv(3, 5, 23) + lado) + .45 * n1 + 1.12 - 1.42 * des) * .022)
    for c, r in (((.215, 1.09, .03), .030), ((-.17, 1.00, .11), .028), ((.12, 1.22, -.06), .018), ((-.235, .90, .02), .034), ((-.115, .700, .095), .046), ((-.17, .60, -.02), .026)): q = (P - np.asarray(c)) * [1, .55, 1]; f = np.minimum(f, np.linalg.norm(q, axis=1) - r * (1 + .60 * n1))
    return d, f
def solta_pano(D, C, corpo, k_):
    """C: pano cortado no nivel mais fino. Deixa cair em cima do corpo; o resultado fica guardado enquanto nada mudar"""
    import hashlib
    y = C['V'][:, 1]; q = dict(V=C['V'], T=C['T'], preso=suave(1.392, 1.424, y), CV=corpo[0], CF=corpo[1], folga=-.115, quadros=60); chave = hashlib.md5(b''.join(np.asarray(v).tobytes() for v in q.values()) + open(AQUI + '/pano_blender.py', 'rb').read()).hexdigest(); g = D + '/pano_%s.npz' % chave[:10]
    if not os.path.exists(g): np.savez(D + '/pano_ent.npz', **q); s = subprocess.run(['blender', '-b', '-P', AQUI + '/pano_blender.py', '--', D + '/pano_ent.npz', g], capture_output=True, text=True); print([l for l in (s.stdout + s.stderr).split('\n') if 'PANO' in l or 'rror' in l][:6], flush=True)
    return np.load(g)['V'].astype(float)
def presas(T, segura, n):  # triangulos ligados a cintura (retalho solto cairia para sempre)
    from scipy.sparse.csgraph import connected_components
    a, b = np.concatenate([T[:, 0], T[:, 1]]), np.concatenate([T[:, 1], T[:, 2]]); _, c = connected_components(sp.coo_matrix((np.ones(len(a)), (a, b)), (n, n)), directed=False); usa = np.zeros(n, bool); usa[T.ravel()] = True; bons = np.unique(c[segura & usa]); return np.isin(c[T[:, 0]], bons)
def acha_beira(T): e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); return u[c == 1]
def tubo(P, r, n, tor=None):  # tubo por um caminho de pontos (com torcao de corda, se quiser); devolve V, F, a (volta), l (comprimento)
    P = np.asarray(P, float); m = len(P); t = np.gradient(P, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]; u = np.cross(t[0], [.3, .2, .9]); U = []
    for k in range(m): u = u - t[k] * (u @ t[k]); u = u / max(np.linalg.norm(u), 1e-9); U.append(u)
    U = np.array(U); W = np.cross(t, U); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; a = np.arange(n) / n * 2 * np.pi; r = np.broadcast_to(r, m); R = r[:, None] * (np.ones((m, n)) if tor is None else 1 + .20 * np.abs(np.cos(1.5 * (a[None] + l[:, None] * tor))) - .10); V = (P[:, None] + U[:, None] * (np.cos(a)[None] * R)[..., None] + W[:, None] * (np.sin(a)[None] * R)[..., None]).reshape(-1, 3); F = []
    for k in range(m - 1):
        for j in range(n): b = (j + 1) % n; F += [[k * n + j, (k + 1) * n + b, k * n + b], [k * n + j, (k + 1) * n + j, (k + 1) * n + b]]
    F = np.array(F); q = np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]]) @ (V[F[0]].mean(0) - P[0]); return V, F if q > 0 else F[:, ::-1], np.tile(np.abs(np.arange(n) * 2 / n - 1), m), np.repeat(l, n)
def enfeites_pano(c, y0):
    """fiapos nas beiradas rasgadas e a corda que segura a calca. c: pano fino ja caido; y0: altura de repouso de cada vertice"""
    rr = np.random.default_rng(12); V, N, A = c['V'], normais_tri(c['V'], c['T']), c['A']; arv = cKDTree(V); pes = lambda X: (lambda d, i: (A[i] * (1 / (d + 1e-4))[..., None]).sum(1) / (1 / (d + 1e-4)).sum(1)[:, None])(*arv.query(X, 4)); e = acha_beira(c['T']); e = e[(y0[e[:, 0]] < 1.40)]; e = e[rr.permutation(len(e))]; usados, o = [], []; Vf, Ff, Uf, n = [], [], [], 0
    for a, b in e.tolist():   # fiapos: nascem na beirada e caem
        p = (V[a] + V[b]) / 2 + (N[a] + N[b]) * .0006
        if len(usados) >= 150: break
        if usados and min(np.linalg.norm(p - q) for q in usados) < .011: continue
        usados.append(p); L = rr.uniform(.018, .075) * (1.5 if rr.random() < .15 else 1); t = np.linspace(0, 1, 5); g = rr.normal(0, .30, 3) + N[a] * .35; w = rr.normal(0, .006, 3); q = p + np.outer(t * L * .55, g) + np.outer(t ** 1.35 * L, [0, -1, 0]) + np.outer(np.sin(t * 5 + rr.uniform(0, 6)) * t, w); v, f, u, l = tubo(q, .00078 * (1 - .55 * t) * rr.uniform(.75, 1.35), 3); Vf.append(v); Ff.append(f + n); Uf.append(np.stack([.05 + .9 * u, np.clip(l / .09, .02, .98)], 1)); n += len(v)
    X = np.concatenate(Vf); o.append((X, np.concatenate(Ff), 'fiapo', (pes(X), np.concatenate(Uf)), 1.))
    k = np.abs(y0 - 1.424) < .010; C = V[k]; ce = np.array([0, 0, (C[:, 2].max() + C[:, 2].min()) / 2]); th = np.arctan2(C[:, 0], C[:, 2] - ce[2]); R = np.hypot(C[:, 0], C[:, 2] - ce[2]); g = np.linspace(-np.pi, np.pi, 73)[:-1]; Rg = np.array([np.max(np.r_[R[np.abs((th - x + np.pi) % (2 * np.pi) - np.pi) < .09], .02]) for x in g]); Rg = (np.roll(Rg, 1) + 2 * Rg + np.roll(Rg, -1)) / 4 + .0050; z0 = -.42; g2 = z0 + np.linspace(0, 2 * np.pi, 97); r2 = np.interp((g2 + np.pi) % (2 * np.pi) - np.pi, np.r_[g, np.pi], np.r_[Rg, Rg[0]])
    V_, F_, U_, n = [], [], [], 0; anel = np.stack([np.sin(g2) * r2, 1.421 + .005 * np.sin(2 * g2 + 1) - .010 * np.exp(-((g2 - z0) / .35) ** 2) - .010 * np.exp(-((g2 - z0 - 2 * np.pi) / .35) ** 2), ce[2] + np.cos(g2) * r2], 1); no = anel[0]; fo = np.array([np.sin(z0), 0, np.cos(z0)]); tg = np.array([np.cos(z0), 0, -np.sin(z0)]); B = np.array([0, 1., 0]); ca = [(anel, .0060)]
    ca.append((np.array([no + fo * a_ + tg * b_ + B * c_ for a_, b_, c_ in ((.002, -.016, .004), (.009, -.008, .010), (.013, .003, .006), (.011, .010, -.006), (.004, .010, -.012), (.001, .0, -.010), (.006, -.008, -.004), (.011, -.010, .004), (.008, -.002, .012))]), .0056))      # o no
    for lado_, L in ((-1, .165), (1, .115)): t = np.linspace(0, 1, 15); ca.append((no + np.outer(.010 + .010 * np.sin(t * 2.6), fo) + np.outer(lado_ * (.006 + .016 * t ** .7 + .004 * np.sin(t * 7)), tg) + np.outer(-.006 - L * t ** 1.1, B), .0052 * np.where(t > .93, 1.25, 1)))
    for q, r in ca: v, f, u, l = tubo(q, r, 8, 210.); V_.append(v); F_.append(f + n); U_.append(np.stack([.04 + .92 * u, .03 + .94 * np.abs(2 * ((l / .20) % 1) - 1)], 1)); n += len(v)
    X = np.concatenate(V_); o.append((X, np.concatenate(F_), 'corda', (pes(X), np.concatenate(U_)), 1.)); return o
def corta(V, F, UV, FU, A, f):  # triangula e corta a malha em f = 0
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); TU = np.concatenate([FU[:, [0, 1, 2]], FU[:, [0, 2, 3]]]); f = np.where(np.abs(f) < 1e-7, 1e-7, f); s = f[T] > 0; k = s.sum(1); X = [np.concatenate([V, A], 1)]; U = [UV]; o, ou = [T[k == 3]], [TU[k == 3]]; nv, nu = len(V), len(UV)
    for c, m_ in ((1, 1), (2, 0)):
        t, tu = T[k == c], TU[k == c]; i = np.argmax(s[k == c] == bool(m_), 1); r = np.arange(len(t)); g = lambda q, j: q[r, (i + j) % 3]; a, b, d = g(t, 0), g(t, 1), g(t, 2); ua, ub, ud = g(tu, 0), g(tu, 1), g(tu, 2); w1, w2 = f[a] / (f[a] - f[b]), f[a] / (f[a] - f[d]); X0 = X[0]; e1 = X0[a] + (X0[b] - X0[a]) * w1[:, None]; e2 = X0[a] + (X0[d] - X0[a]) * w2[:, None]; q1 = UV[ua] + (UV[ub] - UV[ua]) * w1[:, None]; q2 = UV[ua] + (UV[ud] - UV[ua]) * w2[:, None]; n = len(t); i1, i2 = nv + r, nv + n + r; j1, j2 = nu + r, nu + n + r; X += [e1, e2]; U += [q1, q2]; nv += 2 * n; nu += 2 * n
        if c == 1: o.append(np.stack([a, i1, i2], 1)); ou.append(np.stack([ua, j1, j2], 1))
        else: o += [np.stack([i1, b, d], 1), np.stack([i1, d, i2], 1)]; ou += [np.stack([j1, ub, ud], 1), np.stack([j1, ud, j2], 1)]
    X = np.concatenate(X); return X[:, :3], np.concatenate(o), np.concatenate(U), np.concatenate(ou), X[:, 3:]
def normais_tri(V, T): n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V); [np.add.at(N, T[:, j], n) for j in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
def etapa_nivel(D):
    o = pickle.load(open(D + '/uv.pkl', 'rb')); m = cria(); ks = list(m.WM); iu = None; sai = {}; R = corpo.Relevo(m); c0 = m.b['g'] == 0; F0 = m.b['f'][c0]; cab = m.T['cabeca']
    WL = np.stack([m.WM[k] for k in ks], 1); ivp = np.unique(F0); hp = None
    for nome, p in o['pc'].items():
        V, F, UV, FU, A = p['V'], p['F'], p['UV'], p['FU'], p['A']; n0 = A.shape[1]
        if nome == 'corpo': A = np.concatenate([A, WL], 1)
        elif nome == 'pano':  # os pesos originais (para o relevo dos ossos) vem da pele de baixo
            _, j = cKDTree(o['pc']['corpo']['V']).query(V); A = np.concatenate([A, WL[j]], 1)
        niv = [dict(F=F, FU=FU, nv=len(V), nu=len(UV))]; lab = p['lab']
        for _ in range(2): V, F, UV, FU, A = cc.subdividir(V, F, UV, FU, A); lab = np.tile(lab, 4); niv.append(dict(F=F, FU=FU, nv=len(V), nu=len(UV)))
        N = cc.normais(V, F); h = np.zeros(len(V)); W = {k: A[:, n0 + i] for i, k in enumerate(ks)} if A.shape[1] > n0 else None
        if W: tr_ = sum(W[k] for k in ('pelve', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01')).clip(0, 1); h = R.tudo(V, N, W) + R.murcha(V, N, W, ruido); h = h + rosto.relevo(V - cab, N, W) if nome == 'corpo' else h; h = alisa_h(F, h, np.maximum(tr_, .55 * (W['cabeca'] + W['mandibula']).clip(0, 1)), 3)
        q = dict(P0=V, N0=N, h=h, niv=niv, UV=UV, A=A[:, :n0], lab=lab, W=A[:, n0:].astype(np.float32) if W else None)
        if nome == 'pano':
            q['cortes'] = []; d, f = pano_forma(V, N, h, m.T); cp = sai['corpo']; nc = cp['niv'][1]; fc = np.isin(np.tile(o['pc']['corpo']['lab'], 4), [o['r'].index(z) for z in ('frente', 'costas', 'pernaE', 'pernaD', 'peE', 'peD')]); Fc = nc['F'][fc]; iv, Fc = np.unique(Fc, return_inverse=True); Fc = Fc.reshape(-1, 4)
            for k in range(3): nv = niv[k]['nv']; X, T, U, TU, Ap = corta(V[:nv] + N[:nv] * d[:nv, None], niv[k]['F'], UV[:niv[k]['nu']], niv[k]['FU'], np.concatenate([A[:nv, :n0], f[:nv, None]], 1), f[:nv]); ps = presas(T, X[:, 1] > 1.385, len(X)); T, TU = T[ps], TU[ps]; us = np.unique(T); no_ = np.zeros(len(X), int); no_[us] = np.arange(len(us)); q['cortes'].append(dict(V=X[us], T=no_[T], UV=U, TU=TU, A=Ap[us, :-1], bo=Ap[us, -1]))
            fi = q['cortes'][2]; r0 = fi['V'].copy(); caiu = solta_pano(D, fi, (cp['V'][iv], Fc), m); arv = cKDTree(r0)
            for c in q['cortes']: di, i = arv.query(c['V'], 5); w = 1 / (di + 2e-4); c['V'] = c['V'] + ((caiu - r0)[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
            o['duros'] += enfeites_pano(fi, r0[:, 1])
        q['V'] = V + N * h[:, None]; q['N'] = cc.normais(q['V'], F); sai[nome] = q
    o['ks'] = ks; o['niveis'] = sai; pickle.dump(o, open(D + '/nivel.pkl', 'wb')); print({k: len(q['V']) for k, q in sai.items()}, 'pano', [len(c['T']) for c in sai['pano']['cortes']])
    z = {}
    for k, q in sai.items():
        if k == 'pano': c = q['cortes'][2]; z['pano_V'], z['pano_F'], z['pano_cor'], z['pano_rug'] = c['V'], c['T'], np.array([.05, .04, .035]), .9
        else: z[k + '_V'], z[k + '_F'] = q['V'], q['niv'][-1]['F']
    for tp, cor in (('dente', (.62, .52, .33)), ('gengiva', (.28, .07, .07)), ('garra', (.05, .035, .03)), ('lingua', (.40, .12, .12)), ('fio', (.35, .16, .13)), ('baba', (.75, .72, .66)), ('fiapo', (.10, .08, .07)), ('corda', (.30, .24, .16))):
        V, F, n = [], [], 0
        for v, f, t, _, _ in o['duros']:
            if t == tp: V.append(v); F.append(f + n); n += len(v)
        z[tp + '_V'], z[tp + '_F'], z[tp + '_cor'], z[tp + '_rug'] = np.concatenate(V), np.concatenate(F), np.array(cor), .3
    np.savez(D + '/foto.npz', **z)
def etapa_ao(D):  # sombra de contato por vertice (Cycles)
    o = pickle.load(open(D + '/nivel.pkl', 'rb')); e = {}
    for k, q in o['niveis'].items():
        if k == 'pano': c = q['cortes'][2]; e[k] = (c['V'], np.concatenate([c['T'], c['T'][:, 2:]], 1), True)
        else: e[k] = (q['V'], q['niv'][-1]['F'], True)
    V, F, n = [], [], 0
    for v, f, t, _, _ in o['duros']: V.append(v); F.append(f + n); n += len(v)
    F = np.concatenate(F); e['duros'] = (np.concatenate(V), np.concatenate([F, F[:, 2:]], 1), True); pickle.dump(e, open(D + '/ao_ent.pkl', 'wb')); s = subprocess.run(['blender', '-b', '-P', os.path.join(AQUI, '..', 'pessoa', 'ao.py'), '--', D + '/ao_ent.pkl', D + '/ao.pkl'], capture_output=True, text=True); print([l for l in (s.stdout + s.stderr).split('\n') if l.startswith('AO') or 'rror' in l][:4])
def ordem(m0, k):  # quads filhos do mesmo quad ficam juntos (cache de vertices da placa de video)
    o = np.arange(m0); m = m0
    for _ in range(k): o = (o[:, None] + np.arange(4) * m).ravel(); m *= 4
    return o
def etapa_exporta(D, sai=None):
    import json, forno
    o = pickle.load(open(D + '/nivel.pkl', 'rb')); nb = len(OSSOS); rr = np.random.default_rng(3); tab = []; aos = pickle.load(open(D + '/ao.pkl', 'rb')); ri = {n: i for i, n in enumerate(o['r'])}
    # 'esp' (1 byte por vertice): 3 bits do tipo (0 pele, 1 pano, 2 dentro da boca, 3 dente, 4 garra, 5 gengiva, 6 lingua, 7 orelha) + 5 bits da sombra das dobras (os monstros da loja usam)
    TIPO = dict(pano=1, dente=3, garra=4, gengiva=5, lingua=6, fio=0, baba=0, fiapo=1, corda=1); esp = lambda n, t, a=1.: (np.broadcast_to(t, n).astype(int) | (np.clip(np.round(np.broadcast_to(a, n) * 31), 0, 31).astype(int) << 3)).astype('u1')
    def junta(V, N, T, UV, TU, A):  # vertice = (posicao, uv) unicos, na ordem de uso
        par = np.stack([T.ravel(), TU.ravel()], 1); u, pri, inv = np.unique(par, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); og = np.argsort(pri); novo = np.empty(len(u), int); novo[og] = np.arange(len(u)); u = u[og]; return V[u[:, 0]], N[u[:, 0]], UV[u[:, 1]], A[u[:, 0]], novo[inv].reshape(-1, 3)
    for nivel in (0, 1, 2):
        pcs = []; E = []
        for nome, q in o['niveis'].items():
            if nome == 'pano': c = q['cortes'][nivel]; pcs.append(junta(c['V'], normais_tri(c['V'], c['T']), c['T'], c['UV'], c['TU'], c['A'])); E.append(esp(len(pcs[-1][0]), 1)); continue
            k = nivel if nome == 'corpo' else min(nivel, 1); nv = q['niv'][k]; od = ordem(len(q['niv'][0]['F']), k); F, FU = nv['F'][od], nv['FU'][od]; tri = lambda f: np.stack([f[:, [0, 1, 2]], f[:, [0, 2, 3]]], 1).reshape(-1, 3)
            ao = np.asarray(aos[nome], float).ravel()[:nv['nv'], None] if nome in aos else np.ones((nv['nv'], 1)); j = junta(q['V'][:nv['nv']], q['N'][:nv['nv']], tri(F), q['UV'], tri(FU), np.concatenate([q['A'][:nv['nv']], ao], 1))
            lb = np.repeat(np.asarray(q['lab'])[:len(nv['F'])][od], 2); t = np.zeros(len(j[0]), int)
            for n_, c_ in (('orelhaE', 7), ('orelhaD', 7), ('or2E', 7), ('or3E', 7), ('or2D', 7), ('or3D', 7), ('boca', 2)): t[j[4][lb == ri[n_]].ravel()] = c_
            pcs.append((*j[:3], j[3][:, :-1], j[4])); E.append(esp(len(t), t, j[3][:, -1]))
        for v, f, tp, osso, tom in o['duros']:
            u0, v0, w, h = forno.CAIXAS[tp]; N = normais_tri(v, f); A = np.zeros((len(v), nb))
            if tp == 'lingua':   # raiz presa na mandibula, o resto nos tres ossos
                _, _, t, a = dentes.lingua(); w3 = suave(.56, .84, t); w2 = suave(.22, .50, t) * (1 - w3); w0 = 1 - suave(.0, .14, t); A[:, IO['lin3']] = w3; A[:, IO['lin2']] = w2; A[:, IO['mandibula']] = w0; A[:, IO['lin1']] = 1 - w0 - w2 - w3; pcs.append((v, N, np.stack([u0 + w * (.02 + .96 * t), v0 + h * (.04 + .92 * a)], 1), A, f)); E.append(esp(len(v), 6)); continue
            if tp in ('fio', 'baba'):   # preso no labio de cima e no de baixo: estica com a boca
                n = 6 if tp == 'fio' else 5; t = np.repeat(np.linspace(0, 1, dentes.MF), n); A[:, IO['mandibula']] = suave(.02, .98, t); A[:, IO['cabeca']] = 1 - A[:, IO['mandibula']]; a = np.tile(np.abs(np.arange(n) * 2 / n - 1), dentes.MF); pcs.append((v, N, np.stack([u0 + w * (.08 + .84 * a), v0 + h * (.04 + .92 * t)], 1), A, f)); E.append(esp(len(v), 0)); continue
            if tp in ('fiapo', 'corda'):
                if tp == 'fiapo' and nivel == 0: continue
                pcs.append((v, N, np.stack([u0 + w * osso[1][:, 0], v0 + h * osso[1][:, 1]], 1), osso[0], f)); E.append(esp(len(v), 1)); continue
            A[:, IO[osso]] = 1
            if tp == 'gengiva': g = np.stack(np.meshgrid(np.linspace(0, 1, 97), np.linspace(0, 1, 9), indexing='ij'), 2).reshape(-1, 2); uv = np.stack([u0 + w * (.04 + .92 * g[:, 1]), v0 + h * (.01 + .98 * g[:, 0])], 1)
            else: n, mm = (dentes.ND, dentes.MD) if tp == 'dente' else (8, 7); nk = 8 if tp == 'dente' else 3; k = rr.integers(nk); a = np.abs((np.arange(n) * 2 / n + rr.uniform(0, .3)) % 2 - 1); r_ = np.array([0, .10, .30, .50, .68, .84, .95, .985] if tp == 'dente' else [0, .10, .28, .48, .70, .88, .97]); uv = np.stack([u0 + w / nk * (k + .06 + .88 * np.tile(a, mm)), v0 + h * (.03 + .94 * np.repeat(r_, n))], 1); uv = np.concatenate([uv, [[u0 + w / nk * (k + .5), v0 + h * .97]]])
            pcs.append((v, N, uv, A, f)); E.append(esp(len(v), TIPO[tp]))
        E = np.concatenate(E); b = 0; X = [[], [], [], [], []]
        for V, N, UV, A, T in pcs: X[0].append(V); X[1].append(N); X[2].append(UV); X[3].append(A); X[4].append(T + b); b += len(V)
        V, N, UV, A, T = map(np.concatenate, X); i4 = np.argsort(-A, 1)[:, :4]; w4 = np.take_along_axis(A, i4, 1); w4 = w4 / w4.sum(1, keepdims=True); wq = np.floor(w4 * 255 + .5).astype(int); wq[:, 0] += 255 - wq.sum(1); i4 = np.where(wq > 0, i4, 0); c = (V.min(0) + V.max(0)) / 2; e = np.abs(V - c).max() * 1.0001; secs, corpo_, off = [], b'', 0
        for nome, a in (('pos', np.round((V - c) / e * 32767).astype('<i2')), ('nor', np.round(N * 32767).clip(-32767, 32767).astype('<i2')), ('uv', np.round(UV * 65535).clip(0, 65535).astype('<u2')), ('oi', i4.astype('u1')), ('op', wq.astype('u1')), ('esp', E), ('ind', T.astype('<u4' if len(V) > 65535 else '<u2').ravel())):
            by = a.tobytes(); by += b'\0' * (-len(by) % 4); secs.append([nome, off, a.size]); corpo_ += by; off += len(by)
        H = dict(ossos=[[n, *[round(float(x), 5) for x in o['B'][n][0]], *quat(o['B'][n][1])] for n in OSSOS], centro=c.round(5).tolist(), escala=float(e), raio=float(np.linalg.norm(V - c, axis=1).max()), nv=len(V), ni=T.size, i32=len(V) > 65535, secoes=secs, sola=float(V[:, 1].min())); j = json.dumps(H, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); dest = D + '/ouvinte2_%s.bin' % ('baixa', 'alta', 'ultra')[nivel]; open(dest, 'wb').write(b'OUV2' + np.uint32(len(j)).tobytes() + j + corpo_); tab.append((os.path.basename(dest), len(V), len(T), os.path.getsize(dest) // 1024))
    print(tab)
TAM = [(0, 1024), (1, 2048), (2, 4096)]    # nivel da malha -> lado da textura
def etapa_forno(D, quais=None):
    import forno
    from PIL import Image
    o = pickle.load(open(D + '/nivel.pkl', 'rb')); aos = pickle.load(open(D + '/ao.pkl', 'rb')); m = cria(); q = o['niveis']['corpo']; q['lacos'] = o['info']['lacos']; F = q['niv'][-1]['F']; lv = np.zeros(len(q['V']), int); lv[F.ravel()] = np.repeat(q['lab'], 4); vP = forno.veias(m, q['P0'], q['W'], o['ks'], lv, o['r'])
    for nivel, S in TAM:
        if (quais or os.environ.get('NIVEIS')) and str(nivel) not in (quais or os.environ['NIVEIS']): continue
        t = time.time(); c, n, r = forno.assar(m, o['niveis'], aos, o['ks'], o['r'], m.T['cabeca'], nivel, S, ruido, fbm, vP, None, print)
        for k, a, ql in (('cor', c, 88), ('nor', n * .5 + .5, 90), ('rug', r, 86)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(D + '/%s_%d.jpg' % (k, S), quality=ql, subsampling=0 if k != 'cor' else 1, optimize=True)
        print('texturas', S, '%.1fs' % (time.time() - t), {k: os.path.getsize(D + '/%s_%d.jpg' % (k, S)) // 1024 for k in ('cor', 'nor', 'rug')}, flush=True)
def etapa_sangue(D, quais=None):   # sangue por cima da pele pronta: grava em D/s/
    import sangue
    o = pickle.load(open(D + '/nivel.pkl', 'rb')); aos = pickle.load(open(D + '/ao.pkl', 'rb')); lados = [int(x) for x in os.environ.get('LADOS', '1024,2048,4096').split(',')]; sangue.etapa(D, o, cria(), aos, lados, ruido, fbm)
def etapa_instala(D):  # copia para assets/monstro3 (com as peles de D/s, que ja tem sangue), atualiza o manifesto e gera a versao compacta que vai dentro do index.html
    import base64, io, json, shutil
    from PIL import Image
    RAIZ = os.path.join(AQUI, '..', '..'); P_ = D + '/s' if os.path.exists(D + '/s/cor_2048.jpg') else D; A = os.path.join(RAIZ, 'assets', 'monstro3'); os.makedirs(A, exist_ok=True); tam = lambda f: os.path.getsize(os.path.join(A, f))
    def reduz(im, S, normal):
        if im.size[0] == S: return im
        if not normal: return im.resize((S, S), Image.LANCZOS)
        a = np.asarray(im, np.float32) / 255 * 2 - 1; k = im.size[0] // S; a = a.reshape(S, k, S, k, 3).mean((1, 3)); a /= np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6); return Image.fromarray(((a * .5 + .5) * 255 + .5).clip(0, 255).astype(np.uint8))
    feitos = set()
    def grava(k, S0, S, nome, q):
        if nome in feitos: return [nome + '.jpg', tam(nome + '.jpg')]
        feitos.add(nome)
        im = reduz(Image.open(P_ + '/%s_%d.jpg' % (k, S0)), S, k == 'nor'); f = '%s.jpg' % nome
        if S0 == S: shutil.copyfile(P_ + '/%s_%d.jpg' % (k, S0), os.path.join(A, f))
        else: im.save(os.path.join(A, f), quality=q, subsampling=1 if k == 'cor' else 0, optimize=True)
        return [f, tam(f)]
    man = {}
    for nv, S0, ts in (('alta', 2048, ((1024, '1k'), (2048, '2k'))), ('ultra', 4096, ((2048, '2k'), (4096, '4k')))):
        if not os.path.exists(P_ + '/nor_%d.jpg' % S0): print('sem', S0); continue
        f = 'ouvinte3_%s.bin' % nv; shutil.copyfile(D + '/ouvinte2_%s.bin' % nv, os.path.join(A, f)); man[nv] = dict(arquivo=f, bytes=tam(f), tex={n: dict(cor=grava('cor', S0, S, 'ouvinte3_cor_' + n, 86), nor=grava('nor', S0, S, 'ouvinte3_nor_%s_%s' % (nv, n), 88), rug=grava('rug', S0, S, 'ouvinte3_rug_' + n, 84)) for S, n in ts})
    mp = os.path.join(RAIZ, 'assets', 'manifesto.json'); m = json.load(open(mp, encoding='utf-8')); m['monstro3'] = man; json.dump(m, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    b64 = lambda b: base64.b64encode(b).decode()
    def jpg(k, S, q): im = reduz(Image.open(P_ + '/%s_1024.jpg' % k), S, k == 'nor'); b = io.BytesIO(); im.save(b, 'JPEG', quality=q, subsampling=2 if k != 'nor' else 0, optimize=True); return 'data:image/jpeg;base64,' + b64(b.getvalue())
    js = '// gerado por tools/criatura/gerar.py (etapa instala): a criatura em tamanho compacto, para quando a versao de alta definicao nao estiver disponivel\nJ.criaturaDados = { cor: "%s",\nnor: "%s",\nrug: "%s",\nbin: "%s" };\n' % (jpg('cor', 1024, 78), jpg('nor', 1024, 80), jpg('rug', 512, 80), b64(open(D + '/ouvinte2_baixa.bin', 'rb').read())); js = 'window.J = window.J || {};\n' + js; open(os.path.join(RAIZ, 'motor', '35_criatura_dados.js'), 'w').write(js); print('manifesto', {k: (v['bytes'] // 1024, {n: [x[1] // 1024 for x in t.values()] for n, t in v['tex'].items()}) for k, v in man.items()}, 'dentro do jogo', len(js) // 1024, 'KB')
if __name__ == '__main__':
    D = sys.argv[1]; os.makedirs(D, exist_ok=True)
    for e in (sys.argv[2:] or ['malha', 'uv', 'nivel', 'ao', 'forno', 'exporta']): t = time.time(); globals()['etapa_' + e](D); print('--', e, '%.1fs' % (time.time() - t), flush=True)
