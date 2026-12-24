# ajuda_h.py — formas usadas pelas pecas que enchem a casa (pecas_h1 a pecas_h4)
from base import *
from base import cx as _cx
import folha as FL
from pecas_d import gasto, perna_t, tachas, cordao, usado, almofadao, assento, pebola, no, encosto, sinal, concha, capitone
from pecas_b import tons2, sujo
from pecas_c import ferro_velho, loft
from pecas_e import livro, fila
from pecas_f import poe, pilha, garrafa
from pecas_g2 import a5, liso5, papel, certo5, tb, rotu, R5
A5, L5, P5, W = 'atlas5', 'laca5', 'papel5', 'madeira'; G = gasto(.22, .42)
def cx(*a, **k): k.setdefault('corte', .7); return _cx(*a, **k)
def cil(r, h, x=0, y=0, z=0, n=14, b=.003, eixo='y', Rt=None): b = min(b, r * .4, h * .4); return mv(torno([(0, 0), (r - b, 0), (r, b), (r, h - b), (r - b, h), (0, h)], n, eixo), (x, y, z), Rt) # cilindro com quina, a partir da base
def cano(per, n=12, eixo='y'): return torno([(max(r, 1e-5), a) for r, a in per], n, eixo)
def anel(R0, r, x=0, y=0, z=0, n=20, k=6, Rt=None, sx=1., sz=1.): return mv(tubo([V3(R0 * sx * cos(a), 0, R0 * sz * sin(a)) for a in np.linspace(0, 2 * pi, n, endpoint=False)], r, k, True), (x, y, z), Rt) # argola deitada
def fora(q): return q if sinal(q) > 0 else vira(q) # pele fechada sempre virada para fora
def reta(a, b, r, n=6): return fora(tubo([V3(*a), V3(*b)], r, n))
def curva(pts, r, n=6, k=4): return fora(tubo(catmull([V3(*p) for p in pts], k), r, n))
def tabua(a, b, w, e, r=.004, ref=(0, 0, 1)): return fora(varrer([V3(*a), V3(*b)], ret(w, e, r, 1), ref)) # regua de a ate b (w = largura no sentido de ref x comprimento, e = espessura em ref)
def pano_mesa(r, n=30, k=6): return certo(superf(lambda u, v: V3(r * v * cos(2 * pi * u), 0, -r * v * sin(2 * pi * u)), n + 1, k + 1), 1) # disco deitado com varios aneis (a sombra das coisas em cima sai certa)
def elip(x, y, z, sx, sy, sz, Rt=None, n=12, m=8): return mv(mv(esfera(1, n, m), s=(sx, sy, sz)), (x, y, z), Rt)
def fila_(f, n): return junta(*[f(k) for k in range(n)])
def giro(f, n, a0=0.): return junta(*[mv(f(k), R=ry(a0 + 2 * pi * k / n)) for k in range(n)])
def roda(m, x, y, z, R0, raios=10, mat='fundido', cor='#2a2622', pneu=None, ar=.010, rr=.0032, cubo=.022, larg=.05, Rt=None): # roda de raios em pe (eixo em x)
    Q = rz(pi / 2) if Rt is None else Rt @ rz(pi / 2); m.add(mat, junta(anel(R0 - ar, ar, x, y, z, 26, 6, Q), mv(cil(cubo, larg, 0, -larg / 2, 0, 10), (x, y, z), Q), *[mv(reta((0, 0, 0), ((R0 - ar) * cos(a), 0, (R0 - ar) * sin(a)), rr, 4), (x, y, z), Q) for a in np.linspace(0, 2 * pi, raios, endpoint=False)]), cor=cor, ang=60)
    if pneu: m.add('tinta', anel(R0, ar * 1.05, x, y, z, 26, 6, Q), cor=pneu, ang=70)
def copo(m, x, y, z, r=.034, h=.085, cor='#5c6a68', cheio=None): # copo baixo grosso; cheio = cor da bebida
    m.add('brilho', mv(torno([(0, 0), (r * .9, 0), (r, .004), (r * 1.06, h), (r * .98, h), (r * .90, h * .45 if cheio else .010), (0, h * .45 if cheio else .010)], 12), (x, y, z)), cor=cor if not cheio else (lambda V, a=srgb(cor), b=srgb(cheio), y0=y + h * .5: np.where((V[:, 1] < y0)[:, None], b, a)), ang=50)
def taca(m, x, y, z, h=.17, r=.036, cor='#5c6a68', vinho=False): m.add('brilho', mv(torno([(0, .002), (r * .92, 0), (r * .92, .003), (.006, .010), (.0045, h * .20), (.0050, h * .46), (r * .60, h * .56), (r, h * .74), (r * .86, h), (r * .80, h), (r * .92, h * .74), (0, h * .66 if vinho else h * .56)], 12), (x, y, z)), cor=(lambda V, y0=y + h * .72, y1=y + h * .54: np.where(((V[:, 1] < y0) & (V[:, 1] > y1))[:, None], srgb('#3a0a10'), srgb('#5c6a68'))) if vinho else cor, ang=50)
def garrafaV(m, x, y, z, k=0, h=.30, cor='#14241a', a=0., Rt=None): # garrafa de vinho/bebida com rotulo da folha 5 (k = 0..2)
    r = h * .125; M_ = np.eye(3) if Rt is None else Rt; m.add('brilho', mv(torno([(0, .010), (r * .8, 0), (r, .006), (r, h * .60), (r * .92, h * .68), (r * .42, h * .78), (r * .38, h * .92), (r * .46, h * .93), (r * .46, h * .97), (r * .36, h * .975), (0, h)], 12), (x, y, z), M_), cor=cor, ang=48); m.add(A5, mv(rotu(f'vinho{k}', r * 1.02, h * .18, h * .50, 2.4), (x, y, z), M_ @ ry(a)))
def livros(m, x, y, z, n, sem=0, a=0.): # pilha de livros deitados; devolve a altura do topo
    r = np.random.default_rng(sem); yy = y
    for k in range(n): w, h, d = r.uniform(.022, .045), r.uniform(.19, .25), r.uniform(.13, .17); m.add('atlas', mv(mv(livro(int(r.integers(32)), w, h, d), (h / 2, w / 2, d / 2), rz(pi / 2)), (x + r.normal(0, .006), yy, z + r.normal(0, .006)), ry(a + r.normal(0, .22))), atlas=True); yy += w + .001
    return yy
def franja(m, C, l=.05, cor='#8a7a50', passo=.012, r=.0022): P_ = reamostra(np.asarray(C, float), max(2, int(comp(np.asarray(C, float))[-1] / passo))); m.add('tinta', junta(*[tubo([p, p + V3(.004 * sin(i * 2.1), -l * .5, .003 * cos(i * 1.7)), p + V3(.006 * sin(i * 1.3), -l, .003)], [r, r * .9, r * .4], 3, tampas=False) for i, p in enumerate(P_)]), cor=cor, ang=80)
def pregas(w, h, amp=.03, n=7, nu=40, nv=7, sem=0, prende=None, abre=.25, su=None, barra=.02): # cortina pregueada pendurada (alto em y = 0), para baixo ate -h; prende = (altura, quanto fecha) do cordao
    o = np.random.default_rng(sem).random(6) * 6
    def f(u, v):
        x = (u - .5) * w; k = 1.
        if prende: k = 1 - prende[1] * exp(-((v * h - prende[0]) / .22) ** 2)
        z = amp * (.55 + abre * v * 2) * sin(2 * pi * n * u + .8 * sin(3 * u + o[0]) + .4 * v * sin(o[1] + 5 * u)) + amp * .35 * sin(2 * pi * n * 2.3 * u + o[2]) * v; return V3(x * k + .010 * v * sin(9 * u + o[3]), -v * h - barra * v ** 6 * abs(sin(pi * n * u + o[4])), z * (1 if k > .9 else .8))
    return superf(f, nu, nv, su or w, h)
def duas(q): return junta(q, vira(q)) # aparece dos dois lados
def espfera(r, reg, n=24, k=13): # esfera com um desenho inteiro da folha 5 em volta (mapa do globo, bolas)
    q = superf(lambda u, v: V3(r * cos((v - .5) * pi) * cos(2 * pi * u), r * sin((v - .5) * pi), -r * cos((v - .5) * pi) * sin(2 * pi * u)), n + 1, k); q = q if sinal(q) > 0 else vira(q); return noAtlas(q, reg)
def bolaB(k, r=.0286): x0, y0, x1, y1 = R5['bolas']; w, h = (x1 - x0) / 8, (y1 - y0) / 2; return espfera(r, (x0 + (k % 8) * w, y0 + (k // 8) * h, x0 + (k % 8 + 1) * w, y0 + (k // 8 + 1) * h), 10, 7) # bola de bilhar k (0 = branca)
def pe_t(m, x, z, h, r=.028, y=0, mat=W, cor=None): # perna torneada inteira, com o cubo de encaixe em cima
    c = cor or G; m.add(mat, mv(perna_t(h, r), (x, y, z)), cor=c, ang=50); y0 = h * .355 / .44; m.add(mat, cx(r * 2.15, h - y0, r * 2.15, x, y + (y0 + h) / 2, z, .004, veio=1), cor=c)
def saca(m, x, y, z, k=1., a=0., cor='#6e5a3c', sem=0, aberta=False, cheio='#4a2414', tomba=0.): # saco de estopa em pe (amarrado ou aberto com graos)
    o = np.random.default_rng(sem).random(4) * 9; Q = ry(a) @ rz(tomba)
    def f(u, v):
        t = 2 * pi * u; w = np.interp(v, [0, .06, .30, .62, .80, .88, .93, 1] if not aberta else [0, .06, .30, .70, .90, .97, 1, 1.01], [.150, .195, .225, .205, .130, .040, .050, .095] if not aberta else [.150, .195, .225, .215, .205, .215, .225, .21]); h = np.interp(v, [0, .06, .8, 1], [0, .015, .52, .66] if not aberta else [0, .015, .40, .47]); c, s_ = cos(t), sin(t); e = 2.6; q = (abs(c) ** e + abs(s_) ** e) ** (-1 / e)
        g = 1 + .035 * sin(3 * t + o[0] + 5 * v) * sin(9 * v + o[1]) + (.10 * sin(11 * t + o[2]) * np.clip((v - .72) / .15, 0, 1) if not aberta else .02 * sin(9 * t)); return V3(w * q * c * g, h * (1 - .02 * sin(2 * t + o[3])), -w * .74 * q * s_ * g)
    q = superf(f, 25, 15); m.add('feltro', mv(duas(q) if aberta else fora(q), (x, y, z), Q, k), cor=sujo(cor, '#3a2814', 9), ang=80)
    if aberta: m.add('feltro', mv(certo(superf(lambda u, v: V3(.20 * v * cos(2 * pi * u) * 1.05, .415 + .035 * (1 - v * v), -.150 * v * sin(2 * pi * u) * 1.05), 17, 5), 1), (x, y, z), Q, k), cor=lambda V: srgb(cheio) * (1 + .9 * ruido(V, 120.)[:, None])); r = np.random.default_rng(sem + 3); m.add('tinta', junta(*[mv(elip(0, 0, 0, .010, .007, .007, n=6, m=4), V3(x, y, z) + (Q @ V3(.16 * cos(b) * d, .455 - .04 * d * d, .12 * sin(b) * d)) * k, ry(b * 3)) for b, d in zip(r.uniform(0, 6.3, 26), r.random(26) ** .5)]), cor=cheio, ang=80)
    else: m.add('tinta', mv(anel(.046, .006, 0, .575, 0, 12, 4, None, 1., .74), (x, y, z), Q, k), cor='#5a4a2c')
def lenha(m, x, y, z, L=.38, r=.045, Rt=None, sem=0, meia=False): # um toco de lenha deitado em x, com casca e as pontas claras
    o = np.random.default_rng(sem); Q = np.eye(3) if Rt is None else Rt; n = 9; a0, a1 = (0, pi) if meia else (0, 2 * pi); t = np.linspace(a0, a1, n + 1); R_ = r * (1 + .10 * np.sin(3 * t + sem) * (0 if meia else 1)); G_ = np.array([[V3(xx, q * sin(a), q * cos(a)) for xx in (-L / 2, 0, L / 2)] for a, q in zip(t, R_)])
    q = grade(G_, t * r * 3, [0, .45, .9]); c = V3(0, r * .3 if meia else 0, 0); q = q if ((q[0][q[1]].mean(1) - c) * np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]])).sum() > 0 else vira(q); m.add('casca', mv(q, (x, y, z), Q), cor=lambda V: srgb(['#6a5038', '#5a4634', '#7a6048'][sem % 3]) * (1 + .4 * ruido(V, 14.)[:, None]), ang=60)
    p = []
    for s in (-1, 1): b = np.concatenate([G_[:, 0 if s < 0 else 2], [[s * L / 2, c[1], 0]]]); f_ = np.array([[i, i + 1, n + 1] for i in range(n)] + ([[n, 0, n + 1]] if meia else [])); e = np.cross(b[f_[:, 1]] - b[f_[:, 0]], b[f_[:, 2]] - b[f_[:, 0]]).sum(0)[0]; f_ = f_ if e * s > 0 else f_[:, ::-1]; p.append((b, f_, b[f_][..., 1:] * 1.))
    if meia: b = np.array([G_[0, 0], G_[0, 2], G_[-1, 2], G_[-1, 0]]); f_ = np.array([[0, 1, 2], [0, 2, 3]]); f_ = f_ if np.cross(b[1] - b[0], b[2] - b[0])[1] < 0 else f_[:, ::-1]; p.append((b, f_, b[f_][..., [0, 2]]))
    m.add('velha', mv(junta(*p), (x, y, z), Q), cor=lambda V: srgb('#b08a5c') * (1 + .35 * ruido(V, 60.)[:, None]))
def balde(m, x, y, z, r=.15, h=.26, cor='#8a8a84', a=0., tomba=0.): # balde de lata com alca caida
    Q = ry(a) @ rz(tomba); m.add('fundido', mv(cano([(0, .008), (r * .74, .006), (r * .76, 0), (r * .78, .006), (r * .98, h - .01), (r * 1.03, h - .006), (r * 1.03, h + .002), (r * .97, h), (r * .74, .016), (0, .016)], 20), (x, y, z), Q), cor=lambda V: ferro_velho(cor, '#5a2c16', '#2a2622')(V), ang=45); m.add('fundido', mv(tubo([V3(r * cos(t), h - .03 - .02 * sin(t), r * .98 * sin(t) * .98 + .012) for t in np.linspace(0, pi, 11)], .0035, 5), (x, y, z), Q), cor='#3a3632')
def recorta(q, d): # fica so com a parte da peca onde d >= 0 (d por ponto da malha), com a borda lisa
    V, F, U = np.asarray(q[0]), np.asarray(q[1]), np.asarray(q[2]); PV, PU = [], []
    for f_, u_ in zip(F, U):
        w = d[f_]; pts = [(V[i], u) for i, u in zip(f_, u_)]; out = []
        if (w < 0).all(): continue
        for a in range(3):
            b = (a + 1) % 3
            if w[a] >= 0: out.append(pts[a])
            if (w[a] >= 0) != (w[b] >= 0): t = w[a] / (w[a] - w[b]); out.append((pts[a][0] + (pts[b][0] - pts[a][0]) * t, pts[a][1] + (pts[b][1] - pts[a][1]) * t))
        for k in range(1, len(out) - 1): PV += [out[0][0], out[k][0], out[k + 1][0]]; PU.append([out[0][1], out[k][1], out[k + 1][1]])
    return np.array(PV), np.arange(len(PV)).reshape(-1, 3), np.array(PU)
def apaga(m, nome, k=.40, b=.62, so=None): # a mesma peca com os panos desbotados e empoeirados (k = quanta cor sobra, b = brilho)
    m.nome = nome
    for q in m.p:
        if q['m'] in ('madeira', 'velha', 'fundido', 'cromado', 'latao') or so and q['m'] not in so or q['c'] is None: continue
        def cor(V, c0=q['c']): c = np.asarray(c0(V) if callable(c0) else srgb(c0) * np.ones((len(V), 1))); l = c @ np.array([[.30], [.58], [.12]]); return (l + (c - l) * k) * b * V3(1.06, 1, .90)
        q['c'] = cor
    return m
