# pecas_d.py — moveis de madeira e estofados: cadeira, banco, perna de mesa, poltronas, sofa, almofadas, manta e toalhinha
from base import *
import bpy, folha as FL
from pecas_a import concha as _concha
from pecas_b import sujo, tons2, enxuga, quadriculado, tri, tampao
from pecas_c import rebite

def concha(*a): return certo(_concha(*a)) # leque entalhado, sempre virado para a frente
def gasto(alt=.22, forte=.45, esc=5., cor='#5a4632'): # madeira usada: pe encardido e manchas largas (multiplica a cor do veio)
    A = np.ones(3); B = srgb(cor) / srgb(cor).max() * .55
    def f(V): k = np.clip(1 - (V[:, 1] + .03 * ruido(V, 9)) / alt, 0, 1) ** 1.5 * forte + np.clip(fbm(V, esc, 2) * 1.3, 0, .30); k = np.clip(k, 0, .8)[:, None]; return A * (1 - k) + B * k
    return f
def cordao(m, mat, C, r=.0052, cor=None, n=6, fech=False): m.add(mat, tubo(C, r, n, fech, tampas=not fech), cor=cor, ang=80) # vivo de costura do estofado
def tachas(m, C, passo=.026, r=.0062, fora=(0, 0, 1), mat='latao', n=6): # fileira de tachinhas de latao ao longo da curva C, viradas para "fora"
    C = np.asarray(C, float); L = np.linalg.norm(np.diff(C, axis=0), axis=1).sum(); P_ = reamostra(C, max(2, int(L / passo) + 1)); F_ = norm(np.broadcast_to(np.asarray(fora, float), P_.shape)); ps = []
    for p, f in zip(P_, F_): a = V3(0, 1, 0) if abs(f[1]) < .8 else V3(1, 0, 0); u = norm(np.cross(a, f)); v = np.cross(f, u); ps.append(mv(torno([(r, 0), (r * .72, r * .52), (0, r * .74)], n, 'z', a0=.3, a1=.3 + 2 * pi), p, np.stack([u, v, f], 1)))
    m.add(mat, junta(*ps), ang=70, ao=.5)

# ---------- cadeira de jantar: pernas torneadas, espaldar entalhado e assento de couro com tachas ----------
def perna_t(h, r=.021, n=9): # perna torneada (de baixo para cima)
    k = h / .44; return torno([(0, 0), (r * .62, 0), (r * .82, .008 * k), (r * .86, .020 * k), (r * .60, .034 * k), (r * .72, .042 * k), (r * .66, .052 * k), (r * .78, .12 * k), (r * 1.02, .24 * k), (r * 1.10, .28 * k), (r * .80, .305 * k), (r * 1.18, .318 * k), (r * 1.18, .330 * k), (r * .80, .342 * k), (r * .98, .352 * k), (r * .98, .358 * k)], n)
def cadeira():
    m = Movel('cadeira', alc=.4); W = 'madeira'; g = gasto()
    for s in (-1, 1): # frente torneada com o cubo de encaixe; atras curva, do chao ate o alto do espaldar
        m.add(W, mv(perna_t(.44), (s * .185, 0, .185)), cor=g, ang=50); m.add(W, cx(.044, .086, .044, s * .185, .401, .185, .003, veio=1), cor=g)
        C = catmull([V3(s * .176, 0, -.262), V3(s * .178, .16, -.224), V3(s * .180, .40, -.200), V3(s * .180, .56, -.204), V3(s * .178, .78, -.236), V3(s * .174, .985, -.286)], 3); m.add(W, varrer(C, ret(.034, .036, .005, 1), (1, 0, 0), esc=np.stack([np.interp(np.linspace(0, 1, len(C)), [0, .4, 1], [.86, 1, .82])] * 2, 1)), cor=g, ang=50)
    # espaldar: travessa de cima arqueada com concha, travessa de baixo e tabua vazada no meio
    def cur(y): return np.interp(y, [.40, .56, .78, .985], [-.200, -.204, -.236, -.286])
    tp = [(-.196, .905), (-.150, .912), (-.080, .905), (.080, .905), (.150, .912), (.196, .905), (.200, .960), (.188, .986), (.150, .982), (.105, .996), (.060, 1.022), (0, 1.032), (-.060, 1.022), (-.105, .996), (-.150, .982), (-.188, .986), (-.200, .960)]
    q = extruda([tuple(x[:2]) for x in catmull([V3(a, b, 0) for a, b in tp], 2, True)], .022, .005); q[0][:, 2] += np.interp(q[0][:, 1], [.90, 1.03], [cur(.905), cur(.985) - .012]) + .010 * (q[0][:, 0] / .19) ** 2; m.add(W, q, cor=g, ang=50)
    m.add(W, mv(concha(.030, .009, 14, 4), (0, .955, cur(.955) + .012), rx(-.26) @ rz(0)), cor=g, ang=60); q = cx(.34, .034, .020, 0, .575, cur(.575), .004, veio=0); m.add(W, q, cor=g)
    vs = [(-.030, .592), (.030, .592), (.034, .63), (.052, .68), (.066, .735), (.052, .79), (.030, .83), (.034, .875), (.062, .912), (-.062, .912), (-.034, .875), (-.030, .83), (-.052, .79), (-.066, .735), (-.052, .68), (-.034, .63)]; vs = [tuple(x[:2]) for x in catmull([V3(a, b, 0) for a, b in vs], 2, True)]; gota = [(.012 * cos(t) * (1 + .5 * sin(t)), .748 + .040 * sin(t)) for t in np.linspace(0, 2 * pi, 12, endpoint=False)]
    f2 = [(x * .55, .652 + (y - .748) * .42) for x, y in gota]; q = extruda(vs, .011, .002, [gota[::-1], f2[::-1]], 1); q[0][:, 2] += np.interp(q[0][:, 1], [.59, .78, .92], [cur(.59), cur(.78), cur(.915)]); m.add(W, q, cor=g, ang=50)
    # saia do assento e travessas entre as pernas
    for z, w in ((.186, .33), (-.200, .32)): m.add(W, cx(w, .060, .020, 0, .412, z, .003, veio=0), cor=g)
    for s in (-1, 1): m.add(W, mv(caixa(.020, .060, .35, .003, veio=2), (s * .186, .412, -.008), ry(-s * .012)), cor=g); m.add(W, mv(torno([(.0085, 0), (.0125, .05), (.0150, .17), (.0125, .31), (.0085, .405)], 7, 'z'), (s * .183, .150, -.228)), cor=g)
    m.add(W, mv(torno([(.0080, -.175), (.0125, -.09), (.0170, 0), (.0125, .09), (.0080, .175)], 8, 'x'), (0, .150, -.010)), cor=g)
    # assento estofado: almofada baixa que afunda no meio
    def topo(u, v): x, z = (u - .5) * 2, (v - .5) * 2; a, b = .222 * (1 - .035 * (1 - v)), .212; e = max(abs(x), abs(z)); y = .444 + .042 * (1 - abs(x) ** 5) ** .5 * (1 - abs(z) ** 5) ** .5 - .010 * exp(-(x * x + z * z) / .22) + .0016 * sin(x * 9 + z * 4) * (1 - e) ; return V3(x * a, y, z * b - .004)
    m.add('couro', superf(topo, 13, 13, .44, .44, True), cor=sujo('#3a1e17', '#160c09', 9, .6), ang=80); m.add('tinta', cx(.440, .006, .420, 0, .4215, -.004, 1e-4, 0, corte=0), cor='#17120e'); C = [V3(x * .222, .4455, z * .212 - .004) for x, z in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    m.add('couro', junta(*[P(superf(lambda u, v, a=C[k], b=C[(k + 1) % 4]: (a + (b - a) * u) * V3(1, 0, 1) + V3(0, .4455 - .026 * v, 0), 2, 2, .44, .03)) for k in range(4)]), cor='#241210'); ba = np.array([[-.222, .434, -.10], [-.222, .434, .208], [.222, .434, .208], [.222, .434, -.10]])
    for k, f in enumerate(((-1, 0, 0), (0, 0, 1), (1, 0, 0))): tachas(m, ba[k:k + 2] * [1.002, 1, 1.002] + np.array(f) * .001, .046, .0060, f)
    return m

def pernaMesa(): # perna torneada de mesa, 0,70 m (o jogo estica ate a altura do tampo)
    m = Movel('pernaMesa', alc=.3); g = gasto(.18); m.add('madeira', torno([(0, 0), (.020, 0), (.026, .010), (.028, .028), (.022, .046), (.017, .054), (.024, .062), (.024, .072), (.018, .080), (.021, .11), (.030, .22), (.038, .34), (.041, .42), (.038, .47), (.028, .505), (.024, .515), (.036, .528), (.038, .540), (.030, .552), (.026, .560), (.034, .572), (.034, .580)], 12, liso=None), cor=g, ang=50); m.add('madeira', cx(.074, .122, .074, 0, .640, 0, .004, veio=1), cor=g); return m

def banco(): # banco de corredor: espaldar de ripas torneadas, bracos e almofada fina
    m = Movel('banco', alc=.45); W = 'madeira'; g = gasto(); w = 1.40
    for s in (-1, 1):
        m.add(W, mv(perna_t(.42, .024), (s * .64, 0, .165)), cor=g, ang=50); m.add(W, cx(.050, .080, .050, s * .64, .385, .165, .003, veio=1), cor=g); C = catmull([V3(s * .640, 0, -.225), V3(s * .640, .22, -.196), V3(s * .640, .44, -.186), V3(s * .640, .72, -.206), V3(s * .640, .965, -.246)], 4); m.add(W, varrer(C, ret(.042, .042, .005, 1), (1, 0, 0)), cor=g, ang=50); m.add(W, mv(torno([(0, 0), (.018, .002), (.026, .018), (.022, .036), (.010, .046), (0, .050)], 10), (s * .640, .963, -.246)), cor=g, ang=50)
        C = catmull([V3(s * .640, .660, -.200), V3(s * .646, .672, -.05), V3(s * .650, .662, .09), V3(s * .652, .640, .175), V3(s * .650, .606, .196)], 4); m.add(W, varrer(C, ret(.050, .024, .008, 1), (0, 1, 0)), cor=g, ang=60); m.add(W, mv(torno([(.012, 0), (.017, .03), (.012, .07), (.019, .11), (.014, .16), (.012, .19)], 8), (s * .640, .452, .150)), cor=g, ang=50)
    m.add(W, cx(w, .034, .425, 0, .436, -.004, .010, 2, veio=0), cor=g); [m.add(W, cx(1.24, .066, .020, 0, .388, z, .003, veio=0), cor=g) for z in (.165, -.180)]; [m.add(W, cx(.020, .066, .32, s * .64, .388, -.008, .003, veio=2), cor=g) for s in (-1, 1)]; m.add(W, mv(torno([(.010, -.60), (.016, -.3), (.020, 0), (.016, .3), (.010, .60)], 8, 'x'), (0, .16, .165)), cor=g)
    zc = lambda y: np.interp(y, [.44, .72, .965], [-.186, -.206, -.246]); [m.add(W, mv(cx(1.25, h, .022, 0, 0, 0, .005, veio=0), (0, y, zc(y)), rx(-.12)), cor=g) for y, h in ((.560, .040), (.905, .075))]
    tp = catmull([V3(-.60, .940, 0), V3(-.35, .952, 0), V3(-.12, .990, 0), V3(0, 1.004, 0), V3(.12, .990, 0), V3(.35, .952, 0), V3(.60, .940, 0)], 4)[:, :2]; q = extruda([*[tuple(x) for x in tp], (.60, .930), (-.60, .930)], .020, .004); q[0][:, 2] += zc(.95) + .002; m.add(W, q, cor=g, ang=50)
    for k in range(11): x = (k - 5) * .112; C = [V3(x, .575, zc(.575)), V3(x, .885, zc(.885))]; m.add(W, mv(torno([(.0075, 0), (.0110, .04), (.0085, .08), (.0140, .13), (.0160, .155), (.0140, .18), (.0085, .23), (.0110, .27), (.0075, .312)], 7), C[0], rx(-.128)), cor=g, ang=60)
    m.add('estofo', almofadao(1.18, .055, .36, .06, 26, 10, 5), cor=sujo('#3a2c26', '#17100c', 6, .6), ang=80); q = m.p[-1]['q']; m.p[-1]['q'] = mv(q, (0, .479, .012)); return m
def almofadao(w, h, d, r=.05, nu=22, nv=18, sem=1, vinco=.004, barriga=0.): # almofada de assento: caixa fofa com vincos saindo dos cantos e das costuras
    o = np.random.default_rng(sem).random(4) * 6; ps = []
    def pele(lado):
        def f(u, v):
            x, z = (u - .5) * 2, (v - .5) * 2; bx, bz = 1 - abs(x), 1 - abs(z); e = min(1, min(bx * w, bz * d) / 2 / r); cr = sqrt(max(0, 1 - (1 - e) ** 2)); y = h / 2 * (.42 + .58 * cr) + (h * .10 + barriga) * (1 - x ** 4) * (1 - z ** 4)
            canto = exp(-(bx * w / 2 / .10) ** 1.2) + exp(-(bz * d / 2 / .10) ** 1.2); y += vinco * canto * sin(26 * (x * w + z * d) + 9 * sin(5 * (x - z)) + o[0]) * min(1, e * 1.2) + vinco * .8 * sin(7 * x * w * 2 + o[1] + 5 * z) * sin(6 * z * d * 2 + o[2]) * (1 - canto * .5); cx_ = 1 - .035 * (1 - min(1, bz * d / 2 / r)) ** 2; cz_ = 1 - .035 * (1 - min(1, bx * w / 2 / r)) ** 2; return V3(x * w / 2 * cx_, lado * y, z * d / 2 * cz_)
        t = lambda n: (lambda s: (s - .12 * np.sin(2 * pi * s) / 1.0))(np.linspace(0, 1, n)); G = np.array([[f(u, v) for v in t(nv)] for u in t(nu)]); return grade(G, np.linspace(0, w, nu), np.linspace(0, d, nv), vira_=lado > 0)
    a, b = pele(1), pele(-1); ps += [a, b]; Va, Vb = a[0].reshape(nu, nv, 3), b[0].reshape(nu, nv, 3); borda = [(i, 0) for i in range(nu)] + [(nu - 1, j) for j in range(1, nv)] + [(i, nv - 1) for i in range(nu - 2, -1, -1)] + [(0, j) for j in range(nv - 2, 0, -1)]; A = np.array([Va[i, j] for i, j in borda]); B = np.array([Vb[i, j] for i, j in borda]); M_ = (A + B) / 2 + norm((A + B) / 2 * [1, 0, 1]) * h * .055; ps.append(vira(grade(np.stack([B, M_, A], 1), comp(np.concatenate([A, A[:1]])), [0, h * .4, h * .8], True, False))); q = junta(*ps); q = q if sinal(q) > 0 else vira(q); return q
def sinal(q): t = q[0][q[1]]; return float(np.einsum('ij,ij->i', t[:, 0], np.cross(t[:, 1], t[:, 2])).sum())


# ---------- estofados ----------
def no2(p, n): x0, y0, x1, y1 = FL.REG2[n]; U = np.clip(p[2], 0, 1); return p[0], p[1], np.stack([(x0 + 1 + U[..., 0] * (x1 - x0 - 2)) / 2048, 1 - (y1 - 1 - U[..., 1] * (y1 - y0 - 2)) / 1024], -1)
def no(p, n): return no2(p, n) if n in FL.REG2 else noAtlas(p, FL.REG[n]) # textura 0..1 -> desenho "n" de uma das duas folhas
def usado(forte=.5, esc=3.2, pe=.30, sem=0): # tecido velho (multiplica a cor): desbotado no alto, manchas, barra encardida
    B = np.array([.50, .40, .30])
    def f(V): V = np.asarray(V, float); k = np.clip(fbm(V, esc, sem) * 1.5 - .05, 0, .55) * forte + np.clip(1 - V[:, 1] / pe, 0, 1) * .40 + .10 * np.clip(ruido(V, 24, sem + 3), 0, 1); k = np.clip(k, 0, .8)[:, None]; return (1 - k) + B * k
    return f
def capitone(x, y, dx, dy): a, b = x / dx + y / dy, x / dx - y / dy; return (abs(sin(pi * a)) * abs(sin(pi * b))) ** .42 # losangos fofos com vinco; botao no encontro dos vincos
def botoes(W, y0, yt, dx, dy, marg=.05): return [(i * dx / 2, j * dy / 2) for i in range(-30, 31) for j in range(0, 60) if (i + j) % 2 == 0 and abs(i * dx / 2) < W / 2 - marg and y0 + .06 < j * dy / 2 < yt(i * dx / 2) - marg]
def encosto(m, W, y0, yt, zf, incl, esp_, dx, dy, nx, nf, mat='tecido', cor=None, amp=.026): # encosto de botoes: do assento, por cima, ate embaixo atras; devolve a secao lisa (para mantas)
    r = esp_ / 2; xs = np.linspace(-W / 2, W / 2, nx); xs = np.sign(xs) * (1 - (1 - np.abs(xs) / (W / 2)) ** 1.0) * W / 2; xs = np.sort(np.concatenate([xs, [s * (W / 2 - r * k) for s in (-1, 1) for k in (.12, .4)]]))
    zm = lambda y: zf - incl * (y - y0) - r
    def secao(x, rel=1., fora=0.):
        e = min(1., (W / 2 - abs(x)) / r); c = sqrt(max(0, 1 - (1 - e) ** 2)); T = yt(x) - r * (1 - c) * .7; yc = T - r * c; L = []
        for t in np.linspace(0, 1, nf): y = y0 + t * (yc - y0); q = capitone(x, y, dx, dy); d = min(1, e) * min(1, (yc + r * .4 - y) / .05); L.append((zm(y) + r * c + fora + rel * (amp * q * d - amp * .5 * d), y))
        for a in np.linspace(0, pi, 8)[1:-1]: L.append((zm(yc) + (r * c + fora) * cos(a), yc + (r * c + fora) * sin(a)))
        for y in np.linspace(yc, .14, 4): L.append((zm(max(y, y0)) - r * c - fora, y))
        return np.array(L)
    G = np.array([[V3(x, y, z) for z, y in secao(x)] for x in xs]); q = grade(G, xs, comp(G[len(xs) // 2])); q = q if sinal(q) > 0 else vira(q); m.add(mat, q, cor=cor, ang=60)
    bs = []
    for x, y in botoes(W, y0, yt, dx, dy): bs.append(mv(torno([(.0130, 0), (.0115, .0050), (.0060, .0085), (0, .0095)], 8, 'z'), (x, y, zm(y) + r - amp * .5 - .001), rx(-incl)))
    if bs: m.add(mat, junta(*bs), cor=cor, ang=70)
    return secao
def braco(m, s, xi, xo, zt, zf, yr, r, mat='tecido', cor=None, yb=.135): # braco enrolado, com a frente em voluta e vivo de costura
    cxr = (xi + xo) / 2 + .010; md = (xi + xo) / 2; ar = [radians(a) for a in np.linspace(208, -34, 11)]; per = [(xi, yb), (xi, .30), (xi, yr - r * .80)] + [(cxr + r * cos(a), yr + r * sin(a)) for a in ar] + [(xo - .012, yr - r * .95), (xo - .012, .30), (xo - .012, yb)]; per = np.array(per); C = np.array([(md, y) for _, y in per]); C[3:-3] = (cxr, yr); n = len(per)
    est = [(zt, 1), (zt + (zf - zt) * .35, 1), (zt + (zf - zt) * .7, 1), (zf - .020, 1), (zf - .007, .972), (zf, .90)]; G = np.array([[V3(*(c + (p - c) * k), z) for p, c in zip(per, C)] for z, k in est]); q = grade(G, [e[0] for e in est], comp(per)); q = q if (np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]]) * (q[0][q[1]].mean(1) - V3(cxr, .4, 0))).sum() > 0 else vira(q)
    F_ = G[-1]; H_ = np.array([[F_[k], (F_[k] + F_[n - 1 - k]) / 2 + V3(0, 0, .010 if k < 4 else .004), F_[n - 1 - k]] for k in range(n // 2)] + [[F_[n // 2]] * 3]); tp = certo(grade(H_, comp(F_[:n // 2 + 1]), [0, .06, .12])); T_ = np.array([[G[0][k], (G[0][k] + G[0][n - 1 - k]) / 2, G[0][n - 1 - k]] for k in range(n // 2)] + [[G[0][n // 2]] * 3]); tz = vira(certo(grade(T_, comp(G[0][:n // 2 + 1]), [0, .06, .12]))); co = tubo([V3(*(c + (p - c) * 1.012), zf - .008) for p, c in zip(per, C)], .0056, 5, tampas=False); bt = mv(torno([(.017, 0), (.015, .007), (.008, .012), (0, .013)], 10, 'z'), (cxr, yr, zf + .003))
    pr = [] # preguinhas que saem do botao
    for a in np.linspace(0, 2 * pi, 9)[:-1]: d = V3(cos(a), sin(a), 0); pr.append(tubo([V3(cxr, yr, zf + .0015) + d * .020, V3(cxr, yr, zf + .0035) + d * r * .5, V3(cxr, yr, zf - .002) + d * r * .86], [.0030, .0042, .0010], 4, tampas=False))
    for k, a in ((q, 60), (tp, 60), (tz, 40), (co, 80), (bt, 70), (junta(*pr), 80)): m.add(mat, k if s > 0 else esp(k), cor=cor, ang=a)
def pebola(x, z, h=.14, r=.030): return mv(torno([(0, 0), (r * .6, 0), (r * .86, h * .08), (r, h * .24), (r * .8, h * .43), (r * .6, h * .51), (r * .87, h * .61), (r * .93, h * .71), (r * .73, h * .82), (r, h * .90), (r, h)], 10), (x, 0, z))
def assento(m, w, h, d, x, y, z, mat='tecido', cor=None, sem=1, nu=20, nv=16, bar=-.004, Rt=None, vivo=True, r=.05, vinco=.004): # almofada de assento com vivo nas duas costuras
    q = almofadao(w, h, d, r, nu, nv, sem, vinco, bar); m.add(mat, mv(q, (x, y, z), Rt), cor=cor, ang=75)
    if vivo:
        for l in (-1, 1): C = []; [C.append(V3(sx * w / 2 * .985, l * h * .23, sz * d / 2 * .985)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; P_ = catmull([C[i] + (C[(i + 1) % 4] - C[i]) * k for i in range(4) for k in (.06, .5, .94)], 3, True); m.add(mat, mv(tubo(P_, .0048, 5, True, False), (x, y, z), Rt), cor=cor, ang=80)

def poltrona(): # poltrona de orelhas com encosto de botoes
    m = Movel('poltrona', alc=.45); T, c = 'tecido', usado(); yt = lambda x: 1.005 + .035 * cos(pi * min(1, abs(x) / .33)); encosto(m, .66, .50, yt, -.175, .17, .15, .165, .20, 31, 22, T, c)
    for s in (-1, 1):
        braco(m, s, .305, .455, -.392, .405, .575, .068, T, c); q = extruda([tuple(x[:2]) for x in catmull([V3(a, b, 0) for a, b in [(-.36, .56), (-.16, .585), (-.03, .625), (.005, .70), (-.03, .79), (-.050, .87), (-.075, .955), (-.15, 1.005), (-.27, 1.012), (-.385, .97), (-.405, .82), (-.385, .66)]], 2, True)], .078, .030, seg=3); m.add(T, mv(q, (s * .366, 0, 0), ry(-pi / 2 + s * .13)), cor=c, ang=70); m.add('madeira', pebola(s * .375, .345), cor=gasto(.12), ang=60)
        m.add('madeira', varrer([V3(s * .36, .15, -.33), V3(s * .365, .08, -.345), V3(s * .375, 0, -.385)], ret(.040, .040, .006, 1), (1, 0, 0), esc=np.array([1, .92, .72])), cor=gasto(.12), ang=60)
    m.add(T, cx(.66, .27, .62, 0, .275, .045, .028, 2), cor=c); assento(m, .592, .15, .60, 0, .520, .098, T, c, 3); m.add('madeira', cx(.62, .020, .020, 0, .140, .345, .006, veio=0), cor=gasto(.2)); return m
def croche(): # toalhinha de croche no encosto da poltrona
    m = Movel('croche', solo=False, ao=.3); yt = lambda x: 1.005 + .035 * cos(pi * min(1, abs(x) / .33)); q = Movel('x'); se = encosto(q, .66, .50, yt, -.175, .17, .15, .165, .20, 31, 22); G = []
    for i, x in enumerate(np.linspace(-.165, .165, 25)):
        L = se(x, .25, .0065); L = np.array([(z, y) for z, y in L if y > .60]); s = comp(L); k0 = np.argmax(L[:, 1]); a, b = s[k0] - .205 + .020 * abs(sin(i / 24 * pi * 6)), s[k0] + .10; t = a + (b - a) * np.linspace(0, 1, 12); G.append([V3(x, np.interp(u, s, L[:, 1]), np.interp(u, s, L[:, 0]) + .003 * sin(x * 60) * (1 - j / 11) ** 2) for j, u in enumerate(t)])
    G = np.array(G); q = grade(G, np.linspace(0, 1, 25), np.linspace(0, 1, 12)); q = q if (np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]])[:, 2]).sum() > 0 else vira(q); m.add('papel2', no(q, 'croche'), atlas=True, ang=80); return m
def sofa(): # sofa de tres lugares: encosto de botoes com corcova, bracos enrolados, almofadas soltas e manta de retalhos
    m = Movel('sofa', alc=.5); T, c = 'tecido', usado(.6, 2.4); yt = lambda x: .905 + .085 * (.5 + .5 * cos(pi * min(1, abs(x) / .86))) ** 1.2 + .012 * cos(pi * min(1, abs(abs(x) - .98) / .2)); se = encosto(m, 1.98, .50, yt, -.165, .17, .17, .22, .22, 73, 21, T, c, .028)
    for s in (-1, 1): braco(m, s, .915, 1.085, -.398, .405, .575, .075, T, c); [m.add('madeira', pebola(s * x, .335), cor=gasto(.12), ang=60) for x in ((.99, .34) if s > 0 else (.99, .34))]; m.add('madeira', varrer([V3(s * .97, .15, -.33), V3(s * .975, .08, -.345), V3(s * .985, 0, -.385)], ret(.042, .042, .006, 1), (1, 0, 0), esc=np.array([1, .92, .72])), cor=gasto(.12), ang=60)
    m.add(T, cx(1.87, .27, .66, 0, .275, .035, .028, 2, corte=.4), cor=c); m.add('madeira', cx(1.80, .030, .022, 0, .142, .362, .007, veio=0), cor=gasto(.2)); m.add('madeira', mv(concha(.052, .014, 16, 4), (0, .150, .370), rz(pi)), cor=gasto(.2), ang=60)
    for i in (-1, 0, 1): assento(m, .604, .15, .64, i * .609, .520, .092, T, c, 5 + i, 18, 14, bar=(-.004, .002, -.009)[i + 1])
    G = [] # manta por cima do encosto, no canto esquerdo
    for i, x in enumerate(np.linspace(-.80, -.24, 21)):
        L = se(x, .35, .013); L = np.array([(z, y) for z, y in L if y > .44]); s = comp(L); k0 = np.argmax(L[:, 1]); a, b = max(.05, s[k0] - .315 + .02 * sin(x * 9)), s[k0] + .34; t = a + (b - a) * np.linspace(0, 1, 18); G.append([V3(x + .012 * sin(u * 14 + x * 5), np.interp(u, s, L[:, 1]), np.interp(u, s, L[:, 0]) + (1 if u < s[k0] else -1) * .008 * (1 + sin(x * 38 + 2 * sin(u * 7)))) for u in t])
    G = np.array(G); q = grade(G, np.linspace(0, 1, 21), np.linspace(0, 1, 18)); q = q if (np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]])[:, 2] * (q[0][q[1]].mean(1)[:, 2] > -.24)).sum() > 0 else vira(q); m.add('papel2', no(q, 'retalho'), atlas=True, ang=80, cor=tons2('#d8d0c4', .1))
    fr = [tubo([p + V3(0, .004, 0), p + V3(.004 * sin(i * 2.1), -.014, .006), p + V3(.007 * sin(i * 1.3), -.032, .004)], [.0024, .0022, .0010], 3, tampas=False) for i, p in enumerate(reamostra(G[:, 0], 34))]; m.add('tinta', junta(*fr), cor='#a89878', ang=80) # franja
    # duas almofadas soltas: uma de retalhos, outra lisa e murcha
    q = almofadao(.40, .13, .40, .09, 14, 14, 21, .006); U = q[0][q[1]]; q = (q[0], q[1], np.stack([U[..., 0] / .40 + .5, U[..., 2] / .40 + .5], -1)); m.add('papel2', mv(no(q, 'retalho'), (.785, .775, -.060), ry(-.42) @ rx(1.16)), atlas=True, ang=80); m.add('estofo', mv(almofadao(.42, .13, .36, .09, 14, 13, 22, .008), (-.735, .760, -.020), ry(.30) @ rx(1.10) @ ry(.06)), cor=tons2('#4a3a24', .25), ang=80); return m

TODOS = {f.__name__: f for f in (cadeira, pernaMesa, banco, poltrona, croche, sofa)}
