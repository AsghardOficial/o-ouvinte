"""SERPENTE-PINCEL: a cabeca da fera que Breu desenha (meio moreia, meio arraia). Frente = +z, origem na nuca.
Esculpida em 1/4 do tamanho (o filme aumenta 4 vezes). Tipos: 1 pele, 2 boca, 3 dente, 4 labio."""
import numpy as np
from escultura import *

E4 = .25
P = lambda x, y, z: (x * E4, y * E4, z * E4)
OSSOS = {'cabeca': (None, (0, 0, 0)), 'mandibula': ('cabeca', P(0, -.12, .28))}
for _s, _m in (('L', 1), ('R', -1)):
    OSSOS.update({'lobo1' + _s: ('cabeca', P(.42 * _m, .34, .55)), 'lobo2' + _s: ('lobo1' + _s, P(1.00 * _m, .66, -.45)),
                  'aba1' + _s: ('cabeca', P(.64 * _m, 0, 1.05)), 'aba2' + _s: ('aba1' + _s, P(.98 * _m, -.05, 1.60))})
MEDIDAS = dict(escala=4, olho=[.60, .235, 1.03], raio=.165)

pele = Mat(1, '#1b1426', .50)
fundo = Mat(1, '#0a0710', .7)
nad = Mat(1, '#120d1c', .46)
labio = Mat(4, '#c22a1c', .5)
boca = Mat(2, '#a81a14', .36)
dente = Mat(3, '#f3ead6', .32)
LABIO = [(.80, -.14, .28), (.75, -.13, .85), (.62, -.12, 1.36), (.38, -.11, 1.82), (0, -.10, 2.08)]
LABIO2 = [(.74, -.23, .35), (.69, -.22, .88), (.56, -.21, 1.34), (.34, -.20, 1.74), (0, -.20, 1.96)]


def r_(v):
    return tuple(x * E4 for x in v)


def cranio():
    c = Parte('cranio', .0042, .03)
    c.eli(P(0, .13, .70), r_((.78, .42, 1.0)), 'cabeca', pele, .02)
    c.eli(P(0, .07, 1.50), r_((.56, .28, .62)), 'cabeca', pele, .03)
    c.cap(P(0, -.02, -.55), P(0, .04, .35), .61 * E4, .66 * E4, 'cabeca', pele, .03, chato=(1.05, .88), frente=(0, 1, 0))
    i = len(c.P)
    c.tubo([P(.20, .50, .25), P(.40, .52, .78), P(.56, .41, 1.18), P(.47, .24, 1.56)], [.016, .030, .028, .012], 'cabeca', pele, .012)
    c.tubo([P(.10, .52, .20), P(.13, .50, .80), P(.12, .37, 1.40), P(.08, .27, 1.95)], [.010, .016, .013, .008], 'cabeca', pele, .010)
    c.eli(P(.58, -.02, .55), r_((.30, .30, .54)), 'cabeca', pele, .025)
    c.tubo([P(*q) for q in LABIO], [.016, .019, .019, .018, .018], 'cabeca', labio, .008)
    # barbatanas-chifre que saem da testa para tras, como duas pinceladas
    c.tubo([P(.40, .34, .62), P(.72, .56, .25), P(.98, .68, -.40), P(1.16, .66, -1.10), P(1.20, .52, -1.85)], [.046, .044, .036, .022, .004],
           ['lobo1L', 'lobo1L', 'lobo2L', 'lobo2L'], nad, .016, chato=(1, .30), frente=(-.35, 1, .15))
    c.tubo([P(.50, .22, .20), P(.84, .30, -.25), P(1.02, .28, -.85), P(1.04, .16, -1.40)], [.034, .032, .020, .003], ['lobo1L', 'lobo1L', 'lobo2L'],
           nad, .014, chato=(1, .30), frente=(-.25, 1, .1))
    # lobos da boca, como os de uma arraia
    c.tubo([P(.64, .0, 1.05), P(.90, .0, 1.42), P(1.02, -.06, 1.90), P(.92, -.16, 2.36)], [.040, .038, .028, .005], ['aba1L', 'aba1L', 'aba2L'], nad,
           .016, chato=(1, .34), frente=(.15, 1, 0))
    c.eli(P(.63, .235, 1.03), r_((.20, .165, .235)), 'cabeca', fundo, .006, TIRA)
    c.cap(P(.15, .25, 1.96), P(.21, .15, 2.04), .009, .007, 'cabeca', labio, .006, TIRA)
    for k in range(5):
        c.cap(P(.70 - k * .012, .24, .02 - k * .13), P(.80 - k * .02, -.18, .12 - k * .13), .0055, .0055, 'cabeca', labio, .004, TIRA)
    c.espelhar(i)
    c.cx(P(0, -.64, 1.30), r_((1.05, .48, 1.25)), 'cabeca', boca, .004, .006, TIRA)
    c.eli(P(0, -.15, 1.16), r_((.50, .24, .80)), 'cabeca', boca, .012, TIRA)
    c.cap(P(0, -.12, .8), P(0, .0, -.8), .30 * E4, .30 * E4, 'cabeca', boca, .012, TIRA)
    return c


def queixo():
    q = Parte('queixo', .0042, .03)
    q.eli(P(0, -.34, 1.02), r_((.68, .24, .98)), 'mandibula', pele, .02)
    q.eli(P(0, -.34, .18), r_((.58, .30, .62)), 'cabeca', pele, .03)
    q.tubo([P(0, -.50, 1.62), P(0, -.68, 1.90), P(0, -.70, 2.24)], [.024, .015, .003], 'mandibula', nad, .014)
    i = len(q.P)
    q.tubo([P(*a) for a in LABIO2], [.014, .016, .016, .015, .015], 'mandibula', labio, .008)
    q.tubo([P(.26, -.50, 1.35), P(.34, -.66, 1.50), P(.40, -.70, 1.76)], [.018, .011, .003], 'mandibula', nad, .012)
    q.espelhar(i)
    q.cx(P(0, .28, 1.05), r_((1.2, .46, 1.5)), 'mandibula', boca, .004, .006, TIRA)
    q.eli(P(0, -.12, 1.14), r_((.52, .27, .82)), 'mandibula', boca, .010, TIRA)
    q.cap(P(0, -.16, .6), P(0, -.10, -.7), .29 * E4, .29 * E4, 'cabeca', boca, .012, TIRA)
    q.tubo([P(0, -.38, .55), P(0, -.34, 1.0), P(0, -.27, 1.38), P(0, -.29, 1.70)], [.042, .046, .036, .012], 'mandibula', boca, .010, chato=(1, .42), frente=(0, 1, 0))
    return q


def dentes():
    d = Parte('dentes', .0030, .02)
    def ponto(L, u):
        A = np.array(L); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; u *= s[-1]
        return np.array([np.interp(u, s, A[:, a]) for a in range(3)])
    for lab, n, sy, osso in ((LABIO, 13, -1, 'cabeca'), (LABIO2, 11, 1, 'mandibula')):
        for i in range(n):
            u = .10 + .88 * i / (n - 1); p = ponto(lab, u); g = np.exp(-((u - .80) / .10) ** 2) if sy < 0 else np.exp(-((u - .70) / .09) ** 2)
            c = .13 + .10 * u + .20 * g; r = .030 + .020 * g + .006 * u
            a = p + [-.035, sy * -.02, -.02]; m = a + np.array([-.015, sy * c * .55, .012]); b = a + np.array([-.055, sy * c, -.05])
            d.tubo([P(*a), P(*m), P(*b)], [r * E4, r * .74 * E4, .0010], osso, dente, .002)
    return d.espelhar()


def relevo(claro):
    cl, bo = np.array([.80, .76, .86]), np.array([.93, .88, .84])

    def f(v, N, C, M):
        X = v / E4
        a, b = fbm(X * [4.5, 4.5, 1.1], 4, 3), fbm(X * [11, 11, 1.7], 4, 7)
        t1 = (M[:, 0] == 1)
        s = np.clip((b - np.quantile(b, .66)) / (np.quantile(b, .90) - np.quantile(b, .66)), 0, 1) * t1
        baixo = np.clip((-.30 - X[:, 1]) / .16, 0, 1) * t1 * claro
        placa = .5 + .5 * np.sin(X[:, 2] * 24)
        v2 = v + N * ((a - a.mean()) * .020 * t1 + s * .0012 - baixo * (placa < .25) * .0022)[:, None]
        C = C * (1 - s[:, None] * .55) + cl * s[:, None] * .55
        C = C * (1 - baixo[:, None] * .85) + bo * (.45 + .55 * (placa > .25))[:, None] * baixo[:, None] * .85
        return v2, C, M
    return f


def montar(detalhe=1.):
    c, q, d = cranio(), queixo(), dentes()
    k = detalhe
    return [c.malhar(17000 * k, OSSOS, relevo=relevo(0)), q.malhar(9000 * k, OSSOS, relevo=relevo(1)), d.malhar(4200 * k, OSSOS)]
