# pecas_c.py — maquina de costura, maquina de escrever, barril, bau, caldeira e o cavalinho de balanco (a boneca fica em boneca.py)
from base import *
from pecas_a import almofada, girapar, lamina, tons
from pecas_b import sujo, tons2
from boneca import boneca
import folha as FL
at = lambda p, reg: noAtlas(p, FL.REG[reg])
def rebite(x, y, z, r=.006, eixo='z', n=8): return mv(torno([(r, 0), (r * .92, r * .35), (r * .55, r * .62), (0, r * .72)], n, eixo), (x, y, z))
def arco(cx_, cy, r, a0, a1, n): return [(cx_ + r * cos(a), cy + r * sin(a)) for a in np.linspace(a0, a1, n)]
def parafuso(x, y, z, r=.004, R0=0., eixo='z'): return junta(rebite(x, y, z, r, eixo, 10))
def ferro_velho(a, b, c, forte=.75): # ferro com ferrugem que escorre
    A, B, C_ = srgb(a), srgb(b), srgb(c)
    def f(V): k = np.clip(.5 + .8 * fbm(V * [1, .35, 1], 5, 2), 0, 1)[:, None]; e = np.clip((fbm(V * [1, .12, 1], 11, 8) - .12) * 4, 0, 1)[:, None] * forte; return (A * (1 - k) + B * k) * (1 - e) + C_ * e
    return f
def loft(C, W, H, n=20, exp_=3., ref=(0, 0, 1), tampa=True): # corpo com secao "quadrada arredondada" que muda ao longo da curva
    C = np.asarray(C, float); T = norm(np.gradient(C, axis=0)); A = norm(np.cross(np.broadcast_to(np.asarray(ref, float), C.shape), T)); B = np.cross(T, A); a = np.linspace(0, 2 * pi, n, endpoint=False); c, s = np.cos(a), np.sin(a); q = (np.abs(c) ** exp_ + np.abs(s) ** exp_) ** (-1 / exp_)
    G = C[:, None] + A[:, None] * (c * q)[None, :, None] * np.asarray(W, float)[:, None, None] + B[:, None] * (s * q)[None, :, None] * np.asarray(H, float)[:, None, None]; p = grade(G, comp(C), np.linspace(0, .2, n + 1), False, True, True); V, F = p[0], p[1]; m = len(C); k = np.arange(n); V = np.concatenate([V, C[:1], C[-1:]]); F = np.concatenate([F, np.stack([(k + 1) % n, k, np.full(n, m * n)], 1), np.stack([k + (m - 1) * n, (k + 1) % n + (m - 1) * n, np.full(n, m * n + 1)], 1)]); return V, F

# ---------- maquina de costura de manivela ----------
def maquina():
    m = Movel('maquina', alc=.16); r = R
    m.add('madeira', cx(.420, .030, .190, 0, .018, 0, .004, veio=0)); m.add('madeira', cornija([(.0, .0), (.010, .0), (.010, .008), (.006, .012), (.0, .014)], .420, .190)); m.add('madeira', cornija([(-.004, .032), (.003, .034), (.003, .039), (-.006, .043), (-.012, .043)], .420, .190))
    m.add('preto', cx(.392, .014, .160, 0, .050, 0, .006, 2, corte=0)); [m.add('dourado', cx(a, .0006, b, x, .0573, z, .0002, corte=0)) for a, b, x, z in ((.36, .0012, 0, .070), (.36, .0012, 0, -.070), (.0012, .14, -.180, 0), (.0012, .14, .180, 0), (.35, .0006, 0, .067), (.35, .0006, 0, -.067))]
    # corpo fundido: coluna, braco e cabeca numa pele so
    col = loft([[.120, y, 0] for y in (.054, .060, .072, .100, .150, .200, .235, .255)], [.052, .049, .043, .037, .034, .035, .037, .034], [.042, .040, .035, .030, .027, .028, .030, .026]); br = loft([[x, .246 + .006 * sin((x + .13) / .25 * pi), 0] for x in np.linspace(.128, -.140, 12)], np.linspace(.031, .0235, 12), np.linspace(.029, .0215, 12), 20, 2.6, ref=(0, 0, 1)); cab = loft([[-.138, y, 0] for y in (.166, .172, .200, .240, .268, .280)], [.019, .0215, .0225, .0235, .0235, .019], [.021, .0235, .0245, .0245, .0235, .018]); omb = bola(.124, .246, 0, .036, 18, 12, (1, .95, .86))
    V, F = esculpe([col, br, cab, omb], .0032, 7, 4600); UV = frente((V, F, None), -.204, .050, .204, .288); m.add('laca', at(UV, 'maquina'), atlas=True, ang=70)
    # chapa gravada da ponta, barra da agulha, pe calcador
    ov = [(.018 * cos(a) , .052 * np.sign(sin(a)) * abs(sin(a)) ** .8) for a in np.linspace(0, 2 * pi, 28, endpoint=False)]; ch = extruda(ov, .003, .0008); ch = mv(ch, (-.1610, .222, 0), ry(-pi / 2)); U = np.stack([ch[0][ch[1]][..., 2] / .040 + .5, (ch[0][ch[1]][..., 1] - .222) / .112 + .5], -1); m.add('laca', at((ch[0], ch[1], U), 'chapinha'), atlas=True)
    for y in (.262, .182): m.add('cromado', mv(rebite(0, 0, 0, .0032, 'x'), (-.1625, y, 0), np.diag([-1, 1, -1])))
    m.add('cromado', mv(torno([(.0036, 0), (.0036, .150)], 12), (-.146, .148, .004))); m.add('cromado', mv(torno([(.0056, 0), (.0062, .002), (.0062, .010), (.0050, .012)], 14), (-.146, .096, .004))); m.add('cromado', mv(torno([(.0010, 0), (.0011, .006), (.0013, .030)], 8), (-.146, .068, .004))); m.add('cromado', cx(.0055, .080, .0055, -.146, .128, -.012, .001)); m.add('cromado', mv(torno([(0, 0), (.006, .001), (.0065, .004), (.005, .006), (.0036, .007)], 12), (-.146, .298, .004)))
    for s in (-1, 1): m.add('cromado', varrer(catmull([(-.146, .090, -.011), (-.146, .074, -.006), (-.146 + s * .004, .0615, .004), (-.146 + s * .0045, .0610, .017), (-.146 + s * .005, .0635, .022)], 4), ret(.005, .0016), (1, 0, 0)))
    m.add('cromado', cx(.050, .0012, .034, -.146, .0576, .002, .0005, corte=0)); m.add('escuro', cx(.0016, .0004, .012, -.1435, .0584, -.004, .0001, corte=0)); m.add('escuro', cx(.0016, .0004, .012, -.1485, .0584, -.004, .0001, corte=0))
    # discos de tensao com mola, passa-fio, alavanca
    m.add('cromado', mv(torno([(.0, -.004), (.0095, -.003), (.0115, .0), (.0095, .0018), (.0050, .0020), (.0095, .0025), (.0115, .0045), (.0095, .0060), (.0035, .0065), (.0035, .016), (.0062, .017), (.0066, .023), (.004, .025), (0, .025)], 20, 'z'), (-.112, .228, .0225))); m.add('cromado', tubo([(-.112 + .0048 * cos(t), .228 + .0048 * sin(t), .0290 + .0010 * t / 2) for t in np.linspace(0, 6 * pi, 40)], .0006, 4)); m.add('cromado', tubo(catmull([(-.140, .275, .022), (-.140, .285, .034), (-.138, .270, .044), (-.139, .262, .040)], 4), .0014, 6)); m.add('cromado', varrer(catmull([(-.128, .205, .023), (-.120, .200, .032), (-.108, .186, .036)], 4), ret(.006, .002), (0, 1, 0)))
    # volante com raios e a manivela de cabo de madeira
    vx = .178; m.add('verniz', mv(tubo([(0, .250 + .054 * cos(t), .054 * sin(t)) for t in np.linspace(0, 2 * pi, 40, endpoint=False)], .0066, 8, fech=True), (vx, 0, 0)), cor='#0b0a09')
    for k in range(5): a = k * 2 * pi / 5; C = catmull([(0, .250 + .012 * cos(a), .012 * sin(a)), (0, .250 + .030 * cos(a + .22), .030 * sin(a + .22)), (0, .250 + .052 * cos(a + .10), .052 * sin(a + .10))], 5); m.add('verniz', mv(tubo(C, .0036, 6), (vx, 0, 0)), cor='#0b0a09')
    m.add('cromado', mv(torno([(.0, -.022), (.014, -.022), (.014, .010), (.0175, .012), (.0175, .020), (.012, .024), (.006, .025), (0, .025)], 20, 'x'), (vx, .250, 0))); m.add('cromado', varrer([(vx + .021, .250, 0), (vx + .021, .252, .030), (vx + .021, .254, .062)], ret(.012, .004), (1, 0, 0))); m.add('madeira', mv(torno([(0, 0), (.006, 0), (.0075, .006), (.0105, .022), (.0095, .038), (.0060, .048), (0, .051)], 14, 'x'), (vx + .023, .254, .062)))
    # enchedor de bobina e o carretel de linha vermelha, com o fio ate a agulha
    m.add('cromado', mv(torno([(0, 0), (.010, 0), (.011, .003), (.010, .006), (.004, .007), (.004, .020), (0, .020)], 16, 'x'), (.146, .292, .006))); m.add('cromado', varrer(catmull([(.140, .278, .006), (.143, .288, .006), (.147, .294, .006)], 3), ret(.008, .003), (0, 0, 1)))
    sx = .040; m.add('cromado', mv(torno([(.0016, 0), (.0016, .050), (0, .052)], 8), (sx, .274, 0))); m.add('clara', mv(torno([(0, 0), (.0135, 0), (.0140, .0025), (.0085, .006), (.0080, .034), (.0140, .0375), (.0135, .040), (0, .040)], 18), (sx, .278, 0))); fi = [(.0085, .005)] + [(.0118 + .0004 * (k % 2), .0062 + .0014 * k) for k in range(20)] + [(.0085, .0345)]; m.add('tinta', mv(torno(fi, 20), (sx, .278, 0)), cor='#7a0d10')
    fio = [np.array([sx - .011, .298, .003]), np.array([-.030, .286, .010]), np.array([-.092, .279, .012]), np.array([-.106, .240, .034]), np.array([-.112, .219, .030]), np.array([-.1385, .268, .041]), np.array([-.1455, .200, .026]), np.array([-.146, .098, .0095]), np.array([-.146, .074, .0060])]; m.add('tinta', junta(*[tubo(np.linspace(fio[i], fio[i + 1], 4) - [[0, .004 * k, 0] for k in (0, 1, 1, 0)] if i == 0 else [fio[i], fio[i + 1]], .00055, 4, tampas=False) for i in range(len(fio) - 1)]), cor='#8a1014')
    # a costura parada no meio: pano que escorre da mesinha para a frente
    cam = reamostra(catmull([(0, .0596, -.055), (0, .0596, 0), (0, .0596, .066), (0, .0575, .084), (0, .0500, .102), (0, .0400, .1125), (0, .0220, .1165), (0, .0075, .1240), (0, .0040, .1440), (0, .0036, .1850)], 8), 60); nc = norm(np.stack([np.zeros(60), np.gradient(cam[:, 2]), -np.gradient(cam[:, 1])], 1))
    def pano(u, v): # u: largura, v: de tras para a frente, sempre por fora da mesinha
        k = v * 59; i_ = min(58, int(k)); f = k - i_; p = cam[i_] * (1 - f) + cam[i_ + 1] * f; n = nc[i_] * (1 - f) + nc[i_ + 1] * f; ab = min(1, max(0, v - .22) * 3); on = ab * (.0042 * (1 + sin(u * 13 + v * 3)) + .0035 * v * (1 + sin(u * 21 + 1 - v * 4))) + .0060 * exp(-((v - .40) / .05) ** 2) * (1 + sin(u * 8 + 1)) * ab; return [-.146 + (u - .5) * (.115 + .06 * v) + .012 * sin(v * 5 + u) * ab, p[1] + n[1] * on, p[2] + n[2] * on + .012 * v * sin(u * 5 + 2) * max(0, v - .7) * 3]
    q = superf(pano, 26, 44, .13, .30); m.add('vestido', certo(q, 1), cor=sujo('#a89f8e', '#5e4430', 14, .5), ang=180); m.add('tinta', junta(*[mv(caixa(.0009, .0006, .0040, .0002, corte=0), (-.146 + .0002 * sin(k), .0606, .012 + k * .0062)) for k in range(10)]), cor='#8a1014')
    return m

# ---------- maquina de escrever do Artur ----------
def datilo():
    m = Movel('datilo', alc=.14)
    [m.add('escuro', mv(torno([(0, 0), (.011, 0), (.012, .003), (.009, .012), (0, .012)], 12), (sx * .135, 0, sz * .115))) for sx in (-1, 1) for sz in (-1, 1)]
    # carcaca: perfil de lado (z, y) cortado em tres fatias, com a boca das hastes no meio
    per = [(.152, .012), (.158, .020), (.156, .032), (.148, .038), (.060, .062), (.044, .078), (.036, .112), (.026, .128), (.012, .134), (-.108, .134), (-.128, .126), (-.138, .110), (-.140, .020), (-.134, .012)]; per2 = [(.150, .012), (.153, .020), (.150, .028), (.036, .040), (.030, .060), (.018, .070), (-.100, .070), (-.118, .060), (-.120, .012)]
    lado = extruda([(-z, y) for z, y in per], .030, .006, seg=3)
    for s in (-1, 1): m.add('preto', mv(lado, (s * .143, 0, 0), ry(pi / 2)))
    m.add('preto', mv(extruda([(-z, y) for z, y in per2], .262, .002), (0, 0, 0), ry(pi / 2))); m.add('preto', cx(.262, .062, .012, 0, .098, -.114, .004)); m.add('preto', cx(.262, .020, .014, 0, .122, .020, .005, 2))
    [m.add('dourado', mv(tubo([(-.128, y, 0), (.128, y, 0)], .0007, 4), (0, 0, z))) for y, z in ((.1335, .0205), (.1310, .0272))]; m.add('dourado', mv(extruda([(.030 * cos(a), .0075 * sin(a)) for a in np.linspace(0, 2 * pi, 26, endpoint=False)], .0014, .0004), (0, .1215, .0282)))
    # hastes dos tipos em leque
    for k in range(29): a = (k - 14) / 14 * 1.22; d = V3(sin(a), 0, -cos(a)); p0 = V3(0, .074, -.086) + V3(sin(a) * .088, .0, .0 + cos(a) * .084); p1 = V3(0, .100, -.070) + V3(sin(a) * .016, 0, cos(a) * .012); m.add('metal', varrer([p0, (p0 + p1) / 2 + V3(0, -.003, 0), p1], ret(.0010, .0044), (0, 1, 0)))
    m.add('metal', tubo([(.092 * sin(a), .0785, -.086 + .088 * cos(a)) for a in np.linspace(-1.30, 1.30, 24)], .0042, 7)); m.add('escuro', cx(.20, .002, .10, 0, .0712, -.050, .0005, corte=0))
    # teclado: 4 fileiras, aro cromado, letra e haste
    for f in range(4):
        y, z = .050 + .0150 * f, .128 - .0245 * f
        for c in range(11):
            x = (c - 5) * .0225 + (.004, -.002, .003, -.004)[f]; dy = -.006 if (f, c) in ((1, 3), (2, 7)) else 0; q = mv(torno([(.0065, -.0035), (.0088, -.0030), (.0094, -.0010), (.0090, .0010), (.0080, .0014)], 14), (x, y + dy, z), rx(.16)); m.add('cromado', q); x0, y0, x1, y1 = FL.REG['teclas']; cw, ch = 64, 64; reg = (x0 + c * cw, y0 + (3 - f) * ch, x0 + c * cw + cw, y0 + (3 - f) * ch + ch); d = disco(.0081, 14); m.add('laca', mv(noAtlas(d, reg), (x, y + dy + .0009, z), rx(-pi / 2 + .16)), atlas=True); m.add('escuro', varrer([(x, y + dy - .004, z), (x, y + dy - .016, z - .003), (x * .98, .034 + .006 * f, z - .030)], ret(.0016, .0045), (0, 0, 1) if False else (1, 0, 0)))
    m.add('escuro', cx(.150, .007, .012, 0, .0425, .1475, .003, 2, corte=0)); [m.add('escuro', cx(.004, .012, .004, s * .060, .034, .143, .001, corte=0)) for s in (-1, 1)]
    # fitas: dois carreteis e a fita vermelha e preta ate o meio
    for s in (-1, 1): m.add('cromado', mv(torno([(0, 0), (.024, 0), (.025, .0012), (.024, .0024), (.008, .0030), (.008, .0100), (.024, .0104), (.025, .0116), (.024, .0128), (.007, .0134), (.005, .0180), (0, .0185)], 22), (s * .098, .1345, -.030))); m.add('escuro', mv(torno([(.019, .003), (.019, .0100)], 20), (s * .098, .1345, -.030)))
    for h, c in ((.0025, '#0c0b0b'), (-.0025, '#5a0c0e')): C = catmull([(-.098, .1410 + h, -.011), (-.060, .1470 + h, -.034), (-.020, .1520 + h, -.0515), (.020, .1520 + h, -.0515), (.060, .1470 + h, -.034), (.098, .1410 + h, -.011)], 5); m.add('folha', superf(lambda u, v, C=C, h=h: C[int(round(u * 25))] + V3(0, (v - .5) * .005, 0), 26, 2), cor=c)
    # carro: trilho, rolo de borracha, botoes, alavanca, regua e os roletes que seguram o papel
    m.add('preto', cx(.312, .016, .030, 0, .1440, -.098, .004)); m.add('cromado', cx(.316, .004, .006, 0, .1545, -.086, .001)); ry0, rz0 = .1620, -.0790; m.add('escuro', mv(torno([(0, -.142), (.0170, -.142), (.0175, -.140), (.0175, .140), (.0170, .142), (0, .142)], 26, 'x'), (0, ry0, rz0)))
    for s in (-1, 1): m.add('preto', mv(extruda([(-.020, -.022), (.026, -.022), (.030, -.004), (.022, .018), (.004, .026), (-.012, .022), (-.022, .004)], .008, .002), (s * .149, ry0, rz0), ry(pi / 2))); n = 18; G = [(.0145 * (1 + .05 * (k % 2)) * cos(k * pi / n), .0145 * (1 + .05 * (k % 2)) * sin(k * pi / n)) for k in range(2 * n)]; m.add('escuro', mv(extruda(G, .016, .002), (s * .168, ry0, rz0), ry(pi / 2))); m.add('cromado', mv(torno([(0, -.001), (.006, -.001), (.006, .001), (0, .002)], 12, 'x'), (s * .1765, ry0, rz0), np.diag([s, 1, s]).astype(float)))
    m.add('cromado', varrer(catmull([(-.158, .176, -.082), (-.166, .182, -.062), (-.176, .184, -.030), (-.182, .180, -.004)], 5), ret(.010, .003), (0, 1, 0))); m.add('cromado', tubo([(-.128, ry0 + .0195, rz0 + .0125), (.128, ry0 + .0195, rz0 + .0125)], .0014, 7)); [m.add('escuro', mv(torno([(.0014, -.006), (.0044, -.006), (.0044, .006), (.0014, .006)], 12, 'x'), (x, ry0 + .0205, rz0 + .0140))) for x in (-.066, .066)]
    m.add('cromado', cx(.250, .012, .001, 0, ry0 - .004, rz0 + .0205, .0003, corte=0))
    # papel com o recado
    def papel(u, v): t = v; a = -.35 + 1.55 * min(1, t / .16); return [(u - .5) * .210, ry0 + .0183 * sin(a) if t < .16 else ry0 + .0183 * sin(1.2) + (t - .16) / .84 * .122, rz0 + .0183 * cos(a) if t < .16 else rz0 + .0183 * cos(1.2) - ((t - .16) / .84) * .010 - ((t - .16) / .84) ** 2 * .034 + .004 * sin(u * pi) * (t - .16)]
    q = superf(papel, 9, 26, 1, 1); q = certo(q); m.add('papel', at(q, 'datilo'), cor='#aea99f', atlas=True, ang=180); m.add('papel', at((vira(q)[0] - [0, 0, .0004], vira(q)[1], vira(q)[2] * 0 + [.02, .02]), 'datilo'), atlas=True, ang=180)
    return m

# ---------- barril ----------
def barril():
    m = Movel('barril', alc=.3); n = 18; r = R; T = 'velha'
    def raio(y): return .252 + .050 * (1 - ((y - .42) / .42) ** 2)
    ys = np.array([0, .012, .06, .14, .24, .33, .42, .51, .60, .70, .78, .828, .84])
    for k in range(n): # aduelas, cada uma com a quina gasta
        a0, da = 2 * pi * k / n, 2 * pi / n; fo = r.normal(0, .0012); lt = 1 + r.normal(0, .10); g = .0055; X = [(-.5, -.010), (-.5 + g / (da * .28), -.0008), (-.24, .0004), (0, .0008), (.24, .0004), (.5 - g / (da * .28), -.0008), (.5, -.010)]; G = np.array([[((lambda rr, a: [rr * cos(a), y + (0 if 0 < j < len(ys) - 1 else r.normal(0, .001) * 0), -rr * sin(a)])(raio(y) + fo + d - (.004 if j in (0, len(ys) - 1) else 0), a0 + da * u)) for j, y in enumerate(ys)] for u, d in X]); q = grade(G, np.linspace(0, .09, 7) + r.random() * .5, ys + r.random() * 2); m.add(T, (q[0], q[1], q[2][:, :, ::-1]), cor=tons2('#' + ''.join('%02x' % int(np.clip(v * lt, 0, 255)) for v in (98, 78, 58)), .28, 7), ang=40)
    for y, h in ((.060, .034), (.215, .030), (.625, .030), (.780, .034)): # arcos de ferro com emenda e rebites
        rr = raio(y); m.add('fundido', torno([(raio(y - h / 2) + .001, y - h / 2), (raio(y - h / 2) + .0045, y - h / 2 + .001), (raio(y + h / 2) + .0045, y + h / 2 - .001), (raio(y + h / 2) + .001, y + h / 2)], 40), cor=ferro_velho('#4a423c', '#4c2612', '#8a4a22'), ang=30); a = r.random() * 6; [m.add('fundido', mv(rebite(0, 0, 0, .006, 'x', 7), (cos(a + d) * (rr + .0042), y, -sin(a + d) * (rr + .0042)), ry(a + d)), cor='#3a302a') for d in (0, .07)]
    for lado in (1, -1): # tampo de tabuas, rebaixado
        y = .815 if lado > 0 else .025; R1 = raio(y) - .012
        for k in range(6): x0, x1 = -R1 + 2 * R1 * k / 6 + .0012, -R1 + 2 * R1 * (k + 1) / 6 - .0012; X = np.linspace(x0, x1, 5); c = [(x, -sqrt(max(1e-6, R1 ** 2 - x * x))) for x in X] + [(x, sqrt(max(1e-6, R1 ** 2 - x * x))) for x in X[::-1]]; m.add(T, mv(extruda(c, .016, .0022), (0, y, 0), rx(-pi / 2)), cor=tons2('#64503c', .25, 6), veio=1)
        z = 1 if lado > 0 else -1; b = [(raio(.834) - .0035, .8375), (raio(.834) - .016, .8375), (raio(.834) - .020, .812)] if lado > 0 else [(raio(.006) - .0035, .0025), (raio(.006) - .016, .0025), (raio(.006) - .020, .028)]; q = torno(b, 54); m.add(T, q if lado < 0 else q, cor='#4e3c2c')
    m.add('velha', mv(torno([(.024, -.006), (.024, 0), (.021, .010), (0, .012)], 14, 'x'), (raio(.42) + .001, .42, 0)), cor='#3a2c20'); return m

# ---------- bau de viagem ----------
def bau():
    m = Movel('bau', alc=.3); W, D = .90, .50; r = R; cour = tons2('#4c3a2a', .30, 6)
    m.add('couro', cx(W - .02, .330, D - .02, 0, .205, 0, .006, 2, corte=.11), cor=cour)
    # tampa levemente abaulada
    def tampa(u, v): x = (u - .5) * (W - .012); t = (v - .5) * 2; z = t * (D - .012) / 2; return [x, .5385 + .014 * (1 - t * t) - .010 * max(0, abs(t) - .93) / .07 - .006 * max(0, abs(u - .5) * 2 - .97) / .03, z]
    m.add('couro', certo(superf(tampa, 15, 13, W, D), 1), cor=cour); m.add('couro', cx(W - .012, .135, D - .012, 0, .463, 0, .006, 2, corte=.11), cor=cour)
    for x in (-.30, -.10, .10, .30): # ripas de madeira por cima, na frente e atras
        C = [(x, .3850, D / 2 + .004), (x, .5300, D / 2 + .004), (x, .5440, D / 2 - .012), (x, .5575, .12), (x, .5620, 0), (x, .5575, -.12), (x, .5440, -D / 2 + .012), (x, .5300, -D / 2 - .004), (x, .3850, -D / 2 - .004)]; m.add('clara', varrer(cantos(C, .010, 3) if False else C, ret(.052, .014, .003, 1), (1, 0, 0)))
        for s in (-1, 1): m.add('clara', cx(.052, .318, .014, x, .206, s * (D / 2 + .004), .003, veio=1)); [m.add('latao', mv(rebite(0, 0, 0, .0065), (x + dx, y, s * (D / 2 + .0112)), ry(0 if s > 0 else pi))) for y in (.075, .205, .335, .415, .510) for dx in (0,)]
        [m.add('latao', mv(rebite(0, 0, 0, .0065, 'y'), (x, y, z))) for z, y in ((-.16, .5615), (0, .5690), (.16, .5615))]
    # cantoneiras de latao em todas as quinas e biqueiras com rebites
    for y0, y1 in ((.040, .368), (.388, .532)):
        for sx in (-1, 1):
            for sz in (-1, 1): c = V3(sx * (W / 2 - .009), (y0 + y1) / 2, sz * (D / 2 - .009)); m.add('latao', cx(.028, y1 - y0, .0022, c[0] - sx * .0130, c[1], c[2] + sz * .0010, .0006)); m.add('latao', cx(.0022, y1 - y0, .028, c[0] + sx * .0010, c[1], c[2] - sz * .0130, .0006))
    for y, h in ((.046, .020), (.362, .016), (.394, .016)): m.add('latao', cornija([(.0, y - h / 2), (.0035, y - h / 2 + .001), (.0035, y + h / 2 - .001), (.0, y + h / 2)], W - .018, D - .018)); m.add('latao', cx(W - .02, h, .003, 0, y, -D / 2 + .008, .001))
    for sx in (-1, 1):
        for sz in (-1, 1):
            for y, sy in ((.040, 1), (.540, -1)): # biqueiras rentes nas quinas, com rebites
                b = .058; c = V3(sx * (W / 2 - .0055 - b / 2), y + sy * b / 2 - sy * .004, sz * (D / 2 - .0055 - b / 2)); m.add('latao', cx(b, b, b, *c, .010, 2, corte=0)); [m.add('latao', mv(rebite(0, 0, 0, .0042, 'z', 7), (c[0] + dx * .017, c[1] + dy * .017, c[2] + sz * b / 2), ry(0 if sz > 0 else pi))) for dx, dy in ((-1, 1), (1, -1))]; m.add('latao', mv(rebite(0, 0, 0, .0042, 'x', 7), (c[0] + sx * b / 2, c[1], c[2]), ry(0 if sx > 0 else pi)))
    # fechadura, trincos, correias com fivela, alcas dos lados
    esc = [(-.034, .030), (.034, .030), (.038, .010), (.030, -.030), (.0, -.044), (-.030, -.030), (-.038, .010)]; m.add('latao', mv(extruda(esc, .006, .0018, seg=2), (0, .350, D / 2 + .004))); m.add('latao', mv(extruda([(-.016, .050), (.016, .050), (.018, .0), (.010, -.018), (-.010, -.018), (-.018, .0)], .008, .002), (0, .396, D / 2 + .008))); m.add('latao', mv(torno([(.0, .0), (.0115, 0), (.0115, .004), (.0080, .0055), (0, .0055)], 16, 'z'), (0, .338, D / 2 + .007))); m.add('escuro', cx(.0030, .010, .001, 0, .336, D / 2 + .0128, .0003, corte=0)); m.add('escuro', mv(torno([(0, 0), (.0028, 0), (.0028, .001), (0, .001)], 10, 'z'), (0, .3405, D / 2 + .0122)))
    for x in (-.20, .20):
        C = [(x, .060, D / 2 + .006), (x, .300, D / 2 + .007), (x, .390, D / 2 + .010), (x, .520, D / 2 + .008), (x, .5520, D / 2 - .016), (x, .5680, .12), (x, .5725, 0), (x, .5680, -.12), (x, .5520, -D / 2 + .016), (x, .520, -D / 2 - .008), (x, .060, -D / 2 - .006)]; m.add('couro', varrer(C, ret(.034, .005, .0015, 1), (1, 0, 0)), cor='#33241a'); q = [(x + sx * .024, .276 + sy * .021, D / 2 + .0145) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; m.add('latao', tubo([p for a, b in zip(q, q[1:] + q[:1]) for p in (np.array(a), (np.array(a) + np.array(b)) / 2)], .0030, 6, fech=True)); m.add('latao', tubo([(x, .256, D / 2 + .0150), (x, .299, D / 2 + .0165)], .0018, 5)); m.add('couro', cx(.030, .090, .004, x, .235, D / 2 + .0125, .001, corte=0), cor='#33241a'); m.add('couro', cx(.044, .012, .008, x, .222, D / 2 + .0125, .002, corte=0), cor='#281a10'); [m.add('escuro', mv(torno([(0, 0), (.0020, 0), (0, .0004)], 6, 'z'), (x, .205 + k * .016, D / 2 + .0147))) for k in range(5)]
    for s in (-1, 1):
        C = catmull([(s * (W / 2 + .006), .262, -.075), (s * (W / 2 + .020), .250, -.050), (s * (W / 2 + .026), .243, 0), (s * (W / 2 + .020), .250, .050), (s * (W / 2 + .006), .262, .075)], 5); m.add('couro', varrer(C, ret(.026, .008, .002, 1), (0, 1, 0)), cor='#33241a')
        for z in (-.075, .075): m.add('latao', cx(.006, .042, .034, s * (W / 2 - .002), .262, z, .002)); m.add('latao', mv(tubo([(0, .262 + .015 * cos(t), z + .015 * sin(t)) for t in np.linspace(0, 2 * pi, 16, endpoint=False)], .0028, 6, fech=True), (s * (W / 2 + .006), 0, 0)))
    # nome pintado, adesivo de viagem, pes
    m.add('latao', cx(.146, .074, .004, 0, .145, D / 2 - .0090, .0015, corte=0)); q = superf(lambda u, v: [-.071 + .142 * u, .110 + .070 * v, D / 2 - .0066], 2, 2); m.add('laca', at(certo(q), 'bau'), atlas=True); q = mv(superf(lambda u, v: [(u - .5) * .100, (v - .5) * .100, 0], 2, 2), (-.252 + .0, .470, D / 2 - .0054), rz(.12)); m.add('papel', at(certo(q), 'caixa6'), atlas=True); q = mv(superf(lambda u, v: [(u - .5) * .095, (v - .5) * .095, 0], 2, 2), (.250, .150, D / 2 - .0092), rz(-.2)); m.add('papel', at(certo(q), 'caixa7'), atlas=True)
    [m.add('madeira', cx(.06, .034, .06, sx * .39, .017, sz * .20, .004)) for sx in (-1, 1) for sz in (-1, 1)]
    return m

# ---------- caldeira do porao ----------
def caldeira():
    m = Movel('caldeira', alc=.4); r = R
    fer = ferro_velho
    F0 = fer('#3e3733', '#3c1d0e', '#84451c'); Fp = fer('#4a423c', '#40210f', '#7c4420')
    m.add('tijolos', cx(1.02, .10, 1.00, 0, .05, 0, .006, 1, corte=.2), cor='#6a4030'); m.add('fundido', torno([(0, .10), (.455, .10), (.460, .106), (.460, .150), (.440, .160), (.440, .585), (.446, .592), (.446, .628), (.420, .640), (.405, .650)], 44), cor=F0, ang=35)
    ys = [.650, .80, .95, 1.10, 1.25, 1.40, 1.52]; m.add('fundido', torno([(.402, y) for y in ys] + [(.402, 1.530), (.412, 1.536), (.412, 1.566), (.400, 1.572), (.380, 1.610), (.335, 1.660), (.260, 1.705), (.170, 1.735), (.120, 1.742)], 44), cor=F0, ang=40)
    for y, rr, n in ((.668, .402, 30), (1.505, .402, 30), (.610, .446, 32), (1.550, .412, 30)): # cintas com rebites
        if rr == .402: m.add('fundido', torno([(rr, y - .024), (rr + .006, y - .022), (rr + .006, y + .022), (rr, y + .024)], 44), cor=F0); rr += .006
        for k in range(n): a = 2 * pi * k / n; m.add('fundido', mv(rebite(0, 0, 0, .0095, 'x', 6), (cos(a) * rr, y, -sin(a) * rr), ry(a)), cor='#33251e')
    a = pi / 2 + 1.1; X = lambda q, R1: mv(q, (0, 0, 0), ry(a)); m.add('fundido', mv(cx(.050, .80, .008, 0, 1.09, .404, .002), R=ry(1.25)), cor=F0); [m.add('fundido', mv(rebite(dx, .73 + .0655 * k, .408, .008, 'z', 6), R=ry(1.25)), cor='#33251e') for k in range(12) for dx in (-.013, .013)]
    # porta da fornalha em arco, com grade: a brasa aparece pelas frestas
    zf = .432; bo = [(-.165, .215), (.165, .215), (.165, .420), *arco(0, .420, .165, 0, pi, 15)[1:-1], (-.165, .420)]; m.add('fundido', mv(extruda(bo, .060, .006), (0, 0, zf)), cor=F0); po = [(-.135, .245), (.135, .245), (.135, .420), *arco(0, .420, .135, 0, pi, 15)[1:-1], (-.135, .420)]; fr = []
    for k in range(5): x = -.084 + .042 * k; h = .452 if k in (0, 4) else .478; fr.append([(x - .0105, .330), *arco(x, h - .010, .0105, pi, 0, 5), (x + .0105, .330)])
    m.add('fundido', mv(extruda(po, .022, .004, fr), (0, 0, zf + .044)), cor=fer('#332c29', '#2c160c', '#6a3818')); m.add('brasa', mv(superf(lambda u, v: [-.110 + .22 * u, .320 + .17 * v, 0], 6, 5), (0, 0, zf + .0335)), cor=lambda V: np.stack([.55 + .45 * np.clip(fbm(V, 26, 4) * 1.6 + .4, 0, 1)] * 3, 1) * np.array([1., .62, .35]), ao=0); m.add('fundido', mv(torno([(.0, .0), (.030, 0), (.034, .004), (.030, .009), (0, .012)], 20, 'z'), (0, .284, zf + .055)), cor=F0)
    for y in (.280, .420): m.add('fundido', mv(torno([(0, -.022), (.011, -.022), (.011, .022), (0, .022)], 12), (-.152, y, zf + .046)), cor='#2e2420'); m.add('fundido', cx(.085, .022, .008, -.105, y, zf + .058, .002), cor='#2e2420')
    m.add('metal', varrer(catmull([(.100, .352, zf + .060), (.130, .352, zf + .078), (.162, .352, zf + .076), (.178, .352, zf + .060)], 4), ret(.018, .008, .002, 1), (0, 1, 0))); m.add('metal', mv(torno([(0, 0), (.009, 0), (.011, .004), (.011, .060), (.007, .066), (0, .066)], 12, 'z'), (.128, .352, zf + .070)))
    m.add('fundido', cx(.300, .070, .050, 0, .160, zf - .008, .004), cor=F0); [m.add('escuro', cx(.040, .034, .004, x, .160, zf + .0165, .001, corte=0)) for x in (-.105, -.0525, 0, .0525, .105)]
    # chapa do fabricante, manometro com vidro, nivel de agua
    m.add('latao', mv(extruda([(.088 * cos(t) , .040 * np.sign(sin(t)) * abs(sin(t)) ** .7) for t in np.linspace(0, 2 * pi, 32, endpoint=False)], .006, .0016), (0, .800, .403))); q = mv(superf(lambda u, v: [(u - .5) * .130, (v - .5) * .046, 0], 2, 2), (0, .800, .4068)); m.add('laca', at(certo(q), 'caixa5'), atlas=True, ao=.4)
    gx, gy, gz = 0., 1.20, .430; m.add('latao', mv(torno([(0, -.014), (.066, -.014), (.072, -.008), (.072, .014), (.066, .020), (.061, .018), (.061, .006), (0, .006)], 32, 'z'), (gx, gy, gz + .012))); m.add('laca', at(mv(disco(.0612, 30), (gx, gy, gz + .0192)), 'manometro'), atlas=True, ao=.25); m.pontos['ponteiro'] = (gx, gy, gz + .0215); m.add('escuro', mv(extruda([(-.0022, -.014), (.0022, -.014), (.0016, .030), (.0, .048), (-.0016, .030)], .0010), (gx, gy, gz + .0215)), g='ponteiro'); m.add('latao', mv(torno([(0, 0), (.005, 0), (.004, .002), (0, .003)], 12, 'z'), (gx, gy, gz + .0215)), g='ponteiro'); m.add('vidro', mv(disco(.061, 24), (gx, gy, gz + .0290))); m.add('latao', tubo(catmull([(gx, gy - .070, gz + .010), (gx, gy - .110, gz + .006), (gx, gy - .125, gz - .010), (gx, gy - .125, gz - .040)], 4), .010, 10)); m.add('latao', mv(torno([(.010, 0), (.017, 0), (.017, .016), (.010, .016)], 6), (gx, gy - .092, gz + .009)))
    for y in (.98, 1.36): m.add('latao', mv(torno([(.0, 0), (.013, 0), (.013, .046), (0, .046)], 12, 'z'), (.205, y, .345), ry(.55))); m.add('latao', mv(torno([(0, -.020), (.016, -.020), (.016, .020), (0, .020)], 12), (.232, y, .390)))
    m.add('vidro', mv(torno([(.008, .99), (.008, 1.35)], 12), (.232, 0, .390))); m.add('tinta', mv(torno([(0, .99), (.0066, .99), (.0066, 1.12), (0, 1.12)], 10), (.232, 0, .390)), cor='#4a3a2a'); [m.add('latao', mv(torno([(.0022, .985), (.0022, 1.355)], 6), (.232 + d, 0, .404))) for d in (-.012, .012)]
    # canos: chamine, subida de agua com registro vermelho, retorno com cotovelos e flanges
    def flange(p, r1, eixo='y', n=8): m.add('fundido', mv(torno([(r1 * .6, -.008), (r1 * 1.55, -.008), (r1 * 1.55, .008), (r1 * .6, .008)], 22, eixo), p), cor=Fp); [m.add('metal', mv(torno([(0, .0), (.006, 0), (.006, .007), (0, .007)], 6, eixo), np.array(p) + (V3(cos(t) * r1 * 1.30, .007, sin(t) * r1 * 1.30) if eixo == 'y' else V3(.007, cos(t) * r1 * 1.30, sin(t) * r1 * 1.30)))) for t in np.linspace(0, 2 * pi, n, endpoint=False)]
    TOP = 2.50; m.add('fundido', mv(torno([(.120, 1.735), (.125, 1.742), (.125, 1.775), (.108, 1.780), (.105, 1.80), (.105, TOP)], 24), (0, 0, -.05)), cor=Fp, ang=40); [m.add('fundido', mv(torno([(.105, y - .012), (.112, y - .010), (.112, y + .010), (.105, y + .012)], 24), (0, 0, -.05)), cor=Fp) for y in (1.98, 2.32)]
    def cano(pts, rr, cor=Fp): C = cantos(np.array(pts, float), rr * 2.4, 5); m.add('fundido', tubo(C, rr, 14), cor=cor, ang=60); return C
    cano([(-.27, 1.62, .10), (-.27, 1.90, .10), (-.27, 1.90, -.20), (-.27, TOP, -.20)], .036); flange((-.27, 1.735, .10), .036); flange((-.27, 2.12, -.20), .036)
    cano([(.40, .90, -.12), (.52, .90, -.12), (.52, 1.86, -.12), (.52, TOP, -.12)], .030); flange((.445, .90, -.12), .030, 'x'); flange((.52, 1.60, -.12), .030); cano([(-.36, .34, -.24), (-.50, .34, -.24), (-.50, TOP, -.24)], .026); flange((-.50, 1.28, -.24), .026)
    for p, s, eixo in (((-.27, 1.90, -.05), 1., 'y'), ((.52, 1.30, -.12), .85, 'z')): # registros de roda
        c = np.array(p); m.add('latao', bola(*c, .052 * s, 14, 10, (1, .9, 1))); d = V3(0, 1, 0) if eixo == 'y' else V3(0, 0, 1); m.add('latao', mv(torno([(.016, 0), (.020, .010), (.020, .050), (.012, .056), (.007, .060), (.007, .100), (0, .100)], 12, eixo), c, s=s)); o = c + d * .094 * s; e1, e2 = (V3(1, 0, 0), V3(0, 0, 1)) if eixo == 'y' else (V3(1, 0, 0), V3(0, 1, 0)); m.add('brilho', tubo([o + (e1 * cos(t) + e2 * sin(t)) * .058 * s for t in np.linspace(0, 2 * pi, 26, endpoint=False)], .0075 * s, 7, fech=True), cor=tons2('#6e1410', .3, 20)); [m.add('brilho', tubo([o, o + (e1 * cos(t) + e2 * sin(t)) * .056 * s], .0050 * s, 6), cor='#6e1410') for t in (0, pi / 2, pi, 3 * pi / 2)]; m.add('latao', bola(*(o + d * .004), .010 * s, 10, 6))
    return m

# ---------- cavalinho de balanco ----------
def cavalinho():
    m = Movel('cavalinho', alc=.35); r = R; RR = 1.10; G0 = 'balanco'; piv = V3(0, RR, 0); m.pontos[G0] = tuple(piv); arcz = lambda z: RR - sqrt(RR * RR - z * z)
    # corpo esculpido: barril, peito, ancas, pescoco, cabeca e as pernas no galope
    ps = [bola(0, .625, .02, .118, 18, 12, (.96, 1.06, 1.85)), bola(0, .640, .185, .112, 18, 12, (.98, 1.08, .95)), bola(0, .650, -.170, .121, 18, 12, (1.0, 1.0, .98)), tubo(catmull([(0, .655, .185), (0, .745, .262), (0, .840, .318), (0, .905, .335)], 5), np.interp(np.linspace(0, 1, 16), [0, .35, .75, 1], [.098, .078, .058, .050]), 14)]
    C = catmull([(0, .925, .322), (0, .905, .378), (0, .865, .440), (0, .828, .492), (0, .812, .512)], 4); ps.append(tubo(C, np.interp(np.linspace(0, 1, len(C)), [0, .25, .6, .9, 1], [.050, .056, .040, .033, .022]), 14)); ps += [bola(0, .868, .368, .040, 14, 10, (.86, 1.1, 1.0)), bola(0, .815, .490, .030, 12, 9, (1.05, .9, 1.0)), bola(0, .800, .468, .021, 12, 8, (.95, .8, 1.4))]
    for s in (-1, 1):
        ps.append(tubo([(s * .026, .945, .318), (s * .034, .975, .322), (s * .037, 1.000, .330)], [.017, .012, .003], 8)); ps.append(bola(s * .033, .908, .385, .013, 10, 8))
        ps.append(tubo(catmull([(s * .062, .640, .205), (s * .078, .535, .262), (s * .088, .430, .318), (s * .094, .345, .378), (s * .098, .268, .420), (s * .100, .210, .432)], 4), np.interp(np.linspace(0, 1, 21), [0, .25, .5, .62, .85, 1], [.072, .050, .036, .026, .023, .025]), 12)); ps.append(bola(s * .089, .415, .328, .033, 12, 9))
        ps.append(tubo(catmull([(s * .064, .650, -.185), (s * .084, .540, -.225), (s * .092, .455, -.262), (s * .096, .375, -.345), (s * .099, .285, -.392), (s * .100, .215, -.418)], 4), np.interp(np.linspace(0, 1, 21), [0, .25, .5, .62, .85, 1], [.088, .066, .040, .030, .023, .026]), 12)); ps.append(bola(s * .096, .385, -.338, .031, 12, 9))
    V, F = esculpe(ps, .0085, 9, 6800, .55)
    CIN, ESC, CLA, MAD = srgb('#6f6b64'), srgb('#35332f'), srgb('#968f82'), srgb('#4c341f')
    def pelo(V): # cavalo malhado, com a tinta descascando nos altos
        d = fbm(V, 24, 5); n = np.clip((ruido(V, 26, 2) - .05) * 3.2, 0, 1); f = np.clip((V[:, 1] - .30) / .32, 0, 1) * np.clip(1 - (V[:, 2] - .20) / .30, .25, 1); C = CIN + (CLA - CIN) * (n * f)[:, None]; pe = np.clip((.40 - V[:, 1]) / .20, 0, 1); C = C * (1 - pe[:, None] * .75) + ESC * pe[:, None] * .75; foc = np.clip((V[:, 2] - .455) / .05, 0, 1)[:, None]; C = C * (1 - foc * .7) + srgb('#6b5a54') * foc * .7
        l = np.clip((fbm(V, 9, 12) - .20) * 7, 0, 1); C = C * (1 - l[:, None]) + MAD * l[:, None]; rd = np.abs(fbm(V, 14, 31)); ra = np.clip(1 - rd / .012, 0, 1)[:, None] * .7; return C * (1 - ra) + srgb('#2a1d14') * ra
    m.add('verniz', (V, F), cor=pelo, g=G0, ang=70)
    for s in (-1, 1): # olhos de vidro, narinas, boca, cascos
        m.add('brilho', bola(s * .0385, .908, .3870, .0112, 12, 9), cor='#0a0706', g=G0); m.add('brilho', mv(tubo([(0, .0125 * cos(t), .0135 * sin(t)) for t in np.linspace(0, 2 * pi, 14, endpoint=False)], .0022, 5, fech=True), (s * .0410, .908, .3875), ry(s * -.25)), cor='#5a1614', g=G0); m.add('tinta', bola(s * .0205, .822, .513, .0072, 10, 7, (.55, 1, .8)), cor='#4a0e0e', g=G0); m.add('tinta', tubo([(s * .0310, .8000, .4550), (s * .0265, .7985, .4850), (s * .0120, .7990, .5085)], .0026, 5), cor='#3a0c0c', g=G0)
        for z, a in ((.436, .55), (-.424, -.40)): y = .175; q = torno([(.0, .0), (.040, .0), (.0385, .010), (.0300, .046), (.0255, .058), (0, .060)], 16); q = mv(q, s=(.92, 1, 1.22)); m.add('verniz', mv(q, (s * .100, y - .012, z + .006), rx(a * .55)), cor='#17120f', g=G0)
    # sela, manta, barrigueira, estribos, cabecada com redea
    man = lambda u, v: (lambda a, z: [(.1165 + .004 * sin(v * 40) * 0) * 1.03 * sin(a) * (1 + .02 * sin(z * 60)), .632 + .1255 * 1.035 * cos(a) - .014 * exp(-((z + .01) / .07) ** 2) * cos(a), z])((u - .5) * 3.35, -.095 + v * .215); m.add('tecido:#4a1016', certo(superf(man, 25, 9, .4, .22), 1), g=G0); fr = [np.array([man(u, v) for u in np.linspace(0, 1, 41)]) for v in (.02, .98)]; [m.add('dourado', tubo(f, .0032, 5), g=G0) for f in fr]; [m.add('dourado', tubo(np.array([man(u, v) for v in np.linspace(.02, .98, 9)]), .0032, 5), g=G0) for u in (.004, .996)]
    def sela(u, v): a = (u - .5) * 2.0; z = -.080 + v * .175; al = .012 + .046 * (np.clip(v - .72, 0, 1) / .28) ** 1.6 * cos(a) + .052 * (np.clip(.26 - v, 0, 1) / .26) ** 1.5 * cos(a) ** 1.0; b = min(1, 9 * min(u, 1 - u, v + .02, 1.02 - v)); return [(.121 + .010 * b) * sin(a), .634 + (.1265 + al * b) * cos(a), z]
    m.add('couro', certo(superf(sela, 19, 17, .25, .2), 1), cor=tons2('#3c2010', .25, 16), g=G0, ang=70); q = np.array([(1.045 * .121 * sin(t), .632 + 1.045 * .1300 * cos(t), .030) for t in np.linspace(1.55, 2 * pi - 1.55, 22)]); m.add('couro', varrer(q, ret(.024, .004), (0, 0, 1)), cor='#28150a', g=G0)
    for s in (-1, 1): m.add('couro', varrer(catmull([(s * .124, .625, .012), (s * .140, .560, .016), (s * .146, .478, .022)], 4), ret(.014, .003), (0, 0, 1)), cor='#28150a', g=G0); m.add('latao', tubo([(s * .147 + 0, .455 + .024 * sin(t) - (.010 if sin(t) < -.5 else 0), .024 + .021 * cos(t)) for t in np.linspace(0, 2 * pi, 18, endpoint=False)], .0032, 6, fech=True), g=G0); m.add('latao', cx(.022, .004, .040, s * .147, .424, .024, .0015, corte=0), g=G0)
    def volta(p, a, b, n, k, R0): return [np.array(p) + R0 @ V3(a * cos(t), b * sin(t), 0) for t in np.linspace(0, 2 * pi, n, endpoint=False)]
    for p, a, b, inc in (((0, .842, .470), .0385, .0405, .72), ((0, .902, .345), .0530, .0600, .30)): m.add('couro', varrer(volta(p, a, b, 26, 0, rx(inc)), ret(.0028, .012), (0, .55, .83), fech=True), cor='#2a0f0c', g=G0)
    for s in (-1, 1): m.add('couro', varrer([(s * .0400, .848, .463), (s * .0500, .880, .415), (s * .0525, .912, .352)], ret(.0028, .011), (0, 1, 0)), cor='#2a0f0c', g=G0); m.add('latao', bola(s * .0420, .845, .466, .0078, 10, 7, (.5, 1, 1)), g=G0); m.add('latao', bola(s * .0535, .905, .352, .0078, 10, 7, (.5, 1, 1)), g=G0)
    m.add('couro', tubo(catmull([(.0430, .838, .468), (.078, .775, .400), (.080, .735, .250), (.045, .775, .115), (0, .790, .092), (-.045, .775, .115), (-.080, .735, .250), (-.078, .775, .400), (-.0430, .838, .468)], 6), .0040, 6), cor='#2a0f0c', g=G0)
    # crina e rabo de crina de verdade: mechas achatadas
    cr = tons('#2c2019', '#15100d', 60); cx_ = catmull([(0, .968, .345), (0, .960, .300), (0, .905, .262), (0, .830, .218), (0, .765, .160)], 8)
    for i, c in enumerate(reamostra(cx_, 30)):
        for l_ in ((1,) if i % 4 else (1, -1)): L = .105 + .075 * r.random(); u = np.linspace(0, 1, 6); s = l_; C = c + np.outer(.050 * np.sin(u * 1.7) + .012 * r.normal(), V3(s, 0, 0)) - np.outer(L * u ** 1.25, V3(0, 1, 0)) + np.outer(.030 * u * r.normal() - .02 * u, V3(0, 0, 1)); C[:, 1] += .012 * np.sin(u * pi); m.add('folha', lamina(C, .0125, V3(s, .15, .1), .45), cor=cr, g=G0)
    for i in range(5): L = .070 + .02 * r.random(); u = np.linspace(0, 1, 5); C = V3((i - 2) * .009, .972, .335) + np.outer(L * u, V3((i - 2) * .06, -.55, .62)) + np.outer(.016 * np.sin(u * pi), V3(0, .8, .5)); m.add('folha', lamina(C, .0095, V3(0, .6, .8), .4), cor=cr, g=G0)
    for i in range(26): a = r.random() * 6.28; q = .016 * sqrt(r.random()); L = .30 + .10 * r.random(); u = np.linspace(0, 1, 8); d = V3(cos(a), sin(a), 0); C = V3(0, .705, -.275) + d * q + np.outer(.085 * np.sin(np.clip(u * 2.2, 0, 1.57)) + .030 * u, V3(0, 0, -1)) + np.outer(.028 * np.sin(np.clip(u * 3, 0, pi)) - L * u ** 1.5, V3(0, 1, 0)) + np.outer(u * .045 * (.4 + r.random()), V3(cos(a), 0, sin(a) * .6)); m.add('folha', lamina(C, .0130, V3(cos(a), .1, sin(a)), .4), cor=cr, g=G0)
    # balancos em arco, travessas e os calcos dos cascos
    for s in (-1, 1): A = np.linspace(-.445, .445, 30); C = np.stack([np.full(30, s * .130), RR - (RR - .024) * np.cos(A), (RR - .024) * np.sin(A)], 1); m.add('verniz', varrer(C, ret(.030, .048, .006, 1), (1, 0, 0) if False else (1, 0, 0)), cor=lambda V: tons2('#5a1012', .3, 9)(V) * (1 - np.clip((fbm(V, 8, 3) - .16) * 6, 0, 1)[:, None]) + MAD * np.clip((fbm(V, 8, 3) - .16) * 6, 0, 1)[:, None], g=G0); [m.add('dourado', tubo(np.stack([np.full(30, s * .1455), RR - (RR - .024) * np.cos(A) + 0, (RR - .024) * np.sin(A)], 1), .0022, 5), g=G0)]
    for z in (.432, -.424): y = arcz(z) + .052; m.add('verniz', mv(cx(.310, .020, .070, 0, 0, 0, .004, 1, veio=0), (0, y + .010, z), rx(-atan2(z, sqrt(RR * RR - z * z)) * .9)), cor=tons2('#5a1012', .3, 9), g=G0); [m.add('verniz', tubo([(s * .100, y + .012, z), (s * .100, .170, z + .003)], .014, 10), cor='#4a3a2a', g=G0) for s in (-1, 1)]
    for z in (.20, 0, -.20): m.add('verniz', cx(.250, .014, .045, 0, arcz(z) + .052, z, .003, veio=0), cor=tons2('#5a4028', .3, 9), g=G0)
    return m
TODOS = {f.__name__: f for f in (maquina, datilo, barril, bau, caldeira, cavalinho, boneca)}
