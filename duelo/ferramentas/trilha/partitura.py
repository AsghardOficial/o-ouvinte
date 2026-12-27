"""Ferramentas de composicao: grade de tempo presa aos golpes do filme, acordes, padroes de tambor e camadas de orquestra."""
from instrumentos import *

BUS = ['perc', 'grave', 'cordas', 'metais', 'coro', 'solo', 'dedos', 'sinos', 'ar']; TOM = 62
AC = {'Dm': (0, 3, 7), 'D5': (0, 7, 12), 'D': (0, 4, 7), 'Ds': (0, 5, 7), 'D2': (0, 2, 7), 'Bb': (-4, 0, 3), 'Bb7': (-4, 0, 3, 7), 'F': (3, 7, 10), 'C': (-2, 2, 5), 'Am': (-5, -2, 2), 'A': (-5, -1, 2), 'As': (-5, 0, 2), 'Gm': (-7, -4, 0), 'Eb': (1, 5, 8), 'EbD': (0, 1, 5, 8), 'Cm': (-2, 1, 5), 'G': (-7, -3, 0), 'G2': (-7, -3, 2, 0), 'Bm': (-3, 0, 4), 'Em': (2, 5, 9), 'Fs': (4, 7, 0), 'Dim': (0, 3, 6)}
def raiz(ac, perto=38): r = TOM + AC[ac][0]; return r + 12 * round((perto - r) / 12)
def tons(ac, lo, hi): p = {(TOM + x) % 12 for x in AC[ac]}; return [m for m in range(lo, hi + 1) if m % 12 in p]
def abre(ac, centro=57, k=4): return sorted(sorted(tons(ac, centro - 14, centro + 14), key=lambda m: (abs(m - centro), m))[:k])

class Grade:                 # batidas: cada ancora cai num numero inteiro de tempos
    def __init__(s, ancoras, bpm):
        b = [0]; [b.append(b[-1] + max(1, round((y - x) * bpm / 60))) for x, y in zip(ancoras, ancoras[1:])]; s.b, s.a, s.n = np.array(b, float), np.array(ancoras, float), b[-1]; s.p = (s.a[-1] - s.a[0]) / s.n
    def t(s, b): return float(np.interp(b, s.b, s.a)) if 0 <= b <= s.n else float(s.a[0] + b * s.p if b < 0 else s.a[-1] + (b - s.n) * s.p)

# X forte, x medio, o fraco. 16 passos por compasso; a ultima linha de cada lista e a virada.
PADROES = {
 'marcha': dict(grande=['X.......x.......', 'X.....x...X.....', 'X.....X...X.X.X.'], taiko=['X..x..X.x..X..x.', 'X..x..X...XxX.x.', 'X.xxX.xxX.xxXXXX'], medio=['..x...x...x...xx', '....x..x..x.xxXX', 'x.x.X.x.xxxxXXXX'], shime=['XooXooXoXooXooXo', 'XooXooXoXooXooXx', 'XoxoXoxoXxXxXXXX'], chocalho=['..x...x...x...x.'] * 3, aro=['....X.......X...', '....X.......X.x.', '....X.......X...']),
 'caca': dict(grande=['X.......X.......', 'X.....X...X.....', 'X...X...X.X.X.X.'], taiko=['X.x.x.X.x.x.X.xx', 'X.xxX.x.X.xxX.X.', 'X.xxX.xxXXxxXXXX'], medio=['..X..X..X..X.X.X', 'X..X..X..X..XX.X', 'X..X..X.XXXXXXXX'], agudo=['....X.......X...', '....X.....x.X.xx', 'xxX.xxX.XxXxXXXX'], shime=['XoxoXoxoXoxoXoxo', 'XooxoXoxXooxoXox', 'XxXxXxXxXXXXXXXX'], esteira=['....X.......X...', '....X.......X..o', '....X...X.X.XXXX'], chocalho=['xoxoxoxoxoxoxoxo'] * 3),
 'gigante': dict(grande=['X.........x.....', 'X.......X.....x.', 'X.....X.X...X.X.'], taiko=['X.........X.....', '....x.....X...xx', 'X...X...X.X.XXXX'], medio=['....X.......X...', '....X.......X.x.', '....X...x.x.XXXX'], esteira=['........X.......', '........X.....oo', '........X...xxXX'], chocalho=['x.o.x.o.x.o.x.o.'] * 3),
 'papel': dict(bloco=['X..x..x.X.x..x..', 'X..x..x...x.x.X.', 'X.x.X.x.XxXxX.X.'], aro=['....x.......x..o', '..x...x.....x...', '....x...x.x.xxxx'], shime=['o.o.x.o.o.o.x.oo', 'o.oox.o.o.o.x.o.', 'xoxoxoxoXoXoXXXX'], medio=['X.........x.....', 'X.....x...x.....', 'X...x...X.x.X.X.']),
 'estacas': dict(taiko=['X.......x.x.....', 'X.....x...x.....', 'X...x...X.X.xxXX'], aro=['..x..x....x..x..', '..x..x..x.x..x..', '..x.x.x.x.x.xxxx'], chocalho=['X.oxX.oxX.oxX.ox'] * 3, bloco=['....X..x....X...', '....X..x....X.x.', '....X...X.X.X...']),
 'contra': dict(grande=['X.......X.......', 'X.......X.....x.', 'X.......X.X.X.X.'], taiko=['....X.......X.x.', '....X...x...X...', '..X...X.XxXxXXXX'], shime=['x.xx.xx.x.xx.xx.', 'x.xx.xx.xx.x.xx.', 'xxxxXxxxXXXXXXXX'], esteira=['..x..x..x.x..x..', '..x..x..x.x..xx.', '..x..x..XxXxXXXX'], chocalho=['XoxoXoxoXoxoXoxo'] * 3, agogo=['X.x..x.X..x.x...', 'X.x..x.X..x.x.x.', 'X.x.X.x.XxX.X...'])}
PAN = dict(grande=0, taiko=-.12, medio=.34, agudo=-.38, shime=.22, aro=-.3, esteira=.1, chocalho=.5, bloco=-.42, agogo=.45)
GAN = dict(grande=1., taiko=.92, medio=.62, agudo=.5, shime=.30, aro=.30, esteira=.44, chocalho=.13, bloco=.36, agogo=.26)
FORCA = {'X': 1., 'x': .68, 'o': .36}

class Musica:
    def __init__(s, a, b, semente=1): s.a0 = a - 3.; s.fim = b; s.P = {k: Pista(b - a + 16) for k in BUS}; s.r = np.random.default_rng(semente); s.k = 0
    def som(s, bus, t, x, g=1., pan=0., larg=0.): s.P[bus].poe(t - s.a0, x, g, pan, larg)
    def _s(s, n=4): s.k += 1; return s.k % n
    # ---- tambores
    def bate(s, inst, t, v=1., g=1.):
        t += s.r.normal(0, .0035); v = float(np.clip(round((v * s.r.uniform(.9, 1.06)) * 8) / 8, .25, 1)); k = s._s(); a = v ** 1.3 * GAN.get(inst, .5) * g; p = PAN.get(inst, 0)
        if inst == 'bloco': x = bigornas_madeira(v, k)
        elif inst == 'agogo': x = bigorna(v, k, 80 if s.r.random() < .5 else 85)
        else: x = {'grande': grande, 'taiko': taiko, 'medio': medio, 'agudo': agudo, 'shime': shime, 'aro': aro, 'esteira': esteira, 'chocalho': chocalho}[inst](v, k)
        s.som('perc', t, x, a, p + s.r.uniform(-.06, .06), .0004)
        if inst in ('taiko', 'grande') and v > .8: s.som('perc', t + s.r.uniform(.004, .014), (taiko if inst == 'taiko' else tambor_naipe)(v, (k + 1) % 4), a * .5, -p + .3, .0006)
    def tambores(s, g, b0, b1, estilo, niv=.8, tira=(), vira=4, sobe=0.):      # sobe: quanto o volume cresce ate o fim do trecho
        P = PADROES[estilo]; c0 = b0; i = 0
        while c0 < b1 - .01:
            ult = c0 + 4 >= b1 - .01; q = 2 if (i % vira == vira - 1 or ult) and b1 - b0 > 5 else i % 2
            for inst, L in P.items():
                if inst in tira or (niv < .5 and inst in ('esteira', 'agudo', 'medio')): continue
                for p, ch in enumerate(L[q]):
                    b = c0 + p / 4
                    if ch != '.' and b < b1 - .01: s.bate(inst, g.t(b), FORCA[ch] * (.55 + .45 * niv) * (1 + sobe * ((b - b0) / (b1 - b0) - 1)), .6 + .4 * niv)
            c0 += 4; i += 1
    def rufo(s, t0, t1, inst='taiko', v0=.2, v1=1., d0=.16, d1=.07, g=1.):
        t = t0
        while t < t1 - .02: u = (t - t0) / (t1 - t0); s.bate(inst, t, v0 + (v1 - v0) * u ** 1.4, g); t += d0 + (d1 - d0) * u
    # ---- camadas
    def pad(s, t0, t1, ac, vel=.4, centro=57, k=4, ataque=.5, solta=.9, cheia=0., g=1., baixo_=True, treme=0):
        for i, m in enumerate(abre(ac, centro, k)): s.som('cordas', t0, corda_longa(m, round(t1 - t0, 2), vel, ataque, solta, i, cheia, treme), .30 * g * (.5 + vel), (-.5 + i / max(1, k - 1)) * .8)
        if baixo_: s.som('cordas', t0, corda_longa(raiz(ac, 38), round(t1 - t0, 2), vel, ataque, solta, 9, cheia, treme), .42 * g * (.5 + vel)); s.som('cordas', t0, corda_longa(raiz(ac, 28), round(t1 - t0, 2), vel * .8, ataque, solta, 8, cheia), .30 * g * (.5 + vel))
    def vozes(s, t0, t1, ac, vel=.5, vogal='o', centro=58, k=4, ataque=.6, solta=1.4, cheia=0., g=1., grave=True):
        for i, m in enumerate(abre(ac, centro, k)): s.som('coro', t0, coro(m, round(t1 - t0, 2), vel, vogal, ataque, solta, i, cheia), .34 * g * vel ** .5, (-.5 + i / max(1, k - 1)) * 1.1)
        if grave: s.som('coro', t0, coro(raiz(ac, 41), round(t1 - t0, 2), vel, vogal, ataque, solta, 9, cheia), .40 * g * vel ** .5)
    def trompas(s, t0, t1, ac, vel=.8, centro=55, k=3, incha=0., g=1.):
        for i, m in enumerate(abre(ac, centro, k)): s.som('metais', t0, metal(m, round(t1 - t0, 2), vel, i, incha), .34 * g * vel, -.35 + .35 * i)
        s.som('metais', t0, metal(raiz(ac, 38), round(t1 - t0, 2), vel, 7, incha), .50 * g * vel, .15)
    def acorde(s, acs, b, c=4): return acs[int((b + 1e-6) // c) % len(acs)]
    def ostinato(s, g, b0, b1, acs, vel=.7, desenho='X..x..x.X..x..x.', perto=38, c=4, g_=1., dobra=True):  # graves em spiccato
        for p in range(round((b1 - b0) * 4)):
            ch = desenho[p % len(desenho)]; b = b0 + p / 4
            if ch == '.': continue
            m = raiz(s.acorde(acs, b - b0, c), perto); v = round(vel * FORCA[ch] * s.r.uniform(.92, 1.05) * 8) / 8; s.som('cordas', g.t(b), corda_curta(m, v, .15, s._s(3)), .62 * g_ * v, -.18)
            if dobra: s.som('cordas', g.t(b), corda_curta(m + 12, v, .14, s._s(3)), .42 * g_ * v, .22)
    def arpejo(s, g, b0, b1, acs, vel=.6, centro=69, desenho=(0, 1, 2, 3, 2, 1, 2, 1), c=4, passo=.25, g_=1., pan=.35, inst=None):
        q = 0; b = b0
        while b < b1 - .01:
            v4 = abre(s.acorde(acs, b - b0, c), centro, 4); m = v4[desenho[q % len(desenho)]]; v = round(vel * (1.1 if q % 4 == 0 else .82) * s.r.uniform(.93, 1.05) * 8) / 8
            if inst: s.som('dedos', g.t(b), inst(m, max(.25, v), s=s._s(3)), .42 * g_ * v, pan * (-1 if q % 2 else 1))
            else: s.som('cordas', g.t(b), corda_curta(m, max(.25, v), .10, s._s(3)), .36 * g_ * v, pan)
            q += 1; b += passo
    def graves(s, g, b0, b1, acs, vel=.7, desenho='X.....x.X.....x.', c=4, g_=1.):
        P = [p for p in range(round((b1 - b0) * 4)) if desenho[p % len(desenho)] != '.']
        for i, p in enumerate(P): b = b0 + p / 4; f = b0 + (P[i + 1] / 4 if i + 1 < len(P) else b1 - b0); d = min(g.t(f) - g.t(b), 1.2) * .92; s.som('grave', g.t(b), baixo(raiz(s.acorde(acs, b - b0, c), 31), round(d, 2), round(vel * FORCA[desenho[p % len(desenho)]], 2)), .42 * g_ * vel)
    def tema(s, g, b0, notas, inst='metais', vel=.8, oit=0, g_=1., pan=0., ate=1e9):    # notas = [(semitom, tempos)]
        b = b0; fr = []
        for m, d in notas:
            if m is not None and b < ate - .01:
                t0, t1 = g.t(b), g.t(min(b + d, ate)); D = round(t1 - t0, 2); n = TOM + m + 12 * oit
                if inst == 'metais': s.som('metais', t0, metal(n, round(D * .94, 2), vel, s._s(3)), .62 * g_ * vel, pan - .1); s.som('metais', t0 + .006, metal(n - 12, round(D * .94, 2), vel, s._s(3)), .34 * g_ * vel, pan + .15)
                elif inst == 'cordas': s.som('cordas', t0 - .03, corda_longa(n, D, vel, .09, .22, s._s(3)), .50 * g_ * (.4 + vel), pan - .2); s.som('cordas', t0 - .03, corda_longa(n - 12, D, vel, .09, .22, 4 + s._s(3)), .34 * g_ * (.4 + vel), pan + .25)
                elif inst == 'coro': s.som('coro', t0 - .05, coro(n, D, vel, 'a', .12, .5, s._s(3)), .62 * g_ * vel, pan)
                elif inst == 'koto': s.som('dedos', t0, koto(n, vel, s=s._s(3)), .5 * g_ * vel, pan)
                elif inst == 'ripa': s.som('dedos', t0, ripa(n, vel, s=s._s(3)), .5 * g_ * vel, pan)
                elif inst == 'sinos': s.som('sinos', t0, sino(n, 3., vel, s=s._s(2)), .5 * g_ * vel, pan)
                elif inst == 'flauta': fr.append((t0, D, n, vel))
            b += d
        if fr: t0 = fr[0][0]; s.som('solo', t0, flauta([(a - t0, d * .97, m, v) for a, d, m, v in fr], len(fr)), .62 * g_, pan, .0007)
        return b
    def flauta(s, t, notas, vel=.7, g=1., pan=-.12, sopro=1.):           # frase livre, em segundos
        a = 0; fr = []
        for m, d in notas:
            if m is not None: fr.append((a, d, TOM + m, vel))
            a += d
        s.som('solo', t, flauta(fr, len(notas) + int(t), sopro), .62 * g, pan, .0007)
    # ---- pontuacao
    def tutti(s, t, ac='D5', vel=1., dur=1.6, sinos=(), boca=True, prato_=True, coro_=None, gongo_=False, tambores=True):
        if tambores: [s.som('perc', t + d, x(vel, k), a * vel, p) for d, x, a, p, k in [(0, grande, 1.25, 0, 0), (.004, tambor_naipe, .8, -.3, 1), (.007, taiko, .9, .3, 2), (.002, medio, .5, .1, 3)]]
        s.som('grave', t, tombo(1.8 + 1.2 * vel, 78, 30, vel), .85 * vel); s.trompas(t, t + dur * .7, ac, min(1, vel), 57, 4, g=1.05)
        for i, m in enumerate(abre(ac, 64, 4)): s.som('cordas', t, corda_longa(m, round(dur * .8, 2), min(1., vel), .012, .6, i, -.6), .34 * vel, -.45 + .3 * i)
        if boca: s.som('metais', t, bafo(raiz(ac, 26), round(1.4 + dur, 1), vel), .52 * vel)
        if prato_: s.som('ar', t, prato(3.4, s._s(3)), .42 * vel)
        if gongo_: s.som('sinos', t, gongo(raiz(ac, 33) if raiz(ac, 33) > 27 else 38, 8., vel), .5 * vel)
        if coro_: s.vozes(t, t + dur, ac, vel, coro_, 62, 4, .04, 1.4, -.5, 1.1)
        for n in sinos: s.som('sinos', t, sino(TOM + n, 5., vel), .4 * vel, s.r.uniform(-.3, .3))
    def golpe(s, t, vel=.7): s.som('perc', t, grande(vel, s._s()), .9 * vel); s.som('perc', t + .004, taiko(vel, s._s()), .7 * vel, .2); s.som('grave', t, tombo(1.4, 70, 34, vel), .5 * vel)
    def chega(s, t, dur=2., vel=.7, ate=74, som=True):       # tudo sobe ate o instante t
        s.som('ar', t - dur, sobe(dur, int(t * 10), ate), .34 * vel); s.som('ar', t - min(dur, 1.8), prato_volta(min(dur, 1.8), int(t) % 3), .36 * vel)
    def zumbe(s, t0, t1, ns=(-24, -12), vel=.4, g=1.):       # nota pedal
        for i, n in enumerate(ns): s.som('cordas', t0, corda_longa(TOM + n, round(t1 - t0, 2), vel, min(1.5, (t1 - t0) * .3), 1.5, 5 + i), .40 * g * (.4 + vel), (-.2, .2)[i % 2])
    def gota(s, t, n, vel=.5, dur=5., g=1., pan=0.): s.som('sinos', t, taca(TOM + n, dur, vel), .34 * g * vel ** .5, pan)
    def congela(s, a, b, ac='Bb', vel=.45, volta_=True, vogal='u', tomba=True):   # camera lenta: o tambor some, o acorde fica no ar
        d = b - a
        if tomba: s.som('grave', a, tombo(min(3., d + 1), 62, 27, .7), .5 * vel ** .5)
        s.pad(a, b, ac, vel, 66, 4, min(.35, d * .3), .5, .5, baixo_=False); s.vozes(a, b, ac, vel, vogal, 64, 3, min(.4, d * .3), .6, .3, .8, grave=False); s.gota(a, 24 if ac in ('Dm', 'D5', 'D', 'Bb') else 22, .3, 3., .7)
        if volta_: s.chega(b, min(d * .8, 1.7), .6)
    def corre(s, t0, t1, ini, fim, vel=.6, inst=None, g=1., escala=(0, 2, 3, 5, 7, 8, 10)):          # escala corrida
        E = [o * 12 + x for o in range(-4, 5) for x in escala]; i, j = min(range(len(E)), key=lambda k: abs(E[k] - ini)), min(range(len(E)), key=lambda k: abs(E[k] - fim)); L = E[i:j + 1] if j >= i else E[j:i + 1][::-1]
        for k, n in enumerate(L):
            t = t0 + (t1 - t0) * k / max(1, len(L)); v = round(vel * (.7 + .3 * k / len(L)) * 8) / 8
            if inst: s.som('dedos', t, inst(TOM + n, max(.25, v), s=k % 3), .36 * g * v, -.5 + k / len(L))
            else: s.som('cordas', t, corda_curta(TOM + n, max(.25, v), .08, k % 3), .34 * g * v, -.4 + .8 * k / len(L))

@guarda
def tambor_naipe(vel=1., s=0): return tambor(58., 2.2, .55, .45, .04, .6, .7, 1.7, vel, s + 10)
@guarda
def bigornas_madeira(vel=1., s=0): r = sorte('bloco', s); n = N(.3); t = _tt(n); f = 610 * (1 + r.uniform(-.015, .015)); return fecha(_n1(np.sin(2 * np.pi * f * t) * np.exp(-t / .04) + .5 * np.sin(2 * np.pi * f * 2.41 * t) * np.exp(-t / .02) + .25 * r.standard_normal(n) * np.exp(-t / .003)))
def _tt(n): return np.arange(n) / SR
def _n1(x): return x / np.max(np.abs(x))

# ---------------------------------------------------------------- os temas do filme
SINO_A = [(0, 1.5), (7, 1.5), (5, 1), (3, 1.5), (5, .5), (0, 2), (0, 1.5), (7, 1.5), (10, 1), (7, 4), (12, 1.5), (10, 1.5), (7, 1), (5, 1), (7, 1), (3, 2), (5, 1.5), (3, .5), (2, 1), (3, 1), (0, 4)]
SINO_AC = ['Dm', 'Bb', 'F', 'Am', 'Bb', 'F', 'C', 'Dm']
SINO_MAIOR = [(0, 1.5), (7, 1.5), (5, 1), (4, 1.5), (5, .5), (2, 2), (0, 1.5), (7, 1.5), (9, 1), (7, 4), (12, 1.5), (11, 1.5), (7, 1), (5, 1), (7, 1), (4, 2), (5, 1.5), (4, .5), (2, 1), (4, 1), (0, 4)]
SINO_MAIOR_AC = ['D', 'G', 'Bm', 'A', 'G', 'D', 'As', 'D']
BREU_B = [(12, 1.5), (8, .5), (7, 2), (5, 1), (7, 1), (1, 2), (3, 1), (5, 1), (7, 1.5), (8, .5), (7, 1), (5, 1), (1, 1), (0, 5)]
BREU_AC = ['Dm', 'Eb', 'Gm', 'Dm', 'Eb', 'Dm']
