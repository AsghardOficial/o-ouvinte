# pecas_s1.py — lojas do shopping (Temporada 2): produtos com embalagem, gondolas e estantes de parede ja cheias
# frente = +z; o primeiro andar de cada estante tem um vao no meio (e ali que o jogo pode deixar um item da missao)
from base import *
import folha as FL
from pecas_b import tons2, sujo
from pecas_c import loft, rebite, ferro_velho
from pecas_e import tab, cabide, roupa
from pecas_f import urso, trem, bolaL, tamborzinho, bloco, piao, pilha, poe, descascada, garrafa, pote, caixaFerr, tinta_, corda, almotolia, sinal
def n3(p, n): x0, y0, x1, y1 = FL.REG3[n]; U = np.clip(p[2], 0, 1); return p[0], p[1], np.stack([(x0 + 1.5 + U[..., 0] * (x1 - x0 - 3)) / 2048, 1 - (y1 - 1.5 - U[..., 1] * (y1 - y0 - 3)) / 2048], -1) # textura 0..1 -> desenho "n" da folha do shopping
def rec3(p, n, u0, v0, u1, v1): U = p[2]; return n3((p[0], p[1], np.stack([u0 + U[..., 0] * (u1 - u0), v0 + U[..., 1] * (v1 - v0)], -1)), n)
def embal(reg, w, h, d, u=.10, costas=False): # caixa de produto: frente com o desenho, lados e tampa na cor da borda (base em y = 0)
    ps = [n3(retg(w, h, 0, h / 2, d / 2), reg)]
    for s in (-1, 1): ps.append(rec3(mv(retg(d, h, 0, h / 2, 0), (s * w / 2, 0, 0), ry(s * pi / 2)), reg, *((.02, 0, .02 + u, 1) if s < 0 else (.98 - u, 0, .98, 1))))
    ps.append(rec3(mv(retg(w, d), (0, h, 0), rx(-pi / 2)), reg, 0, .925, 1, .985)); costas and ps.append(rec3(mv(retg(w, h, 0, h / 2, 0), (0, 0, -d / 2), ry(pi)), reg, 0, 0, 1, 1)); return junta(*ps)
def rotulo3(reg, r, y, h, larg=2.4, n=6): # etiqueta em volta de um frasco
    r = r * 1.022; G = np.array([[V3(r * sin(a), yy, r * cos(a)) for yy in (y, y + h)] for a in np.linspace(-larg / 2, larg / 2, n)]); q = grade(G, np.linspace(0, 1, n), [0, 1]); q = q if (np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]])[:, 2]).sum() > 0 else vira(q); return n3(q, reg)
def frasco(m, x, y, z, k, h=.20, r=.032, a=0., tipo=0): # shampoo, locao, alcool: corpo de plastico, tampa e rotulo
    c = ['#c8a8d8', '#e8c8b0', '#a8c8d8', '#e8c8d0', '#1a2430', '#d8c088', '#c8d4d8', '#c08a2a', '#1a0e08', '#c81e3a', '#a81414', '#b0d0e0'][k]; t = ['#e8e8e8', '#8a3a1c', '#1e58b8', '#e8a0b8', '#0c0c10', '#8a5a1a', '#1e3a8a', '#e0b41c', '#5a3a1a', '#f0f0f0', '#e0e0e0', '#1a5aa0'][k]
    pf = [(0, .002), (r * .92, 0), (r, .006), (r, h * .72), (r * .88, h * .80), (r * .46, h * .85), (r * .46, h * .87)] if tipo == 0 else [(0, .002), (r * .94, 0), (r, .005), (r * .96, h * .40), (r * .80, h * .62), (r * .50, h * .82), (r * .50, h * .87)]
    m.add('brilho', mv(torno(pf, 9), (x, y, z)), cor=c, ang=60); m.add('brilho', mv(torno([(r * .56, h * .86), (r * .56, h), (0, h)], 7), (x, y, z)), cor=t, ang=50); m.add('atlas3', mv(rotulo3(f'rot{k}', r, h * .14, h * .50, 2.5), (x, y, z), ry(a)), atlas=True, ang=80)
def Ys(alt, n=None): n = n or max(3, int(round(alt / .42))); return [.08 + i * (alt - .12) / (n - 1) for i in range(n)] # as mesmas alturas das prateleiras do jogo
def enche(m, r, x0, x1, y, alt, zf, prof, fams, falta=.16, vao=0.): # poe produtos lado a lado de x0 a x1; vao = meia largura livre no meio
    x = x0 + .015 + .03 * r.random(); f = fams[int(r.integers(len(fams)))]; n = 0
    while x < x1 - .05:
        if n <= 0: f = fams[int(r.integers(len(fams)))]; n = int(r.integers(2, 6))
        if r.random() < falta: x += .06 + .16 * r.random(); n -= 1; continue
        if vao and -vao - .22 < x < vao: x = vao; continue
        w = f(m, r, x, y, zf, alt, prof, x1 - x); n -= 1; x += (w if w else .08) + .006 + .012 * r.random()

# ---------- familias de produtos: (m, sorteio, x esquerda, y, z da frente, altura livre, fundo, espaco) -> largura usada (0 = nao coube) ----------
def F_brinq(m, r, x, y, zf, alt, prof, lx):
    k = int(r.integers(12)); h = min(alt - .02, .20 + .10 * r.random()); w = h * .80; d = min(prof * .5, .08 + .06 * r.random())
    if w > lx: return 0
    if r.random() < .10: q = mv(embal(f'brinq{k}', w, h, d), (0, d, 0), rx(-pi / 2)); m.add('laca3', mv(q, (x + w / 2, y, zf - h * .55), ry(r.normal(0, .25))), atlas=True); return w # tombada
    n = 1 + (r.random() < .5); [m.add('laca3', mv(embal(f'brinq{k}', w, h, d), (x + w / 2 + r.normal(0, .003), y, zf - .015 - d / 2 - i * (d + .006)), ry(r.normal(0, .05))), atlas=True) for i in range(n)]; return w
def ursoP(m, x, y, z, k, a, cor, laco): # urso de pelucia leve
    R_ = ry(a); T_ = lambda q: mv(q, (x, y, z), R_ @ np.diag([k, k, k])); c = tons2(cor, .35, 40); B = lambda px, py, pz, r, sx=1, sy=1, sz=1, n=8, j=6: bola(px, py, pz, r, n, j, (sx, sy, sz))
    m.add('feltro', T_(junta(B(0, .075, 0, .070, 1, 1.05, .92, 10, 7), B(0, .182, .004, .054, 1.06, .96, .96, 10, 7), *[B(s * .044, .226, -.002, .020, 1, 1, .6, 6, 4) for s in (-1, 1)], *[B(s * .072, .092, .022, .026, .8, 1.35, .9, 6, 5) for s in (-1, 1)], *[B(s * .046, .026, .066, .030, .95, .85, 1.5, 7, 5) for s in (-1, 1)])), cor=c, ang=80)
    m.add('feltro', T_(junta(B(0, .170, .050, .024, 1.1, .85, .8, 7, 5), *[B(s * .046, .028, .105, .020, 1, .9, .35, 6, 4) for s in (-1, 1)])), cor='#a89878', ang=80); m.add('brilho', T_(junta(*[B(s * .020, .196, .053, .0062, 1, 1, 1, 5, 4) for s in (-1, 1)], B(0, .178, .070, .0075, 1.2, .8, .7, 5, 4))), cor='#0a0706', ang=80)
    m.add('linho', T_(junta(tubo([V3(.047 * cos(t), .131 + .004 * sin(2 * t), .043 * sin(t)) for t in np.linspace(0, 2 * pi, 10, endpoint=False)], .0085, 4, True), *[tri3(V3(0, .131, .052), V3(s * .038, .148, .056), V3(s * .038, .114, .056)) for s in (-1, 1)])), cor=laco)
def tremP(m, x, y, z, a): # trenzinho leve: maquina e um vagao
    T_ = lambda q: mv(q, (x - .05, y, z), ry(a)); V_, Z_, O_ = '#7a1c16', '#24466a', '#8a6a24'; m.add('verniz', T_(junta(tab(.115, .014, .050, 0, .026, 0), tab(.040, .050, .046, .036, .058, 0), tab(.075, .012, .046, .100, .026, 0))), cor=Z_)
    m.add('verniz', T_(junta(mv(torno([(0, 0), (.021, 0), (.021, .070), (0, .072)], 9, 'x'), (-.052, .054, 0)), tab(.050, .007, .056, .036, .086, 0))), cor=V_, ang=50); m.add('verniz', T_(tab(.070, .028, .044, .100, .046, 0)), cor=O_); m.add('tinta', T_(junta(mv(torno([(.007, 0), (.007, .022), (.011, .032), (0, .032)], 7), (-.036, .072, 0)), *[mv(torno([(.0135, 0), (.0135, .008), (0, .008)], 8, 'z'), (wx, .0135, s * .025), ry(0 if s > 0 else pi)) for wx in (-.036, .038, .078, .122) for s in (-1, 1)])), cor='#1c1612', ang=40)
def tri3(a, b, c): V = np.array([a, b, c]); F = np.array([[0, 1, 2]]); q = (V, F, uvcaixa(V, F)); return junta(q, vira(q))
def tamborP(m, x, y, z, cor='#8a1c18'): m.add('verniz', mv(torno([(.080, .012), (.080, .098)], 14), (x, y, z)), cor=cor, ang=60); m.add('verniz', mv(torno([(.080, 0), (.086, 0), (.086, .016), (.080, .016)], 14), (x, y, z)), cor='#b8922a'); m.add('verniz', mv(torno([(.080, .094), (.086, .094), (.086, .110), (.078, .110), (0, .106)], 14), (x, y, z)), cor='#c0b48c'); m.add('tinta', mv(junta(*[tubo([V3(.082 * cos(i * pi / 5), .014 if i % 2 else .096, .082 * sin(i * pi / 5)), V3(.082 * cos((i + 1) * pi / 5), .096 if i % 2 else .014, .082 * sin((i + 1) * pi / 5))], .0022, 3) for i in range(10)], *[tubo([V3(-.05, .113, .02 * s), V3(.10, .122, .035 * s)], .0036, 5) for s in (-1, 1)]), (x, y, z)), cor='#c8b88c')
def F_pelucia(m, r, x, y, zf, alt, prof, lx):
    k = min((alt - .03) / .25, .85 + .5 * r.random()); w = .19 * k
    if w > lx: return 0
    ursoP(m, x + w / 2, y, zf - .10 * k, k, r.normal(0, .25), ['#6a4526', '#8a7a62', '#4a3a34', '#7a5a5a'][int(r.integers(4))], ['#6a1a1c', '#1c3a6a', '#2a5a34'][int(r.integers(3))]); return w
def F_avulso(m, r, x, y, zf, alt, prof, lx): # bola, tambor, trem, robo e carrinho de lata
    t = int(r.integers(5)); w = (.18, .20, .30, .15, .24)[t]
    if w > lx: return 0
    X, Z = x + w / 2, zf - .13
    if t == 0: m.add('laca3', mv(n3((lambda q: (q[0], q[1], esf_uv(q)))(esfera(.085, 13, 8)), ('bolaF', 'bolaB', 'bolaV')[int(r.integers(3))]), (X, y + .085, Z), ry(r.random() * 6) @ rx(r.random())), atlas=True, ang=80)
    elif t == 1: tamborP(m, X, y, Z, ['#8a1c18', '#1c3a6a', '#2a5a34'][int(r.integers(3))])
    elif t == 2: tremP(m, X, y, Z, r.normal(0, .2))
    elif t == 3: roboT(m, X, y, Z, r.normal(0, .3), 1. if r.random() < .5 else .85, ['#8a1c18', '#1c3a6a', '#7a6a20'][int(r.integers(3))])
    else: carrinhoT(m, X, y, Z, pi / 2 + r.normal(0, .3), ['#8a1410', '#1a3a7a', '#a87a14', '#1c5a34'][int(r.integers(4))])
    return w
def esf_uv(q): V = q[0][q[1]]; rr = np.linalg.norm(V, axis=2); a = np.arctan2(V[..., 2], V[..., 0]) / (2 * pi) % 1; a0 = a[:, :1]; a = a + (a - a0 < -.5) * 1. - (a - a0 > .5) * 1.; lo = np.minimum(a.min(1), 0)[:, None]; a = a - lo; hi = np.maximum(a.max(1) - 1, 0)[:, None]; return np.stack([a - hi, np.arcsin(np.clip(V[..., 1] / rr, -1, 1)) / pi + .5], -1)
def roboT(m, x, y, z, a, k, cor): # robo de lata
    c, g, R_ = [], [], ry(a); b = lambda w, h, d, px, py, pz: cx(w, h, d, px, py, pz, .006, 1, corte=0)
    tb = lambda w, h, d, px, py, pz: tab(w, h, d, px, py, pz); c += [b(.085, .080, .055, 0, .125, 0), *[tb(.020, .062, .028, s * .058, .122, 0) for s in (-1, 1)], *[tb(.034, .070, .040, s * .024, .046, 0) for s in (-1, 1)]]; g += [b(.062, .052, .050, 0, .195, 0), *[tb(.040, .014, .056, s * .024, .008, .006) for s in (-1, 1)], tb(.026, .012, .026, 0, .170, 0), mv(torno([(.004, 0), (.004, .022), (.008, .024), (.008, .034), (0, .036)], 5), (0, .221, 0)), bola(-.058, .084, 0, .013, 6, 4), bola(.058, .084, 0, .013, 6, 4)]
    T_ = lambda q: mv(q, (x, y, z), R_ @ np.diag([k, k, k])); m.add('verniz', T_(junta(*c)), cor=tons2(cor, .25, 30)); m.add('cromado', T_(junta(*g)), cor='#9a9a96'); m.add('brilho', T_(junta(bola(-.014, .200, .026, .0085, 6, 4), bola(.014, .200, .026, .0085, 6, 4), *[bola(-.022 + .022 * i, .138, .028, .006, 5, 3) for i in range(3)])), cor='#c8a02a'); m.add('tinta', T_(junta(tab(.034, .006, .002, 0, .182, .0262), tab(.064, .028, .002, 0, .116, .0282))), cor='#14141a')
def carrinhoT(m, x, y, z, a, cor): # carrinho de lata
    q = loft([[0, .034, -.105], [0, .038, -.10], [0, .040, -.04], [0, .040, .04], [0, .034, .095], [0, .028, .108]], [.030, .040, .043, .043, .040, .030], [.016, .024, .026, .024, .018, .010], 12, 4.); t = loft([[0, .064, -.066], [0, .078, -.050], [0, .080, -.005], [0, .072, .022], [0, .058, .044]], [.030, .032, .032, .031, .030], [.004, .014, .015, .010, .002], 12, 4.)
    R_ = ry(a); m.add('verniz', mv(P(q), (x, y, z), R_), cor=tons2(cor, .3, 30), ang=50); m.add('brilho', mv(P(t), (x, y, z), R_), cor='#1a2024', ang=50); m.add('verniz', mv(tab(.060, .003, .050, 0, .0955, -.022), (x, y, z), R_), cor=cor); m.add('preto', mv(junta(*[mv(torno([(0, -.008), (.021, -.008), (.021, .008), (0, .008)], 8, 'x'), (s * .042, .021, zz)) for s in (-1, 1) for zz in (-.062, .062)]), (x, y, z), R_)); m.add('cromado', mv(junta(*[mv(torno([(0, -.0088), (.010, -.0088), (.010, .0088), (0, .0088)], 8, 'x'), (s * .042, .021, zz)) for s in (-1, 1) for zz in (-.062, .062)], tab(.078, .008, .006, 0, .026, .110), tab(.078, .008, .006, 0, .028, -.108)), (x, y, z), R_))
def F_med(m, r, x, y, zf, alt, prof, lx): # caixinhas iguais empilhadas
    k = int(r.integers(16)); w = .10 + .04 * r.random(); h = w * .66; d = .035 + .02 * r.random(); n = int(min(3, (alt - .02) // h)); n = int(r.integers(1, max(2, n + 1)))
    if w > lx: return 0
    fu = 1 + (r.random() < .45)
    for j in range(fu): [m.add('atlas3', mv(embal(f'med{k}', w, h, d), (x + w / 2 + r.normal(0, .002), y + i * (h + .0004), zf - .014 - d / 2 - j * (d + .004)), ry(r.normal(0, .06))), atlas=True) for i in range(n - (j > 0 and r.random() < .3))]
    return w
def F_frasco(m, r, x, y, zf, alt, prof, lx):
    k = int(r.integers(8)); h = min(alt - .02, .15 + .08 * r.random()); rr = .026 + .010 * r.random()
    if 2 * rr > lx: return 0
    [frasco(m, x + rr, y, zf - .02 - rr - j * (2 * rr + .004), k, h, rr, r.normal(0, .35), k % 2) for j in range(1 + (r.random() < .35))]; return 2 * rr
def F_eletro(m, r, x, y, zf, alt, prof, lx):
    k = int(r.integers(10)); s = min(alt - .02, .22 + .14 * r.random()); d = min(prof - .05, s * .7)
    if s > lx: return 0
    m.add('atlas3', mv(embal(f'eletro{k}', s, s, d), (x + s / 2, y, zf - .012 - d / 2), ry(r.normal(0, .05))), atlas=True)
    if 2 * s < alt - .02 and r.random() < .5: k2 = k if r.random() < .6 else int(r.integers(10)); m.add('atlas3', mv(embal(f'eletro{k2}', s, s, d), (x + s / 2 + r.normal(0, .01), y + s, zf - .012 - d / 2), ry(r.normal(0, .08))), atlas=True)
    return s
def F_radio(m, r, x, y, zf, alt, prof, lx): # radio gravador de duas caixas
    w = .40 + .08 * r.random(); h = min(alt - .07, .18)
    if w > lx or alt < .20: return 0
    boombox(m, x + w / 2, y, zf - .10, w, h, r.normal(0, .08), ['#1a1a1e', '#5a5c60', '#6a1412'][int(r.integers(3))]); return w
def F_tvzinha(m, r, x, y, zf, alt, prof, lx):
    w = min(.42, alt * 1.08)
    if w > lx or alt < .30: return 0
    tubo14(m, x + w / 2, y, zf - .17, w, r.normal(0, .08)); return w
def boombox(m, x, y, z, w, h, a, cor):
    R_ = ry(a); p = lambda mt, q, **k: m.add(mt, mv(q, (x, y, z), R_), **k); p('verniz', cx(w, h, .10, 0, h / 2 + .004, 0, .010, 1, corte=0), cor=tons2(cor, .2, 20)); f = .052
    for s in (-1, 1): p('fundido', mv(torno([(h * .36, 0), (h * .32, .006), (h * .10, .001), (0, .008)], 12, 'z'), (s * w * .335, h * .44, f - .002)), cor='#26262a', ang=50); p('cromado', mv(torno([(h * .36, .005), (h * .385, .005), (h * .385, .0)][::-1], 12, 'z'), (s * w * .335, h * .44, f - .002)), cor='#8a8c8e')
    p('brilho', tab(w * .27, h * .42, .010, 0, h * .32, f), cor='#0c0c10'); [p('cromado', mv(disco(h * .055, 7), (s * w * .06, h * .34, f + .0055))) for s in (-1, 1)]; p('tinta', tab(w * .30, h * .15, .006, 0, h * .70, f), cor='#a89a70'); p('tinta', tab(.002, h * .15, .0075, w * .04, h * .70, f), cor='#a01a10'); p('cromado', junta(*[tab(w * .038, .008, .016, (i - 2.5) * w * .046, h + .006, .012) for i in range(6)]))
    p('cromado', tubo([V3(-w * .42, h * .9, 0), V3(-w * .42, h + .040, 0), V3(-w * .38, h + .050, 0), V3(w * .38, h + .050, 0), V3(w * .42, h + .040, 0), V3(w * .42, h * .9, 0)], .0055, 5)); p('cromado', tubo([V3(w * .30, h, -.04), V3(w * .30 + .10, h + .20, -.05)], .0018, 3))
def tubo14(m, x, y, z, w, a=0., cor='#1c1c20', tela='#060a0a'): # televisor de tubo
    R_ = ry(a); h = w * .82; p = lambda mt, q, **k: m.add(mt, mv(q, (x, y, z), R_), **k); per = [(0, 0), (.012, .006), (.016, .016), (.016, .040)]; p('verniz', P(loft([[0, h / 2 + .012, .15], [0, h / 2 + .012, .06], [0, h / 2 + .004, -.02], [0, h * .44, -.15], [0, h * .42, -.17]], [w / 2, w / 2, w * .47, w * .28, w * .22], [h / 2, h / 2, h * .47, h * .27, h * .20], 20, 7.)), cor=tons2(cor, .2, 12), ang=40)
    G = np.array([[V3((u - .5) * w * .74 - w * .075, h * .55 + (v - .5) * h * .72, .158 + .012 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)) for v in np.linspace(0, 1, 6)] for u in np.linspace(0, 1, 7)]); q = grade(G, np.linspace(0, 1, 7), np.linspace(0, 1, 6)); q = q if (np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]])[:, 2]).sum() > 0 else vira(q); p('brilho', q, cor=tela, ang=80); p('fundido', moldura2(w * .76, h * .74, -w * .075, h * .55, .152, .020, .014), cor='#0c0c0e')
    [p('cromado', mv(torno([(.013, 0), (.012, .010), (0, .012)], 10, 'z'), (w * .395, h * (.80 - .15 * i), .150)), cor='#6a6a6c') for i in range(2)]; p('fundido', junta(*[tab(w * .10, .003, .002, w * .395, h * (.46 - .035 * i), .1512) for i in range(7)]), cor='#4a4a4e'); [p('fundido', tab(w * .14, .014, .20, s * w * .3, .007, 0), cor='#0a0a0c') for s in (-1, 1)]
def moldura2(w, h, x, y, z, b, e): return junta(tab(w + 2 * b, b, e, x, y + h / 2 + b / 2, z), tab(w + 2 * b, b, e, x, y - h / 2 - b / 2, z), tab(b, h, e, x - w / 2 - b / 2, y, z), tab(b, h, e, x + w / 2 + b / 2, y, z))
def livroM(k, w, h, d): # livro moderno: lombada da folha nova, capas na mesma cor, miolo de papel; lombada em z = 0
    L = n3(retg(w, h, 0, h / 2, 0), f'esp{k}'); ps = [L]
    for s in (-1, 1): ps.append(rec3(mv(retg(d, h, 0, h / 2, 0), (s * w / 2, 0, -d / 2), ry(s * pi / 2)), f'esp{k}', .06, .20, .16, .80))
    ps.append(rec3(mv(retg(w - .003, d - .006), (0, h - .004, -d / 2), rx(-pi / 2)), 'desap', .04, .93, .10, .97)); return junta(*ps)
def F_livros(m, r, x, y, zf, alt, prof, lx): # um punhado de livros em pe (as vezes o ultimo tomba) ou a capa virada para a frente
    x0 = x; ps = []; p = min(prof - .04, .17)
    if r.random() < .16 and lx > .20: # capa de frente, varios atras
        k = int(r.integers(16)); h = min(alt - .02, .21 + .05 * r.random()); w = h * .74; [ps.append(mv(rec3(retg(w, h, 0, h / 2, 0), f'capa{k}', 0, 0, 1, 1), (x + w / 2, y + .001, zf - .030 - .016 * i), rx(-.10))) for i in range(2)]; [m.add('tinta', mv(tab(w, h, .013, 0, h / 2, -.008), (x + w / 2, y + .001, zf - .030 - .016 * i), rx(-.10)), cor='#8a8270') for i in range(2)]; m.add('papel3', junta(*ps), atlas=True); return w
    n = int(r.integers(5, 13)); ig = r.random() < .30; k = int(r.integers(48)); w0, h0 = .018 + .020 * r.random(), .19 + .08 * r.random()
    for i in range(n):
        w = w0 if ig else np.clip(w0 + r.normal(0, .007), .012, .046); h = min(alt - .015, h0 if ig else h0 + r.normal(0, .022))
        if x + w - x0 > lx: break
        ps.append(mv(livroM(k if ig else int(r.integers(48)), w, h, p + r.normal(0, .006)), (x + w / 2, y, zf - .025 + r.normal(0, .004)))); x += w + .0008
    if r.random() < .35 and x0 + lx - x > .12: a = .20 + .25 * r.random(); w = .026; h = min(alt - .04, .22); ps.append(mv(livroM(int(r.integers(48)), w, h, p), (x + w / 2 * cos(a) + .002 + h * sin(a) * 0, y + w / 2 * sin(a), zf - .025), rz(a) if False else rz(a))) ; x += w + h * sin(a) * 0 + .04
    ps and m.add('papel3', junta(*ps), atlas=True, ao=.95); return x - x0
def F_sapcaixa(m, r, x, y, zf, alt, prof, lx): # caixas de sapato empilhadas
    k = int(r.integers(4)); w, h = .20, .105; n = int(r.integers(1, max(2, int((alt - .01) // h) + 1)))
    if w > lx: return 0
    for i in range(n): m.add('atlas3', mv(embal(f'sap{k if r.random() < .7 else int(r.integers(4))}', w, h - .002, min(prof - .03, .31), .05), (x + w / 2 + r.normal(0, .004), y + i * h, zf - .02 - min(prof - .03, .31) / 2), ry(r.normal(0, .03))), atlas=True)
    return w
def F_papelao(m, r, x, y, zf, alt, prof, lx):
    w = min(lx, .30 + .22 * r.random()); h = min(alt - .02, .20 + .18 * r.random()); d = min(prof - .04, .30 + .10 * r.random())
    if w < .24: return 0
    caixaK(m, x + w / 2, y, zf - .02 - d / 2, w, h, d, int(r.integers(4)), r.normal(0, .04), int(r.integers(9))); return w
def caixaK(m, x, y, z, w, h, d, k=0, a=0., sem=0, aberta=False): # caixa de papelao com estampa, fita e abas
    R_ = ry(a); T_ = lambda q: mv(q, (x, y, z), R_); reg = f'papelao{k}'; am = np.random.default_rng(sem); esc = .84 + .20 * am.random(); cr = '#%02x%02x%02x' % tuple(int(255 * min(1, esc * f)) for f in (1, .985, .96)); ps = [n3(retg(w, h, 0, h / 2, d / 2), reg), n3(mv(retg(w, h, 0, h / 2, 0), (0, 0, -d / 2), ry(pi)), reg)] + [rec3(mv(retg(d, h, 0, h / 2, 0), (s * w / 2, 0, 0), ry(s * pi / 2)), reg, .02, .0, .60, .97) for s in (-1, 1)]
    if not aberta:
        ps.append(rec3(mv(retg(w, d), (0, h, 0), rx(-pi / 2)), reg, .55, .36, .70, .56)); m.add('papel3', T_(junta(*ps)), atlas=True, cor=cr); m.add('verniz', T_(junta(tab(w * 1.002, .0008, .048, 0, h + .0006, 0), tab(.0008, .060, .048, w / 2 + .0006, h - .030, 0), tab(.0008, .060, .048, -w / 2 - .0006, h - .030, 0))), cor='#6a4a24'); m.add('tinta', T_(tab(w, .0012, .003, 0, h + .0005, 0)), cor='#2a1c10')
    else:
        m.add('papel3', T_(junta(*ps)), atlas=True, cor=cr); m.add('papel3', T_(rec3(junta(vira(ps[0]), vira(ps[1]), vira(ps[2]), vira(ps[3])), reg, .55, .36, .70, .56)), atlas=True, cor='#8a8078'); m.add('papel3', T_(rec3(mv(retg(w - .004, d - .004), (0, .006, 0), rx(-pi / 2)), reg, .55, .36, .70, .56)), atlas=True, cor='#5a5048')
        for s, a2 in ((1, 2.2), (-1, 2.6)): q = junta(retg(w, d * .48, 0, d * .24, 0), vira(retg(w, d * .48, 0, d * .24, 0))); m.add('papel3', T_(rec3(mv(q, (0, h, s * d / 2), rx(s * a2 * .5)), reg, .55, .36, .70, .56)), atlas=True, cor=cr)
        for s, a2 in ((1, 1.9), (-1, 2.3)): q = junta(retg(d, w * .30, 0, w * .15, 0), vira(retg(d, w * .30, 0, w * .15, 0))); m.add('papel3', T_(rec3(mv(mv(q, R=ry(pi / 2)), (s * w / 2, h, 0), rz(-s * a2 * .5)), reg, .55, .36, .70, .56)), atlas=True, cor=cr)

# ---------- sapatos ----------
def sapato(tipo, cor, cor2='#e8e4da'): # -> lista (material, peca, cor): 0,28 m, ponta em +z, sola em y = 0
    S_ = {0: dict(h=[.074, .072, .064, .054, .042, .030, .017], w=[.026, .035, .035, .037, .044, .044, .021], b=.020), 1: dict(h=[.070, .068, .054, .046, .038, .029, .016], w=[.024, .032, .031, .032, .039, .038, .017], b=.012), 2: dict(h=[.140, .141, .124, .070, .048, .034, .019], w=[.027, .036, .036, .038, .045, .045, .021], b=.024)}[tipo]
    z = np.array([-.140, -.122, -.050, .000, .060, .115, .142]); b = S_['b']; n = 9; G = np.array([[V3(w * np.sign(cos(a)) * abs(cos(a)) ** .62, b + (h - b * .3) * sin(a) ** .72, zi) for a in np.linspace(0, pi, n)] for zi, h, w in zip(z, S_['h'], S_['w'])]); q = grade(G, np.linspace(0, .28, 7), np.linspace(0, .16, n)); q = q if (np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]])[:, 1]).sum() > 0 else vira(q); r = []
    zc = -.040 if tipo != 2 else -.066; hc = np.interp(zc, z, S_['h']) + b * .7; A, B_ = srgb(cor), srgb(cor2)
    def pinta(V): V = np.asarray(V, float); f = np.where((V[:, 2] > .110), .9, 0.); f = np.where(V[:, 2] < -.130, .8, f); return A * (1 - f[:, None]) + B_ * f[:, None]
    r.append(('couro' if tipo else 'verniz', q, pinta if tipo == 0 else cor)); K_ = [V3(.030 * np.sign(cos(a)) * abs(cos(a)) ** .8, hc + (.008 if tipo != 2 else .002) - .012 * sin(a) * (tipo != 2), zc + (.058 if tipo != 2 else .046) * sin(a)) for a in np.linspace(0, 2 * pi, 10, endpoint=False)]; C = np.array(K_); c0 = C.mean(0) - V3(0, .012, 0); V = np.concatenate([C, [c0]]); i = np.arange(10); F = np.stack([(i + 1) % 10, i, np.full(10, 10)], 1); q = (V, F, uvcaixa(V, F)); q = q if np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])[:, 1].sum() > 0 else vira(q)
    r.append(('tinta', (q[0] + V3(0, .003, 0), q[1], q[2]), '#0a0806')); r.append(('couro', tubo(K_, .0058, 4, True), cor)) # a boca do sapato
    so = [(0, z[0] - .005)] + [(w * 1.08 + .001, zi) for zi, w in zip(z, S_['w'])] + [(0, z[-1] + .006)]; pts = np.array(so + [(-a, c) for a, c in so[1:-1][::-1]]); m_ = len(pts); V = np.concatenate([np.stack([pts[:, 0], np.zeros(m_), pts[:, 1]], 1), np.stack([pts[:, 0], np.full(m_, b * 1.05), pts[:, 1]], 1)]); i = np.arange(m_); j = (i + 1) % m_; F = np.concatenate([np.stack([i, i + m_, j], 1), np.stack([j, i + m_, j + m_], 1)]); q = (V, F, uvcaixa(V, F)); c = V[F].mean(1); nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); r.append(('tinta', q if (nn * c * [1, 0, 1]).sum() > 0 else vira(q), cor2 if tipo == 0 else '#100c0a'))
    if tipo == 1: r.append(('tinta', tab(.052, .012, .060, 0, .006, -.108), '#0c0806'))
    la = []
    for i in range(4 if tipo != 1 else 2): zz = zc + (.066 if tipo != 2 else .056) + i * .017; yy = np.interp(zz, z, S_['h']) + b * .70 + .003; la.append(tubo([V3(-.017, yy - .006, zz), V3(0, yy + .001, zz), V3(.017, yy - .006, zz)], .0025, 3))
    r.append(('tinta', junta(*la), cor2 if tipo == 0 else '#1a1210')); return r
def salto(cor): # sapato de salto alto
    z = np.array([-.110, -.098, -.070, -.030, .010, .050, .085, .112]); base_ = np.array([.082, .082, .074, .048, .022, .009, .006, .006]); w = np.array([.020, .026, .027, .023, .026, .034, .032, .014]); h = np.array([.046, .046, .034, .018, .012, .020, .024, .012]); G = []
    for zi, y0, wi, hi in zip(z, base_, w, h): G.append([V3(wi * np.sign(cos(a)) * abs(cos(a)) ** .6, y0 + hi * sin(a) ** .7, zi) for a in np.linspace(0, pi, 11)])
    G = np.array(G); lado_ = []; q = grade(G[:, :4], np.linspace(0, .2, 8), np.linspace(0, .05, 4)); q2 = grade(G[:, 7:], np.linspace(0, .2, 8), np.linspace(0, .05, 4)); q3 = grade(G[5:], np.linspace(0, .06, 3), np.linspace(0, .1, 11)); q4 = grade(G[:2], np.linspace(0, .02, 2), np.linspace(0, .1, 11)); ps = []
    for q_ in (q, q2, q3, q4): c = q_[0][q_[1]].mean(1); nn = np.cross(q_[0][q_[1][:, 1]] - q_[0][q_[1][:, 0]], q_[0][q_[1][:, 2]] - q_[0][q_[1][:, 0]]); q_ = q_ if (nn * (c * [1, 0, 0] + V3(0, .02, 0))).sum() > 0 else vira(q_); ps += [q_, vira(q_)]
    pal = np.array([[V3(s * wi * 1.02, y0 - .003 * j, zi) for s in (-1, 0, 1)] for j in (0,) for zi, y0, wi in zip(z, base_, w)]); s_ = grade(pal, np.linspace(0, .2, 8), [0, .03, .06]); s_ = s_ if np.cross(s_[0][s_[1][:, 1]] - s_[0][s_[1][:, 0]], s_[0][s_[1][:, 2]] - s_[0][s_[1][:, 0]])[:, 1].sum() > 0 else vira(s_)
    return [('verniz', junta(*ps), cor), ('couro', s_, '#8a6a4a'), ('tinta', mv(vira(s_), (0, -.004, 0)), '#0c0806'), ('verniz', mv(torno([(.0045, 0), (.0042, .03), (.008, .062), (.017, .080)], 7), (0, 0, -.094)), cor)]
def poeS(m, pc, x, y, z, Rt=None): [m.add(mt, mv(q, (x, y, z), Rt), cor=c, ang=60) for mt, q, c in pc]
CORES_T = [('#d8d4ca', '#1c3a7a'), ('#14161a', '#e0dcd0'), ('#1c3a6a', '#e8e4da'), ('#7a1614', '#e8e4da'), ('#c8b48a', '#4a2a14'), ('#2a4a34', '#e8dcc0')]; CORES_S = ['#1c100a', '#0c0a0a', '#4a2412', '#6a4422']; CORES_H = ['#7a1016', '#0c0a0c', '#a88a6a', '#4a1c3a']
def umSapato(r, t=None):
    t = int(r.integers(4)) if t is None else t
    if t == 0: a, b = CORES_T[int(r.integers(6))]; return sapato(0, a, b)
    if t == 1: return sapato(1, CORES_S[int(r.integers(4))])
    if t == 2: return sapato(2, CORES_S[int(r.integers(4))], '#1a1210')
    return salto(CORES_H[int(r.integers(4))])

# ---------- moveis de loja ----------
CZ, BR_, PRT = '#8a8c8c', '#a8a598', '#1c1c1e'
def ladoGond(m, comp, alt, prof, r, plano, cor, trilho=True, vao=.17): # um lado da gondola: fundo em z = 0, frente em z = prof; plano[i] = familias da prateleira i
    ys = Ys(alt); n = len(ys) - 1; t = 'tinta'
    for i in range(n):
        d = prof - (.0 if i == 0 else .05 + .02 * i); y = ys[i]; m.add('verniz', cx(comp - .03, .022, d, 0, y + .012, d / 2, .003, 1, 0, .5), cor=cor); nt = max(1, int(round(comp / 1.25)))
        if trilho:
            for k in range(nt): w = (comp - .04) / nt; q = rec3(retg(w, .038, 0, 0, 0), 'precos', 0, 0, 1, 1); m.add('atlas3', mv(q, ((k - (nt - 1) / 2) * w, y + .006, d + .0035), rx(-.18)), atlas=True)
            m.add('verniz', tab(comp - .03, .044, .004, 0, y + .004, d - .0005), cor=CZ)
        livre = ys[i + 1] - y - .05 if i < n - 1 else (.30 if alt < 1.8 else ys[i + 1] - y - .05); enche(m, r, -comp / 2 + .03, comp / 2 - .03, y + .0245, livre, d - .012, d, plano[min(i, len(plano) - 1)], vao=vao if i == 1 else 0)
def gondola(nome, comp, plano, cor, sem, lat=None, alt=1.5): # duas frentes; colunas de aco furado, rodape e cabeceiras
    m = Movel(nome, alc=.34); r = np.random.default_rng(sem); P2 = 1.05; lat = lat or cor
    m.add('verniz', cx(comp, .075, P2 - .06, 0, .0385, 0, .004, 1, 0, .6), cor=PRT); m.add('verniz', cx(comp - .02, alt - .10, .024, 0, .07 + (alt - .10) / 2, 0, .002, 1, 0, .5), cor=cor)
    nx = max(2, int(round(comp / 1.0)) + 1); [m.add('verniz', cx(.040, alt - .05, .052, -comp / 2 + .02 + (comp - .04) * k / (nx - 1), .05 + (alt - .05) / 2, 0, .003, corte=.5), cor=CZ) for k in range(nx)]
    for s in (-1, 1): # cabeceira de chapa com a ponta arredondada
        pf = [(-P2 / 2 + .01, .01), (P2 / 2 - .01, .01), (P2 / 2 - .01, .42), (P2 / 2 - .10, alt * .78), (.10, alt - .02), (0, alt), (-.10, alt - .02), (-P2 / 2 + .10, alt * .78), (-P2 / 2 + .01, .42)]; m.add('verniz', mv(extruda(pf, .018, .003, seg=1), (s * comp / 2, 0, 0), ry(pi / 2)), cor=lat, ang=30)
    for k, (R_, pl) in enumerate(((None, plano[0]), (ry(pi), plano[1]))): poe(m, lambda: (lambda o: (ladoGond(o, comp, alt, P2 / 2 - .012, r, pl, cor, vao=.17 if k == 0 else 0), o)[1])(Movel('l')), (0, 0, 0), R_)
    m.add('verniz', cx(comp - .02, .018, .075, 0, alt - .012, 0, .004, corte=.5), cor=CZ); return m
def gondBrinqA(): return gondola('gondBrinqA', 3.0, ([[F_brinq], [F_brinq, F_brinq, F_avulso], [F_brinq, F_pelucia], [F_avulso, F_pelucia, F_brinq]],) * 2, '#a88a24', 5, '#8a1c18')
def gondBrinqB(): return gondola('gondBrinqB', 3.0, ([[F_brinq, F_avulso], [F_pelucia, F_brinq], [F_brinq], [F_pelucia, F_brinq, F_avulso]],) * 2, '#2a5a8a', 9, '#a87a14')
def gondFarmA(): return gondola('gondFarmA', 3.2, ([[F_frasco], [F_med, F_frasco], [F_med], [F_med, F_frasco]],) * 2, BR_, 7, '#2a6a44')
def gondFarmB(): return gondola('gondFarmB', 3.2, ([[F_frasco, F_med], [F_med], [F_frasco], [F_med]],) * 2, BR_, 13, '#2a6a44')
def gondEletro(): return gondola('gondEletro', 2.4, ([[F_eletro], [F_eletro, F_radio], [F_eletro], [F_radio, F_eletro]],) * 2, '#3a3c40', 11, '#16202c')
def gondEsporte(): return gondola('gondEsporte', 2.0, ([[F_sapcaixa], [F_sapcaixa], [F_bolas, F_sapcaixa], [F_garrafinha, F_bolas]],) * 2, '#3a3c40', 3, '#16305a')
def F_bolas(m, r, x, y, zf, alt, prof, lx):
    k = int(r.integers(3)); R_ = min(.11, alt / 2 - .012)
    if 2 * R_ > lx: return 0
    m.add('laca3', mv(n3((lambda q: (q[0], q[1], esf_uv(q)))(esfera(R_, 15, 9)), ('bolaF', 'bolaB', 'bolaV')[k]), (x + R_, y + R_, zf - .02 - R_), ry(r.random() * 6) @ rx(r.random() * 2)), atlas=True, ang=80); return 2 * R_
def F_garrafinha(m, r, x, y, zf, alt, prof, lx):
    c = ['#1e4a8a', '#8a1c18', '#1c5a34', '#a8a49a'][int(r.integers(4))]; m.add('brilho', mv(torno([(0, 0), (.034, 0), (.036, .006), (.036, .060), (.032, .075), (.036, .090), (.036, .150), (.026, .168), (.026, .172)], 11), (x + .036, y, zf - .06)), cor=c, ang=50); m.add('tinta', mv(torno([(.030, .170), (.030, .192), (.012, .196), (.010, .214), (0, .216)], 9), (x + .036, y, zf - .06)), cor='#14141a', ang=50); return .072
def gondLivro(): # ilha baixa de madeira com livros dos dois lados
    m = Movel('gondLivro', alc=.34); r = np.random.default_rng(17); comp, alt, P2 = 2.6, 1.5, 1.05; c = tons2('#c8a478', .25, 3); W = 'madeira'
    m.add(W, cx(comp, .09, P2 - .06, 0, .045, 0, .004, veio=0), cor='#5a4a3a'); m.add(W, cx(comp + .06, .036, .30, 0, alt - .018, 0, .010, 2, 0), cor=c); m.add(W, cx(comp - .02, alt - .12, .022, 0, .75, 0, .002, veio=0), cor=c)
    for s in (-1, 1): m.add(W, mv(extruda([(-P2 / 2, .03), (P2 / 2, .03), (P2 / 2, .30), (.145, alt - .036), (-.145, alt - .036), (-P2 / 2, .30)], .030, .004, seg=1), (s * (comp / 2 - .005), 0, 0), ry(pi / 2)), cor=c)
    ys = Ys(alt)
    for s, R_ in ((0, None), (1, ry(pi))):
        o = Movel('l')
        for i in range(3):
            y = ys[i]; d = [.50, .40, .285][i]; o.add(W, cx(comp - .05, .024, d, 0, y + .0125, d / 2, .003, veio=0), cor=c); o.add(W, cx(comp - .05, .030, .012, 0, y + .035, d - .004, .002, veio=0), cor=c); enche(o, r, -comp / 2 + .04, comp / 2 - .04, y + .025, ys[i + 1] - y - .05, d - .02, d, [F_livros], .05, .17 if (i == 1 and s == 0) else 0)
        poe(m, lambda: o, (0, 0, 0), R_)
    x = -1.05
    while x < 1.0: k = int(r.integers(16)); w, h = .15, .205; n = int(r.integers(2, 6)); a = r.normal(0, .12); [m.add('papel3', mv(junta(rec3(mv(retg(w, h), (0, .0245 + .025 * j, 0), rx(-pi / 2)), f'capa{k}', 0, 0, 1, 1), *[rec3(mv(retg(l, .024, 0, .012, 0), (px, .025 * j, pz), ry(q)), 'desap', .04, .93, .10, .97) for l, px, pz, q in ((h, w / 2, 0, pi / 2), (h, -w / 2, 0, -pi / 2), (w, 0, h / 2, 0), (w, 0, -h / 2, pi))]), (x, alt, 0), ry(a + r.normal(0, .05))), atlas=True) for j in range(n)]; x += .24 + .10 * r.random()
    return m
def corpoP(m, larg, alt, prof, mat, cor, esp_=.028, fundo=None, rod=.07): # laterais, fundo, tampo e rodape de uma estante de parede
    [m.add(mat, cx(esp_, alt, prof, s * (larg / 2 - esp_ / 2), alt / 2, 0, .004, veio=1, corte=.5), cor=cor) for s in (-1, 1)]; m.add(mat, cx(larg - .02, alt - .02, .012, 0, alt / 2, -prof / 2 + .007, .001, veio=1, corte=.6), cor=fundo or cor); m.add(mat, cx(larg, .030, prof, 0, alt - .015, 0, .004, veio=0, corte=.6), cor=cor); m.add(mat, cx(larg - .04, rod, .016, 0, rod / 2, prof / 2 - .03, .002, veio=0, corte=.6), cor=cor)
def parede_(nome, larg, alt, prof, plano, sem, mat='verniz', cor=BR_, fundo=None, trilho=True, div=(), falta=.16, vao=.17, esp_=.024): # estante de parede cheia
    m = Movel(nome, parede=-prof / 2 - .002, alc=.32); r = np.random.default_rng(sem); corpoP(m, larg, alt, prof, mat, cor, fundo=fundo); ys = Ys(alt); n = len(ys) - 1; [m.add(mat, cx(.020, alt - .06, prof - .03, x, alt / 2, -.005, .002, veio=1, corte=.6), cor=cor) for x in div]; bd = [-larg / 2 + .03, *div, larg / 2 - .03]
    for i in range(n):
        y = ys[i]; m.add(mat, cx(larg - .05, esp_, prof - .016, 0, y + .0125, 0, .003, veio=0, corte=.6), cor=cor); zf = prof / 2 - .012
        if trilho: nt = max(1, int(round(larg / 1.25))); w = (larg - .06) / nt; [m.add('atlas3', mv(rec3(retg(w, .036), 'precos', 0, 0, 1, 1), ((k - (nt - 1) / 2) * w, y + .008, prof / 2 - .004)), atlas=True) for k in range(nt)]
        for a, b in zip(bd[:-1], bd[1:]): enche(m, r, a + .012, b - .012, y + .0255, ys[i + 1] - y - .05, zf - .012, prof - .03, plano[min(i, len(plano) - 1)], falta, vao if (i == 1 and a < 0 < b) else 0)
    return m
def estBrinq(): m = parede_('estBrinq', 2.6, 2.2, .45, [[F_brinq], [F_pelucia, F_brinq], [F_brinq, F_avulso], [F_pelucia, F_brinq]], 21, 'verniz', '#a87a14', '#24406a', div=(-.435, .435)); m.add('verniz', mv(extruda([(-1.30, 0), (1.30, 0), (1.30, .05), *[(1.30 * cos(a), .05 + .20 * sin(a)) for a in np.linspace(0, pi, 15)], (-1.30, .05)], .024, .004), (0, 2.2, .19)), cor='#8a1c18', ang=30); return m
def estFarm(): m = parede_('estFarm', 3.2, 2.0, .40, [[F_frasco, F_med], [F_med], [F_frasco], [F_med, F_frasco]], 23, 'verniz', BR_, div=(-.55, .55)); m.add('atlas3', n3(retg(1.60, .20, 0, 2.115, .16), 'remfaixa'), atlas=True); m.add('verniz', cx(1.64, .23, .03, 0, 2.115, .143, .004), cor='#1c4a2c'); return m
def estFarmF(): # atras do balcao: gaveteiro de botica embaixo e prateleiras cheias em cima
    m = Movel('estFarmF', parede=-.202, alc=.32); r = np.random.default_rng(29); L, A, D = 3.6, 2.2, .40; W = 'madeira'; c = tons2('#d8bc94', .25, 3); corpoP(m, L, A, D, W, c, fundo='#8a765c'); ys = Ys(A)
    m.add(W, cx(L - .04, .030, D, 0, ys[1] + .010, 0, .005, veio=0), cor=c); nx, ny = 12, 3; w = (L - .08) / nx; h = (ys[1] - .09) / ny
    for i in range(nx):
        for j in range(ny): x = -L / 2 + .04 + w * (i + .5); y = .085 + h * (j + .5); z = D / 2 - .014 + (.05 if (i, j) in ((3, 1), (8, 2)) else 0); m.add(W, cx(w - .012, h - .012, .020, x, y, z, .004, veio=0, corte=0), cor=tons2(['#d8bc94', '#c8ae8c', '#dcc4a0'][(i * 3 + j) % 3], .2, 5)); m.add('latao', cx(.050, .022, .003, x, y + h * .16, z + .011, .0006, corte=0)); m.add('tinta', tab(.044, .016, .001, x, y + h * .16, z + .0130), cor='#b8ac8c'); m.add('latao', mv(torno([(.0075, 0), (.0045, .006), (.0085, .012), (.006, .018), (0, .019)], 8, 'z'), (x, y - h * .16, z + .010)), ang=60)
    [m.add(W, cx(.022, A - ys[1], D - .03, x, (A + ys[1]) / 2, 0, .002, veio=1), cor=c) for x in (-.88, .15, .90)]; bd = [-L / 2 + .03, -.88, .15, .90, L / 2 - .03]
    for i in (1, 2, 3):
        y = ys[i]; i > 1 and m.add(W, cx(L - .05, .022, D - .02, 0, y + .0125, 0, .003, veio=0), cor=c)
        for a, b in zip(bd[:-1], bd[1:]): enche(m, r, a + .014, -.12 if i == 1 and b == .15 else b - .014, y + .0255, ys[i + 1] - y - .05, D / 2 - .03, D - .04, [[F_med, F_med, F_boti]][0], .10, 0)
    m.add(W, cornija([(0, 2.16), (.012, 2.162), (.018, 2.180), (.036, 2.200), (.046, 2.216), (.046, 2.232), (-.02, 2.232)], L, D), cor=c); m.add('atlas3', n3(disco(.17, 24, 0, 2.43, .10), 'cruz'), atlas=True); m.add('verniz', mv(torno([(0, -.02), (.18, -.02), (.18, .018), (.172, .024), (.165, .018)], 28, 'z'), (0, 2.43, .085)), cor='#0c2a18'); return m
def F_boti(m, r, x, y, zf, alt, prof, lx): # vidros antigos de botica
    if lx < .10: return 0
    c = ['#2c1a0c', '#1c2c16', '#2a2418'][int(r.integers(3))]; h = min(alt - .02, .17 + .08 * r.random()); rr = .036; m.add('brilho', mv(torno([(0, .002), (rr * .95, 0), (rr, .006), (rr, h * .62), (rr * .8, h * .72), (rr * .42, h * .78), (rr * .42, h * .88), (rr * .56, h * .89), (rr * .56, h * .91), (rr * .36, h * .92), (rr * .50, h * .97), (rr * .30, h), (0, h)], 12), (x + rr, y, zf - .05)), cor=c, ang=50); m.add('atlas3', mv(rotulo3(f'rot{int(r.integers(5, 8))}', rr, h * .16, h * .34, 1.7, 5), (x + rr, y, zf - .05), ry(r.normal(0, .3))), atlas=True, ang=80); return 2 * rr + .01
def _sapatos(nome, larg, sem): # parede canelada com apoios inclinados e sapatos; caixas embaixo
    m = Movel(nome, parede=-.202, alc=.30); r = np.random.default_rng(sem); A, D = 2.3, .40; c = tons2('#dcb488', .22, 3); W = 'madeira'; corpoP(m, larg, A, D, W, c, fundo='#8a6a4c'); ys = Ys(A)
    [m.add(W, tab(larg - .06, .068, .010, 0, .72 + .078 * k, -D / 2 + .017, 0), cor=tons2(['#d8b084', '#c8a47c'][k % 2], .2, 4)) for k in range(20)]; nd = max(1, int(round(larg / 1.35))); [m.add(W, cx(.022, A - .05, D - .03, -larg / 2 + larg * k / nd, A / 2, 0, .002, veio=1), cor=c) for k in range(1, nd)]
    for i in range(4):
        y = ys[i]
        if i == 0: m.add(W, cx(larg - .05, .024, D - .016, 0, y + .0125, 0, .003, veio=0), cor=c); enche(m, r, -larg / 2 + .04, larg / 2 - .04, y + .0255, ys[1] - y - .05, D / 2 - .012, D - .03, [F_sapcaixa], .10); continue
        inc = .0 if i == 1 else .22; m.add(W, cx(larg - .05, .020, D - .05, 0, y + .0125 + (.018 if inc else 0), -.010, .003, 1, 0, .6, rx(inc)), cor=c); m.add('cromado', mv(torno([(.004, -larg / 2 + .04), (.004, larg / 2 - .04)], 6, 'x'), (0, y + .036 - (.022 if inc else 0), D / 2 - .036)), ang=80); x = -larg / 2 + .12
        while x < larg / 2 - .10:
            if (i == 1 and abs(x) < .24) or min(abs(x - (-larg / 2 + larg * k / nd)) for k in range(0, nd + 1)) < .07 or r.random() < .22: x += .10; continue
            t = [None, 0, 1, 2, 3][int(r.integers(5))]; par = r.random() < .25; sp = umSapato(r, t); a = r.normal(pi * .0, .14) + (.35 if r.random() < .5 else -.35); poeS(m, sp, x, y + .024 + (.018 if inc else 0) + (.004 if inc else 0), .010, rx(inc) @ ry(a)); x += .150 + .02 * r.random()
            if par and x < larg / 2 - .12 and not (i == 1 and abs(x) < .24): poeS(m, sp, x - .04, y + .024 + (.022 if inc else 0), .004, rx(inc) @ ry(a + .1)); x += .08
    m.add(W, cx(larg, .16, .030, 0, A + .07, D / 2 - .03, .005, veio=0), cor=c); return m
def estSapatoA(): return _sapatos('estSapatoA', 4.0, 31)
def estSapatoB(): return _sapatos('estSapatoB', 3.4, 37)
def _livros(nome, larg, sem): # estante alta de madeira com cornija e luminarias de latao
    m = Movel(nome, parede=-.177, alc=.32); r = np.random.default_rng(sem); A, D = 2.4, .35; W = 'madeira'; c = tons2('#c89a6a', .25, 2.5); corpoP(m, larg, A, D, W, c, .030, '#5a4430', .078); ys = Ys(A); nd = int(round(larg / 1.0)); dv = [-larg / 2 + larg * k / nd for k in range(1, nd)]; bd = [-larg / 2 + .03, *dv, larg / 2 - .03]
    for x in dv: m.add(W, cx(.026, A - .05, D - .010, x, A / 2, .002, .003, veio=1), cor=c)
    for x in [-larg / 2 + .015, *dv, larg / 2 - .015]: m.add(W, cx(.050, A - .16, .014, x, A / 2, D / 2 + .004, .004, veio=1, corte=.6), cor=c); m.add(W, cx(.062, .05, .020, x, A - .10, D / 2 + .006, .004, corte=0), cor=c)
    for i in range(len(ys) - 1):
        y = ys[i]; m.add(W, cx(larg - .05, .026, D - .02, 0, y + .012, 0, .003, veio=0, corte=.6), cor=c)
        for a, b in zip(bd[:-1], bd[1:]): enche(m, r, a + .018, b - .018, y + .0255, ys[i + 1] - y - .05, D / 2 - .012, D - .06, [F_livros], .05, .17 if (i == 1 and a < .0001 and b > -.0001 and (a + b) != 0 or (i == 1 and a < 0 < b)) else 0)
    m.add(W, cornija([(0, A - .02), (.014, A - .018), (.020, A), (.040, A + .022), (.054, A + .040), (.054, A + .060), (-.03, A + .062)], larg, D), cor=c)
    return m
def estLivroA(): return _livros('estLivroA', 5.0, 41)
def estLivroB(): return _livros('estLivroB', 4.0, 43)
def estEletro(): return parede_('estEletro', 3.0, 2.0, .45, [[F_eletro], [F_radio, F_eletro], [F_tvzinha, F_eletro], [F_radio, F_eletro]], 47, 'verniz', '#26282c', '#101216', div=(-.75, .75), falta=.14)
def estRoupa(): # nichos com camisas e calcas dobradas
    m = Movel('estRoupa', parede=-.227, alc=.30); L, A, D = 1.0, 2.1, .45; W = 'madeira'; c = tons2('#e0d0b4', .2, 3); corpoP(m, L, A, D, W, c); ys = Ys(A); m.add(W, cx(.020, A - .05, D - .02, 0, A / 2, 0, .002, veio=1), cor=c) if False else None; C = ['#5a1f26', '#20364e', '#3c4a2e', '#8a7a56', '#26262a', '#6a6e74', '#7a4426', '#b0a890', '#4a2444', '#2e4a5a']; r = np.random.default_rng(3)
    for i in range(len(ys) - 1):
        y = ys[i]; m.add(W, cx(L - .05, .024, D - .016, 0, y + .0125, 0, .003, veio=0), cor=c)
        for k, x in enumerate((-.31, 0, .31)):
            if (i == 1 and k == 1) or r.random() < .10: continue
            n = int(r.integers(3, 8)); hh = .030 if i % 2 else .042; n = min(n, int((ys[i + 1] - y - .07) / hh)); b = C[int(r.integers(10))]; pilha(m, x + r.normal(0, .008), y + .0255, .01, .26, .34, [b if r.random() < .6 else C[int(r.integers(10))] for _ in range(n)], hh, i * 7 + k, 'linho')
    return m
def xic(m, x, y, z, cor='#c8c4b8', a=0., k=1.): # caneca de louca
    m.add('brilho', mv(torno([(0, .003), (.024 * k, .0), (.034 * k, .010 * k), (.040 * k, .075 * k), (.037 * k, .075 * k), (.031 * k, .012 * k), (0, .010 * k)], 13), (x, y, z)), cor=cor, ang=50); m.add('brilho', mv(tubo([V3(.036 * k, .060 * k, 0), V3(.056 * k, .058 * k, 0), V3(.060 * k, .038 * k, 0), V3(.050 * k, .022 * k, 0), V3(.034 * k, .020 * k, 0)], .0048 * k, 5), (x, y, z), ry(a)), cor=cor, ang=80)
def F_cafe(m, r, x, y, zf, alt, prof, lx):
    t = int(r.integers(5))
    if t == 0 and lx > .11: [xic(m, x + .045, y + (.076 * j), zf - .06, ['#c8c4b8', '#7a2a1c', '#2a3a4a'][int(r.integers(3))], r.random() * 6) for j in range(1 + (alt > .2 and r.random() < .5))]; return .095
    if t == 1 and lx > .16: h = min(alt - .02, .24); m.add('papel3', mv(embal('rot8', .13, h, .075), (x + .065, y, zf - .06), ry(r.normal(0, .1))), atlas=True); return .14 # saco de cafe
    if t == 2 and lx > .14: pote(m, x + .06, y, zf - .08, .052, min(alt - .03, .19), ['#3a1c0c', '#8a6a3a', '#c8b488'][int(r.integers(3))], None, 'cromado', nivel=.8); return .125
    if t == 3: garrafa(m, x + .04, y, zf - .07, min(alt - .02, .29), ['#1c2c16', '#3a1a0c', '#6a1014'][int(r.integers(3))]); return .085
    if lx > .16: n = int(r.integers(4, 10)); m.add('brilho', mv(torno([(.045, 0)] + sum([[(.078, .008 + .009 * j), (.070, .010 + .009 * j)] for j in range(n)], []) + [(.040, .009 * n - .003), (0, .009 * n - .003)], 13), (x + .08, y, zf - .10)), cor='#c0bcb0', ang=30); return .165
    return 0
def estCafe(): m = parede_('estCafe', 3.6, 2.0, .35, [[F_papelao, F_cafe], [F_cafe], [F_cafe], [F_cafe]], 53, 'madeira', tons2('#c09068', .25, 3), '#6a4e38', False, (-.60, .60), .12); return m
def _aco(nome, larg, alt, prof, plano, sem, cor='#5a5e62', vao=.17): # estante de aco do estoque: cantoneiras furadas, bandejas e X atras
    m = Movel(nome, parede=-prof / 2 - .002, alc=.34); r = np.random.default_rng(sem); f = ferro_velho(cor, '#4a4e52', '#4a2814', .55); ys = Ys(alt); n = len(ys); nc = max(2, int(round(larg / 1.3)) + 1)
    for k in range(nc):
        x = -larg / 2 + .02 + (larg - .04) * k / (nc - 1)
        for s in ((-1, 1) if k in (0, nc - 1) else (-1,)): m.add('fundido', junta(tab(.036, alt, .003, x, alt / 2, s * (prof / 2 - .0015), 1), tab(.003, alt, .036, x + (.0165 if k == 0 else -.0165) * (-1 if k == 0 else 1), alt / 2, s * (prof / 2 - .018), 1)), cor=f); s > 0 and m.add('tinta', junta(*[tab(.008, .014, .0006, x, .10 + .09 * j, prof / 2 + .0004) for j in range(int(alt / .09) - 1)]), cor='#0c0c0c')
    for i, y in enumerate(ys): m.add('fundido', cx(larg - .02, .030, prof - .012, 0, y + .010, 0, .003, corte=.6), cor=f); i < n - 1 and enche(m, r, -larg / 2 + .05, larg / 2 - .05, y + .0255, ys[i + 1] - y - .05, prof / 2 - .01, prof - .02, plano[min(i, len(plano) - 1)], .14, vao if i == 1 else 0)
    w = (larg - .04) / (nc - 1); a = atan2(alt * .5, w); [m.add('fundido', mv(tab(hypot(w, alt * .5), .020, .002, 0, 0, 0, 0), (0 if nc == 2 else -larg / 2 + .02 + w / 2, alt * .62, -prof / 2 - .0005 * s), rz(s * a)), cor=f) for s in (-1, 1)]; return m
def estEstoque(): return _aco('estEstoque', 2.4, 2.1, .45, [[F_papelao]], 59)
def estDeposito(): return _aco('estDeposito', 3.0, 2.4, .50, [[F_papelao], [F_papelao], [F_papelao, F_sapcaixa], [F_papelao, F_eletro]], 61)
def F_ferr(m, r, x, y, zf, alt, prof, lx):
    t = int(r.integers(6)); z = zf - .14
    if t == 0 and lx > .42: caixaFerr(m, x + .20, y, z, r.normal(0, .1), .36); return .40
    if t == 1 and lx > .17: h = min(alt - .02, .17); tinta_(m, x + .075, y, z, ['#7a7460', '#5a1c14', '#2c4a44', '#8a7a3a'][int(r.integers(4))], .072, h, a0=r.normal(0, .5)); return .155
    if t == 2 and lx > .28: corda(m, x + .125, y, z, .095, 4, ['#6a5636', '#3a3226', '#1a1a1c'][int(r.integers(3))]); return .25
    if t == 3 and lx > .12: almotolia(m, x + .055, y, z, r.random() * 6); return .12
    if t == 4 and lx > .30: furadeira(m, x + .14, y, z, r.normal(0, .3)); return .28
    if lx > .20: pote(m, x + .05, y, z + .04, .042, .10, ['#3a3230', '#5a3a1c', '#4a4642'][int(r.integers(3))], None, 'fundido', nivel=.7); return .10
    return 0
def furadeira(m, x, y, z, a): # furadeira largada de lado
    R_ = ry(a) @ rx(pi / 2 * 0); p = lambda mt, q, c=None, an=50: m.add(mt, mv(q, (x, y, z), ry(a)), cor=c, ang=an); p('verniz', mv(torno([(0, -.085), (.026, -.083), (.031, -.070), (.031, .030), (.024, .045), (.018, .050)], 12, 'x'), (0, .110, 0)), '#1c4a5a'); p('cromado', mv(torno([(.016, .048), (.019, .056), (.019, .080), (.008, .094), (.003, .096), (.003, .150), (0, .154)], 10, 'x'), (0, .110, 0))); p('verniz', cx(.034, .105, .030, -.040, .050, 0, .008, 1, corte=0, Rt=rz(-.12)), '#14161a'); p('verniz', cx(.075, .012, .050, -.038, .006, 0, .003, corte=0), '#14161a'); p('tinta', cx(.012, .022, .014, -.016, .078, 0, .003, corte=0), '#8a1c14')
def estFerr(): return _aco('estFerr', 3.0, 2.2, .50, [[F_papelao, F_ferr], [F_ferr], [F_ferr], [F_ferr, F_papelao]], 67, '#4a5048')
def F_fita(m, r, x, y, zf, alt, prof, lx): # fitas de video da vigilancia: lombadas pretas com etiqueta; pastas
    if r.random() < .3 and lx > .12:
        n = int(r.integers(1, 5)); c = ['#1c2a4a', '#4a1414', '#16301c', '#26262a'][int(r.integers(4))]; h = min(alt - .02, .30); [m.add('verniz', tab(.060, h, .24, x + .032 + .064 * i, y + h / 2, zf - .13), cor=c) for i in range(n) if .064 * (i + 1) < lx]; [m.add('tinta', tab(.040, .10, .001, x + .032 + .064 * i, y + h * .62, zf - .0095), cor='#b8b09a') for i in range(n) if .064 * (i + 1) < lx]; return .064 * n
    n = int(r.integers(5, 16)); w = .027; k = 0
    for i in range(n):
        if (i + 1) * w > lx: break
        a = r.normal(0, .012); m.add('verniz', mv(tab(w - .002, .190, .105, 0, .095, 0), (x + w * (i + .5), y, zf - .062 + r.normal(0, .004)), rz(a)), cor='#121214'); m.add('tinta', mv(tab(w - .008, .120, .001, 0, .092, .0530), (x + w * (i + .5), y, zf - .062), rz(a)), cor=['#c0b8a0', '#b8ac8c', '#a8b0b4'][int(r.integers(3))]); k += 1
    return k * w
def estFitas(): return parede_('estFitas', 3.0, 2.0, .45, [[F_papelao], [F_fita], [F_fita], [F_fita, F_papelao]], 71, 'verniz', '#6a6c68', '#3a3c3a', False, (-.75, .75), .08)
def F_oculos(m, r, x, y, zf, alt, prof, lx):
    if lx < .16: return 0
    X, Y_, Z = x + .075, y + .055 + .06, zf - .10; c = ['#1a1210', '#5a3014', '#1c1c20', '#6a1416', '#8a6a2a'][int(r.integers(5))]; m.add('verniz', junta(*[tubo([V3(X + s * .033 + .026 * cos(t), Y_ + .021 * np.sign(sin(t)) * abs(sin(t)) ** .8, Z) for t in np.linspace(0, 2 * pi, 9, endpoint=False)], .0028, 3, True) for s in (-1, 1)], tubo([V3(X - .008, Y_ + .007, Z), V3(X + .008, Y_ + .007, Z)], .0024, 3), *[tubo([V3(X + s * .060, Y_ + .008, Z), V3(X + s * .064, Y_ + .006, Z - .080), V3(X + s * .062, Y_ - .016, Z - .105)], .0024, 3) for s in (-1, 1)]), cor=c, ang=80); m.add('brilho', junta(*[mv(disco(.0245, 8), (X + s * .033, Y_, Z - .0004)) for s in (-1, 1)]), cor='#0c1214'); m.add('brilho', junta(tab(.10, .006, .10, X, y + .003, Z - .02), tab(.012, .080, .010, X, y + .045, Z - .02), mv(torno([(.010, -.028), (.010, .028)], 6, 'x'), (X, Y_ - .010, Z - .012))), cor='#b8b4aa'); return .155
def estOculos(): return parede_('estOculos', 3.0, 2.0, .35, [[F_oculos]], 73, 'verniz', '#b0aca0', '#4a5458', False, (-.75, .75), .18)
