"""Trilha e efeitos da historia 01. P['X1'] = inicio do plano; F('f8', 2) = inicio do pedaco de legenda.
O mixar.py tambem entrega: B['X1'] = instantes dos golpes do plano, V = chicotes de camera [(t, duracao, lado)], FIM['X1'] = fim do plano."""
from som import *  # noqa: F401,F403
B, V, FIM = {}, [], {}


LIMPA = [('n2', 1, .34), ('n4', 3, .34), ('n5', 2, .30), ('n7', 1, .34), ('n7', 2, .28), ('n7', 3, .5), ('r4', 2, .22), ('r3', 1, .40), ('l1', 1, .5), ('f2', 1, .5), ('f3', 0, .5), ('f5', 2, .32), ('f1', 1, .45), ('r5', 0, .5), ('f4', 0, .5)]  # palavras coladas num golpe: (fala, pedaco, quanto sobra do fundo)

def efeitos(M, P, F):
    f, amb = M.fx, M.ambiente
    mur, fes, pan = torcida(20., 'murmurio'), torcida(20., 'festa', 31), torcida(20., 'panico', 32)
    t = tt(24.); quarto = passa(ruido(24., 90), 120, 700) * .25; g = np.random.default_rng(3)
    for _ in range(26):  # passarinhos la fora
        a = g.uniform(0, 22.5); b = g.uniform(2600, 4600)
        for k in range(g.integers(2, 5)): x = osc(expo(.09, b, b * g.uniform(1.1, 1.5))) * np.sin(np.pi * tt(.09) / .09); i = int((a + k * .14) * SR); quarto[i:i + len(x)] += x * .10
    ar = passa(ruido(20., 91), 90, 480); ar /= np.abs(ar).max(); fg = fogo(12., 92); tn = tt(12.)
    grilo = lambda f0, r, s: osc(f0, 12.) * np.clip(np.sin(TAU * 31 * tn), 0, 1) * (np.sin(TAU * r * tn + s) > .15) * .10
    grilos = signal.sosfiltfilt(signal.butter(1, 60, 'low', fs=SR, output='sos'), np.ones_like(tn)) * (grilo(4350, 1.7, 0) + .6 * grilo(3890, 1.3, 2)); noite = grilos + passa(ruido(12., 93), 90, 420) * .22
    def voz_(d, f0, forma, s=5, sopro=.25):  # vozinha de desenho: bocejo, latido, susto
        x = signal.sawtooth(TAU * np.cumsum(curva(d, *[(a * d, q) for a, q in f0])) / SR) + ruido(d, s) * sopro; y = sum(passa(x, a * .82, a * 1.2) * v for a, v in forma); u = tt(d) / d; return norma(y * np.sin(np.pi * np.clip(u, 0, 1) ** .7) ** .8)
    bocejo = lambda d=.95, k=1.: voz_(d, ((0, 330 * k), (.35, 470 * k), (1, 210 * k)), ((620 * k, 1), (1150 * k, .6), (2700, .15)))
    late = lambda s=1: norma(voz_(.13, ((0, 520), (.3, 640), (1, 300)), ((700, 1), (1500, .8), (2600, .4)), s, .8))
    # cada virada rapida de camera assobia para o lado em que gira
    for a, d, l in V: f(vush(d * 1.9, 420, 3000, .5), a - d * .35, .40, .6 * l)
    # a noite em que ele nasceu: a lua desce para olhar
    z = {k: P[f'Z{k}'] for k in range(1, 20)}; gz = {k: B[f'Z{k}'][0] for k in (4, 5, 7, 9, 11, 13, 16, 18)}
    amb(noite, 0, z[6], [(0, .34), (z[2], .30), (z[2] + 1.2, .10), (z[4], .06)], .02, .1)
    f(vush(1.5, 1500, 260, .45), .02, .40, 0, .4); f(vushp(.8, 700, 2), .05, .26, -.7); f(vushp(.8, 900, 3), .16, .26, .7); f(brilho(1.4, 9, 1500, 10), .5, .08, 0, .6); f(sino(523, 2.6, 1.6), 1.0, .12, 0, .6)
    f(campo(1.75, 40, 1.7), z[2] - .05, .42, 0, .3); f(subida(1.5, 70, 420), z[2] + .05, .14); f(vush(1.5, 160, 900, .9), z[2] + .05, .34)
    for i in range(16): f(tique(2300 + i * 70), z[2] + .08 + 1.40 * (i / 16) ** 1.25, .10)
    for i in range(3): f(zap(.10, i + 3), z[2] + .75 + i * .24, .10, (-.6, .6, -.3)[i])
    f(bolha(170, .62, 2.6), z[3] + .04, .34, 0, .3); f(rangido(.5, 7), z[3] + .14, .10, .2); f(tique(1500), z[3] + .74, .16, -.2); f(tique(1500), z[3] + .84, .16, .2); f(brilho(.9, 15, 2100, 7), z[3] + .55, .07, 0, .6)
    # o hospital sai do chao
    a = gz[4]; f(chupa(.3), a - .30, .4); f(golpao(1.0, 41, .5), a, .72); f(grave(1.5, 90, 30, .5, 1.8), a, .55); f(entulho(1.2, 30, 42), a + .05, .42); f(campo(1.3, 46, 1.6), a, .40); f(rangido(.9, 12), a + .15, .26, -.3)
    for i in range(6): f(zap(.12, i + 20), a + .1 + i * .15, .12, np.sin(i * 2.4) * .8)
    a = gz[5]; f(pulso(1.5), a - .02, .80); f(golpao(1.0, 43, .7), a, .62); f(subida(1.4, 55, 330), a, .26); f(vush(1.5, 140, 800, .4), a, .42); f(entulho(1.4, 34, 44), a + .10, .34); f(campo(1.6, 58, 1.5), a, .36); amb(pan, a, z[6], .16, .05, .02)
    for i in range(5): f(junta((bip(740, .10), 0), (bip(560, .10), .12)), a + .25 + i * .25, .05, -.5)
    f(rangido(.8, 15), a + .35, .20, .4)
    # la dentro, calma: o monitor apita, as coisas boiam e ele boceja
    a = z[6]; bo = F('n3', 1); f(campo(1.8, 72, 1.1), a, .20, 0, .4); f(brilho(1.5, 21, 1700, 9), a + .05, .08, 0, .6); [f(bip(1180, .07), a + .10 + i * .55, .05, .5) for i in range(3)]; [f(bolha(420 + i * 90, .16), a + .2 + i * .31, .11, np.sin(i * 2) * .6) for i in range(5)]
    f(bocejo(.95, 1.35), bo - .16, .17, 0, .3); f(pulso(.7), bo + .02, .30); f(nham(4), bo + .74, .14)
    # ele fecha a boca: tudo cai
    a = gz[7]; f(queda(.36, 1300, 300), z[7] - .02, .26); f(vush(.36, 1600, 200, .8), z[7], .42); M.corta(a - .05, a); f(golpao(1.6, 45, 1.), a, 1.); f(explosao(1.6, 46), a, .42); f(grave(1.3, 110, 28), a, .7); f(entulho(1.2, 40, 47), a + .06, .5); f(caco(.6, 48), a + .04, .26, .4)
    for i, q in enumerate((.10, .19, .27, .36)): f(pof(.3, 50 + i), a + q, .34, (-.7, .6, .8, -.3)[i])
    for i in range(3): f(junta((bip(880, .08), 0), (bip(660, .08), .10)), a + .24 + i * .21, .07, -.6)
    f(vush(.5, 500, 3000, .6), a + .32, .26, .3)
    # seis anos: cereal, cachorro e o soluco
    a = z[8]; amb(quarto, a, z[10], .42, .1, .05); [f(sino(2500 + i * 330, .16, 26), a + .22 + i * .34, .10, -.2) for i in range(4)]; [f(nham(30 + i), a + .30 + i * .30, .16) for i in range(3)]; [f(pano(.10, 60 + i), a + .3 + i * .17, .07, .6) for i in range(5)]
    a = gz[9]; f(subida(.62, 240, 760), z[9] + .24, .10); f(rangido(.5, 33), z[9] + .30, .08); M.corta(a - .07, a, .1); f(junta((bolha(330, .10, 3.2), 0), (bolha(900, .07, .5) * .6, .10)), a, .80, 0, .3); f(estalo(), a, .34); f(pulso(1.2), a + .02, .72); f(golpao(.6, 34, .1), a + .01, .40); f(caco(.3, 9), a + .05, .12, -.3)
    a = z[10]; f(campo(1.2, 50, 1.8), a - .05, .46); f(subida(1.1, 90, 700), a, .22); f(vush(1.2, 220, 1900, .75), a, .50); f(rangido(.8, 35), a + .1, .26, .4); f(entulho(1.0, 22, 36), a + .15, .22); [f(late(i + 1), a + q, .24, .6) for i, q in enumerate((.12, .34, .78))]; [f(sino(1700 + i * 260, .3, 16), a + .1 + i * .13, .07, np.sin(i * 2.2) * .8) for i in range(7)]
    a = gz[11]; f(golpao(1.2, 51, .4), a, .84); f(caco(.7, 52), a + .03, .36, -.4); f(entulho(.8, 20, 53), a + .06, .26); f(bate('taiko'), a, .4); [f(pof(.3, 54 + i), a + q, .30, (.7, -.7, .3)[i]) for i, q in enumerate((.06, .14, .24))]; f(late(7), a + .30, .14, -.5)
    f(vush(.52, 500, 2100, .5), z[11] + .58, .30, 0, .2); f(tique(), z[11] + 1.06, .2); f(nham(5), z[11] + 1.22, .30); f(nham(6), z[11] + 1.44, .26)
    # o nome do elemento
    a = z[12]; f(campo(2.6, 44, 1.4), a, .22, 0, .4)
    for i, n_ in enumerate((69, 71, 74, 76, 78, 81, 83)): f(shing(.5, 1900 + i * 240, i), a + .16 + i * .045, .09, np.sin(i * .9) * .7); f(sino(hz(n_ + 12), .8, 6), a + .20 + i * .045, .08, np.sin(i * .9) * .7, .5)
    f(bolha(520, .20, 1.7), a + .62, .26, .3); a = gz[13]; f(chupa(a - z[13] + .06), z[13] - .02, .60); f(subida(a - z[13], 160, 1500), z[13], .16); [f(vushp(.3, 800 + i * 170, i), z[13] + .05 + i * .06, .22, np.sin(i * 2) * .8) for i in range(7)]; M.corta(a - .04, a, .1)
    f(golpao(1.2, 57, .2), a, .90); f(pulso(1.4), a, .74); f(aura(1.4, 58), a, .26); f(shing(1.2, 1700), a, .18, 0, .5); f(sino(294, 2.4, 1.6), a, .20, 0, .5)
    # a carta voa ate a Academia
    a = z[14]; f(vush(2.6, 260, 2200, .55), a, .50, 0, .2); [f(pano(.12, 70 + i), a + .1 + i * .15, .13, np.sin(i * 1.7) * .6) for i in range(16)]; f(brilho(1.8, 25, 1600, 14), a + .1, .09, .2, .5); amb(fes, a + .5, z[15], [(a + .5, .10), (a + 2.2, .34)], .2, .02); f(labareda(.7, 71), a + 1.1, .30, .6); f(zap(.3, 72), a + .85, .22, -.6); f(gelo(.6, 40, 73), a + 1.3, .20, .5); f(junta((sino(587, 2.0, 2), 0), (sino(440, 2.0, 2), .55)), a + .2, .16, -.2, .5)
    # todo mundo esperava um heroi
    a = z[15]; amb(fes, a, z[16] + .02, .42, .02, .03); amb(fg, a, z[16], .20); f(gelo(.5, 40, 74), a + .05, .24, .3); [f(zap(.16, 75 + i), a + .2 + i * .22, .12, -.5) for i in range(3)]
    a = gz[16]; f(golpao(1.2, 78, .3), a, .80); f(grave(1.6, 80, 34, .5, 1.6), a, .5); f(shing(1.6, 1500), a + .02, .26, 0, .6); amb(ar, a, z[17] + .3, .55, .05, .3); [f(pano(.32, 80 + i), a + .15 + i * .26, .24, .4) for i in range(5)]; amb(fes, a + .1, z[17] + .12, .16, .1, .08)
    a = z[17]; f(queda(.42, 620, 240), a + .10, .12); f(pano(.45, 86), a + .22, .30, .3); f(pof(.35, 87), a + .62, .42, .3); f(bocejo(.95), a + .42, .24, 0, .2); f(estalo(), a + 1.24, .10)
    a = gz[18]; f(vush(.34, 900, 300, .8), a - .34, .24); f(pof(.5, 88), a, .80, .1); f(pano(.35, 89), a + .02, .30, .1); f(grave(.35, 120, 50), a, .30); f(vush(.4, 300, 900), a + .36, .10)
    a = z[19]; amb(grilos, a, P['G1'] - .06, .60, .04, .05); f(avesso(labareda(.26, 90)), a + .14, .30, -.5); f(vush(.3, 3000, 900, .3), a + .34, .12, -.5); f(estalo(), a + .55, .10, .3)
    # corredor
    g1, g2, h1 = P['G1'], P['G2'], P['H1']; amb(mur, g1, P['H2'] + .3, [(g1, .26), (g2, .26), (g2 + .1, .10), (h1, .10), (h1 + .4, .22)]); f(sirene_aula(.5), g1, .16, .5)
    for i in range(16): f(passo_(16 + i % 5, 90 + i % 3 * 12), g1 + .05 + i * .115, .20, np.sin(i * 2.1) * .7)
    for i in range(3): f(tique(), g1 + .55 + i * .5, .30); f(bip(990, .06), g1 + .55 + i * .5, .07)
    f(ronco(.9, 70), g2 + 1.0, .10); f(tique(), g2 + .45, .22)
    f(vush(.3, 500, 2200), h1 + .08, .24, .3); f(shing(.8, 1900), h1 + .02, .16); hh, h1b = B['H1'][0], P['H1b']; f(garra(.2, 9), hh - .16, .3); f(golpao(.8, 31, .15), hh, .55); f(rangido(.8, 8), hh + .05, .24)
    f(chupa(.34), h1b - .04, .3); f(pulso(1.4), h1b + .30, .75); f(campo(1.5, 46, 1.4), h1b + .22, .55); [f(sino(1900 + i * 233, .3, 14), h1b + .42 + i * .07, .06, np.sin(i * 2) * .8) for i in range(7)]
    h2 = P['H2']; f(grave(.8, 130, 40), h2 + .05, .55); f(vush(1.3, 250, 2400, .8), h2, .5); f(queda(1.0, 900, 420), h2 + .25, .06)
    for i in range(9): f([pof, estalo, pano][i % 3](), h2 + .15 + i * .13, .24, np.sin(i * 1.7) * .8)
    h3 = P['H3']; f(vush(P['H5'] - h3 + .9, 260, 2600, .86), h3, .62); amb(ar, h3, P['H6'], [(h3, .25), (P['H5'], .75)], .1, .02)
    for i in range(11): f(vushp(.42, 700 + i * 90, i), h3 + .15 + i * (.44 - i * .012), .26 + i * .01, .7 if i % 2 else -.7)
    f(ronco(1.6), h3 + .3, .14); f(subida(.69, 200, 900), P['H5'], .22)
    h6 = P['H6']; f(golpao(1.2, 32, .7), B['H6'][0], .85); f(pulso(.8), h6 + .1, .4)
    for i in range(6): f([pof, estalo][i % 2](), h6 + .30 + i * .10, .30 - i * .02, np.sin(i * 2.3) * .7)
    f(tique(), h6 + 1.32, .25)
    # aula e espaco
    f(junta((sino(784, 1.4, 3), 0), (sino(659, 1.4, 3), .35)), P['I1'] + .05, .15, .3, .4); f(giz(1.0), P['I1'] + .5, .10, -.3); f(giz(2.0, 4), P['I2'] + .1, .26, -.1); f(clique(1800), P['I2'] + 2.15, .3)
    j1, k1 = P['J1'], P['K1']; f(vush(.6, 1800, 200, .3), j1, .35, 0, .5); f(campo(k1 - j1 + .3, 41, 1.12), j1, .27, 0, .3); f(brilho(1.0, 12, 1900, 12), j1 + .15, .10, 0, .6); f(avesso(vush(1.8, 300, 2600)), P['J2'] + .2, .20, 0, .4)
    f(campo(2.2, 60, 1.25), k1 + .85, .24); f(brilho(1.1, 14, 1500, 8), k1 + 1.0, .07, 0, .5)
    k2 = P['K2']; f(vush(.40, 400, 4200, .92), k2, .5); f(pulso(1.0), k2 + .30, .6); f(bolha(900, .16, .3), k2 + .36, .45); f(brilho(.7, 15, 2400, 9), k2 + .42, .10, 0, .5)
    for i in range(4): f(passo_(20 + i, 120), P['K3'] + .1 + i * .19, .18, -.5 + i * .15)
    f(pano(.2, 3), P['K3'] + .75, .22); f(sino(1319, .9), P['K3'] + 1.02, .22); f(sino(1760, 1.1), P['K3'] + 1.14, .22)
    f(ronco(1.6), P['K4'] + .15, .42, .2); f(ronco(1.4, 62), P['K4'] + 1.75, .34, .2); f(bolha(600, .2, .5), P['K4'] + .95, .14)
    # refeitorio
    l1, n1 = P['L1'], P['N1']; amb(mur, l1, n1, .24, .25, .03)
    for i in range(16): f(sino(2300 + (i * 397) % 1900, .25, 22), l1 + .1 + i * .43, .045, np.sin(i * 2.7) * .8)
    f(brilho(.7, 21, 1600, 7), P['L2'] + .1, .14, 0, .5); c = F('r1', 2); f(bate('taiko2'), c, .4); f(sino(1047, 1.2), c, .20, 0, .4)
    f(pulso(.8), P['M1'] + .55, .36, .4); f(campo(1.2, 60, 1.3), P['M1'] + .55, .3, .3)
    m2, m3 = P['M2'], P['M3']; f(bolha(300, .3, 2.4), m2 + .12, .36); f(vush(.8, 300, 1600), m2 + .15, .34)
    for i, (a, p) in enumerate(((.05, .8), (.40, -.8), (.78, .8), (1.15, -.7))): f(vushp(.5, 800 + i * 160, i), m3 + a, .42, p)
    f(bate('aro'), m3 + 1.74, .4); f(sino(1568, .7), m3 + 1.76, .16); amb(fg, n1 + .8, P['N3'], [(n1 + .8, 0), (n1 + 1.4, .30), (P['N2'] + 1.5, .22), (P['N2'] + 1.7, .75), (P['N3'], .55)])
    f(grave(1.6, 70, 38, .5, 1.5), n1 + .22, .6); f(passo_(16, 60), n1 + .25, .6); f(passo_(17, 60), n1 + .55, .6); f(tique(), n1 + 1.1, .2); n2, n3, n3b = B['N2'][0], P['N3'], B['N3b'][0]; f(labareda(.9, 8), B['N1'][0], .5); f(grave(.9, 100, 34), B['N1'][0], .5)
    f(chupa(.42), n2 - .42, .55); M.corta(n2 - .10, n2); f(golpao(1.5, 33, .6), n2, .80); f(labareda(1.3), n2 + .22, .60); amb(fg, n3, P['N5'], .34)
    f(shing(.8, 1500), n3 + .04, .26); f(avesso(labareda(.7, 12)), n3 - .02, .55); f(aura(.7, 60, 5, True), n3, .45); f(garra(.2), n3b - .17, .6); f(labareda(.7, 4), n3b, .8); f(golpao(.8, 34, .1), n3b, .6); f(estalo(), n3b + .02, .3)
    f(vush(.22, 700, 2800, .8), P['N4'], .4); f(estalo(), P['N4'] + .12, .3, .3); f(vush(.32, 500, 3000), P['N5'] - .22, .45, .3)
    # Coliseu
    n5 = P['N5']; amb(fes, n5, P['O1'], .12, .1, .1); amb(ar, n5, P['O1'], .3)
    for i in range(4): f(passo_(18 + i, 85), n5 + .1 + i * .42, .28)
    o1, o2, o3 = P['O1'], P['O2'], P['O3']; f(vush(1.0, 250, 1300, .5), o1 - .1, .3)
    f(pano(.4, 8), F('k1', 2) + .0, .34); f(estalo(), F('k1', 2) + .22, .24); f(ronco(1.5), o2 + .4, .18, -.2); kk, oh = B['O3b'][0], B['O3'][0]; M.corta(o3 - .02, oh, .05); f(shing(1.3, 2100), oh, .5, 0, .6); f(coracao(), oh - .02, .9); f(grave(.9, 110, 32), oh, .5)
    f(chupa(.5), kk - .5, .5); f(golpao(1.1, 35, .2), kk, .7); f(pulso(1.4), kk, .72); f(campo(1.9, 44, 1.6), kk, .5); f(aura(2.1, 66), kk, .32); f(sino(2093, 1.3), kk + .1, .16, 0, .5)
    U = P['U1']; plateia = [(o1, .62), (o2 + .4, .45), (o3 - .05, .42), (o3, .05), (kk, .05), (kk + .1, .22), (P['P1'] - .2, .30), (P['P1'], .40), (P['P5'], .34), (P['P6'], .16), (P['P7'], .22), (P['P8'] + .52, .3), (P['P8'] + .9, .85), (P['Q1'], .45), (P['Q3'], .4), (P['Q5'], .28), (P['Q6'], .10), (P['Q6'] + .6, .12), (P['Q7'] + .3, .85), (P['R1'] - .2, .8), (P['R1'] + .2, .28), (P['R2'], .22), (P['S1'], .15), (P['T2'], .1)]
    amb(fes, o1, P['T2'], plateia, .1, .1)
    # luta 1: gelo
    p1, p2, p3, p4, p5, p6, p7, p8 = (P[f'P{i}'] for i in range(1, 9)); f(vush(1.4, 1400, 3200, .5), p1, .22); f(gelo(1.4, 70), p1 + .1, .26, .2); ph = B['P1'][0]; f(cristal(1.3), ph, .7); f(golpao(.8, 36, .1), ph, .5); f(sino(2349, 1.4), ph + .18, .14, 0, .5)
    f(golpao(1.0, 37, .2), B['P2'][0], .7); f(gelo(1.1, 150, 5), p2 + .22, .6); f(vush(.9, 2800, 700, .25), p2 + .22, .36); f(caco(1.0, 6), p2 + .3, .3)
    for i in range(20): f(gelo(.05, 5, i), p3 + .06 + i * .045, .24, np.sin(i * 1.3) * .8); f(clique(1500 + i * 70), p3 + .06 + i * .045, .12)
    at = B['P3'][0]; f(vush(.55, 700, 3600, .55), at - .05, .7); f(golpao(.7, 38, .1), at, .4)
    for i in range(5): f(vushp(.45, 1500 + i * 230, i), p4 - .1 + i * .07, .34, .8 - i * .35)
    f(pulso(1.0), p4 + .3, .62, .2); f(campo(1.6, 42, .8), p4 + .3, .5); f(aura(1.0, 48), p4 + .3, .26)
    for i in range(18): f([caco(.5, i % 6), pancada(.5, .5, i % 4)][i % 2], p5 + .38 + i * .045, .34, np.sin(i * 2.2) * .8)
    p5h = B['P5'][0]; M.corta(p5h - .10, p5h); f(golpao(1.5, 39, .5), p5h, .95); f(cristal(1.0, 5), p5h + .02, .4); f(vush(.25, 900, 3500, .9), p6 - .05, .4, .4); f(sino(3520, 1.0, 5), p6 + .13, .16, .3); f(gelo(.2, 14, 8), p6 + .74, .4, .2); f(bolha(420, .25, .4), p6 + .8, .12); f(ronco(.8, 80), p6 + .9, .06)
    f(rangido(.7, 12), p7 + .15, .3); f(campo(1.4, 50, .8), p7 + .15, .42); f(queda(1.2, 700, 330), p7 + .45, .14, .2); f(varre(1.3, 2400, 1200, np.linspace(.3, 1, int(1.3 * SR))), p7 + .6, .30, .3)
    f(golpao(1.4, 42, .3), B['P8'][0], .95); f(pof(), p8 + .53, .8); f(gelo(.6, 40, 9), p8 + .6, .24)
    for i in range(5): f(sino(1400 + i % 2 * 260, .35, 9), p8 + 1.05 + i * .16, .07, np.sin(i * 3) * .5)
    pl = lambda q, n: [f(sino(hz(m), 1.1, 3.2), q + i * .09, .22, 0, .4) for i, m in enumerate((74, 78, 81, 86, 90)[:2 + n])]; pl(p8 + 1.1, 1)
    # luta 2: raio
    q1, q2, q3, q4, q5, q5b, q6, q7 = (P[k] for k in ('Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q5b', 'Q6', 'Q7')); f(trovao(1.8), B['Q1'][0], .95); f(golpao(1.4, 40, .5), B['Q1'][0], .8); zz = zap(1.6, 5) * .5; amb(zz, q1 + .5, q3, .22); amb(zz, q4, q5, .28)
    for i in range(11): f(zap(.16, i), q2 + .02 + i * .15, .34, .85 * (-1) ** i); f(vushp(.22, 2200, i), q2 + .02 + i * .15, .36, .85 * (-1) ** i)
    for i, a in enumerate(B['Q3']): f(zap(.42, 20 + i), a, .8); f(golpao(.9 + i * .15, 41 + i, .1), a, .75); f(sino(330 * 1.2 ** i, .5, 8), a, .12)
    f(bolha(300, .35, .5), q3 + 1.75, .2); f(passa(ruido(.6, 3), 1500, 6000) * np.linspace(.4, 0, int(.6 * SR)), q3 + 1.6, .18)
    for i in range(15): f(passo_(30 + i % 4, 110), q4 + .04 + i * .145, .42, -.6 + i * .08)
    for i in range(3): f(vushp(.4, 1500, i), q4 + .2 + i * .62, .4, -.6 + i * .6)
    f(pulso(1.0), q5 + .28, .7, .3); f(campo(1.4, 58, 1.7), q5 + .28, .45); f(bolha(260, .5, 3.), q5 + .4, .24); zq = queda(.6, 240, 90)
    f(avesso(queda(1.6, 1100, 420)), q5b + .05, .09)
    for i in range(14): f(vushp(.16, 1300 + i % 2 * 500, i), q5b + .1 + i * .15, .20, .3 * (-1) ** i)
    f(tique(), q6 + .18, .3); f(rangido(.35, 5), q6 + .2, .14, -.2); qh = B['Q6'][0]; M.corta(qh - .14, qh); f(chupa(.3), qh - .3, .3); f(estalo(.1, 9), qh, 1.0); f(golpao(1.2, 44, .1), qh, .9); f(vush(.8, 3000, 500, .1), q6 + .64, .6, .3)
    f(queda(1.0, 1900, 700), q7 - .02, .15, .5, .4); f(sino(3136, 1.4, 3), q7 + .86, .28, .2, .6); f(brilho(.5, 31, 2600, 6), q7 + .88, .10, .2, .6); pl(q7 + 1.02, 2)
    # final: fogo
    r1, r1b, r2, r3 = P['R1'], P['R1b'], P['R2'], P['R3']; rh = B['R1'][0]; [f(passo_(20 + i, 62), r1 + .04 + i * .26, .5) for i in range(2)]; f(shing(.6, 1300), r1 + .10, .18); f(chupa(.4), rh - .4, .5); M.corta(rh - .12, rh); f(golpao(1.8, 45, .6), rh, 1.); f(labareda(1.3, 5), rh + .01, .9); s1, t1, t2, u2 = P['S1'], P['T1'], P['T2'], P['U2']
    amb(fg, r1, U, [(r1, .08), (rh - .02, .08), (rh + .03, .6), (r1b, .22), (r1b + 1.2, .22), (r1b + 1.5, .55), (r2, .5), (r3, .6), (s1, .62), (P['S3'], .42), (t1, .62), (t2, .55), (t2 + 2.4, .85), (U, .8)], .05, .03)
    f(bolha(420, .18, 1.8), r1b + .15, .3); f(brilho(.6, 33, 1500, 6), r1b + .2, .10, 0, .5); f(labareda(.8, 6), r1b + 1.22, .7)
    f(vush(1.8, 200, 1700, .9), r2, .6); [f(vushp(.6, 500 + i * 120, i), r2 + .1 + i * .28, .4, .8 * (-1) ** i) for i in range(6)]
    f(golpao(1.6, 46, .1), B['R3'][0], .7); f(labareda(1.9, 7), r3, .8); sol = passa(np.tanh(2 * (osc(43, 12.) + .6 * osc(57.5, 12.) * (1 + .4 * osc(3.1, 12.)) + passa(ruido(12., 95), 40, 240) * 2.5)), None, 900); sol /= np.abs(sol).max(); amb(sol, r3, U, [(r3, 0), (r3 + .8, .30), (t1, .34), (t2, .30), (U - .3, .62)], .1, .02)
    f(golpao(.9, 47, .1), B['S1'][0], .5); f(aura(1.4, 58), s1 + .2, .26); f(campo(1.6, 50, 1.3), s1 + .15, .5); [f(pulso(.7), s1 + .3 + i * .33, .42) for i in range(4)]; [f(vushp(.5, 900, i), P['S2'] + .1 + i * .5, .32, -.6 + i * .4) for i in range(4)]; f(tique(), P['S2'] + .55, .3); f(bolha(500, .4, .3), P['S2'] + .75, .22)
    f(rangido(.9, 13), P['S3'] + .1, .26); f(campo(1.1, 72, 1.2), P['S3'], .3); f(bolha(700, .3, .35), P['S3'] + 1.15, .28)
    f(queda(1.2, 520, 170), t1 + .02, .22); f(vush(1.1, 900, 180, .8), t1, .6); amb(pan, t1 + .3, U + .0, [(t1 + .3, 0), (t2, .5), (U - .1, .95), (U, .9)], .1, .02)
    # ele fica de pe
    amb(passa(sol, None, 160), U, u2 + .1, .35, .1, .05); amb(passa(pan.copy(), None, 380), U, u2, .4, .02, .05); [f(coracao(), U + a, .75) for a in (.12, .85, 1.55)]; f(pof(.3), U + .55, .12, -.4)
    h = B['U2'][0]; M.corta(h - .30, h, .04); f(chupa(.45), h - .45, .6); f(explosao(3.), h, .95); f(golpao(2.2, 48, .8), h, 1.); f(aura(2.0, 52), h + .1, .34); f(pulso(1.5), h, .6); amb(sol, u2 + .1, P['V2'], [(u2 + .1, .1), (u2 + 1, .30), (P['V1'], .34), (P['V2'], .3)]); amb(fg, u2 + .1, P['V2'], .3)
    v0, v1, v2, v3, v4 = P['V0'], P['V1'], P['V2'], P['V3'], P['V4']; f(shing(1.0, 1700), v0 + .03, .34, 0, .5); f(coracao(), v0 + .04, .7); f(chupa(.6, 60, 300), v0 + .10, .5); f(campo(.9, 38, 1.8), v0 + .15, .55); f(pulso(1.2), v1 + .12, .6, .2); f(campo(1.6, 40, 1.6), v1 + .1, .6); f(brilho(1.0, 35, 2300, 9), v1 + .2, .07, .2, .5)
    f(campo(4.0, 34, 1.9), v2, .85); f(vush(4.1, 180, 3400, .93), v2 + .02, .75); f(labareda(1.6, 8), v2 + .5, .6); amb(ar, v2, v3 + .42, [(v2, .3), (v3, 1.0), (v3 + .42, 1.0)], .1, .01); [f(vushp(.8 - i * .06, 420 + i * 130, i), v2 + .3 + i * (.62 - i * .035), .55, .8 * (-1) ** i) for i in range(7)]; f(subida(1.9, 70, 1300), v3 + .42 - 1.9, .42)
    y = B['V3'][0]; M.corta(y - .10, y, .05); f(golpao(1.3, 49, .1), y, .7); f(estalo(.12, 3), y, .7); f(bolha(1400, .14, .18), y - .02, .6); f(grave(1.8, 90, 26, .5, 2.2), y + .02, .9); f(sino(1175, 2.2, 1.6), y + .05, .22, .3, .7); amb(fes, v4 + .8, P['W1'], [(v4 + .8, 0), (v4 + 1.4, .75), (P['W1'], .5)], .1, .1); f(labareda(.5, 4), y + .1, .14, .3)
    f(brilho(1.0, 36, 2000, 8), v4 + .3, .08, .3, .6); f(sino(2637, .8), v4 + 1.2, .10, .3, .5); amb(passa(fg, 300), v4, P['W1'], .09)
    # a travesseirada
    w1, w2, w3, w4, x1, x2 = (P[k] for k in ('W1', 'W2', 'W3', 'W4', 'X1', 'X2')); amb(fes, w1, x1, [(w1, .42), (w2, .3), (w3, .08), (x1, .05)]); amb(fg, w1, w2, [(w1, .3), (w2, .7)])
    for i in range(7): f(passo_(22 + i % 4, 72), w1 + .05 + i * .217, .4 + i * .04)
    f(vush(.36, 240, 3600, .96), w2 - .34, .8); f(labareda(.5, 9), w2 - .30, .6); f(golpao(1.4, 50, 0), w2 - .03, .9); M.corta(w2 - .02, w2 + .12, .05); f(vush(.4, 300, 1500), w2 + .06, .28)
    f(vush(.5, 300, 1500), w2 + .35, .3, -.3); f(pof(.3, 8), w2 + .86, .55, -.2); f(estalo(), w2 + .87, .2, -.2); f(vushp(.9, 600, 3), w3 + .05, .22); f(tique(), w3 + .12, .34); f(sino(1319, .9), w3 + .14, .10)
    f(campo(1.7, 36, 1.7), w4 + .05, .85); f(subida(1.6, 60, 800), w4 + .05, .5); [f(tique(1400 + i * 90), w4 + .15 + i * .05, .16) for i in range(19)]; f(bate('taiko'), w4 + 1.08, .8)
    f(vush(.98, 160, 2600, .96), x1, .55); f(labareda(.9, 3), x1 + .1, .32, .6); [f(passo_(24, 70), x1 + a, .5, .5) for a in (.1, .32, .54, .75)]; z = B['X1'][0]; M.corta(z - .14, z, .03); f(chupa(.5), z - .5, .5)
    f(explosao(3.4, 9), z, 1.0); f(golpao(2.6, 51, 1.), z, 1.); f(pof(.5, 5), z, .9); f(estalo(.12, 6), z, .5); [f(estalo(.09, i), z + .35 + i * .11, .22, np.sin(i * 2) * .8) for i in range(8)]
    amb(fes, x2 + .2, P['Y4'], [(x2 + .2, .1), (x2 + .9, 1.0), (P['Y1'] + .3, .9), (P['Y1'] + 1.6, .6), (P['Y2'], .3), (P['Y3'], .16), (P['Y4'], .05)], .1, .3); pl(x2 + 1.1, 3); [f(sino(1500 + i % 2 * 240, .35, 9), x2 + .5 + i * .16, .06, .2) for i in range(4)]
    # depois da luta
    e1, e2, e3, e4, e5, e6 = (P[f'Y{i}'] for i in range(1, 7)); f(pano(.25), e1 + .15, .25); f(brilho(.9, 40, 1700, 9), e1 + .25, .11, 0, .5); [f(estalo(.1, i), e1 + .02 + i * .13, .26, .8 * (-1) ** i) for i in range(4)]
    f(vushp(.8, 700, 2), e2 + .1, .34, -.6); f(vush(.5, 400, 1300), e2 + .5, .2); f(bolha(420, .2, 2.), e2 + .95, .3); f(brilho(.6, 41, 1500, 6), e2 + 1.05, .10, 0, .5)
    f(vushp(.4, 1200, 2), e3 + .02, .3); f(bolha(600, .5, .3), e3 + .5, .3); [f(nham(20 + i), e3 + .62 + i * .24, .20, -.4) for i in range(4)]; f(rangido(.35, 14), e3 + .75, .12)
    f(pof(.6, 7), e4 + .42, .5); f(pano(.6, 9), e4 + .1, .22); amb(quarto, e4, P['Y6'] + 1.45, .30, .5, .3); f(ronco(1.6), e4 + 1.0, .24)
    for i in range(8): f(bolha(hz(74 + (0, 2, 4, 7, 9, 12, 14, 16)[i]) / 1.4, .11, 1.9), F('e4', 1) + i * .085, .30, np.cos(i / 8 * TAU) * .5)
    f(clique(2600), e5 + 2.2, .2); f(ronco(1.4), e6 + .1, .20); q = e6 + 1.45; f(pulso(1.6), q, .8, .2); f(campo(1.5, 38, 1.5), q - .1, .8, 0, .4); f(labareda(.8, 11), q, .4, .2); f(sino(1175, 1.6, 1.4), q + .02, .24, .2, .7); f(grave(1.4, 70, 30, .5, 1.6), q + .05, .8)


def musica(M, P, F):
    """tema do Teo: D A | G F# E | D E F# | A (caixinha quando ele dorme, metais quando ele acorda)"""
    def n(inst, m, t, d=.4, v=.2, pan=0., eco=.35): M.poe('musica', nota(inst, m, round(d, 2)), t, v, pan, eco)
    def b(q, t, v=.3, pan=0., eco=.2, s=0): M.poe('musica', bate(q, s), t, v, pan, eco)
    def ac(inst, ns, t, d, v, eco=.4): [n(inst, m, t, d, v, (i - 1) * .18, eco) for i, m in enumerate(ns)]
    D, G, Bm, A, Em = (62, 66, 69), (62, 67, 71), (62, 66, 71), (61, 64, 69), (64, 67, 71); BX = {id(D): 38, id(G): 43, id(Bm): 47, id(A): 45, id(Em): 40}
    TEMA = ((0, 74, 1.5), (1.5, 81, 2.), (4, 79, 1.), (5, 78, 1.), (6, 76, 1.8), (8, 74, 1.), (9, 76, 1.), (10, 78, 1.8), (12, 81, 3.))
    def tema(inst, t, q, v, oit=0, ate=99, menor=False, eco=.4): [n(inst, (m - 1 if menor and m == 78 else m) + oit, t + a * q, dd * q, v, 0, eco) for a, m, dd in TEMA if a < ate]
    def leve(t0, t1, comp, acs, v=1., mar=True):
        """dia na escola: pizzicato saltitante, marimba e estalo de dedo"""
        q = (t1 - t0) / comp / 4
        for c in range(comp):
            H = acs[c % len(acs)]; t = t0 + c * 4 * q; w = BX[id(H)]
            n('pizz', w, t, .5, .34 * v); n('pizz', w + 7, t + 2 * q, .5, .28 * v); n('pizz', w + 12, t + 3.5 * q, .4, .16 * v)
            for k in (1, 3): ac('pizz', H, t + k * q, .3, .12 * v, .3); b('estala', t + k * q, .14 * v)
            for k in range(8): b('ganza', t + k * q / 2, (.07 if k % 2 else .035) * v, .3)
            if mar: [n('marimba', H[(0, 2, 1, 2, 0, 1)[k]] + 12, t + (0, .75, 1.5, 2, 2.75, 3.5)[k] * q, .3, .13 * v, -.25) for k in range(6)]
    # a noite: cancao de ninar enquanto a lua desce
    z = {k: P[f'Z{k}'] for k in range(1, 20)}; gz = {k: B[f'Z{k}'][0] for k in (4, 5, 7, 9, 11, 13, 16, 18)}; q = z[4] / 8.2; tema('caixinha', .05, q, .27, 0, 8, eco=.6); [ac('cordas', H, i * 4 * q, 4 * q, .06) for i, H in enumerate(((50, 57, 62, 66), (43, 55, 62, 67)))]; ac('coro', (50, 57, 62), z[2], z[4] - z[2] - .2, .06, .7)
    # o hospital sobe: assombro
    ac('tremulo', (38, 45, 50, 57), z[4], gz[5] - z[4], .15); [b('taiko', gz[4] + i * (gz[5] - gz[4]) / 5, .30 + i * .07) for i in range(5)]; a = gz[5]; b('taiko', a, .75); b('prato', a, .30); ac('metais', (38, 45, 50, 57, 62), a, 1.3, .15); ac('coro', (62, 66, 69, 74), a, 1.4, .16, .8); [n('metais', m, a + k, d, .16) for k, m, d in ((.10, 62, .28), (.42, 69, .28), (.74, 74, .70))]; [n('curto', 50 + (0, 7, 12, 16)[i % 4], a + i * .12, .12, .15) for i in range(11)]
    # la dentro so a caixinha
    [n('caixinha', m, z[6] + .12 + i * .30, .5, .17, np.sin(i) * .4, .7) for i, m in enumerate((86, 81, 78, 81, 85))]; ac('cordas', (62, 66, 69), z[6], 1.6, .045)
    a = gz[7]; b('taiko', a, .85); b('prato', a, .24); ac('metais', (26, 38, 45), a, .5, .20); n('caixinha', 74, a + .62, .5, .14, .2, .7)
    # seis anos
    leve(z[8], gz[9], 1, (G,), .95); a = z[10]; r = gz[11] - a; ac('tremulo', (50, 57, 62, 68), a, r, .15); [n('marimba', 62 + i, a + r * i / 14, .2, .17, np.sin(i) * .5) for i in range(14)]; [b('taiko2', a + r * (i / 9) ** .85, .20 + i * .035) for i in range(9)]; a = gz[11]; b('taiko', a, .75); b('prato', a, .24); ac('metais', (38, 45, 50), a, .4, .18); n('pizz', 50, z[11] + 1.10, .5, .34); n('pizz', 57, z[11] + 1.34, .5, .30)
    # o nome
    a, c = z[12], gz[13]; ac('coro', (50, 57, 64), a, c - a - .1, .13, .7); ac('tremulo', (45, 52, 57), z[13], c - z[13], .14); [n('caixinha', (74, 81, 86, 88, 93, 90)[i % 6], a + .16 + i * .17, .4, .09, np.sin(i * 1.9) * .6, .8) for i in range(9)]; b('taiko', c, .80); b('prato', c, .30); ac('metais', (38, 45, 50, 53, 62), c, 1.1, .16); ac('coro', (62, 65, 69, 74), c, 1.2, .14, .8)
    # a carta e a Academia
    leve(z[14], z[15], 2, (G, A), .9); q = (z[15] - z[14]) / 8; tema('metais', z[14], q, .13, -12, 8); tema('cordas', z[14], q, .09, 0, 8); b('prato', z[14], .16)
    a, c = z[15], gz[16]; [b('caixa', a + (c - a) * (i / 16) ** .9, .08 + .012 * i, .2) for i in range(16)]; ac('tremulo', (45, 57, 61, 64), a, c - a, .14); [n('metais', m, a + (c - a) * k, .2, .13) for k, m in ((.45, 57), (.7, 61), (.85, 64))]
    # o heroi... e o travesseiro
    a = gz[16]; b('taiko', a, .85); b('prato', a, .34); ac('metais', (38, 45, 50, 57), a, 1.2, .16); ac('coro', (62, 66, 69, 74), a, 1.25, .17, .8); [n('metais', m, a + k, d, .20) for k, m, d in ((.0, 62, .28), (.32, 69, .16), (.50, 69, .16), (.68, 74, .55))]; [b('taiko2', a + .32 + i * .18, .30) for i in range(6)]
    a = z[17]; [n('metais', m, a + .14 + i * .19, .16 if i < 3 else .55, .13) for i, m in enumerate((61, 60, 59, 50))]; n('pizz', 45, a + 1.02, .5, .30); n('pizz', 38, gz[18], .5, .40); n('caixinha', 86, z[19] + .50, .5, .12, .2, .7)
    # corredor
    leve(P['G1'], P['G2'], 1, (Bm,), .9, False); [n('marimba', 78 + (i % 2) * 5, P['G1'] + i * .12, .2, .09) for i in range(15)]; n('pizz', 47, P['G2'] + .1, .5, .3); n('pizz', 42, P['G2'] + .55, .5, .3); n('caixinha', 81, P['G2'] + 1.0, .5, .12); ac('tremulo', (59, 66, 71), P['H1'], 1.7, .07)
    a, z = P['H2'], P['H6'] + .18; q = (z - a) / 16
    for c, w in enumerate((47, 43, 40, 45)):
        t = a + c * 4 * q
        for k in range(8): n('curto', w + 12 + (0, 7, 12, 7, 10, 12, 7, 12)[k], t + k * q / 2, .2, .20); n('curto', w + 24 + (0, 3, 7, 3, 5, 7, 3, 7)[k], t + k * q / 2, .2, .11)
        for k in (0, 1.5, 2, 3): b('taiko2' if k % 1 else 'taiko', t + k * q, .34)
        for k in range(8): b('chimbal', t + k * q / 2, .10, .3)
        b('caixa', t + q, .22); b('caixa', t + 3 * q, .22); n('metais', w + 24, t, 3.4 * q, .09); n('metais', w + 31, t, 3.4 * q, .08)
    b('prato', z, .22); n('pizz', 50, z + 1.0, .5, .32); n('pizz', 57, z + 1.2, .5, .28); n('caixinha', 86, z + 1.4, .6, .16)
    # aula, espaco, sumico
    leve(P['I1'], P['J1'], 2, (Em, A), .62); a, z = P['J1'], P['K2']; ac('coro', (50, 57, 64), a, 2.5, .16, .7); ac('coro', (48, 55, 62, 67), a + 2.4, z - a - 2.4, .15, .7); n('baixo', 38, a, 2.4, .3); n('baixo', 36, a + 2.4, 2.4, .3); [n('caixinha', (74, 81, 86, 88, 93, 90)[i % 6], a + .1 + i * .36, .5, .10, np.sin(i * 1.9) * .6, .9) for i in range(13)]
    leve(P['K3'], P['K4'], 1, (D,), .7); leve(P['K4'], P['L1'], 1, (G,), .6, False); n('pizz', 50, F('a4', 1) + .1, .5, .3)
    # almoco: orbita em caixinha
    a, z = P['L1'], P['M3']; leve(a, z, 3, (D, Em, A), .95); q = (P['N1'] - z) / 6; [n('pizz', 38 + (0, 7, 7)[i % 3], z + i * q, .3, .28) for i in range(6)]; [n('caixinha', (74, 78, 81, 86, 81, 78, 76, 79, 83, 88)[i], z + i * q / 2, .4, .16, np.sin(i) * .7) for i in range(10)]
    # o dono do pudim
    a, z = P['N1'], P['N5']; ac('tremulo', (38, 45, 50), a + .2, 2.0, .16); ac('tremulo', (38, 46, 50, 53), P['N2'], B['N2'][0] - P['N2'], .15); t = B['N2'][0]; ac('metais', (38, 45, 50, 53), t, 1.0, .20); b('taiko', t, .6); b('prato', t, .2); ac('tremulo', (37, 45, 49, 52), P['N3'], 1.3, .17); [n('pizz', 50 + i % 2, P['N3'] + i * .16, .2, .2) for i in range(8)]; ac('metais', (38, 50, 57), P['N4'], .5, .2); b('taiko', P['N4'], .6)
    r = P['O1'] - z; [b('caixa', z + r * (i / 20) ** .85, .06 + .011 * i, .2) for i in range(20)]; [b('taiko', z + r * i / 4, .3 + i * .08) for i in range(4)]; ac('tremulo', (45, 52, 57, 61), z, r, .14); [n('metais', m, z + r * k, .3, .16) for k, m in ((.5, 57), (.75, 61))]
    def guerra(t0, t1, comp, acs, v=1., eletrico=False, coro=True, met=True):
        """batalha: tambores, cordas em semicolcheia, metais e coro"""
        q = (t1 - t0) / comp / 4
        for c in range(comp):
            H = acs[c % len(acs)]; w = H[0]; t = t0 + c * 4 * q
            for k in ((0, .75, 1.5, 2.5, 3, 3.5) if c % 2 else (0, .75, 1.5, 2, 3)): b('taiko' if k in (0, 1.5, 3) else 'taiko2', t + k * q, (.50 if k == 0 else .36) * v, -.1, .3, int(k * 2) % 3)
            for k in range(16): n('curto', w + 12 + (0, 0, 7, 0, 12, 0, 7, 10)[k % 8], t + k * q / 4, .16, (.20 if k % 4 == 0 else .13) * v, -.3); b('chimbal', t + k * q / 4, (.09 if k % 2 == 0 else .045) * v, .35)
            if eletrico: [n('serra', w + (0, 0, 12, 0, 0, 12, 0, 10)[k], t + k * q / 2, q / 2, .22 * v) for k in range(8)]; b('bumbo', t, .4 * v); b('bumbo', t + 2 * q, .4 * v); b('caixa', t + q, .30 * v); b('caixa', t + 3 * q, .30 * v)
            else: n('baixo', w, t, 3.6 * q, .32 * v)
            if met: ac('metais', [x + 12 for x in H[:3]], t, 1.6 * q, .11 * v); ac('metais', [x + 12 for x in H[:3]], t + 2.5 * q, 1.0 * q, .09 * v)
            if coro: ac('coro', [x + 24 for x in H[:3]], t, 3.8 * q, .11 * v, .6)
    Dm, Bb, F_, C, Gm, A7 = (38, 41, 45), (34, 38, 41), (41, 45, 48), (36, 40, 43), (43, 46, 50), (33, 37, 40)
    def batida(t, H=Dm, v=1., d=1.4): b('taiko', t, .8 * v); b('prato', t, .34 * v); ac('metais', [H[0]] + [x + 12 for x in H] + [H[0] + 24], t, d, .15 * v); ac('coro', [x + 24 for x in H], t, d, .12 * v, .7)
    # apresentacao do Coliseu
    a, z = P['O1'], P['O3']; q = (z - a) / 8; batida(a); guerra(a, z, 2, (Dm, Bb), .85); [n('metais', m, a + k * q, dd * q, .20) for k, m, dd in ((0, 62, 1.4), (1.5, 69, .5), (2, 74, 1.8), (4, 72, 1), (5, 70, 1), (6, 69, 1.6))]
    t = F('k2', 1); ac('tremulo', (38, 50, 57, 62), t, P['P1'] - t, .17); [b('taiko', t + (P['P1'] - t) * k, .3 + k * .4) for k in (0, .33, .6, .78, .9)]; ac('metais', (50, 57, 64), t + 1.0, 1.1, .12)
    # luta 1
    a = P['P1']; z = P['P8'] + .52; q = (z - a) / 24; guerra(a, a + 16 * q, 4, (Dm, Bb, Gm, A7), .82); [n('caixinha', (86, 89, 93, 98, 93, 89)[i % 6], a + i * q / 2, .4, .07, np.sin(i * 2) * .7, .8) for i in range(16)]
    ac('tremulo', (45, 57, 64), a + 16 * q, 4 * q, .10); [b('aro', a + (16 + i) * q, .14) for i in range(4)]; ac('tremulo', (43, 55, 58, 62), a + 20 * q, 4 * q, .17); [b('taiko2', a + (20 + i * .5) * q, .2 + i * .04) for i in range(8)]; batida(z, (38, 42, 45)); [n('metais', m, z + .55 + i * .14, .25 if i < 3 else .8, .15) for i, m in enumerate((62, 66, 69, 74))]
    # luta 2
    a, z = P['Q1'] + .2, P['Q5'] + .28; guerra(a, z, 5, (Dm, Dm, F_, C, Bb), .78, True, False); a, z = z, P['Q6'] + .62; q = (z - a) / 8; ac('coro', (62, 66, 69), a, z - a - .8, .13, .7); [n('caixinha', (74, 78, 81, 86, 90, 86, 81, 78)[i % 8], a + i * q / 2, .4, .12, np.sin(i) * .5, .7) for i in range(12)]; n('baixo', 38, a, 2.4, .25)
    batida(z, (38, 42, 45), .9); [n('metais', m, z + 1.35 + i * .10, .18 if i < 4 else .5, .14) for i, m in enumerate((62, 66, 69, 74, 78))]
    # final
    a, z = P['R1'], P['R1b']; batida(B['R1'][0], Dm, .95); ac('tremulo', (38, 45, 50, 53), a, z - a, .15); [n('caixinha', m, z + .1 + i * .22, .4, .20, 0, .6) for i, m in enumerate((74, 81, 79, 78, 76))]; n('pizz', 50, z + .1, .4, .24); t = z + 1.22; ac('metais', (38, 50, 53, 56), t, .9, .18); b('taiko', t, .6)
    a, z = P['R2'], P['T1']; ac('tremulo', (38, 45, 50), a - .1, P['R3'] - a, .13); guerra(a, z, 4, (Dm, Bb, C, Dm), .95); batida(P['R3'], Bb, .8); [n('metais', m, a + k * (z - a) / 16, dd * (z - a) / 16, .17) for k, m, dd in ((4, 62, 1.5), (5.5, 65, .5), (6, 70, 2), (8, 67, 1), (9, 72, 1), (10, 76, 2), (12, 74, 3))]
    a, z = P['T1'], P['U1']; r = z - a; ac('tremulo', (37, 49, 55, 58), a, r / 2, .18); ac('tremulo', (38, 50, 56, 59, 62), a + r / 2, r / 2, .20); [b('taiko', a + r * (i / 13) ** .9, .3 + i * .035) for i in range(13)]; [n('metais', 49 + i, a + i * r / 6, r / 6, .13 + i * .015) for i in range(6)]; ac('coro', (62, 68, 71), a + r / 2, r / 2, .16, .6)
    n('cordas', 81, P['U1'] + .1, 1.7, .05); n('cordas', 86, P['U1'] + .5, 1.3, .035)
    # ele de pe: o tema vira hino
    a, z = B['U2'][0], B['V3'][0]; q = (z - a) / 16; batida(a, (38, 45, 50), 1.1, 2.4); guerra(a + 4 * q, z, 3, (Bb, C, Dm), 1.0); ac('coro', (62, 69, 74), a, 4 * q, .14, .7); tema('metais', a, q, .21, -12, 15, True); tema('cordas', a, q, .13, 0, 15, True); [b('taiko', a + (12 + i * .25) * q, .2 + i * .035) for i in range(16)]; ac('tremulo', (62, 69, 74, 77), a + 12 * q, 4 * q, .15)
    a = P['V4']; q = .30; tema('caixinha', a - .05, q, .24, 0, 7); ac('cordas', (50, 57, 62, 66), a - .3, 2.1, .06)
    # travesseirada
    a, z = P['W1'], P['W3']; guerra(a, z, 2, (Dm, Bb), .85); ac('tremulo', (74, 81), z, P['W4'] - z, .06); n('pizz', 50, z + .1, .5, .26); a, z = P['W4'], P['X1'] - .05; ac('tremulo', (38, 45, 51, 56, 62), a, z - a, .19); [b('taiko2', a + (z - a) * (i / 16) ** .8, .18 + i * .03) for i in range(16)]; [n('metais', 50 + i * 2, a + i * (z - a) / 6, (z - a) / 6, .10 + i * .02) for i in range(6)]
    n('cordas', 86, P['X1'], .8, .05); t = B['X1'][0]; batida(t, (38, 42, 45), 1.3, 2.); a = P['X2'] + .5; [n('metais', m, a + i * .16, .22 if i < 3 else .9, .20) for i, m in enumerate((62, 66, 69, 74))]; b('prato', a + .48, .25)
    # festa, pudim, sono
    a, z = P['Y1'], P['Y2']; leve(a, z, 1, (D,), 1.); tema('metais', a, (z - a) / 7, .15, -12, 7); tema('marimba', a, (z - a) / 7, .16, 0, 7); a, z = P['Y2'], P['Y3']; leve(a, z, 1, (G,), .8); a = P['Y3']; [n('pizz', m, a + .1 + i * .17, .4, .30) for i, m in enumerate((62, 61, 60, 59))]; n('pizz', 38, a + .85, .5, .4); n('marimba', 50, a + .85, .4, .2); n('caixinha', 86, a + 1.35, .4, .10)
    a, z = P['Y4'], P['Y6'] + 1.45; q = (z - a) / 14; tema('caixinha', a, q, .26, 0, 13, False, .6); [ac('cordas', H, a + i * 4 * q, 4 * q if i < 3 else 2 * q, .055) for i, H in enumerate(((50, 57, 62), (43, 55, 59), (47, 54, 62), (45, 52, 61)))]
    ac('coro', (38, 50, 57, 64), z, 1.0, .16, .8); n('metais', 38, z, 1.1, .16); b('taiko', z, .5); n('caixinha', 88, z + .5, .8, .14, 0, .9)
