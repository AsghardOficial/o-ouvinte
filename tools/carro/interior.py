# interior.py — por dentro do carro (executado pelo carro.py): bancos, painel, volante, porta-luvas, assoalho, rodas
DENTRO = True
fas = lambda x, v: [x, .655 + .18 * v, .640 + .032 * v]          # face do painel (inclinada para o motorista)
nF = norm(V3(0, .1750, -.9846)); uF = norm(V3(0, .9846, .1750)); vy = lambda y: (y - .655) / .18
FURO = dict(radio=(-.108, .088, .713, .775), luvas=(-.605, -.205, .668, .818), dutoE=(-.092, -.016, .789, .822), dutoD=(-.004, .072, .789, .822))
def grade_furos(x0, x1, y0, y1, furos, mat, passo=.05):
    xs = sorted(set([x0, x1] + [f[i] for f in furos for i in (0, 1)])); ys = sorted(set([y0, y1] + [f[i] for f in furos for i in (2, 3)]))
    def enche(l): o = []; [o.extend(np.linspace(a, b, max(2, int((b - a) / passo) + 1))[:-1]) for a, b in zip(l, l[1:])]; return np.array(o + [l[-1]])
    xs, ys = enche(xs), enche(ys); P = np.array([[fas(x, vy(y)) for y in ys] for x in xs]); V = P.reshape(-1, 3); Q = quads(len(xs), len(ys), vira=False); c = V[Q].mean(1); ok = np.ones(len(Q), bool)
    for a, b, d, e in furos: ok &= ~((c[:, 0] > a) & (c[:, 0] < b) & (c[:, 1] > d) & (c[:, 1] < e))
    add('corpo', mat, (V, tri(V, Q[ok])))
def poco(f, prof, mat, fundo=True, recuo=(0, 0)): # paredes de dentro de um furo da face do painel
    a, b, d, e = f; p = [V3(*fas(a, vy(d))), V3(*fas(b, vy(d))), V3(*fas(b, vy(e))), V3(*fas(a, vy(e)))]; q = [k - nF * prof + V3(0, recuo[0] if i < 2 else recuo[1], 0) for i, k in enumerate(p)]
    n = 5; L = []
    for i in range(4): L.append(grade(np.array([[lerp(lerp(p[i], p[(i + 1) % 4], u), lerp(q[i], q[(i + 1) % 4], u), w) for w in np.linspace(0, 1, n)] for u in np.linspace(0, 1, n)]), vira=True))
    if fundo: L.append(grade(np.array([[lerp(lerp(q[0], q[1], u), lerp(q[3], q[2], u), w) for w in np.linspace(0, 1, n)] for u in np.linspace(0, 1, n)]), vira=False))
    add('corpo', mat, junta(*L))
def aro(f, w, mat, d=.004, r=.004, g='corpo'): # moldura em volta de um furo
    a, b, y0, y1 = f; c = cantos([V3(*fas(a, vy(y0))), V3(*fas(b, vy(y0))), V3(*fas(b, vy(y1))), V3(*fas(a, vy(y1)))], r, 3, True); add(g, mat, varrer(c + nF * d * .5, ret(w, d + .004, .0015, 1), nF, True))
# ---------------------------------------------------------------- painel
sec = np.array([[.915, .950], [.80, .946], [.71, .932], [.655, .915], [.632, .898], [.623, .876], [.628, .854], [.645, .841], [.675, .838]]); sec = catmull(sec, 3)
xs = np.array([-.705, -.69, -.66, -.5, -.3, -.1, .1, .3, .5, .66, .69, .705]); add('corpo', 'couro', grade(np.stack([[[x, y - .010 * (abs(x) / .7) ** 4, z + .012 * (abs(x) / .7) ** 2] for z, y in sec] for x in xs]), vira=True))
grade_furos(-.70, .70, .655, .838, list(FURO.values()), 'painel')
add('corpo', 'plastico', grade(np.stack([[[x, y, z] for z, y in ((.640, .655), (.643, .646), (.660, .640), (.76, .625), (.90, .610))] for x in np.linspace(-.70, .70, 9)]), vira=False))
add('corpo', 'madeira', varrer(np.array([[x] + fas(x, vy(.8295))[1:] for x in np.linspace(-.70, .165, 12)]) + nF * .003, ret(.012, .006, .002, 1), nF)); add('corpo', 'cromo', varrer(np.array([[x] + fas(x, vy(.6595))[1:] for x in np.linspace(-.70, .70, 14)]) + nF * .002, ret(.006, .006, .002, 1), nF))
poco(FURO['radio'], .115, 'preto'); aro(FURO['radio'], .007, 'cromo')
poco(FURO['luvas'], .215, 'papelao', recuo=(-.030, 0)); aro(FURO['luvas'], .006, 'plastico', .003)
for k in ('dutoE', 'dutoD'):
    f = FURO[k]; poco(f, .05, 'preto'); aro(f, .006, 'cromo')
    for y in np.linspace(f[2] + .006, f[3] - .006, 4): add('corpo', 'plastico', move(caixa(f[1] - f[0] - .004, .0022, .016, .0008, 1), np.array(fas((f[0] + f[1]) / 2, vy(y))) - nF * .010, rx(.35)))
# comandos debaixo do radio: cinzeiro e alavancas do ar quente
add('corpo', 'cromo', move(caixa(.120, .028, .008, .003, 2), np.array(fas(-.010, vy(.686))) + nF * .003, rx(-.176))); add('corpo', 'cromo', move(caixa(.036, .006, .010, .002, 1), np.array(fas(-.010, vy(.694))) + nF * .008, rx(-.176)))
for x in (.102, .122, .142): add('corpo', 'plastico', move(tubo([[0, 0, 0], [0, .002, -.024]], [.006, .008], 12), fas(x, vy(.735)))); add('corpo', 'cromo', move(torno([(.0098, 0), (.0098, .003), (.007, .004)], 16, 'z'), np.array(fas(x, vy(.735))) + nF * .001, rx(pi - .176)))
# tampa do porta-luvas (dobradica embaixo)
a, b, y0, y1 = FURO['luvas']; PIVO['tampaLuvas'] = fas((a + b) / 2, vy(y0 + .002)); g = .0025; P = np.stack([[fas(x, vy(y)) for y in np.linspace(y0 + g + .004, y1 - g - .004, 5)] for x in np.linspace(a + g + .004, b - g - .004, 9)]) + nF * .006; add('tampaLuvas', 'painel', painel(P, .014, .004, vira=False)); add('tampaLuvas', 'papelao', grade(P - nF * .013, vira=True))
c = np.array(fas((a + b) / 2, vy(y1 - .026))) + nF * .008; add('tampaLuvas', 'cromo', move(caixa(.052, .022, .008, .003, 2), c, rx(-.176))); add('tampaLuvas', 'cromo', move(torno([(.0085, 0), (.0085, .006), (.0065, .008), (0, .008)], 18, 'z'), c, rx(pi - .176))); add('tampaLuvas', 'preto', move(caixa(.0016, .008, .002, .0003, 1), c + nF * .0085, rx(-.176)))
add('tampaLuvas', 'cromo', varrer(np.array([fas(x, vy(y0 + .014)) for x in (a + .02, (a + b) / 2, b - .02)]) + nF * .0065, ret(.004, .003, .001, 1), nF))
# conjunto de instrumentos na frente do motorista
xi0, yi0 = .362, .888; ov = lambda w, h, r, n=40: reamostra(np.array([[p[0] + xi0, p[1] + yi0] for p in ret(w, h, r, 6)]), n, True)
o1, o2 = ov(.372, .176, .060), ov(.344, .150, .050); zF1 = lambda y: .560 + .10 * (.975 - y) * 1.0
def an(o, z, dz=.10): return np.array([[x, y, z + dz * (.975 - y)] for x, y in o])
add('corpo', 'couro', grade(np.stack([an(ov(.360, .164, .056), .86, .0), an(o1, .74, .05), an(o1, .585), an(ov(.368, .172, .058), .572), an(ov(.356, .162, .054), .566), an(o2, .570), an(ov(.336, .142, .046), .585), an(ov(.332, .138, .044), .640, .06)]), False, True, vira=False))
m0 = np.array([[xi0 + sx * .167, yi0 + sy * .070, .640 + .06 * (.975 - yi0 - sy * .070)] for sy in (-1, 1) for sx in (-1, 1)]).reshape(2, 2, 3); add('corpo', 'mostrador', grade(m0, vira=False)); PIVO['mostrador'] = [xi0, yi0, .640 + .06 * (.975 - yi0)]
for x in (-.083, .083): add('corpo', 'cromo', move(torno([(.0605, 0), (.0605, .005), (.058, .0065), (.0565, .002)], 36, 'z'), (xi0 + x, yi0 + .004, .6445), rx(pi - .06)))
# coluna de direcao e volante
HUB = V3(.362, .848, .452); dV = norm(V3(0, .42, -.9077)); PIVO['volante'] = list(HUB); Rv = rx(-atan2(.42, .9077)) # (do plano xy virado para -z)
col = lambda s: HUB - dV * s
add('corpo', 'chassi', tubo([col(.02), col(.60)], .019, 12))
def meia(baixoL): # as duas metades da capa da coluna
    s = ret(.104, .118, .030, 5); s = reamostra(s, 60, True); s = s[(s[:, 1] <= .0001)] if baixoL else s[(s[:, 1] >= -.0001)]; s = s[np.argsort(np.arctan2(s[:, 1] * (1 if not baixoL else -1), s[:, 0]))]
    up = norm(V3(0, .9077, .42)); L = []
    for d, k in ((.045, .80), (.050, .92), (.058, 1), (.13, 1.0), (.21, .96), (.245, .86), (.250, .7)): c = col(d) - up * .010; L.append([c + V3(p[0] * k, 0, 0) + up * p[1] * k for p in s])
    return painel(np.array(L), .004, .001, 1, lados='udlr', vira=baixoL)
add('corpo', 'plastico', meia(False)); PIVO['capaCol'] = list(col(.15) - norm(V3(0, .9077, .42)) * .05); add('capaCol', 'plastico', meia(True))
ig = col(.115) + V3(-.050, .012, 0); add('corpo', 'cromo', move(torno([(.017, 0), (.017, .010), (.0135, .013), (.0125, .010), (0, .010)], 22, 'x'), ig, None, (-1, 1, 1))); add('corpo', 'preto', move(caixa(.002, .010, .0026, .0004, 1), ig - V3(.0112, 0, 0)))
st = np.array([col(.10) + V3(.048, .012, 0), col(.10) + V3(.095, .022, -.006), col(.10) + V3(.150, .036, -.016)]); add('corpo', 'cromo', tubo(st, [.004, .0035, .0035], 8)); add('corpo', 'plastico', tubo([st[-1], st[-1] + V3(.028, .006, -.004)], [.0065, .008], 12))
add('volante', 'volante', move(varrer(np.array([[cos(a) * .192, sin(a) * .192, 0] for a in np.linspace(0, 2 * pi, 72, endpoint=False)]), np.array([[p[0], p[1]] for p in circ(.0125, 12)]), (0, 0, 1), True, esc=np.array([1 + .055 * cos(36 * a) for a in np.linspace(0, 2 * pi, 72, endpoint=False)])), HUB, Rv), 60)
for a0 in (pi + .30, -.30): # dois raios largos para baixo
    P = np.array([[r * cos(a0), r * sin(a0), z] for r, z in ((.030, .022), (.08, .016), (.13, .006), (.184, .001))]); add('volante', 'cromo', move(varrer(P, ret(.034, .005, .002, 1), (0, 0, -1), esc=np.array([[1.5, 1], [1.1, 1], [.85, 1], [.75, 1]])), HUB, Rv))
    for r in (.075, .105, .135): add('volante', 'preto', move(torno([(.0062, 0), (.0062, .002), (0, .002)], 12, 'z'), HUB + Rv @ V3(r * cos(a0), r * sin(a0), np.interp(r, [.03, .08, .13, .184], [.022, .016, .006, .001]) - .0022), Rv @ rx(pi)))
add('volante', 'volante', move(almofada(.150, .078, .050, 3.4, 30, 14), HUB + Rv @ V3(0, -.006, -.004), Rv @ np.eye(3))); add('volante', 'cromo', move(varrer(np.array([[p[0], p[1], 0] for p in reamostra(ret(.060, .028, .013, 6), 30, True)]), ret(.004, .003, .001, 1), (0, 0, -1), True), HUB + Rv @ V3(0, -.004, -.029), Rv)); add('volante', 'emblema', move(grade(np.array([[[-.027, -.0105, 0], [.027, -.0105, 0]], [[-.027, .0105, 0], [.027, .0105, 0]]]), vira=False), HUB + Rv @ V3(0, -.004, -.0295), Rv))
add('volante', 'plastico', move(tubo([[0, 0, .01], [0, 0, .06]], [.030, .036], 20), HUB, Rv))
# ---------------------------------------------------------------- assoalho, parede corta-fogo, laterais, prateleira
tun = lambda x: .115 * exp(-(abs(x) / .105) ** 4)
add('corpo', 'carpete', grade(np.stack([[[x, .272 + tun(x) * float(np.interp(z, [-1.2, -.5, .6, .85], [.5, 1, 1, 1.15])), z] for x in np.linspace(-.71, .71, 29)] for z in np.linspace(-.80, .80, 13)]), vira=False))
add('corpo', 'carpete', grade(np.stack([[[x, y + tun(x) * max(0, 1 - i * .30), z] for x in np.linspace(-.71, .71, 29)] for i, (z, y) in enumerate(((.80, .272), (.88, .33), (.975, .455), (.990, .60), (.985, .96)))]), vira=False))
add('corpo', 'borracha', grade(np.stack([[[x + .36, .2765 + .002 * (abs(sin(x * 60)) > .7), z] for x in np.linspace(-.20, .20, 41)] for z in np.linspace(.22, .78, 4)]), vira=False), 20); add('corpo', 'borracha', grade(np.stack([[[x - .36, .2765 + .002 * (abs(sin(x * 60)) > .7), z] for x in np.linspace(-.20, .20, 41)] for z in np.linspace(.22, .78, 4)]), vira=False), 20)
par('corpo', 'carpete', grade(np.stack([[[.712 - .004 * (z > .9), y, z] for y in np.linspace(.25, .955, 6)] for z in (.868, .93, .995)]), vira=False)) # lateral dos pes
par('corpo', 'vinil', grade(np.stack([[[float(W(z)) - .112 - .02 * suave((y - .3) / .1) * (y < .5), y, z] for y in np.linspace(.27, .955, 9)] for z in np.linspace(-.372, -1.40, 12)]), vira=False)); par('corpo', 'vinil', grade(np.stack([[[lerp(float(W(z)) - .112, float(W(z)) - .092, u), .955 + .004 * sin(pi * u), z] for u in (0, .5, 1)] for z in np.linspace(-.372, -1.40, 12)]), vira=False))
par('corpo', 'vinil', grade(np.stack([[[x, y, z] for y in (.27, .955)] for x, z in ((.700, -.372), (.69, -.345), (.735, -.318))]), vira=False))
add('corpo', 'vinilPreto', grade(np.stack([[[x, .957 + .004 * cos(x * 3), z] for x in np.linspace(-.66, .66, 9)] for z in (-1.15, -1.28, -1.41)]), vira=True))
for x in (-.42, .42): add('corpo', 'autofalante', move(torno([(.070, 0), (.070, .004), (.062, .007), (0, .010)], 26), (x, .960, -1.27)))
# forro do teto, quebra-sois, espelho de dentro com o cheirinho pendurado, luz de cortesia
add('corpo', 'forro', grade(np.stack([[[x * .985, teto(x * .97, t)[1] - .024 - .008 * sin(t * 9) ** 2 * (1 - (x / .58) ** 2), teto(x, t)[2]] for x in np.linspace(-.572, .572, 15)] for t in np.linspace(.01, .985, 15)]), vira=True))
par('corpo', 'forro', grade(np.stack([[[x, y, z] for x, y in ((.560, float(yR(z)) - .085), (.565, float(yR(z)) - .050), (.545, float(yR(z)) - .040))] for z in np.linspace(.33, -.84, 14)]), vira=False))
for x in (-.30, .30): add('corpo', 'vinil', move(caixa(.330, .012, .125, .005, 2), (x, 1.338, .225), rx(.34)))
add('corpo', 'plastico', tubo([[0, 1.365, .30], [0, 1.330, .285], [0, 1.312, .262]], [.008, .006, .006], 10)); add('corpo', 'plastico', move(almofada(.205, .058, .026, 3.2, 24, 10), (0, 1.300, .258), rx(-.12))); add('corpo', 'espelho', move(grade(np.array([[[-.094, -.022, 0], [.094, -.022, 0]], [[-.094, .022, 0], [.094, .022, 0]]]), vira=False), (0, 1.300, .2442), rx(-.12)))
add('corpo', 'lampRe', move(caixa(.085, .012, .042, .004, 2), (0, 1.392, -.20)))
PIVO['cheirinho'] = [0, 1.283, .262]
arv = np.array([[0, -.055], [.010, -.066], [.007, -.068], [.018, -.082], [.012, -.084], [.026, -.104], [.005, -.104], [.005, -.116], [-.005, -.116], [-.005, -.104], [-.026, -.104], [-.012, -.084], [-.018, -.082], [-.007, -.068], [-.010, -.066]]); v = np.concatenate([np.c_[arv, np.full(15, .0008)], np.c_[arv, np.full(15, -.0008)], [[0, -.09, .0008], [0, -.09, -.0008]]]); i = np.arange(15); j = (i + 1) % 15; f = np.concatenate([np.stack([j, i, np.full(15, 30)], 1), np.stack([i + 15, j + 15, np.full(15, 31)], 1), np.stack([i, j, j + 15], 1), np.stack([i, j + 15, i + 15], 1)]); add('cheirinho', 'cheirinho', (v + V3(*PIVO['cheirinho']), f)); add('cheirinho', 'preto', move(tubo([[0, 0, 0], [0, -.055, 0]], .0006, 5), PIVO['cheirinho']))
# ---------------------------------------------------------------- bancos
def estofado(w, d, h, saia, gomos, pl=.007, p=5.0, nx=37, nz=17, lisoX=.70, lisoZ=.80): # topo no y = h, base em y = -saia
    q = lambda n: np.sin(np.linspace(-pi / 2, pi / 2, n)) * .55 + np.linspace(-1, 1, n) * .45; U, Z = np.meshgrid(q(nx), q(nz), indexing='ij'); alt = np.clip(1 - np.abs(U) ** p, 0, 1) ** (1 / p) * np.clip(1 - np.abs(Z) ** p, 0, 1) ** (1 / p)
    m = suave((lisoX - np.abs(U)) / .06) * suave((lisoZ - np.abs(Z)) / .06); g = np.abs(np.cos(U / lisoX * pi * gomos / 2)) ; Y = h * alt - m * pl * (1 - g ** .5) + m * .004; Y -= .010 * np.exp(-((U) ** 2 + (Z + .1) ** 2) / .22)
    P = np.stack([U * w / 2, Y, Z * d / 2], -1); topo = grade(P, vira=True); centro = m > .5
    V, F = topo; k = centro.reshape(-1)[F].all(1); c = np.array([[cos(a), sin(a)] for a in np.linspace(0, 2 * pi, 48, endpoint=False)]); pq = lambda x: np.sign(x) * np.abs(x) ** (2 / 9.); B = np.stack([[[pq(x) * w / 2 * s, y, pq(z) * d / 2 * s] for x, z in c] for y, s in ((.004, .995), (-saia * .4, 1.012), (-saia, .985), (-saia, .5), (-saia, .001))])
    return (V, F[k]), (V, F[~k]), grade(B, False, True, vira=False), varrer(np.array([[pq(x) * w / 2, .004, pq(z) * d / 2] for x, z in c]), circ(.0055, 6), (0, 1, 0), True)
def poeBanco(x, y, z, w, d, h, saia, R, gomos, **k):
    a, b, s, v = estofado(w, d, h, saia, gomos, **k); T = (x, y, z); add('corpo', 'tecido', move(a, T, R)); add('corpo', 'vinil', move(b, T, R)); add('corpo', 'vinil', move(s, T, R)); add('corpo', 'vinilPreto', move(v, T, R))
for x in (.360, -.360):
    poeBanco(x, .408, -.060, .510, .540, .052, .070, rx(-.105), 6); poeBanco(x, .700, -.392, .500, .590, .050, .055, rx(pi / 2 - .235), 6, nz=19)
    for dx in (-.19, .19): add('corpo', 'chassi', move(caixa(.030, .035, .50, .004, 1), (x + dx, .296, -.06))); add('corpo', 'chassi', move(caixa(.022, .07, .03, .003, 1), (x + dx, .335, .10))); add('corpo', 'chassi', move(caixa(.022, .07, .03, .003, 1), (x + dx, .335, -.24)))
poeBanco(0, .455, -.860, 1.200, .480, .050, .180, rx(-.10), 14, nx=61); poeBanco(0, .720, -1.135, 1.180, .500, .050, .060, rx(pi / 2 - .22), 14, nx=61)
# cambio, freio de mao, pedais
add('corpo', 'borracha', move(torno([(.052, 0), (.050, .008), (.036, .020), (.040, .030), (.026, .042), (.030, .052), (.012, .072)], 20), (0, .385, .300))); al = catmull([[0, .44, .300], [0, .53, .285], [.006, .640, .235]], 6); add('corpo', 'cromo', tubo(al, .0065, 10)); add('corpo', 'volante', move(almofada(.046, .052, .046, 2.3, 18, 12), al[-1] + V3(0, .012, 0)))
fm = catmull([[.0, .395, .02], [0, .425, .06], [0, .455, .14]], 6); add('corpo', 'cromo', move(tubo(fm, .009, 10), (.0, .0, -.10))); add('corpo', 'plastico', move(tubo([fm[-1], fm[-1] + V3(0, .040, .095)], [.0135, .015], 12), (0, 0, -.10)))
for x, w, y in ((.300, .062, .420), (.415, .062, .420), (.205, .044, .400)): add('corpo', 'chassi', tubo(catmull([[x, .640, .90], [x, .53, .885], [x, y, .845]], 5), .006, 8)); add('corpo', 'borracha', move(caixa(w, .058 if w > .05 else .115, .012, .004, 1), (x, y - (.0 if w > .05 else .03), .838), rx(.5)))
DENTRO = False # chassi escuro e caixas de roda
add('corpo', 'chassi', grade(np.stack([[[x, .245, z] for x in (-.72, 0, .72)] for z in (-1.98, 0, 1.90)]), vira=True))
for zc in (ZF, ZR): t = np.linspace(-.12, pi + .12, 15); par('corpo', 'chassi', grade(np.stack([[[x, YE + .372 * sin(a), zc + .372 * cos(a)] for x in (.46, .66, .800)] for a in t]), vira=False)); par('corpo', 'chassi', grade(np.stack([[[.46, YE + r * sin(a), zc + r * cos(a)] for r in (0, .372)] for a in t]), vira=False))
# ---------------------------------------------------------------- rodas
def roda(murcha):
    p = [(.170, -.078), (.176, -.086), (.215, -.092), (.255, -.090), (.285, -.082), (.299, -.068)]; q = [(.305, z + s) if s else (.305, z) for z in (-.045, -.015, .015, .045) for s in (-.0125, .0125)]; g = []
    for z in (-.045, -.015, .015, .045): g += [(.297, z - .0125 - .0018), (.305, z - .0125), (.305, z + .0125), (.297, z + .0125 + .0018)]
    perfil = p + g + [(r, -z) for r, z in p[::-1]]; V, F = torno(perfil, 44, 'x')
    ar = junta(torno([(.172, .040), (.168, .072), (.180, .082), (.178, .086), (.166, .080), (.158, .062), (.120, .050), (.085, .060), (.060, .064), (0, .066)], 36, 'x')); cal = torno([(.108, .060), (.106, .070), (.090, .080), (.060, .087), (.030, .090), (0, .091)], 32, 'x'); tras = torno([(.170, -.070), (.150, .030), (0, .030)], 24, 'x')
    pcs = [('pneu', (V, F)), ('roda', ar), ('cromo', cal), ('chassi', (tras[0], tras[1]))]
    for i in range(10): a = i / 10 * 2 * pi; pcs.append(('preto', move(torno([(.010, 0), (.010, .0012), (0, .0012)], 10, 'x'), (.0515, cos(a) * .132, sin(a) * .132))))
    if murcha: # pneu murcho: a base amassa e abre para os lados
        out = []
        for m, (v, f) in pcs:
            v = v.copy()
            if m == 'pneu': k = np.clip((-.150 - v[:, 1]) / .155, 0, 1); r = np.hypot(v[:, 1], v[:, 2]); fl = -.222 + .006 * np.sin(v[:, 2] * 14); b = v[:, 1] < fl; ex = np.clip((r - .17) / .13, 0, 1); v[:, 0] += np.sign(v[:, 0]) * .034 * k * (np.abs(v[:, 0]) > .05) * ex; v[b, 1] = fl[b]
            out.append((m, (v, f)))
        pcs = out
    return pcs
for nome, mu in (('roda', False), ('rodaMurcha', True)):
    PIVO[nome] = [0, 0, 0]
    for m, p in roda(mu): add(nome, m, p, 30)
# antena no para-lama, palhetas, macaneta e letreiro da mala, ponteira do escape
add('corpo', 'cromo', move(torno([(.016, 0), (.014, .010), (.006, .020), (.004, .028)], 14), (-.700, .925, 1.02))); add('corpo', 'cromo', tubo([[-.700, .945, 1.02], [-.704, 1.25, .985], [-.706, 1.60, .930]], [.0026, .0018, .0010], 6)); add('corpo', 'cromo', move(almofada(.006, .006, .006, 2, 8, 6), (-.706, 1.603, .930)))
nv = norm(V3(0, .80, .60)) # (limpadores parados, deitados perto da base do vidro)
for x0 in (.44, -.06):
    pl = lambda x, t, d: np.array(vPara(x, t)) + nv * d; a = pl(x0, -.035, .020); add('corpo', 'plastico', move(torno([(.012, -.012), (.012, .010), (.008, .016), (0, .016)], 14), a)); br = np.array([a + nv * .008, pl(x0 - .10, .045, .030), pl(x0 - .22, .115, .024), pl(x0 - .27, .135, .016)]); add('corpo', 'plastico', varrer(reamostra(catmull(br, 4), 9), ret(.010, .005, .002, 1), nv))
    m = np.array([pl(x0 - u, lerp(.072, .165, (u - .06) / .40), .0075 + .003 * sin(pi * (u - .06) / .40)) for u in np.linspace(.06, .46, 9)]); add('corpo', 'borracha', varrer(m, ret(.006, .011, .002, 1), nv)); add('corpo', 'plastico', varrer(m + nv * .008, ret(.008, .005, .0015, 1), nv))
add('corpo', 'cromo', move(caixa(.085, .028, .014, .005, 2), (0, .885, TR(0) - .006))); add('corpo', 'letreiro', move(grade(np.array([[[.13, -.016, 0], [-.13, -.016, 0]], [[.13, .016, 0], [-.13, .016, 0]]]), vira=True), (-.46, .862, TR(.46) - .004), ry(-.045)))
add('corpo', 'chassi', tubo([[-.42, .27, -1.80], [-.42, .262, -2.13]], [.020, .021], 14, tampas=False))
