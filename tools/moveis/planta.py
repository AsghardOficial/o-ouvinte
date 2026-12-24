#!/usr/bin/env python3
# planta.py — confere a "casa cheia" (motor/56_cheia.js) em cima da planta tirada do jogo e desenha os mapas
# uso: python3 tools/moveis/planta.py [terreo|cima|porao|tudo] [comeco do nome dos mapas] ; imprime os problemas (sem nada = tudo certo)
# planta/planta.json = a casa antiga tirada do jogo (colisao, portas, janelas, quadros, gavetas, esconderijos, nascimentos); planta/caixas.json = medidas das pecas
# (apague caixas.json e use PECAS=<pastas dos .npz, separadas por :> depois de mudar o tamanho de alguma peca)
import json, sys, os, math, re, numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__)); Q = AQUI + '/planta'; RAIZ = os.path.dirname(os.path.dirname(AQUI)); PASTAS = [p for p in os.environ.get('PECAS', '').split(':') if p]; K = 1.25; AND = 3.2
P = json.load(open(Q + '/planta.json'))
def bloco(s, nome): # JSON entre /*nome*/ e /*fim nome*/ no fonte (com comentarios // no fim da linha)
    i = s.find('/*' + nome + '*/'); j = s.find('/*fim ' + nome + '*/')
    if i < 0: return None
    t = re.sub(r'//[^\n"]*$', '', s[i + len(nome) + 4:j], flags=re.M); t = re.sub(r',(\s*[\]}])', r'\1', t); return json.loads(t)
SRC = RAIZ + '/motor/56_cheia.js'
fonte = open(SRC, encoding='utf-8').read() if os.path.exists(SRC) else ''
COL = bloco(fonte, 'COLISAO') or {}; PEC = bloco(fonte, 'PECAS') or []; PAR = bloco(fonte, 'PAREDES') or []
MED = json.load(open(Q + '/caixas.json')) if os.path.exists(Q + '/caixas.json') else {}
if not MED: # medidas visuais (npz)
    for f in sorted({f for p in PASTAS for f in os.listdir(p)}):
        n = f[:-4]
        if not f.endswith('.npz') or n in MED: continue
        p = next(q + '/' + f for q in PASTAS if os.path.exists(q + '/' + f))
        d = np.load(p); piv = {s.split('=')[0]: [float(x) for x in s.split('=')[1].split(',')] for s in d['pontos'].tolist() if s}; lo, hi = np.full(3, 9e9), np.full(3, -9e9)
        for i in range(int(d['n'])): g = str(d[f'{i}_g']).split('|')[0]; V = d[f'{i}_V'] + np.array(piv.get(g, [0, 0, 0]) if g != 'fixo' else [0, 0, 0]); lo, hi = np.minimum(lo, V.min(0)), np.maximum(hi, V.max(0))
        MED[n] = [round(float(v), 3) for v in (*lo, *hi)]
    json.dump(MED, open(Q + '/caixas.json', 'w'))
BX, BZ = [0, 9, 13, 15, 18, 24], [0, 3.5, 5, 7, 9, 10, 11, 12, 14, 18]; E = 1.5
def girar(lx, lz, ang): c, s = math.cos(ang), math.sin(ang); return lx * c + lz * s, -lx * s + lz * c
def caixaMundo(x, y, z, ang, b, s=1.): # caixa local [x0,y0,z0,x1,y1,z1] -> caixa no mundo (alinhada)
    c = [girar(a * K * s, q * K * s, ang) for a in (b[0], b[3]) for q in (b[2], b[5])]; xs, zs = [p[0] for p in c], [p[1] for p in c]; return [x + min(xs), z + min(zs), x + max(xs), z + max(zs), y + b[1] * K * s, y + b[4] * K * s]
def poli(x, z, ang, b, s=1.): return [(x + p[0], z + p[1]) for p in (girar(a * K * s, q * K * s, ang) for a, q in ((b[0], b[2]), (b[3], b[2]), (b[3], b[5]), (b[0], b[5])))]
prob = []
def erro(*a): prob.append(' '.join(str(q) for q in a))
TAP = []
def ler():
    R = []
    for k, r in enumerate(PEC):
        nome, a, x, z, rot = r[:5]; o = r[5] if len(r) > 5 else {}; s = o.get('s', 1.); y = a * AND + (o.get('y', 0) + (2.4 if o.get('teto') else 0)) * K; ang = rot * math.pi / 2; m = nome.split('+')[0]
        if m == 'tapete': TAP.append((a, x, z, rot, o)); continue
        if m not in MED: erro('NAO EXISTE', nome); continue
        vis = caixaMundo(x, y, z, ang, MED[m], s); cs = []
        if not o.get('livre'):
            for lx, lz, hx, hz, y0, y1 in COL.get(m, []):
                X, Z = girar(lx * K * s, lz * K * s, ang); q = abs(rot - round(rot)) < .02; ca, sa = abs(math.cos(ang)), abs(math.sin(ang)); f = 1. if q else .88; wx, wz = (ca * hx + sa * hz) * K * s * f, (sa * hx + ca * hz) * K * s * f
                if not q: # peca torta: caixa que da a mesma area
                    pass
                cs.append([x + X - wx, z + Z - wz, x + X + wx, z + Z + wz, y + y0 * K * s, y + y1 * K * s])
        R.append(dict(k=k, nome=nome, a=a, x=x, z=z, ang=ang, o=o, vis=vis, cs=cs, pol=poli(x, z, ang, MED[m], s), rot=rot))
    return R
NOVAS = ler()
CMD = P['comodos']
def comodo(a, x, z): return next((r for r in CMD if r[0] == a and r[1] <= x <= r[3] and r[2] <= z <= r[4]), None)
def cruza(a, b, f=0.): return min(a[2], b[2]) - max(a[0], b[0]) > f and min(a[3], b[3]) - max(a[1], b[1]) > f and min(a[5], b[5]) - max(a[4], b[4]) > f
VELHAS = [c for c in P['col']]
LARG = dict(porta=1.1, arco=2.2, vaoG=2.2); NOVAP = []
for a_, x0, z0, x1, z1, abs_ in PAR:
    hz = z0 == z1; fx = z0 if hz else x0; cur, fim = (x0, x1) if hz else (z0, z1); yb = a_ * AND
    def trecho(i, j, ya, yb_):
        if j - i > .02: NOVAP.append([i, fx - .08, j, fx + .08, ya, yb_] if hz else [fx - .08, i, fx + .08, j, ya, yb_])
    for c_, w_, t_ in sorted(abs_): w_ = LARG.get(t_, w_); trecho(cur, c_ - w_ / 2, yb, yb + 3.); trecho(c_ - w_ / 2, c_ + w_ / 2, yb + (2.4 if t_ == 'arco' else 2.2), yb + 3.); cur = c_ + w_ / 2
    trecho(cur, fim, yb, yb + 3.)
VELHAS = [c for c in VELHAS if not any(abs(c[0] - q[0]) < .03 and abs(c[1] - q[1]) < .03 and abs(c[2] - q[2]) < .03 and abs(c[3] - q[3]) < .03 and abs(c[4] - q[4]) < .05 for q in NOVAP)] + NOVAP
CAM = [] # (nome, andar, de, para, olhar) em metros do mundo
def anda(c): return {-1: -1, 0: 0, 1: 1}[int(math.floor((c[4] + .5) / AND + .001))] if c[4] > -3.3 else -1
def conferir(a):
    y0 = a * AND; N = [p for p in NOVAS if p['a'] == a]; V = [c for c in VELHAS if c[4] < y0 + 2.9 and c[5] > y0 + .05]
    zonas = [] # (nome, caixa, altura minima do que incomoda)
    for p in P['portas']:
        if p['c'] != a: continue
        L = 1.06; ax, bx = p['a'], p['b']
        if p['id'] == 'saida': zonas.append(('porta saida', [p['x'] - 1.2, p['z'] - 2.6, p['x'] + 1.2, p['z'], y0 + .06, y0 + 2.2], 0)); continue
        if p['horiz']: zonas += [('porta ' + p['id'] + ' (giro)', [ax - .12, p['z'], ax + L + .1, p['z'] + L + .1, y0 + .06, y0 + 2.2], 0), ('porta ' + p['id'] + ' (sul)', [ax - .05, p['z'], bx + .05, p['z'] + 1.5, y0 + .06, y0 + 2.2], 0), ('porta ' + p['id'] + ' (norte)', [ax - .05, p['z'] - 1.4, bx + .05, p['z'], y0 + .06, y0 + 2.2], 0)]
        else: zonas += [('porta ' + p['id'] + ' (giro)', [p['x'] - L - .1, ax - .12, p['x'], ax + L + .1, y0 + .06, y0 + 2.2], 0), ('porta ' + p['id'] + ' (oeste)', [p['x'] - 1.5, ax - .05, p['x'], bx + .05, y0 + .06, y0 + 2.2], 0), ('porta ' + p['id'] + ' (leste)', [p['x'], ax - .05, p['x'] + 1.4, bx + .05, y0 + .06, y0 + 2.2], 0)]
    if a == 0: zonas += [('arco oeste', [12.2, 20.8, 14.8, 23.2, .06, 2.4], 0), ('arco leste', [21.2, 20.8, 23.8, 23.2, .06, 2.4], 0), ('escada sul', [19.5, 16.5, 22.4, 18.3, .06, 2.4], 0), ('escada norte', [19.5, 5.7, 22.4, 7.5, .06, 2.4], 0), ('rota da fuga', [17.3, 6, 19.3, 26.5, .06, 2.2], 0)]
    if a == 1: zonas += [('escada', [19.5, 5.7, 22.4, 7.5, y0 + .06, y0 + 2.4], 0)]
    if a == -1: zonas += [('escada', [19.5, 16.5, 22.4, 18.6, y0 + .06, y0 + 2.4], 0), ('parede falsa', [13.6, 14.6, 18.4, 19.4, y0 + .06, y0 + 2.6], 0), ('rota do resgate', [14, 16.6, 22.5, 18.8, y0 + .06, y0 + 2.4], 0), ('quadro de energia', [34.2, 6.9, 35.8, 8.5, y0 + .06, y0 + 2.4], 0)]
    for x, z, nx, nz, w, piso in P['janelas']:
        if abs(piso - y0) > .1: continue
        tx, tz = abs(nz), abs(nx); d = .75; c = [x + min(0, nx * d) - tx * w / 2, z + min(0, nz * d) - tz * w / 2, x + max(0, nx * d) + tx * w / 2, z + max(0, nz * d) + tz * w / 2, y0 + 1.15, y0 + 2.2]; zonas.append((f'janela ({x:.1f},{z:.1f})', c, 1))
    for m in P['mov']:
        if m[0].startswith('quadro') or m[0].startswith('espelho'):
            if not (y0 < m[2] < y0 + 3): continue
            nx, nz = math.sin(m[4]), math.cos(m[4]); tx, tz = abs(nz), abs(nx); L = .55; d = .9; c = [m[1] + min(0, nx * d) - tx * L, m[3] + min(0, nz * d) - tz * L, m[1] + max(0, nx * d) + tx * L, m[3] + max(0, nz * d) + tz * L, m[2] - .55, m[2] + .55]; zonas.append((f'{m[0]} ({m[1]:.1f},{m[3]:.1f})', c, 1))
    for e in P['esc_']:
        if abs(e[2] - y0) > .2: continue
        zonas.append((f'esconderijo {e[0]} ({e[1]:.1f},{e[3]:.1f})', [e[1] - .62, e[3] - .62, e[1] + .62, e[3] + .62, y0 + .06, y0 + 2.2], 0))
    for g in P['gav']:
        if not (y0 - .1 < g[2] < y0 + 2): continue
        d = 1.05; w = g[7] / 2; tx, tz = abs(g[5]), abs(g[4]); c = [g[1] + min(0, g[4] * d) - tx * w, g[3] + min(0, g[5] * d) - tz * w, g[1] + max(0, g[4] * d) + tx * w, g[3] + max(0, g[5] * d) + tz * w, y0 + .06, y0 + 2.0]; zonas.append((f'gaveta {g[0]} ({g[1]:.1f},{g[3]:.1f})', c, 0))
    for s in P['spots']:
        if s[0].startswith('gav') or not (y0 - .1 < s[2] < y0 + 2.9): continue
        zonas.append((f'lugar de item {s[0]} ({s[1]:.1f},{s[3]:.1f})', [s[1] - .2, s[3] - .2, s[1] + .2, s[3] + .2, s[2], s[2] + .35], 1))
    if a == 0: zonas += [(f'nascer ({x},{z})', [x - .75, z - .75, x + .75, z + .75, .06, 2], 0) for x, z in P['spawn']]
    if a == -1: x, z = P['spawnM']; zonas.append(('nascer do monstro', [x - 1.2, z - 1.2, x + 1.2, z + 1.2, y0 + .06, y0 + 2.4], 0))
    for nome, (hx, ha, hz) in HIST.items():
        if ha == a: zonas.append(('historia ' + nome, [hx - .7, hz - .7, hx + .7, hz + .7, y0 + .06, y0 + 2.2], 0))
    # cameras das cenas: nada em volta da camera nem no meio do que ela olha
    for nome, ca, de, pa, ol in CAM:
        if ca != a: continue
        for i in range(5):
            c = [de[j] + (pa[j] - de[j]) * i / 4 for j in range(3)]; d = [ol[j] - c[j] for j in range(3)]; L = math.sqrt(sum(v * v for v in d)); zonas.append(('camera ' + nome, [c[0] - .32, c[2] - .32, c[0] + .32, c[2] + .32, c[1] - .3, c[1] + .3], 1))
            for q in np.arange(.4, L * .82, .25): p_ = [c[j] + d[j] / L * q for j in range(3)]; w = .06 + q * .05; zonas.append(('olhar da camera ' + nome, [p_[0] - w, p_[2] - w, p_[0] + w, p_[2] + w, p_[1] - w * .6, p_[1] + w * .6], 1))
    # parede nova nao tampa nada
    for q in NOVAP:
        if not (y0 - .1 < q[4] < y0 + 1): continue
        for nome, z, tipo in zonas:
            if cruza(q, z, .02) and 'rota do resgate' not in nome: erro('PAREDE NOVA TAMPA', [round(v, 2) for v in q[:4]], '->', nome)
        for c in P['col']:
            if c[4] < y0 + 2.5 and c[5] > y0 + .05 and not (c[5] - c[4] > 1.05 and min(c[2] - c[0], c[3] - c[1]) < .3) and cruza(q, c, .03): erro('PAREDE NOVA BATE', [round(v, 2) for v in q[:4]], 'em', [round(v, 2) for v in c])
    vistos = set()
    for p in N:
        o = p['o']; rs = p['nome'] + f"#{p['k']} ({p['x']},{p['z']})"; vis = p['vis']; cm = comodo(a, p['x'], p['z'])
        if not cm: erro('FORA', rs); continue
        ig = o.get('ok', '') # nomes de zonas liberadas
        chato = p['nome'].startswith('chao')
        # parede: a parte visivel nao entra em parede (colisor antigo com y1-y0 > 2.5) nem sai do comodo
        for c in V:
            alto = c[5] - c[4] > 1.05 and min(c[2] - c[0], c[3] - c[1]) < .3
            for q in ([vis] if (alto and not chato) else p['cs']):
                fx, fz = min(q[2], c[2]) - max(q[0], c[0]), min(q[3], c[3]) - max(q[1], c[1]); fy = min(q[5], c[5]) - max(q[4], c[4]); lim = .045 if alto else .03
                if fx > lim and fz > lim and fy > .03 and 'velha' not in ig: erro('BATE', rs, 'na parede' if alto else 'em movel antigo', [round(v, 2) for v in c], f'entra {min(fx, fz):.2f}'); break
        if vis[5] > y0 + 3.02 or (vis[4] < y0 - .06): erro('ALTURA', rs, round(vis[4] - y0, 2), round(vis[5] - y0, 2))
        caixas = p['cs'] if p['cs'] else ([] if chato or o.get('livre') or o.get('mole') else [])
        for nome, z, tipo in zonas:
            alvo = p['cs'] if tipo == 0 else [vis]
            if chato and tipo == 0: continue
            if any(cruza(q, z, .02) for q in alvo) and not any(t and t in nome for t in ig.split(',')): (p['k'], nome) in vistos or erro('TAMPA', rs, '->', nome); vistos.add((p['k'], nome))
            elif tipo == 0 and not p['cs'] and not chato and cruza(vis, z, .05) and vis[4] < y0 + 2.0 and not any(t and t in nome for t in ig.split(',')): erro('TAMPA (solta)', rs, '->', nome)
    for i, p in enumerate(N):
        for q in N[i + 1:]:
            if p['o'].get('g') and p['o'].get('g') == q['o'].get('g'): continue
            if any(cruza(u, v, .03) for u in p['cs'] for v in q['cs']): erro('SE BATEM', p['nome'], (p['x'], p['z']), q['nome'], (q['x'], q['z']))
            elif not p['nome'].startswith('chao') and not q['nome'].startswith('chao') and cruza(p['vis'], q['vis'], .10) and not (p['o'].get('em') or q['o'].get('em')): erro('ENCOSTAM', p['nome'], (p['x'], p['z']), q['nome'], (q['x'], q['z']))
    return zonas
HIST = {} # preenchido abaixo: x, andar, z
def mapa1(v, B):
    for a, b in zip(B[:-1], B[1:]):
        if v <= b or b == B[-1]:
            m = min(1.1, (b - a) * .3); A, Bn = a * E, b * E
            if v - a < m: return A + (v - a)
            if b - v < m: return Bn - (b - v)
            return A + m + (v - a - m) * ((Bn - A - 2 * m) / (b - a - 2 * m))
M_ = lambda x, z: (mapa1(x, BX), mapa1(z, BZ))
for nome, (x, a, z) in dict(c1ini=(12, 0, 16.6), c1mon=(11, 1, 8), c2ini=(19.5, 1, 13), c2mon=(20, -1, 11), c3ini=(21, -1, 5), c3mon=(20, 1, 15), c2caldeira=(21, -1, 3.5)).items(): q = M_(x, z); HIST[nome] = (q[0], a, q[1])
def PC(x, a, z, h): q = M_(x, z); return (q[0], a * AND + h, q[1])
for l in '''c1a|12,0,17.5,1.45|12,0,15.9,1.6|12,0,15,2.3
c1b|6.8,0,15.6,1.45|4.8,0,14.4,1.3|.3,0,13,1.7
c1c|14,0,3.7,1.75|14,0,4.4,1.6|14,0,6.5,.6
acorda|11.5,1,12.6,1.5|11.3,1,11.3,1.6|11,1,8,1.9
c1fim|19.2,1,13.4,1.55|20.4,1,15.2,1.25|21.3,1,16.9,.75
c2a|19,1,12.6,1.5|20.5,1,13.4,1.45|24,1,14,1.5
c2b|18.6,1,12,1.2|19.1,1,11.4,1.0|19.5,1,10.4,.5
c2c|21,1,15.5,1.7|20.2,1,14.4,1.65|17,1,12,1.2
c2caixa|17.3,0,12.2,1.35|18.4,0,13.1,1.1|19.5,0,14,.82
c2fim|19.6,-1,3.8,1.5|22.2,-1,3.6,1.3|24,-1,3.5,1.1
c3a|12.2,-1,12.6,1.55|10.6,-1,11.7,1.35|9.15,-1,11.4,1.0
c3c|14,-1,12.6,1.2|14,-1,12,1.3|14,0,6,2.4'''.split('\n'):
    n_, a_, b_, c_ = l.split('|'); v = [[float(q) for q in t.split(',')] for t in (a_, b_, c_)]; CAM.append((n_, int(v[0][1]), PC(v[0][0], v[0][1], v[0][2], v[0][3]), PC(v[1][0], v[1][1], v[1][2], v[1][3]), PC(v[2][0], v[2][1], v[2][2], v[2][3])))
if __name__ == '__main__':
    qual = sys.argv[1] if len(sys.argv) > 1 else 'tudo'; saida = sys.argv[2] if len(sys.argv) > 2 else '/tmp/mapa'
    F = lambda t: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', t)
    for a, nm in ((0, 'terreo'), (1, 'cima'), (-1, 'porao')):
        if qual not in ('tudo', nm): continue
        n0 = len(prob); zonas = conferir(a); y0 = a * AND
        S = 50; W, D = 36, 27; im = Image.new('RGB', (W * S + 60, D * S + 60), '#1c1f24'); g = ImageDraw.Draw(im, 'RGBA'); T = lambda x, z: (30 + x * S, 30 + z * S)
        for r in CMD:
            if r[0] != a: continue
            g.rectangle([*T(r[1], r[2]), *T(r[3], r[4])], fill='#2b2f36', outline='#555')
        for x in range(W + 1): g.line([T(x, 0), T(x, D)], fill=(255, 255, 255, 34 if x % 5 else 70)); g.text((T(x, 0)[0] - 6, 6), str(x), fill='#aaa', font=F(13))
        for z in range(D + 1): g.line([T(0, z), T(W, z)], fill=(255, 255, 255, 34 if z % 5 else 70)); g.text((4, T(0, z)[1] - 8), str(z), fill='#aaa', font=F(13))
        for nome, z, tipo in zonas:
            cor = (255, 80, 60, 40) if nome.startswith(('porta', 'arco', 'escada', 'rota', 'parede')) else (90, 160, 255, 40) if nome.startswith('janela') else (255, 220, 80, 34) if nome.startswith('gaveta') else (120, 255, 140, 40) if nome.startswith(('esc', 'nascer', 'hist', 'quadro de')) else (220, 120, 255, 34); g.rectangle([*T(z[0], z[1]), *T(z[2], z[3])], fill=cor)
        for c in VELHAS:
            if c[4] >= y0 + 2.2 or c[5] <= y0 + .05: continue
            par = min(c[2] - c[0], c[3] - c[1]) < .3 and c[5] - c[4] > 2.4; g.rectangle([*T(c[0], c[1]), *T(c[2], c[3])], fill='#d8d2c4' if par else '#7a6a50' if c[5] - y0 > 1.2 else '#a08a62', outline='#111')
        for m in P['mov']:
            if not (y0 - .2 < m[2] < y0 + 3): continue
            if m[0] in ('pernaMesa', 'miolo', 'chapeleira', 'croche'): continue
            g.text(T(m[1] - .3, m[3] - .1), m[0].replace('mesaG_', '').replace('prateleira', 'pr')[:9], fill='#ffe9b0', font=F(10))
        for t in TAP:
            if t[0] == a: q = [T(t[1] + dx, t[2] + dz) for dx, dz in (girar(u * t[4]['w'] / 2, v * t[4]['d'] / 2, t[3] * math.pi / 2) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)))]; g.polygon(q, outline=(255, 140, 140, 160), fill=(160, 40, 40, 26))
        for q in NOVAP:
            if y0 - .1 < q[4] < y0 + 1: g.rectangle([*T(q[0], q[1]), *T(q[2], q[3])], fill='#ffffff', outline='#f33')
        for nome, ca, de, pa, ol in CAM:
            if ca == a: g.line([T(de[0], de[2]), T(pa[0], pa[2])], fill='#ff66cc', width=4); g.line([T(pa[0], pa[2]), T(ol[0], ol[2])], fill=(255, 102, 204, 90), width=1); g.text(T(pa[0], pa[2]), nome, fill='#ff66cc', font=F(11))
        for p in NOVAS:
            if p['a'] != a: continue
            pt = [T(*q) for q in p['pol']]; g.polygon(pt, fill=(70, 190, 170, 60 if p['cs'] else 26), outline=(120, 240, 210, 255) if p['cs'] else (120, 240, 210, 110))
            for c in p['cs']: g.rectangle([*T(c[0], c[1]), *T(c[2], c[3])], fill=(40, 150, 140, 120), outline=(20, 60, 60, 255))
            fx, fz = girar(0, 1, p['ang']); cx, cz = sum(q[0] for q in p['pol']) / 4, sum(q[1] for q in p['pol']) / 4; g.line([T(cx, cz), T(cx + fx * .35, cz + fz * .35)], fill='#ff9', width=2); g.text(T(cx - .35, cz - .1), p['nome'][:11], fill='#eafffa', font=F(11))
        for s in P['spots']:
            if y0 - .1 < s[2] < y0 + 2.9 and not s[0].startswith('gav'): x, y = T(s[1], s[3]); g.ellipse([x - 3, y - 3, x + 3, y + 3], fill='#f6f')
        # caminhos: folga (metros ate o obstaculo mais perto) numa grade de 10 cm
        cel = .1; nx, nz = int(W / cel), int(D / cel); ob = np.ones((nx, nz), bool)
        for r in CMD:
            if r[0] == a: ob[int(r[1] / cel):int(r[3] / cel), int(r[2] / cel):int(r[4] / cel)] = False
        todas = [c for c in VELHAS if c[4] < y0 + 1.6 and c[5] > y0 + .1] + [c for p in NOVAS if p['a'] == a for c in p['cs'] if c[4] < y0 + 1.6 and c[5] > y0 + .12]
        for c in todas: ob[max(0, int(round(c[0] / cel))):int(round(c[2] / cel)), max(0, int(round(c[1] / cel))):int(round(c[3] / cel))] = True
        E_ = P['esc']; ex = (int(E_['x0'] / cel), int(E_['x1'] / cel), int(E_['z0'] / cel), int(E_['z1'] / cel)); ob[ex[0]:ex[1], ex[2]:ex[3]] = True
        folga = ndimage.distance_transform_edt(~ob) * cel
        pts = {}
        for p in P['portas']:
            if p['c'] != a: continue
            for s in (-1, 1): q = (p['x'], p['z'] + s * .9) if p['horiz'] else (p['x'] + s * .9, p['z']); (0 < q[0] < W and 0 < q[1] < D and comodo(a, *q)) and pts.__setitem__(p['id'] + ('+' if s > 0 else '-'), q)
        if a == 0: pts.update({'arcoO-': (12.4, 22), 'arcoO+': (14.6, 22), 'arcoL-': (21.4, 22), 'arcoL+': (23.6, 22), 'escS': (21, 17.4), 'escN': (21, 6.6)})
        if a == 1: pts['escN'] = (21, 6.6)
        if a == -1: pts.update({'escS': (21, 17.4), 'falsa': (14.6, 17), 'energia': (34.8, 7.7)})
        for e in P['esc_']:
            if abs(e[2] - y0) < .2: pts[f'esc{e[1]:.0f},{e[3]:.0f}'] = (e[1], e[3])
        for i in P['inter']:
            pass
        ref = 'escS' if a != 1 else 'escN'
        def nivel(r): # comodos ligados quando a folga minima e r (portas contam como abertas)
            liv = folga >= r
            for p in P['portas']:
                if p['c'] == a: x0, x1, z0, z1 = (p['a'], p['b'], p['z'] - .75, p['z'] + .75) if p['horiz'] else (p['x'] - .75, p['x'] + .75, p['a'], p['b']); liv[int(x0 / cel):int(x1 / cel), int(z0 / cel):int(z1 / cel)] |= ~ob[int(x0 / cel):int(x1 / cel), int(z0 / cel):int(z1 / cel)]
            return ndimage.label(liv)[0]
        maxr = {k: 0 for k in pts}
        for r in np.arange(.35, 1.01, .05):
            L = nivel(r); base = L[int(pts[ref][0] / cel), int(pts[ref][1] / cel)]
            for k, (x, z) in pts.items():
                viz = L[max(0, int(x / cel) - 4):int(x / cel) + 5, max(0, int(z / cel) - 4):int(z / cel) + 5]
                if base and (viz == base).any(): maxr[k] = r
        ap = {k: round(v * 2, 2) for k, v in maxr.items() if v < .62}
        if ap: erro('PASSAGEM ESTREITA', nm, ap)
        L = nivel(.40); base = L[int(pts[ref][0] / cel), int(pts[ref][1] / cel)]; alc = L == base
        for g_ in P['gav']:
            if y0 - .1 < g_[2] < y0 + 2:
                X, Z = g_[1] + g_[4] * .75, g_[3] + g_[5] * .75; v = alc[max(0, int(X / cel) - 6):int(X / cel) + 7, max(0, int(Z / cel) - 6):int(Z / cel) + 7]
                if not v.any(): erro('GAVETA SEM CAMINHO', g_[0], (round(g_[1], 1), round(g_[3], 1)))
        for s in P['spots']:
            if y0 - .1 < s[2] < y0 + 2.9 and not s[0].startswith('gav'):
                v = alc[max(0, int(s[1] / cel) - 14):int(s[1] / cel) + 15, max(0, int(s[3] / cel) - 14):int(s[3] / cel) + 15]
                if not v.any(): erro('ITEM SEM CAMINHO', s[0], (round(s[1], 1), round(s[3], 1)))
        presa = (folga >= .40) & ~alc
        lb, n = ndimage.label(presa)
        for i in range(1, n + 1):
            v = np.argwhere(lb == i)
            if len(v) > 60: erro('BOLSAO FECHADO', nm, (round(v[:, 0].mean() * cel, 1), round(v[:, 1].mean() * cel, 1)), f'{len(v) * cel * cel:.1f} m2')
        inf = []
        for r in CMD:
            if r[0] != a: continue
            s = (slice(int(r[1] / cel), int(r[3] / cel)), slice(int(r[2] / cel), int(r[4] / cel))); m = ob[s].copy(); area = m.size; f = folga[s]; k = np.unravel_index(np.argmax(f), f.shape); ch = np.zeros_like(m)
            for p in NOVAS:
                if p['a'] == a and p['vis'][4] < y0 + 1: c = p['vis']; ch[max(0, int((c[0] - r[1]) / cel)):max(0, int((c[2] - r[1]) / cel)), max(0, int((c[1] - r[2]) / cel)):max(0, int((c[3] - r[2]) / cel))] = True
            inf.append(f"{r[5]}: {100 * m.mean():.0f}% (visual {100 * (m | ch).mean():.0f}%) vazio r={f.max():.1f} em ({r[1] + k[0] * cel:.1f},{r[2] + k[1] * cel:.1f}) pecas {sum(1 for p in NOVAS if p['a'] == a and comodo(a, p['x'], p['z']) == r)}"); g.text(T(r[1] + .2, r[4] - .45), r[5], fill='#ffffff', font=F(15))
        print(nm, '|', ' | '.join(inf)); im.save(f'{saida}_{nm}.png')
        for q in prob[n0:]: print('  ', q)
        prob[n0:] = []
