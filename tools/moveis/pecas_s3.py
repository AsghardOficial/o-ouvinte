# pecas_s3.py — lojas do shopping (Temporada 2): araras com roupas, manequins vestidos, provadores e espelhos
from base import *
import folha as FL
from pecas_b import tons2, sujo, fedora
from pecas_c import loft, rebite
from pecas_d import no2
from pecas_e import tab
from pecas_s1 import n3, rec3, tri3
from pecas_s2 import cx, T3, xz
OUT = ['#5a1a24', '#24364e', '#3a4428', '#8a6a24', '#1e1e22', '#6a6e74', '#7a3e1c', '#a89a7c', '#46264a', '#2a4a4e', '#b8b0a0', '#6a4a34'] # a colecao de outono

# ---------- roupas no cabide ----------
def peca(m, r, x, y, z, a=0., tipo=None, cor=None): # y = altura do varao; o cabide aponta para z (ombros); x = ao longo do varao
    t = int(r.integers(7)) if tipo is None else tipo; c = cor or OUT[int(r.integers(12))]; R_ = ry(a); T_ = lambda q: mv(q, (x, y, z), R_); o = r.random(6) * 6; om = .20 + .02 * r.random()
    m.add('cromado', T_(tubo([V3(0, -.070, 0), V3(0, -.020, 0), V3(.004, .010, 0), V3(-.008, .016, 0), V3(-.016, .004, 0)], .0022, 3, tampas=False)), cor='#8a8a8c', ang=80); n = 14
    if t == 5: # calca dobrada no cabide
        m.add('verniz', T_(tubo([V3(0, -.070, 0), V3(0, -.115, om * .95), V3(0, -.120, -om * .95), V3(0, -.070, 0)], .004, 4)), cor='#3a2a1a', ang=80); w = .17; G = np.array([[V3(sg * (.010 + .020 * v + .006 * sin(6 * u + o[0])), -.118 - (.52 + .03 * (sg > 0)) * v, (u - .5) * 2 * w * (1 - .12 * v) + .010 * sin(4 * v + o[1])) for v in np.linspace(0, 1, 5)] for sg in (1,) for u in np.linspace(0, 1, 6)]); q = grade(G, np.linspace(0, .34, 6), np.linspace(0, .5, 5)); q2 = (q[0] * [-1, 1, 1], q[1], q[2]); m.add('casaco', T_(junta(q, q2)), cor=tons2(c, .2, 8), ang=80); return
    H, saia, th, manga, mat = {0: (.62, 1.00, .034, .46, 'linho'), 1: (.64, 1.02, .040, .18, 'linho'), 2: (1.02, 1.25, .040, .0, 'vestido'), 3: (.98, 1.08, .055, .50, 'casaco'), 4: (.60, .98, .050, .50, 'casaco'), 6: (.72, 1.06, .046, .48, 'casaco')}[t]; yt = -.052; ys = [0, .030, .075, .10, .34, .70, 1.0]; hz = [.050, .085, om * .86, om, om * .92, om * .96 * saia ** .5, om * saia]; hx = [.012, .020, .028, th, th, th * 1.12, th * 1.2]; G = []
    for t_, h_, k_ in zip(ys, hz, hx):
        f = degrau(.10, .9, t_); G.append([V3(k_ * sin(w) * (1 + f * (.42 * sin(4 * w + o[0]) + .25 * sin(7 * w + o[1]))) + f * .012 * sin(o[2] + 3 * t_), yt - (t_ if t_ < .1 else .10 + (t_ - .10) / .9 * (H - .10)) + (.008 * sin(3 * w + o[3]) if t_ == 1 else 0), h_ * np.sign(cos(w)) * abs(cos(w)) ** .8) for w in np.linspace(0, 2 * pi, n, endpoint=False)])
    G = np.array(G); q = grade(G, comp(G[:, 0]), np.linspace(0, 1., n + 1), False, True); m.add(mat, T_(q), cor=tons2(c, .16, 10), ang=80)
    if manga: m.add(mat, T_(junta(*[tubo([V3(0, yt - .072, s * om * .88), V3(.004, yt - .13, s * om * 1.06), V3(.010, yt - .12 - manga * .55, s * om * 1.02), V3(.006, yt - .12 - manga, s * om * .92)], [.024, .040, .040, .034], 6) for s in (-1, 1)])), cor=tons2(c, .16, 10), ang=80)
    if t in (0, 3, 6): m.add(mat, T_(tubo([V3(.012, yt + .006, 0) + V3(.018 * sin(w), .004 * cos(w), .060 * cos(w)) for w in np.linspace(0, 2 * pi, 8, endpoint=False)], .012, 4, True)), cor=c, ang=80) # gola
    if r.random() < .35: m.add('tinta', T_(tab(.002, .050, .032, .012, yt - .20, om * 1.04)), cor='#b8b2a0')
def arara(nome, L, sem, tipos=None, cores=None): # varao reto com rodizios
    m = Movel(nome, alc=.36); r = np.random.default_rng(sem); Y = 1.42; m.add('cromado', mv(torno([(.0125, -L / 2), (.0125, L / 2)], 10, 'x'), (0, Y, 0)), ang=60)
    for s in (-1, 1):
        x = s * (L / 2 - .03); m.add('cromado', junta(mv(torno([(.0145, .10), (.0145, Y)], 10), (x, 0, 0)), cx(.030, .030, .44, x, .100, 0, .006, 1, corte=0)), ang=60); m.add('preto', junta(*[mv(torno([(0, -.009), (.030, -.009), (.030, .009), (0, .009)], 12, 'x'), (x, .030, z * .20), ry(.5 * z + s)) for z in (-1, 1)])); m.add('cromado', junta(*[tab(.024, .034, .018, x, .068, z * .20) for z in (-1, 1)]))
    m.add('cromado', mv(torno([(.010, -L / 2 + .04), (.010, L / 2 - .04)], 8, 'x'), (0, .105, 0)), ang=60); x = -L / 2 + .09; bl = 0
    while x < L / 2 - .08:
        if bl <= 0: bl = int(r.integers(3, 8)); t0 = (tipos or range(7))[int(r.integers(len(tipos or range(7))))]; c0 = (cores or OUT)[int(r.integers(len(cores or OUT)))]; r.random() < .5 and m.add('brilho', mv(torno([(.020, -.002), (.045, -.002), (.045, .002), (.020, .002)], 16, 'x'), (x - .030, Y, 0)), cor='#b8b4a8')
        if r.random() < .13: x += .07 + .16 * r.random(); bl -= 1; continue
        peca(m, r, x, Y, r.normal(0, .010), r.normal(0, .10), t0, c0 if r.random() < .65 else None); x += (.075 if t0 in (3, 4, 6) else .056) + .022 * r.random(); bl -= 1
    return m
def araraA(): return arara('araraA', 2.8, 31)
def araraB(): return arara('araraB', 3.0, 37, [0, 1, 3, 4, 6, 6])
def araraC(): return arara('araraC', 2.4, 41, [2, 2, 1, 0, 4])
def araraE(): return arara('araraE', 3.0, 43, [1, 1, 4, 5], ['#16305a', '#8a1c18', '#1c5a34', '#1a1a1e', '#a8a49a', '#a87a14']) # esporte: camisas e agasalhos
def _redonda(nome, sem, tipos=None, cores=None):
    m = Movel(nome, alc=.36); r = np.random.default_rng(sem); Y, Rr = 1.30, .46; m.add('cromado', tubo([V3(Rr * cos(t), Y, Rr * sin(t)) for t in np.linspace(0, 2 * pi, 28, endpoint=False)], .0125, 7, True), ang=80); m.add('cromado', junta(torno([(0, .03), (.030, .03), (.026, .05), (.018, .07), (.018, Y - .01), (.022, Y + .03), (0, Y + .036)], 12), *[tubo([V3(0, Y, 0), V3(Rr * cos(t), Y, Rr * sin(t))], .007, 5) for t in (.4, .4 + 2 * pi / 3, .4 + 4 * pi / 3)]), ang=60); m.add('cromado', torno([(.0, .004), (.33, .004), (.34, .012), (.33, .022), (.05, .030), (0, .032)], 28), cor='#7a7a7c', ang=50)
    k, n = 0, 24; bl = 0
    while k < n:
        if bl <= 0: bl = int(r.integers(3, 7)); t0 = (tipos or [0, 1, 2, 4, 6])[int(r.integers(len(tipos or 'abcde')))]; c0 = (cores or OUT)[int(r.integers(len(cores or OUT)))]
        k += 1; bl -= 1
        if r.random() < .16: continue
        t = 2 * pi * k / n; peca(m, r, Rr * cos(t), Y, Rr * sin(t), pi / 2 - t + r.normal(0, .06), t0, c0 if r.random() < .7 else None)
    return m
def araraR(): return _redonda('araraR', 47)
def araraS(): return _redonda('araraS', 53, [1, 1, 5, 4], ['#16305a', '#8a1c18', '#1c5a34', '#1a1a1e', '#a8a49a'])

# ---------- manequins: corpo liso, sem rosto ----------
def membro(P0, r0, n=10): C = catmull([V3(*p) for p in P0], 4); u = np.linspace(0, 1, len(r0)); return tubo(C, np.interp(np.linspace(0, 1, len(C)), u, r0), n)
def mao(p, d, k=1.): # mao simples, dedos juntos: segue a direcao do antebraco
    p, d = V3(*p), norm(V3(*d)); return loft([p, p + d * .030, p + d * .070, p + d * .110, p + d * .150, p + d * .168], [.019 * k, .026 * k, .036 * k, .034 * k, .024 * k, .008], [.017 * k, .015 * k, .015 * k, .012 * k, .009 * k, .004], 9, 2.4, ref=(.2, .1, 1))
def pele(m, cor, pecas): m.add('brilho', junta(*[P(q) for q in pecas]), cor=cor, ang=80)
def suporte(m, x=0.): m.add('cromado', torno([(0, .012), (.185, .012), (.190, .008), (.190, 0)][::-1], 28), cor='#8a8a8c', ang=50); m.add('cromado', mv(torno([(.008, 0), (.008, .46)], 7), (x, 0, -.055)))
def pano_(f, nu, nv): q = superf(f, nu, nv); return certo_fora(q)
def certo_fora(q): n = np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]]); return q if (n * (q[0][q[1]].mean(1) * [1, 0, 1])).sum() > 0 else vira(q)
def casca(ys, W, D, n=22, dob=0., nd=9, sem=0, dz=0.): # roupa em volta do corpo: aneis (y, meia largura, meia frente) com pregas que crescem para baixo
    o = np.random.default_rng(sem).random(4) * 6; ys = np.asarray(ys, float); k = (ys[-1] - ys) / (ys[-1] - ys[0]); G = np.array([[V3(w * np.sign(cos(t)) * abs(cos(t)) ** .82 * (1 + dob * f * sin(nd * t + o[0])), y + (dob * .10 * f * sin(5 * t + o[2])), d * np.sign(sin(t)) * abs(sin(t)) ** .9 * (1 + dob * f * (.8 * sin(nd * t + o[0]) + .4 * sin((nd // 2) * t + o[1]))) + dz) for t in np.linspace(0, 2 * pi, n, endpoint=False)] for y, w, d, f in zip(ys, W, D, k)]); return certo_fora(grade(G, ys, np.linspace(0, .9, n + 1), False, True))
def cabeca(m, cor, y=1.512, inc=0.): # cabeca lisa em forma de ovo, com o pescoco
    m.add('brilho', mv(loft([[0, y - .06, -.004], [0, y - .02, 0], [0, y + .030, .004], [0, y + .060, .010], [0, y + .100, .016], [0, y + .150, .014], [0, y + .200, .006], [0, y + .235, -.004], [0, y + .252, -.010]], [.050, .046, .046, .055, .069, .079, .075, .052, .010], [.052, .048, .051, .069, .087, .099, .095, .066, .012], 18, 2.1), (0, 0, 0), rx(inc)), cor=cor, ang=80)
CL, ESC = '#b8b0a2', '#1c1a1c'
def perna(s, abre=.0, z=0.): x = s * (.085 + abre); return [membro([(s * .082, .90, 0), (x, .70, .006 + z * .4), (x + s * .004, .49, .010 + z * .8), (x + s * .004, .28, -.008 + z), (x, .085, -.012 + z)], [.082, .072, .050, .055, .030]), loft([[x, .080, -.045 + z], [x, .050, -.030 + z], [x + s * .004, .036, .040 + z], [x + s * .010, .026, .110 + z], [x + s * .010, .018, .160 + z], [x + s * .008, .014, .180 + z]], [.018, .034, .038, .042, .030, .008], [.020, .038, .032, .022, .014, .006], 10, 2.3, ref=(0, 1, 0))]
def tecidoCor(c, v=.16, e=9): return tons2(c, v, e)
def _maneq(nome, corpo, monta, cab=True):
    m = Movel(nome, alc=.40); suporte(m); monta(m, corpo); cab and cabeca(m, corpo); return m
def terno(m, k): # paleto aberto, camisa, gravata e calca social; uma mao na cintura
    C = '#2c3444'; pele(m, k, [*[perna(s)[1] for s in (-1, 1)]]); m.add('casaco', junta(*[tubo(catmull([V3(s * .088, .94, 0), V3(s * .094, .70, .010), V3(s * .092, .48, .014), V3(s * .092, .26, .0), V3(s * .090, .062, .004)], 3), np.interp(np.linspace(0, 1, 13), [0, .3, .6, 1], [.100, .086, .070, .078]), 12) for s in (-1, 1)]), cor=tecidoCor(C), ang=80)
    m.add('linho', casca([.98, 1.10, 1.26, 1.38, 1.45, 1.49], [.150, .140, .160, .170, .120, .060], [.105, .098, .112, .104, .078, .060], 20), cor='#a8a498', ang=80)
    def pal(u, v): a0 = .16 + .30 * v ** 1.4 * (1 - .25 * v) + .16 * (1 - v) ** 3; t = pi / 2 + a0 + u * (2 * pi - 2 * a0); y = .80 + .66 * v; w = np.interp(y, [.80, .95, 1.08, 1.26, 1.38, 1.43, 1.46], [.205, .190, .166, .186, .194, .150, .090]); d = np.interp(y, [.80, .95, 1.08, 1.26, 1.38, 1.43, 1.46], [.150, .138, .120, .132, .122, .100, .076]); f = (1 - v) * .035 * sin(7 * t); return V3(w * cos(t) * (1 + f), y, d * sin(t) * (1 + f))
    q = superf(pal, 27, 9); q = certo_fora(q); m.add('casaco', q, cor=tecidoCor(C), ang=70)
    m.add('casaco', junta(*[(lambda e: junta(e, vira(e)))((np.array([[s * .020, 1.10, .148], [s * .078, 1.30, .148], [s * .092, 1.40, .118], [s * .060, 1.455, .082], [s * .052, 1.40, .118]]), np.array([[0, 1, 4], [1, 2, 4], [2, 3, 4]]), np.zeros((3, 3, 2)))) for s in (-1, 1)]), cor='#20283a', ang=30)
    m.add('vestido', loft([[0, 1.455, .066], [0, 1.43, .085], [0, 1.38, .112], [0, 1.24, .122], [0, 1.10, .112], [0, 1.065, .110]], [.018, .013, .018, .026, .034, .004], [.010, .009, .005, .005, .005, .003], 8, 3.), cor='#5a141c', ang=60)
    for s in (-1, 1):
        if s < 0: cot, pul = (s * .315, 1.150, -.055), (s * .205, .985, .070)
        else: cot, pul = (s * .232, 1.140, -.020), (s * .222, .905, .040)
        m.add('casaco', membro([(s * .120, 1.395, 0), (s * .172, 1.372, -.002), ((s * .185 + cot[0]) / 2 + s * .012, 1.265, -.02), cot, ((cot[0] + pul[0]) / 2, (cot[1] + pul[1]) / 2, (cot[2] + pul[2]) / 2 + .008), pul], [.040, .061, .060, .052, .048, .044], 11), cor=tecidoCor(C), ang=80); d = V3(*pul) - V3(*cot); pele(m, k, [mao(pul, d if s > 0 else (.55, -.35, .35))])
def vestidoM(m, k): # vestido rodado com cinto, braco dobrado
    C = '#6a1622'; pele(m, k, [q for s in (-1, 1) for q in perna(s, -.018, .03 * (s > 0))]); y = [.50, .60, .74, .90, 1.02, 1.09, 1.18, 1.28, 1.37, 1.42, 1.455]; W = [.300, .272, .232, .186, .144, .128, .146, .164, .172, .150, .085]; D = [.245, .220, .185, .145, .108, .096, .110, .122, .108, .088, .064]
    q = casca(y, W, D, 44, .16, 11, 3); m.add('vestido', q, cor=tecidoCor(C), ang=80); m.add('couro', casca([1.060, 1.075, 1.110, 1.125], [.134, .140, .140, .134], [.101, .107, .107, .101], 22), cor='#1c0e0a', ang=50); m.add('dourado', moldura2_(.036, .036, 0, 1.092, .108, .006, .006))
    for s in (-1, 1):
        cot, pul = ((.262, 1.150, -.030), (.215, 1.135, .205)) if s > 0 else ((-.232, 1.140, -.030), (-.236, .905, .030)); m.add('vestido', membro([(s * .115, 1.390, 0), (s * .170, 1.362, 0), (s * .212, 1.275, -.012)], [.038, .057, .056], 11), cor=tecidoCor(C), ang=80); d = V3(*pul) - V3(*cot); pele(m, k, [membro([(s * .195, 1.36, 0), (s * .218, 1.26, -.015), cot, (np.array(cot) + pul) / 2, pul], [.042, .038, .032, .031, .020]), mao(pul, d)])
    pele(m, k, [loft([[0, 1.40, 0], [0, 1.45, 0], [0, 1.49, 0], [0, 1.52, 0]], [.12, .075, .046, .044], [.075, .062, .046, .044], 14, 2.2)])
def moldura2_(w, h, x, y, z, b, e): return junta(tab(w + 2 * b, b, e, x, y + h / 2 + b / 2, z), tab(w + 2 * b, b, e, x, y - h / 2 - b / 2, z), tab(b, h, e, x - w / 2 - b / 2, y, z), tab(b, h, e, x + w / 2 + b / 2, y, z))
def malhaM(m, k): # blusa de gola alta, saia plissada e bolsa
    pele(m, k, [q for s in (-1, 1) for q in perna(s, -.012, -.03 * (s > 0))]); y = [.56, .66, .80, .94, 1.04]; q = casca(y, [.215, .206, .192, .178, .142], [.165, .158, .146, .130, .104], 60, .085, 24, 5); m.add('casaco', q, cor=tecidoCor('#4a4234'), ang=40)
    m.add('linho', casca([.975, .99, 1.06, 1.16, 1.27, 1.36, 1.42, 1.455, 1.475, 1.53, 1.545], [.176, .182, .158, .160, .176, .184, .158, .100, .062, .060, .054], [.128, .134, .116, .118, .130, .118, .096, .076, .060, .058, .054], 24, .02), cor=tecidoCor('#a8875a', .2, 14), ang=80)
    for s in (-1, 1): cot, pul = ((.250, 1.145, -.045), (.150, 1.060, .150)) if s > 0 else ((-.236, 1.140, -.020), (-.232, .900, .050)); m.add('linho', membro([(s * .118, 1.392, 0), (s * .172, 1.368, 0), (s * .218, 1.265, -.015), cot, (np.array(cot) + pul) / 2 + V3(0, 0, .006), pul], [.038, .057, .055, .048, .045, .036], 11), cor=tecidoCor('#a8875a', .2, 14), ang=80); pele(m, k, [mao(pul, V3(*pul) - V3(*cot))])
    b = V3(-.250, .640, .070); m.add('couro', mv(loft([[0, -.09, 0], [0, -.075, 0], [0, .05, 0], [0, .075, 0]], [.125, .135, .115, .095], [.040, .045, .032, .014], 16, 4.), tuple(b), ry(1.35)), cor='#3a1c10', ang=50); m.add('couro', tubo(catmull([b + V3(.005, .07, -.07), b + V3(.008, .20, -.045), b + V3(.010, .245, 0), b + V3(.008, .20, .045), b + V3(.005, .07, .07)], 3), .006, 5), cor='#3a1c10', ang=80); m.add('dourado', mv(torno([(0, 0), (.010, .002), (.010, .006), (0, .008)], 8, 'x'), tuple(b + V3(-.048, .045, 0)), ry(pi)))
def capaM(m, k): # sobretudo comprido, gola levantada e chapeu: no escuro parece um homem de costas
    C = '#241f1c'; pele(m, k, [perna(s)[1] for s in (-1, 1)]); m.add('casaco', junta(*[tubo([V3(s * .088, .60, .004), V3(s * .090, .30, .0), V3(s * .090, .058, .004)], [.070, .066, .074], 12) for s in (-1, 1)]), cor=tecidoCor('#18181a'), ang=80)
    y = [.36, .50, .72, .92, 1.04, 1.12, 1.26, 1.37, 1.43, 1.47]; q = casca(y, [.275, .262, .236, .206, .176, .172, .198, .208, .176, .098], [.205, .196, .176, .156, .134, .130, .144, .134, .112, .080], 36, .075, 7, 9); m.add('casaco', q, cor=tecidoCor(C, .22, 7), ang=80)
    m.add('casaco', casca([1.055, 1.068, 1.108, 1.120], [.178, .184, .184, .178], [.137, .143, .143, .137], 26), cor='#1a1613', ang=50); m.add('preto', moldura2_(.044, .040, .02, 1.088, .146, .007, .006)); m.add('casaco', tubo([V3(-.052, 1.08, .142), V3(-.070, .96, .160), V3(-.066, .82, .176)], [.016, .020, .022], 6), cor='#1a1613', ang=80)
    g = pano_(lambda u, v: V3((.092 + .030 * v) * cos(u * 2 * pi * .86 + pi / 2 + .44), 1.445 + .105 * v * (1 - .25 * abs(2 * u - 1)), (.080 + .030 * v) * sin(u * 2 * pi * .86 + pi / 2 + .44)), 19, 4); m.add('casaco', g, cor=tecidoCor(C, .22, 7), ang=70); m.add('preto', junta(*[rebite(.035, y_, .150 + .010 * (1.3 - y_), .010, 'z', 8) for y_ in (1.33, 1.22, .92, .80)]), ang=60)
    for s in (-1, 1): cot, pul = (s * .262, 1.135, -.030), (s * .222, .930, .075); m.add('casaco', membro([(s * .130, 1.398, 0), (s * .190, 1.372, -.002), (s * .238, 1.262, -.02), cot, (np.array(cot) + pul) / 2 + V3(0, 0, .008), pul], [.044, .066, .065, .058, .055, .052], 12), cor=tecidoCor(C, .22, 7), ang=80); m.add('couro', mao(pul, V3(-s * .10, -.9, .25)), cor='#0e0c0c', ang=80)
    fedora(m, 0, 1.704, .004, .06, .06, 1.02, 'feltro', '#1e1a18', '#0c0a0a')
def maneqA(): return _maneq('maneqA', CL, terno)
def maneqB(): return _maneq('maneqB', CL, vestidoM)
def maneqC(): return _maneq('maneqC', CL, malhaM, False) # sem cabeca
def maneqD(): return _maneq('maneqD', ESC, capaM)
