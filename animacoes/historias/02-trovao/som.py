"""Trilha e efeitos da historia 02. A regra do trovao: o CLARAO quase nao faz barulho (so um estalinho eletrico),
vem um silencio, e o BUM grave chega atrasado. P['X1'] = inicio do plano; F('n2', 1) = inicio do pedaco de legenda;
B['X1'] = golpes do plano, V = chicotes de camera, FIM['X1'] = fim do plano (o mixar.py entrega)."""
from som import *  # noqa: F401,F403
B, V, FIM = {}, [], {}

LIMPA = [('n2', 1, .45), ('n6', 0, .6), ('l3', 0, .45), ('l3', 1, .32), ('z1', 1, .45), ('z2', 0, .32), ('f1', 1, .45), ('f1', 2, .45), ('f2', 1, .4), ('f2', 2, .4), ('f2', 3, .4), ('f3', 0, .45), ('f3', 1, .40), ('f5', 1, .45), ('e1', 0, .45), ('k1', 3, .5), ('l2', 0, .5), ('l2', 1, .5)]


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
    e1, e2, e3, e4, e5 = (P[f'E{i}'] for i in range(1, 6)); amb(mur, e1, e3, .16, .1, .1); f(risada(7, 1.05), e1 + .15, .26, .1, .2); [f(zap(.10, 30 + i), e1 + .2 + i * .33, .08, .4) for i in range(6)]; f(abafa(grave(.3, 140, 70, .5, 10), 900), F('r1', 1) + .85, .20, .3); f(abafa(risada(3, 1.1), 2400), F('r1', 1) + 1.02, .10, .2)
    g = B['E3'][0]; f(chupa(.3), g - .3, .3); f(pulso(1.0), g, .45); f(aura(.9, 48), g, .22); clarao(f, g, .22); f(estalo(), e4 + .22, .22, .4); f(vush(.35, 500, 2400), e4 + .20, .26, .5); amb(ronca, e4, P['F1'], [(e4, .16), (e5, .34)], .1, .2); f(grave(1.4, 80, 32, .5, 1.6), e5 + .02, .55); amb(abafa(fes, 700), e5, P['F1'], .20, .2, .05)

    # ---- Coliseu
    f1, f2, f3 = P['F1'], P['F2'], P['F3']; H = {k: P[k] for k in P}; U = P['I15']; ho = B['H4'][0]
    amb(fes, f1, U + .10, [(f1, .60), (f2, .36), (f3, .30), (P['G1'], .40), (P['G4'], .12), (P['G5'], .05), (P['G6'], .02), (B['G7'][0], .02), (B['G7'][0] + .5, .25), (P['G8'] + .9, .30), (P['G8'] + 1.2, .72), (P['H1'], .30), (P['H3'], .18), (P['H5'] + 1.2, .10), (P['H7'], .60), (P['I1'], .34), (P['I3'], .42), (P['I5'], .22), (P['I6'], .05), (P['I7'], .20), (P['I10'], .28), (P['I11'], .10), (P['I11'] + 1.0, .02), (U, 0)], .1, .05)
    amb(ronca, P['I1'], P['I11'] + 1.2, [(P['I1'], .20), (P['I6'], .20), (P['I7'], .60), (P['I8'], .75), (P['I9'], .45), (P['I11'], .16)], .3, .4)
    for i, q in enumerate((.12, .38, .64)): clarao(f, f2 + q, .22, (-.6, 0, .6)[i])
    f(gelo(.7, 50, 3), f2 + .14, .24, -.6); f(labareda(.7, 4), f2 + .40, .32); f(zap(.35, 6), f2 + .66, .30, .6); f(pano(.35, 6), f3 + .02, .28); g = B['F3'][0] if B['F3'] else F('k1', 3) + .20; clarao(f, g, .34); f(golpao(.8, 22, .1), g, .45); f(labareda(1.1, 7), g + .05, .55); amb(fg, g, P['G1'], .22, .1, .1)
    pl = lambda q, n: [f(sino(hz(m), 1.1, 3.2), q + i * .09, .20, 0, .4) for i, m in enumerate((74, 77, 81, 86, 89)[:2 + n])]
    # luta 1: gelo
    g1, g2, g3_, g4, g5, g6_, g7, g8 = (P[f'G{i}'] for i in range(1, 9)); f(vush(1.4, 1400, 3200, .5), g1, .24); f(gelo(1.3, 70), g1 + .1, .24, .2); f(cristal(1.3), g1 + 1.36, .60); f(golpao(.8, 36, .1), g1 + 1.36, .45)
    f(golpao(1.0, 37, .2), B['G2'][0], .68); f(gelo(1.1, 150, 5), g2 + .22, .56); f(vush(.9, 2800, 700, .25), g2 + .22, .34); [(f(gelo(.05, 5, i), g3_ + .10 + i * .042, .24, np.sin(i * 1.3) * .8), f(clique(1500 + i * 70), g3_ + .10 + i * .042, .12)) for i in range(20)]
    at = B['G3'][0]; f(vush(.6, 700, 3600, .55), at - .05, .66); f(golpao(.7, 38, .1), at, .4); [f(vushp(.45, 1500 + i * 230, i), g4 - .05 + i * .06, .32, .8 - i * .35) for i in range(5)]; f(queda(.5, 700, 180), g4 + .30, .16); f(campo(.8, 40, .8), g4 + .35, .34); f(coracao(), g4 + .55, .55)
    palma = F('l3') + .62; f(subida(.55, 200, 900), g5 + .02, .12); [f(zap(.07, i + 10), g5 + .1 + i * .10, .08) for i in range(5)]; M.corta(palma - .08, palma, .1); f(estalo(.10, 7), palma, .70); clarao(f, palma, .44)
    # quase nada: so o ar tremendo e o gelo rangendo
    M.corta(palma + .25, g6_ + .1, .5); f(sino(1760, 2.0, 1.4), palma + .10, .07, 0, .8); f(campo(1.6, 46, 1.35), g6_ + .05, .26); [f(gelo(.09, 4, 40 + i), g6_ + .55 + i * .085, .10 + i * .012, np.sin(i * 2) * .7) for i in range(12)]; [f(rangido(.35, 50 + i), g6_ + .8 + i * .28, .08 + i * .03, np.sin(i * 3) * .6) for i in range(3)]
    g = B['G7'][0]; [f(estalo(.06, 20 + i), g7 + .08 + i * .055, .16 + i * .02, np.sin(i * 2) * .5) for i in range(7)]; bum(M, g, .95, 2.2, 15, .10); f(cristal(1.4, 5), g + .01, .62); f(caco(1.2, 21), g + .02, .60, -.4); f(caco(1.2, 22), g + .07, .55, .4); [f(gelo(.4, 26, 60 + i), g + .3 + i * .16, .24 - i * .02, np.sin(i * 2) * .8) for i in range(6)]
    f(queda(.6, 900, 300), g8 + .05, .16, .4); f(pof(), g8 + .72, .60, .3); f(varre(.6, 2400, 1200, np.linspace(1, .1, int(.6 * SR))), g8 + .15, .26, .3); pl(g8 + .95, 1)
    # luta 2: fogo
    h1, h3, h4, h5, h6, h7 = (P[k] for k in ('H1', 'H3', 'H4', 'H5', 'H6', 'H7')); r = B['H1'][0]; [f(passo_(20 + i, 62), h1 + .04 + i * .34, .5) for i in range(3)]; f(chupa(.4), r - .4, .45); M.corta(r - .10, r); f(golpao(1.6, 45, .6), r, .85); f(labareda(1.3, 5), r + .01, .75)
    bt = B['H3'][0]; f(labareda(.8, 6), h3, .45); f(subida(.7, 90, 520), h3 + .02, .16); f(vush(.7, 200, 1700, .8), bt - .05, .60); f(labareda(1.4, 7), bt, .75); f(golpao(.9, 47, .1), bt, .5)
    amb(fg, h1, h5 + 1.7, [(h1, .06), (r, .06), (r + .03, .55), (h3, .50), (h4, .80), (ho - .05, .85), (ho + .25, .55), (h5 + .4, .40), (h5 + 1.1, .04)], .05, .1); f(vush(.5, 400, 160, .7), ho - .42, .22)
    bum(M, ho, .85, 2.0, 18, .10); f(entulho(1.0, 24, 48), ho + .04, .42)
    # VUUUMM: grave puro batendo em ondas
    d = 2.3; u = tt(d); vum = np.tanh(2.2 * osc(38, d) * (.55 + .45 * np.sin(TAU * 6.5 * u - 1.2))) * np.minimum(u / .05, 1) * np.exp(-u * .9); f(borda(vum, .01, .3), h5 + .02, .72); f(borda(np.tanh(1.8 * osc(76, d) * (.5 + .5 * np.sin(TAU * 6.5 * u - 1.2))) * np.exp(-u * 1.3), .02, .3), h5 + .02, .26)
    [f(passa(ruido(.35, 60 + i), 600, 5000) * np.exp(-tt(.35) * 9), h5 + .45 + i * .20, .20, np.sin(i * 2.1) * .7) for i in range(5)]
    [f(estalo(.06, i), h6 + q, .42, .2) for i, q in enumerate((.22, .80))]; [f(chiado(.5), h6 + q + .02, .16, .2) for q in (.22, .80)]; f(bolha(420, .3, .45), h6 + 1.12, .22)
    [f(clique(2000 + (i * 397) % 500, .02), h7 + .10 + i * .045, .16) for i in range(15)]; f(sino(1319, .9), h7 + .98, .20); f(sino(1976, 1.0), h7 + 1.06, .20); pl(h7 + 1.76, 2)
    # final: raio
    i1, i3, i4, i5, i6, i7, i8, i9, i10 = (P[k] for k in ('I1', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8', 'I9', 'I10')); g = B['I1'][0]; f(zap(.6, 5), g, .60); f(golpao(1.4, 40, .5), g, .72); f(caco(.4, 9), g + .04, .18); zz = zap(1.6, 5) * .5; amb(zz, g + .3, i3, .18)
    for i in range(11): f(zap(.14, i), i3 + .02 + i * .117, .26, .85 * (-1) ** i); f(vushp(.20, 2200, i), i3 + .02 + i * .117, .32, .85 * (-1) ** i)
    for i, a in enumerate(B['I4']): f(zap(.36, 20 + i), a, .66); f(golpao(.9 + i * .15, 41 + i, .1), a, .72); f(sino(330 * 1.2 ** i, .5, 8), a, .10)
    f(pof(.4, 6), i5 + .20, .45); amb(zz, i5, i6, .10); f(risada(5, 1.1), i5 + .22, .20, .5, .2); g = B['I6'][0]; f(chupa(.36), g - .36, .35); f(pulso(1.1), g, .55); f(coracao(), g + .25, .6)
    # trinta trovoes: os claroes estalam, o ronco fica preso la em cima
    g = B['I7'][0]; f(chupa(.5), g - .42, .45); f(golpao(1.4, 52, .3), g, .72); f(trovao(1.6, 31), g, .42); f(campo(1.4, 44, 1.6), g, .36); L = [(i7 + .78 + i * .13, .7) for i in range(4)] + [(i8 + .02 + i * .105, 1.) for i in range(24)]
    for i, (a, v) in enumerate(L): f(zap(.15, 40 + i), a, .42 * v, np.sin(i * 2.3) * .85); f(estalo(.05, i), a, .24 * v, np.sin(i * 2.3) * .85); f(passo_(30 + i % 4, 120), a + .05, .16, -np.sin(i * 2.3) * .4)
    f(vush(2.6, 500, 2200, .5), i8, .26); f(queda(.5, 1200, 240), i9 - .05, .16); f(campo(1.5, 62, 1.05), i9, .30, 0, .4); [f(avesso(zap(.35, 80 + i)), i9 + .1 + i * .33, .16, (-.8, .8, -.4, .5)[i], .5) for i in range(4)]; f(vush(1.5, 260, 700, .5), i9, .24)
    [f(pano(.12, 60 + i), i10 + .30 + i * .17, .20, -.2) for i in range(3)]; f(risada(5, 1.05), i10 + 1.02, .24, 0, .2); [f(chiado(.5), i10 + .1 + i * .4, .06, np.sin(i * 2) * .8) for i in range(4)]
    # ele poe o abafador: o mundo fica abafado; tres, dois, um
    i11, c, U2 = P['I11'], P['I12a'], P['I14']; pc = P['I12b'] - c; tb = i11 + 1.11; f(pano(.2, 3), i11 + .45, .18); f(junta((pof(.14, 4), 0), (clique(900, .03) * .6, .03)), tb, .55); f(sino(988, 1.6, 2), tb + .06, .08, 0, .6)
    ab = abafa(ronca, 90); amb(ab, tb, U, [(tb, .12), (c, .20), (P['I13'], .40), (P['I13'] + .1, .22), (U2, .60), (U - .1, .95)], .2, .02)
    for i in range(3): a = c + i * pc; f(tique(), a, .42); f(tique(1700), a + pc / 2, .16); f(grave(.7, 74, 30, .5, 4), a, .24 + i * .10); f(coracao(), a + .10, .24 + i * .09)
    [f(clique(900 + (i * 331) % 900, .02), P['I12b'] + .3 + i * .055, .07 + .004 * i, np.sin(i * 2) * .6) for i in range(14)]; f(entulho(.9, 14, 71), P['I12b'] + .3, .14); f(campo(pc * 3, 30, 1.7), c, .30); f(risada(2, 1.), P['I12b'] + .05, .10)
    # ninguem desvia
    f(subida(U - U2 + .02, 34, 420), U2, .30); f(vush(U - U2, 90, 1100, .95), U2, .50); f(campo(U - U2 + .02, 40, 2.4), U2, .44); [f(passo_(30 + i % 4, 120), U2 + .05 + i * .12, .18, (-1) ** i * .3) for i in range(11)]; [f(zap(.10, 90 + i), U2 + i * .22, .10, np.sin(i * 2) * .6) for i in range(6)]
    g = B['I15'][0]; M.corta(U - .06, g, .0); bum(M, g, 1.25, 4.2, 25, 0); f(golpao(2.4, 48, .9), g, 1.); f(explosao(3.6, 8), g + .02, .8); f(trovao(3.0, 44), g + .06, .75); f(aura(1.8, 44), g + .1, .22); f(entulho(2.0, 60, 77), g + .12, .5)
    i16, i17, i18 = P['I16'], P['I17'], P['I18']; f(vush(1.6, 160, 1400, .40), i16 - .05, .80); f(grave(2.4, 62, 24, .5, 1.1), i16, .70); f(vush(1.3, 2600, 300, .25), i17 - .05, .70); amb(ar, i17 - .1, i18 + .2, [(i17 - .1, 1.), (i18, .35)], .05, .2); f(pano(.6, 71), i17 + .1, .35, .4); f(pano(.6, 72), i17 + .3, .30, -.4)
    # depois do BUM: so o apito no ouvido, e a queda de tabua
    ap = 1.35; u = tt(ap); f(borda(osc(3150, ap) * np.exp(-u * .8) * (.8 + .2 * np.sin(TAU * 6 * u)), .15, .3), i18 - .05, .055); f(rangido(.4, 14), i18 + .95, .20, -.1); f(queda(.42, 700, 260), i18 + 1.04, .10); f(golpao(.7, 61, .2), i18 + 1.47, .55, -.3); f(pof(.5, 62), i18 + 1.47, .60, -.3)
    # ---- campeao, cidade, Will
    j1, j2, j3, j4, j5, j6, j7 = (P[f'J{i}'] for i in range(1, 8)); amb(fes, i18 + 1.6, j2 - .02, [(i18 + 1.6, 0), (j1, .78), (j2 - .1, .60)], .1, .04); f(shing(1.0, 2100), j1 + .12, .26, 0, .5); pl(j1 + .12, 3); [f(pof(.12, i), j1 + .1 + i * .2, .10, np.sin(i * 2) * .8) for i in range(6)]
    g = B['J2'][0]; amb(noite, j2, g - .02, .34, .03, .02); f(campo(g - j2, 30, 2.), j2, .30); bum(M, g, .85, 2.4, 33, .14); f(caco(.7, 65), g + .1, .16, .5)
    for i in range(7): f(alarme((1, 1.12, .9, 1.26, .8, 1.05, .94)[i]), g + .30 + i * .26, .055, (-.7, .6, -.2, .8, -.5, .2, 0)[i])
    [f(late(i + 3), g + q, .24, .6) for i, q in enumerate((.42, .62, 1.05, 1.5, 1.72, 2.1))]; amb(pan, g + .2, j3, [(g + .2, 0), (g + .8, .20), (j3, .10)], .1, .05)
    amb(pan, j3, j5, .07, .05, .1); f(ronco(1.4), j3 + .20, .34, .1); f(sino(1047, 1.4, 3), j3 + .1, .08, 0, .6); gp = B['J4'][0]; f(ronco(.7, 62), j4 + .02, .26, .2); M.corta(gp - .06, gp, .1); f(estalo(.10, 7), gp, .62, -.2); f(golpao(.9, 66, .1), gp, .60); f(caco(.4, 67), gp + .05, .12, .5); f(ronco(.9, 60), gp + .30, .34, .2)
    f(estalo(), j5 + .10, .18, .2); amb(fes, j5, j6, .20, .1, .1); f(campo(1.5, 48, 1.3), j6, .24, 0, .4); [f(shing(.5, 1800 + i * 210, i), j6 + .05 + i * .07, .08, np.sin(i * .9) * .7) for i in range(9)]; f(brilho(1.2, 25, 1700, 10), j6 + .1, .08, 0, .6)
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
    a = P['E1']; travessa(a, P['E3'], 1, (Gm,), .85, False); [n('marimba', 70 - i, P['E2'] + .25 + i * .13, .2, .11) for i in range(8)]; ac('tremulo', (38, 45, 50, 53), P['E3'], P['E4'] - P['E3'] + .6, .13); a = P['E4']; [b('taiko', a + k, v) for k, v in ((.05, .45), (.5, .5))]; a, z = P['E5'], P['F1']; ac('metais', (38, 50, 57, 62), a, z - a - .1, .13); ac('coro', (62, 65, 69), a, z - a - .1, .13, .7); [b('caixa', a + (z - a) * (i / 14) ** .85, .07 + .013 * i, .2) for i in range(14)]
    # Coliseu
    a, z = P['F1'], P['G1']; batida(a); guerra(a, z, 2, (Dm, Bb), .85); q = (z - a) / 8; tema('metais', a, q, .15, -12, 8)
    a, z = P['G1'], P['G4'] + .35; guerra(a, z, 3, (Dm, Gm, A7), .85); [n('caixinha', (86, 89, 93, 98, 93, 89)[i % 6], a + i * (z - a) / 20, .4, .07, np.sin(i * 2) * .7, .8) for i in range(18)]
    # a palma: a musica some; um fio de corda ate o gelo rachar
    p, g = F('l3') + .62, B['G7'][0]; ac('tremulo', (74, 75), p + .5, g - p - .7, .05); batida(g, Dm, 1.0, 1.2); a, z = g + .55, P['H1']; guerra(a, z, 1, (Bb,), .7, coro=False); [n('metais', m, P['G8'] + .95 + k, d, .17) for k, m, d in ((0, 69, .16), (.17, 69, .16), (.34, 74, .6))]
    # Dante
    a, g = P['H1'], B['H1'][0]; ac('tremulo', (26, 38, 45), a, g - a - .1, .16); batida(g, Dm, 1.0, .9); z = B['H4'][0] - .10; guerra(g, z, 3, (Dm, Bb, A7), .92); a = B['H4'][0]; ac('coro', (26, 38, 45), a + .1, 2.4, .20, .7); [b('taiko', P['H5'] + i * .31, .55 - i * .06) for i in range(6)]
    n('pizz', 50, P['H6'] + .30, .5, .32); n('pizz', 49, P['H6'] + .88, .5, .30); n('pizz', 45, P['H6'] + 1.16, .5, .28); travessa(P['H7'], P['I1'], 1, (F_,), .85); [n('metais', m, P['H7'] + 1.72 + k, .14, .13) for k, m in ((0, 69), (.13, 74))]
    # Zeca
    a, g, z = P['I1'], B['I1'][0], P['I5']; ac('tremulo', (45, 52, 57, 61), a, g - a - .06, .15); batida(g, Dm, .95, .8); guerra(P['I3'] - .5, z, 3, (Dm, C, Bb), .92, True); ac('tremulo', (38, 45, 50), z, P['I6'] - z + .3, .12); n('baixo', 26, z, 1.0, .3)
    a, z = B['I7'][0], P['I9']; batida(a, Dm, 1.05, 1.2); guerra(a, z, 2, (Dm, Bb), 1.0, True); q = (z - a) / 8; tema('metais', a, q, .16, 0, 8); ac('coro', (62, 65, 69, 74), P['I9'], 1.4, .16, .9); ac('cordas', (50, 57, 62), P['I9'], 1.4, .09); [n('caixinha', m, P['I9'] + .1 + i * .22, .4, .12, np.sin(i) * .6, .9) for i, m in enumerate((86, 93, 89, 98, 93, 86))]
    n('pizz', 50, P['I10'] + .30, .5, .32); n('pizz', 53, P['I10'] + .47, .5, .28); n('pizz', 57, P['I10'] + .64, .5, .28); n('pizz', 45, P['I10'] + 1.1, .5, .32)
    # tres, dois, um: quase nada
    a = P['I11']; ac('cordas', (38, 50, 57), a, 1.3, .07); c, U2, U = P['I12a'], P['I14'], P['I15']; [n('baixo', 26, c + i * (P['I12b'] - c), .9, .26 + i * .05) for i in range(3)]; ac('tremulo', (50, 57, 61), c + .5, P['I13'] - c - .6, .055); n('caixinha', 86, P['I13'] + .25, .5, .18, .2, .9); n('caixinha', 81, P['I13'] + .52, .5, .16, -.2, .9)
    r = U - U2 - .08; ac('tremulo', (38, 45, 49, 52, 57, 61), U2, r, .17); [b('taiko', U2 + r * (i / 12) ** .8, .22 + i * .05) for i in range(12)]; [n('curto', 50 + i, U2 + r * i / 16, .12, .10 + i * .006) for i in range(16)]
    g = B['I15'][0]; batida(g, Dm, 1.25, 2.2); ac('coro', (50, 57, 62, 65, 69, 74), g + .1, 2.6, .20, .9); ac('metais', (38, 45, 50, 53, 57, 62), P['I16'] - .05, 1.5, .16); b('taiko', P['I16'], .7); b('prato', P['I16'], .3); n('pizz', 38, P['I18'] + 1.47, .5, .40)
    # vitoria
    a, z = P['J1'], P['J2'] - .04; q = (z - a) / 4; b('prato', a, .34); [ac('metais', H, a + k * q, d * q, .15) for k, d, H in ((0, .9, (50, 57, 62, 66)), (1, .45, (50, 57, 62, 66)), (1.5, .45, (52, 57, 64, 69)), (2, 1.8, (50, 57, 66, 74)))]; [b('taiko', a + k * q, .5) for k in (0, 1, 1.5, 2)]; [b('caixa', a + k * q / 2, .2) for k in range(8)]
    g = B['J2'][0]; ac('metais', (26, 38, 45), g, .9, .15); [n('curto', 50 + (0, 3, 7, 12)[i % 4], g + .4 + i * .13, .12, .12) for i in range(18)]
    # Will dorme: a cancao de ninar da primeira historia
    a = P['J3']; [n('caixinha', m, a + .05 + i * .25, .5, .19, np.sin(i) * .3, .8) for i, m in enumerate((74, 81, 79, 78, 76))]; ac('cordas', (62, 66, 69), a, 1.4, .05); g = B['J4'][0]; n('pizz', 38, g + .62, .5, .34); n('caixinha', 74, g + .86, .5, .16, .2, .8)
    # e tu?
    a, z = P['J5'], P['J7']; travessa(a, z, 1, (Dm,), 1.0); ac('coro', (62, 65, 69, 74), P['J6'], 1.3, .13, .7); tema('caixinha', P['J6'], .18, .13, 0, 7); a = P['J7']; travessa(a, a + .52, 1, (Gm,), .0); n('pizz', 50, a + .05, .5, .34); n('pizz', 57, a + .27, .5, .30); luz2 = F('e3', 2) + .42; ac('tremulo', (50, 57, 61), luz2 + .5, 1.50, .08); [b('taiko', luz2 + .45 + i * .55, .22 + i * .12) for i in range(3)]


VOLUMES = (.54, .80, .30)
