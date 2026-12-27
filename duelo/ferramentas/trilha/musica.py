"""A musica de "O Silencio e o Sino", capitulo por capitulo. Os tempos sao segundos do filme (os mesmos do roteiro)."""
import sys, json, time
from multiprocessing import Pool
from partitura import *

# ================================================================ PROLOGO 0:00
def prologo(M):
    M.zumbe(0.2, 8.4, (-24, -12), .26); M.vozes(1.2, 8.0, 'Ds', .30, 'u', 57, 3, 2.4, 2., .4, .8); M.gota(1.6, 12, .35, 6); M.gota(5.43, 24, .5, 5, 1.2); M.gota(5.44, 0, .45, 7, 1.2); M.som('cordas', 2.5, corda_longa(TOM + 24, 5., .16, 2., 1.5), .16, .3)
    M.som('sinos', 8.1, gongo(26, 9., .8), .55); M.som('grave', 8.1, tombo(3., 60, 28, .7), .4); M.pad(8.1, 13.6, 'D2', .34, 58, 4, 1.2, 1.6, .5); M.vozes(8.4, 13.4, 'Ds', .42, 'o', 60, 4, 1.4, 2.)
    M.flauta(9.0, [(12, 1.5), (8, .45), (7, 1.7), (None, .25), (5, .5), (7, .5), (1, 1.5)], .62, 1.05); M.zumbe(13.4, 22.2, (-24, -12), .28)
    M.pad(14.0, 17.9, 'Dm', .26, 60, 3, 1.2, 1.4, .3, .8); [M.som('dedos', t, koto(TOM + n, .5, s=k), .34, -.3 + .2 * k) for k, (t, n) in enumerate([(14.5, 12), (14.9, 7), (15.5, 3), (16.6, 5), (17.0, 1), (17.6, 0)])]
    M.pad(17.9, 22.0, 'Eb', .34, 60, 4, 1.4, .7, 1.1); M.vozes(18.4, 22.0, 'EbD', .40, 'o', 55, 4, 1.6, .7, 1.2); M.chega(22.1, 1.8, .45)
    M.golpe(22.1, .6); M.corre(22.12, 22.75, 24, 0, .75, koto, .9, (0, 1, 5, 7, 8)); [M.som('dedos', t, ripa(TOM + n, v, s=k), .42 * v, .2) for k, (t, n, v) in enumerate([(23.0, -12, .8), (23.3, -11, .6), (23.61, -12, 1.), (24.6, -5, .5), (24.9, -4, .6), (25.3, -12, .8)])]; M.som('perc', 23.61, taiko(.75), .55); M.flauta(24.0, [(7, .3), (8, .5), (7, 1.1)], .5, .8); M.zumbe(22.1, 26.5, (-24, -17), .34)
    # Bronze anda: um acorde a cada quatro passos
    p = .67
    for k, (ac, n) in enumerate([('Dm', 4), ('Bb', 4), ('F', 2), ('C', 2), ('Dm', 5)]):
        a = 26.39 + p * [0, 4, 8, 10, 12][k]; b = a + p * n; M.pad(a, b, ac, .34 + .03 * k, 58, 4, .35, .7, .3); M.vozes(a, b, ac, .36, 'u', 60, 3, .4, .9, .2, .8)
        for j in range(n * 2): v4 = abre(ac, 74, 4); M.som('dedos', a + j * p / 2, koto(v4[(0, 1, 2, 3, 2, 1, 2, 1)[j % 8]], .5, s=j % 3), .24, .35 - .1 * (j % 4))
    for k in range(17): M.bate('grande' if k % 2 == 0 else 'medio', 26.39 + p * k, .45 if k % 2 == 0 else .25, .8)
    M.trompas(33.0, 36.8, 'Dm', .46, 50, 3, .5, .9); M.golpe(33.72, .55)
    # Breu desce sem fazer som
    M.pad(37.1, 42.9, 'EbD', .26, 66, 4, 1.2, 1.2, .2, .7, False); M.zumbe(37.1, 46.4, (-24,), .26); M.flauta(38.0, [(12, 1.0), (15, .35), (13, 1.3), (12, .5), (8, .5), (7, 1.6)], .52); M.corre(40.8, 42.8, 27, 0, .42, koto, .8, (0, 1, 5, 7, 8)); M.gota(42.9, 0, .4, 5); M.pad(43.4, 46.4, 'Gm', .24, 58, 3, .8, .8, .3, .7)
    # faltam dez minutos
    M.golpe(46.41, .75); M.som('sinos', 46.41, gongo(26, 7., .6), .34); g = Grade([46.41, 51.5], 82); M.ostinato(g, 0, g.n, ['Dm', 'Dm', 'Bb', 'A'], .42, 'x.x.x.x.x.x.x.x.', 38, 2, .8, False); [M.bate('grande', g.t(b), .5, .9) for b in range(0, g.n, 2)]; M.pad(46.4, 51.5, 'Dm', .30, 60, 4, 1.5, .5, 1.); [M.som('dedos', g.t(b), ripa(TOM + n, .5, s=k), .2, -.2) for k, (b, n) in enumerate([(2, 0), (2.5, 1), (3, 0), (5, 5), (5.5, 3), (6, 1)])]; M.golpe(48.56, .5)
    M.som('cordas', 51.3, corda_longa(TOM + 24, 3.4, .22, .8, .4), .22, .3); M.som('cordas', 51.3, corda_longa(TOM + 12, 3.4, .22, .8, .4), .2, -.3); M.gota(51.55, 19, .3, 4, .8); M.gota(54.76, 24, .45, 4, 1.1); M.som('ar', 54.4, sobe(1.35, 5, 74), .30)

# ================================================================ I — PRIMEIRO TOQUE 0:56
def primeiro(M):
    M.som('grave', 55.75, tombo(2.2, 60, 30, .8), .5); M.rufo(55.75, 57.7, 'taiko', .35, 1., .17, .09, .8); M.ostinato(Grade([55.75, 57.77], 150), 0, 5, ['D5'], .8, 'xxxxxxxx', 38, 4, .9); M.chega(57.77, 1.6, .7)
    M.tutti(57.77, 'D5', 1., 2.6, (0, 12), coro_='a', gongo_=True); M.pad(57.9, 60.4, 'Ds', .42, 64, 4, .3, .4, .3, .8); M.chega(60.4, 1.5, .8)
    g = Grade([60.4, 64.8], 142); M.golpe(60.4, .9); M.tambores(g, 0, g.n, 'marcha', .72); M.ostinato(g, 0, g.n, ['Dm', 'Bb', 'C'], .72); M.graves(g, 0, g.n, ['Dm', 'Bb', 'C'], .6); M.tema(g, 0, [(0, 1.5), (7, 1.5), (5, 1), (3, 1.5), (5, .5), (0, 3)], 'metais', .62)
    M.congela(64.8, 66.9, 'Bb', .5); M.tutti(65.66, 'Bb', .72, 1.1, (3,), prato_=False)
    g = Grade([66.9, 79.87], 148); M.golpe(66.9, 1.); M.tambores(g, 0, 14, 'marcha', .8); M.tambores(g, 16, g.n, 'caca', .88, sobe=.2); M.bate('taiko', g.t(14), 1.); M.ostinato(g, 0, g.n, SINO_AC, .8); M.graves(g, 0, g.n, SINO_AC, .75); M.tema(g, 0, SINO_A, 'metais', .8, ate=g.n); M.tema(g, 16, SINO_A[10:], 'cordas', .75, 1, .9, ate=g.n); M.arpejo(g, 16, g.n, SINO_AC[4:], .6, 74); [M.pad(g.t(4 * i), g.t(4 * i + 4), a, .42, 62, 4, .15, .3, 0, .8, False) for i, a in enumerate(SINO_AC)]
    M.som('ar', 73.43, prato(3., 1), .3); M.chega(79.87, 1.7, .8)
    M.tutti(79.87, 'Bb', 1., 1.6, (3, 10), coro_='a'); g = Grade([79.87, 86.2], 150); A = ['Bb', 'C', 'Dm', 'A']; M.tambores(g, 0, g.n, 'caca', 1.); M.ostinato(g, 0, g.n, A, .9, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, A, .85); M.arpejo(g, 0, g.n, A, .7, 76, (0, 2, 1, 3)); [M.trompas(g.t(4 * i), g.t(4 * i + 3.4), a, .85, 57) for i, a in enumerate(A)]; M.tema(g, 0, [(15, 2), (12, 2), (10, 2), (14, 2), (12, 1), (15, 1), (19, 2), (16, 4)], 'cordas', .85, 0, 1.)
    # o meteoro e o silencio
    M.congela(86.2, 87.0, 'Dm', .5, False); M.tutti(86.99, 'D5', 1., 2., (0,), coro_='o', gongo_=True); M.zumbe(88.0, 92.1, (-24, -12), .24); M.gota(88.4, 12, .4, 5); M.flauta(88.9, [(12, .7), (8, .35), (7, 1.0), (None, .2), (1, .8)], .5); M.som('sinos', 90.6, taca(TOM + 7, 4., .4), .2)
    # dezenove estacas
    g = Grade([92.1, 100.5], 114); A = ['Dm', 'Gm', 'Dm', 'A']; M.tambores(g, 0, g.n, 'estacas', .62)
    for c in range(4):
        for p, tipo in [(0, 'c'), (.5, 'c'), (1, 'b'), (2, 'a'), (3, 'c'), (3.5, 'a')] if c % 2 == 0 else [(0, 'c'), (.5, 'c'), (1, 'b'), (1.75, 'b'), (2.5, 'a'), (3.25, 'a')]:
            n = raiz(A[c], 50); M.som('dedos', g.t(4 * c + p), berimbau(n + (2 if tipo == 'a' else 0), .8, 1. if tipo == 'b' else .5, s=c % 3, chia=1. if tipo == 'c' else 0.), .5 if tipo != 'c' else .22, .1)
    M.tema(g, 0, [(None, 1), (12, .5), (10, .5), (7, .75), (5, .75), (3, 1.5), (None, .5), (5, .5), (7, .5), (8, 1), (7, 1), (5, 1), (3, .5), (5, .5), (7, 1.5), (10, .5), (12, 1), (10, .5), (8, .5), (7, 2), (8, .5), (7, .5), (4, 1)], 'koto', .75, 0, .85, -.3); M.ostinato(g, 8, g.n, A[2:], .45, 'X..x..x...x.x...', 38, 4, .7, False); M.pad(g.t(8), g.t(16), 'Dm', .3, 62, 3, 2., .4, 1.2, .7)
    M.congela(100.5, 102.9, 'Gm', .5); M.tutti(101.56, 'Gm', .75, 1., (5,), prato_=False)
    g = Grade([102.9, 105.5], 144); M.golpe(102.9, .9); M.tambores(g, 0, g.n, 'caca', .85); M.ostinato(g, 0, g.n, ['Dm', 'C'], .85, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, ['Dm', 'C'], .8); M.tema(g, 0, [(12, .75), (15, .75), (14, .5), (12, 1), (10, 1), (7, 2)], 'metais', .85)
    # cruzam no ar
    M.som('grave', 105.5, tombo(3., 62, 27, .7), .4); M.pad(105.5, 107.1, 'Bb', .5, 66, 4, .3, .3, .2); M.pad(107.1, 108.84, 'C', .62, 68, 4, .15, .3, .6); M.vozes(105.5, 107.1, 'Bb', .6, 'o', 64, 4, .3, .4); M.vozes(107.1, 108.84, 'C', .7, 'a', 66, 4, .15, .3, .5); M.flauta(105.7, [(15, .9), (12, .45), (17, 1.0), (14, .7)], .7); M.chega(108.84, 1.5, .6)
    M.tutti(108.84, 'Dm', .95, 1.2, (12, 0), coro_='a'); M.chega(109.85, .8, .5, 74)
    g = Grade([109.85, 111.26, 114.7], 150); A = ['Dm', 'Eb', 'Dm', 'Cm']; M.tambores(g, 0, g.n, 'caca', .95); M.ostinato(g, 0, g.n, A, .9, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, A, .85); M.tutti(111.26, 'Eb', .9, .9, (8,)); M.arpejo(g, 3, g.n, A, .7, 74); M.tema(g, 4, [(13, 1), (12, 1), (8, 1), (7, 1), (12, 1.5), (13, .5), (15, 2)], 'cordas', .85)
    M.congela(114.7, 115.8, 'Cm', .5, True, 'u', False); g = Grade([115.8, 118.5], 150); M.golpe(115.8, 1.); M.tambores(g, 0, g.n, 'caca', 1.); M.ostinato(g, 0, g.n, ['Bb', 'A'], .95, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, ['Bb', 'A'], .9); M.tema(g, 0, [(10, .75), (12, .75), (15, 1.5), (14, 1), (16, 3)], 'metais', .9)
    M.congela(118.5, 120.72, 'A', .5); M.golpe(120.72, .9); M.rufo(121.1, 124.45, 'taiko', .25, 1., .2, .075); M.rufo(122.4, 124.45, 'medio', .2, 1., .18, .07); M.pad(121.1, 124.48, 'A', .7, 60, 4, .8, .1, 1.4, 1.1, treme=9); M.vozes(121.4, 124.48, 'A', .7, 'a', 62, 4, 1., .1, 1.4); M.trompas(121.4, 124.48, 'A', .8, 55, 3, .8); M.chega(124.48, 3., .9)
    M.tutti(124.48, 'D5', 1.1, 3., (-12, 0, 12), coro_='a', gongo_=True)
    g = Grade([126.3, 131.4], 150); A = ['Dm', 'Bb', 'C']; M.tambores(g, 0, g.n - 1, 'caca', .85); M.ostinato(g, 0, g.n - 1, A, .8); M.graves(g, 0, g.n - 1, A, .75); M.arpejo(g, 0, g.n - 1, A, .6, 74); M.tema(g, 0, [(12, 1.5), (10, 1.5), (7, 1), (8, 2), (7, 1), (5, 1), (7, 3)], 'metais', .75); M.golpe(g.t(g.n - 1), .8)

# ================================================================ II — BAMBUZAL 2:11
def bambuzal(M):
    M.zumbe(131.6, 138.7, (-24, -17), .24); M.flauta(132.9, [(12, 1.1), (8, .4), (7, 1.3), (None, .3), (5, .4), (7, .4), (1, 1.2)], .55, 1., .25); [M.som('dedos', t, koto(TOM + n, .5, s=k, dobra=d), .3, .4 - .2 * k) for k, (t, n, d) in enumerate([(132.0, 0, 0), (134.1, 7, 1.), (136.0, 1, 0), (136.4, 0, 0), (137.7, -5, 0)])]; M.pad(135.0, 138.8, 'EbD', .24, 64, 4, 2., .1, 1.4, .8, False, 7); [M.bate('aro', t, .4, .7) for t in (134.9, 135.3, 137.0, 137.2, 138.0)]; M.chega(138.9, 1.0, .5)
    M.tutti(138.9, 'Dm', .85, .8, ()); g = Grade([138.9, 143.0], 152); M.tambores(g, 0, g.n, 'caca', .85); M.ostinato(g, 0, g.n, ['Dm', 'Eb', 'Dm'], .8, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, ['Dm', 'Eb', 'Dm'], .75); M.tema(g, 0, [(12, .5), (12, .25), (13, .25), (12, .5), (8, .5), (7, .5), (8, .25), (7, .25), (5, .5), (1, .5), (0, .5), (1, .25), (0, .25), (5, .5), (7, .5), (8, .5), (12, .5), (13, .5), (12, 1), (8, .5), (7, .5), (8, .5), (13, .5)], 'ripa', .95, -1, 1.1, .2)
    M.congela(143.0, 145.6, 'Eb', .45); M.golpe(144.01, .8); M.zumbe(145.6, 148.2, (-24,), .24); M.pad(145.8, 148.2, 'Dim', .2, 66, 3, 1., .3, .4, .7, False)
    # ECO: so o que ele ouve
    M.gota(148.26, 0, .6, 7, 1.4); M.gota(148.27, 12, .5, 5, 1.1); M.som('grave', 148.26, tombo(3., 58, 27, .6), .4); M.zumbe(148.3, 158.0, (-24,), .26); M.vozes(149.4, 157.8, 'D5', .26, 'u', 52, 3, 2.5, .6, .5, .7)
    for t, n in [(150.16, 7), (151.81, 5), (153.47, 3), (155.2, 0), (156.6, 1)]: M.gota(t, n + 12, .4, 4, .8, M.r.uniform(-.7, .7)); M.som('perc', t, bigornas_madeira(.5, 1), .16, M.r.uniform(-.7, .7))
    for t in (152.29, 153.33): M.golpe(t, .7); M.som('dedos', t, ripa(TOM - 12, .9), .4)
    M.pad(154.0, 158.15, 'EbD', .34, 60, 4, 2., .1, 1.5, .9, True, 8); M.rufo(156.6, 158.1, 'medio', .15, .8, .2, .08, .8); M.chega(158.19, 1.6, .7)
    M.tutti(158.19, 'Dm', .95, 1., (0,)); M.congela(159.2, 161.4, 'Bb', .52); M.tutti(160.07, 'Bb', .85, 1.2, (3, 10), coro_='a', prato_=False)
    # corrida entre os troncos e subida ate as pontas
    g = Grade([161.4, 170.1], 152); A = ['Dm', 'C', 'Bb', 'C', 'F', 'C']; M.golpe(161.4, 1.); M.tambores(g, 0, 8, 'caca', .9); M.tambores(g, 8, g.n, 'caca', .6, ('grande', 'esteira')); M.ostinato(g, 0, g.n, A, .75); M.graves(g, 0, g.n, A, .7); M.arpejo(g, 0, g.n, A, .62, 76, (0, 1, 2, 3)); M.tema(g, 0, [(0, 1.5), (7, 1.5), (5, 1), (3, 1.5), (5, .5), (2, 2), (3, 1.5), (7, 1.5), (10, 1), (12, 3), (10, 1), (15, 1.5), (14, 1.5), (12, 1), (10, 2)], 'cordas', .8, 1, 1.05); [M.pad(g.t(4 * i), g.t(min(g.n, 4 * i + 4)), a, .45, 64, 4, .2, .4, 0, .9, False) for i, a in enumerate(A) if 4 * i < g.n]; M.flauta(g.t(12), [(19, .8), (17, .4), (15, 1.1), (17, .4), (14, 1.0)], .6, .8, .2)
    M.congela(170.1, 173.7, 'Bb7', .55, True, 'a'); M.tutti(171.64, 'Bb7', .8, 1.6, (12, 3), prato_=True); M.flauta(172.2, [(12, .5), (15, .5), (14, .9)], .6)
    g = Grade([173.7, 174.6], 150); M.tambores(g, 0, g.n, 'caca', .7); M.pad(174.6, 176.85, 'A', .5, 64, 4, .4, .1, 1.5, 1., True, 10); M.som('dedos', 174.7, koto(TOM - 5, .8, dobra=3.), .4); M.chega(176.85, 1.7, .7); M.golpe(176.85, .8)
    M.vozes(177.3, 180.3, 'Gm', .5, 'u', 66, 4, .4, .3, .3); M.pad(177.3, 180.3, 'Gm', .36, 68, 4, .5, .3, .4, .9); M.flauta(177.5, [(17, .8), (15, .4), (12, 1.2)], .62); M.gota(177.4, 24, .4, 4); M.chega(180.39, 1.2, .5)
    M.tutti(180.39, 'Dm', .85, .7, ()); g = Grade([180.39, 185.0], 154); A = ['Dm', 'Eb', 'Cm']; M.tambores(g, 0, g.n, 'caca', .85); M.ostinato(g, 0, g.n, A, .85, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, A, .8); M.tema(g, 0, [(12, .5), (13, .5), (12, .5), (8, .5), (7, 1), (5, .5), (7, .5), (8, .5), (7, .5), (5, .5), (1, .5), (0, .5), (1, .5), (3, .5), (5, .5), (7, .5), (8, .5), (12, .5), (13, .5), (15, 1), (13, 1)], 'ripa', .95, -1, 1.1, .2)
    # RISCO
    M.som('dedos', 185.12, ripa(TOM - 12, 1., 1.1, 1), .5); M.som('cordas', 185.2, corda_longa(TOM + 26, 4.2, .3, .6, .3, 0, 1.), .26, .2); M.som('cordas', 185.2, corda_longa(TOM + 14, 4.2, .3, .6, .3, 1, 1.), .22, -.2); M.zumbe(185.2, 189.3, (-24,), .3); M.som('grave', 187.1, tombo(2.4, 66, 28, .8), .5); M.som('dedos', 187.1, koto(TOM + 12, .9, dobra=1.), .4); M.rufo(188.0, 189.35, 'medio', .2, .8, .17, .08, .7); M.chega(189.4, 1.2, .6)
    M.tutti(189.4, 'Eb', .85, .9, ()); g = Grade([190.44, 193.25, 199.28], 152); A = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Eb']; M.tutti(190.44, 'Dm', .9, .8, (), coro_='o'); M.tambores(g, 0, g.n, 'caca', 1.); M.ostinato(g, 0, g.n, A, .92, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, A, .9); M.arpejo(g, 7, g.n, A[1:], .7, 76); M.tema(g, 0, [(12, 1.5), (8, .5), (7, 2), (3, 1), (5, 1), (3, 2), (5, 1.5), (7, .5), (8, 2), (7, 1.5), (4, .5), (7, 2), (12, 2), (15, 2), (13, 2)], 'metais', .92); [M.golpe(t, .9) for t in (193.25, 196.5)]
    # o circulo que vira papel
    for v in range(5): a, b = 199.4 + v * .9, 199.4 + v * .9 + .9; M.corre(a, b, -5 + 2 * v, 19 + 2 * v, .45 + .1 * v, koto, .9, (0, 1, 5, 7, 8)); M.som('grave', a, tombo(1.2, 56 + 5 * v, 30, .5), .3)
    M.pad(199.3, 204.05, 'EbD', .5, 66, 4, 1.5, .04, 1.6, 1.1, True, 9); M.vozes(200.3, 204.05, 'EbD', .6, 'o', 62, 4, 1.6, .05, 1.5); M.rufo(201.6, 204.0, 'taiko', .15, .85, .2, .07, .8); M.chega(204.08, 3., .8)

# ================================================================ III — PAGINA EM BRANCO 3:24
def papel(M):
    M.som('dedos', 205.06, koto(TOM + 12, .8, dobra=0), .4, -.2); M.gota(204.3, 24, .3, 4, .7); [M.som('dedos', t, koto(TOM + n, v, s=k % 3, dobra=d), .42 * v, -.35 + .1 * (k % 7)) for k, (t, n, v, d) in enumerate([(205.7, 8, .6, 0), (205.95, 7, .7, 0), (206.51, 1, .7, 1.), (207.3, 5, .5, 0), (207.6, 7, .6, 0), (208.0, 0, .8, 0), (208.02, -12, .7, 0), (208.9, 12, .5, 0), (209.15, 13, .5, 0), (209.4, 12, .6, 0), (209.9, 7, .6, 1.), (210.4, 8, .5, 0), (210.6, 5, .6, 0)])]; M.som('perc', 208.0, bigornas_madeira(.7, 1), .2)
    g = Grade([210.8, 218.1], 116); A = ['Dm', 'Gm', 'Eb', 'Dm']; M.tambores(g, 0, g.n, 'papel', .75, vira=8); M.graves(g, 0, g.n, A, .5, 'X.....x...x.....'); M.tema(g, 0, [(12, .75), (8, .25), (7, .5), (5, .5), (7, 1), (None, .5), (7, .25), (8, .25), (12, .5), (10, .25), (12, .25), (8, .5), (7, .5), (5, 1), (3, .5), (5, .5), (8, .75), (7, .25), (5, .5), (1, .5), (3, .5), (5, .5), (1, 1), (0, .5), (7, .5), (12, 1)], 'koto', .85, 0, 1., -.25); M.tema(g, 0, [(0, .5), (None, 1), (0, .25), (1, .25), (0, .5), (None, 1), (-5, .5), (-7, .5), (None, 1), (-7, .25), (-5, .25), (-7, .5), (None, 1), (0, .5), (1, .5), (None, 1), (1, .25), (3, .25), (1, .5), (None, .5), (5, .5), (3, .5), (0, .5), (0, .25), (1, .25), (0, 1)], 'ripa', .7, -1, .8, .35); M.tema(g, 8, [(13, 1.5), (12, .5), (8, 1), (7, 1), (12, 2)], 'flauta', .5, 0, .7, .1)
    M.congela(218.1, 219.6, 'Eb', .32, False); M.golpe(218.54, .75)
    # cardume
    g = Grade([219.9, 224.4], 160); M.chega(220.0, .8, .4); M.tambores(g, 0, g.n, 'caca', .7, ('grande', 'esteira')); M.pad(219.9, 224.4, 'EbD', .5, 68, 4, .3, .1, .6, 1., True, 11); [M.corre(220.6 + i * .95, 221.45 + i * .95, (12, 24, 13, 25)[i], (25, 8, 27, 7)[i], .75, None, 1.1, (0, 1, 3, 5, 7, 8, 10)) for i in range(4)]; M.ostinato(g, 0, g.n, ['Dm', 'Eb', 'Dm'], .75, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, ['Dm', 'Eb', 'Dm'], .7); M.golpe(224.4, .7)
    # ele vira desenho: quase nada
    M.som('cordas', 224.9, corda_longa(TOM + 24, 4.6, .12, 1.5, .8), .13, .2); M.flauta(226.0, [(12, 1.2), (8, .4), (7, 1.4)], .3, .7, 0, 1.4); M.som('dedos', 228.3, koto(TOM, .3), .16)
    for t, a, v in [(229.98, 'D5', .26), (230.83, 'D5', .4), (231.53, 'Ds', .55)]: M.pad(t, 232.45, a, v, 58, 4, .3, .06, .8, .8)
    M.vozes(230.83, 232.45, 'D5', .5, 'o', 60, 3, .5, .05, 1.); M.rufo(231.5, 232.42, 'taiko', .2, .9, .14, .07); M.chega(232.49, 1.5, .8)
    M.tutti(232.49, 'D5', 1.05, 1.8, (0, 7, 12), coro_='a', gongo_=True)
    g = Grade([233.9, 242.0], 148); M.golpe(233.9, 1.); M.tambores(g, 0, g.n, 'marcha', 1., vira=3); M.tambores(g, 8, g.n, 'caca', .7, ('taiko', 'grande', 'chocalho')); M.ostinato(g, 0, g.n, SINO_AC, .92); M.graves(g, 0, g.n, SINO_AC, .9); M.tema(g, 0, SINO_A, 'metais', .95, 0, 1.05, ate=g.n); M.tema(g, 0, SINO_A, 'coro', .7, 0, .8, ate=g.n); M.arpejo(g, 0, g.n, SINO_AC, .7, 74); [M.golpe(t, .85) for t in (240.06, 241.8)]
    M.congela(242.2, 245.8, 'Bb7', .55, False); M.tutti(243.7, 'F', .95, 1.8, (3, 15), coro_='a', gongo_=True); M.flauta(244.6, [(19, .5), (17, .4), (15, .9)], .55)
    # Breu pinta a fera
    g = Grade([246.1, 250.09], 122); [M.pad(g.t(2 * i), g.t(2 * i + 2), a, .34 + .08 * i, 58 + i, 4, .3, .2, .4, .9, True, 8) for i, a in enumerate(['Dm', 'Eb', 'Cm', 'EbD'])]; M.ostinato(g, 0, g.n, ['Dm', 'Eb', 'Cm', 'Eb'], .7, 'x.xxx.xxx.xxx.xx', 38, 2, .9); [M.corre(t, t + .45, 0, 20, .55, koto, .9, (0, 1, 5, 7, 8)) for t in (246.59, 247.29, 247.99, 248.54)]; M.rufo(247.6, 250.0, 'medio', .15, 1., .2, .07, .9); M.vozes(247.5, 250.05, 'EbD', .7, 'o', 56, 4, 1., .05, 1.5); M.chega(250.09, 2.2, .8)
    M.tutti(250.09, 'Eb', 1.05, 1.2, (), coro_='o', gongo_=True); g = Grade([250.09, 256.7], 146); A = ['Dm', 'Eb', 'Cm', 'Dm']; M.tambores(g, 1, g.n, 'gigante', 1.); M.tambores(g, 4, g.n, 'caca', .8, ('grande', 'taiko')); M.ostinato(g, 0, g.n, A, .95, 'XxxXxxXxXxxXxxXx', 26); M.graves(g, 0, g.n, A, .95); M.tema(g, 0, [(0, 2), (1, 2), (8, 1.5), (7, .5), (5, 2), (3, 1.5), (5, .5), (7, 2), (12, 3), (13, 1)], 'metais', 1., 0, 1.1); M.vozes(g.t(0), g.t(8), 'EbD', .8, 'o', 60, 4, .2, .3); M.vozes(g.t(8), g.t(16), 'Cm', .8, 'a', 62, 4, .2, .2, .5)
    M.congela(256.7, 258.45, 'Dim', .5, False, 'o'); M.som('metais', 257.42, bafo(25, 1.2, .9), .5)
    # dentro dela
    M.gota(259.15, 0, .5, 4, 1.); M.gota(260.41, 7, .55, 3, 1.1); M.gota(261.04, 12, .6, 2, 1.1); M.zumbe(259.2, 261.8, (-24, -12), .3); M.pad(260.4, 261.85, 'D5', .6, 60, 4, .5, .03, 1.8); M.vozes(260.6, 261.85, 'D5', .7, 'a', 62, 4, .5, .03, 1.8); M.chega(261.88, 1.4, .9)
    M.tutti(261.88, 'D5', 1.15, 2., (-12, 0, 12), coro_='a', gongo_=True)

# ================================================================ IV — A TORRE DOS MIL SINOS 4:24
def torre(M):
    g = Grade([264.0, 268.9], 146); A = ['Dm', 'F', 'Gm']; M.arpejo(g, 0, g.n, A, .6, 81, (3, 2, 1, 0, 3, 2, 1, 0)); M.arpejo(g, 0, g.n, A, .5, 74, (3, 2, 1, 0), 4, .5, .8, -.4, koto); M.ostinato(g, 0, g.n, A, .6); M.tambores(g, 0, g.n, 'caca', .6, ('grande', 'esteira')); [M.pad(g.t(4 * i), g.t(4 * i + 4), a, .5, 66, 4, .2, .4, .3, .9) for i, a in enumerate(A)]; M.tema(g, 0, [(19, 2), (17, 2), (15, 1.5), (12, .5), (14, 2), (17, 2), (15, 2)], 'cordas', .7)
    M.congela(268.9, 272.3, 'Bb', .55, False, 'a'); M.tutti(270.23, 'Bb', .85, 1.5, (17, 5)); M.chega(273.48, 1.1, .5)
    M.som('sinos', 273.48, gongo(26, 9., .9), .6); M.tutti(273.48, 'D5', .8, 2.4, (-12, 0, 7, 12), False, False, 'u'); M.vozes(274., 281.5, 'Ds', .34, 'u', 62, 3, 1.2, 1., .3, .8)
    g = Grade([274.43, 281.7], 116); A = ['Dm', 'Bb', 'F', 'C']; M.graves(g, 0, g.n, A, .5, 'X.......x...x...'); M.arpejo(g, 0, g.n, A, .5, 69, (0, 2, 1, 2), 4, .5, .7, .3, koto); M.tambores(g, 4, g.n, 'contra', .5, ('grande', 'taiko')); [M.pad(g.t(4 * i), g.t(min(g.n, 4 * i + 4)), a, .32, 60, 4, .3, .5, .2, .8) for i, a in enumerate(A) if 4 * i < g.n]
    M.congela(281.7, 283.1, 'C', .45, True, 'u', False); M.golpe(282.25, .7)
    # a escada: 120 batidas por minuto, junto com os sinos dos golpes
    g = Grade([283.83, 293.33], 120); A = ['Dm', 'Bb', 'F', 'C', 'Gm']; M.golpe(283.83, 1.); M.tambores(g, 0, g.n, 'contra', .85); M.ostinato(g, 0, g.n, A, .8, 'X.xxX.xxX.xxX.xx'); M.graves(g, 0, g.n, A, .8, 'X..x..X.X..x..x.'); M.arpejo(g, 0, g.n, A, .55, 76, (0, 1, 2, 3, 2, 1)); M.tema(g, 0, [(None, 4), (15, 1.5), (14, .5), (12, 1), (10, 1), (12, 1.5), (10, .5), (7, 2), (5, 1.5), (7, .5), (10, 1), (9, 1), (10, 1), (12, 1), (14, 1)], 'metais', .75); [M.pad(g.t(4 * i), g.t(min(g.n, 4 * i + 4)), a, .4, 64, 4, .1, .3, 0, .8, False) for i, a in enumerate(A)]
    M.congela(293.33, 294.4, 'Gm', .45, True, 'u', False); g = Grade([294.4, 296.5], 144); M.golpe(294.4, .9); M.tambores(g, 0, g.n, 'caca', .9); M.ostinato(g, 0, g.n, ['Bb', 'C'], .85, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, ['Bb', 'C'], .8); M.congela(296.5, 298.0, 'A', .5, False); M.golpe(297.09, .85); M.pad(298.0, 300.05, 'EbD', .6, 62, 4, .4, .05, 1.5, 1., True, 9); M.vozes(298.0, 300.05, 'EbD', .6, 'o', 58, 4, .5, .05, 1.4); M.chega(300.09, 1.8, .8)
    # a torre fica muda
    M.som('grave', 300.09, tombo(3.2, 52, 24, .9), .7); M.zumbe(300.3, 309.3, (-24,), .28); M.vozes(301.0, 309.0, 'EbD', .26, 'u', 52, 3, 2., .4, .3, .7); M.flauta(301.6, [(0, .9), (1, .5), (-4, 1.3), (None, .4), (-5, 1.4)], .4, .8, -.2, 1.5); [M.som('dedos', t, ripa(TOM - 12 + n, .4, s=k), .22, .2) for k, (t, n) in enumerate([(302.4, 0), (303.2, 1), (304.1, 0), (306.2, 0), (307.0, -4)])]; M.congela(304.9, 307.2, 'Eb', .28, False, 'u', False)
    M.gota(309.41, 0, .55, 5, 1.2)
    # contratempo
    g = Grade([309.87, 316.0], 126); A = ['Dm', 'C', 'Bb', 'A']; M.golpe(309.87, .9); M.tambores(g, 0, g.n, 'contra', 1.); M.graves(g, 0, g.n, A, .9, 'X.....X.x.X...x.'); M.ostinato(g, 0, g.n, A, .7, '..X..X..X.X..X..', 50); [M.som('metais', g.t(b), metal(m, .16, .85, i), .30, -.3 + .2 * i) for b in np.arange(1.5, g.n, 2) for i, m in enumerate(abre(M.acorde(A, b), 60, 4))]; M.arpejo(g, 4, g.n, A[1:], .55, 76, (0, 2, 3, 2)); M.tema(g, 4, [(10, .5), (12, .5), (14, 1), (12, .5), (10, .5), (7, 1), (8, .5), (10, .5), (12, 1), (10, .5), (8, .5), (7, 1)], 'cordas', .75, 0, .9)
    M.congela(316.0, 318.6, 'Dm', .55, False, 'a'); M.tutti(317.13, 'Dm', 1., 1.4, (0, 12), coro_='a'); M.corre(318.75, 319.85, 0, 24, .8, None, 1.2, (0, 3, 5, 7, 10)); M.chega(320.0, 1.2, .5, 78)
    # a caixa de musica toca sozinha
    M.gota(320.34, 0, .4, 5); M.zumbe(320.4, 326.4, (-24, -12), .2); M.pad(320.8, 326.4, 'Ds', .2, 66, 3, 1.5, .1, .8, .7, False)
    M.golpe(326.45, .9); M.rufo(326.6, 328.35, 'shime', .4, 1., .11, .05, 1.2); M.rufo(326.6, 328.35, 'taiko', .3, 1., .19, .085); M.ostinato(Grade([326.6, 328.36], 175), 0, 5, ['Dm', 'Eb'], .9, 'XXXXXXXXXXXXXXXX', 38, 3); M.pad(326.5, 328.36, 'EbD', .7, 66, 4, .3, .03, 1.5, 1., True, 11); M.chega(328.39, 1.8, .9)
    M.tutti(328.39, 'D5', 1.1, 1.8, (-12, 0, 12), coro_='a', gongo_=True); M.congela(329.4, 330.8, 'Bb', .5, True, 'a', False)
    M.tutti(331.81, 'Bb', .9, .7, ()); g = Grade([331.81, 336.06], 142); A = ['Bb', 'C', 'As']; M.tambores(g, 0, g.n, 'marcha', .95); M.ostinato(g, 0, g.n, A, .9); M.graves(g, 0, g.n, A, .9); M.tema(g, 0, [(3, 1), (7, 1), (12, 2), (10, 1), (12, 1), (14, 2), (12, 1), (16, 1)], 'metais', .9); M.arpejo(g, 0, g.n, A, .7, 76)
    M.pad(336.06, 337.46, 'A', .8, 64, 4, .2, .03, 1.5, 1.1, True, 10); M.vozes(336.1, 337.46, 'A', .8, 'a', 64, 4, .3, .03, 1.4); M.rufo(336.1, 337.45, 'taiko', .3, 1., .13, .065); M.chega(337.48, 1.4, 1.)
    # CARRILHAO: a primeira vez que o tom fica maior
    M.tutti(337.48, 'D', 1.15, 3., (-12, 0, 7, 12), coro_='a', gongo_=True); [M.som('sinos', 337.7 + i * .19 + M.r.uniform(-.03, .03), sino(TOM + n, 4.5, .8, 1.25 if n % 12 == 0 else 1.2, i % 2), .30, M.r.uniform(-.8, .8)) for i, n in enumerate([12, 7, 16, 19, 12, 4, 7, 24, 16, 12, 19, 7, 0, 4, 12, 7])]; M.pad(337.6, 341.0, 'D', .6, 66, 4, .3, 1., -.3, 1., True); M.golpe(338.02, .9)

# ================================================================ V — TEMPESTADE 5:41
def tempestade(M):
    M.zumbe(341.6, 344.4, (-24, -23), .36); M.rufo(342.6, 345.75, 'grande', .2, .9, .5, .16, .8); M.pad(342.4, 345.78, 'EbD', .5, 60, 4, 1., .04, 1.5, 1., True, 8); M.chega(345.81, 2.4, .8)
    M.tutti(345.81, 'D5', 1.05, 2.4, (0, 12), coro_='a', gongo_=True); M.trompas(346.4, 348.6, 'Bb', .8, 57, 4, .3); M.vozes(346.4, 349.5, 'Bb', .7, 'a', 62, 4, .3, .3); M.pad(346.4, 349.5, 'Bb', .55, 64, 4, .3, .2, .4); M.tema(Grade([346.4, 349.55], 95), 0, [(7, 1.5), (10, 1.5), (12, 2)], 'metais', .8)
    g = Grade([349.55, 353.9], 152); A = ['Dm', 'Eb', 'Dm']; M.golpe(349.55, 1.); M.tambores(g, 0, g.n, 'caca', .9); M.ostinato(g, 0, g.n, A, .88, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, A, .85); M.tema(g, 0, [(12, 1.5), (8, .5), (7, 2), (5, 1), (7, 1), (1, 2), (3, 1), (5, 1), (7, 1)], 'metais', .88)
    M.congela(353.9, 354.8, 'Eb', .5, False, 'u', False); g = Grade([354.8, 359.0], 152); A = ['Gm', 'Dm', 'A']; M.golpe(354.8, 1.); M.tambores(g, 0, g.n, 'caca', .95); M.ostinato(g, 0, g.n, A, .9, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, A, .85); M.arpejo(g, 0, g.n, A, .7, 76); M.tema(g, 0, [(17, 1.5), (15, .5), (12, 2), (15, 1), (13, 1), (12, 2), (13, 1), (16, 2)], 'cordas', .85)
    M.congela(359.0, 361.5, 'A', .55, True, 'o')
    # o trovao e de quem bate
    M.tutti(361.6, 'Dm', 1.05, .8, (0,), coro_='a'); g = Grade([361.6, 364.45, 371.0], 152); A = ['Dm', 'Bb', 'F', 'Am', 'Bb', 'C']; M.tambores(g, 0, g.n, 'marcha', 1., vira=3); M.tambores(g, 7, g.n, 'caca', .75, ('taiko', 'grande', 'chocalho')); M.ostinato(g, 0, g.n, A, .95); M.graves(g, 0, g.n, A, .95); M.tema(g, 0, SINO_A[:14] + [(10, 1), (12, 2)], 'metais', 1., 0, 1.05, ate=g.n); M.tema(g, 0, SINO_A[:14] + [(10, 1), (12, 2)], 'coro', .7, 0, .7, ate=g.n); M.arpejo(g, 0, g.n, A, .72, 76); M.golpe(368.48, .9)
    M.congela(371.0, 373.6, 'Bb', .5, False, 'o'); M.golpe(371.79, .9)
    # dentro da nuvem
    M.som('grave', 373.72, tombo(3.4, 50, 23, .9), .7); M.zumbe(373.9, 383.4, (-24, -23), .32); M.vozes(374.4, 381.6, 'EbD', .3, 'u', 50, 4, 2., .3, .8, .8)
    for i, t in enumerate([374.4, 375.2, 375.88, 376.56, 377.48, 378.3, 378.84, 379.47]):
        for j, n in enumerate((0, 1, 6)): M.som('cordas', t, corda_curta(TOM + n + i, .9, .10, j), .30, -.5 + .5 * j); M.som('cordas', t, corda_curta(TOM - 24 + i % 3, 1., .16, j), .5)
        M.som('metais', t, metal(38 + i % 4, .18, .8, i % 3), .42); M.som('perc', t, grande(.75, i % 4), .6); M.som('ar', t, volta(prato(2.5, i % 3), .5), .1)
    M.gota(380.55, 0, .6, 6, 1.4); M.gota(380.56, 12, .5, 5, 1.); M.tutti(381.84, 'EbD', 1., 1.8, (), coro_='o', gongo_=True, prato_=False); M.som('metais', 381.8, bafo(26, 3., 1.), .5); M.som('metais', 382.3, bafo(27, 2.4, 1.), .45); M.vozes(382., 384.1, 'EbD', .9, 'o', 58, 4, .3, .04, 1.3); M.rufo(382.9, 384.1, 'taiko', .3, 1., .14, .07); M.chega(384.13, 1.6, 1.)
    M.tutti(384.13, 'Bb', 1.15, 1., (3, 10), coro_='a'); g = Grade([384.5, 387.62], 154); A = ['Bb', 'C']; M.tambores(g, 0, g.n, 'caca', 1.); M.ostinato(g, 0, g.n, A, .95, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, A, .95); M.tema(g, 0, [(3, 1), (7, 1), (10, 1), (12, 1), (14, 1), (12, 1), (14, 1), (15, 1)], 'metais', .95)
    M.tutti(387.68, 'Dm', 1.1, .9, (0, 12), coro_='a'); g = Grade([388.1, 391.3], 154); A = ['Dm', 'A']; M.tambores(g, 0, g.n, 'caca', 1.); M.ostinato(g, 0, g.n, A, .95, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, A, .95); M.tema(g, 0, [(12, 1.5), (15, 1.5), (14, 1), (12, 1), (16, 3)], 'metais', .95); M.arpejo(g, 0, g.n, A, .75, 78)
    M.congela(391.3, 393.6, 'Dm', .55, False, 'a'); M.tutti(392.37, 'Dm', 1., 1.4, (0, 7), coro_='a', gongo_=True); g = Grade([393.6, 396.8], 150); M.tambores(g, 0, g.n, 'caca', .9); M.ostinato(g, 0, g.n, ['Bb', 'Eb'], .85, 'XxxXxxXxXxxXxxXx'); M.graves(g, 0, g.n, ['Bb', 'Eb'], .85); M.chega(396.8, 1.4, .7)
    # SILENCIO
    M.som('grave', 396.85, tombo(3., 48, 22, .8), .5); M.som('cordas', 397.4, corda_longa(TOM + 36, 5.6, .10, 2., .5), .07, .1); M.gota(398.6, 24, .2, 4, .4); M.som('dedos', 401.4, ripa(TOM - 12, .4), .16); M.golpe(403.62, .5)
    M.pad(404.82, 405.8, 'A', .6, 60, 4, .3, .02, 1.6, 1., True, 9); M.chega(405.83, 1.0, .7)
    # DOZE BADALADAS
    T = [405.83, 406.38, 406.79, 407.23, 407.75, 408.44, 409.39, 409.80, 410.20, 410.58, 410.99, 414.01]; H = ['Dm', 'Dm', 'F', 'F', 'Gm', 'Gm', 'Am', 'Am', 'C', 'C', 'Dm']; Ns = [0, 0, 3, 3, 5, 5, 7, 7, 10, 10, 12, 12]
    for i, (t, h) in enumerate(zip(T, H)):
        v = .78 + .025 * i; f = T[i + 1]; M.tutti(t, h, v, min(.5, f - t), (Ns[i], Ns[i] - 12), i % 2 == 0, i % 2 == 0); M.som('sinos', t, sino(TOM + Ns[i], 3.5, .9), .34)
        if i < 10: q = max(2, round((f - t) / .105)); [M.bate('taiko' if k % 2 else 'medio', t + (f - t) * k / q, .5 + .04 * i) for k in range(1, q)]; M.corre(t + (f - t) * .45, f, Ns[i], Ns[i] + 12, .7, None, 1.)
    M.vozes(405.9, 411.0, 'D5', .6, 'a', 62, 4, .8, .1, 1.2); M.pad(411.3, 413.97, 'A', .8, 66, 4, .8, .03, 1.7, 1.1, True, 9); M.vozes(411.3, 413.97, 'A', .85, 'a', 66, 4, .9, .03, 1.6); M.trompas(411.4, 413.97, 'A', .9, 58, 4, .85); M.rufo(411.6, 413.95, 'taiko', .2, 1., .18, .065); M.rufo(412.3, 413.95, 'medio', .2, 1., .16, .06); M.chega(414.01, 2.8, 1.)
    M.tutti(414.01, 'D5', 1.25, 3.6, (-24, -12, 0, 12), coro_='a', gongo_=True); M.vozes(415.4, 418.6, 'Bb', .5, 'o', 60, 4, .6, .6, -.6); M.pad(415.4, 418.8, 'Bb', .4, 62, 4, .6, .5, -.6); M.tutti(418.93, 'Dm', 1., .6, (), boca=True); M.som('metais', 418.95, bafo(26, .8, 1.), .4)

# ================================================================ VI — MARE PRETA 7:01
def mare(M):
    M.som('grave', 421.4, tombo(4., 44, 22, .8), .6); M.zumbe(421.6, 433.5, (-24, -23), .28); M.vozes(422.4, 433.2, 'EbD', .34, 'u', 50, 4, 3., .6, .9, .9); M.gota(424.9, 0, .4, 7); M.som('sinos', 426.4, volta(gongo(26, 7.), 2.7), .3); M.flauta(425.6, [(0, 1.3), (1, .5), (-4, 2.0)], .32, .7, 0, 1.6); M.som('metais', 429.18, bafo(26, 3.4, .7), .36); M.som('metais', 429.9, bafo(27, 2.6, .6), .28); M.rufo(431., 434.3, 'grande', .2, .85, .62, .2, .8); M.pad(431.2, 434.3, 'EbD', .5, 58, 4, 1.4, .05, 1.5, 1., True, 7); M.chega(434.37, 2.2, .7)
    # o salto da jamanta
    M.tutti(434.6, 'Dm', 1., 2.2, (), coro_='a', gongo_=True); g = Grade([434.6, 439.8], 70); [M.vozes(g.t(2 * i), g.t(2 * i + 2), a, .85, 'a', 62, 4, .2, .4) for i, a in enumerate(['Dm', 'Bb', 'Gm'])]; [M.pad(g.t(2 * i), g.t(2 * i + 2), a, .65, 64, 4, .15, .4) for i, a in enumerate(['Dm', 'Bb', 'Gm'])]; M.tema(g, 0, [(12, 1.5), (8, .5), (7, 1.5), (5, .5), (8, 1), (10, 1)], 'metais', .95, 0, 1.1); M.tema(g, 0, [(12, 1.5), (8, .5), (7, 1.5), (5, .5), (8, 1), (10, 1)], 'cordas', .8, 1); M.chega(440.3, 1.5, .6)
    M.tutti(440.32, 'Eb', 1.05, 1.5, (), coro_='o'); M.som('metais', 442.27, bafo(26, 1.5, 1.), .5); M.rufo(441.2, 443.8, 'grande', .3, 1., .4, .15); M.vozes(441.8, 443.85, 'EbD', .9, 'o', 58, 4, .3, .03, 1.2); M.som('grave', 443.88, tombo(2., 50, 24, .9), .6)
    # luta contra a noite
    g = Grade([445.07, 457.44], 88); A = ['Dm', 'Eb', 'Bb', 'Gm', 'A']; M.tutti(445.07, 'Dm', 1., 1., (), coro_='a'); M.tambores(g, 0, g.n, 'gigante', 1., vira=3); M.tambores(g, 8, g.n, 'marcha', .6, ('grande', 'aro')); M.ostinato(g, 0, g.n, A, .9, 'X.xxX.xxX.xxX.xx', 26); M.graves(g, 0, g.n, A, .95, 'X.....X...X.x...'); M.tema(g, 0, [(12, 1.5), (8, .5), (7, 2), (5, 1), (7, 1), (1, 2), (3, 1.5), (5, .5), (7, 2), (10, 1.5), (8, .5), (5, 2), (4, 1), (7, 1)], 'metais', 1., 0, 1.1); [M.vozes(g.t(4 * i), g.t(min(g.n, 4 * i + 4)), a, .8, 'a', 62, 4, .12, .3) for i, a in enumerate(A) if 4 * i < g.n]; M.arpejo(g, 4, g.n, A[1:], .65, 74); [M.golpe(t, .9) for t in (449.77, 453.04, 455.39)]
    M.pad(457.44, 459.5, 'EbD', .8, 60, 4, .3, .03, 1.6, 1.1, True, 10); M.vozes(457.44, 459.5, 'EbD', .9, 'o', 60, 4, .3, .03, 1.5); M.rufo(457.5, 459.5, 'taiko', .3, 1., .17, .07); M.som('metais', 458.89, bafo(25, .7, 1.), .6); M.som('grave', 459.6, tombo(4., 46, 21, 1.), .8)
    # no escuro: o tema nasce de novo, nota por nota, dentro do peito dele
    M.zumbe(460.4, 471.6, (-24,), .24)
    for t, f, a, v in [(461.59, 464.19, 'D5', .20), (464.19, 466.49, 'Am', .24), (466.49, 468.39, 'Bb', .30), (468.39, 469.89, 'Gm', .36), (469.89, 471.07, 'C', .46), (471.07, 471.85, 'A', .62)]: M.pad(t, f, a, v, 60, 4, .5, .35, .3, .9); M.vozes(t, f, a, v + .08, 'u' if v < .4 else 'o', 62, 3, .5, .5, .3, .8)
    for t, n in [(461.59, 0), (464.19, 7), (466.49, 3), (468.39, 5), (469.19, 7), (469.89, 10), (470.57, 12), (471.07, 15), (471.47, 19)]: M.gota(t, n, .5, 5, 1.1)
    M.rufo(470.2, 471.85, 'taiko', .12, .9, .2, .07, .8); M.chega(471.89, 1.8, .8)
    # SINO DO MUNDO: maior
    M.tutti(471.89, 'D', 1.1, 2.2, (-12, 0, 7, 12), coro_='a', gongo_=True); g = Grade([471.89, 474.99, 477.09, 481.74], 116); A = ['D', 'D', 'G', 'A', 'A']; M.tambores(g, 0, g.n - 1, 'marcha', .85, sobe=.3); M.ostinato(g, 0, g.n, A, .85); M.graves(g, 0, g.n, A, .85); M.arpejo(g, 0, g.n, A, .7, 76); M.tema(g, 0, [(0, 1.5), (7, 1.5), (5, 1), (4, 1.5), (5, .5), (7, 2), (9, 1), (11, 1), (12, 3), (11, 1), (14, 2), (16, 2)], 'metais', .95, 0, 1.05); [M.vozes(g.t(4 * i), g.t(min(g.n, 4 * i + 4)), a, .75, 'a', 64, 4, .1, .3, .2) for i, a in enumerate(A) if 4 * i < g.n]; M.tutti(474.99, 'D', .85, 1.2, (0, 7, 12), False); M.tutti(477.09, 'G', .9, 1.2, (5, 12), False); M.som('metais', 478.19, bafo(27, 1.4, .9), .34); M.rufo(480.0, 481.7, 'taiko', .4, 1., .15, .065); M.chega(481.74, 2.4, 1.)
    M.tutti(481.74, 'D5', 1.25, 3.4, (-24, -12, 0, 12), coro_='a', gongo_=True); M.vozes(483.0, 488.4, 'D2', .55, 'a', 64, 4, .8, 1.4, -.6); M.pad(483.0, 488.6, 'D2', .42, 66, 4, .8, 1.2, -.5); M.gota(486.84, 24, .5, 5, 1.)

# ================================================================ VII — PONTO FINAL 8:09   e   EPILOGO 8:55
def final(M):
    M.zumbe(489.3, 503.2, (-24, -12), .22); M.flauta(490.4, [(12, 1.2), (8, .4), (7, 1.6), (None, .4), (5, .5), (3, .5), (0, 1.8)], .5); M.pad(494.6, 499.6, 'Gm', .24, 60, 3, 1.4, .8, .3, .8); [M.som('dedos', t, koto(TOM + n, .5, s=k % 3), .28, -.3 + .1 * k) for k, (t, n) in enumerate([(495.0, 7), (495.7, 5), (496.4, 3), (497.4, 0), (498.6, 8), (499.3, 7), (500.0, 0)])]; M.pad(499.6, 503.3, 'EbD', .3, 60, 4, 1.2, .2, 1.2, .9, True, 6); M.golpe(502.14, .5)
    for i, t in enumerate([504.4, 505.1, 505.7, 506.3, 506.9]): M.golpe(t, .55 + .08 * i); M.som('cordas', t, corda_curta(38, .8 + .04 * i, .16, i % 3), .5)
    M.pad(503.44, 507.1, 'A', .6, 58, 4, 1., .04, 1.6, 1., True, 9); M.vozes(504.2, 507.1, 'A', .6, 'o', 60, 4, 1., .04, 1.5); M.chega(507.15, 2.2, .7)
    M.gota(507.3, 24, .3, 4, .7); M.som('cordas', 507.4, corda_longa(TOM + 24, 4.6, .14, 1., .3), .12, .1); M.gota(511.9, 12, .5, 4, 1.); M.gota(511.91, 0, .4, 5, 1.); M.chega(512.5, .8, .4)
    # o golpe, parado no ar
    M.pad(512.4, 514.1, 'Bb', .6, 66, 4, .3, .3, .3); M.vozes(512.4, 514.1, 'Bb', .75, 'a', 64, 4, .3, .4); M.pad(514.1, 515.74, 'C', .75, 68, 4, .15, .03, .8); M.vozes(514.1, 515.74, 'C', .85, 'a', 66, 4, .15, .03, .8); M.tema(Grade([512.4, 515.74], 72), 0, [(15, 1), (12, 1), (17, 1), (19, 1)], 'cordas', .8); M.chega(515.77, 1.6, .7)
    M.som('grave', 515.77, tombo(3., 70, 24, 1.), .8); M.som('perc', 515.77, grande(1.), 1.); M.som('perc', 515.77, tambor_naipe(1.), .8); M.som('cordas', 518.4, corda_longa(TOM + 24, 6.4, .10, 2., .6), .08); M.gota(521.6, 24, .3, 4, .6); M.pad(522.4, 525.38, 'As', .3, 66, 4, 1.4, .05, 1.4, .8, False)
    # DOOONG
    M.som('sinos', 525.44, gongo(26, 11., 1.), .8); [M.som('sinos', 525.44 + .0 * i, sino(m, 11., .9, 1.25, i), .62 - .08 * i) for i, m in enumerate((38, 26, 50))]; M.som('grave', 525.44, tombo(4., 60, 29, 1.), .8); M.som('ar', 525.5, prato(3.4), .16)
    M.pad(525.7, 530.0, 'D', .5, 62, 4, 1.6, 1.2, .3); M.vozes(525.8, 530.0, 'D', .6, 'a', 64, 4, 1.4, 1.4, .3); M.pad(530.0, 534.9, 'G2', .4, 64, 4, .9, 1.2, -.2); M.vozes(530.0, 534.9, 'G', .5, 'o', 64, 4, 1., 1.4, -.3); M.tema(Grade([526.5, 534.9], 64), 0, [(None, 1), (7, 2), (9, 1), (12, 3), (11, 2)], 'cordas', .5, 0, .7)
def epilogo(M):
    g = Grade([535.81, 573.71], 72.8); A = ['D', 'G', 'Bm', 'A', 'G', 'D', 'Em', 'A', 'G', 'A', 'Bm', 'As']; q = 4
    for i, a in enumerate(A):
        b0, b1 = 4 * i, min(4 * i + 4, g.n); v = [.26, .28, .30, .20, .28, .34, .40, .46, .58, .66, .70, .6][i]; t0, t1 = g.t(b0), g.t(b1)
        if i == 3: t1 = g.t(b0 + 2)
        M.pad(t0, t1, a, v, 62 + (i > 6) * 3, 4, .6 if i < 8 else .25, .9, .15); (i > 1 and i != 3) and M.vozes(t0, t1, a, v + .1, 'u' if i < 7 else 'a', 64, 4, .6, 1., .1)
        if i != 3:
            for j in range((b1 - b0) * 2): v4 = abre(a, 74, 4); M.som('dedos', g.t(b0 + j / 2), koto(v4[(0, 1, 2, 3, 2, 1, 2, 1)[j % 8]], .5 if i < 8 else .75, s=j % 3), .20 + .1 * (i > 7), .4 - .1 * (j % 4))
        if i > 6: M.graves(g, b0, b1, [a], .45 + .05 * (i - 7), 'X.......X...x...'); [M.bate('grande', g.t(b), .5 + .06 * (i - 7), .8) for b in (b0, b0 + 2) if b < b1]
    M.som('metais', g.t(32), metal(TOM - 12, 2.6, .5, 1, .4), .22)
    M.tema(g, 6, [(7, 1.5), (9, .5), (7, 2), (5, 1), (4, 1)], 'flauta', .55, 0, .9, -.1)                       # quieto: ele escuta o sininho
    M.tema(g, 16, [(12, 1.5), (9, .5), (7, 2), (5, 1), (7, 1), (4, 2), (2, 1.5), (4, .5), (7, 2), (4, 1), (2, 1), (1, 2)], 'flauta', .6, 0, .95, -.1); M.tema(g, 24, [(None, 1), (2, 1), (4, 1), (5, 1), (7, 3), (9, 1)], 'cordas', .5, 0, .7)
    M.tema(g, 32, [(12, 1.5), (9, 1.5), (7, 1), (9, 1), (11, 1), (14, 2), (12, 1.5), (11, .5), (9, 1), (7, 1), (12, 2)], 'cordas', .8, 0, 1.); M.tema(g, 32, [(12, 1.5), (9, 1.5), (7, 1), (9, 1), (11, 1), (14, 2), (12, 1.5), (11, .5), (9, 1), (7, 1), (12, 2)], 'metais', .55, 0, .7); M.som('ar', g.t(32), prato(3.4, 1), .2); M.rufo(g.t(44), g.t(46), 'grande', .3, .7, .4, .2, .7); M.som('ar', g.t(46) - 1.8, prato_volta(1.8, 1), .22)
    # FIM
    M.som('sinos', 573.71, gongo(26, 9., .8), .5); M.som('sinos', 573.71, sino(50, 8., .7, 1.25), .4); M.golpe(573.71, .7); M.som('ar', 573.71, prato(3.4, 2), .24); M.pad(573.71, 580.4, 'D', .6, 64, 4, .1, 1.2, -.5, 1.1); M.vozes(573.71, 580.0, 'D', .7, 'a', 66, 4, .15, 1.6, -.5); M.trompas(573.71, 577., 'D', .6, 55, 3, 0., .8)
    # creditos: o tema em maior, devagar
    g = Grade([580.4, 594.6], 84); B = ['D', 'G', 'Bm', 'A', 'G']
    for i, a in enumerate(B): M.pad(g.t(4 * i), g.t(4 * i + 4), a, .28 - .03 * (i > 3), 62, 4, .5, .8, 0, .9)
    M.arpejo(g, 0, g.n - 1, B, .5, 74, (0, 1, 2, 3, 2, 1, 2, 1), 4, .5, .62, .4, koto); M.tema(g, 0, [(0, 1.5), (7, 1.5), (5, 1), (4, 1.5), (5, .5), (2, 2), (0, 1.5), (7, 1.5), (9, 1), (7, 3), (9, 1), (12, 1.5), (11, .5), (7, 2)], 'flauta', .55, 0, .9, -.15)
    for c in range(4):
        for p, tipo in [(0, 'b'), (1.5, 'a'), (2, 'b'), (3.5, 'a')]: M.som('dedos', g.t(4 * c + p), berimbau(raiz(B[c], 38) + (12 if tipo == 'a' else 0), .5, .7 if tipo == 'b' else .4, s=c % 3), .26, .1)
        [M.bate('chocalho', g.t(4 * c + p), .5 if p % 1 == 0 else .3, .9) for p in np.arange(0, 4, .5)]; M.bate('grande', g.t(4 * c), .4, .7)
    M.pad(594.6, 597.6, 'D', .26, 62, 4, .5, 1.8, -.4); M.som('sinos', 594.6, sino(62, 5., .5, 1.25), .24); M.gota(594.62, 12, .4, 5); M.som('dedos', 594.6, koto(TOM - 12, .6), .24)

ATOS = {'prologo': (prologo, 0, 55.75), 'primeiro': (primeiro, 55.75, 131.49), 'bambuzal': (bambuzal, 131.49, 204.11), 'papel': (papel, 204.11, 263.94), 'torre': (torre, 263.94, 341.49), 'tempestade': (tempestade, 341.49, 421.28), 'mare': (mare, 421.28, 489.24), 'final': (final, 489.24, 534.91), 'epilogo': (epilogo, 534.91, 600.)}
def faz(k):
    f, a, b = ATOS[k]; t = time.time(); M = Musica(a, b, len(k)); f(M); pasta = sys.argv[1]
    for n, p in M.P.items(): np.save(f'{pasta}/mus_{k}_{n}.npy', p.x)
    return k, round(time.time() - t, 1), {n: (round(float(np.abs(p.x).max()), 2), round(20 * np.log10(float(np.sqrt((p.x ** 2).mean())) + 1e-9), 1)) for n, p in M.P.items()}
if __name__ == '__main__':          # python musica.py pasta [atos...]
    q = sys.argv[2:] or list(ATOS)
    with Pool(4) as P:
        for r in P.imap_unordered(faz, q): print(*r, flush=True)
