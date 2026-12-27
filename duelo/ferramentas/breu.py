"""BREU, o ninja caligrafo: corpo de arraia-jamanta, capuz largo com dois lobos, faixas vermelhas e cauda com ferrao."""
import numpy as np
from escultura import *
from pecas import *

D1 = norm([.74, -.67, -.03])
D2 = norm([.68, -.69, .25])
_br = np.array([.166, 1.405, -.008])
_an = _br + D1 * .275
_ma = _an + D2 * .258
ESC_MAO = 1.02
DEDOS = [(.026, .046, .040), (.000, .050, .043), (-.026, .044, .038)]
CAUDA = [(0, .985, -.085), (0, .935, -.215), (0, .862, -.335), (0, .770, -.445), (0, .668, -.545), (0, .565, -.650),
         (0, .470, -.765), (0, .390, -.890), (0, .328, -1.025), (0, .288, -1.165)]
PONTA = (0, .270, -1.33)

OSSOS = {
    'quadril': (None, (0, .98, 0)), 'lombar': ('quadril', (0, 1.07, 0)), 'torax': ('lombar', (0, 1.185, 0)),
    'peito': ('torax', (0, 1.305, -.005)), 'pescoco': ('peito', (0, 1.480, -.012)), 'cabeca': ('pescoco', (0, 1.572, .008)),
    'mandibula': ('cabeca', (0, 1.605, .035)),
    'orelhaL': ('cabeca', (.098, 1.705, .100)), 'orelha2L': ('orelhaL', (.121, 1.700, .175)),
    'palpebraL': ('cabeca', (.0430, 1.650, .0535)), 'sobrancelhaL': ('cabeca', (.040, 1.676, .098)),
    'orelhaR': ('cabeca', (-.098, 1.705, .100)), 'orelha2R': ('orelhaR', (-.121, 1.700, .175)),
    'palpebraR': ('cabeca', (-.0430, 1.650, .0535)), 'sobrancelhaR': ('cabeca', (-.040, 1.676, .098)),
}


def _lado(s):
    m = np.array([1 if s == 'L' else -1, 1, 1])
    d = norm(D2)
    t = norm(np.array([0, 0, 1.]) - d * d[2])
    n = np.cross(d, t)
    b = lambda p: tuple(np.asarray(p) * m)
    k = ESC_MAO
    O = {'clav' + s: ('peito', b((.032, 1.418, 0))), 'braco' + s: ('clav' + s, b(_br)), 'ante' + s: ('braco' + s, b(_an)),
         'mao' + s: ('ante' + s, b(_ma))}
    for i, (dt, L1, L2) in enumerate(DEDOS):
        p0 = _ma + d * .088 * k + t * dt * k
        O[f'd{i + 1}a{s}'] = ('mao' + s, b(p0))
        O[f'd{i + 1}b{s}'] = (f'd{i + 1}a{s}', b(p0 + d * L1 * k))
    p0 = _ma + d * .026 * k + t * .036 * k + n * .008 * k
    dd = norm(d * .62 + t * .72 + n * .30)
    O['d4a' + s] = ('mao' + s, b(p0))
    O['d4b' + s] = ('d4a' + s, b(p0 + dd * .044 * k))
    O.update({'coxa' + s: ('quadril', b((.084, .950, 0))), 'canela' + s: ('coxa' + s, b((.102, .540, .045))),
              'pe' + s: ('canela' + s, b((.114, .152, -.058))), 'dedo' + s: ('pe' + s, b((.120, .036, .062)))})
    return O


OSSOS.update(_lado('L'))
OSSOS.update(_lado('R'))
for _i, _p in enumerate(CAUDA):
    OSSOS[f'cauda{_i + 1}'] = ('quadril' if _i == 0 else f'cauda{_i}', _p)
C = {m: v for m, (_, v) in OSSOS.items()}
_t = norm(np.array([0, 0, 1.]) - D2 * D2[2])
MEDIDAS = dict(quadril=.98, dedo=.036, maos=dict(d=D2.tolist(), t=_t.tolist(), n=np.cross(D2, _t).tolist()))

couro = Mat(COURO, '#2c1a4a', .42)
couro_esc = Mat(COURO, '#1a1030', .40)
ventre = Mat(COURO, '#bfa9d8', .50)
guelra = Mat(GUELRA, '#5a1038', .4)
faixa = Mat(FAIXA, '#e8412c', .84)
faixa_esc = Mat(FAIXA, '#a52a20', .86)
mascara = Mat(MASCARA, '#e8412c', .84)
tecido = Mat(PANO, '#1f1730', .82)
calcao_m = Mat(CALCAO, '#1f1730', .82)
osso_m = Mat(OSSO_, '#eadfcb', .42)
laca = Mat(LACA, '#2c0f1d', .16)
placa = Mat(OMBREIRA, '#34101c', .18)
ouro = Mat(METAL, '#d59a45', .28, 1.)
vidro = Mat(VIDRO, '#2a1244', .06)
rolha = Mat(CORDA, '#9a7448', .8)
boca = Mat(PELE, '#2a0f22', .5)


def corpo():
    p = Parte('corpo', .0056)
    q = couro
    p.eli((0, .975, .000), (.116, .088, .086), 'quadril', q)
    p.eli((0, 1.075, .002), (.096, .115, .072), 'lombar', q, .05)
    p.eli((0, 1.175, .002), (.112, .105, .084), 'torax', q, .05)
    p.eli((0, 1.295, -.006), (.140, .140, .101), 'peito', q, .05)
    n0 = len(p.P)
    p.eli((.064, 1.340, .066), (.072, .050, .028), 'peito', q, .022, rot=(6, 14, -16))
    for y, w, o in ((1.185, .030, 'torax'), (1.125, .029, 'lombar'), (1.067, .026, 'lombar')):
        p.eli((.027, y, .068), (w * .88, .028, .017), o, q, .010)
    p.eli((.088, 1.230, -.034), (.040, .135, .052), 'torax', q, .05, rot=(4, 0, -15))
    p.eli((.062, 1.330, -.075), (.060, .078, .034), 'peito', q, .02, rot=(0, 0, 16))
    p.cap((.020, 1.505, -.022), (.140, 1.425, -.016), .040, .034, 'clavL', q, .035)
    p.cap((.022, 1.420, .052), (.140, 1.425, .010), .010, .010, 'clavL', q, .024)
    p.eli((.176, 1.396, -.007), (.053, .062, .055), 'bracoL', q, .018, rot=(0, 0, 38))
    b, a, m = np.array(C['bracoL']), np.array(C['anteL']), np.array(C['maoL'])
    p.cap(b, a, .038, .031, 'bracoL', q, .02)
    R = base_y(a - b)
    p.eli(b + (a - b) * .52 + R[:, 2] * .016, (.030, .080, .030), 'bracoL', q, .012, R=R)
    p.eli(b + (a - b) * .46 - R[:, 2] * .019, (.031, .092, .029), 'bracoL', q, .012, R=R)
    p.eli(a, (.031, .031, .031), 'anteL', q, .02)
    R = base_y(m - a)
    p.eli(a + (m - a) * .26 + R[:, 0] * .005, (.037, .086, .036), 'anteL', q, .016, R=R)
    p.cap(a, m, .034, .024, 'anteL', q, .02)
    h, k, t, d = (np.array(C[x]) for x in ('coxaL', 'canelaL', 'peL', 'dedoL'))
    p.cap(h, k, .076, .047, 'coxaL', q, .03)
    R = base_y(k - h)
    p.eli(h + (k - h) * .42 + [0, 0, .022], (.058, .150, .056), 'coxaL', q, .02, R=R)
    p.eli(h + (k - h) * .40 + [0, 0, -.026], (.054, .145, .050), 'coxaL', q, .02, R=R)
    p.eli(h + (k - h) * .84 + [-.020, 0, .020], (.026, .044, .028), 'coxaL', q, .012, R=R)
    p.eli(k + [0, 0, .012], (.042, .046, .042), 'canelaL', q, .016)
    p.cap(k, t, .045, .026, 'canelaL', q, .02)
    p.eli(k + (t - k) * .32 + [.004, 0, -.028], (.040, .098, .040), 'canelaL', q, .018, rot=(14, 0, 0))
    p.espelhar(n0)
    p.cap((0, 1.42, -.016), (0, 1.60, .004), .050, .044, 'pescoco', q, .035)
    p.cap((0, 1.05, .080), (0, 1.27, .090), .004, .005, 'torax', None, .012, TIRA)
    p.cap((0, 1.29, .108), (0, 1.40, .088), .006, .003, 'peito', None, .014, TIRA)
    p.cap((0, 1.02, -.088), (0, 1.42, -.112), .010, .010, 'torax', None, .025, TIRA)
    # cauda
    pts = [np.array(q) for q in CAUDA] + [np.array(PONTA)]
    rr = [.052, .042, .034, .028, .0235, .020, .0175, .0155, .014, .0125, .010]
    p.cap((0, 1.00, -.03), pts[0], .06, .052, 'quadril', q, .04)
    for i in range(10):
        p.cap(pts[i], pts[i + 1], rr[i], rr[i + 1], f'cauda{i + 1}', q, .008)
    # ferrao: lamina de osso com farpas
    a, b = pts[-1], pts[-1] + np.array([0, .030, -.215])
    p.cap(pts[9] + (pts[10] - pts[9]) * .7, a, .017, .015, 'cauda10', faixa, .003)
    p.cap(a, b, .017, .0016, 'cauda10', osso_m, .003, chato=(.38, 1.25), frente=(0, 1, 0))
    for i in range(5):
        c = a + (b - a) * (.20 + i * .14)
        p.cap(c + [0, .008, 0], c + [0, .030 - i * .002, .026], .0062, .0012, 'cauda10', osso_m, .002, chato=(.5, 1))
        p.cap(c + [0, -.008, 0], c + [0, -.028 + i * .002, .026], .0062, .0012, 'cauda10', osso_m, .002, chato=(.5, 1))

    def cor(v, N, Cc, M):
        """Barriga clara com borda irregular, como nas arraias de verdade."""
        r = fbm(v * [14, 14, 14], 3, 3) * .32
        f = np.clip((N[:, 2] + r * .9 - .34) / .16, 0, 1)
        f *= np.clip((.118 + r * .05 - np.abs(v[:, 0])) / .018, 0, 1) * (v[:, 1] > .90) * (v[:, 2] > 0)
        q = np.zeros(len(v))
        for s in (1, -1):         # parte de dentro dos bracos
            d = (v - np.array(C['bracoL']) * [s, 1, 1])
            q = np.maximum(q, np.where((v[:, 0] * s > .19), np.clip((-(N @ np.array([s * .67, .74, 0])) + r - .45) / .2, 0, 1), 0))
        f = np.maximum(f, q) * (M[:, 0] == COURO)
        manchas = np.clip((fbm(v * 38, 2, 9) - .32) / .1, 0, 1) * f
        cc = ventre.cor * (1 - .55 * manchas[:, None])
        return Cc * (1 - f[:, None]) + cc * f[:, None], M
    return p, cor


VOLTAS = 32.


def volta(v, a, b, passo, incl):
    """Coordenada continua de faixa enrolada: distancia no eixo + inclinacao da volta."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = norm(b - a)
    R = base_y(d)
    q = v - a
    c = q @ R[:, 2] / (np.hypot(q @ R[:, 0], q @ R[:, 2]) + 1e-6)
    return (q @ d + incl * c) / passo + 4


def faixas():
    """Faixas de pano nos antebracos, canelas, pes e cintura."""
    p = Parte('faixas', .0044, suave_osso=.02, suave_cor=.004)
    a, m = np.array(C['anteL']), np.array(C['maoL'])
    k, t, d = np.array(C['canelaL']), np.array(C['peL']), np.array(C['dedoL'])
    n0 = 0
    p.cap(a + (m - a) * .22, m + (m - a) * .02, .0435, .0325, 'anteL', faixa, .004)
    p.cap(k + (t - k) * .26, t, .0480, .0318, 'canelaL', faixa, .012)
    p.eli(k + (t - k) * .40 + [.004, 0, -.024], (.0415, .080, .0405), 'canelaL', faixa, .02, rot=(14, 0, 0))
    # pe em bico, com dedo separado
    p.eli(t + [0, -.004, -.004], (.030, .034, .036), 'peL', faixa, .016)
    p.cap(t, d + [0, .010, 0], .031, .028, 'peL', faixa, .016, chato=(1.05, .92))
    p.cap(d + [-.017, 0, 0], d + [-.022, -.013, .074], .0215, .0135, 'dedoL', tecido, .006, chato=(1, .85))
    p.cap(d + [.012, 0, 0], d + [.016, -.013, .062], .0250, .0150, 'dedoL', tecido, .006, chato=(1.15, .82))
    p.espelhar(n0)
    for i, (y, inc) in enumerate(((1.052, 3), (1.030, -4), (1.008, 2), (.988, -3))):
        p.tor((0, y, .000), .104, .0155, 'quadril', faixa if i % 2 else faixa_esc, .006, rot=(inc, 0, inc * .8), chato=(1.09, .84))
    # no da faixa na cintura, do lado esquerdo atras
    c = np.array([-.088, 1.022, -.062])
    p.eli(c, (.026, .024, .024), 'quadril', faixa, .004)
    p.tor(c + [-.012, .016, -.010], .021, .009, 'quadril', faixa, .004, rot=(60, 40, 0), chato=(1.3, .7))
    p.tor(c + [-.010, -.012, -.014], .021, .009, 'quadril', faixa_esc, .004, rot=(100, 40, 20), chato=(1.3, .7))

    def uvf(v):
        x = np.zeros(len(v))
        for s in (1, -1):
            e = np.array([s, 1, 1])
            lado = v[:, 0] * s > 0
            x = np.where(lado & (v[:, 0] * s > .28), volta(v, a * e, m * e, .024, .007), x)
            x = np.where(lado & (v[:, 1] < .50) & (v[:, 1] > .165), volta(v, k * e, t * e, .029, .009), x)
            x = np.where(lado & (v[:, 1] <= .165), volta(v, t * e, d * e, .027, .006) + 12, x)
        x = np.where((v[:, 1] > .9) & (np.abs(v[:, 0]) < .2), (v[:, 1] + v[:, 0] * .06 - .94) / .021 + 2, x)
        return np.stack([x / VOLTAS, np.zeros(len(v))], 1)
    return p, uvf


def calcao():
    q = calcao_m
    p = Parte('calcao', .0060, suave_osso=.03, suave_cor=.004)
    p.eli((0, .985, -.002), (.124, .075, .097), 'quadril', q, .03)
    p.eli((0, .915, .000), (.080, .080, .092), 'quadril', q, .04)
    n0 = len(p.P)
    h, k = np.array(C['coxaL']), np.array(C['canelaL'])
    p.cap(h + [.004, .0, 0], h + (k - h) * .58, .090, .0755, 'coxaL', q, .03)
    p.eli(h + (k - h) * .46 + [.004, 0, 0], (.090, .060, .086), 'coxaL', q, .04)
    p.espelhar(n0)
    p.cx((0, .59, 0), (.4, .118, .3), 'quadril', None, .001, .001, TIRA)

    def relevo(v, N, Cc, M):
        s = np.sign(v[:, 0])
        ang = np.arctan2(v[:, 2], np.abs(v[:, 0]) - .09)
        t = np.clip((.95 - v[:, 1]) / .2, 0, 1)
        w = fbm(np.stack([ang * 1.4 + s * 4, v[:, 1] * 4, s * 2], 1), 2, 8)
        v = v + N * ((np.sin(ang * 6 + w * 5) * .0035 + w * .010) * t)[:, None]
        return v, Cc, M
    return p, relevo


def cabeca():
    p = Parte('cabeca', .0033, suave_osso=.012, suave_cor=.005)
    q = couro
    p.eli((0, 1.655, .002), (.079, .080, .088), 'cabeca', q)
    p.eli((0, 1.612, .040), (.052, .048, .056), 'cabeca', q, .03)
    p.eli((0, 1.597, .058), (.034, .026, .036), 'mandibula', q, .014)
    p.eli((0, 1.626, .086), (.016, .014, .014), 'cabeca', q, .016)         # focinho curto
    # capuz: o corpo largo da jamanta
    p.eli((0, 1.722, -.012), (.118, .058, .124), 'cabeca', q, .03)
    p.eli((0, 1.712, .072), (.112, .026, .062), 'cabeca', q, .03, rot=(8, 0, 0))
    p.cap((0, 1.735, -.055), (0, 1.600, -.060), .062, .050, 'cabeca', q, .05, chato=(1.1, 1))
    p.cap((0, 1.600, -.060), (0, 1.455, -.046), .050, .034, 'pescoco', q, .04, chato=(1.15, 1))
    p.cap((0, 1.770, .02), (0, 1.755, -.11), .010, .016, 'cabeca', q, .03)
    n0 = len(p.P)
    p.cap((.070, 1.712, -.012), (.190, 1.688, -.036), .062, .030, 'cabeca', q, .04, chato=(.34, 1.25), frente=(0, 0, 1))
    p.cap((.180, 1.690, -.034), (.292, 1.640, -.088), .030, .0035, 'cabeca', q, .02, chato=(.40, 1.2), frente=(0, 0, 1))
    # lobos da frente
    p.tubo([(.082, 1.706, .096), (.114, 1.704, .150), (.126, 1.694, .202), (.116, 1.674, .246), (.094, 1.654, .268)],
           [.030, .027, .0225, .0160, .0060], ['orelhaL', 'orelhaL', 'orelha2L', 'orelha2L'], q, .012, chato=(1, .62), frente=(0, 1, 0))
    # testa sobre os olhos, orbita funda e macas do rosto
    p.eli((.046, 1.624, .062), (.030, .018, .022), 'cabeca', q, .018, rot=(0, 25, 14))
    p.cap((.006, 1.664, .094), (.086, 1.704, .056), .0135, .0125, 'sobrancelhaL', q, .018)
    p.eli((.0450, 1.6505, .080), (.0300, .0128, .034), 'cabeca', None, .004, TIRA, rot=(0, 24, 20))
    p.espelhar(n0)
    p.tubo([(-.026, 1.603, .088), (-.012, 1.598, .098), (.012, 1.598, .098), (.027, 1.605, .087)], [.0016, .0024, .0024, .0016], 'mandibula', boca, .003, TIRA)

    def cor(v, N, Cc, M):
        r = fbm(v * 16, 3, 4) * .30
        baixo = np.clip((-N[:, 1] + r - .30) / .2, 0, 1) * (v[:, 1] < 1.715)
        rosto = np.clip((1.640 + r * .05 - v[:, 1]) / .010, 0, 1) * np.clip((v[:, 2] - .0) / .02, 0, 1)
        f = np.maximum(baixo * (np.abs(v[:, 0]) > .06), rosto)
        # mascara natural escura em volta dos olhos
        olho = np.clip(1.5 - np.hypot((np.abs(v[:, 0]) - .046) / .044, (v[:, 1] - 1.654) / .024), 0, 1) * (v[:, 2] > .03)
        f *= 1 - np.clip(olho * 2, 0, 1)
        f *= (M[:, 0] == COURO)
        manchas = np.clip((fbm(v * 42, 2, 5) - .30) / .1, 0, 1) * f
        Cc = Cc * (1 - f[:, None]) + ventre.cor * (1 - .5 * manchas[:, None]) * f[:, None]
        Cc = Cc * (1 - .55 * np.clip(olho * 1.5, 0, 1))[:, None]
        return Cc, M
    return p, cor


def mascara_rosto():
    p = Parte('mascara', .0032, suave_osso=.02, suave_cor=.003)
    p.eli((0, 1.600, .030), (.0670, .0400, .0745), 'cabeca', mascara, .01)
    p.eli((0, 1.622, .072), (.0300, .0200, .0320), 'cabeca', mascara, .02)
    p.cap((0, 1.56, .012), (0, 1.60, .02), .055, .062, 'cabeca', mascara, .02)
    p.eli((0, 1.700, .07), (.2, .058, .12), 'cabeca', None, .004, TIRA)

    def uvf(v):
        y = (1.66 - v[:, 1] + np.abs(v[:, 0]) * .22 - v[:, 2] * .12)
        return np.stack([(y / .0165 + 2) / VOLTAS, np.zeros(len(v))], 1)
    return p, uvf


def equipamento():
    """Ombreira de laca, tubo do pincel, correia e vidro de tinta."""
    p = Parte('equip', .0040, suave_osso=.02, suave_cor=.0025)
    # tubo do pincel nas costas
    t0, t1 = np.array([-.118, 1.420, -.136]), np.array([.104, 1.060, -.122])
    u = norm(t1 - t0)
    p.cap(t0, t1, .0205, .0185, 'peito', laca, .001)
    for s, r in ((.03, .0235), (.16, .0225), (.88, .0215), (.97, .0225)):
        p.tor(t0 + (t1 - t0) * s, r * .86, .0055, 'peito', ouro, .002, R=base_y(u))
    p.cap(t0 + u * -.004, t0 + u * -.05, .0165, .0165, 'peito', None, .001, TIRA)
    # vidro de tinta na cintura
    c = np.array([-.140, .965, .046])
    p.eli(c, (.030, .034, .030), 'quadril', vidro, .002)
    p.cap(c + [0, .030, 0], c + [0, .044, 0], .0135, .0125, 'quadril', vidro, .004)
    p.cap(c + [0, .046, 0], c + [0, .060, 0], .0115, .0125, 'quadril', rolha, .001)
    p.tor(c + [0, .032, 0], .0150, .0040, 'quadril', ouro, .001)
    return p


def ombreira():
    """Quatro laminas de laca, curvas, uma sobre a outra, seguindo o ombro."""
    b, a = np.array(C['bracoL']), np.array(C['anteL'])
    d = norm(a - b)
    fora = norm(np.array([.67, .74, 0]))
    fora = norm(fora - d * fora.dot(d))
    lado = np.cross(d, fora)
    pc = []
    for i in range(4):
        s0, s1 = -.052 + i * .036, -.052 + i * .036 + .054
        abre = np.radians(82 - i * 6)
        for face in (1, -1):
            def pos(u, v, i=i, s0=s0, s1=s1, abre=abre, face=face):
                g = (u * 2 - 1) * abre
                s = s0 + (s1 - s0) * v
                r0 = np.interp(s, [-.06, -.02, .02, .10], [.030, .062, .073, .066])
                r = r0 + .004 + v ** 1.5 * .013 + (.0032 if face > 0 else 0) + (.004 * np.cos(g))
                # cantos arredondados
                s = s - (np.abs(u * 2 - 1) ** 6) * .010 * v
                c = b + np.outer(s, d)
                return c + np.outer(np.cos(g) * r, fora) + np.outer(np.sin(g) * r * 1.02, lado)
            pc.append(grade_uv(pos, OSSOS, 'bracoL' if i else 'clavL', placa, 18, 5, fechar_u=False, nome='ombreira', inverter=face < 0,
                               ao=1. if face > 0 else .35))
    # cordoes que prendem as laminas
    p = Parte('cordoes', .0034)
    for g in (-38, 0, 38):
        g = np.radians(g)
        q = lambda s, r: b + d * s + fora * np.cos(g) * r + lado * np.sin(g) * r
        p.tubo([q(-.030, .074), q(.004, .0865), q(.040, .0885), q(.078, .0850)], [.0032] * 4, 'bracoL', faixa, .002)
    pc.append(p.malhar(500, OSSOS))
    return pc


def correia(campo):
    """Correia diagonal colada no corpo: procura a superficie em cada direcao."""
    c0 = np.array([0, 1.245, -.004])
    ex = norm([.72, -.69, 0])
    ez = np.array([0, 0, 1.])
    n = 72
    ang = np.linspace(0, 2 * np.pi, n + 1)
    dirs = np.outer(np.sin(ang), ex) + np.outer(np.cos(ang), ez)
    lo, hi = np.zeros(n + 1), np.full(n + 1, .32)
    for _ in range(22):
        m = (lo + hi) / 2
        f = campo_pontos(campo, c0 + dirs * m[:, None]) < .0035
        lo, hi = np.where(f, m, lo), np.where(f, hi, m)
    r = (lo + hi) / 2
    for _ in range(3):
        r[:-1] = np.maximum(r[:-1], (np.roll(r[:-1], 1) + np.roll(r[:-1], -1)) / 2)
        r[-1] = r[0]

    def pos(u, v):
        i = v * 2 * np.pi
        D = np.outer(np.sin(i), ex) + np.outer(np.cos(i), ez)
        P = c0 + D * np.interp(i, ang, r)[:, None]
        lado = np.cross(ex, ez)
        a = u * 2 * np.pi
        return P + np.outer(np.cos(a) * .0150, lado) + D * (np.sin(a) * .0036)[:, None]

    def peso(u, v, nomes):
        i = v * 2 * np.pi
        y = (c0 + (np.outer(np.sin(i), ex) + np.outer(np.cos(i), ez)) * np.interp(i, ang, r)[:, None])[:, 1]
        W = np.zeros((len(u), len(nomes)))
        t = np.clip((y - 1.10) / .16, 0, 1)
        W[:, nomes.index('peito')] = t
        W[:, nomes.index('torax')] = 1 - t
        return W
    return grade_uv(pos, OSSOS, peso, Mat(LACA, '#4a1f22', .5), 8, 72, nome='correia')


def olhos():
    pc = []
    olho = Mat(OLHO2, '#ffffff', .1, 0, 1)
    pal = Mat(COURO, '#1a1434', .42)
    c, r = np.array(C['palpebraL']), .0245
    olhar = norm([.36, .0, 1])

    def esfera(raio, u0, u1, v0, v1, nu, nv, R, osso, mat, nome):
        def pos(u, v):
            a, b = np.radians(u0 + (u1 - u0) * u), np.radians(v0 + (v1 - v0) * v)
            return np.stack([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], 1) * raio @ R.T + c
        return grade_uv(pos, OSSOS, osso, mat, nu, nv, fechar_u=False, nome=nome)
    R = np.stack([norm(np.cross([0, 1, 0], olhar)), [0, 1, 0], olhar], 1)
    R[:, 1] = np.cross(R[:, 2], R[:, 0])
    pc.append(esfera(r, -100, 100, -80, 80, 18, 14, R, 'cabeca', olho, 'olho'))
    ang = np.radians(-22)
    R = R @ np.array([[np.cos(ang), -np.sin(ang), 0], [np.sin(ang), np.cos(ang), 0], [0, 0, 1]]).T
    pc.append(esfera(r * 1.075, -98, 98, 13, 100, 18, 8, R, 'palpebraL', pal, 'palpebra'))
    pc.append(esfera(r * 1.06, -98, 98, -100, -24, 18, 6, R, 'cabeca', pal, 'palpebra_baixo'))
    return pc


def montar(detalhe=1.):
    k = detalhe
    co, cor = corpo()
    cab, corc = cabeca()
    fx, uf = faixas()
    cal, rc = calcao()
    ms, um = mascara_rosto()
    eq = equipamento()
    mao = maos(OSSOS, MEDIDAS, ESC_MAO, couro, osso_m, DEDOS, (.0125, .0108, .0085), 'garra')
    soma = lambda *P: np.concatenate([x.Ps[x.Ps[:, 1] == SOMA] if i else x.Ps for i, x in enumerate(P)])
    P = [co.malhar(14000 * k, OSSOS, pos_cor=cor, campo_ao=soma(co, fx, cal, eq)),
         cab.malhar(11000 * k, OSSOS, pos_cor=corc),
         fx.malhar(9000 * k, OSSOS, uvf=uf),
         cal.malhar(4500 * k, OSSOS, relevo=rc, campo_ao=soma(cal, fx), uvf=lambda v: np.stack([np.zeros(len(v)), np.clip((1.05 - v[:, 1]) / .4, 0, 1)], 1)),
         ms.malhar(2600 * k, OSSOS, campo_ao=soma(ms, cab), uvf=um),
         eq.malhar(4200 * k, OSSOS)]
    m = mao.malhar(3000 * k, OSSOS)
    P += [m, espelhar_malha(m, OSSOS)]
    for q in olhos():
        P += [q, espelhar_malha(q, OSSOS)]
    tronco = np.array([q for q, o in zip(co.P, co.osso) if o in ('quadril', 'lombar', 'torax', 'peito') and q[1] == SOMA])
    P += [correia(tronco)] + ombreira()
    return P
