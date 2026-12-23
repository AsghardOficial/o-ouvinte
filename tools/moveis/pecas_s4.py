# pecas_s4.py — shopping (Temporada 2): provadores, televisores, mesas de exposicao, bancos, cafe, banheiro
from base import *
import folha as FL
from pecas_b import tons2, sujo
from pecas_c import loft, rebite, parafuso
from pecas_d import no
from pecas_e import tab
from pecas_s1 import n3, rec3, tri3, livroM, caixaK, moldura2, sapato, umSapato, poeS, esf_uv, embal, F_oculos
from pecas_s2 import cx, T3, xz, telefone, sacola, pilhaRev, luminaria, busto
from pecas_s3 import peca, OUT
BR = '#a8a294'; MAD = lambda c='#c09468', e=4: tons2(c, .22, e); SUJ = lambda c, k=.35, e=5.: sujo(c, '#4a3c2c', e, k, True)
def pes(m, L): [m.add('cromado', mv(torno([(.020, 0), (.020, .006), (.011, .010), (.011, .10)], 9), p)) for p in L]
def argolas(m, xs, y, z): m.add('cromado', junta(*[tubo([V3(x, y + .020 * cos(t), z + .020 * sin(t)) for t in np.linspace(0, 2 * pi, 8, endpoint=False)], .0025, 3, True) for x in xs]))

# ---------- provadores (cabines de 1,15 m; frente aberta em +z) ----------
def provP(): # divisoria: painel claro com quina de madeira e pezinhos
    m = Movel('provP', alc=.35); m.add('verniz', cx(.026, 2.02, 1.23, 0, 1.12, -.015, .003), cor=SUJ(BR)); w = MAD(); m.add('madeira', junta(cx(.050, 2.16, .045, 0, 1.12, .622, .010, 2, 1), cx(.050, .045, 1.24, 0, 2.178, -.005, .008, 1, 2)), cor=w); pes(m, [(0, 0, -.55), (0, 0, .50)]); return m
def provF(): # fundo: painel, espelho alto, banquinho, ganchos e uma camisa esquecida
    m = Movel('provF', parede=-.655, alc=.4); w = MAD(); m.add('verniz', cx(1.11, 2.14, .026, 0, 1.12, -.640, .003), cor=SUJ(BR)); m.add('espelhado', no(retg(.48, 1.52, -.12, 1.14, -.612), 'espelho'), atlas=True, ao=.6)
    m.add('madeira', mv(moldura([(0, -.012), (0, .010), (.010, .016), (.034, .014), (.040, .004), (.040, -.012)], .48, 1.52), (-.12, 1.14, -.614)), cor=w); m.add('estofo', cx(.34, .060, .32, .34, .450, -.445, .022, 2), cor='#5a1a22', ang=60); m.add('madeira', cx(.35, .022, .33, .34, .410, -.445, .005), cor=w)
    m.add('cromado', junta(*[tubo([V3(.34 + a * .13, .40, -.445 + b * .12), V3(.34 + a * .155, .004, -.445 + b * .145)], .010, 6) for a in (-1, 1) for b in (-1, 1)])); m.add('latao', cx(.34, .055, .014, .36, 1.70, -.622, .004, corte=0)); [m.add('latao', tubo(catmull([V3(x, 1.695, -.615), V3(x, 1.685, -.575), V3(x, 1.720, -.560)], 3), .0055, 6)) for x in (.26, .36, .46)]
    peca(m, np.random.default_rng(3), .36, 1.735, -.555, pi / 2 + .12, 1, '#3c4c5e'); r = np.random.default_rng(1); m.add('cromado', tubo([V3(.10, .012, -.35), V3(.17, .012, -.28), V3(.24, .014, -.34), V3(.17, .016, -.36)], .0025, 4)) # cabide no chao
    return m
def provC(): # cortina fechada: pregas fundas e barra
    m = Movel('provC', alc=.3); m.pontos['pano'] = (-.535, 0, 0); n = 60; o = [.4, 1.7]; f = lambda u, v: V3((u - .5) * (1.05 + .03 * sin(3 * v)) + .010 * sin(u * 80 + o[0]), 2.085 - 1.835 * v, .660 + (.018 + .016 * v) * sin(u * 2 * pi * 11 + .6 * sin(u * 17)) + .010 * sin(5 * u + 2 * v)); m.add('estofo', junta(superf(f, n, 5), vira(superf(lambda u, v: f(u, v) - V3(0, 0, .004), n, 3))), cor=lambda V: srgb('#5a1a24') * (1 - .30 * degrau(.55, .25, V[:, 1]))[:, None], ang=80, g='pano')
    m.add('cromado', mv(torno([(.0110, -.560), (.0110, .560)], 8, 'x'), (0, 2.118, .660)), ang=60); argolas(m, np.linspace(-.50, .50, 11), 2.106, .660); return m
def provA(): # cortina aberta, juntada do lado esquerdo
    m = Movel('provA', alc=.3); f = lambda u, v: V3(-.535 + .36 * u * (1 + .10 * sin(2.5 * v)), 2.085 - 1.835 * v, .660 + (.030 + .022 * v) * sin(u * 2 * pi * 8 + .5 * sin(u * 12)) + .010 * sin(3 * v)); m.add('estofo', junta(superf(f, 49, 5), vira(superf(lambda u, v: f(u, v) - V3(0, 0, .004), 49, 3))), cor=lambda V: srgb('#5a1a24') * (1 - .30 * degrau(.55, .25, V[:, 1]))[:, None], ang=80)
    m.add('cromado', mv(torno([(.0110, -.560), (.0110, .560)], 8, 'x'), (0, 2.118, .660)), ang=60); argolas(m, list(np.linspace(-.53, -.19, 9)) + [.12, .31], 2.106, .660); return m
def provL(): # letreiro PROVADORES em cima da fileira
    m = Movel('provL', alc=.2); m.add('atlas3', n3(retg(1.30, .36, 0, 0, .026), 'provador'), atlas=True); m.add('verniz', cx(1.34, .40, .045, 0, 0, 0, .006), cor='#141210'); m.add('latao', mv(moldura([(0, 0), (0, .006), (.014, .006), (.014, 0)], 1.30, .36), (0, 0, .0235))); return m

# ---------- televisores da parede (a tela de 1,05 x 0,62 e do jogo, em z = +0,035) ----------
def tvM():
    m = Movel('tvM', parede=-.04, alc=.2, ao=.5); m.add('verniz', mv(moldura([(0, -.012), (0, .010), (.004, .014), (.016, .014), (.022, .006), (.022, -.045)], 1.045, .615), (0, 0, .038)), cor='#111113', ang=30); m.add('preto', cx(1.06, .63, .030, 0, 0, .0, .004, corte=0)); m.add('verniz', cx(.95, .030, .030, 0, -.338, .022, .008, 1, corte=0), cor='#1a1a1d'); m.add('cromado', junta(tab(.07, .008, .002, 0, -.322, .0535), *[mv(disco(.0045, 7), (.40 + .018 * i, -.338, .0375)) for i in range(4)])); m.add('brilho', mv(disco(.0035, 7), (-.44, -.338, .0375)), cor='#6a0c0c'); return m
def tvB(): # suporte vazio: levaram a televisao, ficaram os fios
    m = Movel('tvB', parede=-.03, alc=.2, ao=.6); m.add('fundido', junta(cx(.34, .28, .010, 0, .02, -.018, .003, corte=0), *[cx(.035, .46, .022, s * .15, .02, -.004, .004, corte=0) for s in (-1, 1)], cx(.42, .035, .018, 0, .12, .008, .003, corte=0), cx(.42, .035, .018, 0, -.10, .008, .003, corte=0)), cor='#3a3c40'); m.add('cromado', junta(*[parafuso(s * .12, y, -.012, .007) for s in (-1, 1) for y in (.13, -.09)])); m.add('tinta', tab(1.02, .60, .002, 0, 0, -.026), cor='#8a8478')
    for i, (x, c, L) in enumerate(((-.05, '#17171a', .50), (.0, '#2a2a2e', .34), (.05, '#7a7264', .62))): m.add('verniz', tubo(catmull([V3(x, -.06, .0), V3(x * 1.3, -.14, .030), V3(x + .05 * sin(i * 2), -.14 - L * .5, .022), V3(x + .10 * (i - 1), -.12 - L, .028)], 4), .0042, 5), cor=c, ang=80); m.add('cromado', mv(torno([(.006, 0), (.006, .022), (.002, .024), (.002, .034)], 7), (x + .10 * (i - 1), -.155 - L, .028)))
    return m

# ---------- mesas de exposicao: corpo com gavetas, tampo a 0,89 m e o centro livre ----------
def corpoE(m, w, d, cor=BR, tampo='#1c1c1f', mat='verniz', nv=None, faixa=None):
    m.add('verniz', cx(w - .12, .07, d - .12, 0, .035, 0, .003), cor='#141414'); m.add(mat, cx(w, .77, d, 0, .455, 0, .006, veio=0), cor=cor if callable(cor) else SUJ(cor)); m.add(mat if mat == 'madeira' else 'verniz', cx(w + .04, .040, d + .04, 0, .860, 0, .008, 2, 0), cor=tampo); nv = nv or max(2, int(round(w / .60)))
    for s in (-1, 1): # portas/gavetas nas duas frentes
        for i in range(nv): L = w / nv; x = -w / 2 + L * (i + .5); m.add(mat, mv(cx(L - .012, .705, .012, x, .465, d / 2 + .004, .003, veio=1), R=ry(0 if s > 0 else pi)), cor=cor if callable(cor) else SUJ(cor)); m.add('cromado', mv(cx(L * .5, .012, .014, x, .775, d / 2 + .018, .004, corte=0), R=ry(0 if s > 0 else pi)))
    if faixa: m.add('verniz', junta(*[tab(w + .044, .012, .002, 0, .860, s * (d / 2 + .0205)) for s in (-1, 1)], *[tab(.002, .012, d + .044, s * (w / 2 + .0205), .860, 0) for s in (-1, 1)]), cor=faixa)
def precoP(m, x, y, z, a, i): m.add('brilho', mv(xz([(-.012, 0), (.014, 0), (.006, .034), (.002, .034)][::-1], .062, 0), (x, y, z), ry(a)), cor='#c8ccd0'); m.add('papel3', mv(mv(rec3(retg(.056, .026), 'precos', i / 8, 0, (i + 1) / 8, 1), (0, .019, .0128), rx(-.23)), (x, y, z), ry(a)), atlas=True)
def espiral(m, a, b, cor='#1c1c20'): a, b = V3(*a), V3(*b); m.add('preto', tubo(catmull([a, a * .7 + b * .3 + V3(0, -.012, .01), a * .3 + b * .7 + V3(0, -.012, -.01), b], 3), .0028, 4), ang=80)
def gad(m, t, x, y, z, a, cor): # aparelhos dos anos 80/90 presos por um fio
    p = T3(m, x, y, z, a); sup = lambda w=.10, d=.10: p('brilho', cx(w, .024, d, 0, .012, 0, .005, 1, corte=0), '#2c2e32'); inc = rx(-.95)
    if t == 0: sup(); p('verniz', mv(torno([(.055, 0), (.058, .004), (.058, .020), (.052, .026)], 20), (0, .058, .0), inc @ rx(pi / 2)), cor); p('brilho', mv(disco(.030, 14), (0, .058 + .029 * cos(.62), .029 * sin(.62)), rx(-.95)), '#0a0c0e'); p('cromado', mv(torno([(.0, .026), (.050, .026), (.050, .028), (0, .029)], 18), (0, .058, 0), inc @ rx(pi / 2)), '#8a8a90') # toca-CD
    elif t == 1: # camera 35 mm
        sup(); p('fundido', cx(.135, .072, .034, 0, .066, 0, .008, 1, corte=0), '#1a1a1c'); p('cromado', junta(cx(.130, .016, .033, 0, .106, 0, .005, corte=0), cx(.045, .026, .036, 0, .116, 0, .007, corte=0), mv(torno([(.011, 0), (.011, .010)], 10), (.045, .113, 0)))); p('fundido', mv(torno([(.032, 0), (.032, .018), (.029, .020), (.029, .040), (.031, .044), (.026, .046), (.024, .036), (0, .034)], 18, 'z'), (0, .064, .016)), '#121214'); p('brilho', mv(torno([(.023, .036), (.012, .041), (0, .042)], 12, 'z'), (0, .064, .016)), '#1a2440')
        p('couro', tubo(catmull([V3(-.068, .10, 0), V3(-.11, .05, .03), V3(-.08, .004, .06), V3(.02, .004, .075), V3(.10, .02, .04), V3(.068, .10, 0)], 3), .0035, 4), '#2a1a10')
    elif t == 2: # fones num suporte
        p('brilho', junta(cx(.10, .012, .10, 0, .006, 0, .004, corte=0), cx(.014, .20, .014, 0, .11, -.02, .003, corte=0))); C = [V3(.074 * cos(t_), .150 + .080 * sin(t_), -.02) for t_ in np.linspace(-.25, pi + .25, 11)]; p('verniz', tubo(C, .005, 6), '#1c1c1e'); [p('estofo', mv(torno([(0, -.016), (.028, -.015), (.033, -.006), (.033, .004), (.024, .012), (0, .012)], 12, 'x'), (s * .070, .122, -.02), ry(0 if s > 0 else pi)), '#17171a', 60) for s in (-1, 1)]; [p('verniz', mv(torno([(.024, .012), (.020, .022), (0, .024)], 12, 'x'), (s * .070, .122, -.02), ry(0 if s > 0 else pi)), cor, 60) for s in (-1, 1)]
    elif t == 3: # videogame de mao
        sup(); q = mv(cx(.150, .085, .020, 0, 0, 0, .009, 2, corte=0), (0, .070, 0), rx(-.5)); p('verniz', q, cor); R0 = rx(-.5); at = lambda g: mv(g, (0, .070, 0), R0); p('brilho', at(tab(.070, .052, .002, 0, .004, .0105)), '#5a6448'); p('fundido', at(junta(tab(.022, .007, .004, -.055, -.002, .0115), tab(.007, .022, .004, -.055, -.002, .0115))), '#101012'); p('verniz', at(junta(*[mv(torno([(.0062, 0), (.0062, .004), (0, .0045)], 8, 'z'), (x_, y_, .010)) for x_, y_ in ((.050, -.006), (.064, .006))])), '#8a1a20')
    elif t == 4: # telefone sem fio na base
        p('verniz', cx(.10, .030, .17, 0, .015, 0, .010, 1, corte=0), cor); at = lambda g: mv(g, (0, .043, .0), rx(-.10)); p('verniz', at(cx(.050, .026, .175, 0, .0, 0, .009, 1, corte=0)), '#1c1c20'); p('cromado', at(tubo([V3(-.017, .004, -.085), V3(-.017, .012, -.210)], .0032, 5))); p('tinta', at(junta(*[tab(.010, .002, .008, -.013 + .013 * i, .0138, .062 - .015 * j) for i in range(3) for j in range(4)])), '#a8a498'); p('brilho', at(tab(.030, .002, .016, 0, .0136, -.012)), '#4a5a3c')
    elif t == 5: # radio-relogio com numeros vermelhos apagados
        p('verniz', xz([(-.055, 0), (.055, 0), (.048, .062), (-.040, .070)][::-1], .20, .006), cor); p('brilho', mv(tab(.115, .036, .002, -.030, .033, .0530), R=rx(0)), '#1a0406'); p('fundido', junta(*[tab(.0016, .036, .002, .045 + .006 * i, .033, .0525) for i in range(8)]), '#0c0c0e')
    else: sup(); p('preto', tubo(catmull([V3(0, .024, 0), V3(.03, .060, .02), V3(.05, .030, .06), V3(.09, .004, .05)], 3), .003, 4)); p('tinta', cx(.022, .012, .018, .098, .008, .048, .002, corte=0), '#7a1a14') # levaram: ficou a trava com o fio arrancado
COR_G = ['#16243c', '#7a1c18', '#a89a80', '#26262a', '#1c4a4a', '#a8821e']
def _expoG(nome, w, d, sem):
    m = Movel(nome, alc=.4); corpoE(m, w, d, BR, '#2a2a2e', faixa='#6a1418'); r = np.random.default_rng(sem); n = int(w // .30)
    for lin in (-1, 1):
        for i in range(n):
            x = -w / 2 + .20 + (w - .40) * i / (n - 1) + r.normal(0, .010); z = lin * d * .26
            if abs(x) < .20 and lin > 0 or r.random() < .16: continue
            a = (0 if lin > 0 else pi) + r.normal(0, .12); t = int(r.integers(7)); gad(m, t, x, .880, z, a, COR_G[int(r.integers(6))]); espiral(m, (x, .886, z - lin * .05), (x + r.normal(0, .03), .884, z - lin * .15)); r.random() < .75 and precoP(m, x + .085 * lin, .880, z + lin * .085, a, int(r.integers(8)))
    m.add('brilho', junta(cx(.30, .006, .10, -w * .36, .883, 0, .002, corte=0), tab(.30, .20, .006, -w * .36, .985, 0)), cor='#a8b0b4'); [m.add('papel3', mv(rec3(retg(.28, .17), 'desap' if s < 0 else 'tec', *((.05, .10, .95, .62) if s > 0 else (.02, .0, .98, .40))), (-w * .36, .987, 0) + V3(0, 0, s * .0036), ry(0 if s > 0 else pi)), atlas=True) for s in (-1, 1)]; return m
def expoG(): return _expoG('expoG', 1.8, .9, 5)
def expoGB(): return _expoG('expoGB', 2.4, .9, 8)
def pilhaL(m, r, x, y, z, a, k, n, w=.155, h=.215): # pilha de livros iguais, a capa em cima
    e = .020 + .012 * r.random(); esp = int(r.integers(48))
    for i in range(n): b = a + r.normal(0, .06); q = (x + r.normal(0, .004), y + e * i, z + r.normal(0, .004)); m.add('papel3', mv(junta(rec3(tab(w, e - .003, h - .006, 0, e / 2, 0), 'desap', .04, .93, .10, .97)), q, ry(b)), atlas=True); m.add('papel3', mv(rec3(mv(retg(h, e - .001), (-w / 2 - .001, e / 2, 0), ry(-pi / 2)), f'esp{esp}', .08, .1, .16, .9), q, ry(b)), atlas=True); i < n - 1 or m.add('papel3', mv(rec3(mv(retg(w, h), (0, e, 0), rx(-pi / 2)), f'capa{k}', 0, 0, 1, 1), q, ry(b)), atlas=True)
    return y + e * n
def expoL(): # mesa de livros: pilhas dos mais lidos em volta do centro
    m = Movel('expoL', alc=.4); w, d = 2.0, 1.0; c = MAD('#c89a70', 3); r = np.random.default_rng(4); m.add('madeira', cx(w + .02, .045, d + .02, 0, .8575, 0, .010, 2, 0), cor=c); m.add('madeira', junta(*[cx(w - .16, .11, .024, 0, .78, s * (d / 2 - .07), .004, veio=0) for s in (-1, 1)], *[cx(.024, .11, d - .16, s * (w / 2 - .07), .78, 0, .004, veio=2) for s in (-1, 1)], cx(w - .14, .030, d - .14, 0, .20, 0, .006, 1, 0)), cor=c)
    for sx in (-1, 1):
        for sz in (-1, 1): m.add('madeira', mv(torno([(.030, 0), (.036, .010), (.036, .16), (.040, .165), (.040, .235), (.032, .245), (.024, .30), (.030, .50), (.036, .66), (.028, .69), (.040, .715), (.040, .835)], 12), (sx * (w / 2 - .075), 0, sz * (d / 2 - .075))), cor=c, ang=50)
    for i in range(7):
        for lin in (-1, 0, 1):
            x = -.84 + .28 * i
            if abs(x) < .30 and lin == 0 or abs(x) < .1 and lin > 0 or r.random() < .16: continue
            pilhaL(m, r, x, .880, lin * .32, r.normal(0, .07) + (pi if lin < 0 else 0), int(r.integers(16)), int(r.integers(1, 7)))
    for i in range(3): caixaK(m, -.62 + .60 * i, .215, r.normal(0, .06), .40, .26, .34, int(r.integers(4)), r.normal(0, .1), i, i == 1)
    m.add('brilho', cx(.012, .24, .16, -.42, 1.00, 0, .002, corte=0), cor='#3a3c40'); return m
def oculos(m, x, y, z, a, cor, lente='#0c1214'): # par de oculos aberto em cima do veludo
    p = T3(m, x, y, z, a); p('verniz', junta(*[tubo([V3(s * .034 + .026 * cos(t), .024 + .020 * np.sign(sin(t)) * abs(sin(t)) ** .8, 0) for t in np.linspace(0, 2 * pi, 10, endpoint=False)], .0027, 4, True) for s in (-1, 1)], tubo([V3(-.009, .030, 0), V3(0, .034, .002), V3(.009, .030, 0)], .0024, 4), *[tubo([V3(s * .060, .032, 0), V3(s * .066, .030, -.080), V3(s * .064, .008, -.125)], .0022, 4) for s in (-1, 1)]), cor, 80); p('brilho', junta(*[mv(disco(.0245, 9), (s * .034, .024, -.0004)) for s in (-1, 1)]), lente)
def expoO(): # otica: bandejas de veludo com armacoes e um espelho de rosto
    m = Movel('expoO', alc=.4); w, d = 1.6, .7; corpoE(m, w, d, '#9aa0a0', '#5a6a6c', faixa='#1c3a44'); r = np.random.default_rng(6)
    for i in (-1, 1): m.add('estofo', cx(.46, .018, .48, i * .50, .889, 0, .006, 1, corte=0), cor='#1c2a34'); m.add('cromado', mv(moldura([(0, -.004), (0, .006), (.006, .006), (.006, -.004)], .46, .48), (i * .50, .892, 0), rx(-pi / 2)))
    for i in (-1, 1):
        for a in range(3):
            for b in range(3):
                if r.random() < .30: continue
                oculos(m, i * .50 + (a - 1) * .148, .898, (b - 1) * .150 + .05, r.normal(0, .10), ['#1a1210', '#5a3014', '#1c1c20', '#6a1416', '#8a6a2a'][int(r.integers(5))], ['#0c1214', '#241408', '#a8b4b8'][int(r.integers(3))])
    m.add('cromado', junta(mv(torno([(.055, 0), (.055, .006), (.012, .012), (.008, .05), (.008, .12)], 14), (0, .880, -.24)))); m.add('espelhado', mv(no(disco(.085, 22), 'espelho'), (0, 1.080, -.228), rx(-.12)), atlas=True, ao=.6); m.add('cromado', mv(torno([(.085, -.006), (.094, -.004), (.094, .006), (.085, .008)], 22, 'z'), (0, 1.080, -.230), rx(-.12))); m.add('fundido', mv(disco(.092, 18), (0, 1.080, -.236), ry(pi) @ rx(.12)), cor='#2a2c30'); return m
def expoJ(): # joalheria: mesa de madeira escura com tampo de vidro quebrado e veludo
    m = Movel('expoJ', alc=.4); w, d = 1.8, .6; c = MAD('#9a7252', 3); corpoE(m, w, d, c, tons2('#7a5a40', .2, 3), 'madeira', 3); m.add('estofo', cx(w - .10, .012, d - .10, 0, .884, 0, .004, 1, corte=0), cor='#3a0c18'); r = np.random.default_rng(9)
    for x in (-.72, -.46, .44, .72): busto(m, x, .888, -.06 + .05 * r.normal(), .85, r.normal(0, .2), '#17172a', r.random() < .45)
    for i in range(26): x = r.uniform(-.85, .85); z = r.uniform(-.24, .24); s = .010 + .022 * r.random(); a = r.random(3) * 2 * pi; abs(x) > .18 and m.add('vidro' if i % 3 == 0 else 'brilho', tri3(*[V3(x + s * cos(q), .892, z + s * sin(q)) for q in sorted(a)]), cor='#8a9a9a') # cacos
    for x in (-.28, .26): m.add('estofo', cx(.14, .030, .10, x, .903, .12, .010, 1, corte=0), cor='#17172a'); m.add('dourado', mv(torno([(.0085, -.0018), (.0100, 0), (.0085, .0018)], 12, 'z'), (x + .02, .926, .12), rx(-.4)))
    return m
def bancoSap(): # banco de provar sapato: estofado com botoes, um par solto e a caixa aberta embaixo
    m = Movel('bancoSap', alc=.35); c = tons2('#44190f', .22, 6); w, d = 1.10, .45; f = lambda u, v: V3((u - .5) * (w - .02), .372 + .048 * (1 - (2 * u - 1) ** 8) * (1 - (2 * v - 1) ** 6) - sum(.016 * exp(-(((u - .5) * w - x) ** 2 + ((v - .5) * d) ** 2) / .0014) for x in (-.36, -.12, .12, .36)), (.5 - v) * (d - .02)); q = superf(f, 25, 9); q = q if np.cross(q[0][q[1][0, 1]] - q[0][q[1][0, 0]], q[0][q[1][0, 2]] - q[0][q[1][0, 0]])[1] > 0 else vira(q)
    m.add('couro', q, cor=c, ang=80); m.add('couro', junta(cx(w, .11, d, 0, .325, 0, .016, 2)), cor=c, ang=60); m.add('latao', junta(*[mv(torno([(.010, 0), (.007, .005), (0, .006)], 8), (x, .404, 0)) for x in (-.36, -.12, .12, .36)])); m.add('madeira', cx(w - .02, .035, d - .02, 0, .255, 0, .005, veio=0), cor=MAD('#8a6244'))
    m.add('cromado', junta(*[tubo([V3(a * .46, .24, b * .17), V3(a * .50, .01, b * .195)], [.014, .010], 8) for a in (-1, 1) for b in (-1, 1)])); r = np.random.default_rng(2); poeS(m, umSapato(r, 0), -.20, .002, .10, ry(.5)); poeS(m, umSapato(r, 0), .16, .036, -.02, ry(-1.1)); return m
def espelhoPe(): # espelho de corpo inteiro (0,5 x 1,6)
    m = Movel('espelhoPe', parede=-.06, alc=.3); c = MAD('#a87c58'); m.add('espelhado', no(retg(.50, 1.60, 0, .84, .012), 'espelho'), atlas=True, ao=.6); m.add('madeira', mv(moldura([(0, -.020), (0, .008), (.012, .018), (.030, .018), (.044, .008), (.048, -.020)], .50, 1.60), (0, .84, .008)), cor=c); m.add('madeira', junta(cx(.58, 1.68, .014, 0, .84, -.018, .003, veio=1), cx(.60, .06, .10, 0, .03, -.01, .010, 1, 0)), cor=c); return m

# ---------- cafe ----------
def mesaC(): # mesa de bistro: tampo redondo e pe de ferro trabalhado
    m = Movel('mesaC', alc=.3); m.add('marmore', torno([(0, .725), (.366, .725), (.380, .734), (.380, .744), (.372, .750), (0, .750)], 32), cor='#b4aca0', ang=40); m.add('latao', torno([(.381, .728), (.3835, .730), (.3835, .746), (.381, .748)], 32)); m.add('fundido', torno([(.040, .10), (.030, .13), (.022, .20), (.020, .38), (.028, .41), (.020, .44), (.020, .62), (.032, .67), (.060, .715), (.11, .724)], 14), cor='#1c1a18', ang=60)
    for i in range(3): a = 2 * pi * i / 3 + .5; D = V3(cos(a), 0, sin(a)); m.add('fundido', tubo(catmull([V3(0, .15, 0) + D * .022, V3(0, .150, 0) + D * .10, V3(0, .075, 0) + D * .19, V3(0, .022, 0) + D * .265, V3(0, .016, 0) + D * .300], 4), [.016, .017, .017, .016, .016, .015, .015, .014, .014, .014, .013, .013, .013, .013, .013, .013, .013], 7), cor='#1c1a18', ang=70); m.add('fundido', mv(torno([(0, 0), (.022, .002), (.022, .012), (0, .020)], 8), tuple(D * .300)), cor='#1c1a18')
    return m
def cadeiraC(): # cadeira de ferro com assento de madeira: quem senta olha para +z
    m = Movel('cadeiraC', alc=.35); c = MAD('#a87c58'); F_ = '#1c1a18'; m.add('madeira', torno([(0, .440), (.190, .440), (.200, .448), (.200, .456), (.192, .462), (.150, .458), (0, .456)], 24), cor=c, ang=50); m.add('fundido', mv(tubo([V3(.186 * cos(t), .434, .186 * sin(t)) for t in np.linspace(0, 2 * pi, 20, endpoint=False)], .009, 6, True)), cor=F_, ang=80)
    for s in (-1, 1): m.add('fundido', tubo(catmull([V3(s * .185, .004, .195), V3(s * .160, .25, .150), V3(s * .145, .432, .115)], 4), .0095, 6), cor=F_, ang=80); m.add('fundido', tubo(catmull([V3(s * .190, .004, -.235), V3(s * .172, .24, -.165), V3(s * .165, .44, -.130), V3(s * .172, .66, -.185), V3(s * .130, .82, -.222), V3(0, .868, -.232)], 4), .0095, 6), cor=F_, ang=80)
    esp_ = [V3(.040 * (1 - .75 * t / 7) * cos(t), .66 + .040 * (1 - .75 * t / 7) * sin(t), -.180 - .02 * sin(t) * .3) for t in np.linspace(0, 7, 15)]; m.add('fundido', junta(*[tubo([q * V3(s, 1, 1) + V3(s * .055, 0, 0) for q in esp_], .0055, 5) for s in (-1, 1)], tubo(catmull([V3(-.165, .52, -.142), V3(0, .60, -.165), V3(.165, .52, -.142)], 4), .0065, 5), tubo([V3(-.135, .815, -.219), V3(0, .70, -.190), V3(.135, .815, -.219)], .0055, 5), tubo([V3(-.165, .20, .158), V3(.165, .20, .158)], .006, 5), tubo([V3(-.170, .20, -.178), V3(.170, .20, -.178)], .006, 5)), cor=F_, ang=80); return m

# ---------- bolas soltas, reforma, paletes ----------
def bolaP(m, reg, x, y, z, r, R0=None): q = esfera(r, 20, 12); m.add('laca3', mv(n3((q[0], q[1], esf_uv(q)), reg), (x, y, z), R0), atlas=True, ang=80)
def bolasChao(): # seis bolas largadas (mesmos lugares do jogo)
    m = Movel('bolasChao', alc=.2); r = np.random.default_rng(3)
    for k in range(6): bolaP(m, ['bolaF', 'bolaB', 'bolaV'][k % 3], -.625 + .25 * k, .110, -.1 + (k % 2) * .2, .110, ry(r.random() * 6) @ rx(r.random() * 6))
    return m
