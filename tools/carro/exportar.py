# exportar.py — grava o carro em motor/25_carro_dados.js:  blender -b -P tools/carro/exportar.py
# Sombra de contato (raios), ferrugem por vertice, posicao em 16 bits, normal em 2 bytes, indices em delta; tudo comprimido e em base64.
import sys, os, runpy, json, zlib, base64, time, math, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); T0 = time.time()
from mathutils.bvhtree import BVHTree
from mathutils import Vector
g = runpy.run_path(os.path.join(AQ, 'carro.py')); from malha import normais
P, PIVO, REG = g['PARTES'], g['PIVO'], g['REG']; YE, RA, ZF, ZR = g['YE'], g['RA'], g['ZF'], g['ZR']
ESP = np.array([-1, 1, 1.]); RODAS = [('roda', 1, .305, ZF), ('roda', -1, .305, ZF), ('roda', 1, .305, ZR), ('rodaMurcha', -1, .240, ZR)]
# ---- cena inteira para a sombra
vs, fs, n = [], [], 0
def bota(V, F):
    global n; vs.append(V); fs.append(F + n); n += len(V)
for p in P:
    if p['m'] == 'vidro' or p['g'] in ('agulha', 'cheirinho'): continue
    if p['g'] in ('roda', 'rodaMurcha'):
        for w, s, y, z in RODAS:
            if w == p['g']: bota(p['V'] * np.array([s, 1, s]) + np.array([s * .69, y, z]), p['F'])
        continue
    bota(p['V'], p['F'])
    if p['par'] or p['g'] == 'portaE': bota(p['V'] * ESP, p['F'][:, ::-1])
bota(np.array([[-9, 0, -9], [9, 0, -9], [9, 0, 9], [-9, 0, 9.]]), np.array([[0, 2, 1], [0, 3, 2]]))
VV, FF = np.concatenate(vs), np.concatenate(fs); arv = BVHTree.FromPolygons(VV.tolist(), FF.tolist(), all_triangles=True); print('arvore', len(FF), '%.1fs' % (time.time() - T0))
NR = int(os.environ.get('RAIOS', '40')); k = np.arange(NR) + .5; r = np.sqrt(k / NR); a = np.pi * (1 + 5 ** .5) * k; DISC = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1)
def sombra(V, N, DISC=DISC):
    out = np.zeros(len(V)); rc = arv.ray_cast; alc = 1.1; NR = len(DISC)
    for i in range(len(V)):
        nn = N[i]; h = np.array([1, 0, 0.]) if abs(nn[0]) < .8 else np.array([0, 1, 0.]); t = np.cross(nn, h); t /= np.linalg.norm(t); b = np.cross(nn, t); D = DISC[:, :1] * t + DISC[:, 1:2] * b + DISC[:, 2:] * nn; o = Vector(V[i] + nn * .0025); s = 0.
        for d in D:
            q = rc(o, Vector(d), alc)[3]; s += 1. if q is None else min(1., (q / alc)) ** .75
        out[i] = s / NR
    return out
def ferrugem(V):
    x, y, z = np.abs(V[:, 0]), V[:, 1], V[:, 2]; f = .85 * np.clip((.47 - y) / .16, 0, 1) ** 1.3
    for zc in (ZF, ZR): d = np.hypot(z - zc, y - YE) - RA; f = np.maximum(f, .85 * np.exp(-(np.maximum(d, 0) / .045) ** 2) * (y > .2) * (x > .6))
    for yl, w in ((.585, .030), (.915, .016)): f = np.maximum(f, .42 * np.exp(-((y - yl) / w) ** 2) * (x > .6))
    f = np.maximum(f, .55 * np.clip((z - 1.90) / .07, 0, 1) * (y > .8)); f = np.maximum(f, .50 * np.exp(-((z - .96) / .05) ** 2) * (y > .9)); f = np.maximum(f, .55 * np.exp(-((z + 1.43) / .06) ** 2) * (y > .9)); f = np.maximum(f, .45 * np.exp(-((z + 2.03) / .035) ** 2)); f = np.maximum(f, .45 * np.exp(-((x - .575) / .035) ** 2) * (y > 1.33)); return np.clip(f, 0, 1)
def oct8(N):
    n = N / np.abs(N).sum(1, keepdims=True); u = n[:, :2].copy(); b = n[:, 2] < 0; u[b] = (1 - np.abs(n[b][:, 1::-1])) * np.where(n[b, :2] >= 0, 1, -1); return np.round(np.clip(u, -1, 1) * 127).astype(int)
# ---- classes de material: tinta | mE | mI (varias pecas num desenho so) | vidro | rot (folha de rotulos) | mostrador | dial | farol | lamp
MATS = []
def classe(p):
    m = p['m']
    if m == 'pintura': return 'tinta'
    if m in ('vidro', 'mostrador', 'dial'): return m
    if m in ('rotulos', 'placa', 'emblema', 'letreiro'): return 'rot'
    if m in ('farolE', 'farolD'): return 'farol'
    if m in ('lampVerm', 'lampAmbar', 'lampRe'): return 'lamp'
    return 'mI' if p['d'] else 'mE'
# peca aberta virada do avesso: o lado de fora e o que tem mais espaco livre na frente
def certa(p, V, N, F):
    if p['m'] in ('vidro', 'chassi') or p['g'] == 'cheirinho': return V, N, F
    s = np.array([1, 1, 1.]); d = np.zeros(3)
    if p['g'] in ('roda', 'rodaMurcha'): d = np.array([.69, .305 if p['g'] == 'roda' else .240, ZF if p['g'] == 'roda' else ZR]); s = np.array([1, 1, 1.]) if p['g'] == 'roda' else np.array([-1, 1, -1.]); d = d * np.array([s[0], 1, 1])
    i = np.unique(np.linspace(0, len(V) - 1, 40).astype(int)); D = DISC[::3]; a, b = sombra(V[i] * s + d, N[i] * s, D), sombra(V[i] * s + d, -N[i] * s, D)
    if b.mean() > a.mean() + .06: virou.append((p['g'], p['m'], len(V), round(float(a.mean()), 2), round(float(b.mean()), 2))); return normais(p['V'], p['F'][:, ::-1], p['ang'])
    if abs(b.mean() - a.mean()) < .10: duvida.append((p['g'], p['m'], len(V), round(float(a.mean()), 2), round(float(b.mean()), 2)))
    return V, N, F
virou, duvida = [], []
grupos = {}
for p in P:
    V, N, F = certa(p, *normais(p['V'], p['F'], p['ang'])); c = classe(p); uv = None
    if 'uv' in p: ce, U, W, r = p['uv']; uv = np.stack([(V - ce) @ U + .5, (V - ce) @ W + .5], 1)
    elif p['m'] in ('placa', 'emblema', 'letreiro', 'mostrador'):
        l, h = V.min(0), V.max(0); s = 1 if V[:, 2].mean() > 1.5 else -1; u = (V[:, 0] - l[0]) / (h[0] - l[0]); uv = np.stack([u if s > 0 else 1 - u, (V[:, 1] - l[1]) / (h[1] - l[1])], 1); r = REG.get(p['m'])
    if uv is not None:
        uv = np.clip(uv, 0, 1)
        if c == 'rot': x0, y0, x1, y1 = r; uv = np.stack([(x0 + 1.5 + uv[:, 0] * (x1 - x0 - 3)) / 1024, 1 - (y1 - 1.5 - uv[:, 1] * (y1 - y0 - 3)) / 1024], 1)
    if p['m'] not in MATS: MATS.append(p['m'])
    q = grupos.setdefault((p['g'], c, p['par']), dict(V=[], N=[], F=[], M=[], U=[], n=0)); q['V'].append(V); q['N'].append(N); q['F'].append(F + q['n']); q['M'].append(np.full(len(V), MATS.index(p['m']))); q['U'].append(uv); q['n'] += len(V)
ESC = 2.4; cab, partes, tv, tf = [], [], 0, 0
def planos(d, by): # inteiros -> zigue-zague em planos de bytes (comprime melhor)
    d = np.asarray(d, np.int64); d = (d + 32768) % 65536 - 32768 if by == 2 else d; z = (np.abs(d) * 2 - (d < 0)).astype(np.uint32) if by != 1 else (d & 255).astype(np.uint32); assert z.max() < 1 << (8 * by); return b''.join(((z >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(by))
for (gr, c, pr), q in grupos.items():
    V, N, F, M = np.concatenate(q['V']), np.concatenate(q['N']), np.concatenate(q['F']), np.concatenate(q['M']); U = np.concatenate(q['U']) if q['U'][0] is not None else None
    # vertices na ordem em que os triangulos usam
    fl = F.ravel(); _, pri = np.unique(fl, return_index=True); ordem = fl[np.sort(pri)]; novo = np.full(len(V), -1); novo[ordem] = np.arange(len(ordem)); V, N, M = V[ordem], N[ordem], M[ordem]; F = novo[F]; U = U[ordem] if U is not None else None
    desl = np.zeros(3) if gr not in ('roda', 'rodaMurcha') else np.array([.69 if gr == 'roda' else .69, .305 if gr == 'roda' else .240, ZF if gr == 'roda' else ZR]); sinal = 1 if gr != 'rodaMurcha' else -1
    if gr == 'rodaMurcha': A = sombra(V * np.array([-1, 1, -1]) + desl * np.array([-1, 1, 1]), N * np.array([-1, 1, -1]))
    else: A = sombra(V + desl, N)
    Q = np.round(V / ESC * 32767).astype(int); O = oct8(N); alto, cod = 0, []
    for i in F.ravel().tolist():
        cod.append(alto - i); alto = max(alto, i + 1)
    s = b''.join([planos(np.diff(Q[:, j], prepend=0), 2) for j in range(3)] + [planos(np.diff(O[:, j], prepend=0), 1) for j in range(2)] + [planos(np.diff(np.round(A * 255).astype(int), prepend=0), 1)])
    if c not in ('vidro', 'rot', 'mostrador', 'dial', 'farol'): s += planos(np.diff(np.round(ferrugem(V) * 255).astype(int), prepend=0), 1) if c == 'tinta' else planos(np.diff(M, prepend=0), 1)
    if U is not None: s += b''.join(planos(np.diff(np.round(U[:, j] * 65535).astype(int), prepend=0), 3) for j in range(2))
    s += b''.join(((np.array(cod, np.uint32) >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(2)); assert max(cod) < 65536 and len(V) < 65536
    cab.append(dict(g=gr, c=c, p=int(pr), v=len(V), f=len(F), u=int(U is not None))); partes.append(s); tv += len(V); tf += len(F)
h = json.dumps(dict(e=ESC, m=MATS, piv={k: [round(float(x), 5) for x in v] for k, v in PIVO.items()}, p=cab), separators=(',', ':')).encode(); bruto = len(h).to_bytes(4, 'little') + h + b''.join(partes); z = zlib.compressobj(9, zlib.DEFLATED, -15, 9); comp = z.compress(bruto) + z.flush(); b = base64.b64encode(comp).decode()
sai = os.path.join(AQ, '..', '..', 'motor', '25_carro_dados.js')
with open(sai, 'w') as f: f.write('// carro_dados.js — malha do carro velho (gerado por tools/carro/exportar.py: nao editar a mao)\nJ.CARRO_DADOS = [' + str(len(bruto)) + ', \'' + b + "'];\n")
print(tv, 'vertices', tf, 'triangulos |', len(bruto) // 1024, 'KB ->', len(comp) // 1024, 'KB ->', len(b) // 1024, 'KB em base64 |', len(cab), 'malhas | %.1fs' % (time.time() - T0)); print('viradas:', len(virou), '| em duvida:', len(duvida))
