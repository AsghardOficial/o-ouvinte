# pecas_g1.py — moveis com gaveta: comodas, criados-mudos, aparadores, escrivaninhas, bancada e balcoes da cozinha; as frentes, as caixas e os puxadores
# Medidas iguais as da fabrica do jogo (index.html, J.criarMoveis): a colisao, os lugares de item e o curso das gavetas nao mudam.
# Cada gaveta tem 3 grupos: 'fixo' (a frente com o latao, sempre visivel), 'caixa' (a caixa por dentro, so aparece aberta) e 'alcaE'/'alcaD' (as alcas que balancam)
from base import *
import folha as FL
from pecas_d import gasto, concha, tachas, perna_t
R4 = FL.REG4; F4 = 'gav4'
ATL = {}
def n4(p, n): return noAtlas(P(p), R4[n])
def tri_(x): x = np.mod(x, 2.); return 1 - np.abs(x - 1)
def lat(p, esc=.15): p = P(p); return n4((p[0], p[1], tri_(p[2] / esc)), 'latao') # latao: metros -> desenho (espelhado)
def liso4(p, n='espelhoF'): p = P(p); return n4((p[0], p[1], np.full(p[2].shape, .5)), n) # cor unica (preto, branco, louca)
def cxT(w, h, d, x=0, y=0, z=0, reg='pintado', L=.30, r=.004, Rt=None, Lr=.34, seg=1, sem=0): # caixa com um desenho da folha repetido em ladrilhos espelhados
    V, F, _ = caixa(w, h, d, r, seg, corte=L); dim = np.array([w, h, d], float); r = min(r, *(dim * .49)); H = dim / 2 - r; T = V[F]; n = np.abs(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); e = np.argmax(n, 1); U = np.zeros((len(F), 3, 2)); o = np.random.default_rng(int(abs(x * 977 + y * 577 + z * 337) * 100) % 9999 + sem).random((3, 2, 2)); ce = T.mean(1)
    for k in range(3):
        i = np.nonzero(e == k)[0]; ax = [q for q in range(3) if q != k]
        if not len(i): continue
        if dim[ax[1]] > dim[ax[0]]: ax = ax[::-1]
        for q, a in enumerate(ax): m = max(1, int(round(2 * H[a] / L))); c = 2 * H[a] / m; j = np.clip(np.floor((ce[i, a] + H[a]) / c), 0, m - 1); t = np.clip((T[i][:, :, a] + H[a]) / c - j[:, None], 0, 1); t = np.where((j % 2 == 1)[:, None], 1 - t, t); s = min(1., c / Lr); lado = (ce[i, k] > 0).astype(int); U[i, :, q] = (o[k, lado, q] * (1 - s))[:, None] + s * t
    return mv(n4((V, F, U), reg), (x, y, z), Rt)
def placa(w, h, per, reg, nx=10, ny=3, z=0.): # tabua vista de frente: aneis (distancia da beirada, altura) e o miolo; o desenho cobre tudo
    V, F = [], []; per = np.asarray(per, float)
    for d, a in per: V += [[-w / 2 + d, -h / 2 + d, a], [w / 2 - d, -h / 2 + d, a], [w / 2 - d, h / 2 - d, a], [-w / 2 + d, h / 2 - d, a]]
    for k in range(len(per) - 1):
        for i in range(4): a, b = k * 4 + i, k * 4 + (i + 1) % 4; F += [[a, b, b + 4], [a, b + 4, a + 4]]
    d, a = per[-1]; n0 = len(V); X, Y = np.linspace(-w / 2 + d, w / 2 - d, nx + 1), np.linspace(-h / 2 + d, h / 2 - d, ny + 1); V += [[x, y, a] for y in Y for x in X]
    for j in range(ny):
        for i in range(nx): p = n0 + j * (nx + 1) + i; F += [[p, p + 1, p + nx + 2], [p, p + nx + 2, p + nx + 1]]
    V, F = np.array(V, float) + [0, 0, z], np.array(F); return n4(frente((V, F, None), -w / 2, -h / 2, w / 2, h / 2), reg) if reg else (V, F, uvcaixa(V, F, 0 if w > h else 1))
def oco(w, h, d, x, y, z): # o vao de onde a gaveta sai (visto por dentro)
    q = vira(caixa(w, h, d, 1e-4, 0, 2, corte=None)); V, F, U = q; T = V[F]; k = T[:, :, 2].mean(1) < d / 2 - 1e-3; return mv((V, F[k], U[k]), (x, y, z))

# ---------- puxadores (origem = centro; saem para +z) ----------
def curva(pts, n=3, fech=True): return [tuple(p[:2]) for p in catmull([V3(a, b, 0) for a, b in pts], n, fech)]
MEIA = [(0, .0205), (.0115, .0275), (.0205, .0225), (.0290, .0315), (.0420, .0285), (.0465, .0155), (.0410, .0050), (.0500, -.0010), (.0415, -.0085), (.0445, -.0195), (.0335, -.0255), (.0215, -.0205), (.0110, -.0290), (0, -.0345)]
def alca(m, x, y, z, g, s=1.): # alca de latao que pende de dois pinos, com chapa recortada
    pts = curva(MEIA + [(-a, b) for a, b in MEIA[-2:0:-1]], 2); fu = [curva([(sx * a, b) for a, b in [(.0150, .0125), (.0205, .0085), (.0150, .0020), (.0100, .0070)]], 2)[::1 if sx > 0 else -1] for sx in (-1, 1)]
    m.add(F4, lat(mv(extruda(pts, .0022, .0006, [q[::-1] for q in fu], 1), (x, y, z + .0011), s=s)), ang=50)
    for sx in (-1, 1): m.add(F4, lat(mv(torno([(.0085, 0), (.0085, .0012), (.0062, .0026), (.0040, .0040), (.0036, .0100), (.0058, .0116), (.0066, .0140), (.0052, .0166), (0, .0180)], 9, 'z'), (x + sx * .0300 * s, y + .0060 * s, z + .0020), s=s)), ang=50)
    C = catmull([V3(-.0300, .0060, .0135), V3(-.0355, -.0060, .0120), V3(-.0330, -.0200, .0100), V3(-.0190, -.0290, .0092), V3(0, -.0315, .0092), V3(.0190, -.0290, .0092), V3(.0330, -.0200, .0100), V3(.0355, -.0060, .0120), V3(.0300, .0060, .0135)], 3); t = np.linspace(-1, 1, len(C)); r = .0023 + .0016 * np.exp(-(t / .30) ** 2) + .0010 * np.exp(-((np.abs(t) - .62) / .07) ** 2)
    m.pontos[g] = (x, y + .0060 * s, z + .0135 * s); m.add(F4, lat(mv(tubo(C, r, 7), (x, y, z), s=s)), g=g, ang=70, ao=.6)
def fechadura(m, x, y, z, s=1.): # espelho da fechadura, com o buraco
    pts = curva([(0, .0215), (.0070, .0180), (.0125, .0190), (.0120, .0080), (.0150, 0), (.0105, -.0090), (.0085, -.0180), (0, -.0235)] + [(-.0085, -.0180), (-.0105, -.0090), (-.0150, 0), (-.0120, .0080), (-.0125, .0190), (-.0070, .0180)], 2)
    m.add(F4, lat(mv(extruda(pts, .0020, .0006, (), 1), (x, y, z + .0010), s=s)), ang=50); m.add(F4, liso4(mv(extruda([(.0030 * cos(a), .0035 + .0030 * sin(a)) for a in np.linspace(-1.05, pi + 1.05, 10)] + [(-.0022, -.0085), (.0022, -.0085)], .0004), (x, y, z + .0023), s=s)), ang=50)
    for b in (.0150, -.0165): m.add(F4, lat(mv(torno([(.0016, 0), (.0013, .0009), (0, .0012)], 6, 'z'), (x, y + b * s, z + .0019))), ang=60)
def deco(m, x, y, z): # puxador dos anos 30: chapa em degraus, barra de baquelite preta com aneis
    for w, h, a, b in ((.176, .022, 0, .0030), (.150, .030, 0, .0042), (.040, .040, 0, .0050)): m.add(F4, lat(cx(w, h, b, x, y, z + b / 2, .0012, corte=None)), ang=45)
    C = catmull([V3(-.066, 0, .002), V3(-.063, 0, .015), V3(-.045, 0, .0225), V3(0, 0, .0245), V3(.045, 0, .0225), V3(.063, 0, .015), V3(.066, 0, .002)], 3); m.add(F4, liso4(mv(varrer(C, ret(.0145, .0095, .0040, 2), (0, 1, 0)), (x, y, z))), ang=60, ao=.6)
    for a in (-.0105, 0, .0105, -.052, .052): i = np.argmin(np.abs(C[:, 0] - a)); m.add(F4, lat(cx(.0032, .0170, .0125, x + a, y, z + C[i, 2], .0012, corte=None)), ang=45)
def botao(m, x, y, z, s=1.): # botao de louca com rosca de latao
    m.add(F4, lat(mv(torno([(.0135, 0), (.0135, .0016), (.0100, .0034), (.0068, .0042), (.0060, .0080)], 14, 'z'), (x, y, z), s=s)), ang=40); m.add(F4, liso4(mv(torno([(.0060, .0070), (.0078, .0085), (.0140, .0110), (.0172, .0160), (.0168, .0215), (.0130, .0258), (.0060, .0278), (0, .0282)], 14, 'z'), (x, y, z), s=s), 'louca'), ang=80); m.add(F4, lat(mv(torno([(.0030, 0), (.0024, .0012), (0, .0016)], 7, 'z'), (x, y, z + .0280 * s), s=s)), ang=70)
def concha4(m, x, y, z, s=1., tom=None): # puxador de concha (cozinha e bancada)
    def f(u, v, k=1.): a, b = pi * u, pi / 2 * v; return V3(.0480 * k * cos(a) * cos(b), -.0150 + .0330 * k * sin(a) * cos(b), .0265 * k * sin(b))
    A = superf(f, 13, 6, .15, .05); A = certo(A); B = vira(certo(superf(lambda u, v: f(u, v, .94), 13, 6, .15, .05))); m.add(F4, lat(mv(junta(A, B), (x, y, z + .001), s=s)), cor=tom, ang=70)
    q = [(.0560 * cos(a) * (1 - .10 * abs(sin(2 * a))), .0225 * sin(a) + .0005) for a in np.linspace(0, 2 * pi, 22, endpoint=False)]; m.add(F4, lat(mv(extruda(q, .0016, .0005, (), 1), (x, y, z + .0008), s=s)), cor=tom, ang=50)
    for sx in (-1, 1): m.add(F4, lat(mv(torno([(.0034, 0), (.0028, .0014), (0, .0020)], 7, 'z'), (x + sx * .0515 * s, y, z + .0014), s=s)), cor=tom, ang=60)

# ---------- a gaveta ----------
def tabuaR(L, H, E): # lateral da caixa: comprimento em x (a ponta da frente em x = 0), com o encaixe rabo de andorinha
    ps = []
    for s in (-1, 1): q = retg(L, H, L / 2, H / 2, s * E / 2); q = (q[0], q[1], q[2] * [min(1, L / .60), 1]); q = (q[0], q[1], q[2] if s > 0 else q[2]); ps.append(n4(q if s > 0 else vira(q), 'rabo'))
    V = caixa(L, H, E, 1e-4, 0, 0, corte=None); T = V[0][V[1]]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); k = np.abs(n[:, 2]) < 1e-9; q = (V[0] + [L / 2, H / 2, 0], V[1][k], np.clip(V[2][k] * 0 + (T[k][:, :, [0, 2]] / [L, E] + .5) * [min(1, L / .6), .10] + [0, .45], 0, 1)); ps.append(n4(q, 'pinho')); return junta(*ps)
def caixaG(m, w, h, d, forro='forro0', g='caixa'): # a caixa de pinho: laterais, fundo forrado com papel e a traseira
    y0 = -h / 2 + .016; hs = h - .034; L = d - .030; zf = d / 2 - .0195
    for s in (-1, 1): m.add(F4, mv(tabuaR(L, hs, .012), (s * (w / 2 - .021), y0, zf), ry(pi / 2)), g=g, ang=30)
    m.add(F4, mv(tabuaP(w - .054, hs - .012, .011), (0, y0 + hs / 2 - .004, zf - L + .008)), g=g, ang=30)
    nx, nz = max(2, int(w / .11)), max(2, int(d / .11)); lw, ld = w - .054, L - .012; q = superf(lambda u, v: V3((u - .5) * lw, 0, (.5 - v) * ld), nx + 1, nz + 1, 1, 1); q = certo(q, 1); q = (q[0], q[1], frenteXZ(q, lw, ld)); m.add(F4, mv(n4(q, forro), (0, -h / 2 + .0275, zf - L / 2)), g=g, ang=30)
    m.add(F4, mv(tabuaP(w - .054, L, .006), (0, -h / 2 + .0225, zf - L / 2), rx(pi / 2)), g=g, ang=30); m.add(F4, mv(tabuaP(w - .030, h - .012, .001), (0, 0, zf + .0002)), g=g, ang=30)
def frenteXZ(q, w, d): T = q[0][q[1]]; return np.stack([T[:, :, 0] / w + .5, .5 - T[:, :, 2] / d], -1)
def tabuaP(w, h, e): # tabua lisa de pinho (o desenho inteiro cobre a tabua)
    V, F, _ = caixa(w, h, e, min(.001, e * .3), 0, 0, corte=.16); T = V[F]; n = np.abs(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); k = np.argmax(n, 1); U = np.stack([T[:, :, 0] / w + .5, T[:, :, 1] / h + .5], -1); U[k == 1] = np.stack([T[k == 1][:, :, 0] / w + .5, T[k == 1][:, :, 2] / max(e, .02) * .08 + .5], -1); U[k == 0] = np.stack([T[k == 0][:, :, 1] / max(h, .3) + .5, T[k == 0][:, :, 2] / max(e, .02) * .08 + .5], -1); return n4((V, F, np.clip(U, 0, 1)), 'pinho')
PERF = {'A': [(0, -.0200), (0, .0008), (.0008, .0030), (.0024, .0040), (.0042, .0034), (.0054, .0012), (.0062, 0)], 'B': [(0, -.0200), (0, -.0030), (.0012, -.0008), (.0032, 0)], 'C': [(0, -.0200), (0, -.0075), (.0030, -.0062), (.0060, -.0030), (.0105, -.0008), (.0150, 0)], 'coz': [(0, -.0200), (0, -.0060), (.0030, -.0050), (.0055, -.0020), (.0095, -.0004), (.0125, 0)], 'P': [(0, -.0200), (0, -.0026), (.0026, 0)]}
def gaveta(nome, w, h, d, reg, estilo, forro='forro0'):
    m = Movel(nome, solo=False, alc=.10); zf = d / 2; per = np.array(PERF[estilo]); m.add(F4, placa(w, h, per, reg, max(6, int(w / .045)), max(3, int(h / .045)), zf), ang=40)
    if estilo == 'A':
        if w > .60: [alca(m, s * w * .265, .004, zf, g, 1.12 if h > .15 else .86) for s, g in ((-1, 'alcaE'), (1, 'alcaD'))]; fechadura(m, 0, h * .12, zf, 1.15 if h > .15 else .85)
        else: alca(m, 0, .002, zf, 'alcaE', 1.12 if h > .15 else .92); fechadura(m, 0, h / 2 - .030, zf, .62) if h > .15 else None
    elif estilo == 'B': deco(m, 0, 0, zf)
    elif estilo == 'C': [botao(m, s * w * .265, 0, zf, 1.1) for s in (-1, 1)] if w > .60 else botao(m, 0, 0, zf, 1.1)
    elif estilo == 'coz': concha4(m, 0, .002, zf, 1.15)
    elif estilo == 'P': concha4(m, 0, 0, zf, 1.05, '#4a4642')
    caixaG(m, w, h, d, forro); return m
HG = (.85 - .12) / 3
def _g(*a): return lambda: gaveta(*a)
TODOS = {}
for e_ in 'ABC':
    for k_ in range(3): TODOS[f'gav{e_}{k_}'] = _g(f'gav{e_}{k_}', 1.125, HG - .02, .46, f'g{e_}{k_}', e_, 'forro1' if e_ == 'B' else 'forro0')
TODOS['gavCriA'] = _g('gavCriA', .39, .17, .36, 'criadoA', 'A'); TODOS['gavCriC'] = _g('gavCriC', .39, .17, .36, 'criadoC', 'C', 'forro1')
LARG = {'aparador': (1.0, .45, .85, 2), 'corredor': (.9, .4, .8, 2), 'escrivaninha': (1.6, .75, .78, 2), 'hospede': (1.0, .55, .75, 2), 'costura': (1.2, .6, .76, 2), 'bancada': (1.8, .7, .9, 2), 'penteadeira': (1.1, .5, .78, 2)}
for n_, (w_, d_, h_, k_) in LARG.items(): TODOS['gavM_' + n_] = _g('gavM_' + n_, (w_ - .1) / k_ - .03, .12, d_ - .1, {'escrivaninha': 'mesaA', 'costura': 'mesaB', 'bancada': 'pinho', 'corredor': 'mesaP1', 'hospede': 'mesaP1'}.get(n_, 'mesaP0'), 'P' if n_ == 'bancada' else 'A', 'pinho' if n_ == 'bancada' else 'forro1' if n_ in ('costura', 'penteadeira') else 'forro0')
for i_, (n_, w_) in enumerate({'28': 2.78 / 3 - .04, '22': 1.05, '24': 1.15}.items()): TODOS['gavB_' + n_] = _g('gavB_' + n_, w_, .17, .54, f'coz{i_ % 2}', 'coz', 'forro1')

# ---------- corpos ----------
def torcida(r, a, y0, y1, voltas, nl=2, n=11, m=46): # coluna torcida (salomonica)
    t = np.linspace(0, 1, m); th = np.linspace(0, 2 * pi, n, endpoint=False); k = np.minimum(1, np.minimum(t, 1 - t) / .05); rr = r + a * np.cos(nl * (th[:, None] - 2 * pi * voltas / nl * t[None])) * k[None]
    G = np.stack([rr * np.cos(th)[:, None], np.broadcast_to(y0 + (y1 - y0) * t, rr.shape), -rr * np.sin(th)[:, None]], -1); q = grade(G, np.linspace(0, 2 * pi * r, n + 1), t * (y1 - y0), True, False); return q[0], q[1], q[2][:, :, ::-1]
def recorte(w, h, pe, sobe, meio=.0, n=5): # saia recortada com pes: contorno fechado (x -w/2..w/2, y 0..h)
    d = [(w / 2, h), (w / 2, 0), (w / 2 - pe, 0)]; c = curva([(w / 2 - pe, 0), (w / 2 - pe - .014, h * .30), (w / 2 - pe - .040, sobe * .78), (w / 2 - pe - .080, sobe * .92), (w / 2 - pe - .115, sobe * .74), (w / 2 - pe - .16, sobe), (w * .10, sobe), (w * .05, sobe - meio * .6), (0, sobe - meio)], n, False); m = d[:2] + c; return m + [(-x, y) for x, y in m[::-1][1:]]
def comoda_ant():
    m = Movel('comA', alc=.35); W, H, D = 1.2, .85, .5; g = gasto(.20, .4); M_ = 'madeira'
    m.add(M_, mv(extruda(recorte(W, .070, .080, .046, .016), .020, .003), (0, 0, D / 2 - .008)), cor=g, ang=50, veio=0); m.add(M_, mv(concha(.024, .008, 14, 4), (0, .050, D / 2 + .003), rz(pi)), cor=g, ang=60)
    for s in (-1, 1): m.add(M_, mv(extruda(recorte(D, .070, .070, .044), .020, .003), (s * (W / 2 - .008), 0, 0), ry(s * pi / 2)), cor=g, ang=50)
    m.add(M_, mv(cornija([(0, 0), (.012, 0), (.014, .004), (.012, .009), (.006, .012), (.004, .018), (0, .019)], W + .004, D + .004), (0, .069, 0)), cor=g, ang=45)
    for s in (-1, 1): # laterais com almofada, e a coluna torcida na quina da frente
        x = s * (W / 2 - .010); m.add(M_, cx(.020, H - .115, D - .004, x, .078 + (H - .115) / 2, -.002, .003, veio=1), cor=g); per = [(0, 0), (-.003, .006), (-.010, .0085), (-.016, .004), (-.022, .0005)]; m.add(M_, mv(certo(moldura(per, .39, .60, 1)), (s * (W / 2 + .0002), .455, -.005), ry(s * pi / 2)), cor=g, ang=50)
        xc = s * (W / 2 - .0175); m.add(M_, cx(.035, H - .112, .012, xc, .078 + (H - .115) / 2, D / 2 - .012, .002, veio=1), cor=g); m.add(M_, mv(torcida(.0118, .0034, .150, .738, 7), (xc, 0, D / 2 + .001)), cor=g, ang=80)
        for a, b in ((.092, .150), (.738, .800)): h_ = b - a; pf = [(.0130, 0), (.0160, .003), (.0160, .010), (.0120, .014), (.0148, .022), (.0148, .028), (.0110, .034), (.0110, h_)]; pf = pf if a < .3 else [(r, h_ - y) for r, y in pf[::-1]]; m.add(M_, mv(torno(pf, 11), (xc, a, D / 2 + .001)), cor=g, ang=45)
    for k in range(4): y = .08 + HG * k + (.002 if k == 0 else 0); m.add(M_, cx(W - .068, .018, .026, 0, y if k < 3 else .8085, D / 2 - .0135, .002, veio=0), cor=g)
    for k in range(3): m.add(M_, oco(W - .062, HG - .012, D - .040, 0, .08 + HG * (k + .5), -.002), cor='#8a7460', ang=30)
    m.add(M_, cx(W, H - .10, .010, 0, .08 + (H - .10) / 2, -D / 2 + .006, .001, veio=1), cor='#a08a74'); m.add(M_, cx(W + .026, .020, D + .022, 0, H - .010, .009, .005, 2, veio=0), cor=g)
    m.add(M_, mv(cornija([(-.002, 0), (.004, .002), (.006, .008), (.012, .013), (.019, .0155), (.021, .021)], W, D + .002), (0, .809, 0)), cor=g, ang=45); return m
def comoda_deco():
    m = Movel('comB', alc=.35); W, H, D = 1.2, .85, .5; g = gasto(.16, .35); M_ = 'madeira'
    m.add('preto', cx(W - .06, .070, D - .05, 0, .035, -.015, .003, corte=.3)); m.add(M_, cx(W, .012, D, 0, .076, 0, .004, veio=0), cor=g)
    for s in (-1, 1):
        x = s * (W / 2 - .010); m.add(M_, cx(.020, H - .125, D - .036, x, .082 + (H - .125) / 2, -.018, .002, veio=1), cor=g); C = [V3(s * (W / 2 - .034 + .034 * sin(a)), 0, D / 2 - .034 + .034 * cos(a)) for a in np.linspace(0, pi / 2, 6)]; q = superf(lambda u, v: C[int(round(u * 5))] * V3(1, 0, 1) + V3(0, .082 + v * (H - .125), 0), 6, 5, .054, H - .125); m.add(M_, q if (s > 0) == (q[2][0, 0, 0] < 9) else q, cor=g, ang=80) # quina redonda
        for i, a in enumerate((.16, .52, .88)): a *= pi / 2; m.add('preto' if i == 1 else M_, mv(torno([(.0052, 0), (.0052, H - .127)], 7), (s * (W / 2 - .034 + .034 * sin(a)), .083, D / 2 - .034 + .034 * cos(a))), cor=None if i == 1 else g, ang=80)
        for y in (.30, .46, .62): m.add('preto', mv(cx(.0030, .0060, D - .10, 0, 0, 0, .001, corte=None), (s * (W / 2 + .001), y, -.02)))
    for k in range(4): m.add(M_, cx(W - .068, .018, .022, 0, .082 + HG * k if k < 3 else .8085, D / 2 - .0145, .002, veio=0), cor=g)
    for k in range(3): m.add(M_, oco(W - .062, HG - .012, D - .040, 0, .08 + HG * (k + .5), -.002), cor='#8a7460', ang=30)
    m.add(M_, cx(W, H - .10, .010, 0, .08 + (H - .10) / 2, -D / 2 + .006, .001, veio=1), cor='#a08a74')
    for i, (a, h_, y) in enumerate(((.004, .012, .8155), (.014, .010, .8265), (.024, .0185, .8408))): m.add(M_ if i != 1 else 'preto', cx(W + a * 1.6, h_, D + a, 0, y, a / 2, .004, 2, veio=0), cor=g if i != 1 else None)
    return m
def comoda_pint():
    m = Movel('comC', alc=.35); W, H, D = 1.2, .85, .5
    for a in (-1, 1):
        for b in (-1, 1): m.add('madeira', mv(torno([(0, 0), (.022, 0), (.030, .008), (.036, .024), (.034, .040), (.024, .050), (.026, .058), (.026, .070)], 14), (a * (W / 2 - .060), 0, b * (D / 2 - .060))), cor='#c8b496', ang=50)
    q = extruda([(x, y + .040) for x, y in recorte(W - .02, .042, .050, .026, .018)], .018, .003); m.add(F4, tinge(q), ang=50); q = mv(extruda([(x, y + .040) for x, y in recorte(D - .02, .042, .045, .024)], .018, .003), (0, 0, 0)); [m.add(F4, mv(tinge(q), (s * (W / 2 - .012), 0, 0), ry(s * pi / 2)), ang=50) for s in (-1, 1)]; m.p[-3]['q'] = mv(m.p[-3]['q'], (0, 0, D / 2 - .012))
    for s in (-1, 1):
        x = s * (W / 2 - .010); m.add(F4, cxT(.020, H - .115, D, x, .078 + (H - .115) / 2, 0)); m.add(F4, cxT(.036, H - .115, .016, s * (W / 2 - .018), .078 + (H - .115) / 2, D / 2 - .010, L=.24))
        for k in range(6): m.add(F4, cxT(.004, H - .135, .060, s * (W / 2 + .0012), .078 + (H - .115) / 2, -.185 + k * .0735, r=.0035, sem=k)) # lambri fino nas laterais
    for k in range(4): m.add(F4, cxT(W - .068, .018, .022, 0, .080 + HG * k + (.002 if k == 0 else 0) if k < 3 else .8085, D / 2 - .0145, sem=k))
    for k in range(3): m.add('madeira', oco(W - .062, HG - .012, D - .040, 0, .08 + HG * (k + .5), -.002), cor='#a8927a', ang=30)
    m.add('madeira', cx(W, H - .10, .010, 0, .08 + (H - .10) / 2, -D / 2 + .006, .001, veio=1), cor='#a08a74'); m.add(F4, mv(tingeC(cornija([(0, 0), (.006, .003), (.012, .010), (.014, .018)], W, D)), (0, .802, 0)), ang=45)
    m.add('clara', cx(W + .040, .030, D + .030, 0, H - .015, .005, .012, 3, veio=0), cor=gasto(.1, .3)); return m
def tinge(q, reg='pintado', Lr=.34): V = q[0]; T = V[q[1]]; n = np.abs(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); k = np.argmax(n, 1); U = np.where((k == 0)[:, None, None], T[:, :, [2, 1]], np.where((k == 1)[:, None, None], T[:, :, [0, 2]], T[:, :, [0, 1]])) / Lr; c = np.floor(U.mean(1) / 1.) ; f = U - c[:, None]; m_ = (c % 2 == 1)[:, None]; f = np.where(m_, 1 - f, f); return n4((q[0], q[1], np.clip(f, 0, 1)), reg) # pintura projetada (pecas recortadas)
def tingeC(q, reg='pintado'): return tinge((q[0], q[1], None), reg)

# ---------- criado-mudo e abajur ----------
def criado(nome, tinta):
    m = Movel(nome, alc=.30); g = gasto(.18, .4); W, D = .45, .40; Y0, Y1 = .362, .550
    def poe(q, **k): m.add(F4 if tinta else 'madeira', tinge(q) if tinta else q, cor=None if tinta else g, **k)
    def bx(w, h, d, x, y, z, v=None): m.add(*((F4, cxT(w, h, d, x, y, z, L=.24)) if tinta else ('madeira', cx(w, h, d, x, y, z, .003, veio=v))), cor=None if tinta else g)
    for a in (-1, 1):
        for b in (-1, 1): poe(mv(torno([(0, 0), (.0125, 0), (.0165, .006), (.0175, .016), (.0125, .026), (.0105, .034), (.0150, .044), (.0165, .060), (.0165, .068)] + ([(.0130, .078), (.0105, .088), (.0150, .100), (.0200, .150), (.0185, .200), (.0130, .262), (.0110, .290), (.0180, .300), (.0180, .310), (.0120, .318), (.0175, .330), (.0175, .362)]), 11), (a * (W / 2 - .022), 0, b * (D / 2 - .022))), ang=50)
        bx(.018, Y1 - Y0, D - .02, a * (W / 2 - .010), (Y0 + Y1) / 2, 0, 1); bx(.026, Y1 - Y0, .014, a * (W / 2 - .013), (Y0 + Y1) / 2, D / 2 - .008, 1)
    bx(W, .012, D, 0, Y0 + .002, 0, 0); bx(W - .05, .010, .016, 0, .5452, D / 2 - .010, 0); bx(W, Y1 - Y0, .012, 0, (Y0 + Y1) / 2, -D / 2 + .008, 0); m.add('madeira', oco(W - .036, .178, D - .030, 0, .455, 0), cor='#8a7460', ang=30); bx(W - .012, .014, D - .012, 0, .076, 0, 0) # prateleira baixa
    q = extruda([(x, -y) for x, y in [(-(W / 2 - .040), 0), *curva([(-(W / 2 - .040), .030), (-.120, .018), (-.060, .026), (0, .038), (.060, .026), (.120, .018), (W / 2 - .040, .030)], 4, False), (W / 2 - .040, 0)]][::-1], .012, .002); poe(mv(q, (0, Y0 - .003, D / 2 - .014)), ang=50)
    poe(mv(cornija([(0, 0), (.004, .002), (.006, .007), (.012, .010)], W, D), (0, .5405, 0)), ang=45); (m.add('clara', cx(.475, .022, .425, 0, .569, .004, .009, 3, veio=0), cor=gasto(.1, .3)) if tinta else m.add('madeira', cx(.475, .022, .425, 0, .569, .004, .006, 2, veio=0), cor=g))
    for i, (w, h, d, c, a) in enumerate(((.165, .030, .225, '#4a1c1a', .10), (.150, .024, .210, '#23364a', -.16), (.140, .036, .200, '#3a4a30', .22)) if not tinta else ((.20, .036, .26, '#7a3a34', .05), (.17, .022, .23, '#c8b27a', -.12))): # livros velhos na prateleira
        y = .083 + sum(x[1] for x in (((.165, .030), (.150, .024), (.140, .036)) if not tinta else ((.20, .036), (.17, .022)))[:i]) + h / 2; r_ = ry(a); m.add('tinta', mv(cx(w, h - .003, d, 0, 0, 0, .002, corte=None), (-.06, y, .01), r_), cor=c); m.add('tinta', mv(cx(w - .003, h - .008, d - .004, .004, 0, 0, .001, corte=None), (-.06, y, .01), r_), cor='#c8b890')
    return m
TODOS['criadoG'] = lambda: criado('criadoG', False); TODOS['criadoP'] = lambda: criado('criadoP', True)
def abajur(nome='abajur', vaso='#3c5a5e', cupula='#b8a27a'):
    m = Movel(nome, alc=.20, solo=True); m.add('dourado', torno([(0, 0), (.062, 0), (.064, .005), (.056, .010), (.044, .013), (.040, .018)], 20), ang=45); n = 20
    corpo = torno([(.038, .016), (.050, .030), (.064, .058), (.068, .086), (.060, .116), (.040, .140), (.026, .152), (.022, .162)], n, liso=3); A = srgb(vaso)
    m.add('brilho', corpo, cor=lambda V: A * (1 + .35 * fbm(V, 14)[:, None]) * np.where((np.abs(V[:, 1:2] - .034) < .004) | (np.abs(V[:, 1:2] - .144) < .004), 2.2, 1.), ang=80)
    m.add('dourado', torno([(.024, .160), (.026, .165), (.018, .172), (.009, .176), (.007, .200), (.012, .204), (.013, .222), (.008, .226), (.003, .230), (.003, .375), (.008, .378), (.009, .386), (.004, .394), (0, .396)], 10), ang=50)
    k = 34; a = np.linspace(0, 2 * pi, k * 2, endpoint=False); pr = np.where(np.arange(k * 2) % 2 == 0, 1., .955); ys = np.array([.222, .226, .300, .366, .370]); rs = np.array([.1500, .1495, .1120, .0790, .0785]); G = np.stack([np.stack([np.cos(a) * pr * r, np.full(k * 2, y), -np.sin(a) * pr * r], 1) for r, y in zip(rs, ys)], 1); q = grade(G, np.linspace(0, 1.4, k * 2 + 1), np.array([0, .004, .08, .15, .154]), True, False); B = srgb(cupula)
    m.add('linho', q, cor=lambda V: B * (1 - .55 * np.clip(fbm(V, 8) * 1.6, 0, 1)[:, None]) * (.80 + .20 * np.clip((V[:, 1:2] - .22) / .05, 0, 1)), ang=25, ao=.7)
    for r, y in ((.1500, .224), (.0788, .368)): m.add('linho', torno([(r + .001, y - .005), (r + .002, y), (r + .001, y + .005)], 34), cor='#5a3a2a', ang=60)
    for s in range(3): b = s * 2 * pi / 3; m.add('dourado', tubo([V3(cos(b) * .006, .366, sin(b) * .006), V3(cos(b) * .076, .366, sin(b) * .076)], .0014, 5), ang=60)
    C = catmull([V3(.012, .212, .004), V3(.020, .200, .008), V3(.021, .170, .009), V3(.021, .150, .009)], 4); m.add('dourado', tubo(C, .0011, 4)); m.add('dourado', bola(.021, .147, .009, .004, 7, 5)); return m
TODOS['abajur'] = lambda: abajur(); TODOS['abajurB'] = lambda: abajur('abajurB', '#7a3a34', '#c0a890')

# ---------- mesas com gaveta ----------
def cabriole(x, z, h, W): # perna em S: joelho para fora, tornozelo fino e pe de almofada
    dx, dz = np.sign(x) / sqrt(2), np.sign(z) / sqrt(2); f = lambda o, y: V3(x + dx * o, y, z + dz * o); C = catmull([f(.004, h), f(.020, h - .045), f(.026, h * .78), f(.012, h * .50), f(-.004, h * .24), f(-.004, h * .10), f(.012, h * .035), f(.022, .012)], 4); t = np.linspace(0, 1, len(C)); e = np.interp(t, [0, .13, .28, .50, .72, .86, .94, 1], [1.15, 1.22, 1.05, .74, .52, .46, .62, .80]); return junta(varrer(C, ret(.050, .050, .017, 2), (-dz, 0, dx), esc=e), mv(torno([(0, 0), (.026, 0), (.031, .006), (.030, .013), (.020, .019), (0, .021)], 12), (x + dx * .022, 0, z + dz * .022)))
def mesaGav(nome, tipo):
    w, d, h, n = LARG[tipo]; m = Movel('mesaG_' + nome, alc=.35); g = gasto(.20, .4); M_ = 'madeira'; hg = .13; lg = (w - .1) / n; yt = h - .045; zf = d / 2 - .03; bx = lambda *a, v=None, c=g: m.add(M_, cx(*a, .003, veio=v), cor=c)
    if tipo == 'bancada': return bancada(m, w, d, h, n)
    if tipo == 'escrivaninha': return diretor(m, w, d, h, n)
    px, pz = w / 2 - .032, d / 2 - .032; cab = tipo in ('aparador', 'corredor', 'penteadeira')
    for a in (-1, 1):
        for b in (-1, 1):
            bx(.058, hg + .004, .058, a * px, yt - hg / 2, b * pz, v=1)
            if cab: m.add(M_, cabriole(a * px, b * pz, yt - hg, 0), cor=g, ang=60)
            else: m.add(M_, mv(torno([(0, 0), (.016, 0), (.022, .008), (.024, .022), (.018, .036), (.014, .042), (.020, .050), (.020, .058), (.014, .066), (.017, .10), (.024, .24), (.031, .36), (.034, .44), (.031, .50), (.022, .535), (.018, .545), (.030, .556), (.031, .566), (.022, .576), (.028, .586), (.028, .601)], 12), (a * px, 0, b * pz), s=(1, (yt - hg) / .601, 1)), cor=g, ang=50)
    for s in (-1, 1): bx(.016, hg, 2 * pz - .058, s * (px + .012), yt - hg / 2, 0, v=2)
    bx(2 * px - .058, hg, .014, 0, yt - hg / 2, -pz - .010, v=0); bx(2 * px - .050, .010, .040, 0, yt - hg - .003, zf - .016, v=0); bx(2 * px - .050, .008, .040, 0, yt - .003, zf - .016, v=0)
    for k in range(n + 1): x = -w / 2 + .05 + k * lg; bx(.026 if 0 < k < n else .014, hg - .008, .020, x if 0 < k < n else x + (.004 if k == 0 else -.004), yt - hg / 2, zf - .010, v=1)
    for k in range(n): m.add(M_, oco(lg - .022, hg - .006, d - .090, -w / 2 + .05 + lg * (k + .5), yt - hg / 2, .012), cor='#8a7460', ang=30)
    L = px - .030; sp = [(-L, 0), *curva([(-L, .052), (-L * .86, .030), (-L * .62, .022), (-L * .34, .026), (-L * .12, .040), (0, .046), (L * .12, .040), (L * .34, .026), (L * .62, .022), (L * .86, .030), (L, .052)], 4, False), (L, 0)]; m.add(M_, mv(extruda([(x, -y) for x, y in sp][::-1], .012, .002), (0, yt - hg - .006, zf - .008)), cor=g, ang=50, veio=0); m.add(M_, mv(concha(.020, .006, 12, 4), (0, yt - hg - .027, zf - .002), rz(pi)), cor=g, ang=60)
    m.add(M_, cx(w - .002, .020, d - .002, 0, h - .010, 0, .006, 2, veio=0), cor=g); m.add(M_, mv(cornija([(-.016, 0), (-.012, .004), (-.010, .010), (-.004, .015), (-.002, .022), (-.004, .026)], w, d), (0, h - .046, 0)), cor=g, ang=45)
    if not cab: # travessas em H embaixo
        for s in (-1, 1): m.add(M_, mv(torno([(.007, -pz), (.011, -pz * .6), (.014, 0), (.011, pz * .6), (.007, pz)], 8, 'z'), (s * px, .118, 0)), cor=g, ang=60)
        m.add(M_, mv(torno([(.008, -px), (.013, -px * .5), (.017, 0), (.013, px * .5), (.008, px)], 9, 'x'), (0, .118, 0)), cor=g, ang=60)
    return m
def diretor(m, w, d, h, n): # escrivaninha do escritorio: dois pedestais com porta almofadada e tampo de couro
    g = gasto(.16, .4); M_ = 'madeira'; hg = .13; lg = (w - .1) / n; yt = h - .045; zf = d / 2 - .03; bx = lambda *a, v=None, c=g, r=.003: m.add(M_, cx(*a, r, veio=v), cor=c); lp = .46; y0, y1 = .062, yt - hg - .004
    for s in (-1, 1):
        xc = s * (w / 2 - .035 - lp / 2); bx(lp - .02, .060, d - .10, xc, .030, 0, v=0); m.add(M_, mv(cornija([(0, 0), (.012, 0), (.013, .008), (.008, .014), (.004, .022), (0, .024)], lp - .012, d - .084), (xc, .046, 0)), cor=g, ang=45); bx(lp, y1 - y0, d - .09, xc, (y0 + y1) / 2, -.004, v=1)
        m.add(M_, mv(placa(lp - .070, y1 - y0 - .050, [(0, 0), (0, .010), (.004, .013), (.034, .013), (.038, .010), (.041, .004), (.046, .003), (.066, .010), (.070, .0105)], None, 4, 6), (xc, (y0 + y1) / 2 + .004, d / 2 - .049)), cor=g, ang=42); m.add('latao', mv(torno([(.010, 0), (.010, .002), (.005, .004), (.004, .010), (.009, .014), (.011, .020), (.007, .025), (0, .026)], 12, 'z'), (xc - s * (lp / 2 - .062), (y0 + y1) / 2 + .10, d / 2 - .036)), ang=50)
        for lado in (-1, 1): m.add(M_, mv(certo(moldura([(0, 0), (-.003, .006), (-.010, .008), (-.018, .003), (-.022, .0005)], d - .26, y1 - y0 - .13, 1)), (xc + lado * (lp / 2 + .0002), (y0 + y1) / 2, -.004), ry(lado * pi / 2)), cor=g, ang=50)
        for a in (-1, 1): m.add(M_, mv(torcida(.0100, .0028, .11, y1 - .035, 6, m=36, n=9), (xc + a * (lp / 2 - .012), 0, d / 2 - .046)), cor=g, ang=80)
    bx(w - .05, .010, d - .05, 0, yt - hg - .001, -.006, v=0); bx(w - .05, .008, .036, 0, yt - .003, zf - .014, v=0); bx(w - .05, hg, .014, 0, yt - hg / 2, -d / 2 + .034, v=0); [bx(.016, hg, d - .06, s * (w / 2 - .033), yt - hg / 2, 0, v=2) for s in (-1, 1)]
    for k in range(n + 1): x = -w / 2 + .05 + k * lg; bx(.026 if 0 < k < n else .020, hg - .008, .020, x + (0 if 0 < k < n else -.004 if k == 0 else .004), yt - hg / 2, zf - .010, v=1)
    for k in range(n): m.add(M_, oco(lg - .022, hg - .006, d - .090, -w / 2 + .05 + lg * (k + .5), yt - hg / 2, .012), cor='#8a7460', ang=30)
    m.add(M_, cx(w - .002, .020, d - .002, 0, h - .0105, 0, .006, 2, veio=0), cor=g); m.add(M_, mv(cornija([(-.016, 0), (-.012, .004), (-.010, .010), (-.004, .015), (-.002, .022), (-.004, .026)], w, d), (0, h - .046, 0)), cor=g, ang=45)
    A = srgb('#2a3a2a'); m.add('couro', cx(w - .15, .0016, d - .15, 0, h + .0001, 0, .0006, corte=.12), cor=lambda V: A * (1 + .5 * fbm(V, 6)[:, None])); [m.add('dourado', mv(moldura([(0, 0), (0, .0006), (-t, .0006), (-t, 0)], w - .15 - o, d - .15 - o, 1), (0, h + .0007, 0), rx(-pi / 2)), ang=30) for o, t in ((.016, .0022), (.030, .0010))]; return m
def bancada(m, w, d, h, n): # bancada do porao: madeira bruta, torno de prender e prateleira embaixo
    g = gasto(.35, .6, 4.); M_ = 'velha'; hg = .13; lg = (w - .1) / n; yt = h - .045; zf = d / 2 - .03; bx = lambda *a, v=None, c='#35322c', r=.005: m.add(M_, cx(*a, r, veio=v), cor=c); px, pz = w / 2 - .045, d / 2 - .045
    for a in (-1, 1):
        for b in (-1, 1): bx(.080, yt, .080, a * px, yt / 2, b * pz, v=1)
        bx(.034, .080, d - .13, a * px, .20, 0, v=2); bx(.034, hg, d - .13, a * (px + .012), yt - hg / 2, 0, v=2)
    for i, z in enumerate((-.21, -.07, .07, .21)): bx(w - .10 + (.02 if i % 2 else 0), .022, .128, .004 * (i % 3), .251, z, v=0, c=('#35322c', '#2d2a25', '#3b3831', '#312e29')[i])
    for i, (z, l) in enumerate(((-.236, .226), (-.004, .232), (.236, .226))): bx(w, .045, l, 0, h - .0225, z, v=0, c=('#3a362f', '#322f29', '#3e3a33')[i], r=.006)
    bx(w - .10, hg, .022, 0, yt - hg / 2, -d / 2 + .045, v=0); bx(w - .16, .012, .040, 0, yt - hg - .004, zf - .016, v=0)
    for k in range(n + 1): x = -w / 2 + .05 + k * lg; bx(.030 if 0 < k < n else .012, hg, .022, x + (0 if 0 < k < n else .006 if k == 0 else -.006), yt - hg / 2, zf - .011, v=1)
    for k in range(n): m.add(M_, oco(lg - .022, hg - .006, d - .090, -w / 2 + .05 + lg * (k + .5), yt - hg / 2, .012), cor='#3a2c1e', ang=30)
    # torno (morsa) de ferro na ponta esquerda
    x = -w / 2 + .17; F_ = '#2e3a3c'; y = h; m.add('fundido', junta(cx(.13, .020, .12, x, y + .010, d / 2 - .10, .004), cx(.060, .070, .075, x, y + .050, d / 2 - .10, .010, 2), cx(.115, .055, .026, x, y + .098, d / 2 - .085, .005), cx(.115, .055, .026, x, y + .098, d / 2 - .030, .005), cx(.046, .042, .19, x, y + .062, d / 2 - .075, .006)), cor=F_, ang=45); m.add('cromado', junta(cx(.112, .022, .005, x, y + .112, d / 2 - .0705, .001), cx(.112, .022, .005, x, y + .112, d / 2 - .0445, .001), mv(torno([(.010, 0), (.010, .080)], 10, 'z'), (x, y + .062, d / 2 + .015)), mv(torno([(.0045, -.075), (.0045, .075)], 7, 'x'), (x + .02, y + .062, d / 2 + .080))), ang=50); m.add('fundido', junta(bola(x - .055, y + .062, d / 2 + .080, .009, 9, 6), bola(x + .095, y + .062, d / 2 + .080, .009, 9, 6), mv(torno([(.016, 0), (.018, .010), (.014, .020)], 10, 'z'), (x, y + .062, d / 2 + .070))), cor=F_, ang=60)
    m.add('fundido', junta(*[mv(torno([(.0045, 0), (.0040, .0015), (0, .0020)], 7), (sx * (w / 2 - .04 - .05 * i), h, z)) for sx in (-1, 1) for i in range(2) for z in (-.28, -.18, -.05, .05, .18, .28)]), cor='#3a2a20', ang=60); return m
for n_ in LARG: TODOS['mesaG_' + n_] = (lambda t: lambda: mesaGav(t, t))(n_)

# ---------- balcoes da cozinha ----------
def balcaoG(nome, w, n, ilha=False):
    m = Movel(nome, alc=.35); T_ = 'pintadoV'; yp = .68 if n else .88; nd = max(2, int(round(w / .47))); lp = (w - .012) / nd; zf = .28
    m.add('preto', cx(w - .02, .100, .50, 0, .050, -.05, .002, corte=.4)); m.add(F4, cxT(w, .026, .58, 0, .113, -.01, T_)); 
    for s in (-1, 1): m.add(F4, cxT(.022, .775, .58, s * (w / 2 - .011), .4925, -.01, T_, sem=3)); m.add(F4, mv(n4(frente(certo(moldura([(0, 0), (0, .007), (-.004, .010), (-.052, .010), (-.056, .006), (-.058, 0)], .52, .70, 1)), -.27, -.36, .27, .36), 'cozP0'), (s * (w / 2 + .0002), .495, -.010), ry(s * pi / 2)), ang=45)
    m.add(F4, cxT(w - .04, .775, .014, 0, .4925, -.29, T_)); m.add(F4, cxT(w - .02, .020, .020, 0, yp - .002 if n else .870, zf - .002, T_)); 
    if n: m.add(F4, cxT(w - .02, .016, .020, 0, .872, zf - .002, T_)); m.add('preto', cx(w - .05, .006, .54, 0, .672, -.01, .001, corte=.4))
    m.add('preto', cx(w - .046, yp - .13, .004, 0, .10 + yp / 2, zf - .016, .001, corte=.4))
    for k in range(nd + 1): x = -w / 2 + .006 + k * lp; m.add(F4, cxT(.022 if 0 < k < nd else .016, yp - .13, .018, x + (0 if 0 < k < nd else .005 if k == 0 else -.005), .118 + (yp - .13) / 2, zf - .003, T_, sem=k))
    h_ = yp - .13 - .012; per = [(0, 0), (0, .014), (.002, .016), (.056, .016), (.059, .0135), (.061, .0070), (.064, .0060), (.080, .0060), (.092, .0105), (.096, .0110)]
    for k in range(nd):
        x = -w / 2 + .006 + lp * (k + .5); e = k % 2; m.add(F4, mv(placa(lp - .014, h_, per, f'cozP{e}', 4, 6), (x, .118 + (yp - .13) / 2, zf + .004)), ang=42); s = 1 if e == 0 else -1; botao(m, x + s * (lp / 2 - .036), .118 + (yp - .13) - .075, zf + .020, .95)
        for y in (.118 + .09, .118 + yp - .13 - .09): m.add(F4, lat(mv(torno([(.0042, -.024), (.0052, -.022), (.0052, .022), (.0042, .024)], 7), (x - s * (lp / 2 - .004), y, zf + .016))), cor='#8a8078', ang=50)
    if n:
        lg = (w - .02) / n
        for k in range(n + 1): x = -w / 2 + .01 + k * lg; m.add(F4, cxT(.036 if 0 < k < n else .026, .182, .020, x + (0 if 0 < k < n else .010 if k == 0 else -.010), .778, zf - .001, T_, sem=k + 7))
        for k in range(n): m.add('madeira', oco(lg - .030, .180, .555, -w / 2 + .01 + lg * (k + .5), .78, .010), cor='#a8927a', ang=30)
    if ilha:
        for k in range(nd): x = -w / 2 + .006 + lp * (k + .5); m.add(F4, mv(placa(lp - .012, .74, per, f'cozP{k % 2}', 4, 6), (x, .496, -.296), ry(pi)), ang=42)
    m.add('marmore', cx(w + .030, .036, .645, 0, .902, .004, .014, 3, veio=0), ang=60); m.add('marmore', cx(w + .006, .010, .606, 0, .880, 0, .003, veio=0)); return m
for n_, w_, k_, i_ in (('balG_28', 2.8, 3, False), ('balG_22', 2.2, 2, False), ('balG_22p', 2.2, 0, False), ('balG_24', 2.4, 2, True), ('balG_16', 1.6, 0, False)): TODOS[n_] = (lambda *a: lambda: balcaoG(*a))(n_, w_, k_, i_)
TODOS['comA'] = comoda_ant; TODOS['comB'] = comoda_deco; TODOS['comC'] = comoda_pint
