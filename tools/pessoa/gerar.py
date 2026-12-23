#!/usr/bin/env python3
"""Gera o corpo humano do jogo (assets/pessoa): pele, roupas, botas, cabelos, tudo preso no esqueleto do jogo.

Base livre: MakeHuman (www.makehumancommunity.org), pecas graficas em dominio publico (CC0).
Uso:  MH_DADOS=/caminho/makehuman/data python3 tools/pessoa/gerar.py [malhas] [texturas] [saida]
Formato dos arquivos .bin (MLH2): b'MLH2', uint32 tamanho do JSON, JSON, blocos alinhados em 4 bytes.
  posicao int16 (caixa min/ext), normal int8, uv uint16, sombra uint8, ossoIdx uint8x4, ossoPeso uint8x4, indice uint16/uint32
"""
import json, os, struct, subprocess, sys, pickle
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import numpy as np, mh, cc, monta as m, atlas as at
from scipy import ndimage as nd
RAIZ = os.path.join(AQUI, '..', '..'); SAIDA = os.path.join(RAIZ, 'assets', 'pessoa'); TMP = os.environ.get('TMP_PESSOA', '/tmp/pessoa'); os.makedirs(TMP, exist_ok=True); os.makedirs(SAIDA, exist_ok=True)
S = mh.D + '/'
ROUPAS = {'jaqueta': 'male_casualsuit05', 'moletom': 'male_casualsuit02', 'camiseta': 'male_casualsuit04', 'camisa': 'male_casualsuit01', 'terno': 'male_elegantsuit01'}
CABELOS = ['short02', 'short01', 'short03', 'short04', 'afro01', 'bob01', 'long01', 'ponytail01', 'braid01']
suave = m.suave

def por_uv(p, f):  # centro de cada face no uv
    return p['UV'][p['FU']].mean(1)

def montar(s=None):
    """todas as pecas (sem subdividir) ja no espaco do jogo, com a regiao de cada face (s: outro corpo, com a mesma malha)"""
    s = s or m.Pessoa(); P = {}; fora = {}
    sap = s.peca('clothes', 'shoes01'); some_sap = set(sap['apaga'])
    for nome, arq in ROUPAS.items():
        p = s.peca('clothes', arq); comp = m.componentes(p['F'], len(p['V'])); y = p['V'][:, 1]; reg = np.zeros(len(p['F']), int)  # 0 roupa, 1 camisa de baixo, 2 calca, 3 cinto, 4 gravata
        cf = comp[p['F'][:, 0]]; uvc = por_uv(p, None); fora[nome] = set(p['apaga'])
        if nome in ('jaqueta', 'moletom', 'camiseta'):
            for c in np.unique(comp):
                v = p['V'][comp == c]
                if v[:, 1].min() < .3: reg[cf == c] = 2
                elif nome == 'jaqueta' and len(v) < 500: reg[cf == c] = 5 if v[:, 1].min() > 1.1 else 1  # 5: gola de pelo
        elif nome == 'camisa':
            reg[(uvc[:, 0] > .355) & (uvc[:, 0] < .712)] = 2
        else:
            cy = p['V'][p['F']].mean(1)[:, 1]; cx = p['V'][p['F']].mean(1)
            reg[uvc[:, 1] < .53] = 2
        p['reg'] = reg; P[nome] = p
    P['bota'] = sap
    base = dict(V=s.V, F=s.b['f'], UV=s.b['uv'], FU=s.b['fuv'], W=s.W)
    # visibilidade da pele: cada face do corpo ganha uma mascara de bits com as roupas em que ela aparece
    F = s.b['f']; g0 = s.b['g'] == 0; bits = np.zeros(len(F), int)
    for k, nome in enumerate(ROUPAS):
        some = np.zeros(len(s.V), bool); some[list(fora[nome] | some_sap)] = True; bits[g0 & ~some[F].all(1)] |= 1 << k
    f = np.where(bits > 0)[0]; pele = m.corte(base, f); pele['bits'] = bits[f]; P['pele'] = pele
    for c in CABELOS: P['cab_' + c] = s.peca('hair', c)
    P['sobr'] = s.peca('eyebrows', 'eyebrow010'); P['cilios'] = s.peca('eyelashes', 'eyelashes01')
    P['olho'] = s.peca('eyes', 'high-poly')
    return s, P

def quads(p):  # algumas pecas tem triangulos (4o indice repetido): vira quad degenerado so para exportar
    return p

def faixa_dura(p, nomes, alvo, k):
    """tira parte do peso de alguns ossos e devolve para outro (barra da jaqueta nao segue tanto a perna)"""
    W = p['W']; j = m.OSSOS.index(alvo)
    for n in nomes: i = m.OSSOS.index(n); W[:, j] += W[:, i] * k; W[:, i] *= 1 - k

def escrever(nome, partes, extra):
    """partes: [dict(nome, V, N, UV, AO, W, I, grupos)]"""
    blocos = b''; cab = dict(formato='MLH2', malhas=[], **extra)
    def bloco(a):
        nonlocal blocos
        o = len(blocos); d = a.tobytes(); blocos += d + b'\0' * (-len(d) % 4); return [o, len(d)]
    for p in partes:
        mi, ext = p['V'].min(0), np.maximum(1e-6, p['V'].max(0) - p['V'].min(0)); W = p.get('W'); n = len(p['V'])
        umi, uma = p['UV'].min(0), p['UV'].max(0); ue = np.maximum(1e-6, uma - umi)
        sec = dict(posicao=bloco(np.round((p['V'] - mi) / ext * 65535).astype(np.uint16)), normal=bloco(np.concatenate([np.round(np.clip(p['N'], -1, 1) * 127), np.zeros((n, 1))], 1).astype(np.int8)),
                   uv=bloco(np.round((p['UV'] - umi) / ue * 65535).astype(np.uint16)), sombra=bloco(np.round(np.clip(p['AO'], 0, 1) * 255).astype(np.uint8)), indice=bloco(p['I'].astype(np.uint16 if n < 65536 else np.uint32)))
        if W is not None: ix = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, ix, 1); w /= w.sum(1)[:, None]; q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); ix[q == 0] = 0; sec['ossoIdx'] = bloco(ix.astype(np.uint8)); sec['ossoPeso'] = bloco(q.astype(np.uint8))
        if 'FIO' in p: sec['fio'] = bloco(np.round(np.clip(p['FIO'], -1, 1) * 127).astype(np.int8))
        cab['malhas'].append(dict(nome=p['nome'], vertices=n, indices=int(p['I'].size), i32=n >= 65536, min=[round(float(x), 6) for x in mi], ext=[round(float(x), 6) for x in ext], uvMin=[round(float(x), 6) for x in umi], uvExt=[round(float(x), 6) for x in ue], secoes=sec, grupos=p['grupos']))
    js = json.dumps(cab, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(os.path.join(SAIDA, nome), 'wb') as f: f.write(b'MLH2' + struct.pack('<I', len(js)) + js + blocos)
    print(nome, round((8 + len(js) + len(blocos)) / 1024), 'KB', [(p['nome'], len(p['V']), p['I'].size // 3) for p in partes]); return 8 + len(js) + len(blocos)

def soltar(p, ordem=None):
    """junta (vertice, uv) repetidos: um vertice por par; triangulos em ordem de grupo"""
    F, FU = p['F'], p['FU']; k = F.astype(np.int64).ravel() * (len(p['UV']) + 1) + FU.ravel(); u, i, inv = np.unique(k, return_index=True, return_inverse=True); iv, iu = F.ravel()[i], FU.ravel()[i]; Q = inv.reshape(-1, 4)
    o = dict(p, V=p['V'][iv], N=p['N'][iv], UV=p['UV'][iu], AO=p['AO'][iv], W=p['W'][iv]); T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); r = np.concatenate([p['reg'], p['reg']]); boa = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T, r = T[boa], r[boa]
    ids = sorted(np.unique(r)) if ordem is None else ordem; g = []; I = []; c = 0
    for x in ids: t = T[r == x]; I.append(t); g.append([int(x), c, int(t.size)]); c += t.size
    o['I'] = np.concatenate(I).ravel(); o['grupos'] = g; return o

def somar_sub(p, n):
    p = dict(p); r = p.get('reg'); b = p.get('bits')
    for _ in range(n):
        p['V'], p['F'], p['UV'], p['FU'], p['W'] = cc.subdividir(p['V'], p['F'], p['UV'], p['FU'], p['W'])
        if r is not None: r = np.tile(r, 4)
        if b is not None: b = np.tile(b, 4)
    if r is not None: p['reg'] = r
    if b is not None: p['bits'] = b
    return p

def recorte(p, f):
    q = m.corte(p, f)
    for k in ('reg', 'bits'):
        if k in p: q[k] = p[k][f]
    if 'AO' in p: q['AO'] = p['AO'][np.unique(p['F'][f])]
    return q

SUB = {'pele': 1, 'jaqueta': 1, 'moletom': 1, 'camiseta': 1, 'camisa': 0, 'terno': 0, 'bota': 1}

def sombras(P):
    """AO por vertice de cada peca (no nivel mais detalhado)"""
    G = {k: somar_sub(P[k], SUB[k]) for k in SUB}; pel = G['pele']
    tarefas = []
    for k, nome in enumerate(ROUPAS):
        f = np.where(pel['bits'] & (1 << k))[0]; iv = np.unique(pel['F'][f]); mapa = np.zeros(len(pel['V']), int); mapa[iv] = np.arange(len(iv))
        cena = {'pele': (pel['V'][iv], mapa[pel['F'][f]], nome in ('jaqueta', 'camiseta')), nome: (G[nome]['V'], G[nome]['F'], True), 'bota': (G['bota']['V'], G['bota']['F'], nome == 'jaqueta')}  # (sem cabelo: a testa nao pode nascer escura; o cabelo faz a sombra dele no jogo)
        e, o = os.path.join(TMP, 'ao_%s.pkl' % nome), os.path.join(TMP, 'ao_%s_r.pkl' % nome); pickle.dump(cena, open(e, 'wb')); tarefas.append((nome, iv, o, subprocess.Popen(['blender', '-b', '-t', '1', '-P', os.path.join(AQUI, 'ao.py'), '--', e, o], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)))
    ao = {'pele': np.full(len(pel['V']), np.nan)}
    for nome, iv, o, pr in tarefas:
        pr.communicate(); r = pickle.load(open(o, 'rb')); ao[nome] = r[nome]
        if nome == 'jaqueta': ao['bota'] = r['bota']
        if 'pele' in r: q = ao['pele'][iv]; ao['pele'][iv] = np.where(np.isnan(q), r['pele'], np.where((nome == 'camiseta') & (np.abs(pel['V'][iv, 0]) > .3), np.maximum(q, r['pele']), q))  # (sem a linha escura do punho no braco de quem usa manga curta)
    ao['pele'] = np.nan_to_num(ao['pele'], nan=1.)
    return ao

def curva_ao(a, forca=1., piso=.18): return np.clip(piso + (1 - piso) * np.clip(a * 1.12, 0, 1) ** forca, 0, 1)

def finaliza(p, ao):
    p['N'] = cc.normais(p['V'], p['F']); p['AO'] = ao[:len(p['V'])]; return p

CONF = {'jaqueta': {0: (.42, .3, 1.), 1: (.5, 0., .22), 5: (.5, 0., .8)}, 'calca': {2: (.40, .22, .55)}, 'moletom': {0: (.42, 0., .8)}, 'camiseta': {0: (.42, 0., .8)}, 'camisa': {0: (.42, .15, 1.), 2: (.42, .3, .8)}, 'terno': {0: (.42, .1, .8), 1: (.6, .2, .6), 2: (.42, .1, .7), 4: (.42, .8, 1.)}}
def limpa(nome):
    import texturas as tx
    if nome in ('moletom', 'camiseta'):
        def f(a):  # tira o logotipo, as listras e a barra laranja: so tecido
            l = tx.lum(a); azul = np.median(a[60:200, 100:260].reshape(-1, 3), 0); r = np.clip(l[..., None] / max(1e-4, tx.lum(azul[None])[0]), .6, 1.4); fora = np.abs(a - azul * r).sum(2) > .10; o = np.repeat(np.where(fora, 1., r[..., 0])[..., None], 3, 2); return (o * .2).astype(np.float32)
        return f
    return None

def ao_perto(p, ref, ao):  # sombra do vertice mais perto na peca que foi calculada
    from scipy.spatial import cKDTree
    d, i = cKDTree(ref['V']).query(p['V'], k=3); w = 1 / np.maximum(d, 1e-5); p['AO'] = (ao[i] * w).sum(1) / w.sum(1); p['N'] = cc.normais(p['V'], p['F']); return p

def _textura(a):
    import texturas as tx
    tipo, nome, p, pasta = a
    if tipo == 'pele': r = tx.pele(p, pasta); return nome, r[0], r[1], p
    if tipo == 'roupa': r = tx.roupa(p, nome, p['arq'], pasta, limpa=limpa(nome), conf=CONF[nome]); return nome, r[0], r[1], p
    if tipo == 'fios': import cabelo; return nome, {'fios': {d: cabelo.textura(os.path.join(pasta, d, 'fios.webp'), t) for d, t in (('1k', 1024), ('512', 512))}}, None, None
    if tipo == 'pelos': return nome, tx.pelos(pasta), None, None
    if tipo == 'boca': return nome, tx.boca(pasta), None, None
    if tipo == 'bota': return nome, tx.bota(p, pasta), None, None

def gerar(so_malha=False):
    import multiprocessing as mp
    s, P = montar(); f = os.path.join(TMP, 'ao.pkl')
    if not os.path.exists(f): pickle.dump(sombras(P), open(f, 'wb'))
    ao = pickle.load(open(f, 'rb')); ref = {k: somar_sub(P[k], SUB[k]) for k in SUB}; pasta = os.path.join(SAIDA, 'tex')
    j = P['jaqueta']; pc = {'calca': dict(recorte(j, np.where(j['reg'] == 2)[0]), arq=ROUPAS['jaqueta'])}
    for n in ROUPAS: q = P[n]; pc[n] = dict(recorte(q, np.where(q['reg'] != 2)[0]) if n in ('jaqueta', 'moletom', 'camiseta') else q, arq=ROUPAS[n])
    if 'terno' in pc: # colarinho e punhos brancos, gravata
        t = pc['terno']; import texturas as tx, atlas as at; a = at.abre(S + 'clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png')[..., :3]; il = at.ilhas(t['FU'], len(t['UV']))[t['FU'][:, 0]]
        for i in np.unique(il):
            fx = il == i; uv = t['UV'][t['FU'][fx]].mean(1); c = a[np.clip(((1 - uv[:, 1]) * 2048).astype(int), 0, 2047), np.clip((uv[:, 0] * 2048).astype(int), 0, 2047)]
            if tx.lum(c).mean() > .2: t['reg'][fx] = 1
        # a gravata fica na mesma ilha do colarinho: separa pelas faces que caem em cima do pano azul listrado
        cru = np.asarray(__import__('PIL.Image', fromlist=['Image']).open(S + 'clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png').convert('RGB'), np.float32) / 255
        az = (cru[..., 2] - cru[..., 0]) > .06; az[:, :700] = az[:, 1010:] = False; az[:30] = az[400:] = False; az = nd.binary_opening(nd.binary_closing(az, iterations=9), iterations=3); lb, n = nd.label(az); az = lb == 1 + int(np.argmax(nd.sum(az, lb, range(1, n + 1))))
        rng = np.random.default_rng(0); q = t['UV'][t['FU']] * [1, -1] + [0, 1]; k = q.shape[1]; w = rng.dirichlet(np.ones(k), 48); pt = np.clip((np.einsum('sk,fkc->fsc', w, q) * 2048).astype(int), 0, 2047); t['reg'][az[pt[..., 1], pt[..., 0]].mean(1) > .5] = 4
    pele = dict(P['pele']); pele['reg'] = pele['bits']; pc['pele'] = pele; pc['bota'] = dict(P['bota'], reg=np.zeros(len(P['bota']['F']), int))
    guard = os.path.join(TMP, 'pecas.pkl')
    if so_malha and os.path.exists(guard): pc, info, tb = pickle.load(open(guard, 'rb'))
    else:
        ts = [('pele', 'pele', pc['pele'], pasta)] + [('roupa', n, pc[n], pasta) for n in ['calca'] + list(ROUPAS)] + [('bota', 'bota', pc['bota'], pasta), ('pelos', 'pelos', None, pasta), ('boca', 'boca', None, pasta)] + [('fios', 'fios', None, pasta)]
        info, tb = {}, {}
        with mp.Pool(4) as po:
            for n, b, i, p in po.imap_unordered(_textura, ts):
                tb.update(b)
                if i: info[n] = i
                if p is not None: pc[n] = p
                print('textura', n, flush=True)
        pickle.dump((pc, info, tb), open(guard, 'wb'))
    dono = {'calca': 'jaqueta', **{n: n for n in ROUPAS}, 'pele': 'pele', 'bota': 'bota'}; REG = {}
    def peca(n, nivel):
        p = dict(pc[n]); sub = SUB[dono[n]] if nivel == 'alta' else 0
        if n in ('jaqueta', 'moletom', 'camiseta', 'camisa', 'terno'): p['W'] = p['W'].copy(); f0 = p['V'][:, 1] < 1.0; W0 = p['W'].copy(); faixa_dura(p, ('quadril0', 'quadril1'), 'corpo', .55 if n in ('jaqueta', 'terno') else .35); r2 = np.zeros(len(p['V']), bool); r2[p['F'][p['reg'] == 2]] = True; p['W'][r2] = W0[r2]
        if n == 'bota':
            z = p['V'][:, 2]; W = p['W'].copy()
            for i in (0, 1):
                l = (p['V'][:, 0] > 0) == (i == 1); t = suave(-.012, .05, z - s.T['ponta%d' % i][2]) * l; to, po = m.OSSOS.index('tornoz%d' % i), m.OSSOS.index('ponta%d' % i); k = W[:, to] + W[:, po]; W[l, to] = (k * (1 - t))[l]; W[l, po] = (k * t)[l]
            p['W'] = W / W.sum(1)[:, None]
        p = ao_perto(somar_sub(p, sub), ref[dono[n]], ao[dono[n]]); piso = .12 if n == 'pele' else .2; p['AO'] = curva_ao(p['AO'], 1., piso); q = soltar(p); q['nome'] = n; return q
    def simples(n, nome, sub=0, sombra=1., uvf=None):
        p = somar_sub(dict(P[n], reg=np.zeros(len(P[n]['F']), int)), sub); p['N'] = cc.normais(p['V'], p['F']); p['AO'] = np.full(len(p['V']), sombra)
        if uvf: p['UV'] = uvf(p['UV'].copy())
        q = soltar(p); q['nome'] = nome; return q
    esq = dict(ossos=m.OSSOS, pais=[m.PAI[o] for o in m.OSSOS], repouso={o: [round(float(x), 5) for x in np.concatenate([s.T[o], m.quat(s.R[o])])] for o in m.OSSOS}, zero={o: [round(float(x), 5) for x in np.concatenate([s.zero[o][0], m.quat(s.zero[o][1])])] for o in m.OSSOS}, olhos=s.info['olhos'], raioOlho=round(float(s.raio_olho), 5), cz=round(s.cz, 5), roupas=list(ROUPAS), info=info)
    m_dentes = dict(s.peca('teeth', 'teeth_base')); P['dentes'] = m_dentes; P['lingua'] = s.peca('tongue', 'tongue01'); by = {}
    def met(k, dx, sx, dy=0, sy=1): return lambda uv: uv * [sx, sy] + [dx, dy]
    for nivel in ('alta', 'baixa'):
        partes = [peca(n, nivel) for n in ('pele', 'jaqueta', 'calca', 'bota')] + [simples('sobr', 'sobr', 1, 1., met(0, 0, 1, .5, .5)), simples('cilios', 'cilios', 0, 1., met(0, 0, 1, 0, .5)), simples('dentes', 'dentes', 0, .8, met(0, 0, .5)), simples('lingua', 'lingua', 0, .6, met(0, .5, .5))]
        by['corpo_' + nivel] = escrever('corpo_%s.bin' % nivel, partes, dict(esqueleto=esq))
        for n in ('moletom', 'camiseta', 'camisa', 'terno'): by[n + '_' + nivel] = escrever('%s_%s.bin' % (n, nivel), [peca(n, nivel)], {})
    import cabelo; co = cabelo.Couro(P)
    for c in cabelo.NOMES:
        for nivel, n in (('alta', 1.), ('baixa', .42)): k = 'cabelo_%s_%s' % (c, nivel); by[k] = escrever(k + '.bin', cabelo.malha(co, c, n), {})
    json.dump(dict(bytes=by, tex=tb), open(os.path.join(SAIDA, 'pessoa.json'), 'w'), separators=(',', ':')); print('total malhas', sum(by.values()) // 1024, 'KB; texturas 1k', sum(v.get('1k', 0) for v in tb.values()) // 1024, 'KB; 2k', sum(v.get('2k', v.get('1k', 0)) for v in tb.values()) // 1024, 'KB')

if __name__ == '__main__': gerar('malhas' in sys.argv)
