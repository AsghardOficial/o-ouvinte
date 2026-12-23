# pecas_e.py — moveis altos: guarda-roupa (portas de veneziana que abrem), estantes com livros, cristaleira com louca, malas
from base import *
import folha as FL
from pecas_a import almofada as painel
from pecas_b import sujo, tons2, fedora
from pecas_c import rebite
from pecas_d import gasto, no, usado, tachas, concha
_cx = cx
def cx(*a, **k): k.setdefault('corte', .5); return _cx(*a, **k) # moveis grandes: menos cortes nas tabuas compridas
def tab(w, h, d, x=0, y=0, z=0, veio=None, Rt=None): return _cx(w, h, d, x, y, z, 1e-5, 0, veio, 0, Rt) # tabua simples (12 triangulos)
def lado(p, s, x): return mv(p, (x, 0, 0), ry(s * pi / 2)) # painel de frente -> lateral do movel (s = +1 direita)
def puxador(m, x, y, z, g='fixo', r=.013, n=10): m.add('latao', mv(torno([(r * 1.35, 0), (r * 1.35, .002), (r * .6, .005), (r * .45, .012), (r * .75, .017), (r, .023), (r * .9, .030), (r * .5, .034), (0, .035)], n, 'z'), (x, y, z)), ang=60, g=g)

# ---------- roupa no cabide ----------
def cabide(m, x, y, z=0., gx=0.): m.add('latao', tubo([V3(x, y - .055, z), V3(x, y - .020, z), V3(x + .004, y - .004, z), V3(x, y + .012, z), V3(x - .010, y + .016, z), V3(x - .016, y + .006, z)], .0022, 4, tampas=False), ang=80)
def roupa(m, mat, x, yt, yb, omb, cor, sem=0, z=-.02, th=.030, manga=0., saia=1.10, n=18): # peca pendurada de lado: ombro ao longo de z
    o = np.random.default_rng(sem).random(5) * 6; ys = [0, .018, .05, .085, .16, .30, .48, .68, .86, 1.0]; hz = [.055, .075, omb * .72, omb, omb * .97, omb * .92, omb * .95, omb * (.95 + (saia - .95) * .5), omb * saia, omb * saia]; hx = [.012, .016, .022, .028, th, th * .95, th * 1.05, th * 1.2, th * 1.3, th * 1.25]; H = yt - yb; G = []
    for k, (t, a, b) in enumerate(zip(ys, hz, hx)):
        y = yt - (t if t < .1 else .085 + (t - .085) / .915 * (H - .085)); f = degrau(.10, .8, t); q = []
        for i in range(n): w = 2 * pi * i / n; c, s = cos(w), sin(w); d = 1 + f * (.40 * sin(5 * w + o[0] + t * 1.5) + .22 * sin(9 * w + o[1])); q.append(V3(x + b * s * d + f * .010 * sin(3 * t + o[2]), y + (.006 * sin(4 * w + o[3]) if t == 1 else 0), z + a * np.sign(c) * abs(c) ** .8 + f * .008 * sin(7 * w + o[4])))
        G.append(q)
    G = np.array(G); m.add(mat, grade(G, comp(G[:, 0]), np.linspace(0, 1., n + 1), False, True), cor=cor, ang=80)
    if manga:
        for s in (-1, 1): m.add(mat, tubo([V3(x, yt - .080, z + s * omb * .90), V3(x + .004, yt - .13, z + s * (omb * 1.03)), V3(x + .010, yt - .13 - manga * .5, z + s * omb * 1.00), V3(x + .006, yt - .13 - manga, z + s * omb * .90)], [.026, .036, .038, .040], 9), cor=cor, ang=80)

# ---------- guarda-roupa ----------
def guardaRoupa():
    m = Movel('guardaRoupa', parede=-.318, alc=.5); W = 'madeira'; g = gasto(.30, .36, 2.4)
    meio = [(-.560, .030), (-.520, .052), (-.30, .060), (-.10, .046), (0, .038), (.10, .046), (.30, .060), (.520, .052), (.560, .030)]; m.add(W, mv(extruda([(-.712, 0), (-.580, 0), *meio, (.580, 0), (.712, 0), (.712, .108), (-.712, .108)], .024, .004), (0, 0, .300)), cor=g); [m.add(W, tab(.024, .108, .600, s * .700, .054, 0), cor=g) for s in (-1, 1)]; m.add(W, cornija([(0, .104), (.014, .104), (.014, .116), (.006, .126), (0, .130)], 1.400, .612), cor=g)
    for s in (-1, 1): # lateral com dois paineis, coluna da frente com capitel
        m.add(W, cx(.028, 1.88, .590, s * .684, 1.05, -.014, .003, veio=1), cor=g); m.add(W, cx(.052, 1.862, .034, s * .674, 1.057, .290, .005, veio=1), cor=g); [m.add(W, mv(torno([(.0075, -.80), (.0095, -.78), (.0095, .78), (.0075, .80)], 6, 'y', -pi / 2 if s > 0 else -pi / 2, pi / 2), (s * .674 + dx, 1.05, .306), ry(-pi / 2)), cor=g, ang=60) for dx in (-.013, .013)]
        for y in (.170, 1.945): m.add(W, cx(.060, .070, .010, s * .674, y, .310, .003), cor=g)
        for y, h in ((.560, .760), (1.480, .900)): m.add(W, lado(painel(.44, h, 0, 0, y), s, s * .6985), cor=g)
    per = [(0, 1.982), (.010, 1.984), (.012, 2.000), (.024, 2.010), (.030, 2.026), (.044, 2.044), (.054, 2.054), (.054, 2.070), (.046, 2.076), (-.03, 2.077)]; m.add(W, cornija(per, 1.400, .612), cor=g, ang=30); m.add(W, tab(1.42, .010, .60, 0, 2.070, -.01), cor=g); m.add(W, cx(1.30, .050, .026, 0, 1.963, .290, .003, veio=0), cor=g)
    cr = [(-.60, 2.072), (.60, 2.072), (.600, 2.092), (.560, 2.106), (.500, 2.100), (.440, 2.106), (.360, 2.134), (.270, 2.150), (.190, 2.146), (.140, 2.164), (.090, 2.196), (0, 2.214)]; cr += [(-x, y) for x, y in cr[2:-1]][::-1]; cv = catmull([V3(a, b, 0) for a, b in cr[1:]] + [V3(-.60, 2.072, 0)], 3)[:, :2]; m.add(W, mv(extruda([tuple(x) for x in cv], .022, .005), (0, 0, .286)), cor=g, ang=40); m.add(W, mv(concha(.050, .012, 16, 5), (0, 2.142, .297), rz(0)), cor=g, ang=60)
    for s in (-1, 1): C = [V3(s * (.20 + .055 * cos(a) * (1 - a / 11)), 2.118 + .026 * sin(a) * (1 - a / 11), .299) for a in np.linspace(0, 7.4, 20)]; m.add(W, tubo(C, np.linspace(.0062, .0040, 20), 5), cor=g, ang=80)
    # por dentro: tabuas do fundo, chao, teto, varao e as roupas da familia (metade direita)
    e = lambda V: srgb('#6a5a48') / .16 * .16 * (1 + .25 * fbm(np.asarray(V), 4)[:, None]); m.add('tinta', tab(1.36, 1.90, .003, 0, 1.05, -.3085), cor='#0d0907'); [m.add('madeira', tab(.2235, 1.87, .012, -.5625 + .225 * i, 1.045, -.300, 1), cor=gasto(.5, .5, 3 + i)) for i in range(6)]; m.add(W, tab(1.34, .018, .565, 0, .118, -.012, 0), cor=g); m.add(W, tab(1.34, .016, .565, 0, 1.972, -.012, 0), cor=g); m.add('latao', torno([(.0105, -.665), (.0105, .665)], 8, 'x') if False else mv(torno([(.0105, -.665), (.0105, .665)], 8, 'x'), (0, 1.800, -.020)), ang=80)
    P_ = [('casaco', .130, 1.735, .640, .215, '#2a2620', .52, 1.12), ('vestido', .232, 1.735, .560, .150, '#5a2a30', 0, 1.45), ('casaco', .340, 1.735, .860, .205, '#4a463c', .50, 1.05), ('vestido', .438, 1.735, 1.080, .120, '#8a7a5a', 0, 1.50), ('casaco', .545, 1.735, .600, .220, '#1c1a1c', .54, 1.15)]
    for i, (mt, x, a, b, om, c, mg, sa) in enumerate(P_): cabide(m, x, 1.795, -.02); roupa(m, mt, x, a, b, om, sujo(c, '#14100c', 5, .5), i + 3, manga=mg, saia=sa)
    for s, z, r in ((0, .02, .12), (1, .015, -.10)): # um par de sapatos esquecido
        C = [V3(0, .040, -.125), V3(0, .042, -.09), V3(0, .036, -.03), V3(0, .030, .04), V3(0, .026, .09), V3(0, .020, .125)]; q = P(__import__('pecas_c').loft(C, [.022, .031, .029, .036, .035, .018], [.030, .036, .030, .024, .019, .010], 12, 2.6)); m.add('couro', mv(q, (-.42 + s * .095, .127, z - .06), ry(r)), cor=sujo('#241812', '#0c0806', 14, .5), ang=70)
    # portas: veneziana em cima, painel embaixo
    for s, gr in ((-1, 'portaE'), (1, 'portaD')):
        m.pontos[gr] = (s * .647, 0, .288); a = dict(cor=g, g=gr); xc = s * .3245; w = .643; z = .288; [m.add(W, cx(.062, 1.804, .024, x, 1.040, z, .003, veio=1), **a) for x in (xc - w / 2 + .031, xc + w / 2 - .031)]; iw = w - .124
        for y, h in ((1.907, .070), (1.045, .075), (.1905, .105)): m.add(W, cx(iw, h, .022, xc, y, z, .0025, veio=0), **a)
        for k in range(16): m.add(W, tab(iw + .006, .0070, .034, xc, 1.107 + k * .0494, z, 0, rx(.21)), **a)
        m.add(W, painel(iw, .764, z - .002, xc, .625), **a); m.add(W, tab(iw, .764, .006, xc, .625, z - .008, 1), **a)
        for y in (.36, 1.045, 1.73): m.add('latao', mv(torno([(.0062, -.028), (.0068, -.026), (.0068, .026), (.0062, .028)], 8), (s * .6475, y, .303)), ang=60, g=gr)
        m.add('latao', extruda_placa(s * .036, 1.045, .3005), ang=50, g=gr); puxador(m, s * .036, 1.062, .302, gr)
    m.add(W, mv(torno([(.0110, -.895), (.0110, .895)], 8, 'y', -pi / 2, pi / 2), (0, 1.040, .2985), ry(-pi / 2)), cor=g, ang=60, g='portaE')
    # chave com um pingente
    m.add('latao', junta(mv(torno([(.0028, 0), (.0028, .024)], 6, 'z'), (.036, 1.018, .302)), tubo([V3(.036 + .0085 * cos(t), 1.018 + .010 * sin(t), .333) for t in np.linspace(0, 2 * pi, 11)[:-1]], .0020, 5, True)), ang=70, g='portaD'); m.add('estofo', junta(tubo([V3(.036, 1.009, .333), V3(.037, .985, .322), V3(.037, .965, .312)], .0014, 4), mv(torno([(.0045, -.040), (.0060, -.030), (.0046, -.004), (.0066, 0), (.0040, .006), (0, .007)], 8), (.037, .962, .311))), cor='#6a1a1c', ang=70, g='portaD'); return m
def extruda_placa(x, y, z): return mv(extruda([tuple(p[:2]) for p in catmull([V3(a, b, 0) for a, b in [(0, -.052), (.010, -.044), (.007, -.030), (.012, -.014), (.012, .014), (.007, .030), (.010, .044), (0, .052), (-.010, .044), (-.007, .030), (-.012, .014), (-.012, -.014), (-.007, -.030), (-.010, -.044)]], 1, True)], .003, .0008, seg=1), (x, y, z + .0012))

# ---------- livros ----------
CREME = (.02, .3, .06, .7)
def recorta(p, n, u0, v0, u1, v1): U = p[2]; return no((p[0], p[1], np.stack([u0 + U[..., 0] * (u1 - u0), v0 + U[..., 1] * (v1 - v0)], -1)), n)
def livro(k, w, h, d): # lombada arredondada (desenho da folha), capas na mesma cor e o miolo de papel; base em y=0, lombada em z=0
    t = np.linspace(0, 1, 5); b = .16 * w + .002; G = np.array([[[(u - .5) * w, v * h, b * (1 - (2 * u - 1) ** 2) - b * .4] for v in (0, 1)] for u in t]); lm = no(grade(G, t, [0, 1]), f'livro{k}'); z0 = -b * .4; ps = [lm]
    for s in (-1, 1): q = retg(d, h, 0, h / 2, 0); q = mv(q, (s * w / 2, 0, z0 - d / 2), ry(s * pi / 2)); ps.append(recorta(q, f'livro{k}', .04, .02, .10, .98))
    q = mv(retg(w - .004, d - .006), (0, h - .005, z0 - d / 2), rx(-pi / 2)); ps.append(recorta(q, 'datilo', *CREME)); return junta(*ps)
def fila(m, r, x0, x1, y, alt, zf, prof=.20, cheio=1.): # uma prateleira de livros: em pe, inclinados e deitados
    x = x0; ult = -1; ps = []
    def novo():
        nonlocal ult
        k = int(r.integers(32));
        while k == ult: k = int(r.integers(32))
        ult = k; return k
    fams = r.random(3) * .10
    while x < x1 - .02:
        q = r.random()
        if q < .10 and x1 - x > .26: # pilha deitada
            yy = y; n = int(r.integers(2, 5)); lw = .19 + .04 * r.random()
            for i in range(n): w = .026 + .022 * r.random(); h = lw - .008 * i - .02 * r.random(); ps.append(mv(livro(novo(), w, h, prof * .8), (x + lw - (lw - h) / 2, yy + w / 2, zf - .01 * r.random()), rz(pi / 2))); yy += w
            x += lw + .008; continue
        if q < .10 + .10 * cheio * 0 + (1 - cheio) * .22: x += .05 + .10 * r.random(); continue
        n = int(r.integers(3, 9)); w0, h0 = .024 + .026 * r.random(), (.235 + .115 * r.random()); ig = r.random() < .35; k0 = novo()
        for i in range(n):
            w = w0 if ig else np.clip(w0 + r.normal(0, .009), .016, .062); h = min(alt, h0 if ig else h0 + r.normal(0, .022))
            if x + w > x1: break
            ps.append(mv(livro((k0 if ig else novo()), w, h, prof + r.normal(0, .008)), (x + w / 2, y, zf + r.normal(0, .005)))); x += w + .0012
        if r.random() < .32 and x1 - x > .16: # os ultimos tombam
            a = .16 + .20 * r.random()
            for i in range(int(r.integers(1, 3))): w, h = .024 + .02 * r.random(), min(alt - .02, .24 + .06 * r.random()); ps.append(mv(livro(novo(), w, h, prof), (x + w / 2 * cos(a) + sin(a) * h * 1.0 * 0 + .002, y + w / 2 * sin(a), zf), rz(a) if False else rz(a))) ; x += w / cos(a) + .002
            x += .235 * sin(a) + .01
    if ps: m.add('atlas', junta(*ps), atlas=True, ang=50, ao=.9)

# ---------- enfeites ----------
def vasinho(m, x, y, z, k=1., cor=None): # vaso de louca com barrado azul
    p = np.array([(0, 0), (.026, 0), (.028, .006), (.040, .030), (.052, .070), (.050, .105), (.034, .135), (.022, .155), (.022, .172), (.034, .188), (.032, .186), (.019, .170), (.017, .150)]) * k; t = torno(p, 14); V = t[0][t[1]]; a = np.arctan2(V[..., 2], V[..., 0]) / (2 * pi) + .5; a = np.where(a - a.min(1, keepdims=True) > .5, a - 1, a); m.add('laca2', mv(no((t[0], t[1], np.stack([np.clip((a % 1.0001) * .5 + .1, 0, 1), np.clip(V[..., 1] / p[:, 1].max(), 0, 1)], -1)), 'faixa'), (x, y, z)), atlas=True, ang=60, cor='#c8c4b8')
def castical(m, x, y, z, vela=.09):
    m.add('latao', mv(torno([(0, 0), (.040, 0), (.042, .006), (.030, .014), (.012, .022), (.010, .040), (.016, .052), (.010, .064), (.009, .095), (.015, .106), (.020, .118), (.018, .124), (0, .124)], 12), (x, y, z)), ang=50); r = .0105; m.add('tinta', mv(torno([(r * 1.1, 0), (r, .02), (r, vela * .8), (r * .86, vela), (r * .3, vela * .97), (0, vela * .96)], 8), (x, y + .122, z)), cor='#b8a888', ang=60); m.add('tinta', mv(torno([(.0012, 0), (.0010, .010), (0, .012)], 4), (x, y + .120 + vela, z), rz(.3)), cor='#0c0a08')
def retrato(m, x, y, z, w=.13, h=.17, quad=0, ang_=.0): # porta-retrato com uma das pinturas da familia
    Rt = ry(ang_) @ rx(-.20); p = [(.014, -.004), (.014, .006), (.007, .010), (0, .006), (-.004, .004)]; m.add('latao', mv(moldura(p, w, h), (x, y + h / 2 + .012, z), Rt), ang=50); m.add('madeira', mv(tab(w + .02, h + .02, .004, 0, 0, -.005), (x, y + h / 2 + .012, z), Rt)); q = retg(w, h, 0, 0, .001); U = q[2]; c, l = quad % 5, quad // 5; q = (q[0], q[1], np.stack([(c + .06 + U[..., 0] * .88) / 5, 1 - (l + .94 - U[..., 1] * .86) / 4], -1)); m.add('quadro', mv(q, (x, y + h / 2 + .012, z), Rt), atlas=True); m.add('madeira', mv(tab(.03, h * .8, .004), (x - .06 * sin(ang_), y + h * .40, z - .055 * cos(ang_)), ry(ang_) @ rx(.34)))
def globo(m, x, y, z, r=.085): # globo terrestre antigo
    m.add('madeira', mv(torno([(0, 0), (.060, 0), (.062, .008), (.045, .018), (.014, .026), (.010, .050), (.013, .058), (0, .060)], 14), (x, y, z)), ang=50); c = V3(x, y + .068 + r, z); q = esfera(r, 20, 13); A, B = srgb('#8a7a4a'), srgb('#2c4a4c')
    def f(V): D = norm(np.asarray(V) - c); k = np.clip((fbm(D, 1.7, 5) + .02) * 14, 0, 1)[:, None]; return (A * k + B * (1 - k)) * (1 + .25 * fbm(D, 6, 2)[:, None])
    m.add('brilho', mv(q, c, rz(-.41)), cor=f, ang=80); C = [c + (r + .010) * V3(sin(a), cos(a), 0) for a in np.linspace(-.41 - .1, pi - .41 + .1, 15)]; m.add('latao', varrer(C, ret(.010, .003, .001, 1), (0, 0, 1)), ang=60); [m.add('latao', bola(*(c + s * (r + .010) * V3(sin(-.41), cos(-.41), 0)), .005, 7, 5)) for s in (-1, 1)]
def radinho(m, x, y, z, w=.30, ang_=0.): # radio de mesa a valvula
    h, d = w * .625, w * .44; Rt = ry(ang_); m.add('madeira', mv(caixa(w, h, d, .018, 2, 0, .3), (x, y + h / 2 + .008, z), Rt), ang=50, cor=gasto(.05, .2)); m.add('atlas2', mv(no(retg(w - .034, h - .034, 0, 0, d / 2 + .0008), 'radio'), (x, y + h / 2 + .008, z), Rt), atlas=True)
    for k in range(3): m.add('preto', mv(torno([(.0125, 0), (.0125, .008), (.0100, .014), (0, .015)], 10, 'z'), V3(x, y + .008 + h * .20, z) + Rt @ V3(w * (.14 + .115 * k), 0, d / 2)), ang=50)
    [m.add('preto', mv(torno([(.010, 0), (.010, .009)], 8), V3(x, y, z) + Rt @ V3(a * (w / 2 - .03), 0, b * (d / 2 - .025)))) for a in (-1, 1) for b in (-1, 1)]
def pratoP(m, x, y, z, r=.105, inc=.20, n=20, deitado=False): # prato azul em pe, encostado atras
    p = np.array([(0, .0050), (.55, .0050), (.66, .0095), (.85, .0145), (.975, .0190), (1., .0180), (.97, .0125), (.70, .0010), (0, 0)]) * [r, 1]; t = torno(p, n, 'z'); m.add('laca2', mv(no(frente(t, -r, -r, r, r), 'prato'), (x, y + (r * cos(inc) if not deitado else 0), z), rx(-pi / 2) if deitado else rx(-inc)), atlas=True, ang=50)
def xicara(m, x, y, z, k=1., gira=0., pend=False): # xicara com barrado; pend = pendurada pela asa num gancho
    p = np.array([(0, .004), (.018, .003), (.020, 0), (.022, .004), (.033, .018), (.039, .038), (.041, .056), (.0395, .056), (.037, .038), (.030, .018), (0, .010)]) * k; t = torno(p, 12); V = t[0][t[1]]; a = np.arctan2(V[..., 2], V[..., 0]) / (2 * pi) + .5; a = np.where(a - a.min(1, keepdims=True) > .5, a - 1, a); q = no((t[0], t[1], np.stack([np.clip(a * .5 + .12, 0, 1), np.clip(V[..., 1] / (.056 * k), 0, 1)], -1)), 'faixa'); asa = tubo([V3(.036, .046, 0) * k, V3(.054, .048, 0) * k, V3(.060, .034, 0) * k, V3(.050, .018, 0) * k, V3(.032, .017, 0) * k], .0034 * k, 5); asa = no((asa[0], asa[1], asa[2] * 0 + [.02, .5]), 'faixa'); q = junta(q, asa); Rt = ry(gira) @ (rz(pi / 2 - .35) if pend else np.eye(3)); m.add('laca2', mv(q, V3(x, y, z) - (Rt @ V3(.060, .034, 0) * k if pend else 0), Rt), atlas=True, ang=60)
    if pend: m.add('latao', tubo([V3(x, y + .030, z), V3(x, y + .012, z), V3(x, y - .001, z + .006), V3(x, y + .006, z + .012)], .0017, 4), ang=80)
def bule(m, x, y, z, k=1., gira=0.):
    p = np.array([(0, 0), (.040, 0), (.044, .006), (.062, .030), (.068, .060), (.058, .090), (.040, .106), (.040, .110), (.036, .114), (.020, .124), (.006, .128), (.010, .138), (.006, .146), (0, .147)]) * k; t = torno(p, 14); V = t[0][t[1]]; a = np.arctan2(V[..., 2], V[..., 0]) / (2 * pi) + .5; a = np.where(a - a.min(1, keepdims=True) > .5, a - 1, a); q = no((t[0], t[1], np.stack([np.clip(a * .5 + .12, 0, 1), np.clip(V[..., 1] / (.115 * k), 0, 1)], -1)), 'faixa'); L = lambda e: no((e[0], e[1], e[2] * 0 + [.02, .5]), 'faixa'); bico = tubo(np.array([(.056, .040, 0), (.086, .056, 0), (.100, .086, 0), (.114, .104, 0)]) * k, np.array([.016, .012, .008, .007]) * k, 7); asa = tubo(np.array([(-.052, .092, 0), (-.090, .098, 0), (-.104, .068, 0), (-.086, .036, 0), (-.060, .030, 0)]) * k, .0058 * k, 6); m.add('laca2', mv(junta(q, L(bico), L(asa)), (x, y, z), ry(gira)), atlas=True, ang=60)

# ---------- estante de livros ----------
def corpo_estante(m, w, g): # laterais com almofada, rodape, cornija, fundo de tabuas e as prateleiras (y = 0,05 + 0,47 k)
    W = 'madeira'; e = w / 2
    for s in (-1, 1): m.add(W, cx(.030, 1.90, .325, s * (e - .005), 1.00, -.006, .003, veio=1), cor=g); m.add(W, cx(.056, 1.800, .020, s * (e - .018), 1.010, .160, .003, veio=1), cor=g); m.add(W, painel(.036, 1.62, .170, s * (e - .018), 1.02, ch=.006, alt=.004, dentro=.006), cor=g); [m.add(W, lado(painel(.24, h, 0, 0, y), s, s * (e + .0105)), cor=g) for y, h in ((.55, .78), (1.44, .84))]
    m.add(W, cornija([(0, 0), (.016, 0), (.016, .048), (.010, .058), (.004, .066), (0, .068)], w + .020, .340), cor=g); m.add(W, cornija([(0, 1.915), (.008, 1.917), (.010, 1.930), (.020, 1.944), (.034, 1.962), (.036, 1.984), (.028, 1.990), (-.02, 1.991)], w + .020, .340), cor=g, ang=30); m.add(W, tab(w + .02, .008, .33, 0, 1.986, -.006), cor=g); m.add(W, tab(w - .02, .034, .018, 0, 1.918, .158, 0), cor=g); m.add(W, tab(w - .02, .030, .018, 0, .040, .158, 0), cor=g)
    m.add('tinta', tab(w - .02, 1.90, .003, 0, 1.00, -.1745), cor='#0d0907'); n = int(round(w / .2)); [m.add(W, tab(w / n - .003, 1.90, .010, -e + w / n * (i + .5), 1.00, -.168, 1), cor=gasto(.4, .5, 3 + i)) for i in range(n)]
    for k in range(4): m.add(W, tab(w - .036, .026, .310, 0, .052 + .47 * k, -.012, 0), cor=g); m.add(W, cx(w - .070, .036, .014, 0, .050 + .47 * k, .148, .005, veio=0, corte=.5), cor=g)
def estante(nome, w, sem, bib):
    m = Movel(nome, parede=-.176, alc=.32); g = gasto(.26, .34, 2.6); corpo_estante(m, w, g); r = np.random.default_rng(sem); e = w / 2 - .055; Y = lambda k: .065 + .47 * k
    for k in range(4):
        tr = [(-e, e)] if k != 2 else [(-e, -.27), (.27, e)]
        for b in bib.get(k, []): # abre espaco para o enfeite
            a0, a1 = b[1] - b[2], b[1] + b[2]; tr = [q for x0, x1 in tr for q in ((x0, min(x1, a0)), (max(x0, a1), x1)) if q[1] - q[0] > .05]
        for x0, x1 in tr: fila(m, r, x0, x1, Y(k), .38, .100, .19)
        for b in bib.get(k, []): b[0](m, b[1], Y(k), b[3] if len(b) > 3 else .02)
    return m
def estante12(): return estante('estante12', 1.2, 4, {1: [(globo, .30, .11, .03)], 3: [(lambda m, x, y, z: vasinho(m, x, y, z, 1.2), -.28, .08)], 0: [(lambda m, x, y, z: caixaE(m, x, y, z), .02, .17)]})
def estante14A(): return estante('estante14A', 1.4, 11, {1: [(lambda m, x, y, z: radinho(m, x, y, z, .32, .06), -.30, .18)], 3: [(lambda m, x, y, z: retrato(m, x, y, z, .14, .18, 0, -.15), .25, .10)], 0: [(lambda m, x, y, z: caixaE(m, x, y, z, 1), .42, .17)]})
def estante14B(): return estante('estante14B', 1.4, 23, {1: [(lambda m, x, y, z: retrato(m, x, y, z, .12, .16, 11, .2), .10, .09), (castical, .48, .06)], 3: [(lambda m, x, y, z: vasinho(m, x, y, z, 1.35), .02, .09)], 0: [(lambda m, x, y, z: caixaE(m, x, y, z), -.44, .17)], 2: [(castical, -.42, .06)]})
def caixaE(m, x, y, z, k=0): # caixa de papelao de arquivo com etiqueta
    m.add('papelaoV', cx(.28, .19, .22, x, y + .095, z - .02, .004, corte=0), cor='#4e3a26'); m.add('papelaoV', cx(.292, .050, .232, x, y + .188, z - .02, .003, corte=0), cor='#3c2b1c'); m.add('papel', no(retg(.13, .085, x, y + .092, z + .0912), f'caixa{k}'), atlas=True)
def miolo(): # o que fica no meio da estante quando nao ha item de missao ali
    m = Movel('miolo', chao=0, alc=.3); r = np.random.default_rng(5); y = 0; ps = []
    for i, (w, h) in enumerate(((.050, .235), (.036, .225), (.042, .205))): ps.append(mv(livro((3, 17, 9)[i], w, h, .17), (h / 2 + (-.10 - .01 * i), y + w / 2, .095 - .012 * i), ry(.05 * (i - 1)) @ rz(pi / 2))); y += w
    m.add('atlas', junta(*ps), atlas=True, ang=50); castical(m, -.085, y, .02, .07); vasinho(m, .160, 0, .0, 1.1); return m

# ---------- cristaleira: armario embaixo, louca azul em cima ----------
def cristaleira(nome, w, sem):
    m = Movel(nome, parede=-.176, alc=.36); W = 'madeira'; g = gasto(.26, .34, 2.6); e = w / 2; r = np.random.default_rng(sem)
    for s in (-1, 1):
        m.add(W, cx(.030, .92, .335, s * (e - .005), .515, -.004, .003, veio=1), cor=g); m.add(W, lado(painel(.25, .70, 0, 0, .52), s, s * (e + .0105)), cor=g); m.add(W, cx(.050, .885, .016, s * (e - .015), .525, .166, .003, veio=1), cor=g)
        pf = [(-.170, 1.00), (.165, 1.00), (.150, 1.035), (.095, 1.075), (.070, 1.13), (.066, 1.36), (.075, 1.405), (.066, 1.45), (.066, 1.70), (.078, 1.80), (.100, 1.93), (-.170, 1.93)]; q = extruda([(a, b) for a, b in pf], .026, .003); m.add(W, mv(q, (s * (e - .006), 0, 0), ry(-pi / 2)), cor=g)
    m.add(W, cornija([(0, 0), (.016, 0), (.016, .048), (.010, .058), (.004, .066), (0, .068)], w + .020, .350), cor=g); m.add(W, cx(w + .060, .026, .372, 0, .990, .004, .008, 2, veio=0), cor=g); m.add(W, tab(w - .04, .020, .30, 0, .075, 0), cor=g); m.add(W, tab(w - .04, .060, .016, 0, .940, .164, 0), cor=g); m.add(W, tab(w - .04, .030, .016, 0, .790, .164, 0), cor=g); m.add(W, tab(w - .04, .040, .016, 0, .085, .164, 0), cor=g)
    n = 2 if w < 1.3 else 3; lw = (w - .085) / n
    for i in range(n): # portas embaixo e gavetinhas em cima
        x = -(w - .085) / 2 + lw * (i + .5); m.add(W, cx(lw - .010, .666, .018, x, .440, .164, .003, veio=1), cor=g); m.add(W, painel(lw - .110, .560, .173, x, .440, arco=0), cor=g); puxador(m, x + (lw / 2 - .035) * (1 if i < n / 2 - .25 else -1), .470, .173); m.add(W, cx(lw - .010, .108, .018, x, .859, .166, .004, veio=0), cor=g); m.add(W, painel(lw - .060, .070, .175, x, .859, ch=.010, alt=.005, dentro=.008), cor=g); [puxador(m, x + d, .859, .179, r=.010) for d in ((-lw * .22, lw * .22) if lw > .5 else (0,))]
    m.add('tinta', tab(w - .02, 1.90, .003, 0, 1.00, -.1745), cor='#0d0907'); m.add('tinta', tab(w - .05, .84, .004, 0, .52, .150), cor='#0d0907'); k = int(round(w / .2)); [m.add(W, tab(w / k - .003, .94, .010, -e + w / k * (i + .5), 1.465, -.168, 1), cor=gasto(.1, .5, 3 + i)) for i in range(k)]
    for y in (1.40, 1.70): m.add(W, cx(w - .040, .020, .215, 0, y - .010, -.058, .004, veio=0, corte=0), cor=g); m.add(W, tab(w - .04, .010, .006, 0, y + .006, -.112, 0), cor=g); m.add(W, tab(w - .04, .008, .008, 0, y + .060, .042, 0), cor=g) if False else None
    m.add(W, tab(w - .02, .012, .270, 0, 1.924, -.036), cor=g); fr = [(-e + .02, 1.930), (-e + .02, 1.830)]; nb = 6 if n == 2 else 7; bw = (w - .04) / nb; fr += [(-e + .02 + bw * (i + t), 1.830 + .034 * sin(pi * t)) for i in range(nb) for t in (.12, .3, .5, .7, .88, 1.)]; fr += [(e - .02, 1.930)]; m.add(W, mv(extruda(fr, .016, .002, seg=1), (0, 0, .088)), cor=g); m.add(W, cornija([(0, 1.918), (.008, 1.920), (.010, 1.934), (.022, 1.950), (.036, 1.968), (.038, 1.988), (.030, 1.994), (-.02, 1.995)], w + .010, .285), cor=g, ang=30) ; m.p[-1]['q'] = mv(m.p[-1]['q'], (0, 0, -.033)); m.add(W, tab(w + .02, .008, .29, 0, 1.990, -.034), cor=g)
    np_ = 5 if n == 2 else 6; xs = lambda q: np.linspace(-e + .14, e - .14, q)
    for y, pul in ((1.402, 3), (1.702, 1)): # louca
        for i, x in enumerate(xs(np_)):
            if i == pul: continue # um prato que falta
            pratoP(m, x + r.normal(0, .004), y, -.128, .098 if y < 1.6 else .088, .17 + r.normal(0, .02))
    for i, x in enumerate(np.linspace(-e + .11, e - .11, np_ + 1)): (i != 2) and xicara(m, x, 1.652, .010, 1., .5 + r.normal(0, .25), True)
    vasinho(m, e - .13, 1.402, -.02, 1.05); xicara(m, -e + .12, 1.403, -.005, 1.05, .8); bule(m, -e + .155, 1.004, .015, 1.05, .5); xicara(m, -e + .285, 1.004, .075, 1., 2.2); [pratoP(m, e - .165, 1.004 + .012 * i, .02, .092, deitado=True) for i in range(4)]; xicara(m, e - .165, 1.052, .02, 1., -.7); castical(m, e - .055 - .02, 1.004, -.10, .06); return m
def cristaleira12(): return cristaleira('cristaleira12', 1.2, 3)
def cristaleira14(): return cristaleira('cristaleira14', 1.4, 8)

# ---------- malas e chapeleira (em cima dos guarda-roupas) ----------
def mala():
    m = Movel('mala', alc=.3); c = sujo('#4a2e1c', '#1a100a', 7, .6); m.add('couro', caixa(.60, .175, .38, .022, 2, 0, .3), cor=c, ang=50); q = m.p[-1]['q']; m.p[-1]['q'] = mv(q, (0, .0875, 0)); m.add('couro', moldura([(.004, -.0045), (.0055, -.003), (.0055, .003), (.004, .0045)], .60, .38), cor='#24140c'); q = m.p[-1]['q']; m.p[-1]['q'] = mv(q, (0, .105, 0), rx(-pi / 2))
    for x in (-.17, .17): m.add('latao', junta(cx(.040, .034, .006, x, .100, .193, .002), cx(.022, .046, .005, x, .108, .197, .002)), ang=50); m.add('couro', junta(*[cx(.030, .178, .003, x, .0885, z, 1e-4, 0, corte=0) for z in (.1905, -.1905)], cx(.030, .003, .38, x, .1765, 0, 1e-4, 0, corte=0)), cor='#2a180e')
    m.add('couro', tubo([V3(-.055, .092, .194), V3(-.052, .078, .212), V3(0, .068, .222), V3(.052, .078, .212), V3(.055, .092, .194)], [.006, .0075, .010, .0075, .006], 7), cor='#1c100a', ang=70)
    for sx in (-1, 1):
        for sy in (0, 1):
            for sz in (-1, 1): m.add('latao', mv(esfera(.026, 8, 6), (sx * .281, .0205 + sy * .134, sz * .171)), ang=80)
    m.add('papel', no(mv(retg(.10, .10), (-.02, .1762, .05), ry(.3) @ rx(-pi / 2)), 'caixa5'), atlas=True); m.add('papel', no(mv(retg(.075, .075), (.075, .070, .1908), rz(-.2)), 'caixa6'), atlas=True); return m
def chapeleira():
    m = Movel('chapeleira', alc=.3); r = .165; c = sujo('#5a5244', '#241c14', 6, .5); m.add('tinta', torno([(0, 0), (r, 0), (r, .012), (r, .045), (r, .080), (r, .112), (r, .14)], 22), cor=lambda V: c(V) * (1 - .45 * (np.sin(np.arctan2(V[:, 2], V[:, 0]) * 11) > 0))[:, None], ang=50); m.add('tinta', torno([(r + .005, .118), (r + .005, .176), (r - .004, .181), (0, .183)], 22), cor=c, ang=50); m.add('estofo', torno([(r + .0062, .134), (r + .0062, .158)], 22), cor='#4a1a22', ang=60); m.add('estofo', junta(*[tubo([V3(0, .146, r + .007), V3(s * .030, .166, r + .018), V3(s * .046, .150, r + .014), V3(s * .026, .134, r + .012), V3(0, .146, r + .007)], [.003, .008, .009, .007, .003], 5) for s in (-1, 1)]), cor='#4a1a22', ang=80); return m

TODOS = {f.__name__: f for f in (guardaRoupa, estante12, estante14A, estante14B, miolo, cristaleira12, cristaleira14, mala, chapeleira)}
