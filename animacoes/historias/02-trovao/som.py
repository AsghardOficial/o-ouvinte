"""Trilha e efeitos da historia 02. A regra do trovao: o CLARAO quase nao faz barulho (so um estalinho eletrico),
vem um silencio, e o BUM grave chega atrasado. P['X1'] = inicio do plano; F('n2', 1) = inicio do pedaco de legenda;
B['X1'] = golpes do plano, V = chicotes de camera, FIM['X1'] = fim do plano (o mixar.py entrega)."""
from som import *  # noqa: F401,F403
B, V, FIM = {}, [], {}

LIMPA = [('n2', 1, .45), ('n6', 0, .6), ('x1', 0, .5), ('x3', 0, .42), ('x4', 0, .45), ('x6', 0, .45), ('x7', 0, .5), ('x8', 0, .45), ('x8', 1, .42), ('x9', 0, .42), ('e1', 0, .5)]


def clarao(f, t, v=.30, pan=0.):
    """luz do raio: seco, fininho e curto"""
    f(zap(.16, int(t * 7) % 90), t, v * .55, pan, .2); f(estalo(.05, 5), t, v * .5, pan); f(brilho(.7, int(t * 3) % 50, 3200, 7), t + .02, v * .22, pan, .7)


def bum(M, t, peso=1., cauda=2.6, s=0, cala=.12):
    """o som chegando: silencio curto, pancada grave, corpo de trovao rolando e a ressonancia"""
    f = M.fx
    if cala: M.corta(t - cala, t, .06)
    f(golpao(1.2 + peso * .8, 40 + s, .5), t, .95 * min(1, .5 + peso * .5)); f(grave(1.8 + peso, 95, 24, .5, 1.9), t, .85 * peso); f(explosao(cauda, 44 + s), t + .01, .55 * peso); f(pulso(1.5), t, .55 * peso)
    rol = passa(ruido(cauda + .8, 70 + s), 28, 260); u = tt(cauda + .8); rol = norma(rol * np.exp(-u * 1.5) * (1 + .55 * np.sin(TAU * 5.3 * u) * np.sin(TAU * 1.7 * u + s))); f(borda(rol, .04, .3), t + .05, .60 * peso, 0, .5)


def efeitos(M, P, F):
    f, amb = M.fx, M.ambiente
    mur, fes, pan = torcida(20., 'murmurio'), torcida(20., 'festa', 31), torcida(20., 'panico', 32)
    ar = passa(ruido(20., 91), 90, 480); ar /= np.abs(ar).max(); fg = fogo(12., 92); tn = tt(12.)
    grilo = lambda f0, r, s: osc(f0, 12.) * np.clip(np.sin(TAU * 31 * tn), 0, 1) * (np.sin(TAU * r * tn + s) > .15) * .10
    grilos = signal.sosfiltfilt(signal.butter(1, 60, 'low', fs=SR, output='sos'), np.ones_like(tn)) * (grilo(4350, 1.7, 0) + .6 * grilo(3890, 1.3, 2)); noite = grilos + passa(ruido(12., 93), 90, 420) * .22
    ronca = passa(ruido(16., 97), 26, 190); ronca = norma(ronca * (1 + .7 * np.sin(TAU * .43 * tt(16.)) * np.sin(TAU * .17 * tt(16.)))); abafa = lambda x, c=420: passa(x, None, c)

    def voz_(d, f0, forma, s=5, sopro=.25):
        x = signal.sawtooth(TAU * np.cumsum(curva(d, *[(a * d, q) for a, q in f0])) / SR) + ruido(d, s) * sopro; y = sum(passa(x, a * .82, a * 1.2) * v for a, v in forma); u = tt(d) / d; return norma(y * np.sin(np.pi * np.clip(u, 0, 1) ** .7) ** .8)
    late = lambda s=1: norma(voz_(.13, ((0, 520), (.3, 640), (1, 300)), ((700, 1), (1500, .8), (2600, .4)), s, .8))
    ha = lambda k=1., s=1: norma(voz_(.14, ((0, 260 * k), (.3, 300 * k), (1, 190 * k)), ((780 * k, 1), (1250 * k, .7), (2600, .3)), s, .5))
    risada = lambda n=5, k=1.: junta(*[(ha(k * (1 - i * .03), i + 2) * (1 - i * .10), i * .155) for i in range(n)])
    alarme = lambda k=1.: junta(*[(bip(q * k, .11), i * .15) for i, q in enumerate((880, 660, 880, 660, 880, 660))])
    chiado = lambda d=.5: norma(passa(ruido(d, 8), 2500, 9000) * np.exp(-tt(d) * 7))
    for a, d, l in V: f(vush(d * 1.9, 420, 3000, .5), a - d * .35, .38, .6 * l)

    # ---- nasce em silencio; so um clarao
    luz1 = F('n1', 1) + .52; bum1 = B['A4'][0]; a = P['A1']
    amb(noite, 0, luz1, [(0, .30), (luz1 - .4, .26), (luz1 - .05, .05)], .02, .05); f(bip(1180, .07), .25, .04, .5); f(bip(1180, .07), 1.10, .04, .5); f(pano(.5, 4), .50, .10); f(sino(523, 2.4, 1.6), .15, .10, 0, .6)
    M.corta(luz1 - .10, luz1 + .02, .05); clarao(f, luz1, .42); f(sino(2093, 2.6, 1.5), luz1 + .02, .09, 0, .8)
    # o som andando ate a cidade: relogio e pressao subindo
    p = (bum1 - luz1) / 3
    for i in range(3): f(tique(), luz1 + i * p + .02, .30); f(grave(.5, 70, 34, .5, 5), luz1 + i * p + .02, .18 + i * .09)
    f(campo(bum1 - luz1 - .2, 34, 1.9), luz1 + .15, .26); f(subida(bum1 - luz1 - .5, 40, 210), luz1 + .4, .14); bum(M, bum1, 1.0, 3.0, 1, .20)
    f(caco(.8, 5), bum1 + .10, .22, .5); f(entulho(1.2, 26, 41), bum1 + .10, .30)
    for i in range(6): f(alarme((1, 1.12, .9, 1.26, .8, 1.05)[i]), bum1 + .34 + i * .19, .055, (-.7, .6, -.2, .8, -.5, .2)[i])
    [f(late(i + 1), bum1 + q, .24, .6) for i, q in enumerate((.55, .75, 1.20, 1.42, 1.9))]; amb(pan, bum1 + .3, P['A5'] + 1.7, [(bum1 + .3, 0), (bum1 + .8, .20), (P['A5'], .20), (P['A5'] + .05, .07)], .1, .1)
    f(rangido(.6, 7), P['A5'] + .15, .10, .3); f(bolha(600, .2, .4), P['A5'] + .75, .16); f(estalo(), P['A5'] + 1.0, .10, -.4)
    # ---- o bolo
    b1, b2, b3, b4 = P['B1'], P['B2'], P['B3'], P['B4']; sopro = F('n3', 1) + 1.02; g3 = B['B3'][0]; amb(fes, b1, g3 - .10, [(b1, .16), (b2, .10), (b3, .04)], .1, .05); [f(sino(hz(m), .5, 7), b1 + .12 + i * .16, .07, np.sin(i) * .5) for i, m in enumerate((76, 76, 78, 76, 81, 80))]; [f(pof(.12, i), b1 + .1 + i * .21, .08, np.sin(i * 2) * .7) for i in range(5)]
    f(vush(.7, 900, 3000, .75), b2 + .02, .30); f(vush(.45, 2600, 500, .2), b3 + .02, .26); clarao(f, b3 + .18, .34)
    f(tique(), b3 + .45, .18); f(tique(), b3 + .68, .18); bum(M, g3, .95, 2.4, 5, .22); f(caco(.7, 8), g3 + .04, .30, .3); f(vush(1.1, 300, 3600, .35), g3 + .05, .50); [f(pof(.3, 30 + i), g3 + .35 + i * .17, .24, np.sin(i * 2.3) * .7) for i in range(5)]
    f(campo(2.4, 52, 1.05), b4, .20, 0, .5); f(brilho(1.8, 12, 1900, 12), b4 + .1, .08, 0, .8); f(sino(1568, 1.8, 2), b4 + .35, .10, .3, .7); f(bip(990, .06), b4 + .5, .05); f(bip(1320, .06), b4 + .62, .05)
    # ---- o nome
    b5, g6 = P['B5'], B['B6'][0]; amb(ronca, b5, g6 - .1, [(b5, .10), (g6 - .1, .40)], .2, .05); [f(shing(.5, 1900 + i * 230, i), b5 + .15 + i * .11, .08, np.sin(i * .9) * .7) for i in range(8)]; [f(zap(.14, i + 60), b5 + .7 + i * .19, .12, np.sin(i * 2.4) * .8) for i in range(5)]; f(chupa(.45), g6 - .46, .5)
    M.corta(g6 - .06, g6, .1); f(golpao(1.2, 57, .2), g6, .85); f(trovao(2.0, 9), g6 + .02, .62); f(shing(1.2, 1700), g6, .16, 0, .5); f(aura(1.3, 58), g6, .22)
    # ---- Escola de Poderes
    c1, c2, c3 = P['C1'], P['C2'], P['C3']; amb(abafa(ronca, 160), c1, c3, .30, .2, .2); amb(mur, c1, c3 + .4, [(c1, .16), (c2, .12), (c3, .16)], .1, .1); [f(passo_(16 + i % 5, 92), c1 + .10 + i * .40, .34, (-1) ** i * .15) for i in range(3)]; clarao(f, c2 + .05, .20); f(aura(1.6, 50), c2 + .1, .18); f(vush(1.4, 160, 900, .7), c2, .28)
    gc = B['C3'][0]; [f(clique(1500 + i * 90), c3 + .20 + i * .13, .16, np.sin(i * 1.7) * .6) for i in range(6)]; [f(pof(.10, 12 + i), c3 + .22 + i * .13, .12, np.sin(i * 1.7) * .6) for i in range(6)]; bum(M, gc, .62, 1.6, 9, .08); f(vush(.6, 700, 200, .2), gc + .08, .34, .7)
    # aula
    d1, d2, d3, d4 = P['D1'], P['D2'], P['D3'], P['D4']; amb(mur, d1, d3, .05, .1, .1); f(giz(1.0), d1 + .25, .12, -.3); f(giz(.9, 4), d2 + .10, .22, -.2); f(shing(.6, 2600), d2 + .62, .16, .3); f(sino(2349, .8, 4), d2 + .95, .10, .5); f(giz(1.3, 6), F('a1', 3) - .05, .20, 0)
    for i in range(6): f(passo_(16, 130), F('a1', 3) + .25 + i * .17, .14, -.4 + i * .10)
    luz3 = d3 + .34; clarao(f, luz3, .40); f(tique(), luz3 + .42, .16); f(tique(), luz3 + .80, .16); f(subida(1.0, 40, 170), luz3 + .1, .10); g = B['D3'][0]; bum(M, g, .80, 1.8, 12, .16); f(caco(.8, 14), g + .05, .38, -.3); f(entulho(.9, 22, 15), g + .06, .3); [f(pof(.3, 20 + i), g + .15 + i * .1, .26, np.sin(i * 2) * .7) for i in range(4)]
    f(rangido(.6, 9), d4 + .15, .16); f(tique(), d4 + .55, .18); f(bolha(500, .25, .5), d4 + .62, .14)
    # Zeca debocha
    e1, e2, e3 = (P[f'E{i}'] for i in range(1, 4)); amb(mur, e1, e3, .16, .1, .1); f(risada(7, 1.05), e1 + .15, .26, .1, .2); [f(zap(.10, 30 + i), e1 + .2 + i * .33, .08, .4) for i in range(6)]; f(abafa(grave(.3, 140, 70, .5, 10), 900), F('r1', 1) + .85, .20, .3); f(abafa(risada(3, 1.1), 2400), F('r1', 1) + 1.02, .10, .2)
    # sozinho no corredor, com a nuvenzinha chovendo nele
    pinga = passa(ruido(14., 95), 1800, 8500) * .5; g_ = np.random.default_rng(6)
    for q in g_.uniform(0, 13.6, 420): k = int(q * SR); c = clique(g_.uniform(1500, 3600), .03) * g_.uniform(.3, 1.); pinga[k:k + len(c)] += c * 1.6
    pinga = norma(pinga); chove = norma(passa(ruido(18., 96), 700, 7000) + .5 * passa(ruido(18., 98), 200, 900))
    F1 = P['F1']; amb(pinga, e3, F1, .16, .1, .1); [f(abafa(risada(5, k), 2600), e3 + q, .13, u, .5) for q, k, u in ((.05, 1.1, -.5), (.45, .92, .5), (1.05, 1.18, .1))]; [f(passo_(16 + i % 5, 92), e3 + .22 + i * .46, .26, (-1) ** i * .12) for i in range(5)]; clarao(f, e3 + 1.62, .10); f(bolha(300, .3, .6), e3 + 1.9, .10)

    # ---- o apagao: o raio de verdade cai la longe e a cidade vai morrendo ate a rua do hospital
    f1, f2, f3, f4, f5, f6, f7, f8, f9 = (P[f'F{i}'] for i in range(1, 10)); g1, g2, g3, g4, g5, g6, g7, g8, g9, g10 = (P[f'G{i}'] for i in range(1, 11)); raio0, corte = F('x1') - 2.62, F('x1') + 1.245
    amb(chove, f1, g1 + .3, [(f1, .34), (f2, .26), (f3 - .02, .26), (f3, .05), (f4 - .02, .05), (f4, .26), (f7, .24), (f8, .20), (g1, .08)], .15, .3); amb(ronca, f1, g1, [(f1, .34), (f2, .16), (f3, .07), (f4, .16), (f6, .14), (f7, .40), (f8, .50), (f9, .60)], .2, .3); amb(ar, f1, g1, [(f1, .30), (f3 - .02, .16), (f3, 0), (f4, .14), (f7, .34), (g1, .1)], .2, .3)
    M.corta(raio0 - .08, raio0, .1); clarao(f, raio0, .55); f(golpao(1.5, 60, .4), raio0 + .03, .62); f(trovao(2.4, 16), raio0 + .04, .62); f(caco(.6, 24), raio0 + .05, .20, .4)
    # cada bairro que apaga: um disjuntor caindo, cada vez mais perto
    for i in range(9): q = raio0 + .30 + i * .215; f(junta((clique(700 - i * 30, .03), 0), (grave(.45, 150, 40, .4, 8), .004)), q, .16 + i * .045, np.sin(i * 2.4) * (.8 - i * .06), .45); f(queda(.35, 520 - i * 30, 90), q, .05 + i * .006, np.sin(i * 2.4) * .6)
    # "o hospital inteiro..." zumbido da luz falhando, e CLACK
    zumbe = norma(np.tanh(2 * osc(120, 3.) * (1 + .5 * osc(60, 3.))) + .3 * osc(240, 3.)); amb(zumbe, f2, corte, [(f2, .07), (corte - .7, .07), (corte - .1, .16)], .1, .01); [f(estalo(.05, 40 + i), corte - .56 + q, .14) for i, q in enumerate((0, .13, .30, .42))]
    M.corta(corte - .01, corte + .30, .05); f(golpao(1.0, 62, .1), corte, .80); f(junta((clique(420, .05), 0), (clique(900, .03), .02), (grave(.8, 120, 30, .4, 4), 0)), corte, .75, 0, .5); f(queda(1.0, 420, 40), corte + .02, .30, 0, .4)
    # la dentro: o apito da bateria acelerando
    for i in range(7): f(bip(988, .08), f3 + .16 + i * .31, .13, .2, .3); f(tique(), f3 + .16 + i * .31, .12)
    chora = lambda s, k=1.: voz_(.55, ((0, 430 * k), (.25, 560 * k), (.7, 520 * k), (1, 380 * k)), ((900, 1), (1500, .7), (3100, .5)), s, .3); [f(chora(3 + i, 1 + i * .03), f3 + .56 + i * .62, .15, 0, .35) for i in range(3)]; f(pano(.3, 8), f3 + .20, .14, -.3); f(coracao(), f3 + .35, .26); f(coracao(), f3 + 1.35, .30)
    # o Zeca: um poste, um segundo
    [f(zap(.12, 20 + i), f4 + .12 + i * .10, .16 + i * .02, .1) for i in range(4)]; f(zap(.75, 26), f4 + .32, .34, .1); amb(zumbe, f4 + .55, f4 + 1.12, [(f4 + .55, .05), (f4 + 1.05, .22)], .03, .01); f(sino(880, .5, 6), f4 + .80, .08); f(estalo(.10, 6), f4 + 1.12, .46); f(caco(.35, 19), f4 + 1.13, .14); f(queda(.6, 500, 70), f4 + 1.13, .24); f(chiado(.6), f4 + 1.22, .18); f(bolha(420, .3, .45), f4 + 1.62, .18)
    amb(mur, f5, f6 + .2, [(f5, .14), (f6 - .1, .10), (f6 + .2, .03)], .1, .05); amb(pan, f5, f6, .05, .1, .1)
    # clarao roxo: todos reconhecem... e PLOC, PLOC, PLOC, abafador
    vis = f6 + .32; clarao(f, vis, .46); f(aura(1.4, 50), vis + .02, .30); f(junta(*[(ha(1.4 - i * .1, i + 3) * .5, i * .012) for i in range(4)]), vis + .10, .12)
    for i, a in enumerate((0, .13, .22, .34, .28, .44, .40, .55, .5, .62)): f(junta((pof(.12, 4 + i), 0), (clique(900 + i * 60, .03) * .6, .03)), vis + .62 + a, .34 if i == 0 else .20, np.sin(i * 2.2) * .7)
    # no telhado
    f(vush(1.0, 200, 1200, .4), f7, .30); f(trovao(1.8, 27), f7 + .62, .50); clarao(f, f7 + .62, .34); f(golpao(.9, 63, .1), f7 + .62, .42); amb(norma(zap(1.6, 5)) * .5, f7, f8, .09, .1, .05);
    for i in range(8): f(bip(988, .08), f7 + .10 + i * .31, .10 + i * .006, .2, .3)
    [f(zap(.2, 33 + i), f7 + 1.1 + i * .37, .14, np.sin(i * 2) * .8) for i in range(4)]; f(coracao(), f7 + 1.5, .30); f(coracao(), f7 + 2.1, .34); f(chupa(.5), F('x3') + .34 - .50, .5)
    # trinta trovoes: sete com ele em cima da tela, vinte e tres de longe
    sobe = F('x3') + .34; M.corta(sobe - .06, sobe, .1); f(golpao(1.5, 52, .3), sobe, .80); f(trovao(1.7, 31), sobe, .46); f(aura(1.8, 52), sobe, .26); f(campo(g1 - sobe, 40, 1.8), sobe, .34); D0 = F('x4') - .10 - f9; L = [(sobe + i / 4.6, .8, 0) for i in range(1, 7)] + [(f9 + .02 + i * (D0 - .5) / 23, 1., i) for i in range(23)]
    for i, (a, v, k) in enumerate(L): f(zap(.15, 40 + i), a, .40 * v, np.sin(i * 2.3) * .7); f(estalo(.05, i), a, .26 * v, np.sin(i * 2.3) * .7); f(passo_(30 + i % 4, 120), a + .02, .18, -np.sin(i * 2.3) * .4); f(grave(.35, 130, 45, .4, 9), a, .20 * v)
    # e a cidade ligando de volta: uma nota por trovao, subindo
    esc = (62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89); [f(sino(hz(esc[i // 2]), .5, 7), a + .03, .07 + i * .003, np.sin(i * 1.7) * .6, .4) for i, (a, v, k) in enumerate(L[6:])]; f(subida(D0 - .3, 50, 420), f9 + .2, .16)
    # ---- a luz chega antes: silencio de susto, a cidade acesa brilhando
    M.corta(g1 - .22, g1, .1); f(golpao(.9, 64, .0), g1, .38); f(brilho(1.9, 31, 1900, 26), g1, .22, 0, .8); f(shing(1.4, 1568), g1, .16, 0, .7); [f(sino(hz(m), 1.4, 3), g1 + .04 + i * .07, .12, np.sin(i * 2) * .6, .6) for i, m in enumerate((74, 78, 81, 86, 90))]; amb(zumbe, g1, g2, .03, .05, .1)
    f(junta((clique(700, .04), 0), (clique(1200, .03), .06)), g2 + .02, .30); f(sino(1318, .7, 5), g2 + .16, .18); f(sino(1760, .9, 4), g2 + .28, .18); amb(fes, g2 + .1, g3 + .1, [(g2 + .1, .10), (g3, .14)], .05, .1); f(ha(1.3, 4), g2 + .3, .10, -.3)
    [f(clique(2000 + (i * 397) % 500, .02), g3 + .18 + i * .045, .13) for i in range(23)]; f(sino(1319, .9), g3 + 1.30, .16); f(sino(1976, 1.0), g3 + 1.38, .16); amb(fes, g3, g4, .10, .1, .1); [f(zap(.10, 70 + i), g3 + .6 + i * .6, .06, .3) for i in range(4)]
    # ---- o som vem atras: a parede inteira de trovoes que ja cairam
    U = F('x9') + 1.77; c0 = F('x7') + .10; pc = (U - c0) / 3; muro = norma(passa(ruido(16., 99), 24, 130) * (1 + .5 * np.sin(TAU * 1.9 * tt(16.)))); amb(muro, g4, U, [(g4, .05), (g4 + 1.2, .34), (g5, .40), (g6 - .02, .46), (g6, .20), (g7 - .02, .28), (g7, .60), (g8, .75), (U - .05, 1.0)], .3, .01); f(campo(g5 - g4, 36, 1.8), g4, .40); [f(entulho(.7, 10, 81 + i), g4 + .9 + i * .5, .12, (-.7, .7, -.3)[i]) for i in range(3)]; f(subida(2.2, 34, 120), g4 + .1, .20)
    op = F('x7'); M.corta(op - .30, op + .05, .15); f(bolha(500, .25, .45), op + .45, .16); f(vushp(.3, 900, 4), op - .10, .20)
    for i in range(3): a = c0 + i * pc; f(tique(), a, .42); f(tique(1700), a + pc / 2, .16); f(grave(.7, 74, 30, .5, 4), a, .26 + i * .10); f(coracao(), a + .10, .26 + i * .09)
    # o abafador vai para o bebe
    clarao(f, g6 + .02, .28); f(rangido(1.2, 14), g6 + .3, .08, .5); [f(clique(900 + (i * 331) % 900, .02), g6 + .3 + i * .075, .05 + .003 * i, np.sin(i * 2) * .7) for i in range(30)]; f(pano(.2, 3), g6 + .24, .18, -.2); f(vushp(.35, 700, 5), g6 + .68, .14); f(junta((pof(.14, 4), 0), (clique(900, .03) * .6, .03)), g6 + 1.30, .55); f(sino(988, 1.8, 2), g6 + 1.36, .14, 0, .7); f(sino(1319, 1.8, 2), g6 + 1.50, .10, 0, .7)
    # do som, ninguem desvia
    f(vush(1.8, 90, 700, .8), g7, .44); f(campo(g8 - g7, 42, 1.8), g7, .36); [f(entulho(.8, 16, 90 + i), g7 + .5 + i * .6, .16 + i * .05, np.sin(i * 2.6) * .7) for i in range(4)]; [f(zap(.10, 90 + i), g7 + .2 + i * .33, .09, np.sin(i * 2) * .6) for i in range(7)]; [f(pof(.16, 40 + i), g7 + .8 + i * .2, .20) for i in range(2)]
    f(subida(U - g8, 34, 420), g8, .30); f(vush(U - g8, 90, 1100, .95), g8, .50); f(aura(U - g8, 60), g8, .20); f(golpao(.6, 65, .2), g8 + .42, .30)
    # ele segura
    M.corta(U - .10, U, .0); bum(M, U, 1.25, 3.4, 25, 0); f(golpao(2.4, 48, .9), U, 1.); f(explosao(3.0, 8), U + .02, .72); f(trovao(2.6, 44), U + .06, .62); f(entulho(1.8, 50, 77), U + .10, .5); f(rangido(1.3, 15), U + .2, .14)
    # trinta trovoes sendo espremidos: o ronco sobe de tom e vai afinando ate caber na mao
    fe = U + 4.35; d = fe - U - .3; u = tt(d) / d; esp = np.tanh(2.0 * osc(expo(d, 38, 300, 2.2)) * (.6 + .4 * np.sin(TAU * np.cumsum(5 + 22 * u ** 2) / SR))) * (1 - u) ** .8 * np.minimum(u / .03, 1); f(borda(norma(esp), .02, .1), U + .3, .46); z_ = passa(ruido(d, 101), 200, 1600) * (1 - u) ** 1.6; f(borda(norma(z_), .05, .1), U + .3, .30); f(avesso(brilho(1.8, 18, 2100, 20)), fe - 1.85, .10, 0, .5)
    f(coracao(), g9 + .10, .55); f(coracao(), g9 + .62, .45); [f(zap(.10, 110 + i), g10 + .1 + i * .19, .15 - i * .012, np.sin(i * 2) * .4) for i in range(9)]
    M.corta(fe - .25, fe + 1.0, .04); f(pof(.10, 12), fe, .34); f(bolha(240, .16, .4), fe + .02, .10); f(pof(.22, 13), fe + .30, .20, .15, .3)   # "bum." do tamanho de uma bolinha
    # ---- a rua esperando o estouro que nao vem
    h1, h2, h3, h4 = (P[f'H{i}'] for i in range(1, 5)); amb(noite, fe + .4, h2, .20, .2, .1); [f(junta((pof(.10, 50 + i), 0), (clique(800 + i * 50, .03) * .5, .02)), h1 + .98 + o * .10, .13, np.sin(i * 2.2) * .7) for i, o in enumerate((2, 3, 1, 5, 4, 7, 6, 8, 9, 10))]; f(rangido(.35, 16), h1 + .5, .05, -.3)
    ge = FIM['H1'] - 1.62; f(chupa(.25), ge - .25, .16); amb(fes, ge, h3 - .1, [(ge, 0), (ge + .06, .80), (h2, .62), (h2 + 1.6, .40), (h3 - .3, .26)], .02, .15); [f(sino(hz(m), .9, 4), ge + .02 + i * .08, .16, 0, .4) for i, m in enumerate((74, 78, 81, 86))]; [f(pof(.12, i), ge + .1 + i * .17, .12, np.sin(i * 2) * .8) for i in range(8)]
    [f(late(i + 3), h2 + q, .22, .5) for i, q in enumerate((.35, .55, 1.0, 1.55, 1.78, 2.2))]; [f(alarme((1, 1.12, .9)[i]), h2 + .1 + i * .5, .04, (-.7, .6, .1)[i]) for i in range(3)]; f(trovao(1.8, 71), h2 + 1.4, .10, -.4, .7)
    # menos um: respiracao de bebe, monitor calmo
    amb(noite, h3 - .05, h4 + .46, .26, .1, .02); [f(borda(passa(ruido(.7, 120 + i), 300, 1100) * np.sin(np.pi * tt(.7) / .7) ** 2 * .5, .05, .1), h3 + .15 + i * 1.0, .16) for i in range(4)]; [f(bip(784, .07), h3 + .2 + i * .9, .05, .4) for i in range(4)]
    # o olho abre
    gg = h4 + .46; M.corta(gg - .14, gg, .05); f(shing(1.4, 2350), gg, .30, 0, .7); f(sino(1175, 2.2, 1.6), gg, .22, 0, .8); f(sino(1661, 2.2, 1.6), gg + .05, .16, 0, .8); f(pulso(1.0), gg, .42); f(brilho(1.2, 14, 2300, 16), gg + .05, .14, 0, .7); f(subida(.5, 200, 900), gg - .5, .10)
    # e tu?
    j5, j6, j7 = P['J5'], P['J6'], P['J7']; f(estalo(), j5 + .10, .18, .2); amb(fes, j5, j6, .14, .1, .1); f(campo(1.5, 48, 1.3), j6, .24, 0, .4); [f(shing(.5, 1800 + i * 210, i), j6 + .05 + i * .07, .08, np.sin(i * .9) * .7) for i in range(9)]; f(brilho(1.2, 25, 1700, 10), j6 + .1, .08, 0, .6)
    # ultimo clarao... e o som fica para o recomeco
    luz2 = F('e3', 2) + .42; fim = luz2 + .45 + 1.65; amb(abafa(ronca, 200), j7, fim, .20, .1, .02); clarao(f, luz2, .40)
    for i in range(3): f(tique(), luz2 + .45 + i * .55, .34); f(grave(.45, 70, 34, .5, 6), luz2 + .45 + i * .55, .24 + i * .10)
    bum(M, fim, .9, .8, 40, .05)


def musica(M, P, F):
    """tema do Ravi, em re menor: D F A | G F D | A# A F | D (caixinha quando pequeno, metais no Coliseu). As musicas param antes de cada BUM."""
    def n(inst, m, t, d=.4, v=.2, pan=0., eco=.35): M.poe('musica', nota(inst, m, round(d, 2)), t, v, pan, eco)
    def b(q, t, v=.3, pan=0., eco=.2, s=0): M.poe('musica', bate(q, s), t, v, pan, eco)
    def ac(inst, ns, t, d, v, eco=.4): [n(inst, m, t, d, v, (i - 1) * .18, eco) for i, m in enumerate(ns)]
    TEMA = ((0, 74, 1.), (1, 77, 1.), (2, 81, 1.8), (4, 79, 1.), (5, 77, 1.), (6, 74, 1.8), (8, 82, 1.), (9, 81, 1.), (10, 77, 1.8), (12, 74, 3.))
    def tema(inst, t, q, v, oit=0, ate=99, eco=.4): [n(inst, m + oit, t + a * q, dd * q, v, 0, eco) for a, m, dd in TEMA if a < ate]
    Dm, Bb, F_, C, Gm, A7 = (38, 41, 45), (34, 38, 41), (41, 45, 48), (36, 40, 43), (43, 46, 50), (33, 37, 40)
    def travessa(t0, t1, comp, acs, v=1., mar=True):
        """dia na escola: pizzicato na ponta do pe, marimba e estalo de dedo"""
        q = (t1 - t0) / comp / 4
        for c in range(comp):
            H = acs[c % len(acs)]; t = t0 + c * 4 * q; w = H[0]
            for k, i in ((0, 0), (1.5, 7), (2, 12), (3, 7), (3.5, 10)): n('pizz', w + i, t + k * q, .5, (.34 if k == 0 else .22) * v)
            for k in (1, 3): b('estala', t + k * q, .15 * v); ac('pizz', [x + 24 for x in H], t + k * q, .3, .11 * v, .3)
            for k in range(8): b('ganza', t + k * q / 2, (.07 if k % 2 else .035) * v, .3)
            if mar: [n('marimba', H[(0, 1, 2, 1, 0, 2)[k]] + 36, t + (0, .75, 1.5, 2, 2.75, 3.5)[k] * q, .3, .13 * v, -.25) for k in range(6)]
    def guerra(t0, t1, comp, acs, v=1., eletrico=False, coro=True, met=True):
        """batalha: tambores, cordas em semicolcheia, metais e coro"""
        q = (t1 - t0) / comp / 4
        for c in range(comp):
            H = acs[c % len(acs)]; w = H[0]; t = t0 + c * 4 * q
            for k in ((0, .75, 1.5, 2.5, 3, 3.5) if c % 2 else (0, .75, 1.5, 2, 3)): b('taiko' if k in (0, 1.5, 3) else 'taiko2', t + k * q, (.50 if k == 0 else .36) * v, -.1, .3, int(k * 2) % 3)
            for k in range(16): n('curto', w + 12 + (0, 7, 12, 7, 3, 7, 12, 10)[k % 8], t + k * q / 4, .16, (.20 if k % 4 == 0 else .13) * v, -.3); b('chimbal', t + k * q / 4, (.09 if k % 2 == 0 else .045) * v, .35)
            if eletrico: [n('serra', w + (0, 0, 12, 0, 0, 12, 0, 10)[k], t + k * q / 2, q / 2, .22 * v) for k in range(8)]; b('bumbo', t, .4 * v); b('bumbo', t + 2 * q, .4 * v); b('caixa', t + q, .30 * v); b('caixa', t + 3 * q, .30 * v)
            else: n('baixo', w, t, 3.6 * q, .32 * v)
            if met: ac('metais', [x + 12 for x in H], t, 1.6 * q, .11 * v); ac('metais', [x + 12 for x in H], t + 2.5 * q, 1.0 * q, .09 * v)
            if coro: ac('coro', [x + 24 for x in H], t, 3.8 * q, .11 * v, .6)
    def batida(t, H=Dm, v=1., d=1.4): b('taiko', t, .8 * v); b('prato', t, .34 * v); ac('metais', [H[0]] + [x + 12 for x in H] + [H[0] + 24], t, d, .15 * v); ac('coro', [x + 24 for x in H], t, d, .12 * v, .7)
    # a noite em silencio: tres notas de caixinha, e nada no clarao
    luz1, bum1 = F('n1', 1) + .52, B['A4'][0]; [n('caixinha', m, .10 + i * .48, .5, .22, np.sin(i) * .4, .8) for i, m in enumerate((86, 89, 93))]; ac('cordas', (50, 57, 62), .05, luz1 - .3, .05); ac('tremulo', (38, 45, 50), luz1 + .8, bum1 - luz1 - 1.05, .10); [b('taiko', luz1 + .9 + (bum1 - luz1 - 1.1) * k, .14 + k * .24) for k in (0, .4, .7, .88)]
    a = bum1; ac('metais', (26, 38, 45, 50), a, 1.2, .16); b('prato', a, .28); [n('curto', 50 + (0, 3, 7, 12)[i % 4], a + .30 + i * .12, .12, .13) for i in range(14)]; n('pizz', 50, P['A5'] + .45, .5, .3); n('pizz', 45, P['A5'] + .75, .5, .28); n('caixinha', 86, P['A5'] + 1.15, .5, .14)
    # festa e bolo
    a, g = P['B1'], B['B3'][0]; travessa(a, P['B3'], 1, (F_,), .9); ac('tremulo', (50, 57, 61), P['B3'] + .20, g - P['B3'] - .45, .10); ac('metais', (26, 38, 45), g, .8, .16); z = P['B4']; ac('coro', (50, 57, 62, 65), z, 2.4, .15, .8); [n('caixinha', (74, 81, 86, 89, 93, 89)[i % 6], z + .15 + i * .34, .5, .12, np.sin(i * 1.9) * .6, .9) for i in range(7)]
    # o nome
    a, g = P['B5'], B['B6'][0]; ac('tremulo', (45, 52, 57, 61), a, g - a - .1, .13); [b('taiko', a + (g - a) * k, .2 + k * .4) for k in (0, .35, .6, .78, .9)]; batida(g, Dm, .95, 1.4); [n('metais', m, g + k, d, .16) for k, m, d in ((.0, 62, .28), (.36, 65, .28), (.72, 69, .7))]
    # escola
    a, g = P['C1'], B['C3'][0]; travessa(a, a + (g - a) * .98, 2, (Dm, Gm), .95); q = (g - a) / 8; tema('metais', a, q * .98, .10, -12, 8); travessa(P['D1'], P['D3'], 2, (Dm, A7), .62); a, g = P['D3'], B['D3'][0]; ac('tremulo', (38, 45, 49), a + .45, g - a - .65, .10); ac('metais', (26, 38, 45), g, .7, .15); n('pizz', 50, P['D4'] + .5, .5, .3); n('pizz', 45, P['D4'] + .72, .5, .3)
    a = P['E1']; travessa(a, P['E3'], 1, (Gm,), .85, False); [n('marimba', 70 - i, P['E2'] + .25 + i * .13, .2, .11) for i in range(8)]
    # na chuva: o tema dele, devagar e sozinho
    a, z = P['E3'], P['F1']; [n('caixinha', m, a + .12 + k * .37, .5, .20, np.sin(k) * .3, .9) for k, m in ((0, 74), (1, 77), (2, 81), (4, 79), (5, 77))]; ac('cordas', (50, 57, 62, 65), a, z - a - .1, .07)
    # apagao: cordas correndo com a escuridao, e tudo morre no CLACK
    r0, corte = F('x1') - 2.62, F('x1') + 1.245; a = P['F1']; ac('tremulo', (38, 45, 50, 53), a, r0 - a, .10); batida(r0, Dm, .85, 1.0); d = P['F2'] - r0 - .25; k_ = 18; [n('curto', 62 + (12, 10, 7, 3, 0, -2)[i % 6] - 2 * (i // 6), r0 + .25 + i * d / k_, .12, .11 + i * .004, .3 * (-1) ** i) for i in range(k_)]; [b('taiko', r0 + .30 + i * .43, .30 + i * .06) for i in range(5)]
    ac('tremulo', (50, 56, 57), P['F2'], corte - P['F2'] - .02, .07); n('metais', 26, corte, 1.0, .20)
    # bateria acabando: relogio de pizzicato
    a, z = P['F3'], P['F4']; [n('pizz', (62, 69, 65, 69)[i % 4], a + .16 + i * .155, .2, .13 if i % 2 else .19) for i in range(13)]; ac('tremulo', (38, 45, 50), a + .1, z - a - .15, .08)
    a = P['F4']; [n('marimba', 62 + i, a + .10 + i * .11, .2, .12) for i in range(9)]; [n('pizz', m, a + 1.42 + k, .5, .30) for k, m in ((0, 50), (.28, 49), (.56, 45))]
    # todo mundo esperava um heroi: coro nobre... e a piada do abafador, seca
    a, z = P['F5'], P['F6']; ac('coro', (62, 65, 69), a + .05, z - a, .13, .8); ac('cordas', (38, 50, 57), a, z - a + .2, .09); n('metais', 62, F('x2', 1), .25, .11); n('metais', 69, F('x2', 1) + .32, .9, .13)
    g = P['F6'] + .32; ac('coro', (62, 65, 69, 74), g, .55, .17, .7); [n('pizz', m, g + .62 + k, .4, .26) for k, m in ((0, 57), (.18, 57), (.36, 53), (.55, 50))]; n('pizz', 38, g + 1.30, .5, .34)
    # telhado: tudo cresce
    a, z = P['F7'], F('x3') + .34; ac('tremulo', (26, 38, 45, 50), a, z - a - .12, .13); q = (z - a) / 8; [b('taiko', a + k * q, .26 + k * .05) for k in (0, 1, 2, 3, 4, 5, 6, 6.5, 7, 7.33, 7.66)]; ac('coro', (50, 57, 62), a + .3, 1.2, .10, .7); ac('metais', (45, 52, 57), a + 4 * q, 3 * q, .12)
    # TRINTA TROVOES: o tema inteiro, no maximo, sem parar ate a luz chegar
    a, z = F('x3') + .34, P['G1'] - .20; batida(a, Dm, 1.1, 1.1); guerra(a, z, 3, (Dm, Bb, C), 1.0, True); q = (z - a) / 13; tema('metais', a, q, .17); [n('caixinha', 74 + (0, 3, 7, 12)[i % 4] + 12 * (i // 8 % 2), P['F9'] + i * .13, .3, .07, np.sin(i * 2) * .7, .7) for i in range(22)]
    # a luz: re MAIOR, aberto, so corda e coro
    a, z = P['G1'], P['G3']; ac('coro', (62, 66, 69, 74), a, 2.2, .20, .9); ac('cordas', (38, 50, 57, 66), a, 2.3, .13); ac('metais', (50, 57, 62, 66), a, 1.3, .13); [n('caixinha', m, a + .10 + i * .17, .5, .15, np.sin(i * 1.9) * .6, .9) for i, m in enumerate((86, 90, 93, 98, 93, 90, 86, 90, 93, 98, 102, 98))]
    a, z = P['G3'], P['G4'] - .05; travessa(a, z, 1, (F_,), 1.0); [n('metais', m, a + 1.32 + k, .14, .13) for k, m in ((0, 69), (.13, 74))]
    # o som vem atras: uma nota grave que nao para de crescer
    a, z = P['G4'], F('x7') - .28; ac('tremulo', (26, 38, 39), a + .2, z - a - .2, .13); ac('coro', (38, 45, 50, 51), a + .5, z - a - .5, .12, .8); [b('taiko', a + (z - a) * k, .16 + k * .3) for k in (.2, .5, .72, .88)]
    g = F('x7'); n('pizz', 50, g + .42, .5, .30); n('pizz', 49, g + .72, .5, .28)
    U = F('x9') + 1.77; c0 = F('x7') + .10; pc = (U - c0) / 3; [n('baixo', 26, c0 + i * pc, .9, .28 + i * .05) for i in range(3)]; ac('tremulo', (50, 57, 61), P['G6'], P['G7'] - P['G6'] - .1, .06)
    # o gesto: cancao de ninar em cima do perigo
    a = P['G6'] + 1.30; [n('caixinha', m, a + i * .27, .5, .21, np.sin(i) * .3, .9) for i, m in enumerate((74, 81, 79, 78, 76))]
    a, z = P['G7'], U - .10; ac('tremulo', (38, 45, 49, 52, 57), a, P['G8'] - a, .12); ac('coro', (50, 57, 61), a, P['G8'] - a, .10, .7); q = (P['G8'] - a) / 8; [b('taiko', a + k * q, .30 + k * .03) for k in (0, 1.5, 2, 4, 5.5, 6, 7)]
    a = P['G8']; r = z - a; ac('tremulo', (38, 45, 49, 52, 57, 61), a, r, .17); [b('taiko', a + r * (i / 12) ** .8, .22 + i * .05) for i in range(12)]; [n('curto', 50 + i, a + r * i / 16, .12, .10 + i * .006) for i in range(16)]
    batida(U, Dm, 1.25, 2.0); ac('coro', (50, 57, 62, 65, 69, 74), U + .1, 2.2, .20, .9); q = 1.42 / 5; [n('metais', m, U + .05 + k * q, d * q, .17) for k, m, d in ((0, 74, 1.), (1, 77, 1.), (2, 81, 2.6))]; [b('taiko', U + .3 + i * .28, .55 - i * .05) for i in range(7)]
    a, z = P['G9'], U + 4.35; ac('tremulo', (50, 57, 62), a, z - a - 1.0, .09); [n('curto', 62 + i, a + .1 + (z - a - .5) * i / 22, .10, .13 - i * .004) for i in range(22)]; n('caixinha', 86, z + .42, .5, .16, .1, .9)
    # silencio na rua... e a festa
    a = P['H1']; [n('pizz', m, a + .95 + i * .22, .4, .17) for i, m in enumerate((50, 53, 57, 53, 50))]; g = FIM['H1'] - 1.62; q = (P['H2'] - g) / 4; b('prato', g, .36); [ac('metais', H, g + k * q, d * q, .16) for k, d, H in ((0, .9, (50, 57, 62, 66)), (1, .45, (50, 57, 62, 66)), (1.5, .45, (52, 57, 64, 69)), (2, 1.8, (50, 57, 66, 74)))]; [b('taiko', g + k * q, .5) for k in (0, 1, 1.5, 2)]; [b('caixa', g + k * q / 2, .2) for k in range(8)]
    a, z = P['H2'], P['H3'] - .15; ac('cordas', (38, 50, 57, 66), a, z - a, .13); ac('coro', (62, 66, 69), a, z - a, .13, .8); q = (z - a) / 8; [n('metais', m - 12, a + k * q, d * q, .13) for k, m, d in ((0, 74, 1.), (1, 78, 1.), (2, 81, 1.8), (4, 79, 1.), (5, 78, 1.), (6, 74, 1.8))]; [b('ganza', a + k * q / 2, .06 if k % 2 else .03, .3) for k in range(16)]; [b('bumbo', a + k * q, .3) for k in (0, 2, 4, 6)]
    a = P['H3']; [n('caixinha', m, a + .10 + i * .30, .5, .20, np.sin(i) * .3, .9) for i, m in enumerate((74, 81, 79, 78, 76, 74))]; ac('cordas', (62, 66, 69), a, 2.0, .05)
    g = P['H4'] + .46; ac('tremulo', (74, 80, 81), g + .05, 1.0, .09); ac('coro', (62, 68, 74), g, 1.1, .16, .9); n('baixo', 32, g, 1.1, .30)
    # e tu?
    a, z = P['J5'], P['J7']; travessa(a, z, 1, (Dm,), 1.0); ac('coro', (62, 65, 69, 74), P['J6'], 1.3, .13, .7); tema('caixinha', P['J6'], .18, .13, 0, 7); a = P['J7']; travessa(a, a + .52, 1, (Gm,), .0); n('pizz', 50, a + .05, .5, .34); n('pizz', 57, a + .27, .5, .30); luz2 = F('e3', 2) + .42; ac('tremulo', (50, 57, 61), luz2 + .5, 1.50, .08); [b('taiko', luz2 + .45 + i * .55, .22 + i * .12) for i in range(3)]


VOLUMES = (.54, .80, .30)
