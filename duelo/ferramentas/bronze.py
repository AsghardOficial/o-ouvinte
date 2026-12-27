"""BRONZE, o monge-carneiro: chifres e manoplas de bronze de sino, juba de la, calca de monge."""
import numpy as np
from escultura import *
from pecas import *

ALT = 1.95
D1 = norm([.76, -.64, -.04])
D2 = norm([.70, -.66, .27])
_br = np.array([.25, 1.545, -.012])
_an = _br + D1 * .305
_ma = _an + D2 * .285

OSSOS = {
    'quadril': (None, (0, 1.02, 0)), 'lombar': ('quadril', (0, 1.12, 0)), 'torax': ('lombar', (0, 1.26, .005)),
    'peito': ('torax', (0, 1.40, -.005)), 'pescoco': ('peito', (0, 1.625, -.015)), 'cabeca': ('pescoco', (0, 1.745, .02)),
    'mandibula': ('cabeca', (0, 1.775, .06)),
    'orelhaL': ('cabeca', (.088, 1.83, -.008)), 'orelha2L': ('orelhaL', (.145, 1.805, -.02)),
    'palpebraL': ('cabeca', (.0535, 1.838, .104)), 'sobrancelhaL': ('cabeca', (.045, 1.872, .118)),
    'orelhaR': ('cabeca', (-.088, 1.83, -.008)), 'orelha2R': ('orelhaR', (-.145, 1.805, -.02)),
    'palpebraR': ('cabeca', (-.0535, 1.838, .104)), 'sobrancelhaR': ('cabeca', (-.045, 1.872, .118)),
}


def _lado(s):
    m = np.array([1 if s == 'L' else -1, 1, 1])
    d, t = D2, None
    d = norm(D2)
    t = norm(np.array([0, 0, 1.]) - d * d[2])
    n = np.cross(d, t)
    b = lambda p: tuple(np.asarray(p) * m)
    O = {
        'clav' + s: ('peito', b((.045, 1.56, 0))), 'braco' + s: ('clav' + s, b(_br)), 'ante' + s: ('braco' + s, b(_an)),
        'mao' + s: ('ante' + s, b(_ma)),
    }
    k = ESC_MAO
    for i, (dt, L1, L2) in enumerate(DEDOS):
        p0 = _ma + d * .088 * k + t * dt * k
        O[f'd{i + 1}a{s}'] = ('mao' + s, b(p0))
        O[f'd{i + 1}b{s}'] = (f'd{i + 1}a{s}', b(p0 + d * L1 * k))
    p0 = _ma + d * .026 * k + t * .036 * k + n * .008 * k
    dd = norm(d * .62 + t * .72 + n * .30)
    O['d4a' + s] = ('mao' + s, b(p0))
    O['d4b' + s] = ('d4a' + s, b(p0 + dd * .044 * k))
    O.update({
        'coxa' + s: ('quadril', b((.112, .985, 0))), 'canela' + s: ('coxa' + s, b((.145, .60, .055))),
        'pe' + s: ('canela' + s, b((.155, .25, -.075))), 'dedo' + s: ('pe' + s, b((.16, .072, .03))),
    })
    return O


ESC_MAO = 1.28
DEDOS = [(.029, .043, .036), (.000, .047, .038), (-.029, .041, .034)]
OSSOS.update(_lado('L'))
OSSOS.update(_lado('R'))
OSSOS['cauda1'] = ('quadril', (0, 1.06, -.12))

MEDIDAS = dict(quadril=1.02, dedo=.072, maos=dict(
    d=D2.tolist(), t=norm(np.array([0, 0, 1.]) - D2 * D2[2]).tolist(),
    n=np.cross(D2, norm(np.array([0, 0, 1.]) - D2 * D2[2])).tolist()))

pelo = Mat(PELO, '#7c4a34', .82)
pelo_claro = Mat(PELO, '#94603f', .82)
pelo_esc = Mat(PELO, '#3d2830', .74)
rosto = Mat(ROSTO, '#5a3834', .74)
rosto_claro = Mat(ROSTO, '#7d4f3e', .74)
focinho = Mat(ROSTO, '#38252c', .60)
nariz = Mat(PELE, '#150e14', .34)
la = Mat(LA, '#f3e7cf', .92)
bronze = Mat(METAL, '#c98a48', .30, 1.)
bronze_esc = Mat(METAL, '#8a5a30', .42, 1.)
pano = Mat(CALCA, '#125a66', .86)
m_manopla = Mat(MANOPLA, '#cd8e4a', .28, 1.)
m_chifre = Mat(CHIFRE, '#c4843f', .32, 1.)
m_sino = Mat(SINO, '#d79a52', .24, 1.)
barra = Mat(PANO, '#e3a23a', .55, .35)
corda = Mat(CORDA, '#e0b878', .85)
unha = Mat(METAL, '#b0733c', .38, 1.)
boca = Mat(PELE, '#3a1016', .5)
C = {m: v for m, (_, v) in OSSOS.items()}


def corpo():
    p = Parte('corpo', .0062)
    p.eli((0, 1.02, 0), (.150, .105, .112), 'quadril', pelo)
    p.eli((0, 1.14, .002), (.138, .150, .104), 'lombar', pelo, .06)
    p.eli((0, 1.265, .002), (.168, .125, .118), 'torax', pelo, .05)
    p.eli((0, 1.405, -.008), (.208, .175, .138), 'peito', pelo, .05)
    # abdomen marcado
    n0 = len(p.P)
    for y, w, o in ((1.255, .040, 'torax'), (1.185, .038, 'lombar'), (1.115, .034, 'lombar')):
        p.eli((.036, y, .096), (w * .88, .034, .024), o, pelo_claro, .010)
    p.eli((.098, 1.445, .088), (.104, .070, .052), 'peito', pelo_claro, .014, rot=(8, 12, -14))
    p.eli((.118, 1.215, .058), (.030, .088, .050), 'torax', pelo, .022, rot=(0, 20, 12))
    for i in range(3):
        p.eli((.150 - i * .010, 1.345 - i * .042, .072 - i * .003), (.030, .017, .026), 'torax', pelo, .012, rot=(0, 35, -34))
    p.eli((.138, 1.345, -.050), (.062, .185, .074), 'torax', pelo, .05, rot=(4, 0, -17))
    p.eli((.096, 1.150, .004), (.058, .110, .092), 'lombar', pelo, .05, rot=(0, 0, 6))
    p.eli((.090, 1.450, -.100), (.085, .100, .048), 'peito', pelo, .02, rot=(0, 0, 18))
    p.cap((.028, 1.65, -.03), (.205, 1.575, -.022), .064, .052, 'clavL', pelo, .04)
    p.cap((.03, 1.545, .085), (.21, 1.575, .02), .018, .016, 'clavL', pelo, .02)
    p.eli((.270, 1.532, -.010), (.092, .100, .092), 'bracoL', pelo, .022, rot=(0, 0, 36))
    # braco: biceps, triceps
    b, a, m = np.array(C['bracoL']), np.array(C['anteL']), np.array(C['maoL'])
    p.cap(b, a, .060, .048, 'bracoL', pelo, .02)
    R = base_y(a - b)
    p.eli(b + (a - b) * .52 + R[:, 2] * .030, (.046, .098, .046), 'bracoL', pelo_claro, .014, R=R)
    p.eli(b + (a - b) * .46 - R[:, 2] * .034 , (.050, .112, .046), 'bracoL', pelo, .014, R=R)
    p.eli(a - R[:, 2] * .012, (.044, .044, .044), 'anteL', pelo, .02)
    R = base_y(m - a)
    p.eli(a + (m - a) * .24 + R[:, 0] * .010, (.058, .105, .056), 'anteL', pelo, .02, R=R)
    p.cap(a, m, .052, .038, 'anteL', pelo_esc, .02)
    # pernas de baixo
    k, h, d = np.array(C['canelaL']), np.array(C['peL']), np.array(C['dedoL'])
    p.cap(C['coxaL'], k, .115, .078, 'coxaL', pelo, .03)
    p.eli(k + [0, 0, .012], (.066, .070, .066), 'canelaL', pelo, .02)
    p.cap(k, h, .070, .038, 'canelaL', pelo_esc, .02)
    p.eli(k + (h - k) * .34 + [0, 0, -.030], (.050, .105, .050), 'canelaL', pelo, .02, rot=(20, 0, 0))
    p.eli(h + [0, 0, -.006], (.036, .040, .042), 'peL', pelo_esc, .02)
    p.cap(h, d + [0, .03, 0], .036, .040, 'peL', pelo_esc, .02, chato=(.94, 1))
    p.espelhar(n0)
    p.cap((0, 1.53, -.03), (0, 1.75, .010), .092, .080, 'pescoco', pelo_esc, .04)
    # sulcos: linha alba, esterno, coluna
    p.cap((0, 1.08, .112), (0, 1.36, .124), .006, .007, 'torax', None, .016, TIRA)
    p.cap((0, 1.40, .150), (0, 1.52, .118), .008, .004, 'peito', None, .02, TIRA)
    p.cap((0, 1.08, -.118), (0, 1.52, -.160), .012, .012, 'torax', None, .03, TIRA)

    def cor(v, N, Cc, M):
        # extremidades escuras em degrade
        esc = pelo_esc.cor
        g = np.zeros(len(v))
        for s in (1, -1):
            q = (v * [s, 1, 1] - a) @ norm(m - a)
            lado = v[:, 0] * s > .33
            g = np.where(lado, np.clip((q + .10) / .20, 0, 1), g)
        g = np.maximum(g, np.where((v[:, 1] < .62), np.clip((.60 - v[:, 1]) / .2, 0, 1), 0))
        g = np.maximum(g, np.where(np.abs(v[:, 0]) < .12, np.clip((v[:, 1] - 1.56) / .1, 0, 1), 0))
        Cc = Cc * (1 - g[:, None]) + esc * g[:, None]
        return Cc, M
    return p, cor


def cabeca():
    p = Parte('cabeca', .0034, suave_osso=.012, suave_cor=.010)
    f = rosto
    p.eli((0, 1.838, .010), (.088, .090, .106), 'cabeca', f)
    p.cap((0, 1.815, .085), (0, 1.757, .232), .064, .039, 'cabeca', focinho, .05, chato=(.90, 1))
    p.cap((0, 1.888, .078), (0, 1.806, .222), .036, .026, 'cabeca', f, .035)
    p.eli((0, 1.764, .250), (.038, .031, .027), 'cabeca', nariz, .018, rot=(-18, 0, 0))
    n0 = len(p.P)
    p.eli((.048, 1.782, .080), (.040, .052, .062), 'cabeca', rosto_claro, .03)
    p.cap((.056, 1.790, .105), (.034, 1.775, .190), .020, .014, 'cabeca', f, .022)
    # testa franzida: sobrancelha pesada, baixa no meio
    p.cap((.016, 1.853, .152), (.052, 1.872, .134), .0135, .0170, 'sobrancelhaL', rosto_claro, .020)
    p.cap((.052, 1.872, .134), (.080, 1.866, .082), .0170, .0110, 'sobrancelhaL', rosto_claro, .020)
    p.eli((.0565, 1.838, .121), (.031, .021, .026), 'cabeca', None, .012, TIRA, rot=(0, 32, 16))
    p.eli((.0185, 1.770, .275), (.0075, .0055, .013), 'cabeca', boca, .006, TIRA, rot=(-20, 38, 30))
    p.tubo([(.002, 1.730, .260), (.026, 1.728, .240), (.043, 1.736, .185), (.052, 1.752, .135)], [.0032, .0036, .0034, .002],
           'cabeca', boca, .006, TIRA)
    p.cap((.001, 1.754, .278), (.001, 1.732, .267), .0026, .0026, 'cabeca', boca, .005, TIRA)
    # orelha: folha caida para o lado, concava
    e0, e1, e2 = np.array([.082, 1.834, -.010]), np.array([.138, 1.818, -.016]), np.array([.196, 1.786, .004])
    p.cap(e0, e1, .018, .029, 'orelhaL', f, .02, chato=(1, .42), frente=(0, .25, 1))
    p.cap(e1, e2, .029, .007, 'orelha2L', f, .02, chato=(1, .40), frente=(0, .25, 1))
    p.cap(e0 + [.02, 0, .019], e2 + [-.026, .008, .014], .010, .014, 'orelha2L', Mat(PELE, '#9a5450', .7), .010, TIRA, chato=(1, .6), frente=(0, .25, 1))
    p.espelhar(n0)
    # mandibula e queixo
    p.cap((0, 1.738, .080), (0, 1.708, .212), .049, .028, 'mandibula', focinho, .012, chato=(.92, .8))
    p.eli((0, 1.706, .224), (.024, .018, .020), 'mandibula', focinho, .014)
    p.cap((0, 1.70, -.01), (0, 1.77, .02), .080, .080, 'pescoco', f, .05)
    return p


def juba():
    rng = np.random.default_rng(7)
    b = Parte('b', .01)
    b.eli((0, 1.610, -.020), (.205, .085, .165), 'peito', la, .05)
    b.eli((0, 1.510, -.105), (.180, .135, .082), 'peito', la, .06)
    b.eli((0, 1.535, .090), (.145, .080, .070), 'peito', la, .06)
    b.eli((0, 1.690, -.045), (.120, .080, .110), 'pescoco', la, .05)
    b.eli((.195, 1.612, -.022), (.085, .050, .095), 'clavL', la, .05, rot=(0, 0, -26))
    b.eli((-.195, 1.612, -.022), (.085, .050, .095), 'clavR', la, .05, rot=(0, 0, 26))
    p = Parte('juba', .0052, suave_osso=.035, suave_cor=.01)
    p.P, p.osso, p.mat = list(b.P), list(b.osso), list(b.mat)
    for L in p.P:            # nucleo um pouco menor que os cachos
        L[15:18] -= .012

    def osso(c):
        if c[1] > 1.675:
            return 'pescoco'
        if abs(c[0]) > .165:
            return 'clavL' if c[0] > 0 else 'clavR'
        return 'peito'
    X, N = espalhar(b.Ps, [-.32, 1.33, -.24], [.32, 1.80, .22], lambda x, n: (n[:, 1] > -.75), .043, rng, 30000)
    cachos(p, X, N, .0285, osso, la, rng)
    # topete
    t = Parte('t', .01).eli((0, 1.905, .035), (.058, .034, .060), 'cabeca', la)
    X, N = espalhar(t.Ps, [-.08, 1.85, -.04], [.08, 1.97, .12], lambda x, n: x[:, 1] > 1.892, .026, rng, 4000)
    cachos(p, X, N, .0185, 'cabeca', la, rng, .006)
    # barba: mechas finas que descem do queixo
    for i in range(17):
        an = i * 2.39996
        q = np.sqrt((i + .5) / 17)
        x, z = np.cos(an) * q * .026, .196 + np.sin(an) * q * .024
        c = .118 * (1 - .62 * q) * (1 + .12 * np.sin(i * 7.))
        w = .008 * np.sin(i * 3.1)
        p.tubo([(x * .8, 1.704, z), (x * 1.25, 1.694 - c * .32, z + .006), (x * .95 + w, 1.694 - c * .70, z + .003), (x * .35 + w * 1.6, 1.694 - c, z - .010)],
               [.0125, .0115, .0075, .0018], 'mandibula', la, .0035)
    # punhos de la nas patas
    for s, x in (('L', 1), ('R', -1)):
        c = np.array([.158 * x, .150, -.010])
        t = Parte('t', .01).eli(c, (.052, .042, .056), 'pe' + s, la)
        X, N = espalhar(t.Ps, c - .08, c + .08, lambda q, n: np.abs(n[:, 1]) < .9, .032, rng, 3000)
        cachos(p, X, N, .0205, 'pe' + s, la, rng, .008)
    # rabinho
    t = Parte('t', .01).eli((0, 1.045, -.145), (.034, .050, .034), 'cauda1', la)
    X, N = espalhar(t.Ps, [-.06, .97, -.21], [.06, 1.12, -.09], lambda q, n: n[:, 2] < .6, .030, rng, 3000)
    cachos(p, X, N, .0205, 'cauda1', la, rng, .008)
    return p


def calca():
    p = Parte('calca', .0066, suave_osso=.035, suave_cor=.004)
    p.eli((0, 1.045, .002), (.166, .080, .128), 'quadril', pano, .03)
    p.eli((0, .985, -.004), (.172, .100, .134), 'quadril', pano, .05)
    n0 = len(p.P)
    k, h = np.array(C['canelaL']), np.array(C['peL'])
    p.cap(np.array(C['coxaL']) + [.006, 0, 0], k + [.008, .03, .0], .128, .122, 'coxaL', pano, .05)
    p.eli(k + [.006, -.02, .004], (.128, .125, .126), 'canelaL', pano, .06)
    fim = k + (h - k) * .52
    p.cap(k + [.006, -.02, 0], fim, .112, .066, 'canelaL', pano, .05)
    p.espelhar(n0)
    p.cx((0, .50, 0), (.0085, .36, .3), 'quadril', None, .004, .022, TIRA)       # separa as duas pernas

    def relevo(v, N, Cc, M):
        s = np.sign(v[:, 0])
        x = np.abs(v[:, 0]) - .13
        ang = np.arctan2(v[:, 2], x)
        t = np.clip((.98 - v[:, 1]) / .56, 0, 1)
        am = np.clip((v[:, 1] - .40) / .06, 0, 1)
        q = np.stack([ang * 1.15 + s * 5, v[:, 1] * 3.2, s * 3], 1)
        w = fbm(q * 1.1, 2, 5)
        dob = np.sin(ang * 7 + w * 4.5 + v[:, 1] * 5)
        dob = np.where(dob > 0, np.abs(dob) ** .8, dob)
        d = dob * (.0035 + .0065 * t) + w * .012 * t
        # dobras horizontais do tecido acumulado no fim
        d += np.sin(v[:, 1] * 95 + w * 5 + np.sin(ang * 2) * 1.6) * .0055 * np.clip((t - .55) / .3, 0, 1) * am
        cintura = np.clip((1.04 - v[:, 1]) / .06, 0, 1)
        v = v + N * (d * am * cintura)[:, None]
        return v, Cc, M
    return p, relevo


def cascos():
    p = Parte('cascos', .0045, suave_osso=.02)
    d = np.array(C['dedoL'])
    for s in (1, -1):
        x = d[0] + s * .0235
        p.cap((x, .078, .018), (x + s * .004, .030, .062), .024, .025, 'dedoL', bronze_esc, .008, chato=(.86, 1.25))
        p.eli((x + s * .004, .018, .070), (.0225, .020, .048), 'dedoL', bronze_esc, .012)
        p.eli((x + s * .002, .018, .026), (.021, .020, .034), 'dedoL', bronze_esc, .012)
    p.cx((d[0], -.02, .04), (.2, .02, .2), 'dedoL', bronze_esc, .001, .001, TIRA)
    p.espelhar()
    return p


CH = np.array([(.030, 1.872, .030), (.058, 1.940, .018), (.098, 1.992, -.034), (.146, 1.985, -.112), (.182, 1.910, -.158), (.203, 1.815, -.140),
               (.212, 1.748, -.066), (.219, 1.732, .022), (.232, 1.768, .094), (.256, 1.836, .118), (.288, 1.890, .090), (.318, 1.908, .040)])


def chifre():
    """Espiral larga em volta da orelha, com aneis de crescimento. v=0 base, v=1 ponta."""
    vv = np.linspace(0, 1, 800)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(spline(CH, vv), axis=0), axis=1))]

    def eixo(v):
        return spline(CH, np.interp(np.clip(v, 0, 1) * L[-1], L, vv))
    ts = np.linspace(0, 1, 400)
    # referencial que nao torce
    T = np.gradient(eixo(ts), axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    B = [norm(np.cross(T[0], [0, 0, 1.]))]
    for i in range(1, len(ts)):
        b = B[-1] - T[i] * B[-1].dot(T[i])
        B.append(norm(b))
    B = np.array(B)

    def pos(u, v):
        P = eixo(v)
        t = np.stack([np.interp(v, ts, T[:, k]) for k in range(3)], 1)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        B1 = np.stack([np.interp(v, ts, B[:, k]) for k in range(3)], 1)
        B1 -= t * (B1 * t).sum(1, keepdims=True)
        B1 /= np.linalg.norm(B1, axis=1, keepdims=True)
        B2 = np.cross(t, B1)
        r = .0475 * (1 - v) ** .74 + .0022
        fase = (v * 26 + .06 * np.sin(u * 2 * np.pi * 2)) % 1
        anel = np.where(fase < .8, fase / .8, (1 - fase) / .2)
        r = r * (1 + (.090 * anel - .03) * (v < .93))
        a = u * 2 * np.pi
        q = 1 + .10 * np.cos(a * 3 + .5) * (1 - v)
        return P + B1 * (np.cos(a) * r * q * .95)[:, None] + B2 * (np.sin(a) * r * q * 1.08)[:, None]
    return grade_uv(pos, OSSOS, 'cabeca', m_chifre, 18, 182, nome='chifre',
                    ao=lambda u, v: np.clip(.35 + .65 * np.clip((v - .05) / .08, 0, 1), 0, 1) *
                    (1 - .35 * (((v * 26 + .06 * np.sin(u * 4 * np.pi)) % 1) > .86)))


def manopla():
    """Manopla em forma de sino: a boca do sino abraca o punho, e o punho e o badalo."""
    a, m = np.array(C['anteL']), np.array(C['maoL'])
    d = norm(m - a)
    fora = suaviza_perfil([(.040, .050), (.046, .066), (.060, .068), (.066, .060), (.090, .0595), (.130, .062), (.175, .066),
                           (.215, .074), (.245, .088), (.262, .101), (.274, .110), (.286, .114), (.296, .112), (.300, .106)], 2)
    dentro = suaviza_perfil([(.300, .106), (.294, .099), (.272, .090), (.240, .070), (.215, .050), (.205, .010)], 2)
    P = np.concatenate([fora, dentro[1:]])
    return torno(OSSOS, P, a, d, (0, 0, 1), 'anteL', m_manopla, 40, 'manopla',
                 ao=lambda u, v: np.where(v > .66, np.clip(1 - (v - .66) * 3.2, .25, 1), 1.))


def cinto():
    """Corda grossa torcida na cintura."""
    pc = []
    for fio in range(3):
        def pos(u, v, fio=fio):
            t = v * 2 * np.pi
            P = np.stack([np.cos(t) * .176, 1.088 + .012 * np.cos(t * 1 + 1.2) , np.sin(t) * .138], 1)
            T = np.stack([-np.sin(t) * .176, 0 * t, np.cos(t) * .138], 1)
            T /= np.linalg.norm(T, axis=1, keepdims=True)
            Y = np.tile([0, 1., 0], (len(t), 1))
            N = np.cross(T, Y)
            q = v * 2 * np.pi * 13 + fio * 2 * np.pi / 3
            c = P + (Y * np.cos(q)[:, None] + N * np.sin(q)[:, None]) * .0165
            a = u * 2 * np.pi
            return c + (Y * np.cos(a)[:, None] + N * np.sin(a)[:, None]) * .0185
        pc.append(grade_uv(pos, OSSOS, 'quadril', corda, 7, 130, nome='cinto'))
    # no e borlas do lado esquerdo da frente
    n = Parte('no', .005)
    c = np.array([.085, 1.085, .150])
    n.eli(c, (.036, .034, .026), 'quadril', corda, .006)
    n.tor(c, .022, .013, 'quadril', corda, .004, rot=(70, 20, 0))
    n.tor(c + [.004, -.004, .008], .018, .011, 'quadril', corda, .004, rot=(20, 60, 0))
    pc.append(n.malhar(900, OSSOS))
    return pc


def sino_peito():
    c = np.array([0, 1.452, .196])
    pf = suaviza_perfil([(0, .0), (.0, .012), (.004, .026), (.016, .034), (.040, .037), (.060, .044), (.072, .054), (.078, .054),
                         (.079, .047), (.066, .038), (.040, .028), (.02, .005)], 2)
    pc = [torno(OSSOS, pf, c, (0, -1, -.12), (0, 0, 1), 'peito', m_sino, 28, 'sino')]
    a = Parte('alca', .004)
    a.tor(c + [0, .013, 0], .013, .0048, 'peito', bronze, .002, rot=(90, 0, 0))
    a.eli(c + [0, -.084, .010], (.0085, .0085, .0085), 'peito', bronze_esc, .002)
    pc.append(a.malhar(500, OSSOS))
    # cordao em volta da juba
    def pos(u, v):
        t = (v * 1.72 + .64) * np.pi
        x = np.cos(t + np.pi / 2 + 1.13) * 0
        ang = v * 2 * np.pi + np.pi / 2
        P = np.stack([np.cos(ang) * .222, 1.585 - np.sin(ang) * .105 * np.where(np.sin(ang) > 0, 1.12, .25), np.sin(ang) * .190 - .004], 1)
        T = np.gradient(P, axis=0)
        T = np.stack([-np.sin(ang), 0 * ang, np.cos(ang)], 1)
        Y = np.tile([0, 1., 0], (len(v), 1))
        N = np.cross(T, Y)
        a = u * 2 * np.pi
        r = .0088 * (1 + .18 * np.cos(a * 2 + v * 260))
        return P + (Y * np.cos(a)[:, None] + N * np.sin(a)[:, None]) * r[:, None]
    pc.append(grade_uv(pos, OSSOS, 'peito', corda, 6, 90, nome='cordao'))
    return pc


def olhos():
    pc = []
    olho = Mat(OLHO, '#ffb53a', .12, 0, .8)
    pal = Mat(ROSTO, '#6a4238', .6)
    c, r = np.array([.0535, 1.838, .104]), .0262
    olhar = norm([.42, .02, 1])

    def esfera(raio, u0, u1, v0, v1, nu, nv, R, osso, mat, nome):
        def pos(u, v):
            a = np.radians(u0 + (u1 - u0) * u)
            b = np.radians(v0 + (v1 - v0) * v)
            X = np.stack([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], 1) * raio
            return X @ R.T + c
        return grade_uv(pos, OSSOS, osso, mat, nu, nv, fechar_u=False, nome=nome)
    R = np.stack([norm(np.cross([0, 1, 0], olhar)), [0, 1, 0], olhar], 1)
    R[:, 1] = np.cross(R[:, 2], R[:, 0])
    o = esfera(r, -100, 100, -80, 80, 18, 14, R, 'cabeca', olho, 'olho')
    pc.append(o)
    # palpebra de cima (gira com o osso) e a de baixo, inclinadas para um olhar firme
    ang = np.radians(-20)
    R = R @ np.array([[np.cos(ang), -np.sin(ang), 0], [np.sin(ang), np.cos(ang), 0], [0, 0, 1]]).T
    pc.append(esfera(r * 1.075, -98, 98, 17, 100, 18, 8, R, 'palpebraL', pal, 'palpebra'))
    pc.append(esfera(r * 1.06, -98, 98, -100, -30, 18, 6, R, 'cabeca', pal, 'palpebra_baixo'))
    return pc


def montar(detalhe=1.):
    k = detalhe
    co, cor = corpo()
    cab, jub = cabeca(), juba()
    cal, rel = calca()
    mao, cas = maos(OSSOS, MEDIDAS, ESC_MAO, pelo_esc, unha, DEDOS), cascos()
    tudo = np.concatenate([co.Ps, cab.Ps, cal.Ps, jub.Ps[:6]])
    tudo = tudo[tudo[:, 1] == SOMA]
    P = [co.malhar(9000 * k, OSSOS, pos_cor=cor, campo_ao=np.concatenate([co.Ps, jub.Ps[:6], cal.Ps])),
         cab.malhar(9500 * k, OSSOS, campo_ao=np.concatenate([cab.Ps, jub.Ps[:6]])),
         jub.malhar(17000 * k, OSSOS),
         cal.malhar(6500 * k, OSSOS, relevo=rel, uvf=lambda v: np.stack([np.abs(np.arctan2(v[:, 2] - np.interp(v[:, 1], [.42, .6, .98], [-.01, .055, 0]), np.abs(v[:, 0]) - .14)) / np.pi, np.clip((1.12 - v[:, 1]) / .75, 0, 1)], 1)),
         cas.malhar(1500 * k, OSSOS)]
    m = mao.malhar(2900 * k, OSSOS)
    P += [m, espelhar_malha(m, OSSOS)]
    for q in [chifre(), manopla()] + olhos():
        P += [q, espelhar_malha(q, OSSOS)]
    P += cinto() + sino_peito()
    return P


if __name__ == '__main__':
    import time
    t = time.time()
    P = montar()
    for q in P:
        print(q['nome'], len(q['v']), len(q['f']))
    print('total tri', sum(len(q['f']) for q in P), 'vert', sum(len(q['v']) for q in P), round(time.time() - t, 1), 's')
