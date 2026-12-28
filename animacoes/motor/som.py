"""Som sintetizado (sem amostras de ninguem): efeitos, instrumentos e mesa de som. 48 kHz, estereo."""
import numpy as np
from functools import lru_cache
from scipy import signal

SR = 48000
RNG = np.random.default_rng(7)
TAU = 2 * np.pi


def tt(d): return np.arange(int(d * SR)) / SR
def ruido(d, s=None): return (np.random.default_rng(s) if s is not None else RNG).standard_normal(int(d * SR))
def passa(x, lo=None, hi=None, o=2):
    if lo and hi: s = signal.butter(o, [lo, min(hi, 23000)], 'band', fs=SR, output='sos')
    elif lo: s = signal.butter(o, lo, 'high', fs=SR, output='sos')
    else: s = signal.butter(o, min(hi, 23000), 'low', fs=SR, output='sos')
    return signal.sosfilt(s, x, axis=0)
def osc(f, d=None, fase=0.):
    f = np.full(int(d * SR), float(f)) if np.isscalar(f) else f
    return np.sin(TAU * np.cumsum(f) / SR + fase)
def curva(d, *pts):
    """curva por pontos (t, valor), reta entre eles"""
    p = np.array(pts, float); return np.interp(tt(d), p[:, 0], p[:, 1])
def expo(d, f0, f1, k=1.): u = np.linspace(0, 1, int(d * SR)) ** k; return f0 * (f1 / f0) ** u
def norma(x, p=1.): return x * (p / (np.abs(x).max() + 1e-9))
def borda(x, a=.003, b=.01):
    x = x.copy(); na, nb = int(a * SR), int(b * SR); f = np.linspace(0, 1, na); g = np.linspace(1, 0, nb)
    if x.ndim == 2: f, g = f[:, None], g[:, None]
    x[:na] *= f; x[-nb:] *= g; return x
def junta(*xs):
    """soma [(sinal, atraso)] de tamanhos diferentes"""
    n = max(int(a * SR) + len(x) for x, a in xs); y = np.zeros(n)
    for x, a in xs: i = int(a * SR); y[i:i + len(x)] += x
    return y
def varre(d, f0, f1, env, larg=.45, k=1., s=None):
    """ruido que muda de altura (vento, lamina, fogo passando)"""
    x = ruido(d, s); c = np.log2(expo(d, f0, f1, k)); y = np.zeros_like(x)
    for lf in np.arange(np.log2(min(f0, f1)) - 1, np.log2(max(f0, f1)) + 1, .5):
        f = 2 ** lf
        if 30 < f < 15000: y += passa(x, f * .84, f * 1.19) * np.exp(-((lf - c) / larg) ** 2)
    return borda(norma(y * env))


# ---------------------------------------------------------------- efeitos
def vush(d=.5, f0=400, f1=1800, pico=.6, s=None):
    u = tt(d) / d; return varre(d, f0, f1, np.where(u < pico, (u / pico) ** 2, ((1 - u) / (1 - pico)) ** 1.6), s=s)
def vushp(d=.6, f=900, s=None):
    """algo passando do lado do ouvido (sobe e desce)"""
    u = tt(d) / d; return varre(d, f * 1.6, f * .5, np.exp(-((u - .42) / .17) ** 2), s=s)
def grave(d=.9, f0=150, f1=36, k=.35, dec=4.5): t = tt(d); return borda(np.tanh(1.6 * osc(expo(d, f0, f1, k)) * np.exp(-t * dec)), .001, .05)
def pancada(d=1.2, peso=1., s=1):
    t = tt(d); return norma(junta((grave(d, 190, 34, .3, 3.6 / peso), 0), (passa(ruido(d, s), None, 1800) * np.exp(-t * 16) * .55, 0), (passa(ruido(.05, s), 1500, 7000) * np.exp(-tt(.05) * 90) * .5, 0)))
def explosao(d=3., s=2):
    t = tt(d); x = passa(ruido(d, s), None, 900) * np.exp(-t * 1.9) * 1.4 + passa(ruido(d, s + 1), 60, 260) * np.exp(-t * 1.3) * 1.8; ped = np.zeros_like(t); g = np.random.default_rng(s)
    for _ in range(46):
        a = g.uniform(.12, d * .75); p = passa(ruido(.09, None), g.uniform(300, 900), g.uniform(1500, 4200)) * np.exp(-tt(.09) * 45); i = int(a * SR); q = min(len(p), len(ped) - i); ped[i:i + q] += p[:q] * np.exp(-a * 1.1) * g.uniform(.2, .8)
    return norma(np.tanh(1.5 * (junta((grave(d, 210, 27, .22, 1.7) * 1.3, 0), (x, 0), (ped * .6, 0)))))
def pof(d=.45, s=3): t = tt(d); return norma(passa(ruido(d, s), 140, 1500) * np.exp(-t * 15) + osc(expo(d, 210, 70, .5)) * np.exp(-t * 14) * .8)
def clique(f=2400, d=.03): t = tt(d); return osc(f, d) * np.exp(-t * 180)
def estalo(d=.10, s=4): t = tt(d); return norma(passa(ruido(d, s), 900, 9000) * np.exp(-t * 70) + osc(expo(d, 1900, 500)) * np.exp(-t * 60) * .7)
def bolha(f=420, d=.16, sobe=2.4): t = tt(d); return borda(osc(expo(d, f, f * sobe, 1.5)) * np.sin(np.pi * t / d) ** .7, .004, .02)
def sino(f=1320, d=1.2, dec=3.5): t = tt(d); return borda(sum(a * osc(f * m, d) * np.exp(-t * dec * k) for m, a, k in ((1, 1, 1), (2.01, .5, 1.6), (3.02, .28, 2.4), (4.2, .16, 3.6), (5.43, .1, 5))) / 2, .001, .05)
def brilho(d=1.2, s=5, f=1800, n=14):
    g = np.random.default_rng(s); y = np.zeros(int((d + .6) * SR))
    for i in range(n): a = d * (i / n) ** .9; x = sino(f * 2 ** (g.choice([0, 2, 4, 7, 9, 11, 12, 14, 16, 19]) / 12), .5, 8) * g.uniform(.3, 1); j = int(a * SR); y[j:j + len(x)] += x
    return norma(y)
def despertador(d=2.): t = tt(d); m = np.clip(np.sin(TAU * 17 * t) * 3, 0, 1); x = sum(osc(f, d) * a for f, a in ((2310, 1), (2895, .7), (4170, .45), (5630, .3), (7120, .16))); return borda(norma(passa(x * (.15 + m), 700) + passa(ruido(d, 6), 3000, 9000) * m * .25), .003, .03)
def sirene_aula(d=1.): return despertador(d) * .8
def campo(d=1.2, f=52, sobe=1., s=7):
    """a gravidade do Teo: grave que ondula, com vento no fundo"""
    t = tt(d); v = 1 + .02 * np.sin(TAU * 5.5 * t); g = expo(d, f, f * sobe); e = np.minimum(t / (d * .25), 1) * np.minimum((d - t) / (d * .35), 1)
    x = np.tanh(1.8 * (osc(g * v) + .6 * osc(g * 1.503 * v) + .45 * osc(g * 2.01) * (.6 + .4 * np.sin(TAU * 7 * t)) + .25 * osc(g * 4.02 * v) * (.5 + .5 * np.sin(TAU * 11 * t)))); return borda(norma((x + passa(ruido(d, s), 200, 700) * .25) * e))
def pulso(d=1., s=8):
    """anel de gravidade: 'vuuum' que abre"""
    t = tt(d); x = osc(expo(d, 420, 60, .5) * (1 + .03 * np.sin(TAU * 26 * t))) * np.exp(-t * 4) + .5 * osc(expo(d, 210, 45, .6)) * np.exp(-t * 3); return borda(norma(x + varre(d, 2600, 260, np.exp(-t * 5), s=s) * .45), .006, .05)
def avesso(x): return x[::-1].copy()
def subida(d=1.6, f0=90, f1=900, s=9): u = tt(d) / d; t = tt(d); return borda(norma(sum(osc(expo(d, f0 * m, f1 * m, 1.6)) for m in (1, 1.005, 2.01, 3.02)) * u ** 2 * .35 + varre(d, 300, 6000, u ** 2.4, s=s)), .01, .012)
def queda(d=1.6, f0=1500, f1=260): t = tt(d); return borda(osc(expo(d, f0, f1, 1.15) * (1 + .012 * np.sin(TAU * 7 * t))) * np.minimum((d - t) / .25, 1) * .8 + .2 * osc(expo(d, f0 * 2, f1 * 2, 1.15)), .03, .05)
def gelo(d=1.1, n=70, s=10):
    g = np.random.default_rng(s); y = np.zeros(int((d + .3) * SR))
    for _ in range(n): f = g.uniform(1800, 9500); L = g.uniform(.01, .06); x = osc(f, L) * np.exp(-tt(L) * 4 / L) + passa(ruido(L, None), 2500, 11000) * np.exp(-tt(L) * 6 / L) * .6; j = int(g.uniform(0, d) ** 1. * SR); y[j:j + len(x)] += x * g.uniform(.15, 1)
    return norma(y)
def caco(d=.7, s=11): t = tt(d); return norma(junta((gelo(d * .7, 45, s), 0), (passa(ruido(d, s), 3000, 12000) * np.exp(-t * 14) * 1.2, 0), (sino(3100, d, 9) * .4, 0)))
def zap(d=.45, s=12):
    g = np.random.default_rng(s); t = tt(d); m = np.repeat(g.uniform(0, 1, int(d * 190) + 2) > .38, int(SR / 190))[:len(t)]; m = np.pad(m, (0, len(t) - len(m))).astype(float); f = np.interp(t, np.linspace(0, d, 14), g.uniform(60, 190, 14)); x = signal.sawtooth(TAU * np.cumsum(f) / SR); return borda(norma(np.tanh(3 * (passa(ruido(d, s), 1200, 11000) * m + .9 * passa(x, 100, 5000) * (.4 + .6 * m))) * np.exp(-t * 3.4 / d)), .0008, .02)
def trovao(d=1.8, s=13): t = tt(d); return norma(junta((zap(.35, s) * 1.2, 0), (passa(ruido(d, s), None, 420) * np.exp(-t * 2.6) * 1.8, .02), (grave(d, 120, 30, .3, 3), 0)))
def fogo(d=2., s=14, forca=1.):
    g = np.random.default_rng(s); t = tt(d); m = np.interp(t, np.linspace(0, d, int(d * 11) + 2), g.uniform(.45, 1, int(d * 11) + 2)); x = passa(ruido(d, s), 70, 480) * 2.2 * m + passa(ruido(d, s + 1), 500, 2600) * .35 * m ** 2; c = np.zeros_like(t)
    for _ in range(int(d * 26 * forca)): j = int(g.uniform(0, d - .03) * SR); L = .02; p = passa(ruido(L, None), 1500, 9000) * np.exp(-tt(L) * 260); c[j:j + len(p)] += p * g.uniform(.2, 1.5)
    return borda(norma(x + c), .05, .15)
def labareda(d=1., s=15): u = tt(d) / d; return norma(varre(d, 160, 1100, np.minimum(u / .12, 1) * (1 - u) ** 1.4, larg=.9, k=.4, s=s) + passa(ruido(d, s), 50, 260) * np.minimum(u / .1, 1) * (1 - u) * 1.1)
def passo_(s=16, f=95): d = .13; t = tt(d); return norma(osc(expo(d, f * 1.7, f)) * np.exp(-t * 38) + passa(ruido(d, s), 400, 3200) * np.exp(-t * 60) * .45)
def pano(d=.3, s=17): u = tt(d) / d; return varre(d, 700, 2200, np.sin(np.pi * u) ** 1.5, larg=.8, s=s)
def giz(d=1., s=18):
    g = np.random.default_rng(s); t = tt(d); m = np.interp(t, np.linspace(0, d, int(d * 15) + 2), g.uniform(0, 1, int(d * 15) + 2) ** 1.5); return borda(norma(passa(ruido(d, s), 2400, 7500) * m))
def ronco(d=1.5, f=58, s=19):
    t = tt(d); a = d * .55; e = np.where(t < a, np.sin(np.pi * np.clip(t / a, 0, 1)) ** 1.2, 0); x = signal.sawtooth(TAU * np.cumsum(f * (1 + .25 * t / d)) / SR) if False else signal.sawtooth(TAU * np.cumsum(np.full(len(t), f) * (1 + .25 * t / d)) / SR); r = passa(x * (.6 + .4 * np.sign(np.sin(TAU * 27 * t))) + ruido(d, s) * .3, 180, 1300) * e; q = tt(d * .4); sop = passa(ruido(d * .4, s), 1400, 3800) * np.sin(np.pi * q / (d * .4)) * .22; return norma(junta((r, 0), (sop, d * .58)))
def nham(s=20): d = .12; t = tt(d); return norma(passa(ruido(d, s), 500, 3000) * np.sin(np.pi * t / d) ** 2 + .5 * osc(expo(d, 260, 170)) * np.sin(np.pi * t / d))
def bip(f=880, d=.09): t = tt(d); return borda(np.tanh(1.4 * osc(f, d)) * .8, .003, .02)
def tique(f=2900): return junta((clique(f, .02), 0), (clique(f * .55, .03) * .5, .003))
def coracao(): return norma(junta((grave(.28, 85, 40, .5, 13), 0), (grave(.3, 72, 36, .5, 13) * .75, .20)))
def rangido(d=.7, s=21): g = np.random.default_rng(s); t = tt(d); f = np.interp(t, np.linspace(0, d, 9), g.uniform(110, 330, 9)); return borda(norma(passa(signal.sawtooth(TAU * np.cumsum(f) / SR) * (.5 + .5 * np.sin(TAU * 31 * t)), 350, 2600) * np.sin(np.pi * t / d)))



# ---------------------------------------------------------------- efeitos de anime (golpe, olho, aura)
def entulho(d=1.3, n=26, s=22):
    """pedras caindo depois da pancada"""
    g = np.random.default_rng(s); y = np.zeros(int((d + .3) * SR))
    for _ in range(n): L = g.uniform(.04, .12); q = tt(L); a = g.uniform(0, 1) ** 1.5 * d; x = (osc(expo(L, g.uniform(240, 620), g.uniform(90, 200))) * np.exp(-q * 45) + passa(ruido(L, None), 300, g.uniform(1400, 4200)) * np.exp(-q * 70) * .6) * g.uniform(.25, 1) * np.exp(-a * 1.3); j = int(a * SR); y[j:j + len(x)] += x
    return norma(y)
def golpao(peso=1., s=23, pedra=.5):
    """golpe de anime: estalo seco, soco no peito, grave que desce fundo e entulho no fim"""
    d = 1.7 * peso ** .4; t = tt(d); seco = passa(ruido(.03, s), 1600, 9500) * np.exp(-tt(.03) * 150); soco = np.tanh(2.6 * osc(expo(.38, 250, 58, .4)) * np.exp(-tt(.38) * 10)); sub = osc(expo(d, 92, 28, .33)) * np.exp(-t * 2.5 / peso)
    corpo = passa(ruido(d, s + 1), 90, 1500) * np.exp(-t * 9) + passa(ruido(d, s + 2), 120, 600) * np.exp(-t * 3.0) * .5
    return norma(np.tanh(1.5 * junta((seco * .55, 0), (soco, .002), (sub * 1.1, .006), (corpo * .55, 0), (entulho(d * .8, 24, s) * pedra, .12))))
def shing(d=1.1, f=2300, s=24):
    """brilho metalico: olho que abre, poder que acende"""
    t = tt(d); sobe = expo(d, f * .94, f * 1.015, .25) / f; x = sum(a * osc(f * m * sobe) * np.exp(-t * k) for m, a, k in ((1, 1, 4), (1.47, .7, 5), (2.09, .55, 6.5), (2.76, .4, 8), (3.9, .25, 11))) * (.8 + .2 * np.sin(TAU * 11 * t)); return borda(norma(x * np.minimum(t / .012, 1) + passa(ruido(d, s), 5000, 13000) * np.exp(-t * 16) * .5), .002, .08)
def chupa(d=.5, f0=80, f1=520, s=25):
    """tudo e puxado para dentro e PARA no instante do golpe"""
    u = tt(d) / d; return borda(norma(avesso(passa(ruido(d, s), 250, 6000) * np.exp(-tt(d) * 5.5 / d)) + osc(expo(d, f0, f1, 2.2)) * u ** 2 * .55 + osc(expo(d, f0 * 1.5, f1 * 1.52, 2.2)) * u ** 3 * .3), .02, .003)
def cristal(d=1.2, s=26):
    """cristal de gelo crescendo: estalos que sobem e tilintam"""
    g = np.random.default_rng(s); return norma(junta((pancada(.7, .6, s) * .55, 0), *[(sino(f, .8, 5.5) * .5, .02 + i * .045) for i, f in enumerate((1480, 1865, 2217, 2794, 3322, 3729))], *[(estalo(.07, s + i) * g.uniform(.2, .5), g.uniform(0, .4)) for i in range(9)], (gelo(d * .7, 60, s) * .8, .02), (caco(.6, s) * .4, .03)))
def aura(d=2., f=70, s=27, fogo_=False):
    """zumbido de poder em volta do corpo (roxo: grave que treme; fogo: rugido)"""
    t = tt(d); g = np.random.default_rng(s); m = np.interp(t, np.linspace(0, d, int(d * 16) + 2), g.uniform(.5, 1, int(d * 16) + 2)); r = passa(ruido(d, s), 60 if fogo_ else 160, 420 if fogo_ else 900) * m
    x = r * (1.5 if fogo_ else .5) + (0 if fogo_ else 1) * np.tanh(1.6 * (osc(f, d) + .6 * osc(f * 1.5, d) + .35 * osc(f * 3.01, d)) * (.65 + .35 * np.sin(TAU * 23 * t))) * .55; return borda(norma(x), .06, .25)
def garra(d=.2, s=28):
    """mao fechando com forca (couro apertando)"""
    u = tt(d) / d; return borda(norma(passa(ruido(d, s), 350, 2200) * (np.sin(TAU * 42 * tt(d)) > .1) * u ** 1.5 + passa(ruido(d, s + 1), 900, 5000) * u ** 4 * .6), .004, .006)


@lru_cache(8)
def torcida(d=20., tipo='murmurio', s=30):
    """plateia: muitas vozes com vogais diferentes (murmurio, festa ou panico)"""
    g = np.random.default_rng(s); t = tt(d); y = np.zeros((len(t), 2)); nv = 44
    F = {'murmurio': [(500, 1), (1100, .5), (2300, .16)], 'festa': [(760, 1), (1220, .75), (2750, .3)], 'panico': [(880, 1), (1500, .8), (3000, .45)]}[tipo]
    for i in range(nv):
        base = g.choice([125, 150, 190, 230, 270, 320]) * g.uniform(.88, 1.12) * {'murmurio': 1, 'festa': 1.35, 'panico': 1.9}[tipo]; np_ = int(d * {'murmurio': 5, 'festa': 1.6, 'panico': 2.4}[tipo]) + 2
        f = base * np.interp(t, np.linspace(0, d, np_), g.uniform(.82, 1.28 if tipo != 'murmurio' else 1.12, np_)) * (1 + .01 * np.sin(TAU * g.uniform(4, 7) * t)); a = np.interp(t, np.linspace(0, d, np_), g.uniform(0, 1, np_) ** (1.6 if tipo == 'murmurio' else .8))
        v = signal.sawtooth(TAU * np.cumsum(f) / SR + g.uniform(0, 6)) * a; p = g.uniform(0, 1); y[:, 0] += v * np.cos(p * np.pi / 2); y[:, 1] += v * np.sin(p * np.pi / 2)
    y = sum(passa(y, f * g.uniform(.72, .8), f * 1.3) * a for f, a in F); y /= np.abs(y).std() * 6
    n = np.stack([ruido(d, s + 1), ruido(d, s + 2)], 1); y = y / y.std() + .55 * passa(n, 500, 2600) / passa(n, 500, 2600).std(); return y / np.abs(y).max()


# ---------------------------------------------------------------- instrumentos
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def soma(f, d, parc): t = tt(d); return sum(a * osc(f * m, d) * np.exp(-t * k) for m, a, k in parc if f * m < 18000)
@lru_cache(4000)
def nota(inst, m, d, v=1.):
    f = hz(m)
    if inst == 'caixinha': return borda(soma(f, 1.8, ((1, 1, 2.6), (2, .28, 4.5), (3.01, .10, 7), (5.4, .13, 14), (8.9, .05, 30))) * .8, .001, .1)
    if inst == 'marimba': return borda(soma(f, .7, ((1, 1, 7), (3.93, .32, 20), (9.2, .12, 60))), .001, .05)
    if inst == 'pizz': t = tt(.6); return borda(sum(osc(f * h, .6, h) * np.exp(-t * (6 + 2.6 * h)) / h ** .9 for h in range(1, 13) if f * h < 16000) * .6 + passa(ruido(.6, 1), 150, 600) * np.exp(-t * 60) * .3, .001, .05)
    if inst == 'baixo': D = max(d, .2); t = tt(D); return borda(np.tanh(1.5 * sum(osc(f * h, D) * np.exp(-t * (1.6 + 1.6 * h)) / h for h in range(1, 7))) * .8, .004, .05)
    if inst == 'serra':
        t = tt(d); x = sum(osc(f * h, d) * np.exp(-h * (.16 + t * 2.6)) for h in range(1, 28) if f * h < 14000); return borda(np.tanh(1.3 * x) * np.exp(-t * 3), .002, .03)
    g = np.random.default_rng(int(m * 7)); D = d + .25; t = tt(D)
    if inst in ('cordas', 'curto', 'tremulo'):
        a = {'cordas': .16, 'curto': .015, 'tremulo': .1}[inst]; L = []
        for _ in range(2): L.append(sum(signal.sawtooth(TAU * np.cumsum(f * 2 ** (c / 1200) * (1 + .0035 * np.sin(TAU * g.uniform(4.6, 5.8) * t + g.uniform(0, 6)))) / SR + g.uniform(0, 6)) for c in g.uniform(-13, 13, 4)))
        x = passa(np.stack(L, 1), max(60, f * .7), min(5200, 1400 + f * 3.2)) * .22; e = np.minimum(t / a, 1) * np.clip((D - t) / .25, 0, 1) ** 1.4
        if inst == 'curto': e *= np.exp(-t * 5)
        if inst == 'tremulo': e *= .55 + .45 * np.sin(TAU * 13 * t)
        return x * e[:, None]
    if inst in ('metais', 'coro'):
        L = []
        for _ in range(2):
            x = np.zeros_like(t)
            for c in g.uniform(-9, 9, 2 if inst == 'metais' else 4):
                ph = TAU * np.cumsum(f * 2 ** (c / 1200) * (1 + (.003 if inst == 'metais' else .008) * np.sin(TAU * g.uniform(4.6, 5.6) * t + g.uniform(0, 6)) * np.minimum(t / .4, 1))) / SR + g.uniform(0, 6)
                if inst == 'metais': k = .16 + .55 * np.exp(-t * 16) + .10 * np.minimum(t / max(d, .3), 1); x += sum(np.sin(ph * h) * np.exp(-h * k) for h in range(1, 20) if f * h < 11000)
                else: x += signal.sawtooth(ph)
            L.append(x)
        x = np.stack(L, 1)
        if inst == 'coro': x = (passa(x, 560, 900) + .7 * passa(x, 1000, 1350) + .22 * passa(x, 2500, 3200) + .5 * passa(x, None, 420)) * .28
        else: x = np.tanh(x * .55) * .7
        return x * (np.minimum(t / (.03 if inst == 'metais' else .22), 1) * np.clip((D - t) / .25, 0, 1) ** 1.3)[:, None]
    raise KeyError(inst)
@lru_cache(400)
def bate(q, s=0):
    if q == 'taiko': d = 1.1; t = tt(d); return norma(osc(expo(d, 165, 52, .22)) * np.exp(-t * 5.2) + passa(ruido(d, 40 + s), 90, 900) * np.exp(-t * 26) * .5 + passa(ruido(d, 50 + s), 1500, 5000) * np.exp(-t * 120) * .3)
    if q == 'taiko2': d = .5; t = tt(d); return norma(osc(expo(d, 250, 110, .3)) * np.exp(-t * 12) + passa(ruido(d, 41 + s), 200, 1600) * np.exp(-t * 34) * .5)
    if q == 'caixa': d = .28; t = tt(d); return norma(passa(ruido(d, 42 + s), 1100, 9000) * np.exp(-t * 20) + osc(expo(d, 240, 170)) * np.exp(-t * 28) * .7)
    if q == 'chimbal': d = .07; t = tt(d); return norma(passa(ruido(d, 43 + s), 7000) * np.exp(-t * 75))
    if q == 'ganza': d = .11; t = tt(d); return norma(passa(ruido(d, 44 + s), 5000, 12000) * np.sin(np.pi * np.minimum(t / .05, 1)) ** 2)
    if q == 'aro': d = .08; t = tt(d); return norma(osc(1750, d) * np.exp(-t * 90) + osc(820, d) * np.exp(-t * 70))
    if q == 'estala': d = .16; t = tt(d); return norma(passa(ruido(d, 45 + s), 1500, 4500) * (np.exp(-t * 60) + .5 * np.exp(-np.abs(t - .012) * 300)))
    if q == 'prato': d = 2.6; t = tt(d); return norma(passa(ruido(d, 46 + s), 3500, 15000) * np.exp(-t * 2.4) + sum(osc(f, d) for f in (3170, 4230, 5410, 6870)) * np.exp(-t * 3) * .12)
    if q == 'bumbo': d = .35; t = tt(d); return norma(osc(expo(d, 170, 45, .3)) * np.exp(-t * 11) + clique(2500, d) * .3)
    raise KeyError(q)


# ---------------------------------------------------------------- mesa
def sala(d=1.6, s=60, lo=250, hi=6500): t = tt(d); x = np.stack([ruido(d, s), ruido(d, s + 1)], 1) * np.exp(-t * 6.9 / d)[:, None]; x[:int(.012 * SR)] *= .1; x = passa(x, lo, hi); return x / np.sqrt((x ** 2).sum(0))
class Mesa:
    def __init__(self, dur): self.n = int(dur * SR); self.p = {k: np.zeros((self.n, 2)) for k in ('efeito', 'musica', 'fundo')}; self.e = {k: np.zeros((self.n, 2)) for k in self.p}; self.dur = dur; self.cortes = []
    def poe(self, pista, x, t, vol=1., pan=0., eco=.12):
        if x.ndim == 1: a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        elif pan: x = x * np.array([min(1, 1 - pan), min(1, 1 + pan)])
        i = int(t * SR); j = max(0, -i); i = max(0, i); m = min(len(x) - j, self.n - i)
        if m > 0: q = x[j:j + m] * vol; self.p[pista][i:i + m] += q; self.e[pista][i:i + m] += q * eco
    def corta(self, t0, t1, vol=.12):
        """silencio curto antes do golpe: musica e fundo somem de t0 ate t1"""
        self.cortes.append((t0, t1, vol))
    def fx(self, x, t, vol=1., pan=0., eco=.12): self.poe('efeito', x, t, vol, pan, eco)
    def ambiente(self, x, t0, t1, vol, entra=.15, sai=.2, eco=0.):
        """repete um fundo de t0 a t1; vol pode ser numero ou lista de pontos (t absoluto, volume)"""
        d = t1 - t0; n = int(d * SR); x = x if x.ndim == 2 else np.stack([x, np.roll(x, 4000)], 1); k = int(np.ceil(n / len(x))) + 1; o = int(t0 * 7919) % len(x); y = np.concatenate([x] * k)[o:o + n] if o + n <= k * len(x) else np.resize(x, (n, 2)); y = borda(y.copy(), entra, sai)
        v = vol if np.isscalar(vol) else curva(d, *[(a - t0, b) for a, b in vol])[:, None]; self.poe('fundo', y * v, t0, 1, 0, eco)
    def mistura(self, voz, vol_voz=.80, vol=(1., 1., 1.), eco=(1.1, 2.4), baixa=(.55, .30, .50), meio=.45, alvo=12., limpa=()):
        """junta tudo, abaixando musica, efeitos e fundo enquanto o narrador fala; meio = corte extra so na faixa da voz (300-4000 Hz); alvo = quantos dB a voz fica acima do resto nessa faixa (o grave do golpe passa inteiro)"""
        env = np.abs(voz[:, 0] if voz.ndim == 2 else voz); env = signal.sosfiltfilt(signal.butter(1, 5, 'low', fs=SR, output='sos'), env); env = np.clip(env / .10, 0, 1); env = np.pad(env, (0, max(0, self.n - len(env))))[:self.n, None]
        r1, r2 = sala(1.1, 60), sala(eco[1], 70); y = np.zeros((self.n, 2)); vao = np.ones(self.n)
        for a, b, v in self.cortes: i, j = int(a * SR), int(b * SR); vao[i:j] = np.minimum(vao[i:j], v)
        vao = np.minimum(vao, signal.sosfiltfilt(signal.butter(1, 28, 'low', fs=SR, output='sos'), vao))[:, None]
        for (k, g, b) in zip(('musica', 'efeito', 'fundo'), vol, baixa):
            h = r2 if k == 'musica' else r1; w = np.stack([signal.fftconvolve(self.e[k][:, c], h[:, c])[:self.n] for c in (0, 1)], 1) * eco[0]; y += (self.p[k] + w) * g * (1 - b * env) * (1 if k == 'efeito' else vao)
        faixa = signal.sosfiltfilt(signal.butter(1, [300, 4000], 'band', fs=SR, output='sos'), y, axis=0); y = y - faixa * meio * env; faixa = faixa * (1 - meio * env)
        v1 = voz[:, 0] if voz.ndim == 2 else voz; v1 = np.pad(v1, (0, max(0, self.n - len(v1))))[:self.n] * vol_voz; liso = lambda x, f: np.maximum(signal.sosfiltfilt(signal.butter(1, f, 'low', fs=SR, output='sos'), x), 1e-6); fb = signal.butter(2, [300, 4000], 'band', fs=SR, output='sos')
        ev = liso(np.abs(signal.sosfilt(fb, v1)), 9); ef = liso(np.abs(faixa).mean(1), 30); g = np.clip(ev / (ef * 10 ** (alvo / 20)), .045, 1); g = liso(1 - np.clip(env[:, 0] * 1.8, 0, 1) * (1 - g), 22)[:, None]
        alto = signal.sosfiltfilt(signal.butter(1, 4000, 'high', fs=SR, output='sos'), y, axis=0); y = y - faixa * (1 - g) - alto * (1 - g) * .6; y = y - signal.sosfiltfilt(signal.butter(1, 75, 'low', fs=SR, output='sos'), y, axis=0) * .58 - signal.sosfiltfilt(signal.butter(1, 6500, 'high', fs=SR, output='sos'), y, axis=0) * .42  # grave que o celular nem toca (so roubaria volume da voz) e chiado agudo
        if len(limpa):  # palavra que cai junto do golpe: o meio e o agudo do fundo descem mais, o grave do golpe continua
            k = np.ones(self.n)
            for a, b, v in limpa: i, j = int(a * SR), int(b * SR); k[i:j] = np.minimum(k[i:j], v)
            y = y - signal.sosfiltfilt(signal.butter(1, 220, 'high', fs=SR, output='sos'), y, axis=0) * (1 - liso(k, 20))[:, None]
        y = limita(passa(y - signal.sosfiltfilt(signal.butter(1, 180, 'low', fs=SR, output='sos'), y, axis=0) * .30 * env, 38), .74)  # o fundo tem teto proprio: um golpe forte nao empurra a voz para baixo
        v = voz if voz.ndim == 2 else np.stack([voz, voz], 1); v = np.pad(v, ((0, max(0, self.n - len(v))), (0, 0)))[:self.n]; return y + v * vol_voz, y
def amacia(v, corte=5200, alvo=.46):
    """amacia o "s" e o "ch" da voz: so o agudo desce, e so no instante em que passa do ponto"""
    alto = signal.sosfiltfilt(signal.butter(2, corte, 'high', fs=SR, output='sos'), v); forca = lambda x, f: np.sqrt(np.maximum(signal.sosfiltfilt(signal.butter(1, f, 'low', fs=SR, output='sos'), x ** 2), 1e-12))
    return v - alto * (1 - np.clip(forca(v - alto, 1.6) * alvo / np.maximum(forca(alto, 70), 1e-6), .45, 1))
def nivela(v, alvo=.20, forca=.45, sobe=1.8, desce=.85):
    """deixa todas as frases com a mesma forca: palavra dita baixinho sobe, grito desce um pouco"""
    p = signal.sosfiltfilt(signal.butter(1, 1.6, 'low', fs=SR, output='sos'), v ** 2); a = signal.sosfiltfilt(signal.butter(1, 1.6, 'low', fs=SR, output='sos'), (np.abs(v) > .012).astype(float)); r = np.sqrt(np.maximum(p, 1e-9) / np.clip(a, .15, 1))
    return v * np.clip((alvo / np.maximum(r, 1e-4)) ** forca, desce, sobe)
def limita(x, teto=.89, olha=.004, solta=.09):
    """limitador com antecipacao: nenhum pico passa do teto"""
    p = np.abs(x).max(1); n = int(olha * SR); from scipy.ndimage import maximum_filter1d, uniform_filter1d
    g = np.minimum(1, teto / np.maximum(maximum_filter1d(p, 2 * n + 1), 1e-9)); a = np.exp(-1 / (solta * SR)); B = 24; m = len(g) // B * B; q = g[:m].reshape(-1, B).min(1); o = np.empty_like(q); v = 1.; ab = a ** B
    for i, z in enumerate(q): v = z if z < v else 1 - (1 - v) * ab if 1 - (1 - v) * ab < z else z; o[i] = v
    g2 = np.interp(np.arange(len(g)), np.arange(len(o)) * B + B / 2, o); g2 = np.minimum(uniform_filter1d(g2, n), g); return np.clip(x * g2[:, None], -teto, teto)
