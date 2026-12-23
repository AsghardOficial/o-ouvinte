#!/usr/bin/env python3
"""O corpo do Davi (uns 11 anos) e as expressoes do rosto dos dois irmaos.

Davi: a mesma malha, as mesmas texturas e os mesmos ossos do corpo adulto, com a forma de uma crianca. O arquivo so guarda o que
muda (posicao e normal de cada vertice, na ordem dos .bin do adulto) e quatro expressoes do rosto (choro, alivio, medo, esforco); uv, pesos, triangulos e sombra continuam sendo os do adulto. O cabelo curto e o do adulto, deformado junto com a cabeca.
Adulto: as mesmas quatro expressoes (expressoes1_*.bin). Rosto do Davi: sujeira, sardas, vermelhidao e o caminho das lagrimas (tex/*/davi_rosto.webp).
Uso:  MH_DADOS=/caminho/makehuman/data python3 tools/pessoa/crianca.py   -> assets/pessoa/crianca1_*.bin, expressoes1_*.bin, tex/1k|512/davi_rosto.webp
"""
import json, os, struct, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import numpy as np, corpo1, monta as m, cc, gerar as g
from scipy.spatial import cKDTree
def lr(n, k): return [('eyes/%s-eye-%s' % (l, n), k) for l in 'lr']
def ch(n, k): return [('cheek/%s-cheek-%s' % (l, n), k) for l in 'lr']
def ex(n, k): return ('expression/units/caucasian/' + n, k)
def ex2(n, k): return [ex(n % l, k) for l in ('left', 'right')]
# ---------- a forma ----------
ROSTO = [('head/head-age-decr', .30), *lr('scale-incr', .34), *ch('volume-incr', .28), ('nose/nose-scale-depth-decr', .30), ('nose/nose-point-up', .22), ('nose/nose-hump-decr', .3), ('chin/chin-height-decr', .22), ('chin/chin-width-decr', .15),
         ('mouth/mouth-upperlip-volume-incr', .20), ('mouth/mouth-lowerlip-volume-incr', .25), ('neck/neck-scale-horiz-decr', .75), ('neck/neck-scale-depth-decr', .55), ('eyebrows/eyebrows-trans-up', .25), ('eyebrows/eyebrows-angle-up', .35)]
CORPO = dict(idade=.10, musc=.46, peso=.40, prop=.5)
# ---------- as expressoes ----------
EXPR = [ # a ordem e a do jogo: 0 choro, 1 alivio, 2 medo, 3 esforco
    [*ex2('eyebrows-%s-inner-up', 1.), *ex2('eyebrows-%s-down', .35), *ex2('eye-%s-slit', .60), ex('mouth-depression', .75), ex('mouth-retraction', .35), ex('mouth-elevation', .30), *ex2('nose-%s-elevation', .5), *ex2('nose-%s-dilatation', .3), ex('nose-compression', .3)],
    [*ex2('eyebrows-%s-inner-up', .70), *ex2('eye-%s-slit', .18), ex('mouth-corner-puller', .55)],
    [*ex2('eyebrows-%s-inner-up', .95), *ex2('eyebrows-%s-up', .45), *ex2('eye-%s-opened-up', .70), ex('mouth-retraction', .45), ex('mouth-depression', .30), ex('mouth-part-later', .35), ex('neck-platysma', .4)],
    [*ex2('eyebrows-%s-down', .95), *ex2('eye-%s-slit', .60), ex('nose-compression', .5), *ex2('nose-%s-elevation', .45), ex('mouth-retraction', .5), ex('mouth-compression', .45), ex('neck-platysma', .5)]]

def pecas(s):
    """as pecas usadas pelo Davi, antes de subdividir, iguais as do gerar.py"""
    _, P = g.montar(s); j, mo = P['jaqueta'], P['moletom']; o = {}
    o['pele'] = P['pele']; o['jaqueta'] = g.recorte(j, np.where(j['reg'] != 2)[0]); o['calca'] = g.recorte(j, np.where(j['reg'] == 2)[0]); o['moletom'] = g.recorte(mo, np.where(mo['reg'] != 2)[0]); o['bota'] = P['bota']
    o['sobr'] = P['sobr']; o['cilios'] = P['cilios']; o['dentes'] = dict(s.peca('teeth', 'teeth_base')); o['lingua'] = s.peca('tongue', 'tongue01'); return o, P
SUBN = dict(pele=1, jaqueta=1, calca=1, moletom=1, bota=1, sobr=1, cilios=0, dentes=0, lingua=0)

class Encaixe:
    """leva um ponto do corpo da crianca para o esqueleto do adulto (as juntas batem; a carne continua sendo a dela)"""
    def __init__(e, sa, sc):
        e.sa, e.sc = sa, sc; T, Tc = sa.T, sc.T; d = lambda q, a, b: np.linalg.norm(q[a] - q[b]); e.A = {}
        for o in m.OSSOS:
            r = 1.
            for i in '01':
                if o in ('quadril' + i,): r = d(T, 'quadril' + i, 'joelho' + i) / d(Tc, 'quadril' + i, 'joelho' + i)
                elif o in ('joelho' + i, 'tornoz' + i, 'ponta' + i): r = d(T, 'joelho' + i, 'tornoz' + i) / d(Tc, 'joelho' + i, 'tornoz' + i)
                elif o == 'ombro' + i: r = d(T, 'ombro' + i, 'cot' + i) / d(Tc, 'ombro' + i, 'cot' + i)
                elif o in ('cot' + i, 'pulso' + i, 'mao' + i) or (o[0] in 'dp' and o[1:2] == i): r = d(T, 'cot' + i, 'mao' + i) / d(Tc, 'cot' + i, 'mao' + i)
            e.A[o] = (sa.R[o] @ sc.R[o].T * r, Tc[o], T[o])
        qa, qc = (T['quadril0'] + T['quadril1']) / 2, (Tc['quadril0'] + Tc['quadril1']) / 2; oa, oc = (T['ombro0'] + T['ombro1']) / 2, (Tc['ombro0'] + Tc['ombro1']) / 2; k = (oa[1] - qa[1]) / (oc[1] - qc[1]); e.A['corpo'] = e.A['tronco'] = (np.eye(3) * k, qc, qa); e.kt = k
        # cabeca: o cranio dela (da testa para cima e para tras) cai em cima do cranio do adulto, entao bones e chapeus servem
        V, C = sa.V, sc.V; f = np.unique(sa.b['f'][sa.b['g'] == 0]); y = sa.J['l-eye'][1]; cr = f[(V[f, 1] > y + .035) & (sa.W[f, m.OSSOS.index('cab')] > .9)]; a, c = V[cr], C[cr]; ma, mc = a.mean(0), c.mean(0); e.kc = float(((a - ma) * (c - mc)).sum() / ((c - mc) ** 2).sum())
        for o in ('cab', 'maxilar', 'palpS0', 'palpS1', 'palpI0', 'palpI1'): e.A[o] = (np.eye(3) * e.kc, mc, ma)
    def __call__(e, V, W):
        o = np.zeros_like(V)
        for k, n in enumerate(m.OSSOS):
            w = W[:, k]
            if w.any(): A, c, a = e.A[n]; o += w[:, None] * ((V - c) @ A.T + a)
        return o
    def cabeca(e, p): A, c, a = e.A['cab']; return (np.asarray(p) - c) @ A.T + a

def ler(arq):
    b = open(os.path.join(g.SAIDA, arq), 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); base = 8 + n; o = {}
    for q in h['malhas']:
        s, t = q['secoes']['posicao']; P = np.frombuffer(b, np.uint16, q['vertices'] * 3, base + s).reshape(-1, 3) / 65535. * np.array(q['ext']) + np.array(q['min']); o[q['nome']] = P
    return o, h

def escrever(nome, malhas, extra):
    bl = b''; cab = dict(formato='CRI1', malhas=[], **extra)
    def bloco(a):
        nonlocal bl
        o = len(bl); d = a.tobytes(); bl += d + b'\0' * (-len(d) % 4); return [o, len(d)]
    for n, q in malhas.items():
        V, N = q['V'], q['N']; mi, ext = V.min(0), np.maximum(1e-6, V.max(0) - V.min(0)); r = lambda v: [round(float(x), 6) for x in v]
        s = {} if q.get('so_morfo') else dict(posicao=bloco(np.round((V - mi) / ext * 65535).astype(np.uint16)), **({} if N is None else dict(normal=bloco(np.concatenate([np.round(np.clip(N, -1, 1) * 127), np.zeros((len(V), 1))], 1).astype(np.int8))))); mo = []
        for D, DN in q.get('morfos', []):
            i = np.where((np.abs(D).max(1) > 5e-5) | (np.abs(DN).max(1) > .02))[0]; k = max(1e-6, float(np.abs(D).max())); mo.append(dict(n=int(len(i)), k=round(k, 7), i=bloco(i.astype(np.uint32)), d=bloco(np.round(D[i] / k * 32767).astype(np.int16)), nd=bloco(np.round(np.clip(DN[i] / 2, -1, 1) * 127).astype(np.int8))))
        cab['malhas'].append(dict(nome=n, vertices=len(V), min=r(mi), ext=r(ext), secoes=s, morfos=mo))
    js = json.dumps(cab, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(os.path.join(g.SAIDA, nome), 'wb') as f: f.write(b'CRI1' + struct.pack('<I', len(js)) + js + bl)
    print(nome, (8 + len(js) + len(bl)) // 1024, 'KB', [(n, len(q['V']), [x['n'] for x in c['morfos']]) for (n, q), c in zip(malhas.items(), cab['malhas'])]); return 8 + len(js) + len(bl)

def com_expr(s, ext, **corpo):
    """as pecas do rosto em cada expressao (a escala do corpo nao pode mudar por causa dela)"""
    o = []
    for e in EXPR: q = m.Pessoa.__new__(m.Pessoa); q.__dict__.update(s.__dict__); q.b = corpo1.corpo(extras=ext + e, **corpo); q.V = q.G(q.b['v'], s.W); o.append(pecas(q)[0])
    return o

def montar():
    sa = m.Pessoa(); A, _ = pecas(sa); sc = m.Pessoa(extras=ROSTO, **CORPO); C, PC = pecas(sc); e = Encaixe(sa, sc); print('escala do tronco %.3f, da cabeca %.3f' % (e.kt, e.kc))
    return sa, sc, [A] + com_expr(sa, []), [C] + com_expr(sc, ROSTO, **CORPO), e, PC

# ---------- o rosto do Davi: sujeira (vermelho), vermelhidao (verde) e molhado (azul) ----------
def ruido3(p, f, sem=0):
    q = p * f + sem * 7.31; i = np.floor(q).astype(np.int64); t = q - i; t = t * t * (3 - 2 * t); o = 0
    def h(a): v = (a[..., 0] * 73856093) ^ (a[..., 1] * 19349663) ^ (a[..., 2] * 83492791) ^ (sem * 2654435); v = (v ^ (v >> 13)) * 1274126177; return ((v ^ (v >> 16)) & 0xffff) / 65535.
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + h(i + np.array([a, b, c])) * (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
    return o
def fbm(p, f, sem=0): return (ruido3(p, f, sem) * .5 + ruido3(p, f * 2.1, sem + 1) * .27 + ruido3(p, f * 4.3, sem + 2) * .15 + ruido3(p, f * 9.1, sem + 3) * .08)
def ler_tri(arq, nome):
    """uv e triangulos finais (ja na ordem e no lugar da textura do jogo)"""
    b = open(os.path.join(g.SAIDA, arq), 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); q = [q for q in h['malhas'] if q['nome'] == nome][0]; k = 8 + n; s = q['secoes']
    U = np.frombuffer(b, np.uint16, q['vertices'] * 2, k + s['uv'][0]).reshape(-1, 2) / 65535. * np.array(q['uvExt']) + np.array(q['uvMin']); return U, np.frombuffer(b, np.uint32 if q['i32'] else np.uint16, q['indices'], k + s['indice'][0]).reshape(-1, 3).astype(int)
def mapa(V, UV, I, R, T):
    """posicao 3D de cada ponto da textura dentro do retangulo R = [u0, v0, du, dv]"""
    X = np.full((T, T, 3), np.nan); uv = (UV - R[:2]) / R[2:] * T; q = uv[I]; ok = (q.max(1) > 0).all(1) & (q.min(1) < T).all(1) & (V[I][:, :, 1] > 1.44).all(1)
    for t, k in zip(I[ok], q[ok]):
        x0, y0 = np.maximum(0, np.floor(k.min(0) - 1)).astype(int); x1, y1 = np.minimum(T, np.ceil(k.max(0) + 1)).astype(int)
        if x1 <= x0 or y1 <= y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); a, b, c = k; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        w0 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / d; w1 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / d; w2 = 1 - w0 - w1; f = (w0 > -.02) & (w1 > -.02) & (w2 > -.02); P = V[t]
        X[y0:y1, x0:x1][f] = (w0[f][:, None] * P[0] + w1[f][:, None] * P[1] + w2[f][:, None] * P[2])
    return X
def pinta_rosto(V, UV, I, olhos, cz, T=1024):
    from PIL import Image; from scipy import ndimage as nd
    E = np.array(olhos[1]) + [0, 1.6, cz]; ex_, ey, ez = E; f = (V[:, 2] > ez - .062) & (V[:, 1] > ey - .105) & (V[:, 1] < ey + .085) & (np.abs(V[:, 0]) < .075) & (UV[:, 0] < .48) & (UV[:, 1] > .30); U = UV[f]; a, b = U.min(0) - .004, U.max(0) + .004; R = np.concatenate([a, b - a])
    X = mapa(V, UV, I, R, T); fora = np.isnan(X[..., 0]); i = nd.distance_transform_edt(fora, return_distances=False, return_indices=True); X = X[i[0], i[1]]; x, y, z = X[..., 0], X[..., 1], X[..., 2]; ax = np.abs(x); sv = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); g2 = lambda dx, dy, sx, sy: np.exp(-(dx / sx) ** 2 - (dy / sy) ** 2); lado = np.sign(x)
    boca = ey - .0635; dy = y - ey
    # sujeira: po fino por tudo + manchas nas bochechas, testa, queixo e nariz + riscos de esfregar o olho com a mao
    n1, n2, n3 = fbm(X, 38, 1), fbm(X, 95, 5), fbm(X * [1, 3.2, 1], 120, 9); zona = .50 * g2(ax - .040, dy + .038, .026, .030) + .45 * g2(ax, dy - .055, .060, .022) + .42 * g2(ax, dy + .088, .030, .018) + .28 * g2(ax, dy + .034, .010, .014) + .16
    zona *= 1 + .35 * lado * sv(.01, .03, ax); po = zona * sv(.36, .66, n1 * .72 + n2 * .28) * (.55 + .75 * n2); esfrega = .55 * np.exp(-((dy + .016 - .30 * (ax - ex_)) / .0075) ** 2) * sv(.012, .030, ax) * (1 - sv(.052, .070, ax)) * sv(.35, .62, n3); suj = np.clip(po * 1.15 + esfrega, 0, .85)
    # o caminho das lagrimas: do meio e do canto da palpebra ate o queixo, desviando um pouco
    molh = np.zeros_like(x); borda = np.zeros_like(x)
    for s, x0, x1, fim, larg, sem in ((1, ex_ * .98, .0345, -.086, .0019, 1), (-1, ex_ * .93, .0325, -.094, .0021, 2), (1, .0185, .0255, -.062, .0014, 3), (-1, .0190, .0265, -.052, .0013, 4), (-1, ex_ * 1.30, .0425, -.056, .0012, 5)):
        t = np.clip((-.0135 - dy) / (-.0135 - fim), 0, 1); c = x0 + (x1 - x0) * sv(0, .75, t) + .0010 * np.sin(dy * 150 + sem * 2.1) + .00035 * np.sin(dy * 430 + sem); l = larg * (.75 + .5 * ruido3(np.stack([y * 0, y, y * 0], -1), 160, sem)) * (1 + .5 * np.exp(-((t - 1) / .05) ** 2)); d = np.abs(x * s - c) / l; dentro = sv(-.0115, -.0140, dy) * sv(fim - .003, fim + .001, dy) * (x * s > 0); molh = np.maximum(molh, np.exp(-(d / 1.05) ** 2) * dentro); borda = np.maximum(borda, np.exp(-((d - 1.9) / .55) ** 2) * dentro * .22)
    suj = np.clip(suj * (1 - .92 * sv(.18, .6, molh)) + borda * sv(.02, .2, suj + .06), 0, 1)
    # sardas
    rng = np.random.default_rng(11); sar = np.zeros_like(x)
    for _ in range(150):
        cx = rng.normal(0, .026); cy = ey - .026 + rng.normal(0, .0085) - .10 * abs(cx); r = rng.uniform(.00035, .00085); w = rng.uniform(.10, .30); d2 = (x - cx) ** 2 + (y - cy) ** 2; k = d2 < (r * 3) ** 2; sar[k] = np.maximum(sar[k], w * np.exp(-(d2[k] / (r * r)) ** 1.4))
    olheira = .30 * np.exp(-((dy + .0165) / .0055) ** 2) * g2(ax - .026, 0, .017, 1); R1 = np.clip(1 - np.clip(suj + sar * (1 - suj) + olheira * (1 - suj), 0, 1), 0, 1)
    verm = np.clip(.62 * g2(ax, dy + .043, .0125, .010) + .50 * np.exp(-((dy + .0125) / .0050) ** 2) * g2(ax - .028, 0, .019, 1) + .45 * g2(ax - .0135, dy + .004, .006, .007) + .34 * g2(ax - .040, dy + .033, .017, .015) * (.7 + .6 * n1) + .25 * g2(ax, dy - (boca - ey), .017, .007), 0, 1)
    pal = np.exp(-((dy + .0112) / .0022) ** 2) * g2(ax - ex_, 0, .0150, 1) * (z > ez - .012); nariz = .75 * g2(ax - .0045, dy + .0535, .0030, .0050); labio = .45 * g2(ax, dy - (boca - ey), .016, .0055); molh = np.clip(np.maximum.reduce([molh, .8 * pal, nariz, labio]), 0, 1)
    img = np.stack([R1, verm, molh], -1); img[fora & (nd.distance_transform_edt(fora) > 14)] = [1, 0, 0]; bx = np.minimum(np.arange(T), np.arange(T)[::-1]); fd = sv(2, 40, np.minimum(bx[:, None], bx[None])); img = np.array([1, 0, 0]) + (img - [1, 0, 0]) * fd[..., None]
    im = Image.fromarray(np.round(img[::-1] * 255).astype(np.uint8)); by = {}
    for d, t in (('1k', T), ('512', T // 2)): arq = os.path.join(g.SAIDA, 'tex', d, 'davi_rosto.webp'); im.resize((t, t), Image.LANCZOS).save(arq, quality=93, method=6); by[d] = os.path.getsize(arq)
    print('rosto', [round(float(v), 4) for v in R], by); return [round(float(v), 6) for v in R], by

def gerar():
    t0 = time.time(); sa, sc, AA, X, e, PC = montar(); A = AA[0]; by = {}
    for p in X:
        for n, q in p.items(): q['V'] = e(q['V'], q['W'])
    olhos = [(e.cabeca(sc.J[l + '-eye']) - [0, 1.6, sa.cz]).round(5).tolist() for l in 'rl']; mx = e.cabeca(sc.T['maxilar']) - [0, 1.6, sa.cz]
    esq = dict(olhos=olhos, raioOlho=round(float(sc.raio_olho * e.kc), 5), maxilar=[round(float(x), 5) for x in mx], escalaCabeca=round(1 / e.kc, 4))
    # o cabelo anda com o pedaco da cabeca que esta embaixo dele (mesmos vertices nos dois corpos: testa com testa, orelha com orelha)
    pa, pc = (g.somar_sub(dict(x['pele']), 1)['V'] for x in (A, X[0])); f = pa[:, 1] > 1.46; arv, D = cKDTree(pa[f]), (pc - pa)[f]
    def anda(h): h = np.atleast_2d(np.asarray(h, float)); d, i = arv.query(h, k=48); w = 1 / (d * d + (.004 + .5 * d[:, :1]) ** 2); w /= w.sum(1)[:, None]; return h + (D[i] * w[:, :, None]).sum(1)
    # pontos do rosto usados pelo disfarce (temporada 2): canto da boca, bochecha, olho, orbita, meio da boca, gengivas
    esq['pontos'] = anda([[.0215, 1.5315, .126], [.047, 1.546, .092], [.030, 1.604, .122], [.0293, 1.6007, .112], [0, 1.5310, .130], [0, 1.5415, .094], [0, 1.5215, .094]]).round(5).tolist()
    ix = cKDTree(pa).query(ler('corpo_alta.bin')[0]['pele'])[1]; esq['rosto'], tb = pinta_rosto(pc[ix], *ler_tri('corpo_alta.bin', 'pele'), olhos, sa.cz)
    for nivel in ('alta', 'baixa'):
        ref, _ = ler('corpo_%s.bin' % nivel); ref.update(ler('moletom_%s.bin' % nivel)[0]); sai = {}; adu = {}
        for n in ('pele', 'moletom', 'calca', 'bota', 'sobr', 'cilios', 'dentes', 'lingua'):
            sub = SUBN[n] if nivel == 'alta' or n == 'sobr' else 0; a = g.somar_sub(dict(A[n]), sub); d, ix = cKDTree(a['V']).query(ref[n]); assert d.max() < 2.5e-4, (n, nivel, d.max())
            Q = [g.somar_sub(dict(x[n]), sub) for x in X]; N = [cc.normais(q['V'], q['F']) for q in Q]; sai[n] = dict(V=Q[0]['V'][ix], N=N[0][ix])
            if n in ('pele', 'sobr', 'cilios', 'dentes', 'lingua'): sai[n]['morfos'] = [(Q[k]['V'][ix] - Q[0]['V'][ix], N[k][ix] - N[0][ix]) for k in range(1, len(X))]
            if n in ('pele', 'sobr', 'cilios'): Q = [g.somar_sub(dict(x[n]), sub) for x in AA]; N = [cc.normais(q['V'], q['F']) for q in Q]; adu[n] = dict(V=Q[0]['V'][ix], N=None, so_morfo=True, morfos=[(Q[k]['V'][ix] - Q[0]['V'][ix], N[k][ix] - N[0][ix]) for k in range(1, len(AA))])
        for n, v in ler('cabelo_curto_%s.bin' % nivel)[0].items(): sai[n] = dict(V=anda(v), N=None)
        by['crianca1_' + nivel] = escrever('crianca1_%s.bin' % nivel, sai, dict(esqueleto=esq)); by['expressoes1_' + nivel] = escrever('expressoes1_%s.bin' % nivel, adu, {})
    pj = os.path.join(g.SAIDA, 'pessoa.json'); j = json.load(open(pj)); [j['bytes'].pop(k) for k in list(j['bytes']) if 'crianca' in k or 'expressoes' in k]; j['bytes'].update(by); j['tex']['davi_rosto'] = tb; json.dump(j, open(pj, 'w'), separators=(',', ':')); print('feito em', round(time.time() - t0, 1), 's', esq)

if __name__ == '__main__': gerar()
