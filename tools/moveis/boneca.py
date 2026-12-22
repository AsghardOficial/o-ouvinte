# boneca.py — a boneca de porcelana da Clara. A cabeca parte da malha livre (CC0) do MakeHuman (bebe + crianca), com olhos grandes de vidro,
# e a pintura do rosto fica na folha de texturas (pinta.py le os pontos do rosto em tools/moveis/rosto.json).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import folha as FL, json
sys.path.insert(0, os.path.join(os.path.dirname(AQ), 'pessoa'))
JAN = (.062, .074) # meia largura e meia altura da janela do rosto na folha (metros)

def cabeca(alt=.118): # malha da cabeca, com o centro entre os olhos em (0, 0, 0); devolve tambem os pontos do rosto
    import mh
    b = mh.malha(mh.D + '/3dobjs/base.npz'); V = b['v'].copy()
    def soma(n, k):
        a = mh.alvo(n)
        if a is None: print('sem alvo', n); return
        V[a[0]] += a[1] * 1e-3 * k
    for i, k in (('baby', .62), ('child', .38)): soma(f'macrodetails/caucasian-female-{i}', k); soma(f'macrodetails/universal-female-{i}-averagemuscle-averageweight', k)
    for l in 'lr': soma(f'eyes/{l}-eye-scale-incr', .75); soma(f'cheek/{l}-cheek-volume-incr', .5)
    soma('nose/nose-scale-vert-decr', .35); soma('nose/nose-scale-horiz-decr', .5); soma('mouth/mouth-scale-horiz-decr', .55)
    jun = lambda n: V[np.unique(b['f'][b['g'] == b['nomes'].index('joint-' + n)])].mean(0); oE, oD, pes = jun('l-eye'), jun('r-eye'), jun('neck')
    lid0 = V.copy(); soma('expression/units/caucasian/eye-left-closure', .42) # a palpebra que emperrou
    F4 = b['f'][b['g'] == 0]; y1 = V[np.unique(F4), 1].max(); corte = pes[1] - .10; F4 = F4[(V[F4][:, :, 1] > corte).all(1) & (np.abs(V[F4][:, :, 0]) < 1.6).all(1)]; F = np.concatenate([F4[:, [0, 1, 2]], F4[:, [0, 2, 3]]]); F = F[(F[:, 0] != F[:, 2]) & (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2])]
    c = (oE + oD) / 2; esc = alt / (y1 - (pes[1] + .55)); ids = np.unique(F); mapa = np.full(len(V), -1); mapa[ids] = np.arange(len(ids)); W = (V[ids] - c) * esc; F = mapa[F]
    # tira o que ninguem ve (dentro da boca, atras dos olhos)
    from mathutils.bvhtree import BVHTree; from mathutils import Vector; arv = BVHTree.FromPolygons(W.tolist(), F.tolist(), all_triangles=True); d = norm(np.random.default_rng(1).normal(size=(90, 3))); cen = W[F].mean(1); nn = norm(np.cross(W[F[:, 1]] - W[F[:, 0]], W[F[:, 2]] - W[F[:, 0]])); vis = np.zeros(len(F), bool)
    for i in range(len(F)): o = Vector(cen[i] + nn[i] * 2e-4); vis[i] = any(arv.ray_cast(o, Vector(q))[0] is None for q in d[d @ nn[i] > .1])
    F = F[vis]; ids = np.unique(F); mapa = np.full(len(W), -1); mapa[ids] = np.arange(len(ids)); W = W[ids]; F = mapa[F]
    # pontos do rosto (para a pintura): olhos, nariz, boca, queixo
    f = W[(np.abs(W[:, 0]) < .0035) & (W[:, 2] > 0)]; ys = np.linspace(.0, (pes[1] - c[1]) * esc + .012, 80); zs = np.array([max([z for x, y, z in f if abs(y - yy) < .0030] or [np.nan]) for yy in ys]); ok = ~np.isnan(zs); zs = np.interp(ys, ys[ok][::-1], zs[ok][::-1]); nar = int(np.argmax(zs[:40]))
    P = dict(olhoE=((oE - c) * esc).tolist(), olhoD=((oD - c) * esc).tolist(), nariz=float(ys[nar]), perfil=[[float(a), float(q)] for a, q in zip(ys, zs)], pesc=float((pes[1] - c[1]) * esc), topo=float((y1 - c[1]) * esc), raio=float(np.linalg.norm(oE - oD) * esc * .235))
    return W, F, P

XJ, YJ0, YJ1 = .078, -.066, .090 # janela do rosto na folha (metros, na malha da cabeca)
def boneca(): # sentada, pernas para a frente; a cabeca gira (grupo 'cabeca')
    m = Movel('boneca', alc=.14); r = R; k = .66; W, F, P = cabeca(); W, F = reduz(W, F, 3800) if len(F) > 3800 else (W, F); no = lambda p, reg: noAtlas(p, FL.REG[reg]); G0 = 'cabeca'; yo = .2495; zo = .004; at_ = lambda V: V * k + [0, yo, zo + .036]; m.pontos[G0] = (0, .200, .002)
    LOU = '#b2aca5' # a porcelana nao pode estourar na luz da lanterna
    louca = lambda p: no((p[0], p[1], np.full((len(p[1]), 3, 2), .012)), 'rosto') # ponto liso da folha = porcelana
    # cabeca: pintura projetada de frente; do lado de tras, porcelana lisa. Corta no pescoco
    c = W[F].mean(1); F = F[c[:, 1] > P['pesc'] + .012]; n = norm(np.cross(W[F[:, 1]] - W[F[:, 0]], W[F[:, 2]] - W[F[:, 0]])); U = np.stack([(W[F][..., 0] + XJ) / (2 * XJ), (W[F][..., 1] - YJ0) / (YJ1 - YJ0)], -1); U[(n[:, 2] < -.05) | (np.abs(W[F][..., 0]).max(1) > .0615)] = .012; m.add('laca', no((at_(W), F, U), 'rosto'), cor=LOU, g=G0, atlas=True, ang=180)
    for nome, s in (('olhoE', 1), ('olhoD', -1)): # olhos de vidro
        c = np.array(P[nome]) + [0, 0, -.0005]; q = bola(0, 0, 0, P['raio'] * 1.08, 16, 11); V = q[0]; a = P['raio'] * 1.08; ang = -.05 * s; U = np.stack([V[q[1]][..., 0] / (2 * a) + .5, V[q[1]][..., 1] / (2 * a) + .5], -1); f = V[q[1]].mean(1)[:, 2] > -.1 * a; q = (V, q[1][f], U[f]); q = mv(q, R=ry(ang)); m.add('olhos', no((at_(q[0] + c), q[1], q[2]), 'olho'), cor='#b8b4ae', g=G0, atlas=True, ang=180)
    # cabelo: calota penteada para os lados (risca no meio), franja e cachos
    CB = tons('#2c1a10', '#160c08', 30); ca = lambda V: CB(V)
    from mathutils.bvhtree import BVHTree; from mathutils import Vector; arv = BVHTree.FromPolygons(W.tolist(), F.tolist(), all_triangles=True); cc = Vector((0, .012, -.030))
    def pele(az, el): # superficie da cabeca na direcao (az: 0 = frente, el: altura)
        d = Vector((sin(az) * cos(el), sin(el), cos(az) * cos(el))); h = arv.ray_cast(cc + d * .2, -d)[0]; return np.array(h if h is not None else cc + d * .07), np.array(d)
    def calota(u, v): # u: volta (0 = risca na testa), v: do alto para a borda
        az = u * 2 * pi; f = cos(az); borda = np.interp(abs((az + pi) % (2 * pi) - pi), [0, .35, .8, 1.25, 1.7, 2.4, pi], [.86, .74, .42, -.02, -.30, -.52, -.58]); el = pi / 2 * (1 - v) + borda * v; p, d = pele(az, el); risca = exp(-(sin(az) / .10) ** 2) * (1 if f > 0 else .5) * (v < .999); alto = .0085 * (1 - .75 * risca) * min(1, .35 + 3.5 * (1 - v)) + .0011 * sin(az * 46 + v * 7) * (1 - risca) * min(1, v * 3); return p + d * alto
    q = superf(calota, 81, 12, .5, .12); q = q if (norm(np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]])) * (q[0][q[1]].mean(1) - np.array(cc))).sum() > 0 else vira(q); m.add('cabelo', (at_(q[0]), q[1], q[2]), cor=CB, g=G0, ang=180)
    def cacho(p, L, e, voltas, a0, fora): # cacho de saca-rolha
        n = 21; t = np.linspace(0, 1, n); a = a0 + t * voltas * 2 * pi; C = np.array(p) + np.outer(t, [fora[0] * .006, -L, fora[2] * .006]) + np.stack([np.cos(a), np.zeros(n), np.sin(a)], 1) * (e * .62); return tubo(C, e * np.interp(t, [0, .12, .8, 1], [.55, 1, .9, .35]), 5)
    for i, az in enumerate(np.concatenate([np.linspace(1.02, pi, 9), -np.linspace(1.02, pi, 9)[:-1]])):
        el = np.interp(abs(az), [1.0, 1.6, 2.4, pi], [.10, -.22, -.46, -.50]); p, d = pele(az, el); p = p + d * .004; L = .104 + .016 * r.random(); q = cacho(p, L, .0125, 3.6 + r.random(), r.random() * 6, d); m.add('cabelo', (at_(q[0]), q[1], q[2]), cor=CB, g=G0, ang=180)
    for s in (-1, 1):
        for i in range(4): az0 = .05 + .10 * i; pts = [pele(s * (az0 + (.95 - az0 * .3) * t), .93 - .10 * i - (.52 + .06 * i) * t ** 1.4) for t in np.linspace(0, 1, 7)]; C = np.array([a + b * (.0065 - .001 * i) for a, b in pts]); q = varrer(C, circ(1, 6) * [.0085, .0032], np.array([b for _, b in pts]), esc=np.interp(np.linspace(0, 1, 7), [0, .3, 1], [.5, 1, .55])); m.add('cabelo', (at_(q[0]), q[1], q[2]), cor=CB, g=G0, ang=180)
    # laco grande de veludo
    b0 = pele(-.75, .92); o = b0[0] + b0[1] * .012; ux = norm(np.cross(b0[1], V3(0, .3, 1))); uy = norm(np.cross(ux, b0[1])); LA = '#4a0f16'
    for s in (-1, 1):
        q = superf(lambda u, v, s=s: o + ux * s * (.004 + .034 * sin(u * pi) ** .8 * (1 if u < .5 else .96)) + uy * ((v - .5) * (.012 + .020 * sin(u * pi)) ) + b0[1] * ((.011 * sin(u * pi)) * (1 if u < .5 else -1) + .0015 * sin(v * 9)), 15, 6, .1, .03); m.add('vestido', (at_(q[0]), q[1], q[2]), cor=LA, g=G0, ang=180)
        q = superf(lambda u, v, s=s: o + ux * s * (.004 + .026 * u + (v - .5) * .012) - uy * (.004 + .036 * u) + b0[1] * (-.010 * u + .003 * sin(u * 5 + v)), 8, 4, .06, .02); m.add('vestido', (at_(q[0]), q[1], q[2]), cor=LA, g=G0, ang=180)
    q = bola(*o, .0072, 12, 8); m.add('vestido', (at_(q[0]), q[1], q[2]), cor=LA, g=G0)
    # pescoco e ombros de porcelana, bracos e maos, pernas com meia, sapatos de verniz
    m.add('laca', louca(torno([(.038, .178), (.0335, .189), (.0285, .1950), (.0275, .1985), (.0262, .2000), (.0240, .2000), (.0236, .2080)], 22)), cor=LOU, atlas=True, ang=60)
    for s in (-1, 1):
        C = catmull([(s * .056, .158, .000), (s * .071, .122, .006), (s * .070, .098, .024), (s * .050, .083, .050), (s * .036, .076, .061)], 5); m.add('laca', louca(tubo(C, np.interp(np.linspace(0, 1, len(C)), [0, .5, .9, 1], [.0125, .0105, .0078, .0080]), 9)), cor=LOU, atlas=True, ang=60)
        mao = [bola(s * .031, .0745, .067, .0098, 12, 8, (1.0, .62, 1.15))] + [tubo([(s * (.0375 - .0045 * j), .0745, .073), (s * (.0360 - .0050 * j), .0725, .0820 - .0008 * abs(j - 1.5) * 2)], [.0029, .0020], 6) for j in range(4)] + [tubo([(s * .0240, .0765, .066), (s * .0205, .0780, .0745)], [.0030, .0021], 6)]; m.add('laca', louca(junta(*mao)), cor=LOU, atlas=True, ang=60)
        C = catmull([(s * .022, .030, .010), (s * .029, .032, .060), (s * .033, .029, .105), (s * .037, .021, .150)], 5); m.add('linho', tubo(C, np.interp(np.linspace(0, 1, len(C)), [0, .4, .8, 1], [.0210, .0175, .0140, .0115]), 11), cor=sujo_('#b8ae9a', '#5e4430')); q = [bola(s * .0385, .0170, .156, .0148, 14, 9, (.82, .86, 1.0)), bola(s * .0400, .0290, .1660, .0132, 14, 9, (.86, 1.55, .72))]; V, Fz = esculpe(q, .0021, 4, 420); m.add('verniz', (V, Fz), cor='#120d0c', ang=70); m.add('verniz', tubo([(s * .0370 + .0128 * cos(t), .0215 + .0125 * sin(t), .1500 + .002 * sin(t)) for t in np.linspace(0, 2 * pi, 16, endpoint=False)], .0018, 5, fech=True), cor='#120d0c'); m.add('latao', bola(s * .0370 + s * .0128, .0235, .1508, .0026, 7, 5))
    # vestido: corpete, mangas bufantes, saia de pano simulado (feita 8x maior), renda na barra e na gola
    VE = sujo_('#4a141c', '#220d0c'); sec = [(.086, .0290, .0240, 0), (.100, .0300, .0245, 0), (.125, .0370, .0300, .002), (.150, .0410, .0310, .002), (.170, .0430, .0270, -.001), (.184, .0390, .0210, -.003), (.193, .0250, .0190, -.004)]; S = np.array(sec); n = 30; ts = np.linspace(0, 2 * pi, n, endpoint=False); yy = np.linspace(.086, .193, 15); G = np.array([[(np.interp(y, S[:, 0], S[:, 1]) * cos(t) * (1 + .02 * sin(9 * t) * (y < .15)), y, np.interp(y, S[:, 0], S[:, 2]) * sin(t) + np.interp(y, S[:, 0], S[:, 3])) for y in yy] for t in ts]); m.add('vestido', grade(G, np.linspace(0, .22, n + 1), yy, True, False, True), cor=VE, ang=70)
    for s in (-1, 1): q = superf(lambda u, v: [s * .053 + (.0245 + .0022 * sin(u * 2 * pi * 9) * sin(v * pi)) * sin(v * pi) ** .55 * cos(u * 2 * pi), .1660 - (.5 - .5 * cos(v * pi) - .5) * .046, (.0245 + .0022 * sin(u * 2 * pi * 9) * sin(v * pi)) * sin(v * pi) ** .55 * sin(u * 2 * pi)], 37, 9, .16, .05); q = mv((q[0] - [s * .053, .166, 0], q[1], q[2]), (s * .053, .166, 0), rz(s * .45)); m.add('vestido', certo_fora(q, (s * .053, .166, 0)), cor=VE, ang=180); m.add('vestido', tubo([(s * .0600 + .0142 * cos(t), .1440 + .003 * cos(t) * s, .0030 + .0142 * sin(t)) for t in np.linspace(0, 2 * pi, 18, endpoint=False)], .0026, 5, fech=True), cor='#a89f8e')
    E = 8.; nu, nv = 110, 30; Q0 = np.zeros((nu, nv, 3)); L = .150
    for i in range(nu):
        t = i / nu * 2 * pi; w = V3(.0300 * cos(t), .0885, .0248 * sin(t)); d = norm(w * [1, 0, 1])
        for j in range(nv): v = j / (nv - 1); Q0[i, j] = w + d * (L * v * .95 + .003 * sin(22 * t) * min(1, v * 5)) + V3(0, .020 * sin(v * pi) - .010 * v, 0)
    i, j = np.meshgrid(np.arange(nu), np.arange(nv - 1), indexing='ij'); a, b = (i * nv + j).reshape(-1), ((i + 1) % nu * nv + j).reshape(-1); Q = np.stack([a, b, b + 1, a + 1], 1); col = [grade(G * E, np.linspace(0, 1, n + 1), yy, True, False, True), cx(3, .1, 3, 0, -.05, 0, .002, corte=0)] + [mv(tubo(catmull([(s * .022, .030, .000), (s * .029, .032, .060), (s * .033, .029, .105), (s * .037, .021, .155)], 5), np.interp(np.linspace(0, 1, 16), [0, .4, .8, 1], [.0230, .0190, .0150, .0140]), 12), s=E) for s in (-1, 1)] + [mv(cx(.036, .040, .030, 0, .022, .008, .008, 2), s=E)]
    V = tecido(Q0.reshape(-1, 3) * E, Q.tolist(), col, quadros=55, preso=[x * nv for x in range(nu)], massa=.25, rigido=.40, folga=.012, atrito=14, sub=7) / E; V[:, 1] = np.maximum(V[:, 1], .0012); Fq = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); nn = np.cross(V[Fq[:, 1]] - V[Fq[:, 0]], V[Fq[:, 2]] - V[Fq[:, 0]]); Fq = Fq if nn[:, 1].sum() > 0 else Fq[:, ::-1]; uv = np.stack(np.meshgrid(np.linspace(0, .8, nu), np.linspace(0, .15, nv), indexing='ij'), -1).reshape(-1, 2); from pecas_b import enxuga; m.add('vestido', enxuga(V, Fq, uv, 2600), cor=VE, ang=180)
    B = V.reshape(nu, nv, 3); bo, an = B[:, -1], B[:, -4]; d = norm(bo - an); u = np.arange(nu * 2) / 2; idx = lambda A: (A[np.floor(u).astype(int) % nu] + A[np.ceil(u).astype(int) % nu]) / 2; b1, d1 = idx(bo), idx(d); ab = .0135 * (.70 + .30 * np.abs(np.sin(u * pi / 2.5)))[:, None]; b2 = b1 + d1 * ab; b2[:, 1] = np.maximum(b2[:, 1], .0010); R3 = np.stack([b1 - d1 * .002 + [0, .0010, 0], b1 + d1 * ab * .5 + [0, .0008, 0], b2], 1); R3[:, :, 1] = np.maximum(R3[:, :, 1], .0012); q = grade(R3, np.linspace(0, .9, nu * 2 + 1), [0, .008, .016], True, False); m.add('vestido', certo(q, 1), cor=sujo_('#b8ae9a', '#5e4430'), ang=180)
    cg = np.linspace(0, 2 * pi, 60, endpoint=False); R3 = np.stack([[(a * cos(t) * (1 + e * .10 * sin(t * 15)), y + e * .0015 * sin(t * 15), b * sin(t) * (1 + e * .10 * sin(t * 15)) - .003) for a, b, y, e in ((.0285, .0275, .1975, 0), (.0350, .0305, .1955, .4), (.0455, .0365, .1875, 1))] for t in cg]); m.add('vestido', certo(grade(R3, np.linspace(0, .3, 61), [0, .012, .024], True, False), 1), cor=sujo_('#b8ae9a', '#5e4430'), ang=180)
    C = [(.0315 * cos(t), .0900, .0262 * sin(t)) for t in np.linspace(0, 2 * pi, 40, endpoint=False)]; m.add('vestido', varrer(C, ret(.0022, .0100), (0, 1, 0), fech=True), cor='#a89f8e'); [m.add('brilho', bola(0, .108 + .018 * i, np.interp(.108 + .018 * i, S[:, 0], S[:, 2]) + np.interp(.108 + .018 * i, S[:, 0], S[:, 3]) + .0012, .0026, 8, 5), cor='#c8c0ae') for i in range(4)]
    return m
def certo_fora(q, c): # pele para fora do centro c
    n = np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]]); return q if (n * (q[0][q[1]].mean(1) - np.array(c, float))).sum() > 0 else vira(q)
def tons(a, b, esc=14):
    A, B = srgb(a), srgb(b); return lambda V: (lambda k: A * (1 - k) + B * k)(np.clip(.5 + .9 * ruido(V, esc), 0, 1)[:, None])
def sujo_(a, b, esc=26, forte=.5):
    A, B = srgb(a), srgb(b); return lambda V: (lambda k: A * (1 - k) + B * k)((np.clip((fbm(V, esc, 3) - .02) * 2, 0, 1) * forte)[:, None])
if __name__ == '__main__':
    W, F, P = cabeca(); print(len(W), len(F), {k: v for k, v in P.items() if k != 'perfil'}); print([(round(a * 1000, 1), round(b * 1000, 1)) for a, b in P['perfil']]); json.dump(P, open(os.path.join(AQ, 'rosto.json'), 'w')); np.savez(sys.argv[-1], W=W, F=F)
