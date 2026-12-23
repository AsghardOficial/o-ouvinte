# pecas_s10.py — escada rolante do shopping (o par: uma sobe, outra desce) e os comandos de chave A e B.
# Origem: onde a rampa encosta no chao de baixo, no meio das duas pistas; sobe para -z (a = -z ao longo do caminho). Degraus: o jogo anima.
from pecas_s9 import *
AND_, L_ = 5., 5. / np.tan(pi / 6); T30 = np.tan(pi / 6)
def py_(a): # altura da linha dos degraus, com as duas quebras arredondadas
    a = np.asarray(a, float); k = .42; y = np.clip(a / L_, 0, 1) * AND_
    y = np.where(np.abs(a) < k, T30 * (a + k) ** 2 / (4 * k), y); return np.where(np.abs(a - L_) < k, AND_ - T30 * (L_ + k - a) ** 2 / (4 * k), y)
def _amostra(a0, a1): return np.unique(np.concatenate([[a0, a1], np.linspace(-.42, .42, 9), np.linspace(L_ - .42, L_ + .42, 9), np.linspace(.42, L_ - .42, 9)]).clip(a0, a1))
def _volta(R, h, x): # caminho do corrimao: sai da saia, faz a curva da ponta, sobe e volta para dentro la em cima
    t = np.linspace(1.5 * pi, .5 * pi, 13); A = _amostra(-.84, L_ + .84); c = h - .31
    p = [(-.48, .16 + (.31 - R) * .5), (-.62, .24 + (.31 - R) * .7), (-.74, c - R + .012)] + [(-.86 + R * cos(q), c + R * sin(q)) for q in t] + [(a, float(py_(a)) + c + R) for a in A] + [(L_ + .86 - R * cos(q), AND_ + c + R * sin(q)) for q in t[::-1]] + [(L_ + .74, AND_ + c - R + .012), (L_ + .62, AND_ + .24 + (.31 - R) * .7), (L_ + .48, AND_ + .16 + (.31 - R) * .5)]
    return np.array([V3(x, y, -a) for a, y in p])
def _lado(pts, x, e, r=0.): return mv(extruda(pts, e, r), (x, 0, 0), ry(pi / 2)) # contorno (a, y) em pe, na coordenada x
def _faixa(h0, h1, a0=-1.30, a1=None): A = _amostra(a0, L_ + 1.30 if a1 is None else a1); return [(a, float(py_(a)) + h0) for a in A] + [(a, float(py_(a)) + h1) for a in A[::-1]]

def escRol():
    m = Movel('escRol', chao=0, alc=.5); X1 = V3(1, 0, 0); ACO = sujo('#8c8e8c', '#4a4030', 2.4, .35, True); CH = sujo('#5c6062', '#3a2c1c', 1.8, .5, True); r = np.random.default_rng(3); dk = .15
    # corrimao de borracha (secao em C) e o trilho de aluminio por baixo
    S = [(-.012, -.040), (.004, -.043), (.018, -.034), (.024, -.014), (.024, .014), (.018, .034), (.004, .043), (-.012, .040), (-.014, .026), (-.014, -.026)]
    for x in (-1.575, -.425, .425, 1.575):
        m.add('preto', varrer(_volta(.310, .955, x), S, X1), cor=lambda V: np.array(srgb('#171616'))[None] * (1 + 1.1 * np.clip(fbm(V, 2.2, 3) + .1, 0, 1))[:, None], ang=60); m.add('cromado', varrer(_volta(.282, .955, x), [(-.010, -.017), (.010, -.017), (.010, .017), (-.010, .017)], X1), cor='#8a8a86')
        # vidros: a ponta redonda, os paineis da rampa e a ponta de cima
        R, c = .268, .645; t = np.linspace(1.5 * pi, .5 * pi, 13); topo = [(-.86 + R * cos(q), c + R * sin(q)) for q in t]; cima = lambda a: (a, float(py_(a)) + c + R); deck = lambda a: (a, float(py_(a)) + dk + .02); g = .007
        m.add('vidro', _lado([(-.66, dk + .02), (-.76, c - R + .02)] + topo + [cima(a) for a in (-.42, -.2, 0, .16)] + [deck(a) for a in (.16, 0, -.2, -.42)], x, .010)); A = np.linspace(.16, L_ - .16, 9)
        m.add('vidro', junta(*[_lado([deck(a + g), deck(b - g), cima(b - g), cima(a + g)], x, .010) for a, b in zip(A[:-1], A[1:])])); alto = [(L_ + .86 - R * cos(q), AND_ + c + R * sin(q)) for q in t[::-1]]; m.add('vidro', _lado([deck(L_ - .16 + g), deck(L_), deck(L_ + .2), deck(L_ + .42), (L_ + .66, AND_ + dk + .02), (L_ + .76, AND_ + c - R + .02)] + alto[::-1] + [cima(a) for a in (L_ + .42, L_ + .2, L_, L_ - .16 + g)], x, .010))
        m.add('cromado', junta(*[mv(cx(.030, .055, .050, 0, 0, 0, .003, corte=0), (x, float(py_(a)) + dk + .035, -a), rx(pi / 6 if .3 < a < L_ - .3 else 0)) for a in [*A, -.55, L_ + .55]]), cor='#7a7a76') # presilhas do vidro
    # saia dos degraus, escovinha de seguranca, tampa (deck) e o miolo entre as duas pistas
    for s in (-1, 1):
        for x0, fora in ((1.50, 1), (.50, -1)):
            m.add('cromado', _lado(_faixa(-.26, dk), s * (x0 + fora * .006), .012), cor=ACO); m.add('preto', _lado(_faixa(.052, .072, -1.0, L_ + 1.0), s * (x0 - fora * .008), .016)); sec = [(0, -.02), (0, .004), (.012, .016), (.10, .020), (.150 if fora < 0 else .215, .012), (.160 if fora < 0 else .240, -.02)]
            A = _amostra(-1.30, L_ + 1.30); C = np.array([V3(s * x0, float(py_(a)) + dk, -a) for a in A]); q = varrer(C, [(-s * fora * a, b) for a, b in sec], (0, 1, 0)); q = q if s * fora > 0 else vira(q); m.add('cromado', q, cor=ACO, ang=30)
        a0 = 1.62; ch = [(-1.30, 0), (a0, 0)] + [(a, float(py_(a)) - .93) for a in np.linspace(a0 + .02, L_ - .45, 6)] + [(L_ + .28, AND_ - .93), (L_ + .28, AND_ - .02), (L_ + 1.30, AND_ - .02), (L_ + 1.30, AND_ + dk)] + [(a, float(py_(a)) + dk) for a in A[::-1][1:]]; m.add('fundido', _lado(ch, s * 1.732, .016), cor=CH)
        m.add('preto', junta(*[mv(tab(.008, (1.02 if a > a0 else py_(a) + dk) * .985, .002, 0, 0, 0), (s * 1.7415, float((py_(a) + dk) / 2 if a < a0 else py_(a) + dk - .53), -a), ry(s * pi / 2)) for a in np.arange(.55, L_, 1.15)])); m.add('cromado', _lado(_faixa(-.945, -.905, a0 + .02, L_ - .1), s * 1.742, .012), cor='#6a6a66')
        m.add('fundido', junta(*[cx(.245, dk, .030, s * 1.62, y + dk / 2, z, .006, 1, corte=0) for y, z in ((0, 1.30), (AND_, -L_ - 1.30))]), cor=CH)
    A = _amostra(-1.30, L_ + 1.30); meio = superf(lambda u, v: V3((u - .5) * .70, float(np.interp(v, np.linspace(0, 1, len(A)), py_(A))) + dk + .006, -float(np.interp(v, np.linspace(0, 1, len(A)), A))), 3, len(A)); m.add('cromado', certo(meio, 1), cor=ACO); m.add('fundido', junta(*[cx(1.0, dk, .030, 0, y + dk / 2, z, .006, 1, corte=0) for y, z in ((0, 1.30), (AND_, -L_ - 1.30))]), cor=CH)
    m.add('cromado', junta(*[mv(torno([(.055, 0), (.055, .020), (.046, .032), (0, .034)], 14), (x, float(py_(a)) + dk + .004, -a), rx(pi / 6)) for i, a in enumerate(np.arange(.9, L_ - .5, .95)) for x in ((-.16, .16) if i % 2 else (0,))]), cor='#9a9a94') # botoes que nao deixam ninguem escorregar no meio
    # barriga por baixo, com emendas
    ab = np.linspace(1.62, L_ + .28, 9); yb = lambda a: float(min(py_(a), AND_)) - .93; bar = superf(lambda u, v: V3((u - .5) * 3.46, yb(1.62 + v * (L_ + .28 - 1.62)), -(1.62 + v * (L_ + .28 - 1.62))), 5, 14); bar = bar if np.cross(bar[0][bar[1][0, 1]] - bar[0][bar[1][0, 0]], bar[0][bar[1][0, 2]] - bar[0][bar[1][0, 0]])[1] < 0 else vira(bar); m.add('fundido', bar, cor=CH)
    m.add('preto', junta(*[cx(3.45, .003, .010, 0, yb(a) - .002, -a, .0005, corte=1.) for a in ab[1:-1]])); m.add('fundido', cx(3.46, .92, .02, 0, AND_ - .475, -L_ - .28, .003, corte=.8), cor=CH)
    # patamares: chapa ranhurada, pente e dentes amarelos
    for y, z, d in ((0, 0, 1), (AND_, -L_, -1)):
        m.add('cromado', cx(3.44, .022, .74, 0, y + .011, z + d * 1.69, .004, corte=.5), cor=sujo('#74767a', '#2a2620', 5., .55)); m.add('preto', junta(*[tab(.006, .002, .70, -1.64 + .082 * i, y + .0226, z + d * 1.69) for i in range(41)]))
        for xc in (-1., 1.):
            m.add('cromado', cx(.985, .020, .53, xc, y + .021, z + d * 1.06, .004, corte=.5), cor=sujo('#8a8c8e', '#2a2620', 5., .5)); m.add('preto', junta(*[tab(.005, .002, .50, xc - .45 + .05 * i, y + .0316, z + d * 1.06) for i in range(19)])); n = 20; w = .97 / n; p = [(-.485, 0)] + [q for i in range(n) for q in ((-.485 + w * (i + .22), .055), (-.485 + w * (i + .50), .055), (-.485 + w * (i + .72), 0))] + [(.485, 0), (.485, -.035), (-.485, -.035)]
            m.add('tinta', mv(extruda(p, .006), (xc, y + .029, z + d * .790), rx(-pi / 2) if d > 0 else ry(pi) @ rx(-pi / 2)), cor=sujo('#b8921a', '#2a2010', 9., .6))
        # botao de emergencia e os avisos na lateral
        for s in (-1, 1): b = (s * 1.62, y + .085, z + d * 1.318); m.add('tinta', mv(torno([(.030, 0), (.030, .004), (0, .005)], 18, 'z' if d > 0 else 'z'), b, None if d > 0 else ry(pi)), cor='#b8a41c'); m.add('verniz', mv(torno([(.017, 0), (.019, .014), (.015, .020), (0, .021)], 16, 'z'), b, None if d > 0 else ry(pi)), cor='#a01410')
    return m

def _caixaChave(m, y): # caixa de aco com o miolo da chave; o jogo poe a luz em (0, y, 0)
    C = sujo('#8a8a80', '#4a3420', 5., .5, True); m.add('fundido', cx(.20, .32, .084, 0, y - .035, -.043, .008, 2, corte=.4), cor=C, ang=50); m.add('fundido', mv(moldura([(-.003, 0), (-.003, .003), (.003, .003), (.003, 0)], .17, .29), (0, y - .035, 0)), cor='#5a5a54'); m.add('cromado', junta(mv(torno([(.036, 0), (.036, .005), (.030, .008), (0, .008)], 22, 'z'), (0, y, -.0045)), mv(torno([(.030, 0), (.030, .008), (.024, .012), (.013, .012), (.013, .007), (0, .007)], 22, 'z'), (0, y - .105, 0))), cor='#8a8a86')
    m.add('preto', junta(mv(tab(.0045, .017, .001, 0, 0, .0085), (0, y - .105, 0)), *[mv(tab(.003, .010, .001, 0, .046, .0012), (0, y - .105, 0), rz(a)) for a in (-.8, 0, .8)])); m.add('tinta', junta(*[mv(tab(.11 - .03 * (i % 2), .006, .001, 0, 0, .0012), (0, y + .085 - .014 * i, 0)) for i in range(3)]), cor='#7a1a14'); m.add('cromado', junta(*[mv(torno([(.006, 0), (.005, .003), (0, .0035)], 8, 'z'), (sx * .088, y - .035 + sy * .148, 0)) for sx in (-1, 1) for sy in (-1, 1)]), cor='#6a6a66')
def comandoP(): # poste do comando A: base, caixa da chave e a moldura do aviso amarelo (o aviso e do jogo: centro y 1,55, z +.015)
    m = Movel('comandoP', chao=0, alc=.3); C = sujo('#3c4042', '#3a2414', 4., .5, True); _caixaChave(m, 1.0); m.add('fundido', junta(cx(.056, 1.80, .046, 0, .90, -.108, .006, corte=.5), cx(.30, .014, .26, 0, .007, -.08, .004, corte=0), *[mv(tab(.05, .07, .008, 0, 0, 0), (0, .045, -.08 + s * .045), rx(-s * .5)) for s in (-1, 1)]), cor=C); m.add('fundido', cx(.43, .53, .010, 0, 1.55, .004, .003, corte=0), cor=C); m.add('fundido', mv(moldura([(0, -.012), (0, .012), (.018, .012), (.018, -.012)], .405, .505), (0, 1.55, .008)), cor=C); m.add('fundido', junta(*[cx(.03, .03, .09, 0, y, -.045, .002, corte=0) for y in (1.40, 1.70)]), cor=C)
    m.add('cromado', junta(*[mv(torno([(.012, 0), (.010, .007), (0, .008)], 6), (sx * .12, .014, -.08 + sz * .10)) for sx in (-1, 1) for sz in (-1, 1)]), cor='#5a5a56'); return m
def comandoW(): m = Movel('comandoW', chao=-9, parede=-.088, alc=.14); _caixaChave(m, 0.); m.add('cromado', junta(tubo([V3(0, -.195, -.050), V3(0, -1.10, -.050)], .011, 7), *[cx(.050, .016, .030, 0, y, -.066, .003, corte=0) for y in (-.42, -.86)]), cor='#5a5a56'); return m # o cano desce ate o rodape (em cima fica o aviso)
def correnteP(): # corrente de plastico amarela e preta fechando as duas pistas (entre os corrimaos)
    m = Movel('correnteP', chao=0, solo=False, alc=.2); t = np.linspace(0, 2 * pi, 9)[:-1]; elo = tubo([V3(.021 * cos(a), .0125 * sin(a), 0) for a in t], .0036, 4, fech=True); A, P_ = [], []
    for s in (-1, 1):
        x0, x1 = .47, 1.53; f = lambda u: V3(s * (x0 + (x1 - x0) * u), .80 - .17 * (1 - (2 * u - 1) ** 2), .0); n = 33
        for i in range(n): u = (i + .5) / n; d = f(min(1, u + .01)) - f(max(0, u - .01)); (A if (i // 4) % 2 else P_).append(mv(elo, f(u), rz(atan2(d[1], d[0])) @ rx(pi / 2 * (i % 2) + .3)))
        A.append(junta(*[mv(torno([(.0, -.012), (.018, -.012), (.018, .012), (0, .012)], 10, 'x'), f(u)) for u in (0, 1)]))
    m.add('verniz', junta(*A), cor='#b8981c'); m.add('verniz', junta(*P_), cor='#141414'); m.add('fundido', junta(*[tubo([V3(sx * .22, 1.03, .05), V3(sx * .22, .16, -.10 + .02 * sx)], .010, 6) for sx in (-1, 1)], tubo([V3(-.22, 1.03, .05), V3(.22, 1.03, .05)], .010, 6), cx(.52, .64, .008, 0, .70, .070, .003, corte=0)), cor='#3a3a38'); return m
