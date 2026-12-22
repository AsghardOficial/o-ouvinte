# pecas_b.py — panos de verdade (simulados): lencois sobre moveis, cabideiro com sobretudo e chapeu, manequim de costura com o vestido inacabado
from base import *
import bpy

def quadriculado(nx, nz, w, d, f): # pano plano: f(u, v) -> ponto; devolve grade, quads e uv em metros
    G = np.array([[f(i / (nx - 1), j / (nz - 1)) for j in range(nz)] for i in range(nx)], float); i, j = np.meshgrid(np.arange(nx - 1), np.arange(nz - 1), indexing='ij'); a = (i * nz + j).reshape(-1); q = np.stack([a, a + 1, a + nz + 1, a + nz], 1); uv = np.stack(np.meshgrid(np.linspace(0, w, nx), np.linspace(0, d, nz), indexing='ij'), -1).reshape(-1, 2); return G.reshape(-1, 3), q, uv
def tri(q): return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def enxuga(V, F, uv, tris): # menos triangulos, com a textura tirada da malha original (ponto mais proximo)
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    V2, F2 = reduz(V, F, tris); arv = BVHTree.FromPolygons(V.tolist(), F.tolist(), all_triangles=True); U = np.zeros((len(V2), 2))
    for i, p in enumerate(V2):
        q, n, k, _ = arv.find_nearest(Vector(p)); a, b, c = V[F[k]]; v0, v1, v2 = b - a, c - a, np.array(q) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; dn = d00 * d11 - d01 * d01 or 1e-12; y = (d11 * d20 - d01 * d21) / dn; z = (d00 * d21 - d01 * d20) / dn; U[i] = uv[F[k]].T @ [1 - y - z, y, z]
    return V2, F2, U[F2]
def sujo(base_, mancha, esc=2.2, forte=.55, pe=None): # pano velho: manchas grandes e barra encardida
    A, B = srgb(base_), srgb(mancha)
    def f(V):
        k = np.clip((fbm(V, esc, 3) - .02) * 2.0, 0, 1) * forte; anel = np.clip(1 - np.abs(fbm(V, esc * .8, 9) - .18) / .045, 0, 1) * .30; k = np.maximum(k, anel)
        if pe: k = np.maximum(k, np.clip(1 - (V[:, 1] - .01 - .05 * ruido(V, 5)) / pe, 0, 1) ** 1.6 * .75)
        return A * (1 - k[:, None]) + B * k[:, None]
    return f

def tampao(C, vira_=False): # fecha uma volta de pontos com um leque
    n = len(C); V = np.concatenate([C, C.mean(0)[None]]); k = np.arange(n); F = np.stack([k, (k + 1) % n, np.full(n, n)], 1); return P((V, F[:, ::-1] if vira_ else F))

# ---------- lencois sobre os moveis ----------
def _lencol(nome, corpo, w, d, alto, n, tris, gira=.0, cai=(0, 0), sem=1):
    m = Movel(nome, alc=.45); chao = cx(4, .1, 4, 0, -.05, 0, .002, corte=0); nz = int(n * d / w)
    V, Q, uv = quadriculado(n, nz, w, d, lambda u, v: (V3((u - .5) * w, alto + .06 + .015 * sin(u * 9 + sem) * cos(v * 7), (v - .5) * d) @ ry(gira).T + V3(cai[0], 0, cai[1])))
    V = tecido(V, Q.tolist(), [*corpo, chao], quadros=95, massa=.42, rigido=.55, folga=.007, atrito=12, sub=7); V[:, 1] = np.maximum(V[:, 1], .003)
    q = enxuga(V, tri(Q), uv, tris); m.add('lencol', q, cor=sujo('#978f7e', '#6e5535', forte=.45, pe=.26), ang=180); [m.ocupa(c) for c in corpo]; return m
def lencolA(): # poltrona escondida
    b = [cx(.86, .42, .60, 0, .21, .02, .05, 2), cx(.80, .58, .20, 0, .62, -.20, .08, 3, Rt=rx(-.10)), *[cx(.17, .22, .56, s * .345, .53, .03, .07, 3) for s in (-1, 1)]]; return _lencol('lencolA', b, 2.05, 1.95, 1.02, 88, 4200, .13, (.02, .05), 1)
def lencolB(): # mesa com caixas e um abajur por baixo
    b = [cx(1.12, .05, .54, 0, .60, 0, .02, 2), *[cx(.06, .58, .06, sx * .50, .29, sz * .22, .02) for sx in (-1, 1) for sz in (-1, 1)], cx(.34, .22, .30, -.30, .735, .02, .02, 2, Rt=ry(.25)), cx(.26, .16, .24, -.27, .925, .0, .02, 2, Rt=ry(-.2)), mv(torno([(0, 0), (.06, 0), (.03, .02), (.02, .06), (.02, .26), (.10, .27), (.16, .28), (.09, .45), (0, .45)], 16), (.30, .625, -.02))]; return _lencol('lencolB', b, 2.35, 2.0, 1.16, 96, 5000, -.10, (.0, .03), 2)
def lencolC(): # sofa comprido
    b = [cx(1.50, .40, .62, 0, .20, .02, .05, 2), cx(1.44, .50, .20, 0, .60, -.21, .08, 3, Rt=rx(-.12)), *[cx(.17, .24, .58, s * .68, .50, .03, .07, 3) for s in (-1, 1)], cx(.34, .30, .14, -.36, .56, -.02, .06, 3, Rt=rx(-.35) @ rz(.2))]; return _lencol('lencolC', b, 2.75, 1.95, 1.0, 108, 5600, .05, (.03, .05), 3)

# ---------- amostra de um pano simulado (grade nu x nv): pedaco colado por cima ----------
class Pano:
    def __init__(s, V, nu, nv, fora=1): s.G = V.reshape(nu, nv, 3); a = np.gradient(s.G, axis=0); b = np.gradient(s.G, axis=1); s.N = norm(np.cross(a, b)) * fora; s.nu, s.nv = nu, nv
    def em(s, u, v, A): x, y = np.clip(u, 0, 1) * (s.nu - 1), np.clip(v, 0, 1) * (s.nv - 1); i, j = np.minimum(int(x), s.nu - 2), np.minimum(int(y), s.nv - 2); p, q = x - i, y - j; return A[i, j] * (1 - p) * (1 - q) + A[i + 1, j] * p * (1 - q) + A[i, j + 1] * (1 - p) * q + A[i + 1, j + 1] * p * q
    def p(s, u, v, alt=0.): return s.em(u, v, s.G) + norm(s.em(u, v, s.N)[None])[0] * alt
    def tapa(s, u0, u1, v0, v1, alt, nu=8, nv=6, forma=None): # remendo com a beirada fechada
        def f(a, b): k = min(a, 1 - a, b, 1 - b); h = alt * min(1, .15 + k * 9); uu, vv = u0 + (u1 - u0) * a, v0 + (v1 - v0) * b; (uu, vv) = forma(uu, vv, a, b) if forma else (uu, vv); return s.p(uu, vv, h)
        q = superf(f, nu, nv, abs(np.linalg.norm(s.p(u1, v0) - s.p(u0, v0))), abs(np.linalg.norm(s.p(u0, v1) - s.p(u0, v0)))); c = q[0][q[1][len(q[1]) // 2]]; n = np.cross(c[1] - c[0], c[2] - c[0]); d = s.em((u0 + u1) / 2, (v0 + v1) / 2, s.N); return q if n @ d > 0 else vira(q)

def fedora(m, x, y, z, vira_=0., inc=0., k=1., mat='feltro', cor='#3a2e24', fita='#14100d'): # chapeu de feltro com vinco e aba caida na frente
    P0 = np.array([(0, .098), (.030, .099), (.058, .096), (.072, .086), (.079, .066), (.084, .036), (.086, .008), (.088, .001), (.097, -.002), (.116, -.001), (.134, .002), (.141, .005), (.1425, .0065), (.141, .0085), (.134, .0060), (.116, .0030), (.100, .0020), (.080, .0010)]); P1 = suaviza(P0, 2); n = 40; a = np.linspace(0, 2 * pi, n, endpoint=False); G = np.zeros((n, len(P1), 3))
    for i, t in enumerate(a):
        for j, (r, h) in enumerate(P1):
            copa = r < .0905 and j < len(P1) * .55; fr = cos(t); X, Z = r * sin(t) * (.90 if copa else 1 - .06 * degrau(.16, .09, r)), r * cos(t) * 1.13
            if copa: v = degrau(.045, .100, h); h2 = h - v * (.030 * exp(-(X / .020) ** 2) * degrau(-.11, -.03, Z) + .012 * degrau(.02, .09, Z)); X *= 1 - .34 * v * exp(-((Z - .070) / .036) ** 2); h = h2
            else: q = degrau(.088, .142, r); h += q * (-.020 * max(0, fr) ** 1.4 + .020 * max(0, -fr) ** 1.2 + .010 * abs(sin(t)) ** 2)
            G[i, j] = (X, h, Z)
    q = grade(G, np.linspace(0, .55, n + 1), comp(P1), True, False, True); Rt = ry(vira_) @ rx(inc); m.add(mat, mv(q, (x, y, z), Rt, k), cor=tons2(cor), ang=60)
    fx = np.array([(.0862, .006), (.0875, .0075), (.0868, .028), (.0850, .0300)]); G = np.stack([np.stack([fx[:, 0] * sin(t) * .905, fx[:, 1], fx[:, 0] * cos(t) * 1.13], 1) * [1.012, 1, 1.012] for t in a]); m.add('feltro', mv(grade(G, np.linspace(0, .55, n + 1), comp(fx), True, False), (x, y, z), Rt, k), cor=fita, ang=60)
    lx = superf(lambda u, v: [-.0800 - .0050 * sin(v * pi), .010 + .022 * u, (v - .5) * .040 * (1 - .5 * exp(-((v - .5) / .10) ** 2) * 0)], 4, 7); m.add('feltro', mv(vira(lx), (x, y, z), Rt, k), cor=fita)
def tons2(c, v=.20, esc=9): A = srgb(c); return lambda V: A * (1 + v * fbm(V, esc)[:, None])

def cabideiro(): # cabideiro de pe com sobretudo comprido, cachecol, guarda-chuva e chapeu: no escuro parece alguem parado
    m = Movel('cabideiro', alc=.5); r = R
    m.add('madeira', torno([(0, .10), (.030, .10), (.034, .115), (.030, .135), (.022, .15), (.026, .19), (.030, .24), (.026, .30), (.019, .34), (.0165, .80), (.0175, 1.20), (.0165, 1.50), (.021, 1.53), (.026, 1.55), (.026, 1.60), (.020, 1.625), (.014, 1.645), (.014, 1.70), (.024, 1.72), (.026, 1.74), (.018, 1.765), (.0, 1.772)], 16, liso=2), ang=40)
    for k in range(4): # pes e ganchos de madeira curvada
        a = k * pi / 2 + pi / 4; d = V3(cos(a), 0, sin(a)); C = catmull([d * .016 + V3(0, .30, 0), d * .055 + V3(0, .25, 0), d * .075 + V3(0, .16, 0), d * .12 + V3(0, .085, 0), d * .19 + V3(0, .040, 0), d * .235 + V3(0, .014, 0)], 4); m.add('madeira', tubo(C, np.linspace(.0135, .0155, len(C)), 8)); m.add('madeira', bola(*(d * .235 + V3(0, .014, 0)), .0185, 10, 7, (1, .75, 1)))
        a = k * pi / 2; d = V3(cos(a), 0, sin(a)); C = catmull([d * .018 + V3(0, 1.565, 0), d * .075 + V3(0, 1.600, 0), d * .118 + V3(0, 1.665, 0), d * .150 + V3(0, 1.722, 0)], 5); m.add('madeira', tubo(C, np.linspace(.0105, .0085, len(C)), 8)); m.add('madeira', bola(*(d * .150 + V3(0, 1.722, 0)), .0165, 10, 7)); C = catmull([d * .026 + V3(0, 1.545, 0), d * .060 + V3(0, 1.505, 0), d * .096 + V3(0, 1.500, 0), d * .108 + V3(0, 1.535, 0)], 4); m.add('madeira', tubo(C, np.linspace(.0095, .008, len(C)), 7)); m.add('madeira', bola(*(d * .108 + V3(0, 1.537, 0)), .0125, 8, 6))
    m.add('madeira', mv(tubo([[.085 * cos(t), .205, .085 * sin(t)] for t in np.linspace(0, 2 * pi, 26, endpoint=False)], .0065, 7, fech=True), (0, 0, 0)))
    # sobretudo: grade em volta (u: da frente direita, pelas costas, ate a frente esquerda), v: da barra ate a gola
    nu, nv = 92, 74; Y = np.concatenate([np.linspace(.43, 1.36, nv - 14), 1.36 + np.array(1 - np.cos(np.linspace(0, pi / 2, 15)[1:])) * .175 * 0 + np.sin(np.linspace(0, pi / 2, 15)[1:]) * .175])
    def raio(j): # meia-largura e meia-profundidade em cada altura
        y = Y[j]
        if y <= 1.36: k = (1.36 - y) / .93; return .198 + .055 * k ** 1.4, .098 + .062 * k ** 1.3
        t = (y - 1.36) / .175; c = sqrt(max(0, 1 - t ** 2.6)); return .070 + .128 * c, .062 + .036 * c
    G = np.zeros((nu, nv, 3)); of = r.random(6) * 6
    for i in range(nu):
        t = i / (nu - 1); a = -pi / 2 + .10 - t * (2 * pi + .20) # frente = +z; as pontas se cruzam
        for j in range(nv):
            A, B = raio(j); k = max(0, (1.36 - Y[j]) / .93); on = 1 + .10 * k * sin(9 * a + of[0] + 1.2 * sin(2 * a)) + .05 * k * sin(17 * a + of[1]); n = 2.25; c, s = cos(a), -sin(a); q = (abs(c) ** n + abs(s) ** n) ** (-1 / n); sob = (.012 * (t < .06) - .006 * (t > .94)); G[i, j] = (A * c * q * on, Y[j], (B * s * q + sob * s) * on + .028)
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = (i * nv + j).reshape(-1); Q = np.stack([a, a + nv, a + nv + 1, a + 1], 1); pr = [i_ * nv + j_ for i_ in range(nu) for j_ in range(nv) if Y[j_] > 1.375]
    # mangas: tubos que caem do ombro
    ns, mg = 22, 44; VS, QS, base_ = [], [], nu * nv
    for lado in (-1, 1):
        P = catmull([V3(lado * .168, 1.440, .026), V3(lado * .222, 1.385, .028), V3(lado * .244, 1.27, .030), V3(lado * .256, 1.08, .040), V3(lado * .262, .90, .062), V3(lado * .262, .765, .078)], 12); P = reamostra(P, mg); T = norm(np.gradient(P, axis=0)); X = norm(np.cross(T, V3(0, 0, 1))); Zz = np.cross(X, T); rr = np.interp(np.linspace(0, 1, mg), [0, .12, .5, 1], [.076, .071, .060, .057])
        for i in range(mg):
            for k in range(ns): t = k / ns * 2 * pi; e = rr[i] * (1 + .05 * sin(i * .9 + 3 * t)); VS.append(P[i] + X[i] * cos(t) * e * .86 + Zz[i] * sin(t) * e)
        ii, kk = np.meshgrid(np.arange(mg - 1), np.arange(ns), indexing='ij'); a, b = (ii * ns + kk).reshape(-1), (ii * ns + (kk + 1) % ns).reshape(-1); QS.append(np.stack([a, b, b + ns, a + ns], 1)[:, :: lado] + base_); pr += [base_ + k for k in range(ns * 4)]; base_ += mg * ns
    V = np.concatenate([G.reshape(-1, 3), np.array(VS)]); Qt = np.concatenate([Q, *QS]); haste = torno([(0, 0), (.02, 0), (.02, 1.6), (0, 1.6)], 10)
    V = tecido(V, Qt.tolist(), [haste], quadros=46, preso=pr, massa=.5, rigido=1.5, folga=.006, atrito=10, sub=7, encolhe=-.02); pano = Pano(V[:nu * nv], nu, nv); cM = pano.G.mean((0, 1)); fo = np.sign(((pano.G[nu // 2, nv // 2] - [0, pano.G[nu // 2, nv // 2][1], .028]) * pano.N[nu // 2, nv // 2]).sum()) or 1; pano.N *= fo; LA = '#35302b'
    uvv = np.stack(np.meshgrid(np.linspace(0, 1.25, nu), np.linspace(0, 1.15, nv), indexing='ij'), -1).reshape(-1, 2); F = tri(Q); F = F if fo > 0 else F[:, ::-1]; m.add('casaco', enxuga(V[:nu * nv], F, uvv, 5200), cor=tons2(LA, .16, 7), ang=180)
    for q, lado in zip(range(2), (-1, 1)): a = nu * nv + q * mg * ns; vs = V[a:a + mg * ns]; f = tri(QS[q] - a); c = vs.reshape(mg, ns, 3)[8].mean(0); n = np.cross(vs[f[40, 1]] - vs[f[40, 0]], vs[f[40, 2]] - vs[f[40, 0]]); cc = vs[f[40]].mean(0); eixo = vs.reshape(mg, ns, 3)[int(f[40, 0] // ns)].mean(0); f = f if n @ (cc - eixo) > 0 else f[:, ::-1]; uvs = np.stack(np.meshgrid(np.linspace(0, .85, mg), np.linspace(0, .40, ns), indexing='ij'), -1).reshape(-1, 2); m.add('casaco', enxuga(vs, f, uvs, 1500), cor=tons2(LA, .16, 7), ang=180); g = vs.reshape(mg, ns, 3); pu = Pano(np.concatenate([g, g[:, :1]], 1).reshape(-1, 3), mg, ns + 1); s_ = np.sign(((pu.G[mg // 2, 3] - pu.G[mg // 2].mean(0)) * pu.N[mg // 2, 3]).sum()); pu.N *= s_; m.add('casaco', pu.tapa(.86, .93, 0, 1, .005, 4, 18), cor='#2a2622', ang=80); m.add('escuro', bola(*pu.p(.895, .25, .008), .0095, 10, 6, (1, 1, .5)))
    # gola em pe dobrada, lapelas, bolsos, botoes e o cinto solto
    def gola(u, v): t = -.5 * pi + .36 - u * (2 * pi + .72 - 2 * .0) * .885 - .0; t = -pi / 2 - .42 - u * (2 * pi - .84); a = V3(.071 * cos(t), 1.533, -.064 * sin(t) + .028); f = V3(cos(t), 0, -sin(t)); q = [(0, -.004), (.004, .030), (.012, .050), (.024, .050), (.036, .028), (.048, -.006), (.054, -.022)]; x = np.interp(v, np.linspace(0, 1, 7), [z[0] for z in q]); y = np.interp(v, np.linspace(0, 1, 7), [z[1] for z in q]); fr = degrau(.16, 0, min(u, 1 - u)); return a + f * (x + .016 * fr) + V3(0, y * (1 - .22 * fr) - .030 * fr, 0)
    m.add('casaco', superf(gola, 30, 13, .5, .12), cor=tons2('#3a352f', .14, 8), ang=70)
    for s, u0, u1 in ((1, .004, .115), (-1, .996, .885)):
        def lap(a, b, s=s, u0=u0, u1=u1): larg = np.interp(b, [0, .55, .80, .86, 1], [.02, .72, 1.0, .74, .60]); return pano.p(u0 + (u1 - u0) * a * larg, .60 + .355 * b, .0055 + .010 * a * sin(b * pi))
        q = superf(lap, 7, 16, .10, .34); c = q[0][q[1][60]]; n = np.cross(c[1] - c[0], c[2] - c[0]); m.add('casaco', q if n[2] > 0 else vira(q), cor=tons2('#3e3832', .14, 8), ang=70)
    for u0, u1 in ((.075, .20), (.80, .925)): m.add('casaco', pano.tapa(u0, u1, .425, .468, .007, 9, 5), cor='#2e2925', ang=70)
    for v in (.34, .46, .57): m.add('escuro', bola(*pano.p(.028, v, .006), .0115, 12, 6, (1, 1, .45)))
    m.add('casaco', pano.tapa(.03, .97, .515, .548, .008, 60, 4), cor='#2b2723', ang=70); m.add('latao', mv(moldura([(0, .002), (.002, .005), (.006, .005), (.008, .002)], .030, .034), pano.p(.055, .530, .010)))
    for x0, l in ((.05, .34), (.075, .27)): q = pano.p(x0, .53, .012); C = catmull([q, q + V3(.012, -.05, .016), q + V3(.004, -l * .6, .014), q + V3(.016, -l, .010)], 5); m.add('casaco', varrer(C, ret(.024, .004), (0, 0, 1)), cor='#2b2723')
    # cachecol vinho pendurado no pescoco do casaco
    for s, l in ((-1, .62), (1, .44)):
        P = catmull([V3(-s * .030, 1.560, -.045), V3(s * .062, 1.552, -.010), V3(s * .078, 1.500, .062), V3(s * .062, 1.36, .152), V3(s * .070, 1.36 - l * .5, .170), V3(s * .064, 1.36 - l, .176)], 7); n = len(P); q = grade(np.stack([np.stack([P[i] + V3(1, 0, -.35 * s) * (k - 3) * .0135 * (1 + .1 * sin(i * .7)) + V3(0, 0, .0045 * sin(k * 2.1 + i * .35) + .004) for k in range(7)]) for i in range(n)]), comp(P), np.linspace(0, .1, 7)); m.add('tecido:#4a1418', q, ang=80); fx = [mv(tubo(np.array([[0, 0, 0], [.002 * sin(k), -.022, .002], [.004 * sin(k * 2), -.046, 0]]), [.0022, .002, .0008], 4), P[-1] + V3(1, 0, -.35 * s) * (k - 5.5) * .0072 + V3(0, .002, .003)) for k in range(12)]; m.add('tecido:#4a1418', junta(*fx))
    # guarda-chuva fechado, apoiado no aro de baixo
    a0, a1 = V3(-.155, .012, -.105), V3(-.075, .90, -.075); ax = norm(a1 - a0); L = np.linalg.norm(a1 - a0); X = norm(np.cross(ax, V3(0, 0, 1))); Zz = np.cross(X, ax); PF = [(0, 0), (.004, .004), (.005, .05), (.010, .07), (.021, .20), (.027, .36), (.029, .50), (.024, .57), (.012, .60)]; G = np.zeros((32, 20, 3)); pf = reamostra(np.array([(x, y, 0) for x, y in PF]), 20)
    for i in range(32):
        t = i / 32 * 2 * pi
        for j in range(20): e = pf[j, 0] * (1 + .24 * np.sign(sin(8 * t + 3.2 * pf[j, 1])) * abs(sin(8 * t + 3.2 * pf[j, 1])) ** .6 * degrau(.05, .2, pf[j, 1])); G[i, j] = a0 + ax * pf[j, 1] + X * cos(t) * e + Zz * sin(t) * e
    q = grade(G, np.linspace(0, .2, 33), comp(pf), True, False); m.add('casaco', vira(q) if ((q[0][q[1][300]].mean(0) - a0 - ax * ((q[0][q[1][300]].mean(0) - a0) @ ax)) @ np.cross(q[0][q[1][300, 1]] - q[0][q[1][300, 0]], q[0][q[1][300, 2]] - q[0][q[1][300, 0]])) < 0 else q, cor='#101012', ang=40)
    h = a0 + ax * .60; C = catmull([h, h + ax * .10, h + ax * .185, h + ax * .235 + X * .018, h + ax * .245 + X * .050, h + ax * .215 + X * .078, h + ax * .180 + X * .080], 5); m.add('madeira', tubo(C, .0085, 8)); m.add('latao', tubo([h + ax * .02, h + ax * .035], .0105, 10))
    fedora(m, .004, 1.728, .012, .10, .10, 1.0); return m

def manequim(): # busto de costura de linho com o vestido por terminar
    m = Movel('manequim', alc=.5); r = R
    S = [(.90, .150, .112, 0), (.93, .158, .118, 0), (.98, .163, .122, -.002), (1.04, .152, .112, .0), (1.10, .128, .094, .004), (1.145, .118, .088, .006), (1.19, .125, .094, .006), (1.25, .140, .110, .008), (1.30, .150, .118, .008), (1.35, .158, .106, .002), (1.40, .164, .090, -.008), (1.435, .160, .076, -.012), (1.462, .128, .064, -.014), (1.480, .080, .054, -.012), (1.495, .054, .048, -.008), (1.53, .046, .044, .0), (1.565, .045, .044, .006)]; S = np.array([(y, a, b, z) for y, a, b, z in S]); yy = np.linspace(S[0, 0], S[-1, 0], 46)
    def cor_(t, y): # secao de um busto de costura liso
        a, b, z = [np.interp(y, S[:, 0], S[:, k]) for k in (1, 2, 3)]; n = 2.15; c, s = cos(t), sin(t); q = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return V3(a * c * q, y, b * s * q + z)
    n = 44; ts = np.linspace(0, 2 * pi, n, endpoint=False); G = np.array([[cor_(t, y) for y in yy] for t in ts]); m.add('linho', grade(G, np.linspace(0, .95, n + 1), yy, True, False, True), cor=sujo('#a3957a', '#5e4629', 4, .5), ang=70); m.add('linho', tampao(G[:, 0]), cor='#6a5c44')
    for s in (-1, 1): # tampas das cavas, com o botao de madeira
        c = V3(s * .160, 1.375, -.006); d = norm(V3(s, .10, 0.)); q = torno([(0, .014), (.020, .013), (.040, .009), (.052, .002), (.054, -.006)], 22); up = V3(0, 0, 1); Rt = np.stack([norm(np.cross(d, up)), d, up], 1); q = mv(q, c, Rt @ np.diag([1.15, 1, .88])); m.add('linho', q, cor='#8c7d62', ang=60); m.add('madeira', mv(torno([(0, .024), (.007, .022), (.010, .016), (.008, .012)], 12), c, Rt))
    for t in (pi / 2, -pi / 2, pi / 2 - .95, pi / 2 + .95, -pi / 2 - .9, -pi / 2 + .9): C = np.array([cor_(t, y) for y in np.linspace(.905, 1.46, 26)]); C = C + norm(C * [1, 0, 1]) * .0012; m.add('linho', tubo(C, .0016, 4, tampas=False), cor='#6e5c42')
    m.add('madeira', torno([(.047, 1.560), (.052, 1.564), (.052, 1.574), (.044, 1.580), (.016, 1.588), (.010, 1.600), (.015, 1.612), (.018, 1.624), (.013, 1.638), (0, 1.643)], 22)) # tampa torneada do pescoco
    m.add('madeira', torno([(0, .12), (.020, .12), (.030, .14), (.036, .17), (.026, .20), (.016, .22), (.014, .55), (.022, .57), (.026, .60), (.018, .63), (.015, .66), (.015, .90)], 16, liso=2)); m.add('latao', torno([(.018, .74), (.021, .742), (.021, .775), (.018, .777)], 16))
    for k in range(3): a = k * 2 * pi / 3 + pi / 2; d = V3(cos(a), 0, sin(a)); C = catmull([d * .020 + V3(0, .175, 0), d * .070 + V3(0, .165, 0), d * .115 + V3(0, .100, 0), d * .165 + V3(0, .030, 0), d * .205 + V3(0, .018, 0)], 5); m.add('madeira', tubo(C, np.linspace(.0155, .0125, len(C)), 9)); m.add('madeira', bola(*(d * .205 + V3(0, .016, 0)), .0175, 10, 7, (1, .8, 1)))
    # saia: pano rodado preso na cintura, comprida de um lado e por terminar do outro
    nu, nv = 120, 52; Y0 = 1.145; W = lambda t: cor_(t, Y0) + norm(cor_(t, Y0) * [1, 0, 1]) * .008; V = np.zeros((nu, nv, 3)); dob = 15
    for i in range(nu):
        t = i / nu * 2 * pi; w = W(t); f = norm(w * [1, 0, 1]); comp_ = .82 + .07 * sin(t * 1 + .6)
        for j in range(nv): v = j / (nv - 1); ab = .004 + .205 * v ** .60 + .046 * v * sin(dob * t + .6 * sin(3 * t)) + .010 * min(1, v * 8) * sin(dob * t) * (1 - v); V[i, j] = w + f * ab - V3(0, 1, 0) * comp_ * v
    i, j = np.meshgrid(np.arange(nu), np.arange(nv - 1), indexing='ij'); a, b = (i * nv + j).reshape(-1), ((i + 1) % nu * nv + j).reshape(-1); Q = np.stack([a, b, b + 1, a + 1], 1); corpo = grade(G, np.linspace(0, 1, n + 1), yy, True, False, True); perna = torno([(0, 0), (.05, 0), (.04, .9), (0, .9)], 12); piso = cx(3, .1, 3, 0, -.05, 0, .002, corte=0)
    Vs = tecido(V.reshape(-1, 3), Q.tolist(), [corpo, perna, piso], quadros=42, preso=[i * nv + j for i in range(nu) for j in range(2)], massa=.22, rigido=.35, folga=.005, atrito=8, sub=7); uv = np.stack(np.meshgrid(np.linspace(0, 2.6, nu), np.linspace(0, .85, nv), indexing='ij'), -1).reshape(-1, 2); F = tri(Q); c0 = Vs[F].mean(1); nn = np.cross(Vs[F[:, 1]] - Vs[F[:, 0]], Vs[F[:, 2]] - Vs[F[:, 0]]); F = F if (nn[:, [0, 2]] * c0[:, [0, 2]]).sum() > 0 else F[:, ::-1]; VEST = sujo('#a89f8e', '#5e4430', 2.6, .62, pe=None); m.add('vestido', enxuga(Vs, F, uv, 5200), cor=VEST, ang=180)
    # corpete colado no busto, com barra, botoes, renda e a fita metrica no pescoco
    yb = np.linspace(1.138, 1.392, 18); def_ = lambda t, y, h=.0045: (lambda p: p + norm(p * [1, 0, 1]) * h)(cor_(t, y)); topo = lambda t: 1.392 - .055 * max(0, sin(t)) ** 3 - .030 * abs(cos(t)) ** 6; G2 = np.array([[def_(t, 1.138 + (topo(t) - 1.138) * k, .0045 + .0016 * sin(6 * t + 9 * k)) for k in np.linspace(0, 1, 18)] for t in ts]); m.add('vestido', grade(G2, np.linspace(0, .95, n + 1), yb, True, False, True), cor=VEST, ang=70)
    for f_, h, c in ((lambda t: topo(t), .0062, '#b8b09e'), (lambda t: 1.147, .0085, '#4a2226')): C = np.array([def_(t, f_(t), h) for t in np.linspace(0, 2 * pi, 70, endpoint=False)]); m.add('vestido', varrer(C, ret(.0035, .016 if c != '#4a2226' else .020), (0, 1, 0), fech=True), cor=c)
    [m.add('brilho', bola(*def_(pi / 2 + .02 * sin(k), 1.17 + k * .028, .007), .0042, 8, 5), cor='#b8b0a0') for k in range(6)]
    C = catmull([def_(-pi / 2 + .5, 1.475, .006), V3(-.066, 1.482, -.006), V3(-.074, 1.455, .050), V3(-.066, 1.36, .124), V3(-.074, 1.20, .108), V3(-.082, 1.02, .172), V3(-.078, .90, .205)], 8); D = catmull([def_(-pi / 2 - .5, 1.475, .006), V3(.066, 1.482, -.006), V3(.076, 1.455, .048), V3(.070, 1.36, .124), V3(.080, 1.24, .112)], 8)
    for c in (C, D): X = V3(1, 0, 0); q = grade(np.stack([c + X * .0072 + V3(0, 0, .004), c - X * .0072 + V3(0, 0, .004)], 1), comp(c) / .30, [0, 1]); m.add('fita', vira(q) if np.cross(q[0][q[1][8, 1]] - q[0][q[1][8, 0]], q[0][q[1][8, 2]] - q[0][q[1][8, 0]])[2] < 0 else q, cor='#a8883a')
    for k in range(16): t, y = pi / 2 + (r.random() - .5) * 2.0, 1.16 + r.random() * .20; p = def_(t, y, .004); d = norm(norm(p * [1, 0, 1]) + (r.random(3) - .5) * .9); m.add('metal', tubo([p, p + d * .016], .0006, 3)); m.add('brilho', bola(*(p + d * .016), .0021, 6, 4), cor=['#b01818', '#e8e0d0', '#1a3a7a'][k % 3])
    return m
