# leitura das pecas livres (CC0) do MakeHuman: corpo base, formas do corpo, roupas, pesos dos ossos
import numpy as np, zipfile, io, json, os
D = os.environ.get('MH_DADOS', '/usr/share/makehuman/data')  # pasta 'data' do MakeHuman (pacote makehuman-data)
def npz(p):
    z = zipfile.ZipFile(p); o = {}
    for n in z.namelist():
        try: o[n[:-4]] = np.lib.format.read_array(io.BytesIO(z.read(n)), allow_pickle=False)
        except ValueError as e: pass
    return o
_T = None
def alvo(nome):
    global _T
    if _T is None: _T = zipfile.ZipFile(D + '/targets.npz')
    r = lambda k: np.lib.format.read_array(io.BytesIO(_T.read('targets/%s.%s.npy' % (nome, k))), allow_pickle=False)
    try: return r('index').astype(int), r('vector').astype(np.float64)
    except KeyError: return None
def malha(p):
    m = npz(p); g = np.split(m['fgstr'].tobytes(), []) if False else None
    nomes = m['fgstr'].tobytes().decode('latin1'); ini = list(m['fgidx']) + [len(nomes)]
    grupos = [nomes[ini[i]:ini[i + 1]] for i in range(len(ini) - 1)]
    return dict(v=m['coord'].astype(np.float64), f=m['fvert'].astype(int), uv=m['texco'].astype(np.float64), fuv=m['fuvs'].astype(int), g=m['group'].astype(int), nomes=grupos)
def mhclo(p):
    o = dict(verts=[], escala={}, apaga=[]); modo = None
    for l in open(p, encoding='utf-8', errors='ignore'):
        w = l.split()
        if not w or w[0] == '#': continue
        if w[0] in ('x_scale', 'y_scale', 'z_scale'): o['escala'][w[0][0]] = (int(w[1]), int(w[2]), float(w[3])); continue
        if w[0] == 'verts': modo = 'v'; continue
        if w[0] == 'delete_verts': modo = 'd'; continue
        if w[0][0].isalpha(): o.setdefault('chaves', {})[w[0]] = ' '.join(w[1:]); continue
        if modo == 'v':
            if len(w) == 1: o['verts'].append((int(w[0]),) * 3 + (1., 0., 0., 0., 0., 0.))
            else: o['verts'].append(tuple(int(x) for x in w[:3]) + tuple(float(x) for x in w[3:9]))
        elif modo == 'd':
            i = 0
            while i < len(w):
                if i + 1 < len(w) and w[i + 1] == '-': o['apaga'] += list(range(int(w[i]), int(w[i + 2]) + 1)); i += 3
                else: o['apaga'].append(int(w[i])); i += 1
    a = np.array(o['verts']); o['i'] = a[:, :3].astype(int); o['w'] = a[:, 3:6]; o['d'] = a[:, 6:9]
    return o
def ajustar(c, V):
    s = np.ones(3)
    for k, e in enumerate('xyz'):
        if e in c['escala']: a, b, den = c['escala'][e]; s[k] = abs(V[a, k] - V[b, k]) / den
    return (V[c['i']] * c['w'][:, :, None]).sum(1) + c['d'] * s
