#!/usr/bin/env python3
"""As formas do "Construa personagem": quanto cada vertice do corpo anda quando a pessoa mexe num ajuste.

Cada ajuste tem uma chave de duas letras (nl = nariz, largura) e um ou dois lados (menos e mais). O arquivo guarda so o que mexe,
na ordem dos .bin do adulto (gerar.py); uv, pesos, triangulos e sombra continuam os do corpo. As roupas acompanham o corpo inteiro
(mulher, magro, cheio, forte) porque sao vestidas de novo em cada um. Bracos, pernas e tronco por partes sao conta do jogo (motor/20_forma.js).
Uso:  MH_DADOS=/caminho/makehuman/data python3 tools/pessoa/formas.py [so_ver]   -> assets/pessoa/formas1_*.bin
"""
import json, os, struct, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import numpy as np, scipy.sparse as sp, corpo1, mh, monta as m, cc, gerar as g
from crianca import Encaixe, ler
from scipy.spatial import cKDTree
NOME = 'formas1'  # (nome novo a cada versao: o navegador pode ter guardado o antigo)

def dois(n, k): p, q = n.split('/'); return [('%s/%s-%s' % (p, l, q), k) for l in 'lr']
H, C, Q, S, O, N, B, E, T = 'head/head-', 'cheek/cheek-', 'chin/chin-', 'eyebrows/eyebrows-', 'eyes/eye-', 'nose/nose-', 'mouth/mouth-', 'ears/ear-', 'forehead/forehead-'
# ---------- os ajustes do rosto: chave -> (menos, mais) ----------
ROSTO = {
    # formato do rosto
    'rc': ([(H + 'fat-decr', 1.0)], [(H + 'fat-incr', .75)]),                      # mais magro / mais cheio
    'ri': ([(H + 'age-decr', .75)], [(H + 'age-incr', 1.0)]),                       # mais novo / mais velho
    'f1': (None, [(H + 'oval', .55)]), 'f2': (None, [(H + 'round', .60)]), 'f3': (None, [(H + 'square', .80)]), 'f4': (None, [(H + 'rectangular', .55)]),
    'f5': (None, [(H + 'triangular', .70)]), 'f6': (None, [(H + 'invertedtriangular', 1.0)]), 'f7': (None, [(H + 'diamond', .45)]),
    # bochechas
    'bm': (dois(C + 'bones-decr', .8), dois(C + 'bones-incr', .8)), 'bv': (dois(C + 'volume-decr', .8) + dois(C + 'inner-decr', .5), dois(C + 'volume-incr', .8) + dois(C + 'inner-incr', .35)),
    # queixo
    'ql': ([(Q + 'width-decr', .75)], [(Q + 'width-incr', .75)]), 'qa': ([(Q + 'height-decr', .42)], [(Q + 'height-incr', .38)]),
    'qf': ([(Q + 'prominent-decr', .55), (Q + 'prognathism-decr', .25)], [(Q + 'prominent-incr', .55), (Q + 'prognathism-incr', .25)]), 'qm': ([(Q + 'bones-decr', .75)], [(Q + 'bones-incr', .70)]), 'qc': (None, [(Q + 'cleft-incr', 1.0)]),
    # sobrancelha
    'sa': ([(S + 'trans-down', .8)], [(S + 'trans-up', .8)]), 'si': ([(S + 'angle-down', .8)], [(S + 'angle-up', .8)]),
    # olhos
    'ot': (dois(O + 'scale-decr', 1.0), dois(O + 'scale-incr', 1.0)), 'oa': (dois(O + 'height1-decr', .55) + dois(O + 'height2-decr', .65) + dois(O + 'height3-decr', .55), dois(O + 'height1-incr', .55) + dois(O + 'height2-incr', .65) + dois(O + 'height3-incr', .55)),
    'od': (dois(O + 'trans-in', .9), dois(O + 'trans-out', .9)), 'oy': (dois(O + 'trans-down', .55), dois(O + 'trans-up', .55)),
    'oi': (dois(O + 'corner2-down', 1.0) + dois(O + 'corner1-up', .5), dois(O + 'corner2-up', 1.1) + dois(O + 'corner1-down', .5)), 'op': (dois(O + 'epicanthus-out', .9), dois(O + 'epicanthus-in', 1.0)),
    'ob': (dois(O + 'bag-decr', .9) + dois(O + 'bag-in', .5), dois(O + 'bag-incr', .9) + dois(O + 'bag-out', .5)),
    # nariz
    'nl': ([(N + 'scale-horiz-decr', 1.0)], [(N + 'scale-horiz-incr', 1.0)]), 'nc': ([(N + 'scale-vert-decr', .8)], [(N + 'scale-vert-incr', .8)]), 'np': ([(N + 'scale-depth-decr', .7)], [(N + 'scale-depth-incr', .7)]),
    'nx': ([(N + 'point-down', 1.0)], [(N + 'point-up', 1.0)]), 'nt': ([(N + 'point-width-decr', 1.0)], [(N + 'point-width-incr', 1.0)]), 'nn': ([(N + 'nostrils-width-decr', .7), (N + 'flaring-decr', .5)], [(N + 'nostrils-width-incr', .7), (N + 'flaring-incr', .5)]),
    'no': ([(N + 'hump-decr', .8)], [(N + 'hump-incr', .8)]), 'nk': ([(N + 'curve-concave', .8)], [(N + 'curve-convex', .8)]), 'nb': ([(N + 'width1-decr', 1.0), (N + 'width2-decr', 1.0)], [(N + 'width1-incr', 1.0), (N + 'width2-incr', 1.0)]),
    # boca
    'bl': ([(B + 'scale-horiz-decr', .75)], [(B + 'scale-horiz-incr', .75)]), 'bs': ([(B + 'upperlip-height-decr', .9), (B + 'upperlip-volume-decr', .7)], [(B + 'upperlip-height-incr', .9), (B + 'upperlip-volume-incr', .7)]),
    'bi': ([(B + 'lowerlip-height-decr', .6), (B + 'lowerlip-volume-decr', .7)], [(B + 'lowerlip-height-incr', .5), (B + 'lowerlip-volume-incr', .7)]), 'ba': ([(B + 'trans-down', .6)], [(B + 'trans-up', .6)]),
    'bc': ([(B + 'angles-down', .9)], [(B + 'angles-up', .9)]), 'bf': ([(B + 'scale-depth-decr', .9)], [(B + 'scale-depth-incr', .9)]),
    # orelhas
    'et': (dois(E + 'scale-decr', .75), dois(E + 'scale-incr', .75)), 'ea': (dois(E + 'wing-decr', .8), dois(E + 'wing-incr', .9)), 'el': (dois(E + 'lobe-decr', .8), dois(E + 'lobe-incr', .8)), 'ey': (dois(E + 'trans-down', .35), dois(E + 'trans-up', .30)),
    'e1': (None, dois(E + 'shape-round', .9)), 'e2': (None, dois(E + 'shape-square', .9)), 'e3': (None, dois(E + 'shape-triangle', .9)), 'e4': (None, dois(E + 'shape-pointed', .75)),
}
CRANIO = {'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'rc', 'ri'}  # mexem no cranio tambem: o rosto vai inteiro, o couro cabeludo quase nao
# ---------- o corpo inteiro: chave -> como montar ----------
MULHER = [('breast/female-young-averagemuscle-averageweight-mincup-averagefirmness', .55), (H + 'age-decr', .12), *dois(O + 'scale-incr', .20), (B + 'upperlip-volume-incr', .10), (B + 'lowerlip-volume-incr', .12), (N + 'scale-depth-decr', .10), (S + 'trans-up', .12)]
CORPOS = {'xm': dict(sexo='female', idade=.92, musc=.50, peso=.45, prop=.70, extras=MULHER), 'xg-': dict(musc=.50, peso=.06), 'xg+': dict(musc=.55, peso=.86), 'xf': dict(musc=.97, peso=.52)}
LEVES = ('pele', 'jaqueta', 'calca', 'bota', 'sobr', 'cilios', 'dentes', 'lingua'); SEP = ('moletom', 'camiseta', 'camisa', 'terno'); MIUDOS = ('sobr', 'cilios', 'dentes', 'lingua')
SUBN = dict(g.SUB, calca=1, sobr=1, cilios=0, dentes=0, lingua=0)

def pecas(s, tudo=True):
    """as pecas na ordem do gerar.py, antes de subdividir"""
    _, P = g.montar(s); o = {'pele': P['pele'], 'bota': P['bota'], 'sobr': P['sobr'], 'cilios': P['cilios'], 'dentes': dict(s.peca('teeth', 'teeth_base')), 'lingua': s.peca('tongue', 'tongue01'), 'camisa': P['camisa'], 'terno': P['terno']}
    for n in ('jaqueta', 'moletom', 'camiseta'): o[n] = g.recorte(P[n], np.where(P[n]['reg'] != 2)[0])
    o['calca'] = g.recorte(P['jaqueta'], np.where(P['jaqueta']['reg'] == 2)[0]); return o

def matriz(F, n):
    """a subdivisao do cc.py escrita como matriz: posicoes novas = matriz @ posicoes"""
    mm = len(F); um = lambda a, b, s, w=1.: sp.csr_matrix((np.full(len(a), w), (a, b)), s); Fc = um(np.repeat(np.arange(mm), 4), F.ravel(), (mm, n), .25)
    e = np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2); u, inv, cont = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); ne = len(u); R = np.repeat(np.arange(mm), 4)
    med = um(np.repeat(np.arange(ne), 2), u.ravel(), (ne, n), .5); bor = cont != 2; miolo = (med * 2 + um(inv, R, (ne, mm)) @ Fc) * .25; D = lambda v: sp.diags(v.astype(float)); eP = D(bor) @ med + D(~bor) @ miolo
    nF = np.bincount(F.ravel(), minlength=n).astype(float); nE = np.bincount(u.ravel(), minlength=n).astype(float); k = np.maximum(nF, 1); I = sp.identity(n, format='csr'); VE = um(u.ravel(), np.repeat(np.arange(ne), 2), (n, ne))
    vP = D(1 / k) @ (D(1 / k) @ (um(F.ravel(), R, (n, mm)) @ Fc) + D(2 / np.maximum(nE, 1)) @ (VE @ med) + D(k - 3)); bV = np.zeros(n, bool); bV[u[bor].ravel()] = True; nB = np.bincount(u[bor].ravel(), minlength=n); ok = bV & (nB == 2)
    sB = um(u[bor].ravel(), np.repeat(np.where(bor)[0], 2), (n, ne)) @ med; para = (bV & ~ok) | (nF == 0); vP = D(~(ok | para)) @ vP + D(ok) @ ((sB * .5 + I) * .5) + D(para) @ I
    return sp.vstack([vP, eP, Fc]).tocsr()

suave = m.suave
def mascara(V):
    """quanto o cranio pode acompanhar o formato do rosto: 1 no rosto, quase nada debaixo do cabelo (o cabelo segue esse pouco)"""
    x, y, z = V.T; linha = 1.640 + .30 * (z - .02); topo = 1 - suave(0, .032, y - linha); nuca = suave(-.035, .020, z); pesc = suave(1.455, 1.500, y); return (.12 + .88 * topo * nuca) * pesc

def altura(malhas, xy):
    """a frente do rosto (z) em cada ponto (x, y): a mais de fora entre as malhas dadas"""
    z = np.full(len(xy), np.nan)
    for V, F in malhas:
        F = F[(V[F][:, :, 1].min(1) > 1.56) & (V[F][:, :, 1].max(1) < 1.70) & (V[F][:, :, 2].min(1) > .04)]
        for tr in ((0, 1, 2), (0, 2, 3), (0, 1, 3), (1, 2, 3)):
            a, b, c = (V[F[:, i]] for i in tr); d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); ok = np.abs(d) > 1e-12; a, b, c, d = a[ok], b[ok], c[ok], d[ok]
            X, Y = xy[:, :1], xy[:, 1:]; u = ((b[:, 1] - c[:, 1]) * (X - c[:, 0]) + (c[:, 0] - b[:, 0]) * (Y - c[:, 1])) / d; v = ((c[:, 1] - a[:, 1]) * (X - c[:, 0]) + (a[:, 0] - c[:, 0]) * (Y - c[:, 1])) / d; w = 1 - u - v
            zz = np.where((u > -1e-6) & (v > -1e-6) & (w > -1e-6), u * a[:, 2] + v * b[:, 2] + w * c[:, 2], -np.inf).max(1); z = np.where(np.isfinite(zz), np.fmax(z, zz), z)
    return z

def outro(s, extras): # o mesmo corpo com os alvos somados (a escala e as juntas continuam as dele)
    V = s.b['v'].copy()
    for n, k in extras:
        a = mh.alvo(n); assert a is not None, n; V[a[0]] += a[1] * 1e-3 * k
    return V

def gerar(ver=False):
    t0 = time.time(); sa = m.Pessoa(); A = pecas(sa); by = {}; info = {}
    base = dict(V=sa.V, F=sa.b['f'], UV=sa.b['uv'], FU=sa.b['fuv'], W=sa.W); arv = cKDTree(sa.V[:13380]); d, iv = arv.query(A['pele']['V']); assert d.max() < 1e-9
    clo = {'sobr': 'eyebrows/eyebrow010/eyebrow010', 'cilios': 'eyelashes/eyelashes01/eyelashes01', 'dentes': 'teeth/teeth_base/teeth_base', 'lingua': 'tongue/tongue01/tongue01'}; clo = {k: mh.mhclo(mh.D + '/' + v + '.mhclo') for k, v in clo.items()}
    olho = np.unique(sa.b['f'][sa.b['g'] == sa.b['nomes'].index('helper-l-eye')]); jol = np.unique(sa.b['f'][sa.b['g'] == sa.b['nomes'].index('joint-l-eye')])
    G = lambda V: sa.G(V, sa.W); V0 = G(sa.b['v']); mk = mascara(V0)[:, None]; ms = 1 - suave(1.634, 1.661, V0[:, 1:2]); rai = lambda V: (V[olho].max(0) - V[olho].min(0))[:2].mean() / 2
    D = {n: {} for n in A}
    def guarda(chave, V):  # V: corpo inteiro no espaco do jogo
        D['pele'][chave] = (V - V0)[iv]
        info[chave] = dict(o=[round(float(x), 6) for x in V[jol].mean(0) - V0[jol].mean(0)] + [round(float(rai(V) - rai(V0)), 6)])
    for k, (a, b) in ROSTO.items():
        for sinal, l in (('-', a), ('+', b)):
            if not l: continue
            Vm = outro(sa, l); V = G(Vm); q = mk if k in CRANIO else ms if k in ('sa', 'si') else 1.; V = V0 + (V - V0) * q; guarda(k + sinal, V)
            Vq = V.copy(); Vq[:, 2] -= sa.dz; Vq = Vq / sa.E + [0, sa.y0, 0]  # (de volta ao espaco do MakeHuman, com a mascara, para vestir sobrancelha, cilios e dentes; no rosto a G nao mexe na profundidade)
            for n, c in clo.items(): P = (mh.ajustar(c, Vq) - [0, sa.y0, 0]) * sa.E; P[:, 2] += sa.dz; D[n][k + sinal] = P - A[n]['V']
    print('rosto', len(info), 'lados', round(time.time() - t0, 1), 's')
    for k, op in CORPOS.items():
        sc = m.Pessoa(**op); X = pecas(sc); e = Encaixe(sa, sc); ol = e.cabeca(sc.J['l-eye']) - sa.J['l-eye']; mx = e.cabeca(sc.T['maxilar']) - sa.T['maxilar']
        for n in A: D[n][k] = e(X[n]['V'], X[n]['W']) - A[n]['V']
        info[k] = dict(om=round(float(abs(sc.T['ombro0'][0]) * e.kt / abs(sa.T['ombro0'][0])), 4), o=[round(float(x), 6) for x in ol] + [round(float(sc.raio_olho * e.kc - sa.raio_olho), 6)], m=[0] + [round(float(x), 6) for x in mx[1:]]); print(k, 'tronco %.3f cabeca %.3f' % (e.kt, e.kc), info[k], 'max mm', {n: round(float(np.abs(D[n][k]).max() * 1000), 1) for n in A})
    # sobrancelha: mais fina / mais grossa e mais juntas / mais separadas, escorregando na testa; cilios mais curtos / mais compridos
    p = A['pele']['V']; q = A['sobr']['V']; pf, ff = cc.subdividir(p, A['pele']['F'], A['pele']['UV'], A['pele']['FU'], A['pele']['W'])[:2]; frente = [(p, A['pele']['F']), (pf, ff)]; z0 = altura(frente, q[:, :2]); assert not np.isnan(z0).any()
    lado = np.sign(q[:, 0]); ax = np.abs(q[:, 0]); meio = np.zeros(len(q))
    for s in (-1, 1): l = lado == s; c = np.polyfit(ax[l], q[l, 1], 3); meio[l] = np.polyval(c, ax[l])
    def sob(dy, dx): r = q.copy(); r[:, 1] = meio + (q[:, 1] - meio) * dy; r[:, 0] += lado * dx; z = altura(frente, r[:, :2]); z = np.where(np.isnan(z), z0, z); r[:, 2] = z + np.maximum(q[:, 2] - z0, 4e-4); return r - q
    D['sobr'].update({'sg-': sob(.50, 0), 'sg+': sob(1.55, 0), 'sd-': sob(1., -.0050), 'sd+': sob(1., .0045)})
    ci = A['cilios']; v = np.zeros(len(ci['V'])); v[ci['F'].ravel()] = ci['UV'][ci['FU'].ravel(), 1]; info['cil'] = [round(float(v.min()), 3), round(float(v.max()), 3)]
    comp = m.componentes(ci['F'], len(ci['V'])); R = ci['V'].copy(); olhoP = np.array([sa.J['r-eye'], sa.J['l-eye']])
    for c in np.unique(comp):  # a raiz de cada cilio: o ponto da mesma tira mais perto do olho
        l = np.where(comp == c)[0]; P = ci['V'][l]; o = olhoP[int(P[:, 0].mean() > 0)]; r = np.linalg.norm(P - o, axis=1); per = l[r < np.quantile(r, .5)]; t = cKDTree(ci['V'][per] - 0).query(P)[1]; R[l] = ci['V'][per][t]
    D['cilios'].update({'oc-': (R - ci['V']) * .55, 'oc+': (ci['V'] - R) * .85})
    # ---------- na ordem dos arquivos ----------
    ids = sorted({k for d in D.values() for k in d})
    for nivel in ('alta', 'baixa'):
        ref = {}; [ref.update(ler('%s_%s.bin' % (q, nivel))[0]) for q in ('corpo',) + SEP]; refN = {}; [refN.update(normais_bin('%s_%s.bin' % (q, nivel))) for q in ('corpo',) + SEP]; arqs = {NOME: LEVES, **{NOME + '_' + n: (n,) for n in SEP}}
        for arq, ns in arqs.items():
            malhas = []; bl = Blocos()
            for n in ns:
                sub = SUBN[n] if nivel == 'alta' or n == 'sobr' else 0; F = A[n]['F']; V = A[n]['V']; M = sp.identity(len(V), format='csr')
                P = dict(V=V, F=F, UV=A[n]['UV'], FU=A[n]['FU'], W=A[n]['W'])
                for _ in range(sub): M = matriz(P['F'], len(P['V'])) @ M; P['V'], P['F'], P['UV'], P['FU'], P['W'] = cc.subdividir(P['V'], P['F'], P['UV'], P['FU'], P['W'])
                assert np.abs(M @ V - P['V']).max() < 1e-9; nn = cc.normais(P['V'], P['F']); d, ix = cKDTree(np.concatenate([P['V'], nn * .0012], 1)).query(np.concatenate([ref[n], refN[n] * .0012], 1)); dp = np.linalg.norm(P['V'][ix] - ref[n], axis=1).max(); assert dp < 2.5e-4, (n, nivel, dp)
                M = M[ix]; lista = []
                for k, dv in sorted(D[n].items()):
                    X = M @ dv; a = np.abs(X).max(1); kk = float(a.max())
                    if kk < 1.2e-4: continue
                    if n in ('dentes', 'lingua'):  # (dentes e lingua andam inteiros: guarda so a conta que leva um lugar no outro)
                        Z = np.concatenate([ref[n] - [0, 1.55, .09], np.ones((len(X), 1))], 1); af = np.linalg.lstsq(Z, X, rcond=None)[0]; sobra = np.abs(Z @ af - X).max()
                        if sobra < .0024: lista.append(dict(a=ids.index(k), af=[round(float(v), 6) for v in af.ravel()])); continue
                    grande = k in CORPOS; lim = 2e-5 if not grande else 4e-5; i = np.where(a > lim)[0]; denso = len(i) > .7 * len(X); i = np.arange(len(X)) if denso else i; q16 = grande or kk > .0070; e = dict(a=ids.index(k), n=int(len(i)), k=round(kk, 7))
                    if not denso: e['i'] = bl.poe(i.astype(np.uint16))
                    e['d16' if q16 else 'd8'] = bl.poe(np.round(X[i] / kk * (32767 if q16 else 127)).astype(np.int16 if q16 else np.int8)); lista.append(e)
                malhas.append(dict(nome=n, vertices=len(ref[n]), formas=lista))
            nome = arq + '_' + nivel; by[nome] = bl.escreve(nome + '.bin', dict(formato='FOR1', alvos=ids, info=info if arq == NOME else {}, malhas=malhas)); print(nome, by[nome] // 1024, 'KB', [(q['nome'], len(q['formas']), sum(z.get('n', 0) for z in q['formas'])) for q in malhas])
    pj = os.path.join(g.SAIDA, 'pessoa.json'); j = json.load(open(pj)); [j['bytes'].pop(k) for k in list(j['bytes']) if k.startswith('formas')]; j['bytes'].update(by); json.dump(j, open(pj, 'w'), separators=(',', ':')); print('feito em', round(time.time() - t0, 1), 's')

class Blocos:
    def __init__(s): s.b = b''
    def poe(s, a): o = len(s.b); d = a.tobytes(); s.b += d + b'\0' * (-len(d) % 4); return [o, len(d)]
    def escreve(s, nome, cab):
        js = json.dumps(cab, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
        with open(os.path.join(g.SAIDA, nome), 'wb') as f: f.write(b'FOR1' + struct.pack('<I', len(js)) + js + s.b)
        return 8 + len(js) + len(s.b)
def normais_bin(arq):
    b = open(os.path.join(g.SAIDA, arq), 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); return {q['nome']: np.frombuffer(b, np.int8, q['vertices'] * 4, 8 + n + q['secoes']['normal'][0]).reshape(-1, 4)[:, :3] / 127. for q in h['malhas']}

if __name__ == '__main__': gerar()
