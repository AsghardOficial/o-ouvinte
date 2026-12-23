# pecas_s2.py — lojas do shopping (Temporada 2): balcoes com caixa registradora, vitrine de doces, maquina de cafe, quiosques
# frente (cliente) = +z, funcionario em -z; tampo a 1,04 m; fica livre em x = +comprimento / 4 (item da missao)
from base import *
import folha as FL
from pecas_b import tons2, sujo
from pecas_c import loft, rebite, ferro_velho
from pecas_e import tab
from pecas_f import urso, poe, pote, tinta_, corda
from pecas_s1 import n3, rec3, embal, rotulo3, frasco, enche, caixaK, xic, livroM, moldura2, boombox, tri3, ursoP, F_med, F_frasco, F_livros, umSapato, poeS, esf_uv
from base import cx as _cx
def cx(*a, **k): len(a) < 10 and k.setdefault('corte', .5); return _cx(*a, **k)
def T3(m, x, y, z, a=0., k=1.): R_ = ry(a) @ np.diag([k, k, k]); return lambda mt, q, c=None, ang=40, atlas=False, **kk: m.add(mt, mv(q, (x, y, z), R_), cor=c, ang=ang, atlas=atlas, **kk)
def xz(pts, d, r=0., seg=1): return mv(extruda(pts, d, r, seg=seg), (0, 0, 0), ry(-pi / 2)) # perfil (z, y) com largura d em x

# ---------- em cima do balcao ----------
def registradora(m, x, y, z, a=0., aberta=False, cor='#8a867a'): # caixa eletronica dos anos 80: teclado para o funcionario (-z), visor alto para o cliente
    p = T3(m, x, y, z, a); esc = '#26262a'; p('verniz', cx(.40, .098, .40, 0, .052, 0, .006, 1, corte=0), esc); dz = -.17 if aberta else -.002
    p('verniz', cx(.360, .072, .012, 0, .052, -.203 + dz, .003, 1, corte=0), '#3a3a40'); p('cromado', mv(torno([(.011, 0), (.010, .005), (0, .006)], 10, 'z'), (0, .056, -.210 + dz), ry(pi)))
    if aberta: # gaveta puxada, ja vazia
        p('fundido', junta(tab(.350, .006, .19, 0, .020, -.290), tab(.006, .060, .19, -.172, .046, -.290), tab(.006, .060, .19, .172, .046, -.290)), '#4a4c50'); p('verniz', junta(*[tab(.004, .036, .17, -.120 + .060 * i, .040, -.290) for i in range(5)], tab(.33, .036, .004, 0, .040, -.250)), '#1c1c20'); p('dourado', junta(*[mv(torno([(.011, 0), (.011, .002), (0, .002)], 8), (vx, .024, vz)) for vx, vz in ((-.09, -.22), (-.07, -.235), (.052, -.225), (.15, -.30))]))
    corpo = [(-.185, .102), (.185, .102), (.185, .205), (.150, .262), (.030, .262), (-.060, .182), (-.185, .140)]; p('verniz', xz([(q, h) for q, h in corpo][::-1], .37, .006), cor, 30)
    q = retg(.300, .110); q = mv(q, (0, .1655, -.1240), ry(pi) @ rx(-(pi / 2 - .325))); p('atlas3', rec3(q, 'teclas', 0, 0, 1, 1), None, atlas=True); [p('verniz', mv(tab(.022, .010, .016, 0, 0, 0), (-.128 + .0366 * i, .1500 + .0105 * j, -.1640 + .0262 * j), rx(-.325)), ['#c8c0a8', '#c8c0a8', '#c8c0a8', '#c8c0a8', '#a83a2a', '#3a6a4a', '#c89a3a', '#6a6a70'][i]) for i in range(8) for j in range(4)]
    p('verniz', mv(cx(.20, .058, .016, 0, 0, 0, .004, 1, corte=0), (-.045, .230, -.0205), rx(-.726)), '#101014');
    q = mv(retg(.165, .038), (-.045, .2365, -.0285), ry(pi) @ rx(-.726)); p('laca3', rec3(q, 'visor', 0, 0, 1, 1), None, atlas=True)
    p('tinta', mv(torno([(.027, -.028), (.027, .028), (0, .028)], 12, 'x'), (.120, .270, .060)), '#c8c4b4', 60); p('tinta', (lambda q: junta(q, vira(q)))(superf(lambda u, v: V3(.120 + (u - .5) * .052, .272 + .045 * sin(v * 2.6), .040 - .085 * v), 2, 7)), '#d0ccbc', 80)
    p('verniz', tab(.030, .110, .022, -.135, .315, .110), esc); p('verniz', cx(.170, .062, .034, -.120, .392, .110, .005, 1, corte=0), esc); p('laca3', rec3(mv(retg(.140, .036), (-.120, .392, .1276)), 'visor', 0, 0, 1, 1), None, atlas=True)
def telefone(m, x, y, z, a=0., cor='#7a1c18', fora=False): # telefone de mesa com teclas; fora = fone fora do gancho
    p = T3(m, x, y, z, a); p('verniz', xz([(-.105, 0), (.105, 0), (.105, .024), (-.055, .068), (-.100, .066)][::-1], .165, .008, 2), cor, 45); p('laca3', rec3(mv(retg(.080, .082), (.018, .0470, .030), rx(-(pi / 2 - .27))), 'fone', .10, .02, .90, .80), None, atlas=True)
    h = [V3(-.1, 0, 0), V3(-.085, .012, 0), V3(-.05, .022, 0), V3(.05, .022, 0), V3(.085, .012, 0), V3(.1, 0, 0)]; f = junta(tubo(h, [.020, .018, .013, .013, .018, .020], 8), *[mv(torno([(.024, -.012), (.026, .002), (.018, .010), (0, .011)], 10), (s * .088, .002, 0), rx(pi)) for s in (-1, 1)])
    if fora: p('verniz', mv(f, (.16, .026, -.02), ry(1.1)), cor, 60); C = [V3(-.08, .02, -.06), V3(-.02, .004, -.13), V3(.08, .004, -.14), V3(.12, .010, -.10)]
    else: p('verniz', mv(f, (-.052, .082, -.055)), cor, 60); C = [V3(-.082, .05, -.06), V3(-.13, .006, -.03), V3(-.16, .004, .04), V3(-.11, .010, .07)]
    p('tinta', tubo(catmull(C, 4), .0035, 4), '#0c0c0e')
def sacola(m, x, y, z, a=0., cor='#6a1a24', w=.24, h=.30, d=.10): # sacola de papel com alca
    p = T3(m, x, y, z, a); f = lambda s: superf(lambda u, v: V3((u - .5) * w, v * h, s * d * .5 * (1 - .25 * sin(pi * u) * v) + .006 * sin(u * 9 + s) * v), 5, 4, vira_=s > 0); ps = []
    for s in (1, -1): q = f(s); ps += [q, vira(q)]
    for s in (-1, 1): q = superf(lambda u, v: V3(s * w / 2 - s * .020 * v * (1 - abs(2 * u - 1)), v * h, (u - .5) * d), 3, 4); ps += [q, vira(q)]
    p('tinta', junta(*ps), cor, 40); p('tinta', junta(*[tubo([V3(-w * .22, h - .01, s * d * .42), V3(-w * .18, h + .07, s * d * .30), V3(0, h + .10, s * d * .25), V3(w * .18, h + .07, s * d * .30), V3(w * .22, h - .01, s * d * .42)], .003, 4) for s in (-1, 1)]), '#c0b49a')
def pilhaRev(m, x, y, z, a=0., n=5, pre='rev', w=.20, h=.27, e=.006, sem=0): # revistas ou catalogos empilhados
    r = np.random.default_rng(sem); y0 = y
    for j in range(n): k = int(r.integers(8 if pre == 'rev' else 16)); R_ = ry(a + r.normal(0, .10)); m.add('papel3', mv(rec3(mv(retg(w, h), (0, e, 0), rx(-pi / 2)), f'{pre}{k}', 0, 0, 1, 1), (x + r.normal(0, .006), y0, z), R_), atlas=True); m.add('tinta', mv(tab(w, e, h, 0, e / 2 - .0002, 0), (x, y0, z), R_), cor='#b0a890'); y0 += e + .0006
def sineta(m, x, y, z): m.add('dourado', mv(torno([(.034, .012), (.036, .016), (.030, .032), (.012, .042), (0, .043)], 16), (x, y, z)), ang=70); m.add('preto', mv(torno([(.040, 0), (.040, .010), (.030, .014)], 16), (x, y, z))); m.add('cromado', mv(torno([(.004, .042), (.004, .050), (.007, .053), (0, .056)], 8), (x, y, z)))
def baleiro(m, x, y, z, k=1.): # pote de vidro com balas
    r = np.random.default_rng(int(x * 100) % 97); m.add('brilho', junta(*[mv(esfera(.013 * k, 6, 4), (x + rr * cos(t), y + .016 * k + .017 * k * j, z + rr * sin(t))) for j in range(4) for t, rr in [(2 * pi * i / 7 + j, .050 * k) for i in range(7)] + [(0, .015 * k)]]), cor=lambda V: np.stack([srgb(c) for c in ('#a81c24', '#c88a1c', '#2a6a3a', '#a84a7a')])[(np.floor(np.arctan2(V[:, 2] - z, V[:, 0] - x) * 2.2 + V[:, 1] * 60) % 4).astype(int)], ang=70)
    m.add('vidro', mv(torno([(.052 * k, 0), (.066 * k, .010 * k), (.068 * k, .10 * k), (.050 * k, .125 * k)], 14), (x, y, z)), ang=60); m.add('cromado', mv(torno([(.052 * k, .120 * k), (.054 * k, .140 * k), (.012 * k, .150 * k), (.012 * k, .162 * k), (0, .165 * k)], 14), (x, y, z)), ang=50)
def luminaria(m, x, y, z, a=0.): # de escritorio, braco dobrado e cupula verde
    p = T3(m, x, y, z, a); p('latao', torno([(0, 0), (.075, 0), (.075, .010), (.020, .020), (.010, .026), (.008, .20)], 18), None, 50); p('latao', tubo(catmull([V3(0, .19, 0), V3(0, .30, 0), V3(.02, .36, 0), V3(.09, .385, 0)], 4), .007, 7)); p('verniz', (lambda q: junta(q, vira(q)))(mv(torno([(.085, -.05), (.080, -.020), (.050, .022), (.018, .034), (0, .036)], 18), (.11, .375, 0), rz(-.25))), '#143a28', 50)

# ---------- corpo dos balcoes ----------
def corpoB(m, L, mat, cor, tampo=('verniz', '#8a8478'), rod='#141414', prat=True, h=1.0, D=.65, frente_=True, raso=False):
    e = .024; frente_ and m.add(mat, cx(L - .02, h - .10, e, 0, .10 + (h - .10) / 2, D / 2 - .020, .003, veio=1), cor=cor); [m.add(mat, cx(e, h - .02, D - .03, s * (L / 2 - e / 2), .02 + (h - .02) / 2, 0, .003, veio=1), cor=cor) for s in (-1, 1)]; m.add('verniz', cx(L - .08, .10, .020, 0, .05, D / 2 - .070, .002), cor=rod)
    if prat: # por dentro, do lado de quem atende: duas prateleiras
        d2, z2 = (.25, -.175) if raso else (D - .10, 0); m.add(mat, cx(L - .05, .020, d2 if raso else D - .08, 0, .11, z2, .002, veio=0), cor=cor); m.add(mat, cx(L - .05, .020, d2 - .04, 0, .56, z2 + .02, .002, veio=0), cor=cor); nx = max(1, int(round(L / 1.0))) - 1; [m.add(mat, cx(.018, h - .12, d2, -L / 2 + L * (i + 1) / (nx + 1), .55, z2, .002, veio=1), cor=cor) for i in range(nx)]
    if tampo: m.add(tampo[0], cx(L + .06, .040, D + .06, 0, h + .020, 0, .008, 2, veio=0), cor=tampo[1])
def tralha(m, L, sem, dentro=('caixa', 'sacola', 'rolo')): # coisas nas prateleiras de tras
    r = np.random.default_rng(sem); x = -L / 2 + .16
    while x < L / 2 - .18:
        for y in (.121, .571):
            if r.random() < .35: continue
            t = dentro[int(r.integers(len(dentro)))]
            if t == 'caixa': caixaK(m, x, y, -.06, .24 + .08 * r.random(), .16 + .08 * r.random(), .26, int(r.integers(4)), r.normal(0, .15), int(r.integers(99)))
            elif t == 'sacola': [m.add('tinta', mv(tab(.24, .30, .004, 0, .15, 0), (x, y, -.10 + .012 * i), rx(-.10 - .02 * i)), cor=['#6a1a24', '#a89878', '#24364a'][int(r.integers(3))]) for i in range(5)]
            else: m.add('tinta', junta(*[mv(torno([(.010, -.04), (.034, -.04), (.034, .04), (.010, .04)], 10, 'x'), (x - .08 + .09 * i, y + .034, -.10)) for i in range(3)]), cor='#b8b4a4', ang=50)
        x += .34 + .10 * r.random()
def balcaoR(): # Vesta Moda: madeira escura ripada, filete de latao e tampo claro
    m = Movel('balcaoR', alc=.4); L = 2.0; c = tons2('#c09a78', .22, 3); corpoB(m, L, 'madeira', c, ('verniz', tons2('#b0a48e', .12, 8))); n = 20; m.add('madeira', junta(*[cx(.052, .80, .020, -L / 2 + .06 + (L - .12) * i / (n - 1), .53, .322, .008, 1, 1, 0) for i in range(n)]), cor=c); m.add('latao', cx(L, .012, .012, 0, .955, .330, .003)); m.add('latao', cx(L, .012, .012, 0, .105, .330, .003))
    registradora(m, -.02, 1.04, -.08); sacola(m, -.72, 1.04, .02, .25, '#6a1a24'); sacola(m, -.52, 1.04, -.12, -.2, '#a08c68', .20, .25, .09); pilhaRev(m, .86, 1.04, .10, .2, 6, sem=3); telefone(m, .84, 1.04, -.17, pi + .2, '#1c1c20'); tralha(m, L, 5); return m
def balcaoP(): # Pixel Prime: preto com faixa vermelha
    m = Movel('balcaoP', alc=.4); L = 1.8; corpoB(m, L, 'verniz', '#1a1b20', ('verniz', '#33353c')); m.add('verniz', cx(L - .01, .11, .012, 0, .78, .322, .004), cor='#8a1418'); m.add('cromado', cx(L, .014, .014, 0, .845, .324, .004)); m.add('cromado', cx(L, .014, .014, 0, .715, .324, .004)); m.add('atlas3', n3(retg(.46, .115, -.50, .78, .3295), 'caixa'), atlas=True)
    registradora(m, 0, 1.04, -.08, cor='#5a5c62'); telefone(m, -.56, 1.04, -.02, pi - .3, '#a89c84', True); pilhaRev(m, .78, 1.04, .05, -.2, 8, sem=5); tralha(m, L, 7, ('caixa', 'rolo')); return m
def balcaoB(): # Planeta Brinquedo: amarelo, com planetas coloridos na frente
    m = Movel('balcaoB', alc=.4); L = 2.2; corpoB(m, L, 'verniz', '#a87a14', ('verniz', '#24406a')); 
    for x, y, rr, c in ((-.80, .58, .26, '#8a1c18'), (-.12, .50, .20, '#24406a'), (.36, .70, .13, '#2a6a3a'), (.80, .52, .30, '#5a2a6a')): m.add('verniz', mv(torno([(rr, 0), (rr, .010), (rr - .006, .014), (0, .014)], 28, 'z'), (x, y, .316)), cor=c, ang=50)
    m.add('verniz', mv(torno([(.36, 0), (.36, .008), (.33, .008), (.33, 0)], 32, 'z'), (.80, .52, .331), rz(.3) @ np.diag([1, .22, 1])), cor='#c8a83a')
    registradora(m, 0, 1.04, -.08); baleiro(m, -.44, 1.04, .10, 1.2); baleiro(m, -.62, 1.04, -.02, 1.0); ursoP(m, -.88, 1.04, .02, 1.25, .3, '#6a4526', '#6a1a1c'); ursoP(m, .90, 1.04, -.06, 1.0, -.3, '#8a7a62', '#1c3a6a'); tralha(m, L, 9); return m
def balcaoF(): # Farmacia: branco com faixa verde; metade da frente e vitrine com remedios
    m = Movel('balcaoF', alc=.36); L = 3.4; W = '#b4b0a4'; r = np.random.default_rng(4); corpoB(m, L, 'verniz', W, ('verniz', '#a8a498'), frente_=False, raso=True); m.add('verniz', cx(1.10, .90, .024, -L / 2 + .55, .55, .305, .003), cor=W); m.add('verniz', cx(.60, .90, .024, L / 2 - .30, .55, .305, .003), cor=W); m.add('verniz', cx(1.72, .16, .024, .25, .18, .305, .003), cor=W); m.add('verniz', cx(1.72, .10, .024, .25, .95, .305, .003), cor=W); m.add('cromado', moldura2(1.70, .62, .25, .58, .318, .014, .010)); m.add('vidro', retg(1.70, .62, .25, .58, .312))
    m.add('verniz', cx(1.70, .012, .20, .25, .56, .200, .002), cor='#8a9a90'); m.add('verniz', cx(1.72, .72, .012, .25, .58, .095, .002), cor='#8a8c86'); enche(m, r, -.58, 1.08, .262, .27, .295, .18, [F_med, F_frasco], .10); enche(m, r, -.58, 1.08, .566, .27, .295, .18, [F_med], .12)
    m.add('verniz', cx(L + .062, .050, D_ := .012, 0, 1.012, .352, .004), cor='#1c5a34'); m.add('atlas3', n3(disco(.15, 24, -1.15, .60, .3185), 'cruz'), atlas=True); m.add('verniz', mv(torno([(.150, 0), (.158, .010), (.146, .012)], 28, 'z'), (-1.15, .60, .314)), cor='#c8c4b4')
    registradora(m, 0, 1.04, -.08); balanca(m, -.62, 1.04, .02); telefone(m, -1.02, 1.04, -.10, pi + .1, '#b0a894'); [m.add('atlas3', mv(embal(f'med{k}', .12, .08, .045), (-1.36 + .010 * k, 1.04 + .081 * j, .08), ry(.15 * j)), atlas=True) for j, k in enumerate((3, 3, 9))]; frasco(m, 1.42, 1.04, .10, 6, .22, .036, .2); frasco(m, 1.32, 1.04, .02, 6, .22, .036, -.4); tralha(m, L, 11, ('caixa', 'rolo')); return m
def balanca(m, x, y, z): # balancinha de precisao: dois pratos de latao
    m.add('madeira', cx(.30, .030, .13, x, y + .015, z, .004, 1, corte=0), cor='#a07a5a'); m.add('latao', mv(torno([(0, .03), (.030, .03), (.026, .040), (.008, .055), (.006, .20), (.010, .21), (0, .225)], 12), (x, y, z)), ang=50); inc = .10
    B = lambda s: V3(x + s * .115 * cos(inc), y + .195 + s * .115 * sin(inc), z); m.add('latao', tubo([B(-1), V3(x, y + .202, z), B(1)], .0035, 6))
    for s in (-1, 1): b = B(s); [m.add('latao', tubo([b, b + V3(.045 * cos(t), -.105, .045 * sin(t))], .0008, 3)) for t in (0, 2.1, 4.2)]; m.add('latao', (lambda q: junta(q, vira(q)))(mv(torno([(0, -.012), (.032, -.008), (.050, .004)], 16), tuple(b + V3(0, -.105, 0)))), ang=60)
def balcaoS(): # Passo Firme: madeira com almofadas de couro e tachas
    m = Movel('balcaoS', alc=.4); L = 2.0; c = tons2('#d0a47c', .22, 3); corpoB(m, L, 'madeira', c, ('madeira', tons2('#b08a66', .2, 3))); m.add('madeira', cx(L, .09, .026, 0, .945, .312, .005, veio=0), cor=c); m.add('madeira', cx(L, .09, .026, 0, .155, .312, .005, veio=0), cor=c)
    for i in range(4):
        x = -L / 2 + .27 + i * .487; w, h = .42, .66
        G = superf(lambda u, v: V3(x + (u - .5) * w, .55 + (v - .5) * h, .3172 + .030 * (1 - (2 * u - 1) ** 6) * (1 - (2 * v - 1) ** 6) * (1 - .35 * exp(-(((u - .5) * w) ** 2 + ((v - .5) * h) ** 2) / .0018))), 11, 13); m.add('couro', certo(G), cor=tons2('#4a1e16', .25, 5), ang=70); m.add('latao', rebite(x, .55, .334, .012, 'z', 8), ang=70); m.add('latao', junta(*[rebite(x + a * .222, .55 + b * .34, .317, .006, 'z', 6) for a in (-1, 1) for b in np.linspace(-1, 1, 9)], *[rebite(x + a * .222, .55 + b * .34, .317, .006, 'z', 6) for b in (-1, 1) for a in np.linspace(-.8, .8, 6)]), ang=70)
    registradora(m, 0, 1.04, -.08); r = np.random.default_rng(8); poeS(m, umSapato(r, 1), -.62, 1.055, .06, ry(.5)); poeS(m, umSapato(r, 1), -.50, 1.055, .02, ry(.7)); m.add('madeira', cx(.36, .015, .34, -.56, 1.0475, .03, .003), cor='#7a5a40'); m.add('cromado', mv(superf(lambda u, v: V3((u - .5) * .045 * (1 - .4 * v), .004 + .014 * (2 * u - 1) ** 2, -.10 + .20 * v), 5, 6), (.82, 1.04, .08), ry(.6)), ang=80); m.add('papel3', mv(embal('sap2', .20, .11, .31), (.80, 1.04, -.12), ry(.3)), atlas=True); tralha(m, L, 13); return m
def balcaoL(): # Livraria Pagina 9: almofadas de madeira, luminaria verde e pilhas de livros
    m = Movel('balcaoL', alc=.4); L = 1.8; c = tons2('#c89a70', .22, 3); corpoB(m, L, 'madeira', c, ('madeira', tons2('#9a7656', .2, 3)))
    for i in range(3): x = -.575 + .575 * i; m.add('madeira', moldura2(.42, .62, x, .55, .310, .055, .024), cor=c); m.add('madeira', mv(moldura([(0, 0), (.010, .010), (.022, .012), (.030, .004)], .40, .60), (x, .55, .306)), cor=c); m.add('madeira', cx(.30, .50, .016, x, .55, .312, .007, 1, veio=1), cor=tons2('#d8aa80', .2, 3))
    m.add('madeira', cornija([(0, .955), (.010, .958), (.022, .985), (.022, 1.0)], L - .04, .65), cor=c); registradora(m, 0, 1.04, -.08, cor='#6a5a44'); luminaria(m, -.74, 1.04, -.10, .5); pilhaRev(m, -.46, 1.04, .10, .15, 5, 'capa', .15, .21, .026, 7); pilhaRev(m, .76, 1.04, .06, -.3, 7, 'capa', .16, .22, .022, 9); pilhaRev(m, -.72, 1.04, .16, -.2, 3, 'capa', .15, .20, .028, 12); sineta(m, .30, 1.04, .22); tralha(m, L, 15, ('caixa', 'rolo')); return m
MOFO = lambda c, k=.5: sujo(c, '#4a5648', 26., k) # doce esquecido: manchas de mofo
def massa(m, t, x, y, z, a=0.): # croissant, pao de queijo, fatia de torta, rosquinha
    p = T3(m, x, y, z, a)
    if t == 0: C = [V3(.055 * sin(u), .020 + .010 * cos(u * .8), .050 * cos(u) - .025) for u in np.linspace(-1.75, 1.75, 9)]; p('tinta', tubo(C, [.006, .016, .024, .023, .028, .023, .024, .016, .006], 6), MOFO('#7a4a1c', .35), 50)
    elif t == 1: p('tinta', mv(esfera(.027, 7, 5), (0, .021, 0), s=(1, .82, 1)), MOFO('#a8803c', .3), 80)
    elif t == 2: A = np.linspace(-.36, .36, 5); per = [(0, 0)] + [(.10 * sin(q), .10 * cos(q)) for q in A]; T_ = lambda e, y0: mv(extruda(per, e, .0), (0, y0 + e / 2, 0), rx(pi / 2)); p('tinta', T_(.022, 0), MOFO('#8a5a2a', .2), 30); p('tinta', T_(.030, .022), MOFO('#b8a84a', .5), 30); p('tinta', T_(.008, .052), MOFO('#c8c0ac', .7), 30)
    else: p('tinta', mv(torno([(.018 + .015 + .015 * cos(q), .015 + .015 * sin(q)) for q in np.linspace(-pi, pi, 8)], 12)), MOFO('#5a2c12', .35), 70)
def bandeja(m, x, y, z, w, d, r, tipos): # bandeja de inox com papel rendado e doces
    m.add('cromado', cx(w, .006, d, x, y + .003, z, .002, corte=0), cor='#8a8a8a'); m.add('tinta', tab(w - .03, .0012, d - .03, x, y + .0070, z), cor='#b0a890'); t = tipos[int(r.integers(len(tipos)))]; dx, dz = ((.125, .10), (.066, .064), (.13, .125), (.080, .078))[t]
    for i in range(int((w - .04) // dx)):
        for j in range(int((d - .03) // dz)):
            if r.random() < .48: continue
            massa(m, t, x - w / 2 + .02 + dx * (i + .5), y + .0078, z - d / 2 + .015 + dz * (j + .5), r.normal(0, .18) + (pi if t == 2 and i % 2 else 0))
def expresso(m, x, y, z): # maquina de cafe de duas saidas (o barista fica em -z)
    p = T3(m, x, y, z); [p('preto', mv(torno([(.018, 0), (.016, .030), (0, .030)], 8), (sx * .26, 0, sz * .16))) for sx in (-1, 1) for sz in (-1, 1)]
    p('cromado', cx(.62, .050, .42, 0, .055, 0, .008, 1, corte=0), '#8a8a8c'); p('verniz', xz([(-.02, .080), (.205, .080), (.215, .110), (.215, .330), (.190, .375), (-.19, .375), (-.20, .350), (-.20, .285), (-.02, .270)][::-1], .56, .008, 2), tons2('#8a1a18', .12, 10), 40); [p('cromado', mv(xz([(-.06, .078), (.212, .078), (.222, .108), (.222, .335), (.196, .384), (-.195, .384), (-.206, .356), (-.206, .275), (-.06, .262)][::-1], .022, .005, 1), (s * .290, 0, 0)), '#9a9a9c', 40) for s in (-1, 1)]
    p('cromado', junta(cx(.50, .012, .010, 0, .320, .2165, .003, corte=0), cx(.50, .012, .010, 0, .130, .2165, .003, corte=0)), '#a0a0a0'); p('dourado', mv(disco(.050, 20), (0, .225, .2165))); p('preto', mv(torno([(.050, 0), (.056, .004), (.050, .008)], 20, 'z'), (0, .225, .2150))) # emblema
    p('fundido', junta(*[tab(.004, .004, .30, -.20 + .036 * i, .083, -.06) for i in range(12)], tab(.42, .004, .004, 0, .083, -.20)), '#2a2a2c')
    for s in (-1, 1): # grupos com porta-filtro, bicos de vapor
        p('cromado', mv(torno([(.0, .180), (.040, .180), (.044, .190), (.044, .265), (.034, .275)], 14), (s * .125, 0, -.125)), '#a0a0a0', 45); p('cromado', mv(torno([(0, .150), (.030, .152), (.036, .160), (.036, .182)], 14), (s * .125, 0, -.125)), '#8c8c8c', 45); p('preto', tubo([V3(s * .125, .166, -.160), V3(s * .125 + .01, .160, -.215), V3(s * .125 + .015, .148, -.280)], [.009, .013, .015], 8), None, 60); p('cromado', tubo([V3(s * .125 - .010, .150, -.125), V3(s * .125 - .012, .130, -.130)], .006, 6))
        p('cromado', tubo(catmull([V3(s * .245, .270, -.17), V3(s * .250, .220, -.215), V3(s * .255, .120, -.225)], 4), .0048, 6)); p('preto', mv(torno([(.020, 0), (.022, .008), (.018, .018), (0, .020)], 10, 'z'), (s * .245, .320, -.198), ry(pi)), None, 50)
    p('tinta', mv(disco(.026, 14), (0, .318, -.2012), ry(pi)), '#b8b4a4'); p('cromado', mv(torno([(.026, 0), (.031, .003), (.026, .007)], 14, 'z'), (0, .318, -.199), ry(pi)))
    p('cromado', junta(tubo([V3(-.28, .430, -.17), V3(-.28, .430, .18), V3(.28, .430, .18), V3(.28, .430, -.17)], .0045, 6), *[tubo([V3(sx * .28, .380, sz), V3(sx * .28, .430, sz)], .004, 5) for sx in (-1, 1) for sz in (-.17, .18)])); r = np.random.default_rng(6)
    for i in range(7):
        for j in range(4):
            if r.random() < .30: continue
            m.add('brilho', mv(torno([(.036, 0), (.040, 0), (.034, .040), (.022, .050), (0, .050)], 9), (x - .235 + .078 * i, y + .384, z - .125 + .082 * j)), cor='#bab6aa', ang=50)
def balcaoC(): # Cafe Aroma: ripas de madeira, tampo de marmore, vitrine de doces embutida na frente
    m = Movel('balcaoC', alc=.38); L = 3.6; c = tons2('#b88860', .22, 3); r = np.random.default_rng(12); corpoB(m, L, 'madeira', c, None, frente_=False, raso=True); m.add('marmore', cx(L + .08, .040, .72, 0, 1.020, .005, .010, 2), cor='#b4aca0'); vx, vw = .70, 1.90; a, b = vx - vw / 2, vx + vw / 2
    m.add('madeira', cx(a + L / 2, .90, .024, (a - L / 2) / 2, .55, .300, .003, veio=1), cor=c); m.add('madeira', cx(L / 2 - b, .90, .024, (b + L / 2) / 2, .55, .300, .003, veio=1), cor=c); m.add('madeira', cx(vw + .02, .24, .024, vx, .22, .300, .003, veio=0), cor=c); n = 15; m.add('madeira', junta(*[cx(.055, .86, .020, -L / 2 + .06 + (a + L / 2 - .10) * i / (n - 1), .54, .320, .008, 1, 1, 0) for i in range(n)]), cor=c); m.add('madeira', junta(*[cx(.055, .20, .020, a + .06 + (vw - .12) * i / 19, .22, .320, .008, 1, 1, 0) for i in range(20)]), cor=c)
    m.add('latao', moldura2(vw - .04, .58, vx, .655, .318, .016, .016)); m.add('vidro', retg(vw - .04, .58, vx, .655, .316)); m.add('verniz', cx(vw, .60, .012, vx, .655, -.045, .002), cor='#5a4a3a'); [m.add('verniz', tab(.012, .60, .34, x_, .655, .125), cor='#6a5a48') for x_ in (a + .006, b - .006)]
    for y in (.365, .560, .755):
        m.add('verniz', cx(vw - .03, .010, .32, vx, y, .125, .002), cor='#9a968a'); q = (vw - .10) / 4; m.add('latao', tab(vw - .04, .010, .006, vx, y, .287)); 
        for i in range(4):
            if r.random() < .18: continue
            bandeja(m, a + .05 + q * (i + .5), y + .005, .125, q - .06, .26, r, (0, 1, 2, 3))
    [m.add('tinta', mv(tab(.09, .055, .002, a + .18 + .47 * i, .610 + .195 * (i % 2), .30), (0, 0, 0)), cor='#1c2420') for i in range(4)]
    expresso(m, -1.2, 1.04, .02); registradora(m, 0, 1.04, -.08, 0, True); baleiro(m, 1.62, 1.04, .06, 1.1); [xic(m, .42 + .11 * i, 1.04, .10 + .05 * (i % 2), '#c0bcb0', i * 1.3) for i in range(2)]; m.add('cromado', junta(cx(.16, .10, .10, -.62, 1.09, .16, .008, corte=0)), cor='#8c8c8e'); m.add('tinta', tab(.13, .016, .075, -.62, 1.146, .16), cor='#b8b4a8'); tralha(m, L, 17, ('caixa', 'rolo')); return m
def busto(m, x, y, z, k=1., a=0., cor='#1a1a2a', joia=True): # expositor de colar em veludo
    p = T3(m, x, y, z, a, k); p('estofo', certo(superf(lambda u, v: V3((u - .5) * .15 * (1 - .52 * degrau(.55, .95, v)) * (1 + .10 * sin(pi * v)), .20 * v, .040 * cos((u - .5) * pi) * (1 - .3 * v) - .030 * v), 9, 9)), cor, 80); p('estofo', vira(superf(lambda u, v: V3((u - .5) * .148 * (1 - .52 * degrau(.55, .95, v)), .20 * v, -.030 * v - .001), 5, 5)), cor, 80)
    if joia: C = [V3(.050 * sin(t) , .150 - .062 * (1 + cos(t)) * .72, .036 + .006 * cos(t)) for t in np.linspace(-2.3, 2.3, 15)]; p('dourado', junta(*[mv(esfera(.0052, 6, 4), tuple(q)) for q in C])); p('brilho', mv(esfera(.009, 7, 5), (0, .052, .044)), '#5a0a14')
def balcaoO(): # vitrine de otica e joalheria: caixilho de metal, vidro e veludo (quase tudo foi levado)
    m = Movel('balcaoO', alc=.36); L = 2.3; D = .65; W = tons2('#9a7252', .22, 3); m.add('verniz', cx(L - .06, .08, D - .08, 0, .04, 0, .003), cor='#141414'); m.add('madeira', cx(L, .34, D, 0, .25, 0, .006, veio=0), cor=W); [m.add('madeira', mv(moldura([(0, 0), (.008, .008), (.018, .010), (.026, .002)], .62, .20), (x, .25, D / 2 + .0005)), cor=W) for x in (-.75, 0, .75)]
    ex = [V3(sx * (L / 2 - .010), 0, sz * (D / 2 - .010)) for sx in (-1, 1) for sz in (-1, 1)]; m.add('latao', junta(*[tab(.020, .60, .020, e[0], .72, e[2], 1) for e in ex], *[tab(L, .020, .020, 0, y, s * (D / 2 - .010)) for y in (.43, 1.03) for s in (-1, 1)], *[tab(.020, .020, D, s * (L / 2 - .010), y, 0) for y in (.43, 1.03) for s in (-1, 1)]))
    m.add('vidro', junta(retg(L - .04, .58, 0, .73, D / 2 - .008), *[mv(retg(D - .04, .58, 0, 0, 0), (s * (L / 2 - .008), .73, 0), ry(s * pi / 2)) for s in (-1, 1)], mv(retg(L - .04, D - .04), (0, 1.034, 0), rx(-pi / 2)))); m.add('verniz', cx(L - .04, .58, .010, 0, .73, -D / 2 + .012, .002), cor='#3a2c22'); m.add('vidro', mv(retg(L - .05, .34), (0, .74, -.10), rx(-pi / 2))); m.add('latao', tab(L - .05, .008, .006, 0, .740, .072))
    m.add('estofo', cx(L - .06, .020, D - .07, 0, .430, 0, .006), cor='#3a0c18'); r = np.random.default_rng(5)
    for i, x in enumerate((-.92, -.62, .34, .66, .95)): busto(m, x, .441, .10 - .05 * (i % 2), 1., r.normal(0, .15), '#17172a', i in (1, 4))
    for x in (-.30, 0.02): m.add('estofo', cx(.22, .035, .16, x, .458, .12, .010, 1, corte=0), cor='#17172a'); m.add('dourado', junta(*[mv(torno([(.0075, -.002), (.0095, 0), (.0075, .002)], 9, 'z'), (x - .075 + .030 * j, .482, .10 + .03 * (j % 2)), rx(-.5)) for j in range(6) if r.random() < .4] or [tab(.001, .001, .001, x, .46, .1)]))
    for x in (-.85, -.40, .55, .90): p = T3(m, x, .7435, -.10, r.normal(0, .2)); p('estofo', cx(.16, .012, .20, 0, .006, 0, .004, 1, corte=0), '#2a2a34')
    registradora(m, 0, 1.042, -.08, cor='#3a3a40'); m.add('madeira', cx(.22, .02, .18, -.72, 1.052, .02, .004), cor=W); m.add('estofo', cx(.19, .006, .15, -.72, 1.064, .02, .002), cor='#3a0c18'); sineta(m, .92, 1.042, .12); return m
def balcaoI(): # informacoes: granito claro com faixa, monitor antigo, telefone e folhetos
    m = Movel('balcaoI', alc=.4); L = 3.0; corpoB(m, L, 'marmore', '#6a625a', ('marmore', '#8a8278'), frente_=True); m.add('verniz', cx(L - .01, .16, .010, 0, .80, .322, .003), cor='#1c4a3a'); m.add('cromado', junta(cx(L, .012, .012, 0, .886, .324, .003), cx(L, .012, .012, 0, .714, .324, .003)))
    terminal(m, 0, 1.04, -.06, pi); telefone(m, -.46, 1.04, -.08, pi - .2, '#a89c84'); r = np.random.default_rng(3); m.add('brilho', junta(*[tab(.012, .15, .10, .98 + .115 * i, 1.115, .14) for i in range(5)], tab(.47, .006, .12, 1.21, 1.043, .14)), cor='#3a3c40')
    for i in range(4): [m.add('papel3', mv(rec3(retg(.095, .16, 0, .08, 0), f'rev{int(r.integers(8))}', 0, 0, 1, 1), (1.038 + .115 * i, 1.046, .10 + .014 * j), rx(-.10)), atlas=True) for j in range(int(r.integers(1, 4)))]
    sineta(m, -.90, 1.04, .10); tralha(m, L, 19, ('caixa', 'rolo')); return m
def terminal(m, x, y, z, a=0., cor='#8f8a7a'): # computador antigo de mesa com teclado (tela apagada)
    p = T3(m, x, y, z, a); p('verniz', cx(.40, .10, .36, 0, .058, 0, .008, 1, corte=0), cor); p('preto', junta(tab(.10, .010, .002, .11, .070, .181), tab(.30, .004, .002, 0, .036, .181))); p('verniz', P(loft([[0, .275, .155], [0, .275, .08], [0, .270, -.02], [0, .255, -.16]], [.185, .185, .165, .10], [.150, .150, .135, .085], 20, 7.)), cor, 40); p('verniz', mv(torno([(.09, .10), (.075, .125), (.075, .135)], 14)), cor)
    G = superf(lambda u, v: V3((u - .5) * .27, .285 + (v - .5) * .205, .158 + .012 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)), 7, 6); p('brilho', certo(G), '#060a08', 80); p('verniz', moldura2(.275, .210, 0, .285, .158, .022, .012), cor); p('verniz', xz([(.20, .0), (.38, .0), (.38, .018), (.20, .036)][::-1], .42, .004), cor); p('atlas3', rec3(mv(retg(.37, .13), (0, .0305, .288), rx(-(pi / 2 - .10))), 'teclas', 0, 0, .80, 1), None, atlas=True); p('tinta', tubo(catmull([V3(0, .05, -.18), V3(-.1, .01, -.24), V3(-.24, .005, -.20)], 4), .004, 4), '#1a1a1c')
