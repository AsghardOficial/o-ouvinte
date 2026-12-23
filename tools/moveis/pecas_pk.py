# pecas_pk.py — a caminhonete da Temporada 3 (marca inventada, fim dos anos 80): carroceria simples (pkC1) e de cabine dupla
# (pkC2), por dentro (pkI1, pkI2), roda (pkR). Eixos: +z = frente, +x = esquerda (motorista), y = 0 no chao.
# O carro ja vem na medida das cenas: volante em (.42, 1.425, .545), quadril do motorista em (.42, 1.09, .12), olhos em (.42, 1.81, .06).
from pecas_c import *
from pecas_d import almofadao, sinal
from pecas_e import tab
from pecas_t2 import rret
ZF, YE, RA, PF, PT = 1.72, .42, .505, 1.060, -.420                 # eixo da frente, altura dos eixos, caixa de roda, porta
TIPO = {1: dict(ZB=-.565, ET=-1.62, Z0=-2.62, port=[(PF, PT)]), 2: dict(ZB=-1.455, ET=-2.05, Z0=-2.95, port=[(PF, PT), (PT - .012, -1.300)])}
def pchip(x, y, q): # cubica que nao passa do ponto
    x, y, q = np.asarray(x, float), np.asarray(y, float), np.asarray(q, float); h = np.diff(x); d = np.diff(y) / h; n = len(x); m = np.zeros(n)
    for i in range(1, n - 1):
        if d[i - 1] * d[i] > 0: w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0], m[-1] = d[0], d[-1]; i = np.clip(np.searchsorted(x, q, 'right') - 1, 0, n - 2); t = (q - x[i]) / h[i]
    return (1 + 2 * t) * (1 - t) ** 2 * y[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * y[i + 1] + t * t * (t - 1) * h[i] * m[i + 1]
_PY = [.48, .56, .62, .70, .82, .95, 1.08, 1.146, 1.161, 1.177, 1.26, 1.34, 1.40]; _PX = [-.125, -.086, -.054, -.029, -.010, 0, -.003, -.009, -.016, -.031, -.037, -.046, -.060]
def W(z): z = np.asarray(z, float); return .945 - .040 * np.clip((z - 1.85) / .70, 0, 1) ** 2 - .014 * np.clip((-z - 2.0) / .8, 0, 1) ** 2
def X(z, y, arcos=()):
    x = W(z) + pchip(_PY, _PX, y)
    for c in arcos: d = np.maximum(np.hypot(np.asarray(z, float) - c, np.asarray(y, float) - YE) - RA, 0); x = x + .036 * np.exp(-(d / .052) ** 2)
    return x
def yT(z): return 1.345 - .082 * np.clip((np.asarray(z, float) - 1.15) / 1.38, 0, 1) ** 1.7        # quina de cima da lateral
def Gx(y): return .868 - .106 * (np.asarray(y, float) - 1.36)                                      # plano dos vidros laterais
def linhas(lo, yt, r=.034, n1=9): return np.concatenate([np.linspace(lo, 1.10, n1), [1.146, 1.161, 1.177, (1.177 + yt - r) / 2, yt - r]])
def coluna(z, lo, arcos=(), xf=.795, r=.034, n1=9, topo=True, sobe=.010): # um corte da lateral, de baixo ate dobrar por cima
    yt = float(yT(z)); y = linhas(lo, yt, r, n1); x = X(np.full(len(y), z), y, arcos)
    if topo: a = np.linspace(0, pi / 2, 6)[1:]; x0 = x[-1]; x = np.concatenate([x, x0 - r * (1 - np.cos(a)), [xf]]); y = np.concatenate([y, yt - r + r * np.sin(a), [yt + sobe]])
    return np.stack([x, y, np.full(len(x), z)], 1)
arcoZ = lambda c, n=19: c + RA * np.cos(np.linspace(0, pi, n))
def baixo(z, arcos, y0=.560):
    for c in arcos:
        d = abs(z - c)
        if d < RA: return max(y0, YE + sqrt(max(RA * RA - d * d, 0)))
    return y0
def lado(m, zs, arcos=(), y0=.560, g='fixo', **k): G = np.stack([coluna(z, baixo(z, arcos, y0), arcos, **k) for z in zs]); m.par('pintura', certo(P(M.painel(G, .022, .004, 3)), 0), cor=tinta_(arcos), g=g, ang=30)
def letra_(t, alt, prof): # letra em relevo, sem chanfro (poucas faces); base em y = 0, centrada em x, de frente para +z
    import bpy
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.size = 1; cu.extrude = prof / 2; cu.offset = .018; cu.resolution_u = 3; o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); me.calc_loop_triangles()
    V = np.array([v.co[:] for v in me.vertices]); F = np.array([q.vertices[:] for q in me.loop_triangles], int); ev.to_mesh_clear(); bpy.data.objects.remove(o); k = alt / (V[:, 1].max() - V[:, 1].min()); V[:, :2] *= k; V[:, 0] -= (V[:, 0].max() + V[:, 0].min()) / 2; V[:, 1] -= V[:, 1].min(); return P((V, F))
def tinta_(arcos=(), k=1.): # R: 1 (vira a sombra dos cantos), G: poeira da estrada (embaixo e atras das rodas), B: livre
    def f(V):
        p = degrau(1.02, .52, V[:, 1]) * .62
        for c in arcos: d = np.hypot(V[:, 2] - c, V[:, 1] - YE); p = np.maximum(p, .80 * degrau(RA + .30, RA - .02, d) * np.where(V[:, 2] < c, 1, .55))
        n = fbm(V, 2.3, 4); return np.stack([np.ones(len(V)), np.clip((p + .05) * (1 + .9 * n) * k, 0, 1), np.zeros(len(V))], 1)
    return f
CR, PL, BO = None, '#1b1a19', '#121110'
def faixa(C, S, ref, **k): return varrer(np.asarray(C, float), S, ref, **k)
def cheio(q): q = P(q); return q if sinal(q) > 0 else vira(q) # solido fechado sempre com a pele para fora
nG = norm(V3(1, .106, 0))
naG = lambda p, d=0.: np.stack([Gx(p[:, 1]) + d, p[:, 1], p[:, 0]], 1)                             # contorno (z, y) levado para o plano do vidro
def vidroJ(pts, d=0., n=5): # malha do vidro de uma janela (contorno z, y)
    y0, y1 = pts[:, 1].min(), pts[:, 1].max(); L = []
    for y in np.linspace(y0 + .001, y1 - .001, n + 2):
        s = []
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            if (a[1] - y) * (b[1] - y) < 0: s.append(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))
        L.append([[float(Gx(y)) + d, y, z] for z in np.linspace(min(s), max(s), n)])
    return certo(P(M.grade(np.array(L))), 0)
def janela(z0, z1, tz0=None): # contorno da janela de uma porta: frente z0, tras z1; tz0: z do canto de cima da frente
    return cantos([V3(z0, 1.362, 0), V3(z0 if tz0 is None else tz0, 1.938, 0), V3(z1, 1.946, 0), V3(z1, 1.362, 0)], [0, .050, .045, 0], 5)
def vPara(u, t): return V3(u * lerp(.808, .716, t), lerp(1.368, 1.992 - .014 * u * u, t), lerp(1.226 + .052 * (1 - u * u), .738 + .034 * (1 - u * u), t) + .012 * sin(pi * t)) # para-brisa
def yR(z, ZB): return 2.056 - .058 * np.clip((np.asarray(z, float) - .42) / .31, 0, 1) ** 2 - .050 * np.clip((ZB + .27 - np.asarray(z, float)) / .29, 0, 1) ** 2
RX = np.array([[0, 0], [.18, -.0015], [.36, -.006], [.52, -.0125], [.64, -.021], [.705, -.034], [.752, -.055], [.782, -.080], [.798, -.104]])
NC = lambda d=0., n=64: reamostra(cantos([V3(.893 - d, 0, 2.495), V3(.893 - d, 0, 2.602 - d), V3(0, 0, 2.640 - d), V3(-.893 + d, 0, 2.602 - d), V3(-.893 + d, 0, 2.495)], [0, .085, .5, .085, 0], 9), n)
def foraN(C): T = norm(np.gradient(C, axis=0)); N = np.cross(T, V3(0, 1, 0)); return N * np.sign((N * (C - V3(0, C[0][1], 2.0))).sum(1))[:, None]
def tiraN(alt, d=0., n=64, x0=None, x1=None): # chapa que acompanha a curva da frente: alt = [(y, recuo)]
    C = NC(d, n)
    if x0 is not None: C = C[(C[:, 0] >= x0 - 1e-6) & (C[:, 0] <= x1 + 1e-6)]
    N = foraN(C); return certo(P(M.grade(np.stack([[c + V3(0, y, 0) - k * r for y, r in alt] for c, k in zip(C, N)]))), 2)
nz = lambda x: float(np.interp(-x, -NC(0, 200)[:, 0], NC(0, 200)[:, 2]))
def quadroR(w, h, x, y, z, mat_w=.012, mat_h=.014, r=.012, Rt=None): return mv(varrer(cantos([V3(-w / 2, -h / 2, 0), V3(w / 2, -h / 2, 0), V3(w / 2, h / 2, 0), V3(-w / 2, h / 2, 0)], r, 4, True), ret(mat_w, mat_h, .004, 2), (0, 0, 1), True), (x, y, z), Rt)
def bojo(w, h, d, x, y, z, Rt=None, n=9): # lente abaulada de canto redondo
    q = superf(lambda u, v: V3((u - .5) * w, (v - .5) * h, d * (1 - abs(2 * u - 1) ** 5) * (1 - abs(2 * v - 1) ** 5)), n, n, w, h); return mv(certo(q, 2), (x, y, z), Rt)

def casca(m, k): # tudo o que se ve por fora
    T = TIPO[k]; ZB, ET, Z0 = T['ZB'], T['ET'], T['Z0']; af, at = (ZF,), (ET,); xf = .795
    # ---- laterais: paralama da frente, soleira, canto da cabine, cacamba
    lado(m, np.concatenate([[2.498, 2.470, 2.42, 2.35, 2.28], arcoZ(ZF), [1.190, 1.140, 1.095, PF + .004]]), af, xf=xf)
    zc = np.linspace(PF + .004, ZB, 16); m.par('pintura', certo(P(M.painel(np.stack([[[float(X(z, y)) - (.004 if y > .58 else 0), y, z] for y in (.500, .525, .555, .580, .594)] for z in zc]), .03, .004)), 0), cor=tinta_(), ang=30)
    zb = ZB - .020; lados_b = np.concatenate([[zb, zb - .05], np.linspace(zb - .12, ET + RA + .05, 4 if k == 1 else 1), arcoZ(ET), np.linspace(ET - RA - .05, Z0 + .05, 5 if k == 1 else 4), [Z0 + .018, Z0]]); lados_b = np.unique(np.round(lados_b, 4))[::-1]; lado(m, lados_b, at, xf=.815, sobe=0)
    # canto da cabine (atras da ultima porta) sobe ate o teto e da a volta para tras
    zp = T['port'][-1][1]; rq = .085; an = np.linspace(0, pi / 2, 7); zq = [(zp - .004, 0.), ((zp + ZB) / 2, 0.)] + [(ZB + .018 + rq - rq * sin(a), rq * (1 - cos(a))) for a in an] if zp - ZB > .13 else [(zp - .004, 0.)] + [(ZB + .018 + rq - rq * sin(a), rq * (1 - cos(a))) for a in an]
    ys = np.concatenate([linhas(.560, 1.345, .02, 7), [1.345, 1.362], np.linspace(1.42, 1.955, 7)])
    def xq(z, y): return float(X(z, y)) if y <= 1.33 else lerp(float(X(z, 1.33)), float(Gx(1.362)) + .020, float(suave((y - 1.33) / .040))) if y < 1.37 else float(Gx(y)) + .020
    G = np.array([[[xq(zp, y) - r, y, z + .012 * max(0, y - 1.36) * (1 if r > .001 else 0)] for y in ys] for z, r in zq]); m.par('pintura', certo(P(M.grade(G)), 0), cor=tinta_(), ang=40)
    # parede de tras da cabine, com a janela
    xb = float(X(zp, .95)) - rq; bz = ZB + .018; jx, j0, j1 = .610, 1.440, 1.865
    def fundo(x, y): return V3(x, y, bz + .012 * max(0, y - 1.36))
    def lim(y): return xq(zp, y) - rq
    ysb = [y for y in ys if y < j0 - .03] + [j0]; pd = lambda ya, yb, xa, xb_, n=5: certo(P(M.grade(np.array([[fundo(lerp(xa(y), xb_(y), u), y) for u in np.linspace(0, 1, n)] for y in np.linspace(ya, yb, 6)]))), 2)
    m.add('pintura', vira(certo(P(M.grade(np.array([[fundo(u * lim(y), y) for u in np.linspace(-1, 1, 11)] for y in ysb]))), 2)), cor=tinta_(), ang=40); topo_ = lambda x: float(yR(bz, ZB) + np.interp(abs(x), RX[:, 0], RX[:, 1])) + .004; m.add('pintura', vira(certo(P(M.grade(np.array([[fundo(u * .735, lerp(j1, topo_(u * .735), q)) for u in np.linspace(-1, 1, 15)] for q in np.linspace(0, 1, 4)]))), 2)), cor=tinta_(), ang=40); m.par('pintura', vira(pd(j0, j1, lambda y: jx, lim)), cor=tinta_())
    cj = cantos([V3(-jx, j0, 0), V3(jx, j0, 0), V3(jx, j1, 0), V3(-jx, j1, 0)], .05, 5, True); cj = np.stack([cj[:, 0], cj[:, 1], bz + .012 * (cj[:, 1] - 1.36) - .004], 1); m.add('preto', varrer(cj, ret(.034, .018, .006, 2), (0, 0, -1), True), cor='#ffffff', ang=60)
    m.add('vidro', P(M.grade(np.array([[fundo(x, y) for x in np.linspace(-jx, jx, 5)] for y in np.linspace(j0, j1, 4)]))), ao=0); m.par('preto', cx(.022, j1 - j0, .014, .200, (j0 + j1) / 2, bz + .004, .003, 1, corte=0)); 
    # teto, calha, para-brisa com borracha, coluna da frente
    zt = np.concatenate([[.722, .700, .66, .60, .52, .42], np.linspace(.25, ZB + .27, 4 if k == 1 else 7), [ZB + .18, ZB + .10, ZB + .045, ZB + .022]]); G = np.array([[[s * x, float(yR(z, ZB)) + dy, z] for s, (x, dy) in [(-1, RX[i]) for i in range(len(RX) - 1, 0, -1)] + [(1, r) for r in RX]] for z in zt]); G[:, :, 2] -= np.where(G[:, :, 2] > .5, .034 * (G[:, :, 0] / .8) ** 2, 0)
    m.add('pintura', certo(P(M.painel(G, .012, .004, 2, lados='ud')), 1), cor=lambda V: np.stack([np.ones(len(V)), .10 + .10 * fbm(V, 3., 2), np.zeros(len(V))], 1), ang=40)
    zc2 = np.linspace(.66, ZB + .03, 14); cal = np.array([[.803, float(yR(z, ZB)) - .101, z] for z in zc2]); m.par('cromo', varrer(cal, ret(.013, .012, .003, 1), (1, 0, 0)), cor='#8e9094')
    U, tt = np.linspace(-1, 1, 15), np.linspace(0, 1, 8); m.add('vidro', certo(P(M.grade(np.array([[vPara(u, t) for u in U] for t in tt]))), 2), ao=0)
    ct = np.array([vPara(u, 0) for u in np.linspace(-1, 1, 22)] + [vPara(1, t) for t in np.linspace(0, 1, 12)[1:-1]] + [vPara(u, 1) for u in np.linspace(1, -1, 22)] + [vPara(-1, t) for t in np.linspace(1, 0, 12)[1:-1]]); nP = norm(V3(0, .60, .80)); m.add('preto', varrer(ct, ret(.032, .016, .005, 2), nP, True), ang=60); m.add('cromo', varrer(ct + nP * .0095, ret(.008, .008, .002, 1), nP, True), cor='#a8aaac')
    t = np.linspace(0, 1, 11); A = np.array([vPara(1, q) + V3(.008, .004, .004) for q in t]); zd = np.interp(t, [0, 1], [PF + .004, .690]); yd = np.interp(t, [0, 1], [1.372, 1.958]); B_ = np.stack([Gx(yd) + .020, yd, zd], 1)
    def ponte(A, B, ta, tb, n=6): s = np.linspace(0, 1, n)[:, None, None]; d = np.linalg.norm(B - A, axis=1)[:, None]; Ta, Tb = ta * d, tb * d; return (2 * s ** 3 - 3 * s ** 2 + 1) * A + (s ** 3 - 2 * s ** 2 + s) * Ta + (-2 * s ** 3 + 3 * s ** 2) * B + (s ** 3 - s ** 2) * Tb
    m.par('pintura', certo(P(M.painel(ponte(A, B_, norm(V3(.8, .05, .1)), norm(V3(.05, 0, -1))), .012, .004, 2, lados='ud')), 0), cor=tinta_(), ang=40)
    m.par('pintura', certo(P(M.grade(np.stack([[[float(X(1.10, 1.311)), 1.311, z], [lerp(float(X(1.1, 1.311)), .888, .7), 1.345, z], [.880, 1.372, z], [.80, 1.374, z]] for z in (1.235, 1.18, 1.12, PF + .004)]))), 1), cor=tinta_(), ang=40)
    # capo com dois vincos e a grade de plastico embaixo do para-brisa
    def capo(u, t): x = u * .789; z = lerp(1.318 + .030 * (1 - u * u), 2.522 - .012 * u * u, t); return V3(x, float(yT(z)) + .012 + .026 * (1 - u * u) + .010 * float(suave((.60 - abs(u)) / .055)) * (1 - .5 * t) - .052 * max(0, (t - .94) / .06) ** 2.2, z)
    hu = np.array([-1, -.97, -.90, -.80, -.70, -.635, -.600, -.565, -.53, -.40, -.2, 0, .2, .40, .53, .565, .600, .635, .70, .80, .90, .97, 1]); ht = np.concatenate([np.linspace(0, .90, 9), [.935, .96, .98, .992, 1]]); m.add('pintura', certo(P(M.painel(np.array([[capo(u, t) for u in hu] for t in ht]), .024, .005, 3)), 1), cor=lambda V: np.stack([np.ones(len(V)), .10 + .14 * fbm(V, 2.6, 7) + .25 * degrau(2.1, 2.6, V[:, 2]) * .4, np.zeros(len(V))], 1), ang=30)
    m.add('preto', certo(P(M.grade(np.array([[[x, lerp(1.362, 1.352, q) + .020 * (1 - (x / .8) ** 2), lerp(1.222, 1.345, q) + .040 * (1 - (x / .8) ** 2)] for x in np.linspace(-.80, .80, 15)] for q in (0, .5, 1)]))), 1)); m.add('fosco', junta(*[tab(.006, .008, .052, *(x, 1.366 + .019 * (1 - (x / .8) ** 2), 1.290 + .038 * (1 - (x / .8) ** 2))) for x in np.linspace(-.62, .62, 32)]), cor='#0c0b0b')
    for s, x0 in ((1, .10), (1, -.62)): # limpadores
        a, b = V3(x0, 1.386, 1.300), V3(x0 + .50, 1.402 + .012, 1.252); m.add('fosco', junta(tubo([a, lerp(a, b, .5) + V3(0, .014, .004), b], [.007, .006, .004], 6), mv(torno([(.016, 0), (.016, .02), (.010, .028), (0, .028)], 12), a - V3(0, .014, 0)), faixa([b + V3(-.23, -.010, .012), b, b + V3(.16, .000, -.010)], ret(.006, .014, .002, 1), (0, 1, .4))), cor='#1a1918')

    # ---- frente: friso pintado, grade, farois, lanternas de canto, para-choque
    yh = 1.262; m.add('pintura', tiraN([(1.196, .002), (1.205, .0), (1.232, .0), (1.250, .006), (yh, .022), (yh - .004, .10)], 0, 60), cor=tinta_(), ang=40); m.add('pintura', tiraN([(.735, .055), (.760, .018), (.800, .0), (.862, 0), (.874, .004), (.875, .05)], 0, 60), cor=tinta_(k=1.6), ang=40)
    m.add('preto', tiraN([(.866, .050), (1.202, .050)], 0, 60), ang=60)
    for y in (1.196, .876): C = NC(-.004, 46) + V3(0, y, 0); m.add('cromo', varrer(C, ret(.014, .016, .004, 1), foraN(C)), ang=60)
    gx = .505; m.add('fosco', junta(*[tab(.007, .300, .030, x, 1.036, nz(x) - .032) for x in np.linspace(-gx + .03, gx - .03, 25)]), cor='#1a1a1a'); L = [np.array([[x, y, nz(x) - .012] for x in np.linspace(-gx, gx, 15)]) for y in (.918, .962, 1.110, 1.154)]; m.add('cromo', junta(*[varrer(c, ret(.007, .020, .002, 1), (0, 0, 1)) for c in L]), ang=60)
    c = np.array([[x, 1.036, nz(x) - .002] for x in np.linspace(-gx, gx, 15)]); m.add('cromo', varrer(c, ret(.046, .022, .008, 3), (0, 0, 1)), ang=60); m.add('fosco', cx(.170, .050, .016, 0, 1.036, nz(0) + .006, .012, 3, corte=0), cor='#1c1a18'); m.add('cromo', quadroR(.166, .046, 0, 1.036, nz(0) + .014, .004, .004, .010), ang=60); m.add('cromo', junta(*[mv(letra_(t, .022, .004), (.0212 * (i - 3), 1.025, nz(0) + .0155)) for i, t in enumerate('NORVALE')]), ang=30)
    for s in (1, -1):
        x = s * .652; z = nz(x); a = -s * .036; Ry = ry(-a * -1); m.add('cromo', quadroR(.262, .150, x, 1.110, z - .010, .016, .026, .014, Ry), ang=60); m.add('farol', bojo(.246, .134, .012, x, 1.110, z - .016, Ry), cor='#ffffff', ang=70); m.add('cromo', quadroR(.262, .078, x, .938, z - .010, .012, .022, .010, Ry), ang=60); m.add('lampA', bojo(.250, .066, .008, x, .938, z - .014, Ry), ang=70)
        m.add('preto', cx(.262, .054, .02, x, 1.004, z - .030, .003, 1, corte=0, Rt=Ry))
    C = NC(.006, 300); C = C[C[:, 0] > .806]; N = foraN(C); L = certo(P(M.painel(np.stack([[c + V3(0, y, 0) for y in np.linspace(.892, 1.182, 6)] for c in C[::3]]), .03, .006, 3, 'udlr', True)), 0); m.par('lampA', L, ang=50)
    for y in (.985, 1.085): m.par('cromo', varrer(C[::4] + V3(0, y, 0) + N[::4] * .002, ret(.005, .006, .002, 1), N[::4]), ang=60)
    BC = lambda d=0., n=60: reamostra(cantos([V3(.962 - d, .615, 2.36), V3(.962 - d, .615, 2.742 - d), V3(0, .615, 2.796 - d), V3(-.962 + d, .615, 2.742 - d), V3(-.962 + d, .615, 2.36)], [0, .13, .5, .13, 0], 9), n); C = BC()
    S = np.array([[-.118, -.034], [-.112, -.008], [-.094, .004], [-.030, .012], [-.022, .004], [.022, .004], [.030, .012], [.094, .004], [.112, -.008], [.118, -.034], [.110, -.036], [.104, -.012], [0, -.004], [-.104, -.012], [-.110, -.036]]); m.add('cromo', cheio(varrer(C, S, foraN(C))), cor=lambda V: (1 - .35 * degrau(.60, .50, V[:, 1]) * (1 + ruido(V, 6)))[:, None].clip(.4, 1).repeat(3, 1), ang=50)
    m.add('fosco', varrer(BC(-.010, 40), ret(.036, .012, .004, 1), foraN(BC(0, 40))), cor=BO); C = BC(.05); m.add('fosco', varrer(C + V3(0, -.150, 0), ret(.110, .008, .003, 1), foraN(C)), cor='#171615'); m.par('fosco', cx(.07, .09, .30, .42, .60, 2.60, .006, 1, corte=0), cor=BO)
    m.par('tinta', tubo(catmull([V3(.36, .50, 2.66), V3(.36, .485, 2.76), V3(.36, .47, 2.80), V3(.36, .44, 2.79), V3(.36, .435, 2.74)], 4), .011, 7), cor='#5a1210'); m.add('fosco', cx(.330, .135, .010, 0, .622, 2.812, .006, 1, corte=0), cor='#191817')
    # ---- cacamba: parede de dentro, piso com frisos, caixa de roda, tampa, lanternas, para-choque de tras
    zi0, zi1 = zb - .030, Z0 + .045; ZI = np.linspace(zi0, zi1, 12); suj = sujo('#23211f', '#6d5a42', 6., .75, True)
    m.par('fosco', vira(certo(P(M.grade(np.array([[[.815, 1.345, z], [.800, 1.338, z], [.792, 1.318, z], [.790, 1.10, z], [.788, .880, z]] for z in ZI]))), 0)), cor=suj, ang=40); xs = np.concatenate([[c - .060, c - .050, c - .016, c - .006] for c in np.linspace(-.70, .77, 11)]); xs = np.clip(np.concatenate([[-.79], xs, [.79]]), -.79, .79); yh_ = lambda i: .880 + (.014 if 1 <= i <= len(xs) - 2 and (i - 1) % 4 in (1, 2) else 0)
    m.add('fosco', certo(P(M.grade(np.array([[[x, yh_(i), z] for i, x in enumerate(xs)] for z in ZI]))), 1), cor=suj, ang=30); m.add('fosco', certo(P(M.grade(np.array([[[x, y, zi0 + (.012 if (i // 2) % 2 else 0)] for i, x in enumerate(np.linspace(-.79, .79, 24))] for y in (.88, 1.10, 1.335)]))), 2), cor=suj, ang=30, )
    m.add('pintura', vira(certo(P(M.painel(np.array([[[x, y, zi0 + .026] for x in np.linspace(-.80, .80, 7)] for y in (.70, 1.0, 1.340)]), .03, .004)), 2)), cor=tinta_()); a = np.linspace(.28, pi - .28, 15); m.par('fosco', vira(certo(P(M.grade(np.array([[[x, YE + .565 * sin(q), ET + .60 * cos(q)] for q in a] for x in (.585, .60, .79)]))), 1)) if False else certo(P(M.grade(np.array([[[x, YE + r * sin(q), ET + (r + .035) * cos(q)] for q in a] for x, r in ((.578, .30), (.578, .535), (.592, .560), (.79, .565))]))), 1), cor=suj, ang=40)
    TW = .772; gt = lambda x, y: -.012 * float(suave((TW - .075 - abs(x)) / .022)) * float(suave((y - .775) / .022)) * float(suave((1.262 - y) / .022)); tx = np.array([-TW, -.735, -.705, -.690, -.675, -.45, -.2, 0, .2, .45, .675, .690, .705, .735, TW]); ty = np.array([.700, .745, .770, .785, .800, .95, 1.10, 1.232, 1.247, 1.262, 1.285, 1.318]); G = np.array([[[x, y, Z0 - .010 - gt(x, y)] for x in tx] for y in ty])
    m.add('pintura', vira(certo(P(M.painel(G, .040, .008, 3)), 2)), cor=lambda V: np.stack([np.ones(len(V)), np.clip(.45 + .35 * fbm(V, 2.4, 1), 0, 1), np.zeros(len(V))], 1), ang=30); m.add('fosco', certo(P(M.painel(np.array([[[x, y, Z0 + .044] for x in np.linspace(-.77, .77, 5)] for y in (.880, 1.1, 1.318)]), .03, .004)), 2), cor=suj); m.add('fosco', cx(.190, .060, .012, 0, 1.262, Z0 - .012, .008, 2, corte=0), cor=BO); m.add('cromo', mv(cx(.130, .026, .014, 0, 0, 0, .006, 2, corte=0), (0, 1.266, Z0 - .022)), ang=60)
    m.add('tinta', junta(*[mv(letra_(t, .108, .005), (-.172 * (i - 3), .915, Z0 + .0005), ry(pi)) for i, t in enumerate('NORVALE')]), cor=sujo('#cfcabd', '#6d5a42', 7., .55, True), ang=30) # a marca na tampa
    m.par('fosco', varrer(np.array([[.857, 1.352, z] for z in np.linspace(zb - .03, Z0 + .03, 10)]), ret(.090, .012, .005, 2), (0, 1, 0)), cor='#1a1918')
    # poste de tras: chapa e lanterna vermelha com re branca
    cp = lambda d, y: reamostra(cantos([V3(.786, y, Z0 - .010), V3(float(X(Z0, y)) + d, y, Z0 - .010), V3(float(X(Z0, y)) + d, y, Z0 + .004)], [0, .030, 0], 6), 12); m.par('pintura', vira(certo(P(M.grade(np.stack([cp(0, y) for y in np.concatenate([linhas(.560, 1.345, .02, 8), [1.345]])]))), 2)), cor=tinta_(k=1.3), ang=40)
    for y0, y1, mt in ((.838, 1.010, 'lampV'), (1.014, 1.088, 'lampR'), (1.092, 1.224, 'lampV')): m.par(mt, vira(certo(P(M.painel(np.stack([np.concatenate([cp(.004, y)[1:] + V3(0, 0, -.012), cp(.004, y)[-1:] + V3(0, 0, .055)]) for y in np.linspace(y0, y1, 4)]), .014, .005, 3)), 2)), ang=50)
    m.par('cromo', vira(certo(varrer(np.concatenate([[V3(.800, .830, Z0 - .016), V3(.905, .830, Z0 - .016)], [V3(.905, 1.232, Z0 - .016), V3(.800, 1.232, Z0 - .016)]]), ret(.007, .008, .002, 1), (0, 0, -1), True), 2)), ang=60)
    m.add('cromo', cx(1.840, .150, .012, 0, .625, Z0 - .170, .005, 2, corte=.3), cor=sujo('#ffffff', '#6a5a44', 5., .7), ang=50); m.add('cromo', cx(1.840, .012, .150, 0, .700, Z0 - .100, .005, 2, corte=.3), cor='#d0d0d0', ang=50); m.par('cromo', cx(.012, .150, .150, .915, .625, Z0 - .100, .005, 2, corte=0), ang=50); m.par('fosco', cx(.52, .008, .105, .58, .708, Z0 - .100, .003, 1, corte=0), cor=BO); m.add('fosco', cx(.340, .145, .010, 0, .622, Z0 - .178, .008, 2, corte=0), cor='#191817'); m.add('ferrugem2', junta(cx(.10, .06, .16, 0, .500, Z0 - .13, .008, 1, corte=0), mv(esfera(.026, 14, 9), (0, .575, Z0 - .235)), mv(torno([(.018, 0), (.012, .02), (.012, .05)], 12), (0, .52, Z0 - .235)), cx(.08, .02, .09, 0, .515, Z0 - .235, .005, 1, corte=0)), cor='#4a4440')
    # portinha do tanque, antena, frisos de borracha na lateral
    m.add('pintura', certo(P(M.painel(np.array([[[float(X(z, y)) + .003, y, z] for y in np.linspace(.96, 1.10, 5)] for z in np.linspace(zb - .20, zb - .34, 5)]), .008, .006, 3)), 0), cor=tinta_()) if k == 1 else None
    m.add('cromo', junta(tubo([V3(-.835, 1.35, 1.36), V3(-.835, 1.42, 1.352)], [.010, .006], 8), tubo([V3(-.835, 1.42, 1.352), V3(-.835, 2.02, 1.21)], [.0026, .0018], 5)), ang=60)
    fr = lambda z0, z1, n: m.par('fosco', varrer(np.array([[float(X(z, .800, (ZF, ET))) + .004, .800, z] for z in np.linspace(z0, z1, n)]), ret(.030, .012, .004, 2), (1, 0, 0)), cor='#1b1a19')
    fr(2.44, ZF + .47, 5); fr(ZF - .47, PF + .010, 4)
    if zp - ZB > .10: fr(zp - .01, ZB + .11, 4)
    if zb - .03 > ET + .50: fr(zb - .015, ET + .47, 5)
    fr(ET - .47, Z0 + .02, 5)
    # por baixo: longarinas, eixos, tanque, escapamento, para-barro
    m.par('ferro', cx(.07, .12, 4.6 if k == 1 else 5.0, .43, .50, .02 if k == 1 else -.14, .008, 1, corte=.8), cor='#1c1a18'); ex = lambda z: junta(mv(torno([(.036, -.78), (.036, -.12), (.10, -.07), (.125, 0), (.10, .07), (.036, .12), (.036, .78)], 12, 'x'), (0, YE, z)), mv(torno([(.09, 0), (.12, .03), (.11, .08), (.05, .10), (0, .10)], 14, 'z'), (0, YE, z + .05)))
    m.add('ferro', junta(ex(ET), ex(ZF), tubo([V3(0, .43, ET + .10), V3(0, .47, .30)], .035, 10), cx(.44, .20, .72, -.60 + .0, .46, .35, .03, 2, corte=.3)), cor=ferro_velho('#26231f', '#3a2414', '#1a1612', .6), ang=50); m.par('ferro', faixa([V3(.52, .50, ET + .55), V3(.52, .40, ET + .25), V3(.52, .365, ET), V3(.52, .40, ET - .25), V3(.52, .50, ET - .50)], ret(.055, .035, .004, 1), (0, 1, 0)), cor='#201c19')
    m.add('ferro', junta(tubo([V3(-.30, .40, .9), V3(-.30, .38, .2), V3(-.34, .38, ET + .7)], .024, 9), mv(torno([(.03, 0), (.085, .02), (.085, .48), (.03, .50)], 14, 'z'), (-.34, .385, ET + .56 - .36)) if k == 1 else mv(torno([(.03, 0), (.085, .02), (.085, .48), (.03, .50)], 14, 'z'), (-.32, .385, -.9)), tubo(catmull([V3(-.36, .40, ET + .55), V3(-.50, .56, ET + .10), V3(-.62, .52, ET - .30), V3(-.70, .44, Z0 + .10), V3(-.72, .42, Z0 - .02)], 4), .024, 9)), cor=ferro_velho('#4a443c', '#5a3a1e', '#2a2018', .7), ang=50)
    m.add('fosco', cx(1.70, .02, 1.30, 0, .66, 1.90, .004, 1, corte=.5), cor='#0d0c0b'); m.par('fosco', certo(P(M.grade(np.array([[[x, YE + .555 * sin(q), c + .555 * cos(q)] for q in np.linspace(-.12, pi + .12, 17)] for x in (.50, .90)]))), 1), cor='#12100e', ang=40) if False else None
    for c in (ZF, ET): q = np.array([[[x, YE + .530 * sin(a_), c + .530 * cos(a_)] for a_ in np.linspace(-.10, pi + .10, 17)] for x in (.46, .70, .905)]); m.par('fosco', vira(certo(P(M.grade(q)), 1)), cor='#15120f', ang=50)
    m.par('fosco', cx(.26, .30, .008, .80, .46, ET - .56, .003, 1, corte=.2), cor='#141312')
    m.par('fosco', cx(.90, .02, zb - Z0 - .1, .45, .855, (zb + Z0) / 2, .004, 1, corte=.6), cor='#100f0e')
    for i, (z0, z1) in enumerate(T['port']): porta(Motorista(m) if i == 0 else m, z0, z1, i, k)
    return m

class Motorista: # a porta do motorista (x > 0) vai para o grupo que abre (dobradica na frente); a do carona, espelhada, fica parada
    def __init__(s, m): s.m = m; m.pontos['portaE'] = (.925, .95, PF + .022)
    def par(s, mat, peca, **k): peca = P(peca); s.m.add(mat, peca, g='portaE', **k); s.m.add(mat, esp(peca), **k)
    def add(s, mat, peca, **k): s.m.add(mat, peca, g='portaE', **k)
def porta(m, z0, z1, i, k): # porta por fora: chapa, moldura da janela, borracha, vidros, macaneta, friso; a da frente tem espelho grande e quebra-vento
    zs = np.linspace(z0, z1, 15 if i == 0 else 9); ys = np.concatenate([linhas(.600, 1.345, .034, 8)]); m.par('pintura', certo(P(M.painel(np.array([[[float(X(z, y)), y, z] for y in ys] for z in zs]), .030, .0045, 3, lados='udl')), 0), cor=tinta_(), ang=30)
    a = np.linspace(0, pi / 2, 5); x0 = float(X(0, 1.311)); G = np.array([[[x0 - .034 * (1 - cos(q)) - .002 * j, 1.311 + .034 * sin(q), z] for j, q in enumerate(a)] + [[.884, 1.352, z], [.878, 1.366, z], [.862, 1.366, z]] for z in zs]); m.par('pintura', certo(P(M.grade(G)), 0), cor=tinta_(), ang=40)
    fz = z0 - .012; tz = z1 + .012; J_ = janela(fz - .012, tz + .012, .668 if i == 0 else None); jp = reamostra(J_, 44); c = naG(jp, .006); m.par('pintura', varrer(c, ret(.046, .034, .007, 2), nG), cor=tinta_(), ang=40); ji = reamostra(janela(fz - .034, tz + .036, .668 - .022 if i == 0 else None) - V3(0, .020, 0) * (np.arange(len(J_)) > -1)[:, None], 44) if False else jp
    m.par('fosco', varrer(naG(jp, -.004) , ret(.066, .010, .003, 1), nG), cor=BO); cj = np.array([[z, 1.366, 0] for z in np.linspace(fz, tz, 12)]); m.par('cromo', varrer(naG(cj, .008), ret(.014, .010, .003, 1), nG), cor='#a8aaac', ang=60)
    m.par('vidro', vidroJ(janela(fz - .012, tz + .012, .668 if i == 0 else None), -.004), ao=0)
    if i == 0: dv = np.array([[.800, 1.362, 0], [.800, 1.56, 0], [.800, 1.755, 0]]); m.par('cromo', varrer(naG(dv, .002), ret(.016, .022, .004, 2), nG), cor='#8e9094', ang=60)
    zh = z1 + .150; xh = float(X(zh, 1.235)); m.par('cromo', junta(cx(.022, .060, .170, xh + .002, 1.238, zh, .006, 2, corte=0), varrer(catmull([V3(xh + .004, 1.250, zh + .070), V3(xh + .030, 1.248, zh + .050), V3(xh + .034, 1.248, zh), V3(xh + .030, 1.248, zh - .050), V3(xh + .004, 1.250, zh - .070)], 4), ret(.030, .010, .004, 2), (1, 0, 0))), ang=60); m.par('cromo', mv(torno([(.011, 0), (.011, .006), (.008, .008), (0, .008)], 12, 'x'), (float(X(zh, 1.10)) - .002, 1.120, zh + .02)), ang=60)
    m.par('fosco', varrer(np.array([[float(X(z, .800)) + .004, .800, z] for z in np.linspace(z0 - .010, z1 + .010, 8)]), ret(.030, .012, .004, 2), (1, 0, 0)), cor='#1b1a19'); m.par('cromo', varrer(np.array([[float(X(z, .800)) + .0110, .800, z] for z in np.linspace(z0 - .012, z1 + .012, 8)]), ret(.007, .008, .002, 1), (1, 0, 0)), ang=60)
    if i == 0: # o corte da porta (aparece com ela aberta): atras, na frente e embaixo
        yb = np.concatenate([linhas(.603, 1.345, .034, 8), [1.366]]); e = lambda z: certo(P(M.grade(np.array([[[lerp(.850, float(X(z, min(y, 1.311))) - .003, u), y, z] for u in (0, .5, 1)] for y in yb]))), 2)
        m.add('pintura', vira(e(z1 + .003)), cor=tinta_(), ang=30); m.add('pintura', e(z0 - .003), cor=tinta_(), ang=30); m.add('pintura', vira(certo(P(M.grade(np.array([[[lerp(.850, float(X(z, .603)) - .003, u), .603, z] for u in (0, .5, 1)] for z in zs]))), 1)), cor=tinta_(), ang=30)
        m.add('cromo', junta(cx(.050, .085, .006, .895, 1.02, z1 - .001, .002, 1, corte=0), mv(torno([(.009, 0), (.009, .022), (.013, .024), (.013, .030), (0, .030)], 10, 'z'), (.897, 1.02, z1 - .001), rx(pi))), cor='#8a8c8e', ang=60)
    if i == 0: # espelho de fora: carcaca cromada em dois bracos, virada para os olhos do motorista
        RE = rx(.13) @ ry(.29)
        zm = .880; m.par('cromo', junta(tubo(catmull([V3(.890, 1.395, zm + .02), V3(.960, 1.420, zm + .015), V3(1.045, 1.440, zm)], 5), .009, 8), tubo(catmull([V3(.850, 1.600, zm - .03), V3(.940, 1.615, zm - .01), V3(1.045, 1.600, zm)], 5), .008, 8), cx(.020, .060, .070, .893, 1.392, zm + .02, .006, 1, corte=0)), ang=60)
        q = superf(lambda u, v: (lambda a_, b_: V3(.092 * np.sign(cos(a_)) * abs(cos(a_)) ** .32 * cos(b_) ** .45, .140 * np.sign(sin(a_)) * abs(sin(a_)) ** .32 * cos(b_) ** .45, .048 * sin(b_)))(u * 2 * pi, v * pi / 2), 33, 7); m.par('cromo', mv(certo(q, 2), (1.080, 1.520, zm), RE), ang=50); m.par('fosco', mv(quadroR(.180, .276, 0, 0, 0, .008, .012, .022), V3(1.080, 1.520, zm) + RE @ V3(0, 0, -.001), RE), cor=BO); m.par('espelho', mv(vira(retg(.174, .268)), V3(1.080, 1.520, zm) + RE @ V3(0, 0, -.004), RE), ao=0)

def pkC1(): m = Movel('pkC1', chao=0, alc=.55); return casca(m, 1)
def pkC2(): m = Movel('pkC2', chao=0, alc=.55); return casca(m, 2)

# ---------------------------------------------------------------- por dentro
HUB, AV = V3(.42, 1.425, .545), .52; nV = V3(0, sin(AV), -cos(AV)); RV_ = np.stack([V3(-1, 0, 0), V3(0, cos(AV), sin(AV)), nV], 1)    # volante: centro, inclinacao; plano (x para a direita do motorista, y para cima)
VI, VI2, TA, PRE = '#3b3026', '#241e19', '#6a5642', '#141210'
def roda_(m, q, **k): m.add(k.pop('mat'), mv(q, HUB, RV_), g='volante', **k)
def banco_(m, x, z, w, y=1.020, cab=True, cor=VI, meio=.66, n=1.): # assento e encosto de vinil com o meio de tecido
    q = lambda a: max(5, int(a * n))
    m.add('couro', mv(almofadao(w, .180, .545, .055, q(18), q(14), 1, .003, .006), (x, y - .092, z), rx(-.045)), cor=cor, ang=60); m.add('pano', mv(almofadao(w * meio, .060, .450, .028, q(16), q(12), 3, .004, .004), (x, y - .004, z + .012), rx(-.045)), cor='#ffffff', ang=60)
    m.add('preto', cx(w - .05, .150, .46, x, .775, z - .01, .012, 1, corte=.3)); Rb = rx(pi / 2 - .155); c = V3(x, y + .325, z - .345); m.add('couro', mv(almofadao(w, .145, .680, .055, q(18), q(16), 5, .003, .008), c, Rb), cor=cor, ang=60); m.add('pano', mv(almofadao(w * meio, .050, .560, .024, q(16), q(14), 7, .004, .004), c + Rb @ V3(0, .056, .010), Rb), cor='#ffffff', ang=60)
    for t in (-.10, .10): m.add('couro', mv(varrer(np.array([[-w * meio / 2 + .012, .084, t], [0, .092, t], [w * meio / 2 - .012, .084, t]]), circ(.0042, 6), (0, 1, 0)), c + Rb @ V3(0, 0, 0), Rb), cor=VI2)
    if cab: m.add('couro', mv(almofadao(.275, .105, .180, .040, q(14), q(10), 9, .003, .004), c + Rb @ V3(0, .012, -.455), Rb), cor=cor, ang=60); m.add('inox', junta(*[tubo([c + Rb @ V3(s * .065, 0, -.325), c + Rb @ V3(s * .065, .004, -.385)], .0065, 8) for s in (-1, 1)]), ang=60)
def forroPorta(m, z0, z1, i, fino=True): # painel da porta por dentro (lado do motorista e, espelhado, o outro)
    zs = np.linspace(z0 - .012, z1 + .012, 17 if i == 0 else 11); xi = lambda y, z: .846 - .004 * sin(pi * (z - z1) / (z0 - z1))
    def fx(l, mat, cor, rel, **k): m.par(mat, vira(certo(P(M.grade(np.array([[[xi(y, z) - d - rel * 0, y, z] for y, d in l] for z in zs]))), 0)), cor=cor, ang=50, **k)
    fx([(1.372, -.022), (1.374, -.006), (1.366, .010), (1.345, .020), (1.30, .024), (1.25, .022), (1.222, .014), (1.214, .002)], 'couro', VI2, 0); fx([(1.214, .000), (1.15, .001), (1.04, .001), (.990, .000)], 'estofo', TA, 0); fx([(.990, .001), (.984, .010), (.966, .014), (.90, .013), (.80, .010), (.70, .004), (.655, -.004)], 'couro', VI, 0)
    for y in (1.214, .988): m.par('inox', varrer(np.array([[xi(y, z) - .012, y, z] for z in zs]), ret(.008, .006, .002, 1), (-1, 0, 0)), ang=60)
    zm, L = lerp(z0, z1, .60), abs(z0 - z1); a, b = zm + L * .26, zm - L * .24; ab = np.array([[xi(1.09, z) - .040 * sin(pi * u) ** .30, 1.095 + .008 * sin(pi * u), z] for u, z in zip(np.linspace(.004, .996, 14), np.linspace(a, b, 14))]); m.par('couro', varrer(ab, ret(.058, .066, .022, 4), (-1, 0, 0), esc=np.array([.35, .72, .92] + [1] * 8 + [.92, .72, .35])), cor=VI2, ang=60)
    zh = z0 - .30 * L if i == 0 else z0 - .28 * L; m.par('inox', junta(cx(.010, .046, .120, xi(1.17, zh) - .003, 1.168, zh, .006, 2, corte=0), varrer(catmull([V3(xi(1.17, zh) - .008, 1.170, zh + .036), V3(xi(1.17, zh) - .026, 1.170, zh + .022), V3(xi(1.17, zh) - .030, 1.170, zh - .020), V3(xi(1.17, zh) - .026, 1.170, zh - .044)], 4), ret(.020, .006, .0025, 2), (-1, 0, 0))), ang=60)
    zc = zm + .02; yc = .935; xo = xi(yc, zc) - .014; m.par('inox', junta(mv(torno([(.027, 0), (.027, .008), (.018, .014), (0, .015)], 18, 'x'), (xo, yc, zc), None, (-1, 1, 1)), varrer(catmull([V3(xo - .012, yc, zc), V3(xo - .022, yc + .030, zc - .030), V3(xo - .026, yc + .062, zc - .062)], 4), ret(.016, .007, .003, 2), (-1, 0, 0))), ang=60); m.par('preto', mv(tubo([[0, 0, 0], [-.012, 0, 0], [-.036, 0, 0]], [.010, .013, .011], 12), (xo - .026, yc + .062, zc - .062)), ang=60)
    if i == 0:
        zf, yf = z0 - .24, .800; m.par('preto', mv(torno([(.082, 0), (.082, .008), (.074, .012), (.070, .008), (.030, .010), (0, .011)], 30, 'x'), (xi(yf, zf) - .008, yf, zf), None, (-1, 1, 1)), ang=50)
        if fino: m.par('fosco', junta(*[varrer(np.array([[xi(yf, zf) - .0195, yf + r * cos(q), zf + r * sin(q)] for q in np.linspace(0, 2 * pi, 24, endpoint=False)]), ret(.004, .003, .001, 1), (-1, 0, 0), True) for r in (.020, .038, .056)]), cor='#2a2826')
        pz = np.linspace(z0 - .40, z1 + .10, 12); G = np.array([[[xi(y, z) - .018 - d * sin(pi * u) ** .35, y, z] for y, d in ((.700, .0), (.705, .030), (.80, .036), (.868, .040), (.874, .034), (.868, .026))] for u, z in zip(np.linspace(.002, .998, 12), pz)]); m.par('couro', vira(certo(P(M.grade(G)), 0)), cor=VI2, ang=60)
        m.par('fosco', junta(cx(.026, .012, .130, .838, 1.060, zm + .30, .004, 1, corte=0)), cor=PRE)
def dentro(m, k):
    fino = k == 2; T = TIPO[k]; ZB = T['ZB']; carp = sujo('#37302a', '#6d5a42', 5., .55); xs = np.linspace(-.85, .85, 23); chao_ = lambda x, z: .700 + .135 * exp(-(x / .165) ** 4) * float(suave((z + .75) / .5))
    zz = np.concatenate([np.linspace(ZB + .02, .96, 9 if k == 1 else 14), [1.02, 1.09, 1.16, 1.21, 1.24]]); alto = lambda z: float(np.interp(z, [.98, 1.02, 1.16, 1.21, 1.24], [0, .012, .16, .26, .46])); m.add('feltro', certo(P(M.grade(np.array([[[x, max(chao_(x, z), .70 + alto(z)) + (alto(z) if alto(z) > 0 and chao_(x, z) > .72 else 0) * .5, z] for x in xs] for z in zz]))), 1), cor=carp, ang=50)
    m.par('feltro', vira(certo(P(M.grade(np.array([[[.852, y, z] for y in (.60, .67, .74)] for z in np.linspace(ZB + .02, 1.24, 8)]))), 0)), cor=carp); m.par('couro', vira(certo(P(M.grade(np.array([[[.850, y, z] for y in (.70, .95, 1.20, 1.40)] for z in (PF - .01, 1.15, 1.25)]))), 0)), cor=VI2)
    tap = lambda x, z, w, d: m.add('fosco', junta(cx(w, .012, d, x, chao_(x, z) + .012, z, .005, 1, corte=.3), *[tab(w - .06, .004, .010, x, chao_(x, z) + .019, z - d / 2 + .05 + j * .030) for j in range(int((d - .08) / .030) if fino else 0)]), cor=sujo('#151412', '#6d5a42', 7., .45)); tap(.47, .66, .52, .50); tap(-.47, .66, .52, .50)
    if k == 2: tap(.47, -.42, .50, .30); tap(-.47, -.42, .50, .30)
    # ---- painel
    sec = catmull(np.array([[1.262, 1.366], [1.15, 1.428], [1.02, 1.472], [.90, 1.492], [.835, 1.489], [.797, 1.474], [.785, 1.454], [.796, 1.436]]), 3); xd = np.concatenate([[-.848, -.838, -.81], np.linspace(-.70, .70, 13), [.81, .838, .848]]); m.add('couro', certo(P(M.grade(np.array([[[x, y - .012 * (abs(x) / .85) ** 6 - (.010 if abs(x) > .845 else 0), z + .012 * (abs(x) / .85) ** 6] for z, y in sec] for x in xd]))), 1), cor=VI2, ang=60)
    fc = lambda y: float(np.interp(y, [1.225, 1.27, 1.36, 1.436], [.822, .830, .828, .812])); m.add('verniz', vira(certo(P(M.grade(np.array([[[x, y, fc(y)] for y in (1.225, 1.27, 1.32, 1.36, 1.40, 1.436)] for x in np.linspace(-.845, .845, 23)]))), 2)), cor='#2c2620', ang=50)
    s2 = catmull(np.array([[.822, 1.226], [.796, 1.219], [.778, 1.198], [.784, 1.170], [.83, 1.148], [.95, 1.138], [1.12, 1.134]]), 3); m.add('couro', vira(certo(P(M.grade(np.array([[[x, y, z] for z, y in s2] for x in xd]))), 1)), cor=VI, ang=60); m.add('inox', varrer(np.array([[x, 1.2285, .8175] for x in np.linspace(-.84, .84, 12)]), ret(.006, .005, .0015, 1), (0, 0, -1)), ang=60)
    def saida(x, y, w, h): # saida de ar com aletas
        z = fc(y); m.add('preto', mv(vira(retg(w, h)), (x, y, z - .0015))); m.add('verniz', mv(quadroR(w + .012, h + .012, 0, 0, 0, .009, .014, .006), (x, y, z - .004)), cor='#1b1815', ang=60)
        if fino: m.add('verniz', junta(*[tab(w - .006, .0025, .012, x, y - h / 2 + .010 + j * .0115, z - .006, None, rx(.45)) for j in range(int((h - .012) / .0115) + 1)], *[tab(.003, h - .006, .006, x + (j - 1) * w / 3.2, y, z - .003) for j in range(3)]), cor='#211d19')
    for x in (.770, -.770): saida(x, 1.372, .110, .072)
    saida(-.165, 1.372, .100, .072)
    # mostradores: capuz em cima do painel, na frente do motorista
    def arco(z, w, h, y0=1.400, r=.045): return np.array([[.42 + p[0], p[1], z] for p in reamostra(cantos([V3(w / 2, y0, 0), V3(w / 2, h, 0), V3(-w / 2, h, 0), V3(-w / 2, y0, 0)], [0, r, r, 0], 6), 26)])
    m.add('couro', certo(P(M.grade(np.stack([arco(.800, .452, 1.522, 1.392, .03), arco(.745, .468, 1.533, 1.392, .035), arco(.7335, .480, 1.538, 1.392, .04), arco(.733, .492, 1.545, 1.392), arco(.742, .502, 1.551, 1.392), arco(.82, .512, 1.552, 1.40), arco(.92, .520, 1.538, 1.42), arco(1.00, .54, 1.510, 1.44), arco(1.06, .56, 1.462, 1.44)]))), 1), cor=VI2, ang=60); m.add('preto', vira(certo(P(M.grade(np.array([[[.42 + u * .228, y, .806] for u in np.linspace(-1, 1, 5)] for y in (1.385, 1.45, 1.524)]))), 2))); m.add('preto', cx(.46, .012, .070, .42, 1.390, .772, .004, 1, corte=0))
    # radio (a tela e do jogo), comandos do ar, isqueiro, cinzeiro, porta-luvas, alca do carona
    m.add('verniz', cx(.224, .180, .016, 0 + .035, 1.335, .822, .008, 2, corte=0), cor='#1a1714', ang=60); m.add('inox', mv(quadroR(.205, .092, 0, 0, 0, .005, .006, .006), (.035, 1.378, .8125)), ang=60)
    for i, x in enumerate((-.030, .035, .100)): m.add('fosco', mv(torno([(.021, 0), (.020, .012), (.017, .020), (0, .021)], 20, 'z'), (x, 1.286, .815), rx(pi)), cor='#26221e', ang=50); m.add('inox', junta(tab(.003, .015, .003, x, 1.292, .7935), mv(torno([(.0225, 0), (.0225, .003)], 20, 'z'), (x, 1.286, .815), rx(pi))), ang=60)
    m.add('inox', mv(torno([(.011, 0), (.011, .014), (.008, .017), (0, .017)], 14, 'z'), (-.105, 1.262, fc(1.262)), rx(pi)), ang=60); m.add('verniz', cx(.110, .040, .010, -.165, 1.292, fc(1.29) - .003, .005, 2, corte=0), cor='#211c18', ang=60); m.add('inox', cx(.040, .007, .010, -.165, 1.302, fc(1.29) - .010, .003, 1, corte=0), ang=60)
    m.add('verniz', cx(.450, .172, .012, -.480, 1.330, .8235, .010, 3, corte=.2), cor='#312921', ang=60); m.add('inox', cx(.050, .022, .010, -.480, 1.392, .8145, .005, 2, corte=0), ang=60); m.add('preto', cx(.012, .008, .004, -.480, 1.392, .809, .002, 1, corte=0)); m.add('couro', tubo(catmull([V3(-.66, 1.452, .800), V3(-.655, 1.446, .757), V3(-.60, 1.444, .748), V3(-.48, 1.444, .746), V3(-.36, 1.444, .748), V3(-.305, 1.446, .757), V3(-.30, 1.452, .800)], 4), .0125, 10), cor=VI2, ang=60)
    m.add('inox', junta(mv(torno([(.015, 0), (.013, .016), (0, .017)], 14, 'z'), (.690, 1.290, fc(1.29)), rx(pi)), mv(torno([(.010, 0), (.010, .012), (0, .013)], 12, 'z'), (.735, 1.290, fc(1.29)), rx(pi))), ang=60)
    # coluna, chave com chaveiro, alavancas, volante
    col = lambda s: HUB - nV * s; up = V3(0, cos(AV), sin(AV)); m.add('ferro', tubo([col(.02), col(.62)], .020, 12), cor='#1c1a18'); m.add('verniz', loft([col(.040), col(.050), col(.10), col(.20), col(.31)], [.096, .106, .118, .118, .110], [.096, .106, .116, .114, .106], 28 if fino else 14, 4., (1, 0, 0)), cor='#231e1a', ang=50)
    a = col(.115); m.add('inox', junta(mv(torno([(.017, 0), (.017, .010), (.013, .013), (0, .010)], 18, 'x'), a + V3(-.058, .004, 0), None, (-1, 1, 1)), cx(.022, .022, .0025, a[0] - .082, a[1] + .004, a[2], .001, 1, corte=0)), ang=60); m.add('inox', varrer(np.array([[a[0] - .092, a[1] - .014 + .015 * cos(q), a[2] + .015 * sin(q)] for q in np.linspace(0, 2 * pi, 16, endpoint=False)]), circ(.0012, 5), (1, 0, 0), True)); m.add('madeira', cx(.007, .062, .026, a[0] - .092, a[1] - .060, a[2], .003, 2, corte=0), cor='#a8804c')
    p0 = col(.085); m.add('preto', junta(tubo(catmull([p0 + V3(.05, .012, 0), p0 + V3(.12, .022, -.012), p0 + V3(.185, .034, -.026)], 4), [.0045] * 8 + [.0050], 8), tubo([p0 + V3(.180, .033, -.025), p0 + V3(.222, .041, -.034)], [.0075, .0090], 12)), ang=60); m.add('inox', tubo(catmull([p0 + V3(-.05, .030, .01), p0 + V3(-.12, .060, -.005), p0 + V3(-.185, .085, -.030)], 5), .0055, 8), ang=60); m.add('preto', mv(esfera(.018, 16, 11), p0 + V3(-.192, .088, -.034), s=(1, 1.25, 1)), ang=60)
    m.pontos['volante'] = tuple(HUB); an = np.linspace(0, 2 * pi, 64 if fino else 28, endpoint=False); roda_(m, varrer(np.array([[cos(q) * .195, sin(q) * .195, 0] for q in an]), circ(.0145, 12 if fino else 7), (0, 0, 1), True, esc=np.array([1 + (.045 * abs(cos(16 * q)) if fino else 0) for q in an])), mat='couro', cor='#1f1a16', ang=60)
    for q in (0, pi, 1.5 * pi - .42, 1.5 * pi + .42): roda_(m, varrer(np.array([[r_ * cos(q), r_ * sin(q), z] for r_, z in ((.030, .006), (.075, .002), (.125, -.004), (.188, -.002))]), ret(.034, .010, .004, 2), (0, 0, 1), esc=np.array([[1.5, 1], [1.15, 1], [.9, 1], [.85, 1]])), mat='inox', cor='#4a4742', ang=60)
    roda_(m, bojo(.170, .108, .026, 0, .004, .012), mat='couro', cor='#241e19', ang=60); roda_(m, mv(extruda(rret(.170, .108, .022, 5), .034, .008), (0, .004, 0)), mat='couro', cor='#1c1814', ang=60); roda_(m, mv(quadroR(.052, .020, 0, 0, 0, .004, .004, .006), (0, .008, .0385)), mat='inox', ang=60)
    # pedais, freio de pe, abertura do capo
    pd = lambda x, y, z, w, h, r_: (m.add('fosco', junta(cx(w, h, .014, x, y, z, .004, 1, corte=0, Rt=rx(-.55)), *[mv(tab(w - .012, .003, .004, 0, (j - 1.5) * h / 4.6, -.009), (x, y, z), rx(-.55)) for j in range(4)]), cor='#161412'), m.add('ferro', tubo([V3(x, y + .01, z + .01), V3(x, y + .16, z + .075), V3(x, y + .34, z + .10)], .008, 7), cor='#2a2724')); pd(.395, .870, .965, .105, .062, 0); pd(.270, .840, .985, .056, .130, 0); pd(.700, .930, 1.000, .070, .045, 0)
    # bancos: 40/20/40, o do meio com o apoio de braco abaixado e porta-copos com o cafe
    nb = 1. if fino else .55; ZS = .195; banco_(m, .425, ZS, .610, n=nb); banco_(m, -.425, ZS, .610, n=nb); banco_(m, 0, ZS, .205, 1.010, False, VI2, .62, nb * .8); m.add('couro', cx(.186, .105, .420, 0, 1.145, .210, .030, 4 if fino else 2, corte=.1), cor=VI2, ang=60); m.add('preto', mv(torno([(0, .004), (.036, .004), (.038, .050), (.044, .054), (.044, .046)], 22), (0, 1.150, .350))); m.add('tinta', mv(torno([(.027, 0), (.029, .002), (.037, .098), (.0385, .100), (.0385, .103), (.036, .103)], 24), (0, 1.156, .350)), cor=lambda V: np.where(((V[:, 1] > 1.185) & (V[:, 1] < 1.225))[:, None], srgb('#5a7a4a')[None], srgb('#e6dfd0')[None]), ang=50); m.add('verniz', mv(torno([(.0395, .102), (.0400, .108), (.037, .112), (.034, .110), (0, .110)], 24), (0, 1.156, .350)), cor='#1a1614', ang=50)
    for i, (z0, z1) in enumerate(T['port']): forroPorta(Motorista(m) if i == 0 else m, z0, z1, i, fino)
    # teto, quebra-sol, luz, espelho de dentro, forro das colunas, cintos
    zt = np.linspace(.690, ZB + .04, 9 if k == 1 else 13); xt = np.array([-.775, -.75, -.70, -.60, -.4, -.2, 0, .2, .4, .60, .70, .75, .775]); G = np.array([[[x, float(yR(z, ZB)) + float(np.interp(abs(x), RX[:, 0], RX[:, 1])) - .030 - .010 * (abs(x) / .775) ** 8, z - (.034 * (x / .8) ** 2 if z > .6 else 0)] for x in xt] for z in zt]); G0 = G[0] + V3(0, -.062, .022); m.add('forro', vira(certo(P(M.grade(np.concatenate([[G0], [lerp(G0, G[0], .5) + V3(0, .006, .006)], G]))), 1)), cor='#ffffff', ang=60) # (a beirada da frente desce ate a moldura do para-brisa)
    for x in (.395, -.395): m.add('couro', cx(.400, .018, .165, x, 1.952, .600, .008, 2, corte=.1, Rt=rx(.16)), cor='#8f8470', ang=60); m.add('inox', tubo([V3(x - .20 * np.sign(x), 1.962, .665), V3(x + .20 * np.sign(x), 1.962, .665)], .004, 6), ang=60)
    m.add('verniz', cx(.150, .014, .080, 0, float(yR(-.05, ZB)) - .036, -.05, .006, 2, corte=0), cor='#d8cfb4', ang=60); m.add('inox', mv(quadroR(.156, .086, 0, 0, 0, .006, .010, .008), (0, float(yR(-.05, ZB)) - .034, -.05), rx(pi / 2)), ang=60)
    q = superf(lambda u, v: (lambda a_, b_: V3(.128 * np.sign(cos(a_)) * abs(cos(a_)) ** .40 * cos(b_) ** .5, .036 * np.sign(sin(a_)) * abs(sin(a_)) ** .40 * cos(b_) ** .5, .022 * sin(b_)))(u * 2 * pi, v * pi / 2), 37, 7); RI = rx(-.06) @ ry(-.28); PI = V3(0, 1.900, .690); m.add('fosco', mv(certo(q, 2), PI, RI), cor='#1a1918', ang=50); m.add('fosco', mv(junta(cx(.2440, .0600, .004, 0, 0, 0, .0019, 1, corte=0), quadroR(.252, .070, 0, 0, -.001, .0075, .008, .016)), PI, RI), cor='#1a1918'); m.add('espelho', mv(vira(retg(.247, .065)), PI + RI @ V3(0, 0, -.0040), RI), ao=0); m.add('inox', tubo([V3(0, 1.915, .705), V3(0, 1.955, .735)], .006, 8), ang=60)
    for zz_ in ([PT - .005] if k == 1 else [PT - .006]): y_ = np.linspace(1.36, 1.93, 7); m.par('couro', vira(certo(P(M.grade(np.array([[[float(Gx(y)) - d, y, zz_ + dz] for y in y_] for dz, d in ((.050, .004), (.036, .020), (-.036, .020), (-.050, .004))]))), 0)), cor='#8f8470', ang=60)
    t = np.linspace(0, 1, 8); A = np.array([vPara(1, q) + V3(-.022, 0, -.018) for q in t]); B_ = np.array([[float(Gx(lerp(1.372, 1.93, q))) - .010, lerp(1.372, 1.93, q), lerp(PF - .030, .650, q)] for q in t]); m.par('couro', vira(certo(P(M.grade(np.stack([A, lerp(A, B_, .5) + V3(-.012, 0, -.004), B_]))), 0)), cor='#8f8470', ang=60)
    ZW = ZB + .036; m.add('couro', certo(P(M.grade(np.array([[[x, y, ZW + .012 * max(0, y - 1.36)] for x in np.linspace(-.855, .855, 9)] for y in (.62, .9, 1.2, 1.40, 1.436)]))), 2), cor=VI); m.par('couro', certo(P(M.grade(np.array([[[x, y, ZW + .012 * max(0, y - 1.36)] for x in (.612, .74, float(Gx(y)) + .004)] for y in np.linspace(1.436, 1.95, 6)]))), 2), cor='#8f8470')
    zp = T['port'][-1][1]; m.par('couro', vira(certo(P(M.grade(np.array([[[float(Gx(max(y, 1.36))) - .002, y, z] for y in np.linspace(.62, 1.95, 9)] for z in np.linspace(zp + .01, ZB + .03, 4)]))), 0)), cor='#8f8470')
    cin = lambda x, z, y1: (m.par('fosco', varrer(np.array([[x, 1.715, z], [x - .004, 1.45, z + .004], [x, 1.10, z], [x + .004, y1, z]]), ret(.046, .0022, .0008, 1), (-1, 0, 0)), cor='#171615'), m.par('preto', cx(.026, .070, .062, x + .004, 1.735, z, .008, 2, corte=0), ang=60), m.par('inox', cx(.006, .060, .048, x - .006, 1.200, z, .002, 1, corte=0), ang=60)); cin(.812, PT - .010, .74)
    m.add('preto', junta(*[cx(.030, .110, .024, s * .118, 1.055, -.020, .006, 2, corte=0, Rt=rx(-.25)) for s in (1, -1)]), ang=60); m.add('tinta', junta(*[tab(.016, .004, .014, s * .118, 1.112, -.034) for s in (1, -1)]), cor='#8a1a12')
    if k == 2: # banco de tras inteirico
        for x in (.425, -.425): banco_(m, x, -.830, .640, 1.040, n=.8)
        banco_(m, 0, -.830, .205, 1.030, False, VI2, .62, .65); cin(.812, -1.345, .80)
        for x in (.425, -.425): G = np.array([[[x + u * .24, y, -.222 - .155 * (y - 1.05) - .012 * (1 - u * u) - d] for y, d in ((1.06, .0), (1.07, .012), (1.22, .016), (1.40, .022), (1.41, .014))] for u in np.linspace(-1, 1, 9)]); m.add('couro', vira(certo(P(M.grade(G)), 2)), cor=VI2, ang=60)
        B_ = (0, 1.165, -.800); Rb = ry(.10) @ rx(-.06); m.add('jeans', mv(almofadao(.46, .235, .255, .095, 22, 16, 13, .010, .012), B_, Rb), cor=sujo('#4d5238', '#6d5a42', 6., .4), ang=70); al = [catmull([V3(s, -.06, .134), V3(s, .06, .130), V3(s * .95, .150, .070), V3(0, .195, .040), V3(-s * .95, .150, .070), V3(-s, .06, .130), V3(-s, -.06, .134)], 4) for s in (.11,)]
        for a in al:
            for sg in (1, -1): m.add('fosco', mv(varrer(a * V3(1, 1, sg), ret(.026, .004, .0015, 1), (0, 0, 1)), B_, Rb), cor='#241c14')
        m.add('inox', mv(varrer(np.array([[x, .1225 - .05 * (abs(x) / .21) ** 4, 0] for x in np.linspace(-.20, .20, 16)]), ret(.010, .004, .001, 1), (0, 1, 0)), B_, Rb), cor='#8a8a8a', ang=60)
    return m
def pkI1(): return dentro(Movel('pkI1', chao=.55, alc=.40, solo=False, ao=.92), 1)
def pkI2(): return dentro(Movel('pkI2', chao=.55, alc=.40, solo=False, ao=.92), 2)

# ---------------------------------------------------------------- roda (eixo x; o lado de fora e +x; centro na origem)
def pkR():
    m = Movel('pkR', chao=-.42, alc=.25, ao=.95); w = .128; perf = [(.215, -w + .010), (.232, -w - .002), (.300, -w - .012), (.362, -w + .004), (.392, -w + .022), (.402, -w + .046), (.404, 0), (.402, w - .046), (.392, w - .022), (.362, w - .004), (.300, w + .012), (.232, w + .002), (.215, w - .010)]; bor = sujo('#151413', '#54483a', 7., .30, True)
    m.add('fosco', torno(perf, 44, 'x'), cor=bor, ang=50); L = []; r = np.random.default_rng(3)
    for i in range(34): # gomos da banda (dois tipos alternados) e do ombro
        a = 2 * pi * i / 34; R_ = rx(a); of = .012 if i % 2 else 0
        for x, wx, h in ((-.034, .054, .013), (.034, .054, .013)): L.append(mv(tab(wx, .020, .044 + of * .5, x, .404 + .004, 0, None, ry(.22 if x > 0 else -.22)), (0, 0, 0), R_))
        for s in (-1, 1): L.append(mv(tab(.040, .032, .046 - of, s * (.092), .392, .0, None, rz(-s * .30)), (0, 0, 0), rx(a + pi / 34)))
    m.add('fosco', junta(*L), cor=bor, ang=30); m.add('fosco', junta(*[varrer(np.array([[w + .0125, cos(q) * rr, sin(q) * rr] for q in np.linspace(0, 2 * pi, 40, endpoint=False)]), ret(.004, .003, .001, 1), (1, 0, 0), True) for rr in (.262, .322)]), cor='#1b1a18')
    aro_ = sujo('#b4b6b4', '#6b5a44', 9., .38, True); m.add('ferro', torno([(.205, -.105), (.222, -.112), (.226, -.106), (.200, -.095), (.196, .02), (.198, .085), (.224, .100), (.230, .108), (.226, .114), (.214, .111), (.204, .098), (.196, .076), (.182, .050), (.150, .040), (.112, .052), (.092, .066), (.070, .070), (.050, .070)], 40, 'x'), cor=aro_, ang=50)
    m.add('preto', junta(*[mv(bojo(.052, .030, .003, 0, 0, 0, None, 5), V3(.0425, .158 * cos(a), .158 * sin(a)), rx(a - pi / 2 + pi / 2) @ ry(pi / 2)) for a in np.arange(8) * pi / 4 + .2])); m.add('cromo', mv(torno([(.054, .066), (.054, .098), (.050, .112), (.036, .120), (0, .122)], 26, 'x')), ang=50)
    m.add('ferro', junta(*[mv(torno([(.0105, 0), (.0105, .016), (.007, .021), (0, .021)], 6, 'x'), (.066, .078 * cos(a), .078 * sin(a))) for a in np.arange(6) * pi / 3 + .3]), cor='#7a7672', ang=30); m.add('ferro', torno([(0, -.09), (.150, -.09), (.160, -.05), (.150, -.02), (0, -.02)], 24, 'x'), cor='#231d18')
    m.add('fosco', junta(tubo([V3(.100, .170, .06), V3(.126, .180, .064)], .004, 6)), cor='#0f0e0d'); return m
TODOS = {f.__name__: f for f in (pkC1, pkC2, pkI1, pkI2, pkR)}
