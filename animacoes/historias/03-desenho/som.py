"""Trilha e efeitos da historia 03. Tudo que nasce do lapis tem som de RISCO + POP. O tema tem cinco notas (uma por pata do Torto).
O Rabisco canta o mesmo tema, em menor e SEM a ultima nota: ela so aparece quando o sorriso dele e desenhado.
P['X1'] = inicio do plano; F('n2', 1) = inicio do pedaco de legenda; B = golpes do plano, V = chicotes, FIM = fim do plano."""
from som import *  # noqa: F401,F403
B, V, FIM = {}, [], {}
LIMPA = [('n1', 1, .5), ('n1', 2, .42), ('n2', 1, .5), ('d2', 0, .45), ('e1', 2, .5), ('g2', 0, .5), ('r3', 1, .5), ('r5', 0, .5), ('r5', 1, .45), ('r6', 0, .45), ('r7', 0, .45), ('t1', 0, .5), ('t1', 1, .45), ('t2', 1, .42), ('t4', 1, .5), ('u1', 1, .5), ('u3', 1, .42), ('u4', 0, .5), ('v2', 0, .5), ('v2', 1, .55)]
MOTE, MOTE_M = (69, 72, 74, 72, 77), (68, 72, 73, 72, 77)


def efeitos(M, P, F):
    f, amb = M.fx, M.ambiente
    sn = lambda i: np.sin(i * 2.1) * .6
    mur, fes, pan = torcida(20., 'murmurio'), torcida(20., 'festa', 31), torcida(20., 'panico', 32)
    abafa = lambda x, c=420: passa(x, None, c)
    tn = tt(12.); grilo = lambda f0, r, s: osc(f0, 12.) * np.clip(np.sin(TAU * 31 * tn), 0, 1) * (np.sin(TAU * r * tn + s) > .15) * .10
    noite = grilo(4350, 1.7, 0) + .6 * grilo(3890, 1.3, 2) + passa(ruido(12., 93), 90, 420) * .20
    vento = passa(ruido(16., 97), 180, 900); vento = norma(vento * (.6 + .4 * np.sin(TAU * .31 * tt(16.))))
    chove = norma(passa(ruido(18., 96), 700, 7000) + .5 * passa(ruido(18., 98), 200, 900))
    tp = tt(16.); passaros = norma(sum(osc(fq + 420 * np.sin(TAU * 11 * tp + i), 16.) * np.clip(np.sin(TAU * r * tp + i * 2), 0, 1) ** 6 * (np.sin(TAU * r * .23 * tp + i) > 0) for i, (fq, r) in enumerate(((3300, 1.9), (4100, 1.3), (2700, .8)))))
    cidade = norma(passa(ruido(16., 61), 60, 500) + .06 * passaros)

    def voz_(d, f0, forma, s=5, sopro=.25):
        x = signal.sawtooth(TAU * np.cumsum(curva(d, *[(a * d, q) for a, q in f0])) / SR) + ruido(d, s) * sopro; y = sum(passa(x, a * .82, a * 1.2) * v for a, v in forma); u = tt(d) / d; return norma(y * np.sin(np.pi * np.clip(u, 0, 1) ** .7) ** .8)
    late = lambda s=1, k=1.25: norma(voz_(.12, ((0, 560 * k), (.3, 720 * k), (1, 330 * k)), ((900 * k, 1), (1900 * k, .8), (2900, .5)), s, .9))  # latido de papel
    gane = lambda s=3: norma(voz_(.42, ((0, 900), (.3, 1250), (1, 620)), ((1200, 1), (2300, .6)), s, .3))
    ha = lambda k=1., s=1: norma(voz_(.14, ((0, 260 * k), (.3, 300 * k), (1, 190 * k)), ((780 * k, 1), (1250 * k, .7), (2600, .3)), s, .5))
    risada = lambda n=5, k=1.: junta(*[(ha(k * (1 - i * .03), i + 2) * (1 - i * .10), i * .155) for i in range(n)])
    oh = lambda d=.5, k=1., s=1: norma(voz_(d, ((0, 230 * k), (.4, 300 * k), (1, 210 * k)), ((520, 1), (950, .6), (2500, .2)), s, .35))
    miau = norma(voz_(.55, ((0, 420), (.35, 760), (1, 380)), ((850, 1), (1700, .8), (2700, .4)), 4, .25))

    def risca(d, s=1, peso=1.):
        """lapis correndo no papel: vai e vem de verdade"""
        t = tt(d); g = np.random.default_rng(s); w = np.interp(t, np.linspace(0, d, 12), g.uniform(5, 11, 12)); e = np.abs(np.sin(np.pi * np.cumsum(w) / SR)) ** .7
        return borda(norma(passa(ruido(d, s + 200), 1700, 7500) * e + .35 * passa(ruido(d, s + 201), 500, 1500) * e ** 2), .02, .05) * peso
    def bicho(d, s=1, k=1.):
        """o Rabisco: mil riscos grossos por cima de um ronco"""
        t = tt(d); g = np.random.default_rng(s + 70); w = np.interp(t, np.linspace(0, d, 10), g.uniform(4, 9, 10)); e = np.abs(np.sin(np.pi * np.cumsum(w) / SR)) ** .6
        return borda(norma(passa(ruido(d, s + 210), 260 * k, 2400 * k) * e + 1.1 * ronco(d, 52 * k, s)[:len(t)] + .5 * abafa(ruido(d, s + 211), 160) * 3), .06, .15)
    def nasce(t, v=.4, m=77, pan=0., s=1):
        """o desenho vira de verdade: puxao, pop, sininho e papel"""
        f(chupa(.16, 200, 1400, s), t - .15, v * .5, pan); f(bolha(330 + s * 17 % 90, .13, 3.2), t, v * .8, pan); f(pof(.22, s), t, v * .8, pan); f(sino(hz(m + 12), 1.1, 4), t + .02, v * .42, pan, .6); f(brilho(.7, s, 2600, 9), t + .03, v * .25, pan, .6); f(pano(.18, s + 3), t + .02, v * .45, pan)
    patas = lambda t, n=1, v=.10, pan=0.: [f(clique(900 + 160 * (i % 5), .035), t + (i // 5) * .30 + (i % 5) * .045, v, pan) for i in range(5 * n)]
    come = lambda t, v=.5, n=3: [f(nham(20 + i), t + i * .19, v * (1 - i * .15), sn(i) * .4) or f(caco(.18, 30 + i), t + i * .19, v * .25, sn(i) * .4) for i in range(n)]
    for a, d, l in V: f(vush(d * 1.9, 420, 3000, .5), a - d * .35, .34, .6 * l)

    # ---- a pergunta
    amb(noite, 0, P['A2'] + .3, [(0, .22), (P['A2'], .12)], .05, .1); f(risca(.5, 1), .20, .14, -.2); f(risca(.5, 2), .56, .14, .2); f(aura(1.2, 66), .1, .10)
    a, g = P['A2'], B['A2'][0]; f(campo(.5, 60, 2.2), a, .16); f(chupa(.4), g - .40, .35); f(risca(.4, 3), a + .05, .10); f(shing(1.1, 2100), g, .26, 0, .6); f(sino(hz(89), 2.0, 2.2), g, .16, 0, .8); f(grave(.7, 120, 50, .5, 4), g, .40)
    g = B['A3'][0]; f(golpao(1.1, 23, .1), g, .70); f(explosao(1.4, 3), g, .22); f(brilho(2.2, 4, 2200, 40), g, .26, 0, .7); f(vush(.9, 500, 4200, .3), g, .36)
    [f(bolha(380 + 45 * (i % 7), .11, 2.8), g + .06 + i * .075, .17, sn(i)) for i in range(14)]; [f(risca(.35, 10 + i), g + .1 + i * .55, .10, sn(i)) for i in range(3)]; f(late(1), g + .55, .16, .4); f(late(2), g + .72, .14, .4)
    # ---- ontem: a nota quatro e a mesa
    a, b2, b3, b4, b5 = (P[f'B{i}'] for i in range(1, 6)); amb(mur, a, b5, [(a, .10), (b2, .06), (b4, .04)], .1, .1); f(tique(), a + .4, .10); f(tique(), a + .9, .10); f(oh(.6, .8), a + .85, .08, -.2)
    f(pano(.35, 6), b2 + .02, .24); f(risca(.30, 5), B['B2'][0] - .28, .30); f(golpao(.6, 40, .1), B['B2'][0], .60); f(pof(.3, 9), B['B2'][0], .4); f(rangido(.5, 4), b3 + .1, .10)
    [f(risca(.24, 14 + i), b4 + q, .26, sn(i) * .5) for i, q in enumerate((.20, .43, .66))]; f(pof(.2, 11), b4 + .64, .3); [f(risada(6, k), b5 + q, .17, u, .15) for q, k, u in ((.0, 1.05, -.5), (.12, .9, .5), (.30, 1.25, .1), (.42, .8, -.2))]
    # ---- a noite do lapis
    c1, c2, c3, c4 = (P[f'C{i}'] for i in range(1, 5)); amb(noite, c1, c4 + .1, [(c1, .26), (c3, .20), (c4, .10)], .15, .15); [f(risca(.4, 20 + i), c1 + .05 + i * .45, .10) for i in range(2)]; f(oh(.8, .7, 3), c1 + .35, .07); f(risca(.7, 24), c2 + .12, .18); f(pano(.5, 8), c2 + .9, .12)
    f(chupa(.9, 60, 700), c3 + .15, .20); f(aura(1.3, 74), c3 + .3, .24); f(shing(1.1, 2600), c3 + .35, .14, .2, .7); f(brilho(1.2, 9, 2600, 18), c3 + .45, .16, .2, .7); f(late(4, 1.4) * .7, c3 + 1.12, .07, -.3, .5)
    amb(passaros, c4 + .15, P['M2'], [(c4 + .15, 0), (c4 + .4, .10), (P['M2'], .03)], .1, .1); f(vush(.7, 300, 3000, .4), c4 + .05, .26); f(shing(.9, 2300), c4 + .42, .12); f(pano(.3, 2), c4 + .45, .22); f(oh(.35, 1.2, 2), c4 + .5, .12)
    # ---- o pao, a borracha
    m = {i: P[f'M{i}'] for i in range(1, 16)}; f(risca(.55, 31), m[1] + .05, .20); f(risca(FIM['M2'] - m[2] - .05, 32), m[2] + .02, .32, .15); nasce(B['M3'][0], .52, 72, 0, 3); f(aura(.8, 80), m[3] + .05, .14); f(vush(.35, 700, 2200, .4), m[4] + .02, .24); f(oh(.3, 1.3, 4), m[4] + .10, .12)
    g = B['M5'][0]; f(sino(1750, .5, 9), g, .20, .2); f(clique(700, .05), g, .4, .2); f(pof(.2, 6), g, .35, .2); f(bolha(260, .22, .6), g + .16, .12); f(vush(.25, 700, 2400, .4), m[6] + .05, .16); [f(nham(5 + i), m[6] + .45 + i * .16, .24) for i in range(4)]
    g = B['M7'][0]; f(junta(*[(rangido(.16, 40 + i), i * .10) for i in range(5)]), g, .26); f(bolha(500, .3, .4), g, .26); f(golpao(.4, 50, .1), g, .34); f(oh(.6, .75, 6), g + .1, .16); [f(pof(.1, 50 + i), g + .25 + i * .16, .12, sn(i)) for i in range(5)]
    # ---- um tenis, a cadeira de tres pernas, e as pecas
    f(risca(FIM['M8'] - m[8] - .1, 33), m[8] + .03, .32, .1); f(vush(.4, 500, 1800, .5), m[9] + .08, .18); g = B['M10'][0]; f(golpao(.7, 24, .1), g, .60); f(pof(.25, 8), g, .5); f(bolha(300, .2, .5), g + .06, .22); f(pof(.18, 18), g + .42, .32); f(rangido(.2, 12), g + .5, .12); f(oh(.4, .8, 5), g + .62, .12)
    nasce(m[11] + .05, .42, 74, .3, 5); f(rangido(.35, 14), m[12] + .02, .26, .2); f(vush(.3, 1200, 300, .5), m[12] + .24, .26); g = B['M12'][0]; f(golpao(1.0, 26, .4), g, .85); f(entulho(.7, 14, 9), g + .03, .28); f(pof(.4, 12), g, .5); [f(sino(hz(k), .5, 6), g + .22 + i * .13, .09, sn(i)) for i, k in enumerate((88, 91, 93, 91))]
    [nasce(m[13] + .02 + i * .13, .26, (72, 74, 77, 79, 81)[i], (-.6, -.3, 0, .3, .6)[i], 7 + i) for i in range(5)]; f(risca(.8, 36), m[13] + .3, .14); f(miau, m[14] + .30, .42, 0, .3); f(golpao(.5, 21, .1), B['M15'][0], .45); f(bolha(420, .3, .5), m[15] + .95, .16)
    # ---- o Torto
    d = {i: P[f'D{i}'] for i in range(1, 8)}; f(pano(.35, 21), d[1] + .1, .20); f(aura(1.6, 70), d[1] + .4, .18); amb(vento, d[1], d[3], [(d[1], .0), (d[3] - .1, .10)], .2, .05); [f(late(7 + i, 1.5) * .6, d[2] + .42 + i * .16, .12, 0, .5) for i in range(2)]; f(subida(1.0, 120, 1300), d[3] - 1.05, .16); f(chupa(.5), d[3] - .50, .40)
    g = B['D3'][0]; f(golpao(1.2, 25, .1), g, .85); f(explosao(1.2, 6), g, .20); nasce(g + .01, .60, 77, .1, 9); f(brilho(1.8, 14, 2200, 30), g, .24, 0, .7); f(late(11), g + .20, .34, .3); f(late(12), g + .38, .30, .3); f(pof(.25, 14), g + .43, .4, .2); [f(bip(660 + i * 110, .05), g + .52 + i * .10, .10, .2) for i in range(5)]; patas(g + .5, 1, .18, .2)
    f(bolha(240, .2, 2.0), d[4] + .1, .16); f(bolha(300, .16, 2.2), d[4] + .4, .14); f(clique(1200), d[4] + .55, .2); f(clique(1000), d[4] + .68, .2); f(late(13), d[4] + .95, .22, .1)
    pr = junta(*[(vush(.10, 500, 1100, .5) * .8, i * .085) for i in range(20)]); f(pr, d[5] + .15, .22, .3); f(subida(1.1, 90, 420), d[5] + .3, .12); f(gane(3), d[5] + .8, .14, .3); f(oh(.5, 1.1, 7), d[5] + 1.1, .12, -.3)
    [f(late(15 + i), d[6] + .12 + i * .27, .26, sn(i) * .5) for i in range(4)]; patas(d[6] + .2, 5, .14); f(risada(4, 1.3), d[6] + 1.3, .12, -.2); g = B['D7'][0]; f(vush(.4, 500, 2400, .5), g - .34, .28); f(golpao(.8, 27, .1), g, .60); f(pof(.35, 15), g, .5); [f(nham(40 + i) * .8, g + .18 + i * .13, .22, .1) for i in range(6)]; f(risada(6, 1.35), g + .3, .20, -.1); f(late(21), g + 1.25, .24, .3)
    # ---- choveu? sol. prova? dez
    e = {i: P[f'E{i}'] for i in range(1, 14)}; amb(chove, e[1], e[3] + .9, [(e[1], .36), (e[2], .30), (e[3], .30), (e[3] + .5, 0)], .05, .1); f(trovao(1.6, 14), e[1] + .15, .24, -.3); f(gane(5), e[1] + .35, .12, .3); f(risca(FIM['E2'] - e[2] - .1, 41), e[2] + .05, .30); nasce(e[3] + .04, .5, 79, 0, 11); f(vush(.8, 260, 3600, .4), e[3] + .02, .34); f(brilho(1.6, 21, 2400, 22), e[3] + .1, .20, 0, .7); g = B['E3'][0]; f(clique(1500, .06), g, .5); f(shing(.9, 2700), g + .02, .26, .2, .6); f(pof(.12, 4), g, .35); amb(passaros, e[3] + .7, e[4], .08, .1, .05)
    amb(mur, e[4], e[6], .05, .05, .1); [f(tique(), e[4] + .12 + i * .355, .30 + .03 * i) for i in range(6)]; f(coracao(), e[4] + .5, .24); f(coracao(), e[4] + 1.25, .30); f(risca(FIM['E5'] - e[5] - .05, 42), e[5] + .02, .36); f(queda(.42, 1500, 260), e[6] - .06, .20); g = B['E6'][0]; f(golpao(1.7, 28, .7), g, .95); f(explosao(1.6, 7), g, .30); f(entulho(1.2, 30, 11), g + .08, .34); f(oh(.6, 1.35, 9), g + .16, .24, .3); f(sino(hz(89), 1.2, 3), g + .55, .14, -.4)
    # ---- roda quadrada
    [f(passo_(16 + i % 5, 105), e[7] + .06 + i * .145, .24, .1) for i in range(7)]; patas(e[7] + .1, 3, .14, -.2); f(oh(.7, 1.15, 10), e[7] + .1, .12); g = B['E8'][0]; nasce(g + .02, .60, 74, 0, 12); f(golpao(.9, 29, .2), g + .02, .6); f(ronco(1.1, 74, 5), g + .35, .20); f(bip(392, .12), g + .75, .14); f(bip(494, .16), g + .75, .12)
    for i in range(1, 8): q = e[9] + (i + .02) / 2.6; q < e[10] and (f(golpao(.55, 60 + i, .3), q, .52, sn(i) * .3), f(rangido(.16, 50 + i), q + .07, .16), f(clique(800, .05), q, .4))
    amb(norma(ronco(4., 66, 8)), e[9], e[10], .14, .05, .1); f(risca(1.3, 43), e[10] + .12, .28, .3); [f(bolha(300 + i * 45, .11, 2.4), e[10] + .22 + i * .29, .24, .2 + i * .1) for i in range(5)]; f(late(24), e[10] + 1.45, .18, .1)
    amb(norma(ronco(5., 92, 9)), e[11], e[13], .10, .1, .15); f(vush(2.2, 380, 900, .4), e[11] + .02, .24); [f(vush(.3, 700, 1500, .5), e[11] + .15 + i * .36, .08, sn(i)) for i in range(8)]; f(risada(4, 1.3), e[11] + .3, .14); f(sino(1900, .5, 8), e[11] + 1.1, .10, -.3); [f(tique(), e[12] + .1 + i * .4, .12) for i in range(3)]; f(shing(.8, 2400), e[12] + .32, .10); f(giz(1.0), e[13] + .1, .24, -.1); f(sino(hz(84), 1.2, 3), e[13] + .7, .12, .3)
    # ---- a cidade em fila
    g_ = {i: P[f'G{i}'] for i in range(1, 8)}; amb(fes, g_[1], g_[2], [(g_[1], .10), (g_[1] + 1.2, .34)], .05, .1); [f(passo_(16 + i % 5, 80 + i % 3 * 12), g_[1] + .1 + i * .085, .14, sn(i)) for i in range(22)]; f(gane(8), g_[1] + .75, .12, .3); amb(fes, g_[2], g_[5], .09, .1, .2)
    g = B['G2'][0]; nasce(g, .5, 72, 0, 13); f(golpao(1.3, 30, .5), g, .75); f(entulho(1.0, 24, 12), g + .05, .22); f(oh(.5, 1.4, 12), g + .35, .20, -.3); nasce(g_[3] + .05, .4, 76, .2, 14); f(labareda(1.4), g_[3] + .30, .50, .1); f(explosao(1.8, 9), g_[3] + .34, .32); f(vush(1.2, 200, 2600, .7), g_[3] + .35, .34, .1); f(oh(.6, .8, 13), g_[3] + .5, .18, -.4)
    nasce(g_[4] + .62, .5, 77, .3, 15); [f(coracao(), g_[4] + 1.0 + i * .62, .20) for i in range(2)]; f(oh(.8, 1.25, 14), g_[4] + .85, .20, -.3); f(sino(hz(89), 1.2, 3), g_[4] + 1.1, .10)
    z = g_[6]; amb(mur, g_[5], z, [(g_[5], .12), (z - .6, .12), (z, .02)], .1, .1); [f(risca(.32, 60 + i), g_[5] + .02 + i * .36, .22, -.2) for i in range(12)]; [f(bolha(330 + 30 * (i % 6), .10, 2.8), g_[5] + .04 + i * .32, .17, -.5 + .08 * i) for i in range(12)]; amb(noite, z - 1.4, P['R7'], [(z - 1.4, 0), (z - .4, .16), (P['R1'], .24), (P['R5'], .20), (P['R5'] + .2, .05), (P['R7'], .0)], .2, .1)
    f(oh(.9, .65, 15), z + .25, .10); f(ronco(.8, 70, 7), z + .7, .08); f(risca(FIM['G7'] - g_[7] - .1, 72, 1), g_[7] + .08, .26); f(campo(2.6, 44, 1.3), g_[7] + .5, .24); f(bicho(1.8, 1, .8), g_[7] + 1.3, .16)
    # ---- o rabisco
    r = {i: P[f'R{i}'] for i in range(1, 10)}; f(risca(.65, 73), r[1], .30, -.2); f(risca(1.1, 74), r[2] + .02, .40, .1); f(bicho(1.7, 2, 1.5), r[2] + .6, .22, .1); [f(clique(1700, .02), r[2] + .1 + i * .07, .07, sn(i)) for i in range(14)]; patas(r[3] + .02, 1, .14, -.4); f(bolha(420, .22, 1.8), r[3] + .52, .18, -.3); f(bolha(500, .2, .6), r[3] + 1.05, .12, -.3); f(bicho(.5, 3, 1.9), r[3] + .75, .16, .4)
    f(bicho(.9, 4, 1.3), r[4] + .05, .20); f(norma(bicho(.8, 5, .8)), r[4] + .82, .46); f(rangido(.5, 60), r[4] + .85, .18); f(bicho(.8, 6, 1.6), r[5] + .02, .20, -.4); f(chupa(.9, 90, 900, 4), r[6] + .02, .46); f(brilho(.8, 30, 1600, 12), r[6] + .1, .12, .4); g = B['R6'][0]; f(golpao(.8, 31, .2), g, .6); f(bicho(1.1, 7, .9), g + .02, .40); f(avesso(sino(hz(80), .8, 4)), r[6] + .1, .14, .4)
    f(chupa(1.05, 60, 800, 5), r[7] + .02, .50); f(bicho(1.1, 8, .75), r[7] + .02, .30); f(avesso(brilho(1.0, 31, 2200, 18)), r[7] + .02, .18); f(vush(1.0, 2400, 200, .6), r[7] + .08, .26); f(chupa(1.6, 50, 1000, 6), r[8] + .02, .55); f(bicho(1.7, 9, .62), r[8] + .02, .36); f(avesso(sino(hz(89), 1.4, 2)), r[8] + .05, .14, 0, .6); f(queda(1.3, 1100, 140), r[8] + .25, .14); f(golpao(1.2, 32, .4), r[8] + 1.38, .7)
    amb(vento, r[7] + .5, P['T4'], [(r[7] + .5, 0), (r[9], .14), (P['S7'], .10), (P['T1'], .14), (P['T3'], .08), (P['T4'], .05)], .2, .1); amb(pan, r[9], P['S1'], [(r[9], .16), (r[9] + 1.6, .30), (P['S1'], .06)], .05, .1); [f(golpao(1.4, 33 + i, .5), r[9] + .02 + i * .75, .62 + i * .06) for i in range(4)]; f(bicho(2.4, 10, .5), r[9] + .1, .34); [f(passo_(16 + i % 5, 95), r[9] + .5 + i * .09, .16, sn(i)) for i in range(22)]
    # muro, jaula, heroi
    s = {i: P[f'S{i}'] for i in range(1, 9)}; f(risca(.55, 80), s[1] + .02, .34, -.2); g = B['S1'][0]; nasce(g, .5, 74, 0, 16); f(golpao(1.2, 34, .7), g, .75); g = B['S2'][0]; f(vush(.5, 300, 1600, .8), g - .40, .40); M.corta(g - .10, g, .1); f(golpao(1.8, 35, .8), g, .95); f(entulho(1.2, 40, 13), g + .02, .55); f(bicho(1.3, 11, .7), g, .40); come(g + .22, .62, 4)
    f(queda(.45, 1800, 300), s[3] - .02, .18); g = B['S3'][0]; f(golpao(1.4, 36, .3), g, .85); [f(sino(q, 1.4, 4), g + .01, .13, 0, .4) for q in (331, 517, 743, 1190)]; f(bicho(.6, 12, .9), g + .1, .20); g = s[4] + .95; f(junta(*[(chupa(.22, 200, 1200, i) * .8, i * .11) for i in range(7)]), s[4] + .02, .30); [f(sino(1190 - i * 90, .3, 9), s[4] + .06 + i * .11, .10, sn(i)) for i in range(7)]; f(ronco(.75, 62, 11) , g, .75); f(norma(voz_(.6, ((0, 95), (.4, 70), (1, 110)), ((420, 1), (800, .6)), 7, .6)), g, .50)
    g = B['S5'][0]; nasce(g + .01, .6, 77, 0, 17); f(golpao(1.4, 37, .2), g, .85); f(shing(1.2, 1900), g + .05, .22, 0, .5); f(vush(.6, 500, 2600, .4), g + .4, .20, .4); tc = F('r7', 2) - .10; f(bicho(.8, 13, .55), s[6] + .05, .50); f(bolha(900, .4, .35), s[6] + .28, .20); f(oh(.5, 1.7, 16), tc - .02, .24, .2); f(vush(.5, 400, 3000, .4), tc, .34, .2); [f(passo_(16 + i % 5, 120), tc + .06 + i * .10, .32 * exp_(i), .2 + i * .04) for i in range(12)]; f(rangido(.3, 71), tc + 1.0, .08, -.4)
    n_ = FIM['S7'] - s[7]; f(risca(n_ - .1, 82), s[7] + .02, .32); [f(tique(2300 + 25 * i), s[7] + .02 + (n_ - .4) * (i / 26) ** .8, .10 + .004 * i, sn(i) * .3) for i in range(27)]; f(bolha(700, .5, .3), s[8] + .55, .20); f(zap(.12, 5), s[8] + .6, .06, .3); f(zap(.10, 6), s[8] + 1.05, .05, .3); f(bicho(1.6, 14, .5), s[8] + .5, .18)
    # ---- pra cima de ti; o Torto pula
    t = {i: P[f'T{i}'] for i in range(1, 16)}; f(bicho(1.2, 15, .5), t[1], .50); [f(golpao(1.3, 38 + i, .5), t[1] + .05 + i * .24, .45 + i * .12) for i in range(4)]; f(gane(9), t[1] + .4, .10, .3); f(bicho(1.3, 16, .7), t[2], .55); f(subida(1.1, 60, 700), t[2], .22); f(oh(.7, 1.5, 17), t[2] + .15, .22); f(chupa(.4), t[3] - .38, .40)
    f(campo(1.0, 40, .8), t[3] + .02, .26); [f(coracao(), t[3] + .08 + i * .42, .55) for i in range(2)]; f(late(30, 1.1), t[4] + .02, .42, -.3, .4); f(vush(1.5, 160, 700, .5), t[4] + .05, .40); f(coracao(), t[4] + .30, .40); f(aura(.9, 60), t[4], .16); f(vush(.7, 300, 2000, .6), t[5] + .05, .36); f(late(31, 1.1), t[5] + .30, .30, .1)
    g = B['T5'][0]; M.corta(g - .04, g + .02, .05); f(golpao(1.7, 43, .3), g, 1.0); f(grave(1.9, 90, 26, .5, 2), g, .7); M.corta(g + .55, t[8] - .02, .10); f(rangido(1.0, 80), t[6] + .35, .05, 0, .8); f(coracao(), t[6] + .6, .26); f(coracao(), t[7] + .1, .20); f(oh(.4, 1.25, 18) * .5, t[7] + .32, .09, 0, .6); f(bolha(1300, .10, .5), t[7] + 1.0, .10, 0, .8); amb(vento, t[6], t[12], [(t[6], .10), (t[8], .07), (t[10], .0)], .3, .1)
    # ---- o toco, a borracha, a ideia
    [f(clique(1500 + 120 * (i % 2), .03), t[8] + .02 + .70 * (1 - (1 - i / 9) ** 1.9), .34 * (1 - i * .06), -.5 + i * .06, .4) for i in range(10)]; [f(zap(.08, 20 + i), t[8] + .85 + i * .3, .04) for i in range(2)]; f(aura(1.4, 88), t[8] + .3, .07); f(sino(hz(84), 1.6, 2.4), t[9] + .15, .10, .2, .8); f(coracao(), t[9] + .5, .22)
    f(bolha(300, .2, 2.4), t[10] + .05, .26); f(rangido(.18, 90), t[10] + .12, .16); f(bolha(500, .25, 1.6), t[10] + .38, .16, .3); f(junta(*[(passa(ruido(.13, 300 + i), 300, 2200) * np.sin(np.pi * tt(.13) / .13) * 2, i * .178) for i in range(7)]), t[11] + .05, .22); [f(gane(10 + i) * .7, t[11] + .55 + i * .35, .13) for i in range(2)]; g = B['T11'][0]; f(risca(.25, 90), g - .15, .34); f(norma(np.sign(osc(155, .38)) * .5 + np.sign(osc(147, .38)) * .5), g, .16); f(golpao(.7, 44, .1), g, .5)
    g = B['T12'][0]; f(sino(hz(89), 2.2, 2), g, .24, 0, .8); f(shing(1.0, 2500), g, .18, 0, .6); f(brilho(1.4, 40, 2600, 18), g + .05, .18, 0, .7); f(oh(.35, 1.25, 19), g + .1, .12); t62 = F('t6', 1); [f(risca(.17, 100 + i), t[13] + .02 + i * .18, .28, sn(i) * .5) for i in range(4)]; [nasce(t62 + .04 + i * .27, .30, (69, 72, 74, 72)[i], (-.4, .4, -.4, .4)[i], 18 + i) for i in range(4)]
    f(bicho(.7, 17, .6), t[14] + .05, .14); f(oh(1.2, .35, 20), t[15] + .1, .12, 0, .5); [f(sino(hz(m_), 1.2, 3), t[15] + q, .12, u, .7) for q, m_, u in ((.35, 80, -.4), (.60, 84, .4), (.95, 85, 0))]
    # ---- terminou
    u = {i: P[f'U{i}'] for i in range(1, 17)}; [f(passo_(16 + i % 5, 100), u[1] + .05 + i * .20, .34) for i in range(9)]; f(aura(1.7, 82), u[1] + .1, .18); f(vush(1.0, 250, 2600, .45), u[2] - .05, .42); f(shing(1.2, 2200), B['U2'][0], .22, 0, .6); f(brilho(1.1, 44, 2400, 18), u[2] + .1, .18, 0, .6)
    f(risca(1.95, 110), u[3] + .10, .44, .1); f(aura(2.0, 90), u[3] + .05, .20); f(brilho(1.8, 45, 2800, 22), u[3] + .15, .16); f(risca(.26, 111), u[4] + .06, .36, .3); nasce(u[4] + .36, .46, 72, .3, 22); f(bolha(420, .14, 2.4), u[4] + .42, .26, -.3); [f(clique(1100 + i * 150), u[4] + .87 + i * .10, .22) for i in range(2)]; f(risca(.75, 112), u[5] + .10, .42); f(subida(.8, 220, 880), u[5] + .05, .10); f(sino(hz(89), 2.0, 2.2), u[5] + .88, .22, 0, .8); f(brilho(1.0, 46, 2600, 16), u[5] + .88, .18, 0, .7)
    [f(clique(1000 + (i % 2) * 200), u[6] + .28 + q, .22) for i, q in enumerate((0, .10, .20, .30))]; f(bolha(260, .4, 1.5), u[6] + .75, .16, -.2); f(oh(.5, .55, 21), u[6] + .8, .16, -.2); f(risada(3, 1.3), u[6] + .95, .10, .4); f(bolha(1300, .10, .5), u[7] + .7, .10, -.4, .8); f(bolha(1500, .10, .5), u[7] + .82, .08, .4, .8); f(oh(.7, .6, 22) * .6, u[7] + .15, .10, 0, .6)
    f(subida(2.3, 110, 880), u[8] + .2, .12); f(brilho(2.4, 47, 1800, 44), u[8] + .3, .24, 0, .7); [f(bolha(300 + 40 * (i % 7), .12, 2.4), u[8] + .35 + i * .16, .12, sn(i)) for i in range(13)]; f(oh(.8, .7, 23), u[8] + 1.7, .20); f(chupa(.98, 60, 900, 9), u[9], .60); f(rangido(.7, 91), u[9] + .25, .16)
    g = B['U10'][0]; M.corta(g - .06, g, .1); f(golpao(1.8, 45, .1), g, 1.0); f(explosao(2.4, 12), g, .46); f(brilho(3.0, 48, 1800, 70), g, .36, 0, .8); f(vush(1.6, 240, 4200, .3), g + .02, .56); [f(sino(hz(k), 1.6, 2.4), g + .05 + i * .06, .13, sn(i), .7) for i, k in enumerate((77, 81, 84, 89, 93, 96, 101))]; [f(bolha(320 + 40 * (i % 7), .11, 2.8), g + .1 + i * .07, .15, sn(i)) for i in range(16)]
    f(vush(1.0, 260, 3000, .5), u[11] + .02, .42); [f(bolha(360 + 35 * (i % 6), .10, 2.6), u[11] + .15 + i * .065, .16, sn(i)) for i in range(12)]; amb(fes, u[11] + .3, u[13], [(u[11] + .3, 0), (u[12], .34), (u[13] - .1, .30)], .1, .15); f(vush(.7, 300, 3400, .5), u[12] + .02, .34, -.4)
    g = u[13] + .34; f(bicho(.3, 18, 1.8), g - .28, .24); f(pof(.35, 30), g, .7); f(bolha(180, .22, 3.6), g, .55); f(vush(.55, 400, 2600, .5), g + .02, .36); f(late(40), g + .26, .36, .1); f(late(41), g + .44, .32, .1); f(pof(.4, 31), u[14] + .02, .55); f(risada(5, 1.3), u[14] + .2, .18, -.2); [f(nham(60 + i) * .7, u[14] + .5 + i * .14, .16, .1) for i in range(5)]; [f(late(42 + i), u[14] + 1.25 + i * .17, .20, .2) for i in range(2)]
    amb(fes, u[15], P['V1'] + .1, [(u[15], .10), (u[16], .26), (P['V1'] - .2, .20)], .2, .2); amb(passaros, u[15], P['V1'], .07, .2, .1); f(shing(1.4, 1500), u[15] + .1, .14, 0, .7); [f(sino(hz(k), 1.4, 3), u[15] + .1 + i * .12, .10, sn(i), .7) for i, k in enumerate((77, 79, 81, 84, 86, 89, 91))]; [f(late(45 + i), u[16] + .4 + i * .7, .16, sn(i)) for i in range(3)]; f(oh(.6, .6, 24), u[16] + 1.0, .16)
    # ---- cinco. uma pra cada pata
    v = {i: P[f'V{i}'] for i in range(1, 10)}; amb(mur, v[1], v[5], .05, .1, .1); f(pano(.3, 41), v[1] + .15, .20); f(risca(.34, 120), v[2] + .08, .36, -.2); f(risca(.58, 121), v[2] + .64, .36, .2); g = B['V3'][0]; f(golpao(1.0, 46, .1), g, .6); f(sino(hz(89), 1.4, 3), g + .02, .18, 0, .6)
    for i in range(5): q = v[4] + .16 + i * .22; f(pof(.16, 50 + i), q, .5, -.5 + i * .25); f(clique(420, .06), q, .45, -.5 + i * .25); f(bolha(260 + 40 * i, .09, 2.), q, .22, -.5 + i * .25)
    amb(fes, v[5], v[6], [(v[5], .52), (v[6] - .2, .36)], .03, .15); f(late(50), v[5] + .12, .30, .3); f(late(51), v[5] + .34, .28, .3); f(late(52), v[5] + .95, .26, .3); f(risada(6, 1.3), v[5] + .4, .18, -.3); [f(pof(.07, 70 + i), v[5] + .1 + i * .09, .14, .6) for i in range(13)]
    # ---- sem lapis
    amb(noite, v[6], P['Z1'], [(v[6], .30), (v[8], .22), (B['V9'][0], .10)], .1, .1); [f(norma(ronco(1.0, 58, 20 + i)) * .8, v[6] + .05 + i * 1.35, .10, 0, .3) for i in range(3)]; f(sino(hz(93), .9, 5), v[7] + .5, .07, .2, .8); f(oh(.9, .65, 25), v[7] + .9, .06); f(risca(FIM['V8'] - v[8] - .06, 130), v[8] + .03, .26, .1); f(risca(.72, 131), v[9] + .02, .28, .1); f(aura(1.6, 84), v[8] + .1, .10); patas(v[8] + .1, 1, .08, -.2)
    g = B['V9'][0]; nasce(g, .60, 77, .3, 30); f(golpao(.8, 47, .1), g, .5); f(late(60, 1.7), g + .32, .24, .4); f(late(61), g + .62, .26, -.4); f(late(62, 1.7), g + .92, .20, .4); [f(coracao(), g + .35 + i * .6, .22) for i in range(3)]; [f(sino(hz(k), 1.2, 3), g + .3 + i * .16, .08, sn(i), .8) for i, k in enumerate((89, 93, 96, 98, 101))]
    # ---- e tu?
    z1, z2, z3, z4 = (P[f'Z{i}'] for i in range(1, 5)); amb(cidade, z1, z4, .10, .05, .1); f(late(63), z1 + .45, .16, .4); f(aura(1.6, 78), z2 + .02, .16); f(bolha(330, .2, 2.6), z2 + .10, .30); f(brilho(1.6, 50, 2600, 20), z2 + .1, .16, 0, .7); [f(bolha(380 + 40 * (i % 6), .10, 2.4), z2 + .25 + i * .18, .10, sn(i)) for i in range(7)]; f(risca(.45, 140), z3 + .02, .34); nasce(z3 + .47, .34, 79, 0, 31); f(late(64), z3 + .75, .20, .4); f(late(65, 1.7), z3 + .92, .16, -.4)
    amb(noite, z4, FIM['Z4'], .24, .1, .3); f(vush(.6, 2400, 300, .3), z4 - .05, .22); f(shing(1.3, 2600), z4 + .5, .10, -.2, .7); f(aura(1.6, 74), z4 + .4, .14); f(sino(hz(93), 1.8, 2.4), z4 + 1.05, .08, -.2, .8)


exp_ = lambda i: float(np.exp(-i * .13))


def musica(M, P, F):
    def n(inst, m, t, d=.4, v=.2, pan=0., eco=.35): M.poe('musica', nota(inst, m, round(d, 2)), t, v, pan, eco)
    def b(q, t, v=.3, pan=0., eco=.2, s=0): M.poe('musica', bate(q, s), t, v, pan, eco)
    def ac(inst, ns, t, d, v, eco=.4): [n(inst, m, t, d, v, (i - 1) * .18, eco) for i, m in enumerate(ns)]
    def mote(inst, t, q, v, oit=0, ate=5, menor=False, eco=.5): [n(inst, m + oit, t + i * q, q * (.95 if i < 4 else 2.4), v, np.sin(i * 1.9) * .3, eco) for i, m in enumerate((MOTE_M if menor else MOTE)[:ate])]
    Fa, Do, Re, Sib, Sol = (41, 45, 48), (36, 40, 43), (38, 41, 45), (34, 38, 41), (43, 46, 50); Fm, Db, Dod, Bbm = (41, 44, 48), (37, 41, 44), (36, 40, 43), (34, 37, 41)
    def passeio(t0, t1, comp, acs, v=1., mar=True, cinco=False):
        """musica de aprontar: pizzicato, estalo de dedo, marimba. cinco = compasso de cinco, o passo do Torto"""
        N = 5 if cinco else 4; q = (t1 - t0) / comp / N
        for c in range(comp):
            H = acs[c % len(acs)]; t = t0 + c * N * q; w = H[0]
            for k, i in (((0, 0), (1, 7), (2, 12), (3, 7), (4, 4)) if cinco else ((0, 0), (1.5, 7), (2, 12), (3, 7), (3.5, 9))): n('pizz', w + i, t + k * q, .5, (.34 if k == 0 else .22) * v)
            for k in ((1, 3, 4) if cinco else (1, 3)): b('estala', t + k * q, .15 * v); ac('pizz', [x + 24 for x in H], t + k * q, .3, .11 * v, .3)
            for k in range(N * 2): b('ganza', t + k * q / 2, (.07 if k % 2 else .035) * v, .3)
            if mar: [n('marimba', H[(0, 1, 2, 1, 0, 2)[j]] + 36, t + k * q, .3, .13 * v, -.25) for j, k in enumerate((0, .75, 1.5, 2, 2.75, 3.5))]
    def festa(t0, t1, comp, acs, v=1.):
        """tudo colorido: bumbo, palma, metais e coro em maior"""
        q = (t1 - t0) / comp / 4
        for c in range(comp):
            H = acs[c % len(acs)]; t = t0 + c * 4 * q; n('baixo', H[0], t, 1.8 * q, .30 * v); n('baixo', H[0] + 7, t + 2 * q, 1.6 * q, .24 * v)
            for k in (0, 2, 2.5): b('bumbo', t + k * q, .36 * v)
            for k in (1, 3): b('caixa', t + k * q, .24 * v); b('estala', t + k * q, .20 * v)
            for k in range(8): b('ganza', t + k * q / 2, (.10 if k % 2 else .05) * v, .3)
            ac('metais', [x + 24 for x in H], t, .9 * q, .10 * v); ac('metais', [x + 24 for x in H], t + 1.5 * q, .45 * q, .09 * v); ac('metais', [x + 24 for x in H], t + 2.5 * q, 1.2 * q, .10 * v); ac('coro', [x + 24 for x in H], t, 3.8 * q, .10 * v, .6); ac('cordas', [x + 12 for x in H], t, 3.9 * q, .07 * v)
    def medo(t0, t1, comp, acs, v=1.):
        """o Rabisco anda: tambor grande, corda grossa e raspada"""
        q = (t1 - t0) / comp / 4
        for c in range(comp):
            H = acs[c % len(acs)]; w = H[0]; t = t0 + c * 4 * q; n('baixo', w, t, 3.6 * q, .34 * v)
            for k in (0, 1.5, 2, 3, 3.5): b('taiko' if k in (0, 2) else 'taiko2', t + k * q, (.50 if k == 0 else .34) * v, -.1, .3, int(k * 2) % 3)
            for k in range(16): n('curto', w + 12 + (0, 7, 12, 7, 3, 7, 12, 8)[k % 8], t + k * q / 4, .16, (.19 if k % 4 == 0 else .12) * v, -.3)
            ac('metais', H, t, 1.7 * q, .12 * v)
    def batida(t, H=Fa, v=1., d=1.4): b('taiko', t, .8 * v); b('prato', t, .34 * v); ac('metais', [H[0]] + [x + 12 for x in H] + [H[0] + 24], t, d, .15 * v); ac('coro', [x + 24 for x in H], t, d, .12 * v, .7)
    # a pergunta: tres notas de caixinha... e o tema inteiro quando tudo vira real
    [n('caixinha', m, .15 + i * .38, .5, .22, np.sin(i) * .4, .8) for i, m in enumerate((81, 84, 86))]; ac('cordas', (53, 60, 65), .02, P['A2'], .05); g = B['A2'][0]; ac('tremulo', (53, 57, 60), P['A2'], g - P['A2'] - .05, .09); ac('coro', (65, 69, 72, 77), g, .75, .15, .8)
    a, z = P['A3'], P['B1'] - .05; batida(a + .02, Fa, .95, .8); festa(a + .02, z, 1, (Fa,), .85); mote('metais', a + .04, .235, .13); mote('caixinha', a + .04, .235, .12, 12)
    # ontem: tudo sem graca
    a, g = P['B1'], B['B2'][0]; [n('pizz', m, a + .12 + i * .42, .5, .24) for i, m in enumerate((53, 52, 50, 48, 46))]; [b('aro', a + .33 + i * .42, .10) for i in range(5)]; n('metais', 41, g, .8, .16); n('metais', 40, g + .42, .7, .13); a = P['B3']; ac('pizz', (50, 53, 57), a + .15, .4, .16); ac('pizz', (48, 52, 55), a + .5, .4, .16); a = P['B4']; [n('marimba', 65 + i * 2, a + .2 + i * .115, .2, .13) for i in range(5)]; [n('marimba', 77 - i, P['B5'] + .08 + i * .13, .2, .11) for i in range(8)]
    # o lapis acorda
    a = P['C1']; ac('cordas', (53, 57, 60), a, 2.0, .06); [n('caixinha', m, a + .15 + i * .34, .5, .17, np.sin(i) * .3, .9) for i, m in enumerate((81, 77, 79, 76, 77, 72))]; a = P['C3']; ac('coro', (61, 65, 68, 73), a + .3, 1.0, .12, .9); mote('caixinha', a + .32, .20, .16, 12, 4, False, .9); a = P['C4']; ac('cordas', (53, 60, 65, 69), a + .2, .8, .10); [n('caixinha', 77 + (0, 4, 7, 12, 16)[i], a + .38 + i * .07, .4, .13) for i in range(5)]
    # manha: aprontando
    a, g = P['M1'], B['M3'][0]; passeio(a + .02, g - .10, 1, (Fa,), .85); batida(g, Fa, .42, .7); passeio(P['M4'], P['M6'], 1, (Do,), .9); passeio(P['M6'], B['M7'][0] - .05, 1, (Re,), .7, False); g = B['M7'][0]; [n('pizz', 57 - i, g + .15 + i * .15, .3, .24) for i in range(5)]; n('metais', 39, g, .8, .13); n('metais', 38, g + .55, .9, .13)
    a, g = P['M8'], B['M10'][0]; passeio(a, g - .06, 1, (Fa,), .9); n('metais', 41, g, .5, .14); [n('pizz', m, g + .62 + k, .4, .26) for k, m in ((0, 60), (.2, 57), (.4, 53), (.7, 41))]; a, g = P['M11'], B['M12'][0]; passeio(a, a + 1.35, 1, (Sib,), .9); ac('tremulo', (46, 49, 52), P['M12'], g - P['M12'] - .04, .10); n('metais', 29, g, .8, .2); n('pizz', 41, g + .55, .5, .3)
    a, z = P['M13'], P['M15']; passeio(a, z - .06, 1, (Fa,), 1.0); [n('marimba', m, a + .06 + i * .13, .3, .17) for i, m in enumerate(MOTE)]; n('pizz', 48, P['M15'] + .30, .5, .26); n('pizz', 47, P['M15'] + .95, .5, .28)
    # nasce o Torto: o tema ganha dono
    a, g = P['D1'], B['D3'][0]; ac('tremulo', (53, 57, 60, 64), a + .3, g - a - .5, .10); [n('caixinha', m, a + .5 + i * .36, .5, .14, .2, .9) for i, m in enumerate((81, 84, 86, 84))]; [b('taiko', g - .95 + i * .22, .2 + i * .08) for i in range(4)]; batida(g, Fa, .9, .9); mote('metais', g + .05, .20, .13, -12); a = P['D4']; z = B['D7'][0]; passeio(a, z - .06, 3, (Fa, Sib, Do), .85, True, True); q = (z - .06 - a) / 15
    mote('caixinha', a, q, .15, 12); mote('marimba', a + 10 * q, q, .16); batida(z, Fa, .55, .8); passeio(z + .02, P['E1'] - .04, 1, (Fa,), .9)
    # chuva e sol
    a, g = P['E1'], P['E3']; ac('cordas', (50, 53, 57), a, g - a - .1, .08); [n('pizz', m, a + .15 + i * .37, .4, .18) for i, m in enumerate((62, 60, 57, 53, 50))]; ac('coro', (60, 65, 69, 72), g + .05, 1.0, .15, .8); ac('cordas', (41, 53, 60, 69), g + .05, 1.8, .09); g = B['E3'][0]; [n('serra', m, g + .16 + k, .22, .20) for k, m in ((0, 41), (.24, 44), (.48, 46), (.72, 47), (.96, 48))]; [b('estala', g + .04 + i * .48, .28) for i in range(4)]
    # a prova
    a, g = P['E4'], B['E6'][0]; ac('tremulo', (50, 53, 56, 59), a + .05, P['E5'] - a - .1, .09); [n('pizz', (62, 61)[i % 2], a + .12 + i * .355, .3, .18) for i in range(6)]; ac('tremulo', (48, 52, 55, 58), P['E5'], g - P['E5'] - .08, .12); batida(g, Fa, .95, 1.3); [n('metais', m, g + .28 + k, d, .13) for k, m, d in ((0, 72, .18), (.22, 72, .18), (.44, 77, .7))]; passeio(g + .98, P['E7'] - .03, 1, (Do,), .7, False)
    # roda quadrada: a musica tambem anda aos trancos... e depois desliza
    a, g = P['E7'], B['E8'][0]; [n('curto', 65 + (0, 1, 3, 4)[i % 4] + i // 4 * 2, a + i * .0795, .1, .13) for i in range(12)]; batida(g, Sib, .55, .7); passeio(g + .35, P['E9'], 1, (Sib,), .75, False)
    for i in range(1, 8): t = P['E9'] + i / 2.6; t < P['E10'] - .1 and (n('pizz', (41, 47, 42, 46, 41, 47, 40)[i - 1], t, .3, .34), b('taiko2', t, .24), n('marimba', (65, 71, 66, 70, 64, 71, 63)[i - 1], t + .19, .2, .13))
    a, z = P['E10'], P['E11']; ac('tremulo', (48, 55, 58, 64), a + .05, z - a - .1, .10); [n('marimba', 60 + i * 2, a + .22 + i * .145, .2, .13) for i in range(10)]; a, z = P['E11'], P['E13']; q = (z - a) / 9
    for c, H in enumerate((Fa, Sib, Do)): n('baixo', H[0], a + c * 3 * q, 2.6 * q, .26); ac('cordas', [x + 24 for x in H], a + c * 3 * q, 2.9 * q, .10); ac('coro', [x + 24 for x in H], a + c * 3 * q, 2.8 * q, .08, .7); [ac('pizz', [x + 24 for x in H], a + (c * 3 + k) * q, .3, .10) for k in (1, 2)]
    [n('caixinha', m, a + k * q, .5, .15, .1, .8) for k, m in ((0, 81), (1, 84), (2, 86), (3, 89), (5, 86), (6, 84), (7, 88), (8, 91))]; a = P['E13']; passeio(a, P['G1'] - .06, 1, (Fa,), .75); n('caixinha', 89, a + .72, .5, .16, .2, .8)
    # a cidade toda
    a, z = P['G1'], P['G2']; passeio(a, z, 1, (Re,), 1.0); [b('caixa', a + .3 + i * .12, .06 + i * .012) for i in range(15)]; g = B['G2'][0]; batida(g, Fa, .7, .9); festa(g + .02, P['G3'], 1, (Fa,), .7); a = P['G3']; ac('tremulo', (46, 50, 53, 58), a, 1.4, .13); [n('metais', 58 + i * 2, a + .36 + i * .13, .14, .11) for i in range(7)]; a = P['G4']; ac('cordas', (53, 57, 60), a, .6, .07); ac('coro', (65, 69, 72, 77), a + .66, 1.9, .13, .8); [n('caixinha', m, a + .70 + i * .2, .5, .15, np.sin(i) * .4, .9) for i, m in enumerate((89, 93, 96, 93, 89, 93, 96, 101))]
    a, z = P['G5'], P['G6']; passeio(a, z, 2, (Fa, Re), .95); [n('marimba', 65 + (0, 4, 7, 9, 12, 9, 7, 4)[i % 8] + (12 if i > 15 else 0), a + (z - a) * i / 32, .15, .10, .3) for i in range(32)]; a = P['G6']; [n('pizz', m, a + .10 + k, .5, .20 - k * .06) for k, m in ((0, 53), (.36, 52), (.80, 50))]; n('caixinha', 81, a + .3, .5, .13); n('caixinha', 77, a + .85, .5, .10)
    # o risco: o mesmo tema, menor, grave e sem a ultima nota
    a, z = P['G7'], P['R1']; ac('tremulo', (41, 44, 48), a + .7, z - a - .5, .08); mote('caixinha', a + .5, .44, .14, 0, 4, True, .9); a, z = P['R1'], P['R3']; ac('tremulo', (29, 41, 44, 49), a, z - a, .11); [b('taiko', a + .7 + i * .40, .14 + i * .05) for i in range(5)]; a = P['R3']; [n('pizz', m, a + .06 + k, .4, .24) for k, m in ((0, 65), (.25, 68), (.5, 72))]; n('pizz', 66, a + 1.1, .5, .22); a = P['R4']; ac('tremulo', (41, 47, 50), a, 1.45, .10); n('baixo', 29, a + .85, .8, .34)
    a, g = P['R5'], B['R6'][0]; [n('pizz', (53, 56, 54, 56)[i % 4], a + .05 + i * .24, .3, .18) for i in range(8)]; ac('tremulo', (41, 44, 47), P['R6'], g - P['R6'], .12); batida(g, Fm, .6, .9); a, z = P['R7'], P['R9']; medo(a, z - .04, 2, (Fm, Db), .85); mote('metais', a + .1, .36, .13, -24, 4, True); ac('coro', (53, 56, 61, 65), P['R8'], z - P['R8'], .14, .7); a, z = P['R9'], P['S1']; medo(a, z - .04, 2, (Fm, Dod), 1.0); mote('metais', a + .05, .42, .15, -24, 4, True)
    # muro, jaula e heroi: cada fanfarra acaba na boca dele
    a, g = P['S1'], B['S1'][0]; ac('tremulo', (48, 52, 55, 58), a, g - a, .11); batida(g, Fa, .6, .6); g = B['S2'][0]; medo(g + .02, P['S3'], 1, (Fm,), 1.0); g = B['S3'][0]; ac('metais', (53, 57, 60, 65), g, .5, .13); b('taiko', g, .5); a = P['S4']; [n('pizz', 60 - i * 2, a + .06 + i * .11, .2, .18) for i in range(7)]; n('metais', 29, a + .97, .5, .16)
    a = B['S5'][0]; batida(a, Fa, .9, .5); festa(a + .02, P['S6'], 1, (Sib,), .8); [n('metais', m, a + .06 + k, d, .17) for k, m, d in ((0, 65, .16), (.2, 65, .16), (.4, 70, .3), (.75, 74, .3), (1.1, 77, .6))]; a, tc = P['S6'], F('r7', 2) - .10; ac('metais', (53, 58, 62), a + .02, .2, .10); [n('metais', 62 - i * 2, a + .22 + i * .09, .1, .11) for i in range(4)]; [n('curto', 77 - (i % 3) - i // 3, tc + .05 + i * .075, .09, .15, .3) for i in range(14)]; n('pizz', 53, tc + 1.2, .5, .28); n('pizz', 41, tc + 1.5, .6, .30)
    a, z = P['S7'], P['S8']; passeio(a, z - .5, 2, (Fa, Re), .65); [n('marimba', 60 + i, a + (z - a - .4) * (i / 24) ** .85, .15, .10, .2) for i in range(24)]; a = P['S8']; [n('pizz', m, a + .10 + k, .5, .28) for k, m in ((0, 48), (.45, 47), (1.0, 41))]; ac('tremulo', (41, 47, 53), a + .55, 1.55, .09)
    # pra cima de ti: tudo... e nada
    a, z = P['T1'], P['T3']; medo(a, z - .10, 2, (Fm, Db), 1.05); ac('coro', (53, 56, 60, 65), a, z - a - .1, .13, .6); n('baixo', 29, P['T3'] + .05, .9, .30); a, g = P['T4'], B['T5'][0]; ac('coro', (61, 65, 68, 73), a, P['T5'] - a, .15, .9); mote('caixinha', a + .06, .19, .20, 0, 4, False, .9); ac('cordas', (49, 56, 61, 65), P['T5'], g - P['T5'] - .05, .13); ac('metais', (49, 53, 56, 61), P['T5'] + .1, g - P['T5'] - .16, .12); b('taiko', g, .8)
    # o silencio: quatro notas da caixinha dele, e a quinta nao vem
    a = P['T6']; M.poe('efeito', nota('caixinha', 81, .5), a + .75, .13, 0, .9); M.poe('efeito', nota('caixinha', 84, .5), a + 1.15, .12, 0, .9); M.poe('efeito', nota('caixinha', 86, .5), a + 1.55, .11, 0, .9); M.poe('efeito', nota('caixinha', 84, .5), a + 2.0, .10, 0, .9)
    a, z = P['T8'], P['T10']; ac('cordas', (53, 56, 60), a + .2, z - a - .3, .06); n('caixinha', 84, P['T9'] + .15, .5, .12, 0, .9); a = P['T10']; [n('pizz', m, a + .08 + k, .4, .20) for k, m in ((0, 60), (.2, 62), (.4, 65), (.75, 68))]; a, g = P['T11'], B['T11'][0]; ac('tremulo', (50, 53, 56, 59), a, g - a - .2, .10); n('metais', 41, g, .5, .14); n('metais', 40, g, .5, .12)
    # entendeu
    a, g = P['T12'], B['T12'][0]; ac('cordas', (48, 55, 58), a, g - a, .07); ac('coro', (65, 69, 72, 77), g, 1.6, .15, .9); ac('cordas', (53, 60, 65, 69), g, 1.9, .10); a = F('t6', 1); ac('cordas', (46, 53, 58, 62), P['T13'], 2.7, .07); [n('pizz', 58, P['T13'] + i * .18, .2, .15) for i in range(4)]; mote('caixinha', a + .04, .27, .19, 0, 4, False, .8)
    a, z = P['T14'], P['U1']; ac('cordas', (41, 48, 53, 56), a, z - a - .1, .08); mote('coro', a + .15, .62, .13, -12, 4, True, .8); ac('tremulo', (48, 52, 55, 58), z - .75, .72, .10)
    # terminar: corrida, risco, e a nota que faltava
    a, z = P['U1'], P['U3']; q = (z - a) / 8; [n('curto', (53, 60, 65, 60, 57, 60, 65, 60)[i % 8] + (2 if i > 15 else 0), a + i * q / 4, .13, .13 + i * .002, .3 * (-1) ** i) for i in range(32)]; [b('taiko', a + k * q, .30 + k * .03) for k in (0, 1.5, 2, 3.5, 4, 5, 6, 7)]; ac('metais', (53, 57, 60), a, 2 * q, .10); ac('metais', (55, 58, 62), a + 2 * q, 2 * q, .11); ac('coro', (57, 60, 65, 69), P['U2'], z - P['U2'], .15, .7)
    a, z = P['U3'], P['U4']; ac('tremulo', (48, 53, 58, 64), a, z - a, .11); [n('caixinha', 77 + (0, 4, 7, 12, 16, 12, 7, 4)[i % 8], a + .12 + i * .13, .4, .10, np.sin(i) * .5, .8) for i in range(16)]
    a, s = P['U4'], P['U5'] + .88; ac('cordas', (46, 53, 58, 62), a, s - a, .08); [n('coro', m, t, d, .17, 0, .9) for t, m, d in ((a + .36, 69, .5), (a + .85, 72, .5), (P['U5'] + .05, 74, .45), (P['U5'] + .48, 72, .42), (s, 77, 2.4))]; [n('caixinha', m + 12, t, .5, .18, 0, .9) for t, m in ((a + .36, 69), (a + .85, 72), (P['U5'] + .05, 74), (P['U5'] + .48, 72), (s, 77))]; ac('cordas', (41, 53, 57, 60, 65), s, P['U7'] - s, .12); ac('coro', (57, 60, 65), s, 1.6, .12, .9)
    a = P['U7']; mote('caixinha', a + .10, .27, .15, 12, 5, False, .9); ac('cordas', (46, 53, 57, 62), a, .9, .08); a, z = P['U8'], P['U9']; ac('cordas', (48, 55, 60, 64), a, z - a, .11); ac('coro', (60, 64, 67, 72), a + .4, z - a - .4, .13, .8); [n('caixinha', 72 + (0, 4, 7, 12, 16, 19, 24, 19)[i % 8], a + .30 + i * .145, .4, .11, np.sin(i) * .6, .8) for i in range(16)]; [b('taiko', a + (z - a) * k, .18 + k * .25) for k in (.3, .5, .65, .78, .88, .95)]; ac('tremulo', (48, 55, 58, 64, 67), z, P['U10'] - z - .08, .15)
    # devolveu tudo: o tema dos dois, completo
    g, z = B['U10'][0], P['U13']; batida(g, Fa, 1.2, 1.6); festa(g + .02, z - .03, 2, (Fa, Sib), 1.0); q = (z - g) / 8; mote('metais', g + .02, q * .5, .17); mote('metais', g + 4 * q, q * .5, .17, 5); mote('caixinha', g + .02, q * .5, .13, 12)
    a = P['U13'] + .34; [n('pizz', m, a + .02 + k, .4, .28) for k, m in ((0, 53), (.18, 60))]; a, z = P['U14'], P['U15']; ac('cordas', (41, 53, 57, 60, 65), a, z - a, .12); mote('caixinha', a + .08, .30, .20, 12, 5, False, .9); ac('coro', (65, 69, 72), a, 1.6, .10, .9)
    a, z = P['U15'], P['V1']; festa(a, z - .06, 2, (Fa, Do), .95); q = (z - .06 - a) / 8; mote('metais', a, q * .75, .15); mote('metais', a + 4 * q, q * .75, .14, 7); [n('caixinha', 77 + (0, 4, 7, 12)[i % 4] + 12 * (i // 4 % 2), a + i * q / 2, .3, .08, np.sin(i * 2) * .7, .7) for i in range(16)]
    # a nota: cinco batidas, cinco notas
    a, g = P['V1'], B['V3'][0]; passeio(a, g - .08, 1, (Sib,), .7, False); batida(g, Fa, .55, .7); a = P['V4'] + .16; [n('marimba', m, a + i * .22, .4, .30, -.4 + i * .2) for i, m in enumerate(MOTE)]; [n('pizz', m - 12, a + i * .22, .4, .26) for i, m in enumerate(MOTE)]; n('caixinha', 89, a + .88, .5, .20, 0, .8); a = P['V5']; batida(a, Fa, 1., .7); festa(a, P['V6'] - .06, 1, (Fa,), 1.25); mote('metais', a + .02, .235, .18)
    # a noite do Torto
    a, g = P['V6'], B['V9'][0]; ac('cordas', (53, 57, 60, 65), a, g - a - .1, .06); [n('caixinha', m, a + .15 + i * .36, .5, .15, np.sin(i) * .3, .9) for i, m in enumerate((81, 77, 79, 76, 77, 72, 74, 76, 77, 79, 81, 84))]; ac('coro', (65, 69, 72, 77), g, 2.0, .15, .9); ac('cordas', (41, 53, 60, 69), g, 2.0, .10); mote('caixinha', g + .05, .24, .19, 12, 5, False, .9); mote('marimba', g + 1.25, .15, .15, 12)
    # e tu?
    a, z = P['Z1'], P['Z3']; passeio(a, z, 2, (Fa, Do), .95, True, True); mote('caixinha', P['Z2'] + .10, .20, .13, 12); a, z = P['Z3'], P['Z4']; festa(a, z, 1, (Fa,), .8); mote('metais', a + .02, .20, .13); a = P['Z4']; [n('caixinha', m, a + .55 + i * .38, .5, .18, np.sin(i) * .4, .9) for i, m in enumerate((81, 84, 86))]; ac('cordas', (53, 60, 65), a + .1, 2.0, .05)


VOLUMES = (.42, .62, .235)
